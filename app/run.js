// Putting a round together and recording what comes back.
//
// This module decides *what* is asked and *what an answer means*; it never
// touches the page. The view renders it and hands the answers back here.

import { drawRound, answer as reschedule, blank, dayOf, isDue, reachesTop, DAILY_GOAL } from "./scheduler.js";
import { scoreAnswer, logDay, payExtra, keepStreakBadges, EXTRA_ROUND, EXTRA_TOP, EXTRA_GOAL, ROUND_EXTRA_MIN } from "./state.js";
import { streakOf, STREAK_BADGES } from "./streak.js";
import { badgeFor, hasRead, markedItems } from "./progress.js";
import { check, same } from "./answers.js";

/**
 * Build cards come out of the lesson file in the order of the solution, so a
 * learner could answer by tapping left to right without reading. They are
 * shuffled once, here, and carried on the entry: the view must never shuffle,
 * or the cards would jump on every tap.
 *
 * A shuffle that happens to land on an accepted sentence is thrown away. With
 * two or three cards there are few arrangements, so the attempts are capped
 * and the last one is taken rather than looping.
 */
export function shuffleCards(item, rand = Math.random) {
  const cards = [...item.cards];
  if (cards.length < 2) return cards;
  const solves = order => (item.accepted ?? []).some(a => same(a, order.join(" ")));

  for (let attempt = 0; attempt < 8; attempt += 1) {
    for (let i = cards.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    if (!solves(cards)) break;
  }
  return cards;
}

/** Every item of an exercise, carrying what is needed to ask and judge it. */
const entries = (lesson, exercise, items, rand = Math.random) =>
  items.map(item => (exercise.type === "build"
    ? { lesson, exercise, item, cards: shuffleCards(item, rand) }
    : { lesson, exercise, item }));

const available = (state, lesson, exercise) =>
  (exercise.needs ?? []).every(id => hasRead(state, lesson.id, id));

/** One exercise, practised on its own. New questions are allowed. */
export function exerciseRound(state, lesson, exercise, today = dayOf()) {
  const items = drawRound({
    items: exercise.items,
    pick: exercise.pick,
    records: state.questions,
    today,
    allowNew: available(state, lesson, exercise)
  });
  return entries(lesson, exercise, items);
}

/**
 * The bookmarked questions of one lesson, all of them, in lesson order. A
 * question is bookmarked because it kept going wrong; practising it on demand
 * is the point, so it is asked whether it is due or not.
 */
export function markedRound(state, lesson) {
  return markedItems(state, lesson)
    .flatMap(({ exercise, item }) => entries(lesson, exercise, [item]));
}

/** One task on its own, asked whether it is due or not: a saved question practised again. */
export function singleRound(lesson, exercise, item) {
  return entries(lesson, exercise, [item]);
}

/**
 * Everything due across these lessons, hardest first within each exercise and
 * then interleaved, so two questions from the same exercise rarely follow one
 * another. A round that marches through one exercise at a time teaches the
 * pattern of the exercise rather than the grammar.
 */
export function dueRound(state, lessons, today = dayOf(), limit = 20) {
  const byExercise = [];

  for (const lesson of lessons) {
    for (const exercise of lesson.exercises) {
      const due = exercise.items.filter(item => isDue(state.questions[item.key], today));
      if (due.length) byExercise.push(entries(lesson, exercise, due));
    }
  }

  const mixed = [];
  for (let i = 0; mixed.length < limit; i += 1) {
    const taking = byExercise.filter(list => list.length > i);
    if (!taking.length) break;
    for (const list of taking) {
      if (mixed.length >= limit) break;
      mixed.push(list[i]);
    }
  }
  return mixed;
}

/**
 * Records one answer: the schedule, the points, the day's tally, and the
 * extra for a question that has just reached the top level. `top` is what
 * that extra paid, kept apart from `earned` so the round's end can name it.
 *
 * `schedule` is false for a second attempt within the same round. The schedule
 * should say whether the question was known when it was asked; a repeat two
 * questions later would otherwise push it further out than a question that was
 * right the first time, which is backwards. For the same reason a second
 * attempt pays half.
 */
export function record(state, { lesson, exercise, item }, response, today = dayOf(),
                       { schedule = true } = {}) {
  const correct = check(exercise, item, response);

  let reached = false;
  if (schedule) {
    const before = state.questions[item.key] ?? blank();
    state.questions[item.key] = reschedule(before, correct, today);
    reached = reachesTop(before, state.questions[item.key]);
  }
  const earned = scoreAnswer(state, item.key, correct, today, { firstTry: schedule });
  const top = reached ? payExtra(state, `top:${item.key}`, EXTRA_TOP, today) : 0;
  logDay(state, { lessonId: lesson.id }, today);

  return { correct, earned, top };
}

/**
 * Where a missed question goes back into the round: to the end, after every
 * question has had its first turn. The round then has two parts that can be
 * told apart — the first pass, which says what was known, and "Versuch's
 * nochmal", which is plainly a second try. Slipped back in a few questions
 * later, a missed question looked like a new one asked twice by mistake.
 */
export const retryLater = (queue, index) => [...queue, index];

/**
 * Whether the round is in its second part. The first pass asks every question
 * once, in order, so it is exactly as long as the round has questions.
 */
export const retrying = run => run.at >= run.items.length;

/**
 * One state per question, for the segmented bar, in the order of the first
 * pass. `outcomes` maps a question to its answers so far, right or wrong.
 *
 *   open      not answered yet
 *   right     right the first time
 *   missed    wrong the first time, its second try still to come
 *   current   the second try being asked now
 *   fixed     wrong, then right on the second try
 *   wrong     wrong both times
 */
export function segments(run) {
  const now = retrying(run) ? run.queue[run.at] : null;
  return run.items.map((_, index) => {
    const [first, second] = run.outcomes.get(index) ?? [];
    if (first === undefined) return "open";
    if (first) return "right";
    if (second === undefined) return index === now ? "current" : "missed";
    return second ? "fixed" : "wrong";
  });
}

/** Where the second part stands: the how-manyth try this is, of how many. */
export function retryCount(run) {
  return { at: run.at - run.items.length + 1, of: run.queue.length - run.items.length };
}

/**
 * Which round-extra a round can earn, as the mark's name, or null.
 *
 *   exercise  one exercise practised on its own: once per exercise and day
 *   due       what is due, mixed: once a day for the home screen's round
 *             across every lesson, and once a day for each lesson's own,
 *             so neither takes the other's extra
 *   marked    bookmarked questions: never, or a learner could bookmark an
 *             easy question and collect the extra on it all day
 *   single    one saved question practised again: never
 *
 * Anything else, a round nobody said the kind of included, pays nothing.
 */
export function roundExtraId({ kind, lessonId, exerciseId } = {}) {
  if (kind === "exercise" && lessonId != null && exerciseId) return `round:${lessonId}:${exerciseId}`;
  if (kind === "due") return lessonId != null ? `round:due:${lessonId}` : "round:due";
  return null;
}

/**
 * Closes a round: the extras, the streak, the badge, the line in the day's
 * log. Done once at the end rather than per answer, because a badge announced
 * in the middle of a round would interrupt the only thing the screen is for.
 *
 * `earned` is what this round paid before its end, answers and top-level
 * extras together. The goal counts as reached *by this round* only if the day
 * stood below it before the round began: the fifth round of a day is not a
 * celebration of something done in the first.
 *
 * `round` describes the round for its extra: `{ kind, lessonId, exerciseId,
 * size, clean }`. Clean means every question was right on its first try, so
 * "Versuch's nochmal" never came up.
 *
 * `extras` in the result lists what the end paid, in the order the screen
 * shows it: `{ kind: "round" | "goal", points }`. `streakBadge` is the number
 * of days whose badge this round earned, or null; `week` is set when it
 * reached the weekly goal: `{ joker }`, false when the stock was full.
 */
export function finish(state, lessons, today = dayOf(), { earned = 0, round = null } = {}) {
  const startedAt = state.day.date === today ? state.day.points - earned : 0;
  const extras = [];

  const roundId = round?.clean && round.size >= ROUND_EXTRA_MIN ? roundExtraId(round) : null;
  if (roundId) {
    const points = payExtra(state, roundId, EXTRA_ROUND, today);
    if (points) extras.push({ kind: "round", points });
  }
  // Paid at the end of the round that reaches the goal, or of the next one
  // if the app was closed in between: the mark says whether it has been.
  if (state.day.points >= DAILY_GOAL) {
    const points = payExtra(state, "goal", EXTRA_GOAL, today);
    if (points) extras.push({ kind: "goal", points });
  }

  // The streak is for days of real work, not for opening the app: it is read
  // from the days on which the goal was reached.
  const reached = state.day.points >= DAILY_GOAL;
  const reachedNow = reached && startedAt < DAILY_GOAL;
  const earnedBadges = [];

  for (const lesson of lessons) {
    const badge = badgeFor(state, lesson);
    if (badge && BADGES.indexOf(badge) > BADGES.indexOf(state.badges[lesson.id])) {
      state.badges[lesson.id] = badge;
      earnedBadges.push({ lesson, badge });
      logDay(state, { lessonId: lesson.id, badge }, today);
    }
  }

  keepStreakBadges(state, today);
  const streak = streakOf(state, today);
  // Both come with the day's goal, so they are announced once: by the round
  // that reached it, or, if that one was left early, by the one that pays it.
  const goalIsNew = reachedNow || extras.some(x => x.kind === "goal");
  const streakBadge = goalIsNew
    ? STREAK_BADGES.find(n => state.streakBadges[n] === today) ?? null : null;
  const week = goalIsNew && streak.week.done === streak.week.goal ? { joker: streak.week.joker } : null;

  return { streak: streak.current, badges: earnedBadges, reached, reachedNow, extras, streakBadge, week };
}

const BADGES = ["bronze", "silver", "gold"];

/** How long "instant" is: long enough to see that it was right. */
export const INSTANT_MS = 1000;

/**
 * How long a checked answer stays before the round moves on by itself, in
 * milliseconds, or null when it waits for Weiter. Only a right answer moves
 * on: a wrong one is there to be looked at. A question with no explanation
 * has nothing to read, so it takes the shortest time whatever is set.
 */
export function advanceDelay(settings, item, result) {
  const choice = settings?.autoNext ?? "off";
  if (!result?.correct || choice === "off") return null;
  if (choice === "instant" || !item?.why) return INSTANT_MS;
  return Number(choice) * 1000;
}
