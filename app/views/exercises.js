// The exercises of one lesson.
//
// An exercise a learner cannot reach yet is shown, not hidden: seeing that
// something opens up after chapter 5 is a reason to read chapter 5. Hiding it
// would just make the list shorter.

import { el, icon, homeLink } from "../ui.js";
import { t } from "../text.js";
import { displayTitle } from "../lessons.js";

const LEVEL = { easy: "easy", medium: "medium", hard: "hard" };

/** Which chapters are still missing before this exercise opens. */
function opensWith(lesson, exercise, state, hasRead) {
  const missing = (exercise.needs ?? [])
    .filter(id => !hasRead(state, lesson.id, id))
    .map(id => lesson.chapters.findIndex(c => c.id === id) + 1)
    .filter(n => n > 0)
    .sort((a, b) => a - b);
  return missing;
}

function exerciseRow({ lesson, exercise, index, status, missing }) {
  const locked = !status.available;
  const level = t.level[LEVEL[exercise.difficulty]];
  const note = locked
    ? [level, " · ", t.opensWith(missing)]
    : status.due > 0
      ? [level, " · ", el("b", { class: "accent" }, t.dueCount(status.due))]
      : [level, " · ", t.nothingDueHere];

  return el("a", { class: `row${locked ? " row--locked" : ""}`,
                   href: locked
                     ? `#/lesson/${lesson.id}/chapter/${lesson.chapters[missing[0] - 1].id}`
                     : `#/lesson/${lesson.id}/run/${exercise.id}` },
    el("span", { class: "row-no" }, String(index)),
    el("span", { class: "row-body" },
      el("p", { class: "row-title" }, exercise.shortTitle || exercise.title),
      el("p", { class: "row-note" }, ...[].concat(note))),
    status.reminder ? el("span", { class: "row-flag" }, icon("bookmark", 14)) : null);
}

export function exerciseList({ lesson, state, status, hasRead }) {
  const rows = lesson.exercises.map((exercise, i) => exerciseRow({
    lesson, exercise, index: i + 1,
    status: status.exercises[i],
    missing: opensWith(lesson, exercise, state, hasRead)
  }));

  const dueFrom = status.exercises.filter(e => e.due > 0).length;

  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: `#/lesson/${lesson.id}` },
        icon("back", 16), displayTitle(lesson)),
      el("nav", { class: "topbar-actions" },
        el("a", { class: "icon-button", href: `#/lesson/${lesson.id}/chapters`,
                  "aria-label": t.basics }, icon("book", 21)),
        homeLink())),
    el("h1", { class: "page-title" }, t.exercises),

    status.due > 0
      ? el("a", { class: "card card--accent jump", href: `#/lesson/${lesson.id}/run` },
          el("span", { class: "jump-body" },
            el("h2", {}, t.repeatQuestions(status.due)),
            el("p", {}, t.fromExercises(dueFrom))),
          icon("forward", 19))
      : null,

    el("div", { class: "list" }, ...rows));
}
