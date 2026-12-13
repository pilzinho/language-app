// The numbers the screens show, derived from a lesson and the saved state.
// No DOM. Every function takes the day, so nothing depends on a hidden clock.

import { dayOf, isDue, hasOpenMistake, isSettled } from "./scheduler.js";
import { isReminded } from "./state.js";

const chapterKey = (lessonId, chapterId) => `${lessonId}:${chapterId}`;

/**
 * A bookmark is on one question: the lesson and the item's key. Until 0.4.0 a
 * bookmark was on a whole exercise ("3083:u7"); those entries are still in
 * saved states but match no question, so they are simply not shown.
 */
export const markKey = (lessonId, itemKey) => `${lessonId}:${itemKey}`;

/**
 * A bookmark on a chapter: read, but worth coming back to. Kept with the
 * question bookmarks, so it syncs and merges the same way, under a key of its
 * own that no item key or exercise id can ever be ("3083:chapter:g1").
 */
export const chapterMarkKey = (lessonId, chapterId) => `${lessonId}:chapter:${chapterId}`;

/** The bookmarked chapters of a lesson, in the order of the lesson. */
export function markedChapters(state, lesson) {
  const out = [];
  for (const [i, chapter] of lesson.chapters.entries()) {
    const key = chapterMarkKey(lesson.id, chapter.id);
    if (isReminded(state, key)) {
      out.push({ chapter, index: i + 1, at: state.reminders[key].changedAt || 0 });
    }
  }
  return out;
}

/**
 * The bookmarked questions of a lesson, in the order of the lesson, each with
 * when it was bookmarked (0 for a bookmark from before that was kept) and
 * whether it has become secure since — then it could come off the list.
 */
export function markedItems(state, lesson) {
  const out = [];
  for (const exercise of lesson.exercises) {
    for (const item of exercise.items) {
      const key = markKey(lesson.id, item.key);
      if (isReminded(state, key)) {
        out.push({ exercise, item, at: state.reminders[key].changedAt || 0,
                   secure: isSettled(state.questions[item.key]) });
      }
    }
  }
  return out;
}

export const hasRead = (state, lessonId, chapterId) =>
  !!state.chaptersRead[chapterKey(lessonId, chapterId)];

export const chaptersRead = (state, lesson) =>
  lesson.chapters.filter(c => hasRead(state, lesson.id, c.id)).length;

/** The first chapter not yet read — what "new" offers next. */
export const nextChapter = (state, lesson) =>
  lesson.chapters.find(c => !hasRead(state, lesson.id, c.id)) ?? null;

/**
 * One exercise. `share` is what it contributes to the lesson's percentage:
 * the settled part of what has been seen, with the round size as a floor under
 * the denominator — otherwise one settled question out of a pool of twenty-five
 * would read as a finished exercise.
 */
export function exerciseStatus(state, lesson, exercise, today = dayOf()) {
  let seen = 0, settled = 0, due = 0, open = 0;

  for (const item of exercise.items) {
    const r = state.questions[item.key];
    if (!r || r.seen === 0) continue;
    seen += 1;
    if (isSettled(r)) settled += 1;
    if (isDue(r, today)) due += 1;
    if (hasOpenMistake(r)) open += 1;
  }

  const available = (exercise.needs ?? []).every(id => hasRead(state, lesson.id, id));
  const share = seen === 0 ? 0 : Math.min(1, settled / Math.max(seen, exercise.pick));
  const secure = seen > 0 && open === 0 && settled === seen;

  return {
    seen, settled, due, open, share, secure, available,
    unseen: exercise.items.length - seen
  };
}

/**
 * One lesson. The percentage counts settled questions over *all* questions of
 * the lesson, not only the ones begun — otherwise it would fall as soon as a
 * new exercise is touched. It is reachable, and it never goes backwards by
 * itself.
 */
export function lessonStatus(state, lesson, today = dayOf()) {
  const exercises = lesson.exercises.map(e => exerciseStatus(state, lesson, e, today));

  // Two measures of the same lesson, counted over the same questions so that
  // one can never overtake the other: how many have been met at all, and how
  // many have settled. A question cannot settle before the eighth day, so the
  // first number is the only one that moves in the first week — which is why
  // the bar shows both.
  const totalItems = lesson.exercises.reduce((n, e) => n + e.items.length, 0) || 1;
  const seenItems = exercises.reduce((n, e) => n + e.seen, 0);
  const settledItems = exercises.reduce((n, e) => n + e.settled, 0);
  const percent = Math.round(100 * settledItems / totalItems);

  return {
    percent, totalItems, seenItems, settledItems,
    secureExercises: exercises.filter(e => e.secure).length,
    totalExercises: lesson.exercises.length,
    due: exercises.reduce((n, e) => n + e.due, 0),
    withMistakes: exercises.filter(e => e.open > 0).length,
    chaptersRead: chaptersRead(state, lesson),
    totalChapters: lesson.chapters.length,
    nextChapter: nextChapter(state, lesson),
    badge: state.badges[lesson.id] ?? null,
    started: exercises.some(e => e.seen > 0) || chaptersRead(state, lesson) > 0,
    exercises
  };
}

/**
 * The day's round, across every lesson: what is due now, and what reading would
 * open up next. New questions only come from exercises whose chapters have been
 * read — that is the whole of the gate, and it never blocks practice.
 */
export function dayRound(state, lessons, today = dayOf()) {
  const dueByLesson = [];
  let due = 0;

  for (const lesson of lessons) {
    const status = lessonStatus(state, lesson, today);
    if (status.due > 0) dueByLesson.push({ lesson, due: status.due });
    due += status.due;
  }

  // The second card always says something. In order: a chapter still to read,
  // then questions never seen, then the chapters to look up again. A card that
  // vanishes leaves the screen with no way back into the material.
  let next = null;
  for (const lesson of lessons) {
    const chapter = nextChapter(state, lesson);
    if (!chapter) continue;
    next = {
      kind: "read", lesson, chapter,
      opens: lesson.exercises.filter(e => (e.needs ?? []).includes(chapter.id)).length,
      index: lesson.chapters.indexOf(chapter) + 1,
      total: lesson.chapters.length
    };
    break;
  }

  if (!next) {
    for (const lesson of lessons) {
      const status = lessonStatus(state, lesson, today);
      const fresh = status.exercises.findIndex((e, i) =>
        e.available && e.unseen > 0 && lesson.exercises[i]);
      if (fresh < 0) continue;
      next = {
        kind: "practise", lesson,
        exercise: lesson.exercises[fresh],
        index: status.secureExercises,
        total: status.totalExercises
      };
      break;
    }
  }

  if (!next && lessons.length) {
    const lesson = lessons[0];
    next = {
      kind: "reread", lesson,
      index: lesson.chapters.length,
      total: lesson.chapters.length
    };
  }

  return { due, dueByLesson, lessons: dueByLesson.length, next };
}

/**
 * Bronze from 70 per cent of answers right, silver 85, gold 95 — over the
 * lesson. A badge is for the lesson, so the lesson has to have been practised:
 * every exercise at least one round's worth of its questions (or all of them,
 * where it has fewer). Before that, a perfect start on the first exercise
 * would have been gold for a lesson seven-eighths untouched.
 */
export function badgeFor(state, lesson) {
  let seen = 0, wrong = 0;
  for (const exercise of lesson.exercises) {
    let met = 0;
    for (const item of exercise.items) {
      const r = state.questions[item.key];
      if (!r || r.seen === 0) continue;
      met += 1;
      seen += r.seen;
      wrong += r.wrong;
    }
    if (met < Math.min(exercise.pick, exercise.items.length)) return null;
  }
  if (seen < 20) return null;
  const right = (seen - wrong) / seen;
  if (right >= 0.95) return "gold";
  if (right >= 0.85) return "silver";
  if (right >= 0.70) return "bronze";
  return null;
}
