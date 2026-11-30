/**
 * Small fixes to nuxt-studio's editor (served from node_modules/nuxt-studio/dist/app).
 * Runs after every `npm install` (see "postinstall" in package.json), so local and
 * Vercel builds both serve the patched editor. Safe to run repeatedly.
 *
 * 1. Race times: when a page is opened in the visual editor, any `:word:` in the text is
 *    treated as an emoji shortcode and replaced with `lookup(word) || original`. Studio's
 *    emoji lookup returns the word itself when there is no matching emoji, so the
 *    fallback never applies and the colons are dropped: "1:00:22" becomes "10022", even
 *    if nobody edits the page. The lookup is changed to return undefined for unknown
 *    names, which is what its callers already expect.
 *
 * 2. Newest first: the file tree sorts names A-Z, so news years, media library months and
 *    dated files run oldest first. Folders named as four-digit years (2026) or months
 *    (01-12), and files whose names start with a date (2026-11-15-race-reports), are
 *    sorted newest first instead.
 *
 * When upgrading nuxt-studio, check these are still needed and still applied: open a
 * page containing a time such as 1:00:22 in /admin and confirm it isn't listed as a
 * change, and that the news folders and posts start with the latest.
 */
import fs from "node:fs";
import path from "node:path";

const label = "[patch-nuxt-studio]";
const appDir = path.resolve("node_modules/nuxt-studio/dist/app");

if (!fs.existsSync(appDir)) {
  console.log(`${label} nuxt-studio is not installed; nothing to patch.`);
  process.exit(0);
}

const read = (name) => fs.readFileSync(path.join(appDir, name), "utf8");
const write = (name, source) => fs.writeFileSync(path.join(appDir, name), source);
const warn = (message) => console.warn(`${label} WARNING: ${message}`);

// 1. Emoji lookup: function d(o){return g.get(o)||o}  ->  function d(o){return g.get(o)}
{
  const buggyLookup = /function ([\w$]+)\(([\w$]+)\)\{return ([\w$]+)\.get\(\2\)\|\|\2\}/g;
  const emojiModules = fs
    .readdirSync(appDir)
    .filter((name) => /^emoji-.*\.js$/.test(name) && read(name).includes("shortcodes"));

  if (emojiModules.length === 0) {
    warn("could not find the emoji modules, so the race time fix was not applied.");
  } else {
    let patched = 0;
    for (const name of emojiModules) {
      const source = read(name);
      const fixed = source.replace(buggyLookup, "function $1($2){return $3.get($2)}");
      if (fixed !== source) {
        write(name, fixed);
        patched++;
        console.log(`${label} fixed the emoji lookup in ${name}`);
      }
    }
    if (patched === 0) console.log(`${label} emoji lookup already fixed.`);
  }
}

// 2. File tree order: newest first for year folders (2026), month folders (01-12) and
//    dated files (2026-11-15-...).
{
  const marker = "/*striders:newest-first-v3*/";
  // The tree insertion comparator, e.g. t.name.localeCompare(e[o].name)<0
  const comparator = /([\w$]+)\.name\.localeCompare\(([\w$]+)\[([\w$]+)\]\.name\)<0/g;
  // Any earlier version of this patch (e.g. in Vercel's cached node_modules) is restored
  // to the original comparator first, then patched as normal. Every version has the form
  // /*striders:...*/(<condition>?<other>.name.localeCompare(<node>.name):<node>.name.localeCompare(<other>.name))<0
  const earlierVersion =
    /\/\*striders:[\w-]+\*\/\([\s\S]*?:([\w$]+)\.name\.localeCompare\(([\w$]+)\[([\w$]+)\]\.name\)\)<0/;
  // A four-digit year or a month (01-12) on its own, or a name starting with a full date.
  const newestFirstName = "/^(\\d{4}|0[1-9]|1[0-2])$|^\\d{4}-\\d{2}-\\d{2}/";
  let source = fs.existsSync(path.join(appDir, "main.js")) ? read("main.js") : "";

  if (source.includes(marker)) {
    console.log(`${label} years, months and posts already sorted newest first.`);
  } else {
    source = source.replace(earlierVersion, "$1.name.localeCompare($2[$3].name)<0");
    const matches = [...source.matchAll(comparator)];
    if (matches.length !== 1) {
      warn(`expected one file tree comparator in main.js but found ${matches.length}, so the file tree keeps the default order.`);
    } else {
      const fixed = source.replace(comparator, (_, node, list, index) => {
        const other = `${list}[${index}]`;
        const sortsNewestFirst = (name) => `${newestFirstName}.test(${name}.name)`;
        return `${marker}(${sortsNewestFirst(node)}&&${sortsNewestFirst(other)}?${other}.name.localeCompare(${node}.name):${node}.name.localeCompare(${other}.name))<0`;
      });
      write("main.js", fixed);
      console.log(`${label} sorted years, months and posts newest first in main.js`);
    }
  }
}
