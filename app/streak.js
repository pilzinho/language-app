// The streak, the weekly goal and the jokers, read from the day log. Pure: no
// DOM, no clock of its own.
//
// None of this is stored as a number. A joker earned or used is not written
// down anywhere; it follows from the days on which the goal was reached and
// from the weekly goal that applied. So two devices that were offline can
// neither earn one joker twice nor spend two on one day: once their logs are
// merged, both read the same thing from them. What is stored is only what the
// log cannot tell: the goals chosen (`weekGoals`), the week the counting
// began (`jokersFrom`), and the badges, which stay when points are set back.

import { addDays, daysBetween, weekStart } from "./scheduler.js";
import { goalDays } from "./history.js";

/** How many days a week the goal may ask for, and what it asks until chosen. */
export const WEEK_GOALS = [4, 5, 6, 7];
export const WEEK_GOAL_DEFAULT = 5;

/** A week that reaches its goal brings one joker, but never more than this in stock. */
export const JOKERS_MAX = 2;

/** The streaks that bring a badge, in days. */
export const STREAK_BADGES = [7, 30, 100];

/** The weekly goal that applied in the week of `day`: the last one chosen for that week or before. */
export function weekGoalOf(weekGoals, day) {
  const monday = weekStart(day);
  let from = "", goal = WEEK_GOAL_DEFAULT;
  for (const [start, choice] of Object.entries(weekGoals ?? {})) {
    if (start <= monday && start > from) { from = start; goal = choice.days; }
  }
  return goal;
}

/** The Monday a goal chosen on `day` applies from: a running week keeps its goal. */
export const nextWeek = day => addDays(weekStart(day), 7);

/**
 * Goes through the log day by day up to `today` and returns
 *
 *   current    the streak as it stands. Today is open until midnight, so a
 *              streak that ended yesterday is alive.
 *   longest    the longest there has ever been
 *   reachedOn  { 7: day, 30: day, 100: day }: when a streak first got there
 *   jokers     how many are in stock
 *   jokerDays  the missed days a joker covered, as a Set
 *   saved      how many jokers keep the streak alive right now, for the days
 *              missed up to yesterday; 0 when yesterday was not missed
 *   week       this week: { goal, done, reached, left, possible, joker }
 *   weeks      Monday -> { start, goal, done, reached, joker } for every week
 *              since the weekly goal exists. Not for earlier ones: nobody had
 *              a goal to reach then.
 *
 * A missed day costs a joker, and they are only spent when there are enough
 * for the whole gap: two days missed with one joker end the streak, and the
 * joker is kept. A covered day keeps the streak but does not add to it. A
 * joker comes with the day that reaches the weekly goal, so it can only cover
 * days after that one.
 */
export function streakOf({ log, weekGoals, jokersFrom } = {}, today) {
  const reached = goalDays(log).filter(day => day <= today);
  const goals = new Set(reached);
  const jokerDays = new Set();
  const reachedOn = {};
  const weeks = new Map();

  let run = 0, longest = 0, jokers = 0, gap = [];
  let week = null;
  // Settles the days missed since the last goal day: covered, or the end.
  const settleGap = () => {
    const covered = gap.length <= jokers;
    if (covered) { jokers -= gap.length; for (const day of gap) jokerDays.add(day); }
    else run = 0;
    const days = covered ? gap.length : 0;
    gap = [];
    return days;
  };

  for (let day = weekStart(reached[0] ?? today); day <= today; day = addDays(day, 1)) {
    const start = weekStart(day);
    if (week?.start !== start) {
      week = { start, goal: weekGoalOf(weekGoals, start), done: 0, reached: false, joker: false };
      if (jokersFrom && start >= jokersFrom) weeks.set(start, week);
    }
    if (!goals.has(day)) {
      if (run > 0 && day < today) gap.push(day);
      continue;
    }
    if (gap.length) settleGap();
    run += 1;
    if (run > longest) longest = run;
    if (STREAK_BADGES.includes(run)) reachedOn[run] ??= day;

    week.done += 1;
    if (week.done === week.goal && jokersFrom && start >= jokersFrom) {
      week.joker = jokers < JOKERS_MAX;
      if (week.joker) jokers += 1;
    }
    week.reached = week.done >= week.goal;
  }
  const saved = gap.length ? settleGap() : 0;

  // Days that can still count: the rest of the week, today included unless
  // it already has.
  const open = 7 - daysBetween(weekStart(today), today) - (goals.has(today) ? 1 : 0);
  const left = Math.max(0, week.goal - week.done);
  return {
    current: run, longest, reachedOn, jokers, jokerDays, saved, weeks,
    week: { goal: week.goal, done: week.done, reached: week.reached, left, possible: left <= open, joker: week.joker }
  };
}
