// Two devices, one learner. These rules decide what survives, so each one is
// checked against the case that would otherwise lose work silently.

import { mergeStates } from "../app/merge.js";
import { empty } from "../app/state.js";

let ran = 0, failed = 0;
const is = (got, want, what) => {
  ran += 1;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failed += 1;
    console.error(`  ✗ ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`);
  }
};
const ok = (v, what) => is(!!v, true, what);
const TODAY = "2026-11-30";
const q = (level, seen, wrong, lastAt, dueAt) => ({ level, seen, wrong, lastAt, dueAt });

const base = () => ({ ...empty(), updatedAt: 1000 });

// --- a question is known as well as the later answer says --------------------
{
  const mine = { ...base(), questions: { a: q(2, 2, 0, "2026-11-28", "2026-11-30") } };
  const theirs = { ...base(), questions: { a: q(4, 4, 0, "2026-11-29", "2026-12-06") } };
  is(mergeStates(mine, theirs, TODAY).questions.a.level, 4, "the later answer decides the level");
  is(mergeStates(theirs, mine, TODAY).questions.a.level, 4, "and it decides it from either side");
}
{
  const mine = { ...base(), questions: { a: q(3, 5, 1, TODAY, "2026-12-03") } };
  const theirs = { ...base(), questions: { a: q(1, 2, 2, TODAY, "2026-12-01") } };
  const merged = mergeStates(mine, theirs, TODAY).questions.a;
  is(merged.seen, 5, "answered on the same day: the side that has seen it more");
  is(merged.wrong, 2, "but a mistake made on either device is still a mistake");
}
{
  const mine = { ...base(), questions: { a: q(1, 1, 0, TODAY, TODAY) } };
  const theirs = { ...base(), questions: { b: q(1, 1, 0, TODAY, TODAY) } };
  is(Object.keys(mergeStates(mine, theirs, TODAY).questions).sort(), ["a", "b"],
     "questions only one side knows about are kept");
}

// --- totals of one shared history are never added up -------------------------
{
  const mine = { ...base(), points: 1240 };
  const theirs = { ...base(), points: 900 };
  is(mergeStates(mine, theirs, TODAY).points, 1240, "points take the larger, never the sum");
  is(mergeStates(theirs, mine, TODAY).points, 1240, "from either side");
}

// --- a chapter read is read; the first time is the true one ------------------
{
  const mine = { ...base(), chaptersRead: { "3083:g1": "2026-11-20" } };
  const theirs = { ...base(), chaptersRead: { "3083:g1": "2026-11-12", "3083:g2": "2026-11-25" } };
  const merged = mergeStates(mine, theirs, TODAY).chaptersRead;
  is(merged["3083:g1"], "2026-11-12", "the earlier reading date wins");
  is(merged["3083:g2"], "2026-11-25", "and a chapter read only there is kept");
}

// --- badges only ever go up --------------------------------------------------
{
  const mine = { ...base(), badges: { 3083: "gold" } };
  const theirs = { ...base(), badges: { 3083: "bronze", 1032: "silver" } };
  const merged = mergeStates(mine, theirs, TODAY).badges;
  is(merged["3083"], "gold", "a better badge is never replaced by a worse one");
  is(merged["1032"], "silver", "and one earned only there is kept");
  is(mergeStates(theirs, mine, TODAY).badges["3083"], "gold", "from either side");
}

// --- the streak stands where it was last counted -----------------------------
{
  const mine = { ...base(), streak: { days: 3, lastDay: "2026-11-28" } };
  const theirs = { ...base(), streak: { days: 12, lastDay: "2026-11-29" } };
  is(mergeStates(mine, theirs, TODAY).streak, { days: 12, lastDay: "2026-11-29" },
     "the more recently counted streak wins, even when it is longer");
  const same = mergeStates(
    { ...base(), streak: { days: 3, lastDay: TODAY } },
    { ...base(), streak: { days: 5, lastDay: TODAY } }, TODAY).streak;
  is(same, { days: 5, lastDay: TODAY }, "counted on the same day: the longer one");
}

// --- the day's tally only merges within the same day -------------------------
{
  const mine = { ...base(), day: { date: TODAY, points: 40, answered: 4, right: 3, dueAtStart: 14 } };
  const theirs = { ...base(), day: { date: TODAY, points: 90, answered: 9, right: 9, dueAtStart: 20 } };
  is(mergeStates(mine, theirs, TODAY).day,
     { date: TODAY, points: 90, answered: 9, right: 9, dueAtStart: 20 },
     "same day: the fuller tally");
  const stale = { ...base(), day: { date: "2026-11-20", points: 600, answered: 60, right: 60, dueAtStart: 99 } };
  is(mergeStates(mine, stale, TODAY).day.date, TODAY, "an old day never overwrites today");
  is(mergeStates(stale, theirs, TODAY).day.date, TODAY, "and today replaces an old one");
}

// --- the log keeps every day either side knows -------------------------------
{
  const mine = { ...base(), log: { "2026-11": { "28": { answered: 10, right: 9, points: 90, lessons: ["3083"], badges: [] } } } };
  const theirs = { ...base(), log: {
    "2026-11": { "28": { answered: 4, right: 4, points: 40, lessons: ["1032"], badges: ["bronze"] },
                 "29": { answered: 7, right: 6, points: 70, lessons: ["3083"], badges: [] } },
    "2026-10": { "31": { answered: 3, right: 3, points: 30, lessons: [], badges: [] } } } };
  const log = mergeStates(mine, theirs, TODAY).log;
  is(log["2026-11"]["28"].answered, 10, "the fuller record of a shared day");
  is(log["2026-11"]["28"].lessons.sort(), ["1032", "3083"], "lessons from both devices");
  is(log["2026-11"]["28"].badges, ["bronze"], "and a badge noted on only one");
  ok(log["2026-11"]["29"] && log["2026-10"]["31"], "days and months known to only one side survive");
}

// --- notes and flags are never dropped ---------------------------------------
{
  const mine = { ...base(), myQuestions: [{ id: "a", at: 2, text: "Warum Dativ?" }] };
  const theirs = { ...base(), myQuestions: [{ id: "b", at: 1, text: "Und hier?" }, { id: "a", at: 2, text: "Warum Dativ?" }] };
  is(mergeStates(mine, theirs, TODAY).myQuestions.map(x => x.id), ["b", "a"],
     "own questions are unioned by id and ordered oldest first");

  const flags = mergeStates(
    { ...base(), reminders: { "3083:u1": { at: null } } },
    { ...base(), reminders: { "3083:u1": { at: "2026-12-05" }, "3083:u7": { at: null } } }, TODAY).reminders;
  is(flags["3083:u1"], { at: "2026-12-05" }, "a flag with a date beats one without: it does something");
  ok(flags["3083:u7"], "and a flag set only there is kept");
}

// --- settings are a choice, so the newer side is meant -----------------------
{
  const mine = { ...base(), updatedAt: 100, settings: { name: "", accent: "violett" } };
  const theirs = { ...base(), updatedAt: 200, settings: { name: "Sofia", accent: "teal" } };
  const merged = mergeStates(mine, theirs, TODAY).settings;
  is(merged.accent, "teal", "the newer side's colour");
  is(merged.name, "Sofia", "and a name typed anywhere beats an empty one");
}

// --- merging is safe to repeat ------------------------------------------------
{
  const mine = { ...base(), points: 500, questions: { a: q(2, 2, 1, "2026-11-28", "2026-11-30") },
                 badges: { 3083: "silver" }, log: { "2026-11": { "28": { answered: 5, right: 4, points: 50, lessons: ["3083"], badges: [] } } } };
  const theirs = { ...base(), points: 700, questions: { a: q(4, 6, 0, "2026-11-29", "2026-12-06"), b: q(1, 1, 0, TODAY, TODAY) },
                   badges: { 3083: "gold" } };
  const once = mergeStates(mine, theirs, TODAY);
  const twice = mergeStates(once, theirs, TODAY);
  is(JSON.stringify(twice), JSON.stringify(once), "merging the same thing again changes nothing");
}

// --- the property that matters, on random pairs ------------------------------
// The cases above are the ones I thought of. This checks the promise itself
// against pairs I did not: whatever two states turn up, merging keeps every
// question either side knows, never lowers a total, never takes a badge away,
// and gives the same answer whichever side is merged into which.
{
  let seed = 20261130;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = list => list[Math.floor(rnd() * list.length)];
  const day = () => `2026-11-${String(10 + Math.floor(rnd() * 20)).padStart(2, "0")}`;

  const someState = () => {
    const state = { ...base(), updatedAt: Math.floor(rnd() * 1e6) };
    state.questions = {};
    for (let i = 0; i < 12; i += 1) {
      if (rnd() < 0.6) {
        const key = `u${1 + Math.floor(rnd() * 3)}-${i}`;
        state.questions[key] = q(Math.floor(rnd() * 7), 1 + Math.floor(rnd() * 6),
                                 Math.floor(rnd() * 3), day(), day());
      }
    }
    state.points = Math.floor(rnd() * 5000);
    state.badges = rnd() < 0.7 ? { 3083: pick(["bronze", "silver", "gold"]) } : {};
    state.streak = { days: Math.floor(rnd() * 30), lastDay: day() };
    state.log = { "2026-11": {} };
    for (let d = 0; d < 6; d += 1) {
      if (rnd() < 0.5) {
        state.log["2026-11"][String(10 + d)] =
          { answered: Math.floor(rnd() * 40), right: Math.floor(rnd() * 40),
            points: Math.floor(rnd() * 400), lessons: ["3083"], badges: [] };
      }
    }
    return state;
  };

  const RANK = ["bronze", "silver", "gold"];
  let rounds = 0;
  for (let n = 0; n < 300; n += 1) {
    const a = someState(), b = someState();
    const m = mergeStates(a, b, TODAY);

    for (const key of new Set([...Object.keys(a.questions), ...Object.keys(b.questions)])) {
      if (!m.questions[key]) { failed += 1; console.error(`  ✗ question ${key} lost`); }
    }
    if (m.points < Math.max(a.points, b.points)) { failed += 1; console.error("  ✗ points went down"); }
    if (m.streak.days < Math.min(a.streak.days, b.streak.days) &&
        m.streak.lastDay < Math.max(a.streak.lastDay, b.streak.lastDay)) {
      failed += 1; console.error("  ✗ streak lost its footing");
    }
    const bestBadge = Math.max(RANK.indexOf(a.badges["3083"]), RANK.indexOf(b.badges["3083"]));
    if (RANK.indexOf(m.badges["3083"]) !== bestBadge) { failed += 1; console.error("  ✗ badge downgraded"); }
    for (const d of new Set([...Object.keys(a.log["2026-11"]), ...Object.keys(b.log["2026-11"])])) {
      if (!m.log["2026-11"][d]) { failed += 1; console.error(`  ✗ logged day ${d} lost`); }
    }

    // Same result whichever way round, for everything that is not a tie-break.
    const flipped = mergeStates(b, a, TODAY);
    if (flipped.points !== m.points ||
        JSON.stringify(flipped.badges) !== JSON.stringify(m.badges) ||
        Object.keys(flipped.questions).length !== Object.keys(m.questions).length) {
      failed += 1; console.error("  ✗ merging the other way round gave something else");
    }
    rounds += 1;
  }
  ran += rounds;
  console.log(`  ${rounds} random pairs checked: nothing lost, nothing lowered`);
}

if (failed) { console.error(`\n${failed} of ${ran} checks failed`); process.exit(1); }
console.log(`merge: ok — ${ran} checks`);
