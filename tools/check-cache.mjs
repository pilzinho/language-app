// The service worker's precache list against what the app actually loads.
//
// A module renamed or added without touching sw.js keeps working online and
// silently stops working offline. Nobody notices that by hand, so this does:
// every entry must exist, and every file the app loads must be an entry.
//
// "What the app loads" is followed from the real entry points: the local
// links and scripts in index.html, the static imports from there on, the
// manifest and its icons, the avatars listed in app/avatars.js (whose paths
// are built at runtime), and the lessons listed in lessons/index.json (which
// app/lessons.js loads by name at runtime).
//
// It also checks the release: that sw.js and app/version.js carry the same
// version, and that no file has changed since that version was made. A
// changed file without a new version is a change installed copies never get.
// While working that is only a warning; `--strict`, run before merging to
// main, makes it a failure.

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join, normalize, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fingerprint, precacheList } from "./fingerprint.mjs";

const strict = process.argv.includes("--strict");

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(join(root, path), "utf8");
const rel = path => relative(root, path).split("\\").join("/");

let failed = 0;
const fail = message => { failed += 1; console.error(`  ✗ ${message}`); };

// --- the list, out of sw.js ------------------------------------------------

const sw = read("sw.js");
const listed = precacheList(sw);
if (!listed) {
  console.error("sw.js: no `const PRECACHE = [ … ];` found");
  process.exit(1);
}
const listedSet = new Set(listed);

for (const entry of listed) {
  if (/^[a-z]+:|^\/\//i.test(entry)) fail(`sw.js lists a remote URL: ${entry}`);
  else if (entry.startsWith("/")) fail(`sw.js lists an absolute path, which breaks under a subpath: ${entry}`);
  else if (!existsSync(join(root, entry))) fail(`sw.js lists a file that does not exist: ${entry}`);
}
if (listedSet.size !== listed.length) fail("sw.js lists a file twice");

// --- the release -------------------------------------------------------------

const version = sw.match(/const VERSION = "(\d+\.\d+\.\d+)";/)?.[1];
const shown = existsSync(join(root, "app/version.js"))
  ? read("app/version.js").match(/export const VERSION = "([^"]+)";/)?.[1] : null;
const recorded = sw.match(/^\/\/ Fingerprint: ([0-9a-f]+)$/m)?.[1];
let warning = null;

if (!version) fail("sw.js has no `const VERSION = \"x.y.z\";` — run node tools/release.mjs");
else if (shown !== version) fail(`app/version.js says ${shown}, sw.js says ${version} — run node tools/release.mjs`);
else if (recorded !== fingerprint(root)) {
  warning = `files changed since ${version}: run node tools/release.mjs <next version> before merging to main`;
  if (strict) fail(warning);
}

// --- what the app loads ------------------------------------------------------

const needed = new Set(["index.html"]);
const isLocal = url => !/^[a-z]+:|^\/\/|^#/i.test(url);

const html = read("index.html");
for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (isLocal(url)) needed.add(normalize(url).split("\\").join("/"));
}

// Static imports, followed from every script the page starts with.
const scripts = [...needed].filter(p => p.endsWith(".js"));
const seen = new Set();
while (scripts.length) {
  const file = scripts.pop();
  if (seen.has(file)) continue;
  seen.add(file);
  needed.add(file);
  if (!existsSync(join(root, file))) { fail(`loaded but missing on disk: ${file}`); continue; }
  const source = read(file);
  for (const [, spec] of source.matchAll(/(?:^|[\s;])(?:import|export)\s[^"'`;]*?from\s*["']([^"']+)["']|(?:^|[\s;])import\s*["']([^"']+)["']/gm)) {
    if (!spec.startsWith(".")) continue;
    scripts.push(rel(resolve(root, dirname(file), spec)));
  }
}

// The manifest and its icons.
if (needed.has("manifest.webmanifest")) {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  for (const key of ["start_url", "scope", "id"]) {
    if (manifest[key] && !isLocal(manifest[key])) fail(`manifest ${key} is not relative: ${manifest[key]}`);
    if (manifest[key]?.startsWith("/")) fail(`manifest ${key} is absolute, which breaks under a subpath: ${manifest[key]}`);
  }
  for (const icon of manifest.icons ?? []) {
    if (icon.src.startsWith("/")) fail(`manifest icon is absolute: ${icon.src}`);
    if (!existsSync(join(root, icon.src))) fail(`manifest icon missing on disk: ${icon.src}`);
    needed.add(icon.src);
  }
} else {
  fail("index.html does not link manifest.webmanifest");
}

// The avatars: their paths are built at runtime from the list in
// app/avatars.js, so they are read from there. The list, the files on disk
// and the precache list must be the same 22 (or however many) — a file the
// list lacks can never be picked, an id without a file is a broken picture.
const { AVATARS, DEFAULT_AVATAR, avatarPath } = await import(pathToFileURL(join(root, "app/avatars.js")).href);
// The default is none (an outline figure), or else one of the pictures.
if (DEFAULT_AVATAR && !AVATARS.includes(DEFAULT_AVATAR)) fail(`app/avatars.js: the default ${DEFAULT_AVATAR} is not in the list`);
if (new Set(AVATARS).size !== AVATARS.length) fail("app/avatars.js lists an avatar twice");
for (const id of AVATARS) {
  if (!existsSync(join(root, avatarPath(id)))) fail(`avatar without a file: ${avatarPath(id)}`);
  needed.add(avatarPath(id));
}
for (const file of readdirSync(join(root, "images/avatars")).filter(f => f.endsWith(".png"))) {
  if (!AVATARS.includes(file.slice(0, -4))) fail(`images/avatars/${file} is not in app/avatars.js`);
}

// The lessons, loaded by name from the index.
needed.add("lessons/index.json");
const index = JSON.parse(read("lessons/index.json"));
for (const lesson of index.lessons ?? []) needed.add(`lessons/${lesson.file}`);

// pwa.js registers the worker by a path built at runtime; check it is there.
if (!/new URL\("\.\.\/sw\.js", import\.meta\.url\)/.test(read("app/pwa.js"))) {
  fail("app/pwa.js no longer registers ../sw.js relative to itself");
}

for (const file of [...needed].sort()) {
  if (!listedSet.has(file)) fail(`loaded by the app but not in the precache list: ${file}`);
}

// Every module under app/ is in the shell, even one nothing imports yet:
// an import added later must not be the first time anyone thinks of the cache.
const walk = dir => readdirSync(join(root, dir), { withFileTypes: true })
  .flatMap(d => d.isDirectory() ? walk(`${dir}/${d.name}`) : [`${dir}/${d.name}`]);
for (const file of walk("app").filter(f => f.endsWith(".js"))) {
  if (!listedSet.has(file)) fail(`module under app/ not in the precache list: ${file}`);
}

if (failed) {
  console.error(`check-cache: ${failed} problem${failed === 1 ? "" : "s"}`);
  process.exit(1);
}
console.log(`ok  (${listed.length} files precached, ${needed.size} loaded, version ${version})`);
if (warning) console.log(`  ! ${warning}`);
