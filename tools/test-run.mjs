// What a round is made of. Two things have gone wrong here before and must
// not go wrong again: cards that arrive in the order of the solution, so that
// tapping left to right answers the question, and a round so full of due
// questions that nothing new ever gets in.

import { shuffleCards, dueRound, advanceDelay, INSTANT_MS, retryLater, retrying, retryCount,
         segments } from "../app/run.js";
import { same } from "../app/answers.js";
import { drawRound, answer, isDue, addDays } from "../app/scheduler.js";
import lesson from "../lessons/3083.js";

let ran = 0, failed = 0;
const ok = (cond, what) => {
  ran += 1;
  if (!cond) { failed += 1; console.error(`  ✗ ${what}`); }
};
const is = (got, want, what) => ok(JSON.stringify(got) === JSON.stringify(want),
  `${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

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

// --- two months of practice -------------------------------------------------
//
// Three things used to go wrong over weeks rather than in a single round, and
// none of them shows up in a unit test of one call: new questions dried up as
// soon as an exercise had a round's worth of them due, a day's practice came
// back as a block on the same day each time, and the backlog grew faster than
// it could be worked off. This plays a learner through sixty days, with the
// day's round drawn the way the app draws it and a few days missed.

function simulate({ days = 60, perDay = 2, rightShare = 0.85, seed = 7, missEvery = 6 }) {
  const rand = seeded(seed);
  const records = {};
  let day = "2026-01-01";
  const log = [];
  let climbs = 0;   // questions that rose more than one level in a single day

  for (let d = 0; d < days; d += 1) {
    let newToday = 0, dueToday = 0, answered = 0;

    for (const item of lesson.exercises.flatMap(e => e.items)) {
      if (isDue(records[item.key], day)) dueToday += 1;
    }

    // A real learner misses days: every sixth, and now and then another.
    // What was due keeps waiting, so the days after carry more.
    const missed = d % missEvery === missEvery - 1 || rand() < 0.08;
    const levelAtStart = {};
    const ask = item => {
      if (!(item.key in levelAtStart)) levelAtStart[item.key] = records[item.key]?.level ?? 0;
      if (!records[item.key]) newToday += 1;
      records[item.key] = answer(records[item.key], rand() < rightShare, day, rand);
      answered += 1;
    };

    if (!missed) {
      // The day's round first, as the home screen offers it: everything due,
      // twenty at a time, until nothing is left.
      for (let helping = 0; helping < 10; helping += 1) {
        const round = dueRound({ questions: records }, [lesson], day);
        if (!round.length) break;
        for (const { item } of round) ask(item);
      }
      // Then every exercise, more than once: the second pass draws questions
      // already answered today, which is exactly where levels used to climb.
      for (let r = 0; r < perDay; r += 1) {
        for (const exercise of lesson.exercises) {
          const round = drawRound({
            items: exercise.items, pick: exercise.pick, records, today: day
          });
          for (const item of round) ask(item);
        }
      }
    }
    for (const [key, start] of Object.entries(levelAtStart)) {
      if (records[key].level > Math.max(start, 0) + 1) climbs += 1;
    }
    log.push({ day, dueToday, newToday, answered, missed });
    day = addDays(day, 1);
  }
  return { log, records, climbs };
}

const sim = simulate({});
const unseenAtEnd = lesson.exercises.flatMap(e => e.items)
  .filter(it => !sim.records[it.key]).length;

// Every practising day must still hand out something unseen while unseen
// questions remain. This is the one that was silently broken.
const totalItems = lesson.exercises.reduce((n, e) => n + e.items.length, 0);
const dryDays = sim.log.filter((d, i) => {
  const seenSoFar = sim.log.slice(0, i).reduce((n, x) => n + x.newToday, 0);
  return !d.missed && seenSoFar < totalItems && d.newToday === 0;
}).length;
ok(sim.climbs === 0, `no question rises more than one level in a day (${sim.climbs} did)`);
ok(sim.log.some(d => d.missed), "the simulation includes days without practice");
ok(dryDays === 0, `no practising day runs out of new material (${dryDays} did)`);
ok(unseenAtEnd === 0, `the whole lesson is reached within sixty days (${unseenAtEnd} left over)`);

// The load must not arrive in blocks. Without spreading, the day after a big
// day carries nearly all of it; with it, neighbouring days are much closer.
// A day after a missed one carries two days' load by design, so only days
// that follow a day of practice are compared.
// One run's peak is one day, so a single seed can land on an unlucky one: the
// ratio is averaged over several runs.
const peakRatio = ({ log }) => {
  const steady = log.slice(20).filter((d, i) => !d.missed && !log[20 + i - 1].missed);
  const peak = Math.max(...steady.map(d => d.dueToday));
  const mean = steady.reduce((n, d) => n + d.dueToday, 0) / steady.length;
  return peak / mean;
};
const ratios = [1, 3, 7, 11, 19, 23, 31, 42].map(seed => peakRatio(seed === 7 ? sim : simulate({ seed })));
const meanRatio = ratios.reduce((n, r) => n + r, 0) / ratios.length;
// Measured with this simulation: about 1.5 with spreading, 2.1 without it.
ok(meanRatio < 1.7, `the due pile stays level (peak / mean ${meanRatio.toFixed(2)} on average, ${ratios.map(r => r.toFixed(2)).join(" ")})`);

// The stored order is the thing that made this necessary: say so out loud, so
// that a lesson written in solution order is a known state and not a surprise.
const stored = builds.flatMap(e => e.items)
  .filter(it => it.accepted.some(a => same(a, it.cards.join(" ")))).length;
const total = builds.flatMap(e => e.items).length;

// --- how long a right answer stays before the round moves on ---------------
{
  const right = { correct: true }, wrong = { correct: false };
  const why = { why: "über + Akkusativ" };
  is(advanceDelay({ autoNext: "off" }, why, right), null, "off waits for Weiter");
  is(advanceDelay({ autoNext: 5 }, why, wrong), null, "a wrong answer never moves on by itself");
  is(advanceDelay({ autoNext: 5 }, why, right), 5000, "five seconds to read the explanation");
  is(advanceDelay({ autoNext: "instant" }, why, right), INSTANT_MS, "instant is just the verdict");
  is(advanceDelay({ autoNext: 10 }, {}, right), INSTANT_MS, "nothing to read, so no waiting");
  is(advanceDelay({}, why, right), null, "an old copy without the setting waits");
}

// --- missed questions come back at the end, once ----------------------------
// Played the way main.js plays it: answer, then move on, a miss going to the
// back of the queue on its first try only.
{
  const play = answers => {
    const run = { items: [0, 1, 2, 3], queue: [0, 1, 2, 3], at: 0,
                  attempts: new Map(), outcomes: new Map() };
    const seen = [];
    const bars = [];
    for (const correct of answers) {
      const index = run.queue[run.at];
      seen.push(index);
      const attempt = (run.attempts.get(index) ?? 0) + 1;
      run.attempts.set(index, attempt);
      run.outcomes.set(index, [...(run.outcomes.get(index) ?? []), correct]);
      bars.push(segments(run).join(" "));
      if (!correct && attempt === 1) run.queue = retryLater(run.queue, index);
      run.at += 1;
    }
    return { run, seen, bars };
  };

  const { run, seen, bars } = play([true, false, true, false, true, false]);
  is(seen, [0, 1, 2, 3, 1, 3], "every question once, then the two missed ones, in order");
  is(run.at, run.queue.length, "and then the round is over: a second miss does not come back");
  is(bars[1], "right missed open open", "a miss fills its segment at once");
  is(bars[4], "right fixed right missed", "right on the second try");
  is(bars[5], "right fixed right wrong", "wrong on the second try");

  const half = { ...run, at: 4 };
  ok(retrying(half) && !retrying({ ...run, at: 3 }), "the second part starts after the first pass");
  half.outcomes = new Map([[0, [true]], [1, [false]], [2, [true]], [3, [false]]]);
  is(segments(half), ["right", "current", "right", "missed"], "the question tried again is marked");
  is(retryCount(half), { at: 1, of: 2 }, "first of two tries again");

  const clean = play([true, true, true, true]);
  is(clean.seen, [0, 1, 2, 3], "a round without a miss has no second part");
}

if (failed) { console.error(`\n${failed} of ${ran} checks failed`); process.exit(1); }
console.log(`run: ok — ${ran} checks (${stored} of ${total} items are stored in solution order)`);
