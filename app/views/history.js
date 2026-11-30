// The calendar of days practised, and the same days as a list.
//
// Two views of one thing: the calendar answers "have I been keeping this up",
// the list answers "what did I actually do". Neither is a summary of the
// other, so both are kept.

import { el, icon, medal } from "../ui.js";
import { t } from "../text.js";
import { monthGrid, entryOf, totals, recent, shiftMonth } from "../history.js";

function calendar({ state, at, today, onMonth }) {
  const cells = monthGrid(at.year, at.month);
  const grid = el("div", { class: "cal-grid" });

  for (const label of t.weekdayLetters) {
    grid.append(el("span", { class: "cal-weekday" }, label));
  }
  for (const day of cells) {
    if (!day) { grid.append(el("span", {})); continue; }
    const entry = entryOf(state.log, day);
    const practised = (entry?.answered ?? 0) > 0;
    const classes = ["cal-day"];
    if (practised) classes.push("is-practised");
    if (day === today) classes.push("is-today");
    if (day > today) classes.push("is-ahead");
    grid.append(el("span", { class: classes.join(" "),
                             title: practised ? t.questionCount(entry.answered) : null },
      String(Number(day.slice(8)))));
  }

  const ahead = shiftMonth(at, 1);
  const atCurrent = `${ahead.year}-${String(ahead.month).padStart(2, "0")}` > today.slice(0, 7);

  return el("div", { class: "cal" },
    el("div", { class: "cal-head" },
      el("button", { class: "icon-button", type: "button", "aria-label": t.previousMonth,
                     onclick: () => onMonth(shiftMonth(at, -1)) }, icon("back", 15)),
      el("p", { class: "cal-month" }, t.monthName(at.year, at.month)),
      el("button", { class: "icon-button", type: "button", "aria-label": t.nextMonth,
                     disabled: atCurrent ? "" : null,
                     onclick: atCurrent ? null : () => onMonth(shiftMonth(at, 1)) },
        icon("forward", 15))),
    grid);
}

function dayRow(day) {
  const share = day.answered > 0 ? Math.round(100 * day.right / day.answered) : 0;
  return el("div", { class: "row day-row" },
    el("span", { class: "row-body" },
      el("p", { class: "row-title" }, t.dayName(day.day)),
      el("p", { class: "row-note" },
        `${t.questionCount(day.answered)} ${t.fromLessons((day.lessons ?? []).length)} · ${t.rightShare(share)}`)),
    (day.badges ?? []).length ? medal(day.badges[0], 16) : null,
    el("span", { class: "day-points" }, `+${day.points}`));
}

export function history({ state, tab, at, today, onTab, onMonth }) {
  const sums = totals(state);
  const list = recent(state.log);

  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/" }, icon("back", 16), t.back)),
    el("h1", { class: "page-title" }, t.history),

    el("div", { class: "tabs" },
      el("button", { class: `tab${tab === "calendar" ? " is-on" : ""}`, type: "button",
                     "data-label": t.calendar, onclick: () => onTab("calendar") },
        el("span", {}, t.calendar)),
      el("button", { class: `tab${tab === "list" ? " is-on" : ""}`, type: "button",
                     "data-label": t.asList, onclick: () => onTab("list") },
        el("span", {}, t.asList))),

    tab === "calendar" ? calendar({ state, at, today, onMonth }) : null,

    el("div", { class: "tiles tiles--three" },
      el("div", { class: "tile" },
        el("p", { class: "tile-value" }, String(sums.daysPractised)),
        el("p", { class: "tile-label" }, t.daysPractised)),
      el("div", { class: "tile" },
        el("p", { class: "tile-value" }, t.streakDays(sums.longestStreak)),
        el("p", { class: "tile-label" }, t.longestStreak)),
      el("div", { class: "tile" },
        el("p", { class: "tile-value" }, t.pointsNumber(sums.points)),
        el("p", { class: "tile-label" }, t.pointsLabel))),

    list.length
      ? el("div", { class: "list" }, ...list.slice(0, tab === "list" ? 30 : 3).map(dayRow))
      : el("div", { class: "empty" }, el("p", {}, t.noDays)));
}
