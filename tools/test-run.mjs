// What a round is made of. Two things have gone wrong here before and must
// not go wrong again: cards that arrive in the order of the solution, so that
// tapping left to right answers the question, and a round so full of due
// questions that nothing new ever gets in.

import { shuffleCards } from "../app/run.js";
import { same } from "../app/answers.js";
import lesson from "../lessons/3083.js";

let ran = 0, failed = 0;
const ok = (cond, what) => {
  ran += 1;
  if (!cond) { failed += 1; console.error(`  ✗ ${what}`); }
};

const builds = lesson.exercises.filter(e => e.type === "build");
ok(builds.length > 0, "the lesson has at least one build exercise to check");

// A fixed sequence instead of Math.random, so a failure can be reproduced.
const seeded = seed => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

for (const exercise of builds) {
  for (const item of exercise.items) {
    let everMoved = false;
    for (let s = 1; s <= 50; s += 1) {
      const cards = shuffleCards(item, seeded(s));

      ok(cards.length === item.cards.length,
         `${item.key}: the shuffle keeps every card`);
      ok([...cards].sort().join("\u0000") === [...item.cards].sort().join("\u0000"),
         `${item.key}: the shuffle invents and loses nothing`);
      ok(!item.accepted.some(a => same(a, cards.join(" "))),
         `${item.key}: the shuffle never hands over a finished sentence`);

      if (cards.join("\u0000") !== item.cards.join("\u0000")) everMoved = true;
    }
    ok(everMoved, `${item.key}: the cards actually move`);
  }
}

// The stored order is the thing that made this necessary: say so out loud, so
// that a lesson written in solution order is a known state and not a surprise.
const stored = builds.flatMap(e => e.items)
  .filter(it => it.accepted.some(a => same(a, it.cards.join(" ")))).length;
const total = builds.flatMap(e => e.items).length;

if (failed) { console.error(`\n${failed} of ${ran} checks failed`); process.exit(1); }
console.log(`run: ok — ${ran} checks (${stored} of ${total} items are stored in solution order)`);
