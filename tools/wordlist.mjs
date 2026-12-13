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
//   node tools/wordlist.mjs coverage              which list words the exercises use, how often
//   node tools/wordlist.mjs suggest <prep|regex> [--kind verb|noun|other] [--all]
//                                                 list words that fit, the least-used first
//
// coverage reads every lesson in lessons/index.json and counts the gloss.word
// of each item (see lessons/FORMAT.md, "Items"). It is derived from the lesson
// files each time and never stored: no second list to drift. It prints the
// words used, most-used first; how many of the list's entries are covered; and
// every gloss.word that matches no entry (a typo, or a word not on the list).
// A gloss.word matches an entry when it is the entry's word, or becomes it once
// trailing words are dropped ("abhängen von" → "abhängen"), or when an entry
// that carries its preposition starts with it ("sich verlassen" → "sich verlassen auf").
//
// suggest answers the question while writing an item: which list words go with
// this preposition, and which have been used least so far. A bare word such as
// "auf" counts where it stands before another word in an example sentence (so
// not a separable prefix, "Er hört auf."), or as "(auf)" in the headword;
// anything else is taken as a regex. Output: times used in the exercises, number of the
// entry's example sentences that match, headword, English. Shows the first 40
// unless --all. It only shows the spread; whether a word fits is judgement.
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

// The list entry a gloss.word names: the word itself, or with trailing words
// dropped, so "sich beteiligen an" finds "sich beteiligen".
function entryFor(byWord, word) {
  const parts = fold(word).trim().split(/\s+/);
  while (parts.length) {
    const e = byWord.get(parts.join(" "));
    if (e) return e;
    parts.pop();
  }
  // The list also has a few entries with their preposition, "sich verlassen auf":
  // the gloss leaves the preposition out, so it finds them by their start.
  const head = fold(word).trim() + " ";
  return [...byWord.values()].find(e => fold(e.word).startsWith(head)) ?? null;
}

// How often each entry is some item's gloss.word, over every lesson in the index.
async function usage(entries) {
  const byWord = new Map(entries.map(e => [fold(e.word), e]));
  const root = resolve(dirname(OUT), "../lessons");
  const index = JSON.parse(readFileSync(resolve(root, "index.json"), "utf8"));
  const counts = new Map(), unknown = new Map();
  for (const l of index.lessons) {
    const lesson = (await import(pathToFileURL(resolve(root, l.file)).href)).default;
    for (const ex of lesson.exercises) for (const it of ex.items) {
      if (!it.gloss?.word) continue;
      // An Austrian word that is not on the list stands for the German one.
      const german = it.inGermany?.[it.gloss.word];
      const own = entryFor(byWord, it.gloss.word);
      const listed = own || !german ? it.gloss.word : german;
      const e = own ?? entryFor(byWord, listed);
      if (e) counts.set(e, (counts.get(e) ?? 0) + 1);
      else unknown.set(listed, [...(unknown.get(listed) ?? []), `${l.id} ${it.key}`]);
    }
  }
  return { counts, unknown };
}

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
} else if (cmd === "coverage") {
  const { entries } = load();
  const { counts, unknown } = await usage(entries);
  const used = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].headword.localeCompare(b[0].headword, "de"));
  const total = used.reduce((n, [, c]) => n + c, 0);
  for (const [e, c] of used) console.log(`${String(c).padStart(4)}  ${e.word} — ${e.english}`);
  console.log(`\n${used.length} of ${entries.length} entries covered, ${total} items with a list word`);
  if (unknown.size) {
    console.log(`\nnot on the list (${unknown.size}):`);
    for (const [w, where] of unknown) console.log(`  "${w}" in ${where.join(", ")}`);
  }
} else if (cmd === "suggest") {
  const kindAt = args.indexOf("--kind");
  const kind = kindAt >= 0 ? args[kindAt + 1] : null;
  const all = args.includes("--all");
  const pattern = args.filter((a, i) => !a.startsWith("--") && !(kindAt >= 0 && i === kindAt + 1)).join(" ");
  if (!pattern) { console.error("usage: node tools/wordlist.mjs suggest <prep|regex> [--kind verb|noun|other] [--all]"); process.exit(2); }
  // A bare preposition counts only where a word follows it, so a separable
  // prefix at the end of a clause ("Er hört auf.") is not taken for one; in
  // the headword only as the deck's own note, "(auf)".
  const bare = /^\p{L}+$/u.test(pattern);
  const inSentence = bare ? new RegExp(`(?<!\\p{L})${pattern}\\s+\\p{L}`, "iu") : new RegExp(pattern, "iu");
  const inHead = bare ? new RegExp(`\\(${pattern}\\)`, "iu") : inSentence;
  const { entries } = load();
  const { counts } = await usage(entries);
  const rows = entries
    .filter(e => !kind || e.kind === kind)
    .map(e => ({ e, used: counts.get(e) ?? 0, hits: (inHead.test(e.headword) ? 1 : 0) + e.examples.filter(x => inSentence.test(x.de)).length }))
    .filter(r => r.hits > 0)
    .sort((a, b) => a.used - b.used || b.hits - a.hits || a.e.word.localeCompare(b.e.word, "de"));
  const shown = all ? rows : rows.slice(0, 40);
  console.log("used  hits  word");
  for (const r of shown) console.log(`${String(r.used).padStart(4)}  ${String(r.hits).padStart(4)}  ${r.e.headword} — ${r.e.english}`);
  if (shown.length < rows.length) console.log(`… ${rows.length - shown.length} more (--all)`);
} else {
  console.error("usage: node tools/wordlist.mjs import <export.txt> | find <regex> | has <word> … | check lessons/<id>.js | coverage | suggest <prep|regex>");
  process.exit(2);
}
