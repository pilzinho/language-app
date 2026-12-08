// Checks the answer rules against the real lesson, not against invented data:
// a rule that only works on examples written for it is not a rule.

import { readFile } from "node:fs/promises";
import { modeOf, gapAnswers, gapParts, gapMarks, tapBank, optionsOf, same, check, solutionOf,
         isComplete, checksItself } from "../app/answers.js";
import lesson from "../lessons/3083.js";
import twoPart from "../lessons/1032.js";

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
is(gapAnswers(item("u1")), [["über"]], "one spelling");
is(gapAnswers(item("u7")), [["darauf", "drauf"]], "two spellings, both accepted");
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

// --- a gap with two blanks ---------------------------------------------------
// Lesson 1032 u5: both parts of a two-part preposition, from one bank.
const u5 = twoPart.exercises.find(e => e.id === "u5");
const apart = u5.items.find(it => it.key === "u5-8w27");    // {Von} nächster Woche {an} …
const together = u5.items.find(it => it.key === "u5-asj4"); // {Bis} {auf} den Nachtisch …
const word = w => u5.bank.indexOf(w);
is(gapAnswers(apart), [["Von"], ["an"]], "one list of spellings per blank");
is(gapParts(apart), ["", " nächster Woche ", " arbeite ich im Homeoffice."], "n + 1 pieces around n blanks");
is(gapParts(together), ["", " ", " den Nachtisch hat mir alles geschmeckt."], "blanks side by side");
ok(check(u5, apart, [word("von"), word("an")]), "both blanks right");
ok(!check(u5, apart, [word("bis"), word("an")]), "first blank wrong");
ok(!check(u5, apart, [word("von"), word("aus")]), "second blank wrong");
ok(!check(u5, apart, [word("an"), word("von")]), "both words, wrong way round");
ok(!check(u5, apart, [word("von"), null]), "one blank still empty");
is(gapMarks(u5, apart, [word("bis"), word("an")]), [false, true], "each blank is marked on its own");
ok(check({ type: "gap" }, apart, ["von", "AN"]), "typed into two fields");
ok(!check({ type: "gap" }, apart, ["von", ""]), "typed, one field left empty");
is(solutionOf(u5, apart), "Von … an", "blanks apart: the solution says so");
is(solutionOf(u5, together), "Bis auf", "blanks side by side read as one phrase");

// --- tapping the bank ---------------------------------------------------------
// The rule from build items: a placed word frees its blank, any other word goes
// into the first free one, and a full gap ignores further taps.
let placed = tapBank(null, 2, word("von"));
is(placed, [word("von"), null], "the first tap fills the first blank");
placed = tapBank(placed, 2, word("an"));
is(placed, [word("von"), word("an")], "the next tap fills the next free blank");
is(tapBank(placed, 2, word("bis")), placed, "a full gap ignores a third word");
placed = tapBank(placed, 2, word("von"));
is(placed, [null, word("an")], "tapping a placed word frees its blank and leaves the other alone");
placed = tapBank(placed, 2, word("an"));
is(placed, [null, null], "and so does freeing the second");
placed = tapBank(tapBank([null, word("an")], 2, word("bis")), 2, word("auf"));
is(placed, [word("bis"), word("an")], "a freed first blank is the first free one again");
is(tapBank(null, 1, 3), [3], "one blank is the same rule with n = 1");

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
      // One value per blank: its first spelling, typed or found in the bank.
      else if (mode === "pick") response = gapAnswers(it).map(spellings =>
        optionsOf(exercise, it).findIndex(o => same(o, spellings[0])));
      else response = gapAnswers(it).map(spellings => spellings[0]);

      const right = mode === "build"
        ? it.accepted.some(s => check(exercise, it, s.split(" ")))
        : check(exercise, it, response);
      if (!right) { failed += 1; console.error(`  ✗ ${each.id} ${it.key} (${mode}) has no reachable right answer`); }
      checked += 1;
    }
  }
}
ran += checked;

// --- when an answer is finished, so it can check itself ---------------------
{
  const choice = { type: "choice", options: ["a", "b"] };
  is(isComplete(choice, { text: "x", answer: 0 }, null), false, "a choice with nothing tapped is not finished");
  is(isComplete(choice, { text: "x", answer: 0 }, 1), true, "one tap finishes a choice");
  const bank = { type: "gap", bank: ["von", "an", "bis"] };
  const two = { text: "{Von} nächster Woche {an} …" };
  is(isComplete(bank, two, [0, null]), false, "a bank gap with a blank left is not finished");
  is(isComplete(bank, two, [0, 1]), true, "every blank filled finishes it");
  is(isComplete(bank, { text: "Er wartet {auf} sie." }, 2), true, "a single blank may come as a bare index");
  const build = { type: "build" };
  const cards = ["ich", "freue", "mich"];
  is(isComplete(build, { cards }, ["ich", "freue"], cards), false, "a sentence with a card left is not finished");
  is(isComplete(build, { cards }, ["mich", "freue", "ich"], cards), true, "the last card finishes it, right or not");
  const typed = { type: "gap" };
  is(isComplete(typed, two, ["von", " "]), false, "a typed blank of spaces is empty");
  is([checksItself("choice"), checksItself("pick"), checksItself("build"), checksItself("type")],
     [true, true, true, false], "everything tapped checks itself; typing does not");
}

if (failed) {
  console.error(`\n${failed} of ${ran} checks failed`);
  process.exit(1);
}
console.log(`answers: ok — ${ran} checks, every one of ${checked} items in ${lessons.length} lessons answerable`);
