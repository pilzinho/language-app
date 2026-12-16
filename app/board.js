// The leaderboard of a group. Pure: it reads the day log and the public
// documents of the group and gives back numbers and places, so both views can
// be checked without a browser or a network.
//
// Weeks run Monday to Sunday by the device's own date, like the history
// screen. Two members in different time zones may disagree for a few hours
// around midnight on Sunday; for one family that is not worth a server clock.

import { NO_AVATAR_ID } from "./avatars.js";
import { addDays, daysBetween } from "./scheduler.js";
import { currentStreak } from "./history.js";

/**
 * The all-time view divides by at least this many days. Without it, someone
 * on their first day would divide by one, and a single long afternoon would
 * put them at the top. With it, everyone is ranked from the first day, and a
 * first week only reads lower than it is until the seventh day.
 */
export const MIN_DAYS = 7;

/** The longest first name another member sees. The rules allow no more. */
export const NAME_MAX = 20;

/** The Monday of the week a day belongs to, as "YYYY-MM-DD". */
export function weekStart(day) {
  const [y, m, d] = day.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();   // 0 is Sunday
  return addDays(day, -((weekday + 6) % 7));
}

function logDays(log) {
  const out = [];
  for (const [month, inMonth] of Object.entries(log ?? {})) {
    for (const [day, entry] of Object.entries(inMonth ?? {})) out.push([`${month}-${day}`, entry]);
  }
  return out;
}

/** Points and answers from Monday to today. Days after today do not count. */
export function weekTotals(log, today) {
  const from = weekStart(today);
  let points = 0, answered = 0;
  for (const [day, entry] of logDays(log)) {
    if (day < from || day > today) continue;
    points += entry?.points ?? 0;
    answered += entry?.answered ?? 0;
  }
  return { week: from, points, answered };
}

/**
 * Every point in the log, and the first day anything was answered. A day that
 * was opened but not practised does not start the count: it would only lower
 * the points per day of someone who looked before they began.
 */
export function totals(log) {
  let points = 0, firstDay = null;
  for (const [day, entry] of logDays(log)) {
    points += entry?.points ?? 0;
    if ((entry?.answered ?? 0) > 0 && (!firstDay || day < firstDay)) firstDay = day;
  }
  return { points, firstDay };
}

/** The first name as others see it: trimmed, at most NAME_MAX characters. */
export const publicName = name => [...String(name ?? "").trim()].slice(0, NAME_MAX).join("").trim();

/**
 * What this learner shows their group, or null when there is nothing to show:
 * not in a group, or no name to show it under. Only these fields leave the
 * device; mistakes, answers, bookmarks and the sign-in address never do.
 * `updatedAt` is left to the server's clock.
 */
export function publicEntry(state, today) {
  const group = state?.settings?.group ?? "";
  const name = publicName(state?.settings?.name);
  if (!group || !name) return null;
  const week = weekTotals(state.log, today);
  const all = totals(state.log);
  return {
    name,
    avatar: state.settings.avatar || NO_AVATAR_ID,
    group,
    week: week.week,
    weekPoints: week.points,
    weekAnswered: week.answered,
    // The points from before the log counted them per day are points too:
    // the total here is the one the home screen shows.
    totalPoints: all.points + (state.pointsBase ?? 0),
    firstDay: all.firstDay,
    streak: currentStreak(state.log, today)
  };
}

/** Calendar days from the first day to today, both counted. */
const daysIn = (firstDay, today) => (firstDay ? daysBetween(firstDay, today) + 1 : 0);

/**
 * Points per day since the first day, over every calendar day, practised or
 * not, and never over fewer than MIN_DAYS. Someone who began three months ago
 * does not lead for that alone, and coming back every day pays.
 */
export function perDay(entry, today) {
  if (!entry?.firstDay) return 0;
  return (entry.totalPoints ?? 0) / Math.max(MIN_DAYS, daysIn(entry.firstDay, today));
}

/**
 * Places for one of the two views. `view` is "week" or "total".
 *
 * Returns the rows in order, each with `place` and `value`, the number the
 * row shows: the week's points, or the points per day rounded the way the
 * screen shows them. Rows with the same value share a place and the next
 * place is skipped (1, 1, 3), so nobody is second on a tie-break they cannot
 * see. Within a place rows are by name, so the order does not change from one
 * opening to the next. Everyone is ranked in both views from the first day.
 *
 * A document from an earlier week counts this week as nothing: its owner has
 * not practised since Monday, or not on a device that has written since.
 */
export function rank(entries, { view = "week", today }) {
  const monday = weekStart(today);
  const byName = (a, b) => a.name.localeCompare(b.name, "de") || String(a.uid ?? "").localeCompare(String(b.uid ?? ""));
  const rows = (entries ?? []).map(entry => ({
    ...entry,
    streak: shownStreak(entry, today),
    value: view === "week"
      ? (entry.week === monday ? entry.weekPoints ?? 0 : 0)
      : Math.round(perDay(entry, today))
  }));

  rows.sort((a, b) => b.value - a.value || byName(a, b));
  rows.forEach((row, i) => {
    row.place = i > 0 && rows[i - 1].value === row.value ? rows[i - 1].place : i + 1;
  });
  return rows;
}

/**
 * The streak a row shows. A member's document holds the streak as it was when
 * they last practised, and a streak is broken by a day without the goal; so
 * it is only shown while their last write is from today or yesterday. The
 * learner's own row, made on this device, has no `seen` and is current.
 */
export function shownStreak(entry, today) {
  if (!entry?.streak) return 0;
  if (!entry.seen) return entry.streak;
  return entry.seen >= addDays(today, -1) ? entry.streak : 0;
}

/** "Platz 2 von 5": where one member stands this week, or null if not listed. */
export function standing(entries, uid, today) {
  const rows = rank(entries, { view: "week", today });
  const row = rows.find(r => r.uid === uid);
  return row ? { place: row.place, of: rows.length } : null;
}

/**
 * Who the learner is measured against on the home screen, from the rows of
 * rank() for the week:
 *
 *   { kind: "alone" }                         nobody else in the group
 *   { kind: "tied", name, others }            the same points as `name` and
 *                                             `others` more besides
 *   { kind: "ahead", name, gap }              first, `gap` points before `name`
 *   { kind: "behind", name, gap }             `gap` points to the one just above
 *
 * Each but "alone" carries `share`, 0 to 1: the learner's points against the
 * place just above, for the bar under the line; 1 when nobody is above.
 *
 * Among several on one place the first by name is meant, as the list shows
 * them. null when the learner is not in the rows.
 */
export function rival(rows, uid) {
  const at = (rows ?? []).findIndex(r => r.uid === uid);
  if (at < 0) return null;
  const me = rows[at];
  if (rows.length === 1) return { kind: "alone" };
  const higher = rows.filter(r => r.value > me.value).map(r => r.value);
  const next = higher.length ? Math.min(...higher) : null;
  const share = next ? me.value / next : 1;
  const same = rows.filter(r => r !== me && r.value === me.value);
  if (same.length) return { kind: "tied", name: same[0].name, others: same.length - 1, share };
  if (me.place === 1) return { kind: "ahead", name: rows[at + 1].name, gap: me.value - rows[at + 1].value, share };
  const above = rows.find(r => r.value === next);
  return { kind: "behind", name: above.name, gap: next - me.value, share };
}

/** The alphabet of a group code: no 0, O, 1, I or L, which read alike. */
export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 6;

/** A new group code. `rand` returns 0..1, as Math.random does. */
export function newCode(rand = Math.random) {
  return Array.from({ length: CODE_LENGTH },
    () => CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)]).join("");
}

/**
 * What someone typed as a code, made into one if it can be: case and spaces
 * do not matter. Returns null when it cannot be a code at all.
 */
export function readCode(typed) {
  const code = String(typed ?? "").toUpperCase().replace(/[\s-]/g, "");
  return code.length === CODE_LENGTH && [...code].every(c => CODE_ALPHABET.includes(c)) ? code : null;
}
