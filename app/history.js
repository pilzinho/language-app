// Reading the day log. Pure: it takes the log and gives back numbers and
// grids, so the calendar can be checked without a browser.
//
// The log is written as it happens, never reconstructed. A calendar filled in
// afterwards from the schedule would show days that were never practised.

import { DAILY_GOAL } from "./scheduler.js";

/** Every logged day as "YYYY-MM-DD", oldest first. */
export function days(log) {
  const out = [];
  for (const [month, inMonth] of Object.entries(log ?? {})) {
    for (const [day, entry] of Object.entries(inMonth ?? {})) {
      if ((entry?.answered ?? 0) > 0) out.push(`${month}-${day}`);
    }
  }
  return out.sort();
}

/** The entry for one day, or null. */
export function entryOf(log, day) {
  return log?.[day.slice(0, 7)]?.[day.slice(8)] ?? null;
}

const stepBack = day => {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d - 1));
  return date.toISOString().slice(0, 10);
};

/**
 * Every day the goal was reached, oldest first. This is what a streak is made
 * of, here and on the home screen alike: a day merely opened is not one.
 */
export function goalDays(log) {
  const out = [];
  for (const [month, inMonth] of Object.entries(log ?? {})) {
    for (const [day, entry] of Object.entries(inMonth ?? {})) {
      if (reachedGoal(entry)) out.push(`${month}-${day}`);
    }
  }
  return out.sort();
}

const reachedGoal = entry => entry?.goal === true || (entry?.points ?? 0) >= DAILY_GOAL;

/** The longest run of consecutive goal days there has ever been. */
export function longestStreak(log) {
  const all = new Set(goalDays(log));
  let best = 0;
  for (const day of all) {
    if (all.has(stepBack(day))) continue;   // not the start of a run
    let length = 1, at = day;
    for (;;) {
      const next = nextDay(at);
      if (!all.has(next)) break;
      length += 1; at = next;
    }
    if (length > best) best = length;
  }
  return best;
}

/**
 * The streak as it stands today. Today still counts as open until midnight,
 * so a run that ended yesterday is alive; one that ended the day before is
 * over, whatever number it reached.
 */
export function currentStreak(log, today) {
  const all = new Set(goalDays(log));
  let at = all.has(today) ? today : stepBack(today);
  let length = 0;
  while (all.has(at)) { length += 1; at = stepBack(at); }
  return length;
}

export function nextDay(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/**
 * One month as the calendar draws it: leading blanks so the first day lands
 * under the right weekday, then every day of the month. Weeks start on Monday,
 * which is what a German calendar does.
 */
export function monthGrid(year, month) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const blanks = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = Array.from({ length: blanks }, () => null);
  for (let d = 1; d <= length; d += 1) {
    cells.push(`${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  }
  return cells;
}

/** The three numbers above the list. */
export function totals(state) {
  return {
    daysPractised: days(state.log).length,
    longestStreak: longestStreak(state.log),
    points: state.points
  };
}

/** The most recent days, newest first, with what is known about each. */
export function recent(log, limit = 30) {
  return days(log).slice(-limit).reverse().map(day => ({ day, ...entryOf(log, day) }));
}

export const monthOf = day => ({ year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)) });

export function shiftMonth({ year, month }, by) {
  const n = (year * 12 + (month - 1)) + by;
  return { year: Math.floor(n / 12), month: (n % 12) + 1 };
}
