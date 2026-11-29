// The home screen: where you stand, what today asks of you, and the lessons.

import { el, icon, ring, medal, bar } from "../ui.js";
import { t } from "../text.js";
import { lessonStatus, dayRound } from "../progress.js";
import { displayTitle } from "../lessons.js";

const FILTERS = [
  { id: "all", label: t.all, keep: () => true },
  { id: "due", label: t.toRepeat, keep: s => s.due > 0 },
  { id: "mistakes", label: t.withMistakes, keep: s => s.withMistakes > 0 }
];

export function lessonList({ state, lessons, filter = "all", onFilter }) {
  const round = dayRound(state, lessons);
  const statuses = new Map(lessons.map(l => [l.id, lessonStatus(state, l)]));
  const active = FILTERS.find(f => f.id === filter) ?? FILTERS[0];
  const shown = lessons.filter(l => active.keep(statuses.get(l.id)));

  return el("div", { class: "screen" },
    statusBar(state),
    dailyRound(round, state),
    el("nav", { class: "chips", "aria-label": t.lessons },
      FILTERS.map(f => el("button", {
        class: `chip${f.id === filter ? " chip--on" : ""}`,
        type: "button",
        "aria-pressed": f.id === filter,
        onclick: () => onFilter(f.id)
      }, f.label))),
    el("ul", { class: "lessons" },
      shown.length
        ? shown.map(l => el("li", {}, lessonCard(l, statuses.get(l.id))))
        : el("li", { class: "empty" }, lessons.length ? t.noneMatch : t.noLessons))
  );
}

function statusBar(state) {
  return el("header", { class: "topbar" },
    el("div", { class: "status" },
      // A streak of nothing is not an achievement, so it does not get the
      // colour that is meant to appear about once a session.
      state.streak.days > 0
        ? el("span", { class: "streak" }, icon("flame", 15), t.streakDays(state.streak.days))
        : null,
      el("span", { class: "muted" }, t.points(state.points))),
    el("nav", { class: "topbar-actions" },
      el("a", { class: "icon-button", href: "#/history", "aria-label": t.history }, icon("calendar", 22)),
      el("a", { class: "icon-button", href: "#/account", "aria-label": t.account }, icon("person", 22))));
}

function dailyRound(round, state) {
  const cards = [];

  if (round.due > 0) {
    // The pile is measured at the start of the day, not now: answering a
    // question takes it out of the count, so "done" cannot be read off later.
    const started = state.day.dueAtStart ?? round.due;
    const done = Math.max(0, started - round.due);
    cards.push(el("a", { class: "card card--accent daily", href: "#/round" },
      el("span", { class: "daily-mark" }, icon("repeat", 28)),
      el("span", { class: "daily-inner" },
        el("span", { class: "daily-body" },
          el("h2", {}, t.repeat),
          el("p", {}, t.repeatFrom(round.lessons))),
        ring(done, Math.max(started, round.due), { size: 56, label: t.repeat }))));
  } else {
    cards.push(el("div", { class: "card daily daily--quiet" },
      el("span", { class: "daily-mark" }, icon("repeat", 28)),
      el("span", { class: "daily-inner" },
        el("span", { class: "daily-body" },
          el("h2", {}, t.nothingDue),
          el("p", {}, t.nothingDueHint)))));
  }

  if (round.next) {
    const { lesson, chapter, index, total } = round.next;
    cards.push(el("a", { class: "card daily", href: `#/lesson/${lesson.id}/chapter/${chapter.id}` },
      el("span", { class: "daily-mark" }, icon("book", 28)),
      el("span", { class: "daily-inner" },
        el("span", { class: "daily-body" },
          el("h2", {}, index === 1 ? t.readNew : t.readOn),
          // The chapter number is in the ring; repeating it here makes the line wrap.
          el("p", {}, displayTitle(lesson))),
        ring(index - 1, total, { size: 56, label: t.chapterOf(index, total) }))));
  }

  return el("section", { class: "daily-round", "aria-label": t.repeat }, cards);
}

function lessonCard(lesson, status) {
  const line = status.started
    ? el("p", { class: "muted" },
        t.secure(status.percent), " · ",
        status.due > 0
          ? el("b", { class: "accent" }, t.dueCount(status.due))
          : t.nothingToRepeat)
    : el("p", { class: "muted" }, t.notStarted(status.totalChapters, status.totalExercises));

  return el("a", { class: "card lesson", href: `#/lesson/${lesson.id}` },
    el("div", { class: "lesson-head" },
      el("h3", {}, displayTitle(lesson)),
      status.badge ? medal(status.badge, 18) : null),
    line,
    status.started ? bar(status.percent / 100) : null);
}
