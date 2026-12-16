// The streak, the days, and what each day held.
//
// The streak card carries what belongs to a streak: its length, the jokers
// that protect it and the badges on its way. Below it the days: this week,
// or the whole month once unfolded. Every past day can be tapped, and so can
// the flag of a week that reached its goal; the box under the days explains
// whichever was tapped, today until then.

import { el, icon, medal, streakMedal } from "../ui.js";
import { t } from "../text.js";
import { dayFacts, monthWeeks, badgeLine, totals, recent, shiftMonth, monthOf } from "../history.js";
import { streakOf, STREAK_BADGES, JOKERS_MAX } from "../streak.js";
import { DAILY_GOAL, addDays, weekStart } from "../scheduler.js";

// --- the streak ---------------------------------------------------------------

/** The jokers as two cards in the hand: one in stock is filled, a free place is dashed. */
function jokerHand(jokers, open, onJokerHelp) {
  return el("button", { class: "joker-hand", type: "button", "data-focus": "jokers",
                        "aria-label": t.jokerStock(jokers, JOKERS_MAX), "aria-expanded": String(open),
                        onclick: onJokerHelp },
    el("span", { class: "joker-cards" },
      Array.from({ length: JOKERS_MAX }, (_, i) =>
        el("span", { class: `joker-card${i < jokers ? " is-there" : ""}` },
          i < jokers ? icon("shield", 18, { stroke: 1.8 }) : null))),
    el("span", { class: "joker-word" }, t.joker, icon(open ? "up" : "down", 11, { stroke: 2 })));
}

/** The badges as stops on a line that the running streak moves along. */
function badgeTrack(current, earned) {
  return el("div", { class: "track" },
    el("span", { class: "track-fill", style: { width: `${(100 * badgeLine(current, STREAK_BADGES)).toFixed(1)}%` } }),
    STREAK_BADGES.map((n, i) =>
      el("span", { class: `track-stop${earned[n] ? " is-earned" : ""}`,
                   style: { left: `${(100 * (i + 1) / STREAK_BADGES.length).toFixed(2)}%` } },
        el("span", { class: "track-medal" }, streakMedal(n, 24, !!earned[n])),
        el("span", { class: "track-label", "aria-hidden": "true" }, t.streakDays(n)))));
}

function streakCard({ streak, earned, jokerHelp, onJokerHelp }) {
  const n = streak.current;
  return el("section", { class: `card streak-card${n ? "" : " is-cold"}` },
    el("div", { class: "streak-head" },
      el("span", { class: "streak-flame" }, icon("flame", 46, { stroke: 1.3 })),
      el("div", { class: "streak-body" },
        n ? [el("p", { class: "streak-count" }, String(n)), el("p", { class: "streak-word" }, t.daysInARow(n))]
          : [el("p", { class: "streak-none" }, t.streakNone), el("p", { class: "streak-word" }, t.streakStarts)]),
      jokerHand(streak.jokers, jokerHelp, onJokerHelp)),
    jokerHelp ? el("p", { class: "joker-how" }, t.jokerHow) : null,
    badgeTrack(n, earned));
}

// --- the days -----------------------------------------------------------------

/** What the box says about a day: its mark, a headline and one line of detail. */
function aboutDay(f) {
  const e = f.entry;
  const answers = e?.answered
    ? `${t.answerCount(e.answered)} ${t.fromLessons((e.lessons ?? []).length)} · ${t.rightShare(Math.round(100 * e.right / e.answered))}`
    : null;
  const about = (mark, head, line, look = "") =>
    ({ mark, head, line, look, title: f.isToday ? t.today : t.dayName(f.day),
       points: f.points, medal: (e?.badges ?? [])[0] });

  if (f.badge) return about(streakMedal(f.badge, 18), t.dayBadge(f.badge), answers);
  if (f.kind === "goal") return about(icon("check", 20), t.dayGoal, answers);
  if (f.kind === "joker") {
    return about(icon("shield", 20), t.dayJoker, e?.answered ? t.dayPart(f.points, DAILY_GOAL) : t.dayJokerNone, "is-won");
  }
  if (f.isToday) {
    return e?.answered ? about(icon("target", 20), t.todayLeft(DAILY_GOAL - f.points), answers)
                       : about(icon("target", 20), t.todayOpen, t.todayOpenNote(DAILY_GOAL));
  }
  return f.kind === "part" ? about(icon("target", 20), t.dayPart(f.points, DAILY_GOAL), answers)
                           : about(icon("target", 20), t.dayNone, null, "is-quiet");
}

const aboutWeek = week => ({
  mark: icon("flag", 20), look: "is-won", title: t.weekOf(week.start),
  head: t.weekGoalReached, line: t.weekDone(week.done, week.joker)
});

function factBox({ mark, head, line, look, title, points, medal: lessonBadge }) {
  return el("div", { class: `day-box ${look}` },
    el("span", { class: "day-mark" }, mark),
    el("div", { class: "day-text" },
      el("p", { class: "day-title" }, el("span", {}, title),
        lessonBadge ? medal(lessonBadge, 13) : null,
        points ? el("span", { class: "day-points" }, `+${points}`) : null),
      el("p", { class: "day-head" }, head),
      line ? el("p", { class: "day-line" }, line) : null));
}

/**
 * One day. Days of a streak join into a band, so `before` and `after` say
 * whether the neighbour in the same row belongs to it as well. A day short of
 * its goal fills from the bottom by as much as was reached.
 */
function dayCell(f, { before, after, rowStart, rowEnd, on, onPick }) {
  const classes = ["cal-day", `is-${f.kind}`];
  if (f.isToday) classes.push("is-today");
  if (on) classes.push("is-on");
  if (f.linked && before) classes.push(rowStart ? "from-row" : "from-day");
  if (f.linked && after) classes.push(rowEnd ? "to-row" : "to-day");
  const face = f.kind === "joker" ? icon("shield", 20)
    : f.badge ? streakMedal(f.badge, 20) : String(Number(f.day.slice(8)));
  const inside = [
    el("span", { class: "cal-fill", style: f.kind === "part" ? `--share: ${Math.round(100 * f.share)}%` : null }),
    el("span", { class: "cal-face" }, face)];
  // A day still to come has nothing to tell.
  if (f.kind === "ahead") return el("span", { class: classes.join(" ") }, inside);
  return el("button", { class: classes.join(" "), type: "button", "data-focus": `day-${f.day}`,
                        "aria-label": `${t.dayName(f.day)}, ${aboutDay(f).head}`, "aria-pressed": String(on),
                        onclick: () => onPick({ day: f.day }) }, inside);
}

function weekRow(cells, { factsOf, weeks, pick, onPick }) {
  const monday = weekStart(cells.find(Boolean));
  const week = weeks.get(monday);
  const linked = day => factsOf(day).linked;
  return [
    cells.map((day, i) => day
      ? dayCell(factsOf(day), {
          before: linked(addDays(day, -1)), after: linked(addDays(day, 1)),
          rowStart: !cells[i - 1], rowEnd: !cells[i + 1], on: pick?.day === day, onPick })
      : el("span", {})),
    week?.reached
      ? el("button", { class: `cal-flag${pick?.week === monday ? " is-on" : ""}`, type: "button",
                       "data-focus": `week-${monday}`, "aria-label": `${t.weekOf(monday)}, ${t.weekGoalReached}`,
                       "aria-pressed": String(pick?.week === monday),
                       onclick: () => onPick({ week: monday }) }, icon("flag", 18))
      : el("span", {})];
}

function daysCard({ factsOf, weeks, today, open, month, pick, onToggle, onMonth, onPick }) {
  const isThisMonth = month.year === monthOf(today).year && month.month === monthOf(today).month;
  // Another month starts with nothing tapped: today is not in it.
  // A sync can take back a week that was tapped a moment ago.
  const still = pick?.week && !weeks.get(pick.week)?.reached ? null : pick;
  const picked = still ?? (!open || isThisMonth ? { day: today } : null);
  const rows = open ? monthWeeks(month.year, month.month)
                    : [Array.from({ length: 7 }, (_, i) => addDays(weekStart(today), i))];
  const arrow = (name, label, by, off) =>
    el("button", { class: "icon-button", type: "button", "aria-label": label, "data-focus": name,
                   disabled: off ? "" : null, onclick: off ? null : () => onMonth(shiftMonth(month, by)) },
      icon(name, 15));

  return el("section", { class: "card days-card" },
    el("div", { class: "cal-head" },
      el("h2", { class: "cal-month" }, open ? t.monthName(month.year, month.month) : t.thisWeek),
      open ? [arrow("back", t.previousMonth, -1, false), arrow("forward", t.nextMonth, 1, isThisMonth)] : null,
      el("button", { class: "cal-toggle", type: "button", "data-focus": "calendar",
                     "aria-label": t.calendar, "aria-expanded": String(open), onclick: onToggle },
        icon("calendar", 19), icon(open ? "up" : "down", 13, { stroke: 2 }))),
    el("div", { class: "cal-grid" },
      t.weekdayLetters.map(letter => el("span", { class: "cal-weekday", "aria-hidden": "true" }, letter)),
      el("span", {}),
      rows.map(cells => weekRow(cells, { factsOf, weeks, pick: picked, onPick }))),
    picked ? factBox(picked.week ? aboutWeek(weeks.get(picked.week)) : aboutDay(factsOf(picked.day)))
           : el("div", { class: "day-box is-empty" }, t.tapADay));
}

// --- what it all adds up to -----------------------------------------------------

function sumsCard(sums, longest) {
  const one = (name, value, label) =>
    el("div", { class: "sum" }, icon(name, 20),
      el("p", { class: "sum-value" }, t.pointsNumber(value)),
      el("p", { class: "sum-label" }, label));
  return el("section", { class: "card sums" },
    one("calendar", sums.daysPractised, t.daysPractised),
    one("bolt", sums.points, t.pointsLabel),
    one("flame", longest, t.longestStreak));
}

export function history({ state, today, open, month, pick, jokerHelp, onToggle, onMonth, onPick, onJokerHelp }) {
  const streak = streakOf(state, today);
  const factsOf = day => dayFacts({ log: state.log, streak, badges: state.streakBadges, today }, day);
  // Today is already in the box above, and an open month shows every day.
  const last = open ? [] : recent(state.log, 4).filter(d => d.day !== today).slice(0, 3);

  return el("div", { class: "screen screen--history" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/" }, icon("back", 16), t.back),
      el("h1", { class: "topbar-title" }, t.history)),
    streakCard({ streak, earned: state.streakBadges, jokerHelp, onJokerHelp }),
    daysCard({ factsOf, weeks: streak.weeks, today, open, month, pick, onToggle, onMonth, onPick }),
    sumsCard(totals(state), streak.longest),
    last.length
      ? el("section", { class: "block" },
          el("h2", { class: "block-head" }, t.lastDays),
          el("div", { class: "list" }, last.map(d => factBox(aboutDay(factsOf(d.day))))))
      : null);
}
