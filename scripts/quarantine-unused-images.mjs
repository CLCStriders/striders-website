#!/usr/bin/env node

import { promises as fs } from "node:fs";
import path from "node:path";

const rootDir = process.cwd();

const getArgValue = (flag) => {
  const args = process.argv.slice(2);
  const index = args.indexOf(flag);
  if (index === -1 || index === args.length - 1) return null;
  return args[index + 1];
};

const hasArg = (flag) => process.argv.slice(2).includes(flag);

const toPosix = (value) => value.replace(/\\/g, "/");

const ensureDir = async (dirPath) => {
  await fs.mkdir(dirPath, { recursive: true });
};

const nowStamp = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
};

const safeImageRelPath = (imageWebPath) => {
  if (!imageWebPath.startsWith("/images/")) return null;
  const relPosix = imageWebPath.slice("/images/".length);
  if (!relPosix || relPosix.includes("..")) return null;
  return relPosix;
};

const main = async () => {
  const apply = hasArg("--apply");

  const reportArg = getArgValue("--report");
  const reportPath = path.resolve(rootDir, reportArg || ".reports/content-image-audit.json");

  const quarantineRootArg = getArgValue("--quarantine-root");
  const quarantineRoot = path.resolve(
    rootDir,
    quarantineRootArg || path.join("quarantine", "unused-images", nowStamp()),
  );

  const publicImagesDir = path.join(rootDir, "public", "images");

  let report;
  try {
    const raw = await fs.readFile(reportPath, "utf8");
    report = JSON.parse(raw);
  } catch (error) {
    console.error(`Failed to read report at ${toPosix(path.relative(rootDir, reportPath))}`);
    console.error("Run `npm run audit:images` first, or pass --report <path>.");
    throw error;
  }

  const unusedImages = Array.isArray(report.unusedImages) ? report.unusedImages : [];

  if (unusedImages.length === 0) {
    console.log("No unused images listed in the report. Nothing to quarantine.");
    return;
  }

  const candidates = [];
  const skipped = [];

  for (const imageWebPath of unusedImages) {
    const relPosix = safeImageRelPath(imageWebPath);

    if (!relPosix) {
      skipped.push({ imageWebPath, reason: "invalid-image-path" });
      continue;
    }

    const sourcePath = path.join(publicImagesDir, ...relPosix.split("/"));
    const destinationPath = path.join(quarantineRoot, ...relPosix.split("/"));

    candidates.push({ imageWebPath, relPosix, sourcePath, destinationPath });
  }

  console.log(`Report: ${toPosix(path.relative(rootDir, reportPath))}`);
  console.log(`Mode: ${apply ? "apply" : "dry-run"}`);
  console.log(`Unused images in report: ${unusedImages.length}`);
  console.log(`Valid candidates: ${candidates.length}`);
  console.log(`Skipped candidates: ${skipped.length}`);
  console.log(`Quarantine root: ${toPosix(path.relative(rootDir, quarantineRoot))}`);

  if (!apply) {
    console.log("\nDry-run only. Re-run with --apply to move files.");
    console.log("First 30 candidate files:");
    for (const candidate of candidates.slice(0, 30)) {
      console.log(`  ${candidate.imageWebPath}`);
    }
    if (candidates.length > 30) {
      console.log(`  ...and ${candidates.length - 30} more`);
    }
    return;
  }

  await ensureDir(quarantineRoot);

  const moved = [];
  const missingSource = [];
  const errors = [];

  for (const candidate of candidates) {
    try {
      await fs.access(candidate.sourcePath);
    } catch {
      missingSource.push(candidate.imageWebPath);
      continue;
    }

    try {
      await ensureDir(path.dirname(candidate.destinationPath));
      await fs.rename(candidate.sourcePath, candidate.destinationPath);
      moved.push(candidate.imageWebPath);
    } catch (error) {
      errors.push({
        imageWebPath: candidate.imageWebPath,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    sourceReport: toPosix(path.relative(rootDir, reportPath)),
    quarantineRoot: toPosix(path.relative(rootDir, quarantineRoot)),
    counts: {
      unusedImagesInReport: unusedImages.length,
      candidates: candidates.length,
      skipped: skipped.length,
      moved: moved.length,
      missingSource: missingSource.length,
      errors: errors.length,
    },
    skipped,
    moved,
    missingSource,
    errors,
  };

  const manifestPath = path.join(quarantineRoot, "quarantine-manifest.json");
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  console.log("\nQuarantine complete.");
  console.log(`- Moved: ${moved.length}`);
  console.log(`- Missing at move time: ${missingSource.length}`);
  console.log(`- Errors: ${errors.length}`);
  console.log(`- Manifest: ${toPosix(path.relative(rootDir, manifestPath))}`);
};

main().catch((error) => {
  console.error("Failed to quarantine unused images.");
  console.error(error);
  process.exitCode = 1;
});
