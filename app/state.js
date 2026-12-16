// The saved state: one object, loaded once, written back on change.
// No DOM. Storage is injected, so tests can hand it a plain object and the
// sync layer can hand it something else later.

import { dayOf, addDays, weekStart, DAILY_MAX, DAILY_GOAL } from "./scheduler.js";
import { streakOf, nextWeek, WEEK_GOALS, STREAK_BADGES } from "./streak.js";
import { AVATARS, DEFAULT_AVATAR } from "./avatars.js";
import { readCode } from "./board.js";

// 2: the day's counts are kept per device, the streak is read from the log,
//    deletions leave a mark, and settings carry the time they were changed.
export const VERSION = 2;

/** The accents the account screen offers. "violett" is the default and is
    defined in tokens.css itself; the rest are blocks further down that file. */
export const ACCENTS = ["teal", "himmel", "blau", "indigo", "violett", "purpur"];
const KEY = "language-app";

/** How long a right answer stays before the round moves on by itself. "off"
    waits for Weiter; "instant" is just long enough to see the verdict. */
export const AUTO_NEXT = ["off", "instant", 3, 5, 10];

/** What a version-1 state's counts are filed under: one device, as far as anyone can tell. */
export const LEGACY_DEVICE = "v1";

/** A name for this copy of the state, so two devices can count side by side. */
export function newDevice(rand = Math.random) {
  const random = globalThis.crypto?.randomUUID?.().replace(/-/g, "").slice(0, 12) ??
    Array.from({ length: 12 }, () => Math.floor(rand() * 36).toString(36)).join("");
  return `d${random}`;
}

export const empty = () => ({
  version: VERSION,
  device: newDevice(),
  questions: {},      // item key -> { level, seen, wrong, dueAt, lastAt }
  chaptersRead: {},   // "3083:g1" -> day it was read
  reminders: {},      // "3083:u1-tpk2" (lesson:item) -> { at: day | null, changedAt, deletedAt }
                      // before 0.4.0, "3083:u7" (lesson:exercise): kept, no longer shown
                      // "3083:chapter:g1" for a bookmarked chapter
  myQuestions: [],    // { id, lessonId, where, itemKey, chapterId, text, at, changedAt } or { id, lessonId, at, deletedAt }
                      // where/itemKey for a question asked in a round, chapterId for one asked while reading
  points: 0,          // derived: pointsBase plus every day in the log
  pointsBase: 0,      // points from before the log counted them per device
  badges: {},         // lesson id -> "bronze" | "silver" | "gold"
  streakBadges: {},   // "7" | "30" | "100" -> day a streak first got that long
  weekGoals: {},      // Monday it applies from -> { days: 4..7, at }: the goals chosen, 5 before the first
  jokersFrom: null,   // Monday of the first week that can bring a joker: the week 0.7.0 was first opened
  day: { date: null, points: 0, answered: 0, right: 0, dueAtStart: null },
  scored: {},         // item key -> day it last earned points
  best: {},           // exercise id -> best share of a round, 0..1
  settings: { name: "", accent: "violett", avatar: DEFAULT_AVATAR,
              autoCheck: true, autoNext: "off",
              // The English meaning of a lesson's list word, on tap. Off: the
              // other testers are German-speaking children.
              showEnglish: false,
              nameAt: 0, accentAt: 0, avatarAt: 0, autoCheckAt: 0, autoNextAt: 0,
              showEnglishAt: 0,
              // The leaderboard group's code, "" for none. A choice like the
              // others: leaving on one device takes the other device out too.
              group: "", groupAt: 0,
              // When the welcome screen was first closed; 0 = not yet. Not a
              // choice but a fact, so it is never set back: once seen on any
              // device, it is seen on all of them.
              welcomedAt: 0 },
  // "2026-11" -> { "29": { answered, right, points, lessons, badges, goal,
  //                        by: { <device>: { answered, right, points } },
  //                        extras: { "goal": 30, "round:3083:u2": 25, "top:<key>": 20 } } }
  // The totals are derived from `by` and `extras`; those two are what is
  // stored and merged. An extra is a mark, not a device's count: two devices
  // that both pay the day's goal leave one mark, and it is paid once.
  log: {},
  // When the points were last set back to nothing (ms; 0 = never). A copy
  // from before it loses its points, days and best rounds when merged.
  resetAt: 0,
  updatedAt: 0
});

const count = value => Math.max(0, Math.trunc(Number(value)) || 0);
const stamp = value => (Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0);
const isDay = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isMonday = value => isDay(value) && weekStart(value) === value;
const strings = list => (Array.isArray(list) ? [...new Set(list.filter(x => typeof x === "string" || typeof x === "number").map(String))] : []);

/** What a mark in `extras` may be called. */
const EXTRA_ID = /^(goal|round:[^\s]{1,80}|top:[^\s]{1,120})$/;

function cleanExtras(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [id, points] of Object.entries(raw)) {
    if (EXTRA_ID.test(id)) out[id] = Math.min(count(points), EXTRA_MAX);
  }
  return out;
}

function cleanTally(raw) {
  return { answered: count(raw?.answered), right: count(raw?.right), points: count(raw?.points) };
}

/**
 * One day of the log. A day written before version 2 has its totals and no
 * `by`; those totals become the legacy device's share, so two devices that
 * both carried the same old day still agree on it after a merge.
 */
function cleanLogDay(raw) {
  if (!raw || typeof raw !== "object") return null;
  const by = {};
  if (raw.by && typeof raw.by === "object") {
    for (const [device, tally] of Object.entries(raw.by)) {
      if (tally && typeof tally === "object") by[device] = cleanTally(tally);
    }
  } else if (count(raw.answered) || count(raw.points)) {
    by[LEGACY_DEVICE] = cleanTally(raw);
  }
  return { answered: 0, right: 0, points: 0,
           lessons: strings(raw.lessons), badges: strings(raw.badges),
           goal: raw.goal === true, by, extras: cleanExtras(raw.extras) };
}

function cleanLog(raw) {
  const log = {};
  if (!raw || typeof raw !== "object") return log;
  for (const [month, days] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}$/.test(month) || !days || typeof days !== "object") continue;
    for (const [dayNo, entry] of Object.entries(days)) {
      if (!/^\d{2}$/.test(dayNo)) continue;
      const clean = cleanLogDay(entry);
      if (clean) (log[month] ??= {})[dayNo] = clean;
    }
  }
  return log;
}

function cleanReminder(raw) {
  // Version 1 stored { at } and, in one old test, a bare day.
  if (typeof raw === "string") return { at: isDay(raw) ? raw : null, changedAt: 0, deletedAt: null };
  if (!raw || typeof raw !== "object") return null;
  return {
    at: isDay(raw.at) ? raw.at : null,
    changedAt: stamp(raw.changedAt),
    deletedAt: raw.deletedAt == null ? null : stamp(raw.deletedAt)
  };
}

function cleanMyQuestion(raw) {
  if (!raw || typeof raw !== "object") return null;
  const at = stamp(raw.at);
  const id = typeof raw.id === "string" && raw.id ? raw.id : `q-${at}`;
  const lessonId = raw.lessonId == null ? null : String(raw.lessonId);
  if (raw.deletedAt != null) return { id, lessonId, at, deletedAt: stamp(raw.deletedAt) };
  return {
    id, lessonId, at,
    changedAt: raw.changedAt == null ? at : stamp(raw.changedAt),
    where: typeof raw.where === "string" ? raw.where : null,
    itemKey: typeof raw.itemKey === "string" && raw.itemKey ? raw.itemKey : keyFromId(id),
    chapterId: typeof raw.chapterId === "string" && raw.chapterId ? raw.chapterId : null,
    text: typeof raw.text === "string" ? raw.text.slice(0, 2000) : ""
  };
}

/**
 * Before 0.4.1 a question did not name its item, but its id began with the
 * item's key followed by the moment it was saved: "u1-tpk2-1765360000000".
 */
function keyFromId(id) {
  if (id.startsWith("chapter-")) return null;
  const match = /^(.+)-\d{10,}$/.exec(id);
  return match ? match[1] : null;
}

/**
 * Accepts anything and returns something the app can use. Unknown fields are
 * dropped rather than trusted: this object comes back from storage and from
 * another device. A state from before version 2 is brought up to date here.
 */
export function clean(raw) {
  const out = empty();
  if (!raw || typeof raw !== "object") return out;
  const legacy = !(Number(raw.version) >= 2);

  if (typeof raw.device === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(raw.device) &&
      raw.device !== LEGACY_DEVICE) {
    out.device = raw.device;
  }

  if (raw.questions && typeof raw.questions === "object") {
    for (const [key, r] of Object.entries(raw.questions)) {
      if (!r || typeof r !== "object") continue;
      const level = Number(r.level);
      out.questions[key] = {
        level: Number.isFinite(level) ? Math.max(0, Math.min(6, Math.trunc(level))) : 0,
        seen: count(r.seen),
        wrong: count(r.wrong),
        dueAt: typeof r.dueAt === "string" ? r.dueAt : null,
        lastAt: typeof r.lastAt === "string" ? r.lastAt : null
      };
    }
  }
  for (const field of ["chaptersRead", "badges", "scored", "best"]) {
    if (raw[field] && typeof raw[field] === "object") out[field] = { ...raw[field] };
  }
  for (const n of STREAK_BADGES) {
    if (isDay(raw.streakBadges?.[n])) out.streakBadges[n] = raw.streakBadges[n];
  }
  if (raw.weekGoals && typeof raw.weekGoals === "object") {
    for (const [monday, choice] of Object.entries(raw.weekGoals)) {
      if (isMonday(monday) && WEEK_GOALS.includes(choice?.days)) {
        out.weekGoals[monday] = { days: choice.days, at: stamp(choice.at) };
      }
    }
  }
  if (isMonday(raw.jokersFrom)) out.jokersFrom = raw.jokersFrom;
  if (raw.reminders && typeof raw.reminders === "object") {
    for (const [key, value] of Object.entries(raw.reminders)) {
      const reminder = cleanReminder(value);
      if (reminder) out.reminders[key] = reminder;
    }
  }
  if (Array.isArray(raw.myQuestions)) {
    // Removed questions stay as a small mark, so the cap counts live ones.
    const all = raw.myQuestions.map(cleanMyQuestion).filter(Boolean);
    const byId = new Map(all.map(q => [q.id, q]));
    const list = [...byId.values()];
    const live = list.filter(q => q.deletedAt == null).slice(-500);
    out.myQuestions = [...list.filter(q => q.deletedAt != null), ...live]
      .sort((a, b) => a.at - b.at);
  }
  if (raw.settings && typeof raw.settings === "object") {
    out.settings = {
      name: typeof raw.settings.name === "string" ? raw.settings.name.slice(0, 40) : "",
      // An unknown name here would leave the app with no accent at all, so it
      // falls back rather than being written through.
      accent: ACCENTS.includes(raw.settings.accent) ? raw.settings.accent : "violett",
      // Likewise: the top bar always shows an avatar, so there is no "none".
      avatar: AVATARS.includes(raw.settings.avatar) ? raw.settings.avatar : DEFAULT_AVATAR,
      // A copy from before these two existed gets the defaults.
      autoCheck: typeof raw.settings.autoCheck === "boolean" ? raw.settings.autoCheck : true,
      autoNext: AUTO_NEXT.includes(raw.settings.autoNext) ? raw.settings.autoNext : "off",
      showEnglish: raw.settings.showEnglish === true,
      nameAt: stamp(raw.settings.nameAt),
      accentAt: stamp(raw.settings.accentAt),
      avatarAt: stamp(raw.settings.avatarAt),
      autoCheckAt: stamp(raw.settings.autoCheckAt),
      autoNextAt: stamp(raw.settings.autoNextAt),
      showEnglishAt: stamp(raw.settings.showEnglishAt),
      group: readCode(raw.settings.group) ?? "",
      groupAt: stamp(raw.settings.groupAt),
      // A copy from before 0.4.0 has none, so everyone sees the welcome once.
      welcomedAt: stamp(raw.settings.welcomedAt)
    };
  }
  if (raw.day && typeof raw.day === "object") {
    out.day = {
      date: isDay(raw.day.date) ? raw.day.date : null,
      points: 0, answered: 0, right: 0,
      dueAtStart: raw.day.dueAtStart == null || !Number.isFinite(Number(raw.day.dueAtStart))
        ? null : count(raw.day.dueAtStart)
    };
  }
  out.log = cleanLog(raw.log);

  // A streak counted before version 2 is written into the log as the days it
  // stood for, so reading the streak from the log loses none of it.
  if (legacy && raw.streak && isDay(raw.streak.lastDay)) {
    const days = Math.min(count(raw.streak.days), 3660);
    for (let i = 0; i < days; i += 1) {
      const day = addDays(raw.streak.lastDay, -i);
      dayEntry(out, day).goal = true;
    }
  }

  out.pointsBase = count(raw.pointsBase);
  settle(out);
  // Points the log cannot account for are kept, not dropped: a version-1
  // total, or anything a lost log day used to hold.
  const stored = count(raw.points);
  if (stored > out.points) {
    out.pointsBase += stored - out.points;
    out.points = stored;
  }
  out.resetAt = stamp(raw.resetAt);
  out.updatedAt = Number(raw.updatedAt) || 0;
  return out;
}

/**
 * Sets the points back to nothing as of `at`: the log before that day, the
 * points from before the log, and the best rounds go; days from `at`'s day on
 * stay, since they are work done after it. Questions, chapters, bookmarks,
 * notes, badges, the weekly goal and settings are not points and stay too;
 * the jokers go, since they are read from the log. Merging applies
 * this to a copy that has not seen the reset, so it reaches every device.
 */
export function resetPoints(state, at = Date.now()) {
  const from = dayOf(new Date(at));
  for (const [month, days] of Object.entries(state.log)) {
    for (const day of Object.keys(days)) if (`${month}-${day}` < from) delete days[day];
    if (!Object.keys(days).length) delete state.log[month];
  }
  for (const [key, day] of Object.entries(state.scored)) if (!(day >= from)) delete state.scored[key];
  state.pointsBase = 0;
  state.best = {};
  state.resetAt = at;
  return settle(state);
}

/** The log entry for a day, made if missing. */
export function dayEntry(state, day) {
  const month = (state.log[day.slice(0, 7)] ??= {});
  return (month[day.slice(8)] ??= {
    answered: 0, right: 0, points: 0, lessons: [], badges: [], goal: false, by: {}, extras: {}
  });
}

/**
 * Recomputes everything that is derived: each day's totals from its devices,
 * the goal mark, the running total, and today's tally. The day is capped as a
 * whole, so two devices together cannot pay more than one day's maximum.
 */
export function settle(state) {
  const topAt = topDays(state.log);
  let sum = 0;
  for (const [month, days] of Object.entries(state.log)) {
    for (const [dayNo, entry] of Object.entries(days)) {
      const day = `${month}-${dayNo}`;
      const tallies = Object.values(entry.by ?? {});
      entry.answered = tallies.reduce((n, x) => n + x.answered, 0);
      entry.right = tallies.reduce((n, x) => n + x.right, 0);
      entry.points = Math.min(DAILY_MAX,
        tallies.reduce((n, x) => n + x.points, 0) + extrasOf(entry, day, topAt));
      if (entry.points >= DAILY_GOAL) entry.goal = true;
      sum += entry.points;
    }
  }
  state.points = state.pointsBase + sum;
  const today = state.day.date && state.log[state.day.date.slice(0, 7)]?.[state.day.date.slice(8)];
  state.day.points = today?.points ?? 0;
  state.day.answered = today?.answered ?? 0;
  state.day.right = today?.right ?? 0;
  return state;
}

/**
 * The day each question's top-level extra counts on. Two devices offline may
 * each pay it, on different days; after a merge both marks are there and only
 * one may count. It counts on the earliest of those days that had room for
 * it under DAILY_MAX — the day it was actually paid on, as far as can be told
 * — so the merge never turns a paid extra into one swallowed by a full day.
 * Room is judged without any top-level marks, so the choice for one question
 * does not depend on the choice for another, nor on the order of the log.
 */
function topDays(log) {
  const marked = {};    // id -> [{ day, room }]
  for (const [month, days] of Object.entries(log)) {
    for (const [dayNo, entry] of Object.entries(days)) {
      const ids = Object.keys(entry.extras ?? {}).filter(id => id.startsWith("top:"));
      if (!ids.length) continue;
      const base = Object.values(entry.by ?? {}).reduce((n, x) => n + x.points, 0) +
        Object.entries(entry.extras).reduce((n, [id, p]) => n + (id.startsWith("top:") ? 0 : p), 0);
      for (const id of ids) (marked[id] ??= []).push({ day: `${month}-${dayNo}`, room: base < DAILY_MAX });
    }
  }
  const at = {};
  for (const [id, list] of Object.entries(marked)) {
    list.sort((a, b) => (a.day < b.day ? -1 : 1));
    at[id] = (list.find(x => x.room) ?? list[0]).day;
  }
  return at;
}

/** What a day's extras add up to, a top-level mark only on the day it counts. */
function extrasOf(entry, day, topAt) {
  let sum = 0;
  for (const [id, points] of Object.entries(entry.extras ?? {})) {
    if (id.startsWith("top:") && topAt[id] !== day) continue;
    sum += points;
  }
  return sum;
}

/** Rolls the day over if the stored one is not today. Mutates and returns state. */
export function startDay(state, today = dayOf()) {
  // The week jokers begin. A later one can only come from a clock that was wrong.
  const monday = weekStart(today);
  if (!state.jokersFrom || state.jokersFrom > monday) state.jokersFrom = monday;
  if (state.day.date === today) return state;
  state.day = { date: today, points: 0, answered: 0, right: 0, dueAtStart: null };
  state.scored = {};
  return settle(state);
}

/** Points for a right answer: the first try pays in full, a second try half. */
export const POINTS_FIRST_TRY = 10;
export const POINTS_RETRY = 5;

/** Extras ("Extrapunkte"), each with how often it may be paid. */
export const EXTRA_ROUND = 25;     // a round without a mistake: once per exercise and day
export const EXTRA_TOP = 20;       // a question brought to the top level: once per question, ever
export const EXTRA_GOAL = 30;      // the day's goal reached: once a day
/** A round needs at least this many questions to pay its extra. */
export const ROUND_EXTRA_MIN = 5;
/** No mark is worth more than this, whatever a stored copy claims. */
const EXTRA_MAX = 50;

/** Whether a mark is already there: today for most, on any day for a top-level one. */
export function hasExtra(state, id, today = dayOf()) {
  if (id.startsWith("top:")) {
    return Object.values(state.log).some(days => Object.values(days).some(e => id in (e.extras ?? {})));
  }
  return id in (state.log[today.slice(0, 7)]?.[today.slice(8)]?.extras ?? {});
}

/**
 * Pays an extra, once, and returns what it added to the day: less than its
 * value when the day was near DAILY_MAX, nothing when the day is full or it
 * was paid before. A full day records no mark, so nothing is used up for
 * nothing. Extras count towards DAILY_MAX like any other point.
 */
export function payExtra(state, id, points, today = dayOf()) {
  startDay(state, today);
  if (!EXTRA_ID.test(id) || hasExtra(state, id, today) || state.day.points >= DAILY_MAX) return 0;
  const before = state.day.points;
  dayEntry(state, today).extras[id] = points;
  settle(state);
  return state.day.points - before;
}

/**
 * Records one answer and the points it earned. A question pays once a day, so
 * repeating the same round does not inflate anything, and the day stops paying
 * at DAILY_MAX. The answer is counted on this device's own line of the day,
 * which is what lets another device's answers on the same day add to it.
 */
export function scoreAnswer(state, key, correct, today = dayOf(), { firstTry = true } = {}) {
  startDay(state, today);
  const mine = (dayEntry(state, today).by[state.device] ??= { answered: 0, right: 0, points: 0 });
  mine.answered += 1;
  if (correct) mine.right += 1;

  let earned = 0;
  if (correct && state.scored[key] !== today && state.day.points < DAILY_MAX) {
    earned = Math.min(firstTry ? POINTS_FIRST_TRY : POINTS_RETRY, DAILY_MAX - state.day.points);
    state.scored[key] = today;
    mine.points += earned;
  }
  settle(state);
  return earned;
}

/**
 * Notes a lesson touched and a badge won in the day's line of the log. The
 * history screen came late, but a calendar cannot be filled in retrospect, so
 * this has run from the first version.
 */
export function logDay(state, { lessonId = null, badge = null } = {}, today = dayOf()) {
  const entry = dayEntry(state, today);
  if (lessonId != null && !entry.lessons.includes(String(lessonId))) entry.lessons.push(String(lessonId));
  if (badge && !entry.badges.includes(badge)) entry.badges.push(badge);
  return entry;
}

/**
 * Writes down the badges the streaks in the log have earned, with the day of
 * each. They are kept rather than derived: setting the points back empties
 * the log, and a badge is for ever. An earlier day wins, so a badge first
 * seen on one device takes the true day once the logs are together.
 */
export function keepStreakBadges(state, today = dayOf()) {
  for (const [n, day] of Object.entries(streakOf(state, today).reachedOn)) {
    if (!state.streakBadges[n] || day < state.streakBadges[n]) state.streakBadges[n] = day;
  }
  return state;
}

/**
 * Marks a chapter as read. The day is kept rather than a flag: a learner who
 * comes back in March wants to know when they last looked at this, and a
 * boolean cannot answer that later.
 */
export function markRead(state, lessonId, chapterId, today = dayOf()) {
  state.chaptersRead[`${lessonId}:${chapterId}`] ??= today;
  return state;
}

/**
 * Notes how large today's pile of due questions was when the day began, so the
 * ring on the home screen can show how much of it is behind you. It cannot be
 * derived afterwards: answering a question moves it out of the pile.
 */
export function rememberDue(state, due, today = dayOf()) {
  startDay(state, today);
  if (state.day.dueAtStart === null) state.day.dueAtStart = due;
  return state.day.dueAtStart;
}

// --- things that can be taken back -------------------------------------------
// A removal is kept as a mark with the time it happened. Simply deleting the
// entry would let the other device's copy bring it back at the next merge.

export const isReminded = (state, key) => {
  const r = state.reminders[key];
  return !!r && r.deletedAt == null;
};

export function toggleReminder(state, key, now = Date.now()) {
  state.reminders[key] = isReminded(state, key)
    ? { at: null, changedAt: now, deletedAt: now }
    : { at: null, changedAt: now, deletedAt: null };
  return state;
}

export const liveQuestions = state => state.myQuestions.filter(q => q.deletedAt == null);

export function addQuestion(state, { id, lessonId, where = null, itemKey = null, chapterId = null, text,
                                     at = Date.now() }) {
  state.myQuestions.push({ id, lessonId: String(lessonId), where, itemKey, chapterId, text, at, changedAt: at });
  return state;
}

/** A new wording for a question. The newer wording wins on every device. */
export function editQuestion(state, id, text, now = Date.now()) {
  state.myQuestions = state.myQuestions.map(q => (q.id === id && q.deletedAt == null
    ? { ...q, text: String(text).slice(0, 2000), changedAt: Math.max(now, (q.changedAt ?? q.at) + 1) }
    : q));
  return state;
}

export function removeQuestion(state, id, now = Date.now()) {
  state.myQuestions = state.myQuestions.map(q => (q.id === id
    ? { id: q.id, lessonId: q.lessonId, at: q.at, deletedAt: now }
    : q));
  return state;
}

/**
 * Settings remember when each was changed, so the newer choice travels.
 * A name, once given, can change but not go back to nothing: the group's
 * list shows it, and without one the learner would drop out of it.
 */
export function setName(state, name, now = Date.now()) {
  const next = String(name).trim().slice(0, 40);
  if (!next && state.settings.name) return state;
  state.settings.name = next;
  state.settings.nameAt = now;
  return state;
}

/** Joins a group by its code, or leaves with "". A code that cannot be one is ignored. */
export function setGroup(state, code, now = Date.now()) {
  const group = code ? readCode(code) : "";
  if (group == null) return state;
  state.settings.group = group;
  state.settings.groupAt = now;
  return state;
}

/** A new weekly goal. It applies from next Monday: a week that is running keeps the one it began with. */
export function setWeekGoal(state, days, today = dayOf(), now = Date.now()) {
  if (!WEEK_GOALS.includes(days)) return state;
  state.weekGoals[nextWeek(today)] = { days, at: now };
  return state;
}

export function setAccent(state, accent, now = Date.now()) {
  if (!ACCENTS.includes(accent)) return state;
  state.settings.accent = accent;
  state.settings.accentAt = now;
  return state;
}

export function setAvatar(state, avatar, now = Date.now()) {
  if (!AVATARS.includes(avatar)) return state;
  state.settings.avatar = avatar;
  state.settings.avatarAt = now;
  return state;
}

export function setAutoCheck(state, on, now = Date.now()) {
  state.settings.autoCheck = !!on;
  state.settings.autoCheckAt = now;
  return state;
}

/** The welcome screen has been seen. The first time is kept. */
export function setWelcomed(state, now = Date.now()) {
  if (!state.settings.welcomedAt) state.settings.welcomedAt = now;
  return state;
}

export function setAutoNext(state, value, now = Date.now()) {
  if (!AUTO_NEXT.includes(value)) return state;
  state.settings.autoNext = value;
  state.settings.autoNextAt = now;
  return state;
}

export function setShowEnglish(state, on, now = Date.now()) {
  state.settings.showEnglish = !!on;
  state.settings.showEnglishAt = now;
  return state;
}

// --- storage -----------------------------------------------------------------

/**
 * Browser storage, wrapped: private mode and full quotas must not take the app
 * down. Besides the state it keeps whose account the state was last synced
 * with, and a copy set aside for each other account signed in on this device.
 */
export const localStore = {
  read() { return readJson(KEY); },
  write(state) { return writeJson(KEY, state); },
  owner() { return readJson(`${KEY}:owner`); },
  setOwner(uid) { return writeJson(`${KEY}:owner`, uid ?? null); },
  setAside(uid, state) { return writeJson(`${KEY}:aside:${uid}`, state); },
  /** Whether some account's progress is set aside here: someone logged out. */
  hasAside() {
    try { return Object.keys(localStorage).some(key => key.startsWith(`${KEY}:aside:`)); } catch { return false; }
  },
  takeBack(uid) {
    const kept = readJson(`${KEY}:aside:${uid}`);
    try { localStorage.removeItem(`${KEY}:aside:${uid}`); } catch { /* nothing to remove */ }
    return kept;
  }
};

function readJson(key) {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

export function load(store = localStore) {
  return keepStreakBadges(startDay(clean(store.read())));
}

export function save(state, store = localStore) {
  state.updatedAt = Date.now();
  return store.write(state);
}
