// What a release covers, as one short hash. Shared by tools/release.mjs, which
// writes it into sw.js, and tools/check-cache.mjs, which compares it.
//
// It covers every precached file and sw.js itself (minus the line that holds
// the fingerprint). Text is hashed with Unix line endings, so a checkout that
// turned them into CRLF gives the same answer.

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?)$/i;
export const FINGERPRINT_LINE = /^\/\/ Fingerprint: [0-9a-f]+$/m;

/** The precache list, read out of the source of sw.js. */
export function precacheList(sw) {
  const block = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
  return block ? [...block[1].matchAll(/"([^"]+)"/g)].map(m => m[1]) : null;
}

export function fingerprint(root) {
  const sw = readFileSync(join(root, "sw.js"), "utf8");
  const files = [...precacheList(sw)].sort();
  const hash = createHash("sha256");
  const text = s => s.replace(/\r\n/g, "\n");
  // The whole line goes, newline included, so sw.js hashes the same before
  // release.mjs adds the line as after.
  hash.update(`sw.js\0${text(sw).replace(/^\/\/ Fingerprint: [0-9a-f]+\n/m, "")}\0`);
  for (const file of files) {
    const bytes = readFileSync(join(root, file));
    hash.update(`${file}\0`);
    hash.update(BINARY.test(file) ? bytes : text(bytes.toString("utf8")));
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 16);
}
