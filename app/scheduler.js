// Spaced repetition. Pure functions: no DOM, no storage, no clock of its own —
// the day is always passed in, so tests can move time around freely.

// Days until a question comes round again, by level. Level 1 is one day, not
// zero: a question answered today is never due again today. What a learner
// just got wrong comes back inside the same round instead (see run.js), which
// is where repeating actually helps and where it does not distort the count
// of what is waiting on another day.
export const INTERVALS = [0, 1, 2, 4, 7, 14, 30];

/** From this level on, a question counts as settled. */
export const SETTLED = 4;

export const TOP_LEVEL = INTERVALS.length - 1;

/**
 * Points stop accruing beyond this in a day, so a marathon cannot buy a streak.
 * 1000 since 0.6.0 (was 600): with the extras, 600 came after half an hour,
 * and two keen members of a group sat level at the top of every week.
 */
export const DAILY_MAX = 1000;

/** Reaching this counts the day as practised. */
export const DAILY_GOAL = 150;

/** Seats a round holds open for questions never seen, while any remain. */
export const NEW_PER_ROUND = 3;

/** "2026-11-29" for a Date, in local time: the learner's day, not UTC's. */
export function dayOf(date = new Date()) {
  const pad = n => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(day, days) {
  const [y, m, d] = day.split("-").map(Number);
  return dayOf(new Date(y, m - 1, d + days));
}

export function daysBetween(from, to) {
  const [ay, am, ad] = from.split("-").map(Number);
  const [by, bm, bd] = to.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/** The Monday of the week a day belongs to, as "YYYY-MM-DD". */
export function weekStart(day) {
  const [y, m, d] = day.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();   // 0 is Sunday
  return addDays(day, -((weekday + 6) % 7));
}

/** A question nobody has answered yet. */
export const blank = () => ({ level: 0, seen: 0, wrong: 0, dueAt: null, lastAt: null });

/**
 * How far a due date may wander from its interval, in days.
 *
 * Without this, everything practised on one day travels through the schedule
 * as a block and comes back on the same days for weeks: an hour of practice on
 * Sunday is an hour of repetition next Sunday. Spreading the longer intervals
 * by about a sixth breaks the block up without changing what the intervals
 * mean. Short ones are left alone — there is nowhere for one day to move to.
 */
export const spreadOf = days => (days < 4 ? 0 : Math.max(1, Math.round(days * 0.15)));

/**
 * Answering a question. Returns a new record; the old one is left alone.
 * Rising takes one correct answer at a time; a mistake drops straight to 1,
 * because a wrong answer says the interval was too long, not slightly too long.
 *
 * Only the first answer of a day can move a question up. A second round of
 * the same exercise on the same day draws questions answered an hour ago, and
 * getting them right again says the answer is still in short-term memory, not
 * that it will hold for a week. Counted as steps, twelve rounds in one evening
 * would carry a question to the top of the schedule. A mistake still counts
 * whenever it happens: it says something the first answer did not.
 */
export function answer(record, correct, today, rand = Math.random) {
  const r = { ...blank(), ...record };
  const next = { ...r, seen: r.seen + 1, lastAt: today };
  if (correct && r.seen > 0 && r.lastAt === today) {
    return next;
  }
  if (correct) {
    next.level = Math.min(r.level + 1, TOP_LEVEL);
  } else {
    next.level = 1;
    next.wrong = r.wrong + 1;
  }
  const days = INTERVALS[next.level];
  const spread = spreadOf(days);
  const shift = spread === 0 ? 0 : Math.round((rand() * 2 - 1) * spread);
  // Never today: a question answered today is not due again today.
  next.dueAt = addDays(today, Math.max(1, days + shift));
  return next;
}

/**
 * Whether an answer carried a question to the top level just now. Only the
 * step onto the top counts: a question already there and answered right
 * again did not get anywhere.
 */
export const reachesTop = (before, after) =>
  (before?.level ?? 0) < TOP_LEVEL && (after?.level ?? 0) === TOP_LEVEL;

export const isDue = (record, today) =>
  !!record && record.seen > 0 && (!record.dueAt || record.dueAt <= today);

/** Wrong at some point and not yet settled again. This is what "with mistakes" means. */
export const hasOpenMistake = record =>
  !!record && record.wrong > 0 && record.level < SETTLED;

export const isSettled = record => !!record && record.level >= SETTLED;

/**
 * What a round draws, in order: what is due (most mistakes first, then longest
 * waiting), then questions never seen, then — only to fill the round — the ones
 * last seen longest ago.
 *
 * `seen` is a lookup from item key to record; `allowNew` is false while the
 * chapters an exercise rests on are still unread.
 */
export function drawRound({ items, pick, records, today, allowNew = true,
                            keepForNew = NEW_PER_ROUND }) {
  const recordOf = key => records[key];
  const due = [], fresh = [], rest = [];

  for (const item of items) {
    const r = recordOf(item.key);
    if (!r || r.seen === 0) { fresh.push(item); continue; }
    if (isDue(r, today)) due.push(item); else rest.push(item);
  }

  // A comparator has to say "equal" when two are: one that never does is
  // inconsistent, and the engine may then order the round however it likes.
  // Ties fall back to the key, so the same records always draw the same round.
  const byMistakesThen = field => (a, b) => {
    const ra = recordOf(a.key), rb = recordOf(b.key);
    if (rb.wrong !== ra.wrong) return rb.wrong - ra.wrong;
    const fa = ra[field] ?? "", fb = rb[field] ?? "";
    if (fa !== fb) return fa < fb ? -1 : 1;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  };
  due.sort(byMistakesThen("dueAt"));
  // The filler used to go by age alone, so a question that keeps going wrong
  // was treated like one that sits, as soon as it was not yet due.
  rest.sort(byMistakesThen("lastAt"));

  // Repetition comes first, but not at the price of never seeing anything new.
  // Once an exercise had as many questions due as a round is long, no unseen
  // question could get in again — and the backlog does not expire, so that was
  // permanent. A few seats are held open while unseen questions remain.
  // Never more than a third of a round: repetition still has the say, and a
  // short round does not turn into a lesson of nothing but new material.
  const held = allowNew
    ? Math.min(keepForNew, fresh.length, Math.floor(pick / 3))
    : 0;
  const firstHelping = Math.min(due.length, Math.max(0, pick - held));

  const round = due.slice(0, firstHelping);
  if (allowNew) for (const item of fresh) { if (round.length >= pick) break; round.push(item); }
  for (const item of due.slice(firstHelping)) { if (round.length >= pick) break; round.push(item); }
  for (const item of rest) { if (round.length >= pick) break; round.push(item); }
  return round;
}
