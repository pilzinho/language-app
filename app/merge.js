// Putting two copies of one learner's progress back together.
//
// This runs when someone signs in on a second device, after a stretch
// offline, and before every write to the cloud. Both copies are real work, so
// nothing here throws anything away: every field has a rule, and every rule
// keeps the better-informed side.
//
// The rules differ per field because the fields mean different things. A
// level is "how well is this known" — the later answer wins. The day's counts
// are kept per device, and each device's own count only ever grows, so the
// larger of two copies of one device's count is the newer one, and the day is
// the sum over devices: two devices practising on the same day add up, the
// same history seen twice does not. Removals are marks with a time, so a
// removal on one device is not undone by the other device's older copy.
//
// No DOM, no network, no clock: the day is passed in, so this can be tested.

import { dayOf } from "./scheduler.js";
import { clean, settle, resetPoints } from "./state.js";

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

// Lists and keys come out in one fixed order, so the result does not depend on
// which side was merged into which.
const union = (a, b) => [...new Set([...a, ...b])].sort();
const byRank = list => [...list].sort((x, y) => BADGE_ORDER.indexOf(y) - BADGE_ORDER.indexOf(x));

function mergeLogDay(mine = { lessons: [], badges: [], goal: false, by: {}, extras: {} },
                     theirs = { lessons: [], badges: [], goal: false, by: {}, extras: {} }) {
  // An extra is a mark: either side having it means it was paid. The same
  // mark carries the same value on both; the larger is taken all the same,
  // so the result does not depend on the order.
  const extras = {};
  for (const id of union(Object.keys(mine.extras ?? {}), Object.keys(theirs.extras ?? {}))) {
    extras[id] = Math.max(mine.extras?.[id] ?? 0, theirs.extras?.[id] ?? 0);
  }
  const by = {};
  for (const device of union(Object.keys(mine.by), Object.keys(theirs.by))) {
    const a = mine.by[device], b = theirs.by[device];
    by[device] = {
      answered: Math.max(a?.answered ?? 0, b?.answered ?? 0),
      right: Math.max(a?.right ?? 0, b?.right ?? 0),
      points: Math.max(a?.points ?? 0, b?.points ?? 0)
    };
  }
  return {
    answered: 0, right: 0, points: 0,   // settled below, from `by`
    lessons: union(mine.lessons, theirs.lessons),
    // The best first: it is the one the history list shows.
    badges: byRank(union(mine.badges, theirs.badges)),
    goal: mine.goal || theirs.goal,
    by,
    extras
  };
}

/**
 * A bookmark set or taken away: the later change is meant. Two old ones with
 * no time on them follow the old rule, where a date beats no date.
 */
function mergeReminder(mine, theirs) {
  if (!mine) return theirs;
  if (!theirs) return mine;
  if (mine.changedAt !== theirs.changedAt) return mine.changedAt > theirs.changedAt ? mine : theirs;
  const live = r => r.deletedAt == null;
  if (live(mine) !== live(theirs)) return live(mine) ? mine : theirs;
  return mine.at ? mine : theirs.at ? theirs : mine;
}

/** A setting is a choice: the one made later wins, each setting on its own. */
function pick(mine, theirs, field, atField, { chosen = false } = {}) {
  const a = mine.settings, b = theirs.settings;
  if (a[atField] !== b[atField]) return a[atField] > b[atField] ? a : b;
  // Neither side knows when. A setting that always holds a choice (a switch,
  // a duration) has no empty value, so a fixed order decides, and the result
  // does not depend on which side is merged into which.
  if (chosen) return String(a[field]) >= String(b[field]) ? a : b;
  // Otherwise a value beats an empty one.
  return a[field] || !b[field] ? a : b;
}

/**
 * Merges `theirs` into `mine` and returns a new state. Neither argument is
 * changed, and both are cleaned first: `theirs` usually comes from another
 * device, and is trusted no more than anything else read from outside.
 * `mine` wins only where both are equally informed, so merging is stable:
 * doing it twice changes nothing.
 */
export function mergeStates(mineRaw, theirsRaw, today = dayOf()) {
  if (!theirsRaw) return clean(mineRaw);
  if (!mineRaw) return clean(theirsRaw);
  const mine = clean(mineRaw);
  const theirs = clean(theirsRaw);

  // A copy that has not seen the latest reset loses what the reset took.
  if (mine.resetAt < theirs.resetAt) resetPoints(mine, theirs.resetAt);
  if (theirs.resetAt < mine.resetAt) resetPoints(theirs, mine.resetAt);

  const out = { ...mine };

  // Questions: every key from both sides, each resolved on its own.
  out.questions = { ...mine.questions };
  for (const [key, record] of Object.entries(theirs.questions)) {
    out.questions[key] = mergeQuestion(mine.questions[key], record);
  }

  // A chapter read is read. The first time it happened is the true one.
  out.chaptersRead = { ...mine.chaptersRead };
  for (const [key, day] of Object.entries(theirs.chaptersRead)) {
    out.chaptersRead[key] = earlier(mine.chaptersRead[key], day);
  }

  out.reminders = { ...mine.reminders };
  for (const [key, value] of Object.entries(theirs.reminders)) {
    out.reminders[key] = mergeReminder(mine.reminders[key], value);
  }

  // Own questions are notes. Keep every one, oldest first, no duplicates; a
  // note removed on either side stays removed, and of two wordings the newer
  // one stands.
  const byId = new Map();
  for (const q of [...theirs.myQuestions, ...mine.myQuestions]) {
    const held = byId.get(q.id);
    byId.set(q.id, held ? laterNote(held, q) : q);
  }
  out.myQuestions = [...byId.values()].sort((a, b) => a.at - b.at);

  // Points from before the per-device log: one shared history, the larger
  // side has seen more of it.
  out.pointsBase = Math.max(mine.pointsBase, theirs.pointsBase);

  out.scored = { ...mine.scored };
  for (const [key, day] of Object.entries(theirs.scored)) {
    out.scored[key] = later(mine.scored[key], day);
  }

  out.best = { ...mine.best };
  for (const [id, share] of Object.entries(theirs.best)) {
    out.best[id] = Math.max(mine.best[id] ?? 0, share ?? 0);
  }

  out.badges = { ...mine.badges };
  for (const [id, badge] of Object.entries(theirs.badges)) {
    const held = mine.badges[id];
    out.badges[id] =
      BADGE_ORDER.indexOf(badge) > BADGE_ORDER.indexOf(held) ? badge : held;
  }

  // A streak badge is for ever, from the first day it was earned.
  out.streakBadges = { ...mine.streakBadges };
  for (const [n, day] of Object.entries(theirs.streakBadges)) {
    out.streakBadges[n] = earlier(mine.streakBadges[n], day);
  }

  // The goal chosen for a week: the later choice, and of two made at the same
  // moment the higher one, so either side merged into the other agrees.
  out.weekGoals = {};
  for (const monday of union(Object.keys(mine.weekGoals), Object.keys(theirs.weekGoals))) {
    const a = mine.weekGoals[monday], b = theirs.weekGoals[monday];
    out.weekGoals[monday] = !a ? b : !b ? a
      : a.at !== b.at ? (a.at > b.at ? a : b)
        : a.days >= b.days ? a : b;
  }
  // A new device begins with its own week; the older one knows better.
  out.jokersFrom = earlier(mine.jokersFrom, theirs.jokersFrom);

  // The log keeps every day either side knows about, and each device's share
  // of every day.
  out.log = {};
  for (const month of union(Object.keys(mine.log), Object.keys(theirs.log))) {
    const mineMonth = mine.log[month] ?? {};
    const theirMonth = theirs.log[month] ?? {};
    out.log[month] = {};
    for (const day of union(Object.keys(mineMonth), Object.keys(theirMonth))) {
      out.log[month][day] = mergeLogDay(mineMonth[day], theirMonth[day]);
    }
  }

  // Which day the tally belongs to: the later one, never beyond today. Its
  // counts are read from the log when the state is settled.
  const dates = [mine.day.date, theirs.day.date].filter(d => d && d <= today).sort();
  const date = dates.at(-1) ?? mine.day.date;
  const starts = [mine.day, theirs.day].filter(d => d.date === date && d.dueAtStart !== null)
    .map(d => d.dueAtStart);
  out.day = {
    date, points: 0, answered: 0, right: 0,
    // The pile at the start of the day: the larger side began earlier.
    dueAtStart: starts.length ? Math.max(...starts) : null
  };

  const name = pick(mine, theirs, "name", "nameAt");
  const accent = pick(mine, theirs, "accent", "accentAt");
  const avatar = pick(mine, theirs, "avatar", "avatarAt");
  const autoCheck = pick(mine, theirs, "autoCheck", "autoCheckAt", { chosen: true });
  const autoNext = pick(mine, theirs, "autoNext", "autoNextAt", { chosen: true });
  const showEnglish = pick(mine, theirs, "showEnglish", "showEnglishAt", { chosen: true });
  // Joining or leaving a group: the later one is meant, like any choice.
  const group = pick(mine, theirs, "group", "groupAt");
  out.settings = { name: name.name, nameAt: name.nameAt,
                   accent: accent.accent, accentAt: accent.accentAt,
                   avatar: avatar.avatar, avatarAt: avatar.avatarAt,
                   autoCheck: autoCheck.autoCheck, autoCheckAt: autoCheck.autoCheckAt,
                   autoNext: autoNext.autoNext, autoNextAt: autoNext.autoNextAt,
                   showEnglish: showEnglish.showEnglish, showEnglishAt: showEnglish.showEnglishAt,
                   group: group.group, groupAt: group.groupAt,
                   // Seen on either side is seen: the earliest real time, 0 only if neither.
                   welcomedAt: [mine.settings.welcomedAt, theirs.settings.welcomedAt]
                     .filter(Boolean).sort((x, y) => x - y)[0] ?? 0 };

  out.updatedAt = Math.max(mine.updatedAt, theirs.updatedAt);
  return settle(out);
}

/**
 * Which of two copies of one question stands. Removed beats kept; of two
 * removals the first; of two wordings the later edit, and on a tie the text
 * that sorts first, so either side merged into the other gives the same note.
 */
function laterNote(a, b) {
  if (a.deletedAt != null || b.deletedAt != null) {
    if (a.deletedAt == null) return b;
    if (b.deletedAt == null) return a;
    return b.deletedAt < a.deletedAt ? b : a;
  }
  const at = q => q.changedAt ?? q.at;
  if (at(a) !== at(b)) return at(a) > at(b) ? a : b;
  return String(b.text) < String(a.text) ? b : a;
}
