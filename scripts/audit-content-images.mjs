#!/usr/bin/env node

import { promises as fs } from "node:fs";
import path from "node:path";

const IMAGE_EXT_RE = /\.(avif|bmp|gif|jpe?g|png|svg|tiff?|webp)$/i;
const CONTENT_FILE_EXT_RE = /\.md$/i;
// Find /images/... paths in markdown/html/frontmatter text.
const CONTENT_IMAGE_PATH_RE = /\/images\/[^\s"'`<>)\]}]+/gi;

const rootDir = process.cwd();
const contentDir = path.join(rootDir, "content");
const publicImagesDir = path.join(rootDir, "public", "images");

const toPosix = (value) => value.replace(/\\/g, "/");

const normalizeWebPath = (value) => {
  if (!value) return "";

  let candidate = value.trim();
  const hashIndex = candidate.indexOf("#");
  if (hashIndex >= 0) candidate = candidate.slice(0, hashIndex);

  const queryIndex = candidate.indexOf("?");
  if (queryIndex >= 0) candidate = candidate.slice(0, queryIndex);

  candidate = toPosix(candidate);
  if (!candidate.startsWith("/")) candidate = `/${candidate}`;

  candidate = candidate.replace(/\/+/g, "/");
  return candidate;
};

const walkFiles = async (dirPath, matcher, acc = []) => {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      await walkFiles(fullPath, matcher, acc);
      continue;
    }

    if (matcher(fullPath)) {
      acc.push(fullPath);
    }
  }

  return acc;
};

const relToWebImagePath = (absoluteFilePath) => {
  const relative = toPosix(path.relative(publicImagesDir, absoluteFilePath));
  return `/images/${relative}`;
};

const ensureDir = async (dirPath) => {
  await fs.mkdir(dirPath, { recursive: true });
};

const extractImageRefs = (text) => {
  const refs = new Set();

  for (const match of text.matchAll(CONTENT_IMAGE_PATH_RE)) {
    const normalized = normalizeWebPath(match[0]);
    if (IMAGE_EXT_RE.test(normalized)) {
      refs.add(normalized);
    }
  }

  return refs;
};

const main = async () => {
  const markdownFiles = await walkFiles(contentDir, (filePath) => CONTENT_FILE_EXT_RE.test(filePath));
  const publicImageFiles = await walkFiles(publicImagesDir, (filePath) => IMAGE_EXT_RE.test(filePath));

  const referencedAll = new Set();

  for (const filePath of markdownFiles) {
    const raw = await fs.readFile(filePath, "utf8");
    const refs = extractImageRefs(raw);

    for (const ref of refs) {
      referencedAll.add(ref);
    }
  }

  const existingImageWebPaths = publicImageFiles
    .map(relToWebImagePath)
    .map(normalizeWebPath)
    .sort((a, b) => a.localeCompare(b));

  const existingByLower = new Map(
    existingImageWebPaths.map((value) => [value.toLowerCase(), value]),
  );

  const usedImages = new Set();
  const missingImages = [];
  const caseMismatches = [];

  for (const ref of [...referencedAll].sort((a, b) => a.localeCompare(b))) {
    const matched = existingByLower.get(ref.toLowerCase());

    if (!matched) {
      missingImages.push(ref);
      continue;
    }

    usedImages.add(matched);

    if (matched !== ref) {
      caseMismatches.push({
        referenced: ref,
        actual: matched,
      });
    }
  }

  const unusedImages = existingImageWebPaths.filter((img) => !usedImages.has(img));

  const report = {
    generatedAt: new Date().toISOString(),
    scanned: {
      markdownFiles: markdownFiles.length,
      imagesInPublic: existingImageWebPaths.length,
    },
    summary: {
      uniqueImageRefsInContent: referencedAll.size,
      matchedImages: usedImages.size,
      missingImages: missingImages.length,
      caseMismatches: caseMismatches.length,
      unusedImages: unusedImages.length,
    },
    unusedImages,
    missingImages,
    caseMismatches,
  };

  const reportDir = path.join(rootDir, ".reports");
  const reportPath = path.join(reportDir, "content-image-audit.json");

  await ensureDir(reportDir);
  await fs.writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  console.log("Content image audit complete.");
  console.log(`- Markdown files scanned: ${report.scanned.markdownFiles}`);
  console.log(`- Images in public/images: ${report.scanned.imagesInPublic}`);
  console.log(`- Unique /images refs found in content: ${report.summary.uniqueImageRefsInContent}`);
  console.log(`- Matched image refs: ${report.summary.matchedImages}`);
  console.log(`- Missing image refs: ${report.summary.missingImages}`);
  console.log(`- Case mismatches: ${report.summary.caseMismatches}`);
  console.log(`- Potentially unused images: ${report.summary.unusedImages}`);
  console.log(`- Report written to: ${toPosix(path.relative(rootDir, reportPath))}`);

  if (unusedImages.length > 0) {
    console.log("\nFirst 50 potentially unused images:");
    for (const img of unusedImages.slice(0, 50)) {
      console.log(`  ${img}`);
    }
    if (unusedImages.length > 50) {
      console.log(`  ...and ${unusedImages.length - 50} more`);
    }
  }
};

main().catch((error) => {
  console.error("Failed to audit content images.");
  console.error(error);
  process.exitCode = 1;
});
