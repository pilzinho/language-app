// Spaced repetition. Pure functions: no DOM, no storage, no clock of its own —
// the day is always passed in, so tests can move time around freely.

/** Days to wait after reaching each level. Level 0 and 1 come back the same day. */
// Days until a question comes round again, by level. Level 1 is one day, not
// zero: a question answered today is never due again today. What a learner
// just got wrong comes back inside the same round instead (see run.js), which
// is where repeating actually helps and where it does not distort the count
// of what is waiting on another day.
export const INTERVALS = [0, 1, 2, 4, 7, 14, 30];

/** From this level on, a question counts as settled. */
export const SETTLED = 4;

export const TOP_LEVEL = INTERVALS.length - 1;

/** Points stop accruing beyond this in a day, so a marathon cannot buy a streak. */
export const DAILY_MAX = 600;

/** Reaching this counts the day as practised. */
export const DAILY_GOAL = 150;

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

/** A question nobody has answered yet. */
export const blank = () => ({ level: 0, seen: 0, wrong: 0, dueAt: null, lastAt: null });

/**
 * Answering a question. Returns a new record; the old one is left alone.
 * Rising takes one correct answer at a time; a mistake drops straight to 1,
 * because a wrong answer says the interval was too long, not slightly too long.
 */
export function answer(record, correct, today) {
  const r = { ...blank(), ...record };
  const next = { ...r, seen: r.seen + 1, lastAt: today };
  if (correct) {
    next.level = Math.min(r.level + 1, TOP_LEVEL);
  } else {
    next.level = 1;
    next.wrong = r.wrong + 1;
  }
  next.dueAt = addDays(today, INTERVALS[next.level]);
  return next;
}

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
export function drawRound({ items, pick, records, today, allowNew = true }) {
  const recordOf = key => records[key];
  const due = [], fresh = [], rest = [];

  for (const item of items) {
    const r = recordOf(item.key);
    if (!r || r.seen === 0) { fresh.push(item); continue; }
    if (isDue(r, today)) due.push(item); else rest.push(item);
  }

  due.sort((a, b) => {
    const ra = recordOf(a.key), rb = recordOf(b.key);
    if (rb.wrong !== ra.wrong) return rb.wrong - ra.wrong;
    return (ra.dueAt ?? "") < (rb.dueAt ?? "") ? -1 : 1;
  });
  rest.sort((a, b) => (recordOf(a.key).lastAt ?? "") < (recordOf(b.key).lastAt ?? "") ? -1 : 1);

  const round = due.slice(0, pick);
  if (allowNew) for (const item of fresh) { if (round.length >= pick) break; round.push(item); }
  for (const item of rest) { if (round.length >= pick) break; round.push(item); }
  return round;
}
