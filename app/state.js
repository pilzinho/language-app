// The saved state: one object, loaded once, written back on change.
// No DOM. Storage is injected, so tests can hand it a plain object and the
// sync layer can hand it something else later.

import { dayOf, DAILY_MAX } from "./scheduler.js";

export const VERSION = 1;

/** The accents the account screen offers. "violett" is the default and is
    defined in tokens.css itself; the rest are blocks further down that file. */
export const ACCENTS = ["teal", "himmel", "blau", "indigo", "violett", "purpur"];
const KEY = "language-app";

export const empty = () => ({
  version: VERSION,
  questions: {},      // item key -> { level, seen, wrong, dueAt, lastAt }
  chaptersRead: {},   // "3083:g1" -> day it was read
  reminders: {},      // "3083:u7" -> { at: day | null }
  myQuestions: [],    // { id, lessonId, where, text, at }
  points: 0,
  streak: { days: 0, lastDay: null },
  badges: {},         // lesson id -> "bronze" | "silver" | "gold"
  day: { date: null, points: 0, answered: 0, right: 0, dueAtStart: null },
  scored: {},         // item key -> day it last earned points
  best: {},           // exercise id -> best share of a round, 0..1
  settings: { name: "", accent: "violett" },
  log: {},            // "2026-11" -> { "29": { answered, right, points, lessons, badges } }
  updatedAt: 0
});

/**
 * Accepts anything and returns something the app can use. Unknown fields are
 * dropped rather than trusted: this object comes back from storage and, later,
 * from another device.
 */
export function clean(raw) {
  const out = empty();
  if (!raw || typeof raw !== "object") return out;

  if (raw.questions && typeof raw.questions === "object") {
    for (const [key, r] of Object.entries(raw.questions)) {
      if (!r || typeof r !== "object") continue;
      const level = Number(r.level);
      out.questions[key] = {
        level: Number.isFinite(level) ? Math.max(0, Math.min(6, Math.trunc(level))) : 0,
        seen: Math.max(0, Math.trunc(Number(r.seen)) || 0),
        wrong: Math.max(0, Math.trunc(Number(r.wrong)) || 0),
        dueAt: typeof r.dueAt === "string" ? r.dueAt : null,
        lastAt: typeof r.lastAt === "string" ? r.lastAt : null
      };
    }
  }
  for (const field of ["chaptersRead", "reminders", "badges", "scored", "best"]) {
    if (raw[field] && typeof raw[field] === "object") out[field] = { ...raw[field] };
  }
  if (Array.isArray(raw.myQuestions)) out.myQuestions = raw.myQuestions.slice(0, 500);
  if (raw.settings && typeof raw.settings === "object") {
    out.settings = {
      name: typeof raw.settings.name === "string" ? raw.settings.name.slice(0, 40) : "",
      // An unknown name here would leave the app with no accent at all, so it
      // falls back rather than being written through.
      accent: ACCENTS.includes(raw.settings.accent) ? raw.settings.accent : "violett"
    };
  }
  out.points = Math.max(0, Math.trunc(Number(raw.points)) || 0);
  if (raw.streak && typeof raw.streak === "object") {
    out.streak = {
      days: Math.max(0, Math.trunc(Number(raw.streak.days)) || 0),
      lastDay: typeof raw.streak.lastDay === "string" ? raw.streak.lastDay : null
    };
  }
  if (raw.day && typeof raw.day === "object") {
    out.day = {
      date: typeof raw.day.date === "string" ? raw.day.date : null,
      points: Math.max(0, Math.trunc(Number(raw.day.points)) || 0),
      answered: Math.max(0, Math.trunc(Number(raw.day.answered)) || 0),
      right: Math.max(0, Math.trunc(Number(raw.day.right)) || 0),
      dueAtStart: Number.isFinite(Number(raw.day.dueAtStart)) ? Math.max(0, Math.trunc(Number(raw.day.dueAtStart))) : null
    };
  }
  if (raw.log && typeof raw.log === "object") out.log = { ...raw.log };
  out.updatedAt = Number(raw.updatedAt) || 0;
  return out;
}

/** Rolls the day over if the stored one is not today. Mutates and returns state. */
export function startDay(state, today = dayOf()) {
  if (state.day.date === today) return state;
  state.day = { date: today, points: 0, answered: 0, right: 0, dueAtStart: null };
  state.scored = {};
  return state;
}

/**
 * Records one answer and the points it earned. A question pays once a day, so
 * repeating the same round does not inflate anything, and the day stops paying
 * at DAILY_MAX.
 */
export function scoreAnswer(state, key, correct, today = dayOf()) {
  startDay(state, today);
  state.day.answered += 1;
  if (correct) state.day.right += 1;

  let earned = 0;
  if (correct && state.scored[key] !== today && state.day.points < DAILY_MAX) {
    earned = Math.min(10, DAILY_MAX - state.day.points);
    state.scored[key] = today;
    state.day.points += earned;
    state.points += earned;
  }
  return earned;
}

/**
 * Writes the day into the log. The history screen is far off, but a calendar
 * cannot be filled in retrospect, so this runs from the first version.
 */
export function logDay(state, { lessonId = null, badge = null } = {}, today = dayOf()) {
  const month = today.slice(0, 7);
  const dayNo = today.slice(8);
  const log = (state.log[month] ??= {});
  const entry = (log[dayNo] ??= { answered: 0, right: 0, points: 0, lessons: [], badges: [] });
  entry.answered = state.day.answered;
  entry.right = state.day.right;
  entry.points = state.day.points;
  if (lessonId && !entry.lessons.includes(lessonId)) entry.lessons.push(lessonId);
  if (badge && !entry.badges.includes(badge)) entry.badges.push(badge);
  return entry;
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

/** Counts the day towards the streak once the goal is reached. */
export function touchStreak(state, today = dayOf()) {
  const { lastDay, days } = state.streak;
  if (lastDay === today) return state.streak;
  const yesterday = lastDay && addDay(lastDay, 1) === today;
  state.streak = { days: yesterday ? days + 1 : 1, lastDay: today };
  return state.streak;
}

const addDay = (day, n) => {
  const [y, m, d] = day.split("-").map(Number);
  return dayOf(new Date(y, m - 1, d + n));
};

/** Browser storage, wrapped: private mode and full quotas must not take the app down. */
export const localStore = {
  read() {
    try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; }
  },
  write(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
  }
};

export function load(store = localStore) {
  return startDay(clean(store.read()));
}

export function save(state, store = localStore) {
  state.updatedAt = Date.now();
  return store.write(state);
}
