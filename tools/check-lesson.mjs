// Checks one lesson file against the contract in lessons/FORMAT.md.
// Usage: node tools/check-lesson.mjs lessons/3083.js
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const LEVELS = ["easy", "medium", "hard"];
const TYPES = ["gap", "choice", "build"];
const MIN_POOL = { gap: 20, choice: 20, build: 15 };

const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

const path = process.argv[2];
if (!path) {
  console.error("usage: node tools/check-lesson.mjs lessons/<id>.js");
  process.exit(2);
}

const lesson = (await import(pathToFileURL(resolve(path)).href)).default;

for (const field of ["id", "code", "title", "level", "language"]) {
  if (!lesson[field]) fail("lesson", `missing "${field}"`);
}
if (!Array.isArray(lesson.topics)) fail("lesson", `"topics" must be an array`);
if (!Array.isArray(lesson.buildsOn)) fail("lesson", `"buildsOn" must be an array`);

const chapterIds = new Set();
for (const [i, c] of (lesson.chapters ?? []).entries()) {
  const at = `chapter ${i + 1}`;
  if (!c.id) fail(at, "missing id");
  if (chapterIds.has(c.id)) fail(at, `duplicate id "${c.id}"`);
  chapterIds.add(c.id);
  if (!c.title) fail(at, "missing title");
  if (!LEVELS.includes(c.difficulty)) fail(at, `difficulty must be one of ${LEVELS.join(", ")}`);
  if (!c.html || c.html.length < 40) fail(at, "html missing or suspiciously short");
  // A chapter is reading material. Navigation belongs to the app: a link or a
  // button in here either points nowhere or fights the router for the hash.
  for (const tag of c.html.match(/<a\b|<button\b|onclick=/g) ?? []) {
    fail(at, `html carries "${tag}" — chapters hold no links, buttons or handlers`);
  }
  // A group heading folds everything up to the next one. So in a chapter that
  // has group headings, nothing may come between the first heading and the
  // start of the chapter except its opening text — rows above the first
  // heading would belong to no group and stay open while the rest folds.
  const firstHead = c.html.indexOf('<h3 class="grp">');
  if (firstHead >= 0 && c.html.slice(0, firstHead).includes('class="rows"')) {
    fail(at, "rows appear before the first group heading, so they sit in no group");
  }
}
if (chapterIds.size === 0) fail("lesson", "no chapters");

const keys = new Map();
const exerciseIds = new Set();

for (const [i, e] of (lesson.exercises ?? []).entries()) {
  const at = `exercise ${e.id ?? i + 1}`;
  if (!e.id) fail(at, "missing id");
  if (exerciseIds.has(e.id)) fail(at, `duplicate id "${e.id}"`);
  exerciseIds.add(e.id);
  if (!e.title) fail(at, "missing title");
  if (!TYPES.includes(e.type)) fail(at, `type must be one of ${TYPES.join(", ")}`);
  if (!LEVELS.includes(e.difficulty)) fail(at, `difficulty must be one of ${LEVELS.join(", ")}`);
  if (!e.instruction) fail(at, "missing instruction");
  if (!Number.isInteger(e.pick) || e.pick < 1) fail(at, "pick must be a positive integer");

  for (const need of e.needs ?? []) {
    if (!chapterIds.has(need)) fail(at, `needs unknown chapter "${need}"`);
  }

  const items = e.items ?? [];
  const min = MIN_POOL[e.type] ?? 15;
  if (items.length < min) fail(at, `pool has ${items.length} items, wants at least ${min}`);
  if (e.pick > items.length) fail(at, `pick ${e.pick} is larger than the pool (${items.length})`);

  // New questions are drawn in file order, and a round keeps that order. A
  // stretch of one answer in the file is a round where the learner can stop
  // reading and tap the same thing every time.
  const answerOf = it => e.type === "choice" ? String(it.answer)
    : e.type === "gap" ? (String(it.text ?? "").match(/\{[^}]*\}/g) ?? []).join("").toLowerCase()
      : null;
  const answers = items.map(answerOf);
  if (e.type !== "build" && new Set(answers).size > 1) {
    let run = 1;
    for (let j = 1; j < answers.length; j++) {
      run = answers[j] === answers[j - 1] ? run + 1 : 1;
      if (run === 5) fail(at, `five items in a row from ${items[j - 4].key} have the same answer; mix the order`);
    }
  }
  // With options on each item, where the right one sits is a pattern of its
  // own: 0, 1, 0, 1 … is learnt in two rounds.
  const own = items.filter(it => Array.isArray(it.options));
  if (e.type === "choice" && own.length >= 6) {
    const at3 = own.map(it => it.answer);
    if ([2, 3, 4].some(k => at3.every((v, j) => v === at3[j % k])))
      fail(at, "the right option moves through the positions in a fixed cycle; place it irregularly");
    let run = 1;
    for (let j = 1; j < at3.length; j++) {
      run = at3[j] === at3[j - 1] ? run + 1 : 1;
      if (run === 4) { fail(at, `the right option is in the same place four times in a row from ${own[j - 3].key}`); break; }
    }
  }

  const seen = new Set();
  for (const [j, it] of items.entries()) {
    const iat = `${at} item ${it.key ?? j + 1}`;
    if (!it.key) fail(iat, "missing key");
    else if (keys.has(it.key)) fail(iat, `key "${it.key}" also used in ${keys.get(it.key)}`);
    else keys.set(it.key, at);
    if (!it.why && e.type !== "build") fail(iat, "missing why");
    // gloss names the item's word from the learner's word list and its English
    // meaning. The word must be one the learner can see: in the sentence, the
    // cards or the hint, so a view can make it tappable.
    if (it.gloss !== undefined) {
      const g = it.gloss;
      if (!g || typeof g.word !== "string" || !g.word.trim()) fail(iat, "gloss needs a word");
      else {
        const seen = [it.text, it.hint, ...(it.cards ?? []), ...(it.accepted ?? [])]
          .filter(Boolean).join(" ").replace(/[{}|]/g, " ").toLowerCase();
        if (!seen.includes(g.word.toLowerCase())) fail(iat, `gloss word "${g.word}" is not in the text, cards or hint`);
      }
      if (!g || typeof g.en !== "string" || !g.en.trim()) fail(iat, "gloss needs an English meaning in en");
    }

    if (it.inGermany !== undefined) {
      const seen = [it.text, it.hint, ...(it.cards ?? [])]
        .filter(Boolean).join(" ").replace(/[{}|]/g, " ").toLowerCase();
      if (!it.inGermany || typeof it.inGermany !== "object" || Array.isArray(it.inGermany)
          || !Object.keys(it.inGermany).length) fail(iat, "inGermany maps a word in the text to the German one");
      else for (const [word, de] of Object.entries(it.inGermany)) {
        if (!seen.includes(word.toLowerCase())) fail(iat, `inGermany word "${word}" is not in the text, cards or hint`);
        if (typeof de !== "string" || !de.trim()) fail(iat, `inGermany needs the German word for "${word}"`);
      }
    }

    if (e.type === "build") {
      if (!Array.isArray(it.cards) || it.cards.length < 2) fail(iat, "needs at least two cards");
      if (!Array.isArray(it.accepted) || it.accepted.length === 0) fail(iat, "needs accepted sentences");
      for (const sentence of it.accepted ?? []) {
        const left = [...(it.cards ?? [])];
        let rest = sentence.replace(/[?!.]$/, "");
        for (const card of [...left].sort((a, b) => b.length - a.length)) {
          const at0 = rest.toLowerCase().indexOf(card.toLowerCase());
          if (at0 === -1) { fail(iat, `"${sentence}" does not use the card "${card}"`); break; }
          rest = rest.slice(0, at0) + rest.slice(at0 + card.length);
          left.splice(left.indexOf(card), 1);
        }
        if (rest.replace(/\s+/g, "").length) fail(iat, `"${sentence}" has text beyond the cards`);
      }
      // Accepted sentences carry no terminal punctuation: the view adds "." or,
      // when question is set, "?". A stray mark here would break the comparison.
      for (const sentence of it.accepted ?? []) {
        if (/[.?!]$/.test(sentence.trim()))
          fail(iat, `"${sentence}" must not end with punctuation`);
      }
    } else if (e.type === "choice") {
      const options = it.options ?? e.options;
      if (!Array.isArray(options) || options.length < 2) fail(iat, "needs at least two options");
      if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= (options?.length ?? 0))
        fail(iat, `answer ${it.answer} is outside the options`);
      if (!it.text) fail(iat, "missing text");
    } else {
      if (!it.text) fail(iat, "missing text");
      else if (!/\{[^}]+\}/.test(it.text)) fail(iat, "no blank marked with { }");
      // Only an exact repeat is a mistake. The same frame with a different
      // blank is the point of the contrast exercises:
      // "{Worauf} wartet ihr?" next to "{Auf wen} wartet ihr?".
      if (seen.has(it.text)) fail(iat, "same sentence as an earlier item");
      seen.add(it.text);
    }
  }
}

if (problems.length) {
  console.error(`${path}: ${problems.length} problem${problems.length === 1 ? "" : "s"}`);
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}

const items = (lesson.exercises ?? []).reduce((n, e) => n + e.items.length, 0);
console.log(`${path}: ok — ${lesson.chapters.length} chapters, ${lesson.exercises.length} exercises, ${items} items`);
