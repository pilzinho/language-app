// Makes a release: sets the version and records which files it covers.
//
//   node tools/release.mjs 0.1.1
//
// The version is written to sw.js, where a change of bytes is what makes
// installed copies fetch the new release, and to app/version.js, where the
// account screen shows it. Then the fingerprint of every file the release
// covers goes into sw.js, so tools/check-cache.mjs can tell when files have
// changed since.
//
// Versions: 0.x.y while the app is in beta, 1.0.0 when it is not.
// Bump the last number for fixes, the middle one for something new.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fingerprint, FINGERPRINT_LINE } from "./fingerprint.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

const next = process.argv[2];
if (!SEMVER.test(next ?? "")) {
  console.error("usage: node tools/release.mjs <major.minor.patch>, e.g. 0.1.1");
  process.exit(1);
}

const swPath = join(root, "sw.js");
let sw = readFileSync(swPath, "utf8");
const current = sw.match(/const VERSION = "([^"]+)";/)?.[1];

const parts = v => v?.match(SEMVER)?.slice(1).map(Number) ?? null;
const was = parts(current);
const now = parts(next);
// The first number that differs decides; none differing means the same version.
const i = was ? now.findIndex((n, k) => n !== was[k]) : 0;
if (was && (i === -1 || now[i] < was[i])) {
  console.error(`${next} is not newer than ${current}`);
  process.exit(1);
}

// Both changelogs have to say what this version is: the developers' list and
// the learner's. A release without them is the one nobody can explain later.
const changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
const changes = readFileSync(join(root, "app/changes.js"), "utf8");
const missing = [
  !new RegExp(`^## ${next.replace(/\./g, "\\.")} `, "m").test(changelog) && `CHANGELOG.md has no "## ${next} — <date>" entry`,
  !changes.includes(`version: "${next}"`) && `app/changes.js has no entry with version: "${next}"`
].filter(Boolean);
if (missing.length) {
  for (const line of missing) console.error(line);
  process.exit(1);
}

const eol = sw.includes("\r\n") ? "\r\n" : "\n";
sw = sw.replace(/const VERSION = "[^"]+";/, `const VERSION = "${next}";`);
writeFileSync(swPath, sw);

const versionPath = join(root, "app/version.js");
const versionSource = readFileSync(versionPath, "utf8");
writeFileSync(versionPath, versionSource.replace(/export const VERSION = "[^"]+";/,
  `export const VERSION = "${next}";`));

// Hashed after both files carry the new version, since both are covered.
const print = fingerprint(root);
sw = readFileSync(swPath, "utf8");
sw = FINGERPRINT_LINE.test(sw)
  ? sw.replace(FINGERPRINT_LINE, `// Fingerprint: ${print}`)
  : sw.replace(/(const VERSION = "[^"]+";)/, `$1${eol}// Fingerprint: ${print}`);
writeFileSync(swPath, sw);

console.log(`${current ?? "–"} → ${next}  (fingerprint ${print})`);
