// The streak, the weekly goal and the jokers: all read from the day log, so
// every rule can be checked with nothing but a list of days.
//
// December 2026: the 7th, 14th, 21st and 28th are Mondays.

import { streakOf, weekGoalOf, nextWeek, JOKERS_MAX } from "../app/streak.js";
import { empty, clean, startDay, scoreAnswer, setWeekGoal, keepStreakBadges, resetPoints } from "../app/state.js";
import { publicEntry } from "../app/board.js";
import { mergeStates } from "../app/merge.js";
import { finish } from "../app/run.js";
import { addDays } from "../app/scheduler.js";

let ran = 0, failed = 0;
const is = (got, want, what) => {
  ran += 1;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failed += 1;
    console.error(`  ✗ ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`);
  }
};

/** A log with the goal reached on these days of December 2026 (33 is 2 January). */
const dayNo = n => addDays("2026-11-30", n);
const logOf = days => {
  const log = {};
  for (const n of days) {
    const day = dayNo(n);
    (log[day.slice(0, 7)] ??= {})[day.slice(8)] = { answered: 15, right: 15, points: 150, goal: true };
  }
  return log;
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const on = (days, today, more = {}) =>
  streakOf({ log: logOf(days), jokersFrom: "2026-12-07", ...more }, dayNo(today));
const covered = s => [...s.jokerDays].map(day => Number(day.slice(8))).sort((a, b) => a - b);

// --- without jokers, the streak is what it always was -------------------------
is(streakOf({ log: {} }, "2026-12-10").current, 0, "no days, no streak");
is(streakOf({ log: {} }, "2026-12-10").longest, 0, "and no longest one");
is(streakOf({ log: logOf([7, 8, 9]) }, dayNo(10)).current, 3, "today is still open");
is(streakOf({ log: logOf([7, 8, 9]) }, dayNo(11)).current, 0, "a missed day ends it");
is(streakOf({ log: logOf([7, 8, 9, 20]) }, dayNo(20)).longest, 3, "the longest is still known");
is(streakOf({ log: logOf([7, 8, 9, 10, 11, 13]) }, dayNo(13)).current, 1, "no week brings a joker before they began");

// --- the week ------------------------------------------------------------------
is(on([7, 8, 9], 9).week, { goal: 5, done: 3, reached: false, left: 2, possible: true, joker: false }, "three of five");
is(on([7, 8], 10).week.possible, true, "two done on Thursday: four days left for three");
is(on([7], 11).week.possible, false, "one done on Friday: three days left for four");
is(on([7, 8], 11).week.possible, true, "exactly enough days left, today among them");
is(on([7, 8, 11], 12).week.possible, true, "Saturday and Sunday for the last two");
is(on([7, 8, 12], 12).week.possible, false, "Saturday done already, Sunday alone is not two days");
is(on([7, 8, 9, 10, 11, 12], 12).week.left, 0, "more days than asked for leave nothing to do");
is(on([7, 8, 9, 10, 11], 14).week, { goal: 5, done: 0, reached: false, left: 5, possible: true, joker: false },
   "Monday starts again at nothing");

// --- earning -------------------------------------------------------------------
is(on(range(7, 10), 10).jokers, 0, "four days of five bring nothing");
is(on(range(7, 11), 11).jokers, 1, "the fifth day brings the joker");
is(on(range(7, 13), 13).jokers, 1, "one a week, however many days");
is(on(range(7, 18), 18).jokers, 2, "the next week brings the second");
is(on(range(7, 25), 25).jokers, JOKERS_MAX, "a third one does not fit");
is(on(range(7, 25), 25).week.joker, false, "and the week says that it brought none");
is(on(range(7, 18), 18).week.joker, true, "where it did, it says so");
is(on([...range(1, 5), ...range(7, 8)], 8).jokers, 0, "a week before jokers began brings none");

// --- spending -----------------------------------------------------------------
{
  const s = on(range(7, 11), 13);             // Mon-Fri, Saturday missed, now Sunday
  is([s.current, s.jokers, s.saved, covered(s)], [5, 0, 1, [12]], "a missed day is covered; it adds nothing to the streak");
  const t = on([...range(7, 11), 13], 13);
  is([t.current, t.jokers, t.saved, covered(t)], [6, 0, 0, [12]], "practising on goes on counting from there");
}
{
  const s = on(range(7, 11), 14);             // Saturday and Sunday missed, one joker
  is([s.current, s.jokers, s.saved, covered(s)], [0, 1, 0, []], "two days with one joker: it ends, and the joker is kept");
  const two = on(range(7, 18), 21);           // two jokers, two days missed
  is([two.current, two.jokers, two.saved, covered(two)], [12, 0, 2, [19, 20]], "two days with two jokers: both are used");
  is(on(range(7, 18), 22).jokers, 2, "three days with two jokers: both are kept");
}
is(on([7, 9, 10, 11, 12], 12).current, 4, "a joker earned on Saturday does not repair Tuesday");
is(on([7, 9, 10, 11, 12], 12).jokers, 1, "it is still there");
is(on([7, 9, 10, 11, 12], 14).current, 4, "and covers the Sunday after it");
is(on(range(7, 11), 12).saved, 0, "today is not a missed day yet");
is(on([...range(7, 11), ...range(14, 18)], 18).jokers, 2, "a joker kept over a streak that ended is there for the next");
is(covered(on([...range(7, 11), 13, 14, 16], 16)), [12], "with the stock empty, the next missed day ends it");
is(on([...range(7, 11), 13, 14, 16], 16).current, 1, "and the streak starts over");
is(on([11], 20).saved, 0, "nothing to save where there was no joker");
is(on(range(28, 34), 34).jokers, 1, "a week over the turn of the year");

// --- choosing a goal ------------------------------------------------------------
{
  const state = startDay(empty(), "2026-12-09");
  is(state.jokersFrom, "2026-12-07", "jokers begin with the week the app is first opened in");
  setWeekGoal(state, 4, "2026-12-09", 1);
  is(nextWeek("2026-12-09"), "2026-12-14", "the next Monday");
  is(nextWeek("2026-12-14"), "2026-12-21", "on a Monday, the one after");
  is(weekGoalOf(state.weekGoals, "2026-12-13"), 5, "the running week keeps its goal");
  is(weekGoalOf(state.weekGoals, "2026-12-14"), 4, "Monday has the new one");
  is(weekGoalOf(state.weekGoals, "2027-02-01"), 4, "and it stays");
  setWeekGoal(state, 7, "2026-12-13", 2);
  is(weekGoalOf(state.weekGoals, "2026-12-14"), 7, "changed again in the same week: the last choice");
  setWeekGoal(state, 6, "2026-12-30", 3);
  is(weekGoalOf(state.weekGoals, "2026-12-30"), 7, "past weeks are judged by the goal they had");
  setWeekGoal(state, 3, "2026-12-30", 4);
  setWeekGoal(state, "5", "2026-12-30", 4);
  is(weekGoalOf(state.weekGoals, "2027-01-04"), 6, "a goal that is not on offer is ignored");
  is(on(range(14, 17), 17, { weekGoals: { "2026-12-14": { days: 4, at: 1 } } }).jokers, 1, "four days reach a goal of four");
}
{
  const bad = clean({ version: 2, weekGoals: { "2026-12-15": { days: 5 }, "2026-12-14": { days: 3 }, x: { days: 5 },
                                               "2026-12-21": { days: 6, at: "7" }, "2026-12-28": null },
                      jokersFrom: "2026-12-09", streakBadges: { 7: "2026-12-13", 30: true, 8: "2026-12-13" } });
  is(bad.weekGoals, { "2026-12-21": { days: 6, at: 7 } }, "only a Monday with a real goal is read");
  is(bad.jokersFrom, null, "jokers can only begin on a Monday");
  is(bad.streakBadges, { 7: "2026-12-13" }, "and only known badges with a day");
  is(startDay(clean({ version: 2, jokersFrom: "2030-01-07" }), "2026-12-09").jokersFrom, "2026-12-07",
     "a start in the future came from a wrong clock");
}

// --- badges -------------------------------------------------------------------
{
  is(on(range(7, 13), 13).reachedOn, { 7: "2026-12-13" }, "seven days bring the first");
  is(on([...range(7, 11), 13, 14], 14).reachedOn, { 7: "2026-12-14" }, "a covered day keeps it going but does not count");
  const past = keepStreakBadges(clean({ version: 2, log: logOf([...range(1, 8), 12]) }), "2026-12-20");
  is(past.streakBadges, { 7: "2026-12-07" }, "a streak from before the badges counts");
  resetPoints(past, new Date(2026, 11, 20, 12).getTime());
  is([past.streakBadges, streakOf(past, "2026-12-20").longest], [{ 7: "2026-12-07" }, 0],
     "setting the points back keeps the badge");
  const jokers = clean({ version: 2, log: logOf(range(7, 18)), jokersFrom: "2026-12-07" });
  resetPoints(jokers, new Date(2026, 11, 19, 12).getTime());
  is(streakOf(jokers, "2026-12-19").jokers, 0, "but not the jokers");
}

// --- the end of a round -----------------------------------------------------------
{
  const reach = (state, day) => { for (let i = 0; i < 15; i += 1) scoreAnswer(state, `k${i}`, true, day); };
  const state = startDay(empty(), dayNo(7));
  const results = range(7, 14).map(n => { reach(state, dayNo(n)); return finish(state, [], dayNo(n), { earned: 150 }); });
  is(results.map(r => r.week), [null, null, null, null, { joker: true }, null, null, null],
     "the weekly goal is announced once, with its joker");
  is(results.map(r => r.streakBadge), [null, null, null, null, null, null, 7, null], "and so is the badge");
  const again = finish(state, [], dayNo(14), { earned: 0 });
  is([again.week, again.streakBadge], [null, null], "a later round of the day announces nothing again");
}

{
  const state = startDay(empty(), dayNo(7));
  const reach = (day, n = 15) => { for (let i = 0; i < n; i += 1) scoreAnswer(state, `k${i}`, true, day); };
  for (const n of range(7, 12)) { reach(dayNo(n)); finish(state, [], dayNo(n), { earned: 150 }); }
  reach(dayNo(13));                                  // the goal reached, then the round left
  scoreAnswer(state, "later", true, dayNo(13));
  const next = finish(state, [], dayNo(13), { earned: 10 });
  is([next.reachedNow, next.streakBadge], [false, 7], "a round left early: the next one announces the badge");
  is(finish(state, [], dayNo(13)).streakBadge, null, "and only that one");
}

// --- what the group sees ------------------------------------------------------------
{
  const state = clean({ version: 2, jokersFrom: "2026-12-07", log: logOf(range(7, 11)),
                        settings: { name: "Mia", group: "GHJKMN" } });
  is(publicEntry(state, dayNo(13)).streak, 5, "a streak saved by a joker is the one the others see");
}

// --- the weeks, for the flags in the calendar -----------------------------------------
{
  const weeks = opts => [...streakOf({ log: logOf(range(1, 27)), ...opts }, dayNo(27)).weeks.values()]
    .map(w => [w.start, w.done, w.reached, w.joker]);
  is(weeks({ jokersFrom: "2026-12-07" }),
     [["2026-12-07", 7, true, true], ["2026-12-14", 7, true, true], ["2026-12-21", 7, true, false]],
     "each week since the goal exists, and whether it brought a joker: the third found the stock full");
  is(weeks({}), [], "no flags for weeks from before there was a goal");
}

// --- two devices --------------------------------------------------------------------
{
  const log = days => clean({ version: 2, jokersFrom: "2026-12-07", log: logOf(days) });
  const phone = log(range(7, 11)), tablet = log([...range(7, 10), 12]);
  is(streakOf(phone, dayNo(13)).saved, 1, "the phone alone thinks Saturday was missed");
  const both = mergeStates(phone, tablet, dayNo(13));
  is([streakOf(both, dayNo(13)).current, streakOf(both, dayNo(13)).jokers], [6, 1],
     "practised on the other device after all: the joker is back");
  const twice = mergeStates(log(range(7, 11)), log(range(7, 11)), dayNo(13));
  is(streakOf(twice, dayNo(13)).jokers, 0, "both devices spend the same joker, not one each");

  const fresh = startDay(clean({ version: 2, device: "dNew" }), "2027-02-03");
  const old = clean({ version: 2, jokersFrom: "2026-12-07", weekGoals: { "2026-12-14": { days: 7, at: 5 } } });
  const joined = mergeStates(fresh, old, "2027-02-03");
  is([joined.jokersFrom, weekGoalOf(joined.weekGoals, "2027-02-03")], ["2026-12-07", 7],
     "a new device takes over the start and the goal, not the other way round");
}

if (failed) { console.error(`\n${failed} of ${ran} checks failed`); process.exit(1); }
console.log(`streak: ok — ${ran} checks`);
