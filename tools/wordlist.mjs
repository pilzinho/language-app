// The learner's B1 word list, as a tool for writing lessons.
//
// The list comes as an Anki export (tab-separated, fields quoted with doubled
// quotes). It is not ours to publish, so it stays out of git: the export and
// the JSON made from it live in wordlist/, which .gitignore leaves out. Use it
// to pick the words a lesson's examples are built from, not to copy sentences.
//
//   node tools/wordlist.mjs import <export.txt>   writes wordlist/b1.json
//   node tools/wordlist.mjs find <regex>          entries whose word or sentences match
//   node tools/wordlist.mjs has <word> …          which words are on the list
//   node tools/wordlist.mjs check lessons/<id>.js which nouns of a lesson are on the list
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";

const OUT = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "../wordlist/b1.json");

function parseExport(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === "\t") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.length > 1 && !r[0].startsWith("#"));
}

// Columns of the export: 0 headword with forms, 1 English, 2 bare word,
// 3 article, 4 plural, 5 short form, 6–23 up to nine example pairs (German,
// English), 24 the deck's own number for the note.
function toEntry(r) {
  const examples = [];
  for (let c = 6; c < 24; c += 2) {
    if (r[c]) examples.push({ de: r[c].trim(), en: (r[c + 1] ?? "").trim() });
  }
  const article = r[3] || null;
  const isVerb = !article && /,.*\b(hat|ist)\b/.test(r[0]);
  return {
    id: r[24],
    word: r[2].trim(),
    headword: r[0].trim(),
    kind: article ? "noun" : isVerb ? "verb" : "other",
    article,
    plural: r[4] || null,
    english: r[1].trim(),
    examples,
  };
}

function load() {
  try { return JSON.parse(readFileSync(OUT, "utf8")); }
  catch { console.error(`no ${OUT} yet: run "node tools/wordlist.mjs import <export.txt>" first`); process.exit(2); }
}

const fold = s => s.toLowerCase().normalize("NFC");

const [cmd, ...args] = process.argv.slice(2);

if (cmd === "import") {
  const entries = parseExport(readFileSync(args[0], "utf8")).map(toEntry);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ source: "B1 Wortliste (DTZ/Goethe), Anki export", entries }, null, 1) + "\n");
  const kinds = Object.groupBy(entries, e => e.kind);
  console.log(`${OUT}: ${entries.length} entries (${kinds.noun?.length ?? 0} nouns, ${kinds.verb?.length ?? 0} verbs, ${kinds.other?.length ?? 0} other), ${entries.reduce((n, e) => n + e.examples.length, 0)} sentences`);
} else if (cmd === "find") {
  const re = new RegExp(args.join(" "), "i");
  for (const e of load().entries) {
    const hits = e.examples.filter(x => re.test(x.de));
    if (re.test(e.word) || hits.length) {
      console.log(`${e.headword} — ${e.english}`);
      for (const x of hits) console.log(`    ${x.de}`);
    }
  }
} else if (cmd === "has") {
  const byWord = new Map(load().entries.map(e => [fold(e.word), e]));
  for (const w of args) {
    const e = byWord.get(fold(w));
    console.log(e ? `yes  ${e.headword}` : `no   ${w}`);
  }
} else if (cmd === "check") {
  const lesson = (await import(pathToFileURL(resolve(args[0])).href)).default;
  const byWord = new Map(load().entries.map(e => [fold(e.word), e]));
  const text = [
    ...lesson.chapters.map(c => c.html.replace(/<[^>]+>/g, " ")),
    ...lesson.exercises.flatMap(e => e.items.map(i => [i.text, ...(i.cards ?? []), ...(i.accepted ?? [])].join(" "))),
  ].join(" ").replace(/[{}|]/g, " ");
  // Capitalised words that are not the first of a sentence are the nouns.
  const nouns = new Set([...text.matchAll(/(?<![.!?:]\s)(?<=\s)([A-ZÄÖÜ][a-zäöüß]+)/g)].map(m => m[1]));
  const on = [], off = [];
  for (const n of [...nouns].sort()) (byWord.has(fold(n)) ? on : off).push(n);
  console.log(`on the list (${on.length}): ${on.join(", ")}`);
  console.log(`\nnot on the list (${off.length}): ${off.join(", ")}`);
} else {
  console.error("usage: node tools/wordlist.mjs import <export.txt> | find <regex> | has <word> … | check lessons/<id>.js");
  process.exit(2);
}
