// The calendar has to agree with a real calendar, including the awkward parts:
// a month that starts on a Sunday, a leap year, a streak over a month border.

import { days, entryOf, longestStreak, currentStreak, nextDay, monthGrid, totals, recent, shiftMonth } from "../app/history.js";

let ran = 0, failed = 0;
const is = (got, want, what) => {
  ran += 1;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failed += 1;
    console.error(`  ✗ ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`);
  }
};

const log = {
  "2026-10": { "30": { answered: 17, right: 16, points: 160, lessons: ["3083"], badges: [] },
               "31": { answered: 20, right: 20, points: 200, lessons: ["3083"], badges: [] } },
  "2026-11": { "01": { answered: 18, right: 15, points: 150, lessons: ["3083"], badges: ["bronze"] },
               "05": { answered: 20, right: 18, points: 200, lessons: ["3083"], badges: [] },
               "06": { answered: 0, right: 0, points: 0, lessons: [], badges: [] } }
};

is(days(log), ["2026-10-30", "2026-10-31", "2026-11-01", "2026-11-05"],
   "a day with nothing answered is not a practised day");
is(entryOf(log, "2026-11-05").points, 200, "the entry for one day");
is(entryOf(log, "2026-11-04"), null, "a day with no entry");

is(nextDay("2026-10-31"), "2026-11-01", "the day after the last of a month");
is(nextDay("2026-12-31"), "2027-01-01", "the day after the last of a year");
is(nextDay("2028-02-28"), "2028-02-29", "a leap day exists in 2028");
is(nextDay("2026-02-28"), "2026-03-01", "and does not in 2026");

is(longestStreak(log), 3, "a streak counts across a month border");
is(longestStreak({}), 0, "no days, no streak");
is(longestStreak({ "2026-11": { "05": { answered: 15, points: 150 } } }), 1, "a single goal day is a streak of one");
// The same definition as the home screen: a day counts once its goal is met.
is(longestStreak({ "2026-11": { "05": { answered: 1, points: 10 } } }), 0,
   "a day practised short of the goal is not a streak");
is(longestStreak({ "2026-11": { "05": { answered: 2, points: 20, goal: true } } }), 1,
   "a day marked as reached counts, whatever its points say");
is(currentStreak(log, "2026-11-05"), 1, "the streak today: just today");
is(currentStreak(log, "2026-11-06"), 1, "tomorrow it still stands, the day is not over");
is(currentStreak(log, "2026-11-07"), 0, "the day after, it has ended");
is(currentStreak(log, "2026-11-02"), 3, "the run across the month border, the morning after");

// November 2026 starts on a Sunday, so Monday-first leaves six blanks.
const november = monthGrid(2026, 11);
is(november.slice(0, 7), [null, null, null, null, null, null, "2026-11-01"],
   "the first lands under Sunday");
is(november.length, 36, "six blanks plus thirty days");
is(november.at(-1), "2026-11-30", "and ends on the thirtieth");

// February 2028 starts on a Tuesday and has 29 days.
const february = monthGrid(2028, 2);
is(february[0], null, "one blank for Monday");
is(february[1], "2028-02-01", "the first is a Tuesday");
is(february.filter(Boolean).length, 29, "a leap February has 29 days");

is(totals({ log, points: 2140 }), { daysPractised: 4, longestStreak: 3, points: 2140 },
   "the three numbers above the list");

is(recent(log, 2).map(d => d.day), ["2026-11-05", "2026-11-01"], "the most recent days, newest first");
is(recent(log, 2)[0].right, 18, "carrying what that day held");

is(shiftMonth({ year: 2026, month: 1 }, -1), { year: 2025, month: 12 }, "a step back over new year");
is(shiftMonth({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 }, "and forward");

if (failed) { console.error(`\n${failed} of ${ran} checks failed`); process.exit(1); }
console.log(`history: ok — ${ran} checks`);
