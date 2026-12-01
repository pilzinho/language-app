// Checks the answer rules against the real lesson, not against invented data:
// a rule that only works on examples written for it is not a rule.

import { readFile } from "node:fs/promises";
import { modeOf, gapAnswers, gapParts, optionsOf, same, check, solutionOf } from "../app/answers.js";
import lesson from "../lessons/3083.js";

// The unit checks below name items of 3083 on purpose. The sweep at the end
// runs over every lesson in the index, so a new lesson cannot ship with an
// item that has no reachable right answer.
const index = JSON.parse(await readFile(new URL("../lessons/index.json", import.meta.url), "utf8"));
const lessons = [];
for (const entry of index.lessons) lessons.push((await import(`../lessons/${entry.file}`)).default);

let ran = 0, failed = 0;
const is = (got, want, what) => {
  ran += 1;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { failed += 1; console.error(`  ✗ ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`); }
};
const ok = (value, what) => is(!!value, true, what);
const ex = id => lesson.exercises.find(e => e.id === id);
const item = (id, n = 0) => ex(id).items[n];

// --- which mode each exercise is answered in --------------------------------
is(modeOf(ex("u1")), "pick", "a gap with a bank is picked");
is(modeOf(ex("u4")), "type", "a gap without a bank is typed");
is(modeOf(ex("u3")), "choice", "a choice is chosen");
is(modeOf(ex("u8")), "build", "cards are built");

// --- reading a gap ----------------------------------------------------------
is(gapAnswers(item("u1")), ["über"], "one spelling");
is(gapAnswers(item("u7")), ["darauf", "drauf"], "two spellings, both accepted");
is(gapParts(item("u1")), ["Er ärgert sich ", " den Stau."], "the sentence around the gap");
is(gapParts(item("u5")), ["", " wartet ihr schon lange?"], "a gap at the start leaves nothing before it");

// --- comparing ---------------------------------------------------------------
ok(same("über", " Über "), "case and outer spaces do not matter");
ok(same("auf wen", "Auf  wen"), "nor a doubled space inside");
ok(same("darauf", "darauf."), "nor a full stop the learner added");
ok(!same("uber", "über"), "but an umlaut does: that is the lesson");
ok(!same("drauf", "darauf"), "and two different words are two different words");

// --- answering, through the one entry point ---------------------------------
ok(check(ex("u1"), item("u1"), ex("u1").bank.indexOf("über")), "picking the right word from the bank");
ok(!check(ex("u1"), item("u1"), ex("u1").bank.indexOf("auf")), "picking a wrong one");
ok(check(ex("u4"), item("u4"), "den"), "typing the right article");
ok(check(ex("u4"), item("u4"), "DEN "), "typed sloppily, still right");
ok(!check(ex("u4"), item("u4"), "dem"), "typing a wrong one");
ok(check(ex("u7"), item("u7"), "drauf"), "the spoken form counts too");
ok(check(ex("u3"), item("u3"), 0), "choosing the right option");
ok(!check(ex("u3"), item("u3"), 1), "choosing the wrong one");
ok(check(ex("u6"), item("u6"), 1), "a choice with its own options");
ok(check(ex("u8"), item("u8"), ["Ich", "freue", "mich", "auf den Urlaub"]), "building the first accepted sentence");
ok(check(ex("u8"), item("u8"), ["Auf den Urlaub", "freue", "ich", "mich"]), "and the other accepted order");
ok(!check(ex("u8"), item("u8"), ["freue", "ich", "mich", "auf den Urlaub"]), "a wrong order is wrong");
ok(!check(ex("u1"), item("u1"), null), "no answer is not an answer");
ok(!check(ex("u8"), item("u8"), []), "nor is an empty sentence");

// --- the solution shown after a mistake -------------------------------------
is(solutionOf(ex("u1"), item("u1")), "über", "the word for a gap");
is(solutionOf(ex("u3"), item("u3")), "Akkusativ", "the option for a choice");
is(solutionOf(ex("u8"), item("u8")), "Ich freue mich auf den Urlaub", "the sentence for a build");

// --- every item in the lesson can be answered correctly ---------------------
// The real guard: if any item has no reachable right answer, it is broken data
// and a learner would be stuck on it forever.
let checked = 0;
for (const each of lessons) {
  for (const exercise of each.exercises) {
    for (const it of exercise.items) {
      const mode = modeOf(exercise, it);
      let response;
      if (mode === "build") response = it.accepted[0].split(" ");
      else if (mode === "choice") response = it.answer;
      else if (mode === "pick") response = optionsOf(exercise, it).findIndex(o => same(o, gapAnswers(it)[0]));
      else response = gapAnswers(it)[0];

      const right = mode === "build"
        ? it.accepted.some(s => check(exercise, it, s.split(" ")))
        : check(exercise, it, response);
      if (!right) { failed += 1; console.error(`  ✗ ${each.id} ${it.key} (${mode}) has no reachable right answer`); }
      checked += 1;
    }
  }
}
ran += checked;

if (failed) {
  console.error(`\n${failed} of ${ran} checks failed`);
  process.exit(1);
}
console.log(`answers: ok — ${ran} checks, every one of ${checked} items in ${lessons.length} lessons answerable`);
