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

/**
 * Every day the goal was reached, oldest first. This is what a streak is made
 * of (see streak.js): a day merely opened is not one.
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

/**
 * What one day was, for the calendar and for the box that explains it.
 * `streak` is what streakOf returned, `badges` the learner's streak badges.
 *
 *   kind    "joker"   missed, or short of its goal, and covered by a joker
 *           "goal"    the day's goal was reached
 *           "part"    practised, but short of it
 *           "none"    nothing answered
 *           "ahead"   still to come
 *   share   how far towards the day's goal, 0 to 1
 *   linked  whether the day belongs to a streak, so the calendar can join it
 *           to its neighbours
 *   badge   7, 30 or 100 when a streak badge was earned on it, else null
 */
export function dayFacts({ log, streak, badges, today }, day) {
  const entry = entryOf(log, day);
  const points = entry?.points ?? 0;
  const goal = reachedGoal(entry);
  const kind = day > today ? "ahead"
    : goal ? "goal"
    : streak.jokerDays.has(day) ? "joker"
    : (entry?.answered ?? 0) > 0 ? "part" : "none";
  const badge = goal ? Object.keys(badges ?? {}).find(n => badges[n] === day) : null;
  return {
    day, entry, points, kind, isToday: day === today,
    share: goal ? 1 : Math.min(1, points / DAILY_GOAL),
    linked: kind === "goal" || kind === "joker",
    badge: badge ? Number(badge) : null
  };
}

/** A month in rows of seven, the last one filled up with blanks. */
export function monthWeeks(year, month) {
  const cells = monthGrid(year, month);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/**
 * How far along the line of streak badges a streak is, 0 to 1. The stops stand
 * at equal distances, or 7 days would be lost beside 100.
 */
export function badgeLine(current, stops) {
  let from = 0;
  for (const [i, stop] of stops.entries()) {
    if (current < stop) return (i + (current - from) / (stop - from)) / stops.length;
    from = stop;
  }
  return 1;
}

/** The two big numbers that are not the streak's (see streak.js). */
export function totals(state) {
  return { daysPractised: days(state.log).length, points: state.points };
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
