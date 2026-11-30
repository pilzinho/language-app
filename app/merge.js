// Putting two copies of one learner's progress back together.
//
// This runs when someone signs in on a second device, or after a stretch
// offline. Both copies are real work, so nothing here throws anything away:
// every field has a rule, and every rule keeps the better-informed side.
//
// The rules differ per field because the fields mean different things. A
// level is "how well is this known" — the later answer wins. Points are a
// running total of the same history seen twice — the larger wins, never the
// sum, which would pay twice for the same answers.
//
// No DOM, no network, no clock: the day is passed in, so this can be tested.

import { dayOf } from "./scheduler.js";

const BADGE_ORDER = ["bronze", "silver", "gold"];
const later = (a, b) => ((a ?? "") >= (b ?? "") ? a ?? b : b);
const earlier = (a, b) => (!a ? b : !b ? a : (a <= b ? a : b));

/** The record that knows more: the one answered last, then the one seen more. */
function mergeQuestion(mine, theirs) {
  if (!mine) return theirs;
  if (!theirs) return mine;
  if ((mine.lastAt ?? "") !== (theirs.lastAt ?? "")) {
    return (mine.lastAt ?? "") > (theirs.lastAt ?? "") ? mine : theirs;
  }
  // Answered on the same day on both: the one with more answers behind it.
  // Mistakes are a running total like `seen`, so the larger count is kept —
  // never the sum, which would count the shared history twice.
  const winner = mine.seen >= theirs.seen ? mine : theirs;
  return { ...winner, wrong: Math.max(mine.wrong, theirs.wrong) };
}

function mergeLogDay(mine, theirs) {
  if (!mine) return theirs;
  if (!theirs) return mine;
  return {
    answered: Math.max(mine.answered ?? 0, theirs.answered ?? 0),
    right: Math.max(mine.right ?? 0, theirs.right ?? 0),
    points: Math.max(mine.points ?? 0, theirs.points ?? 0),
    lessons: [...new Set([...(mine.lessons ?? []), ...(theirs.lessons ?? [])])],
    badges: [...new Set([...(mine.badges ?? []), ...(theirs.badges ?? [])])]
  };
}

/**
 * Merges `theirs` into `mine` and returns a new state. Neither argument is
 * changed. `mine` wins only where both are equally informed, so merging is
 * stable: doing it twice changes nothing.
 */
export function mergeStates(mine, theirs, today = dayOf()) {
  if (!theirs) return { ...mine };
  if (!mine) return { ...theirs };

  const out = { ...mine };

  // Questions: every key from both sides, each resolved on its own.
  out.questions = { ...mine.questions };
  for (const [key, record] of Object.entries(theirs.questions ?? {})) {
    out.questions[key] = mergeQuestion(mine.questions?.[key], record);
  }

  // A chapter read is read. The first time it happened is the true one.
  out.chaptersRead = { ...mine.chaptersRead };
  for (const [key, day] of Object.entries(theirs.chaptersRead ?? {})) {
    out.chaptersRead[key] = earlier(mine.chaptersRead?.[key], day);
  }

  // A flag set anywhere is set. A date beats no date: it does something.
  out.reminders = { ...mine.reminders };
  for (const [key, value] of Object.entries(theirs.reminders ?? {})) {
    const held = mine.reminders?.[key];
    out.reminders[key] = held?.at ? held : (value?.at ? value : held ?? value);
  }

  // Own questions are notes. Keep every one, oldest first, no duplicates.
  const byId = new Map();
  for (const q of [...(theirs.myQuestions ?? []), ...(mine.myQuestions ?? [])]) {
    if (q?.id) byId.set(q.id, q);
  }
  out.myQuestions = [...byId.values()].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));

  // Totals of one shared history: the larger side has seen more of it.
  out.points = Math.max(mine.points ?? 0, theirs.points ?? 0);

  out.scored = { ...mine.scored };
  for (const [key, day] of Object.entries(theirs.scored ?? {})) {
    out.scored[key] = later(mine.scored?.[key], day);
  }

  out.best = { ...mine.best };
  for (const [id, share] of Object.entries(theirs.best ?? {})) {
    out.best[id] = Math.max(mine.best?.[id] ?? 0, share ?? 0);
  }

  out.badges = { ...mine.badges };
  for (const [id, badge] of Object.entries(theirs.badges ?? {})) {
    const held = mine.badges?.[id];
    out.badges[id] =
      BADGE_ORDER.indexOf(badge) > BADGE_ORDER.indexOf(held) ? badge : held;
  }

  // The streak counted furthest, at the day it was last counted.
  const mineStreak = mine.streak ?? { days: 0, lastDay: null };
  const theirStreak = theirs.streak ?? { days: 0, lastDay: null };
  if ((mineStreak.lastDay ?? "") === (theirStreak.lastDay ?? "")) {
    out.streak = { ...mineStreak, days: Math.max(mineStreak.days, theirStreak.days) };
  } else {
    out.streak = (mineStreak.lastDay ?? "") > (theirStreak.lastDay ?? "")
      ? { ...mineStreak } : { ...theirStreak };
  }

  // The day's tally only merges within the same day; an older one is spent.
  const mineDay = mine.day ?? {};
  const theirDay = theirs.day ?? {};
  if (mineDay.date === theirDay.date && mineDay.date) {
    out.day = {
      date: mineDay.date,
      points: Math.max(mineDay.points ?? 0, theirDay.points ?? 0),
      answered: Math.max(mineDay.answered ?? 0, theirDay.answered ?? 0),
      right: Math.max(mineDay.right ?? 0, theirDay.right ?? 0),
      // The pile at the start of the day: the larger side began earlier.
      dueAtStart: Math.max(mineDay.dueAtStart ?? 0, theirDay.dueAtStart ?? 0) || null
    };
  } else if (theirDay.date === today && mineDay.date !== today) {
    out.day = { ...theirDay };
  } else {
    out.day = { ...mineDay };
  }

  // The log keeps every day either side knows about.
  out.log = {};
  const months = new Set([...Object.keys(mine.log ?? {}), ...Object.keys(theirs.log ?? {})]);
  for (const month of months) {
    const mineMonth = mine.log?.[month] ?? {};
    const theirMonth = theirs.log?.[month] ?? {};
    out.log[month] = {};
    for (const day of new Set([...Object.keys(mineMonth), ...Object.keys(theirMonth)])) {
      out.log[month][day] = mergeLogDay(mineMonth[day], theirMonth[day]);
    }
  }

  // Settings are a choice, not an accumulation: the newer one is meant.
  out.settings = (theirs.updatedAt ?? 0) > (mine.updatedAt ?? 0)
    ? { ...mine.settings, ...theirs.settings }
    : { ...theirs.settings, ...mine.settings };
  // A name typed on either side beats an empty one.
  out.settings.name = mine.settings?.name || theirs.settings?.name || "";

  out.updatedAt = Math.max(mine.updatedAt ?? 0, theirs.updatedAt ?? 0);
  return out;
}
