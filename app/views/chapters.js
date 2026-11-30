// Reading: the list of chapters, and the sheet that holds one.
//
// The sheet is the same object whether it is opened to read a chapter or
// pulled up mid-question to check a rule. Only what sits behind it and what
// the button at the bottom says differ, and both are passed in.

import { el, icon } from "../ui.js";
import { t } from "../text.js";
import { hasRead } from "../progress.js";
import { displayTitle } from "../lessons.js";

const LEVEL = { easy: "easy", medium: "medium", hard: "hard" };

export function chapterList({ lesson, state }) {
  const rows = lesson.chapters.map((chapter, i) => {
    const read = hasRead(state, lesson.id, chapter.id);
    return el("a", { class: `row${read ? " row--done" : ""}`,
                     href: `#/lesson/${lesson.id}/chapter/${chapter.id}` },
      el("span", { class: "row-no" }, String(i + 1)),
      el("span", { class: "row-body" },
        el("p", { class: "row-title" }, chapter.title),
        el("p", { class: "row-note" },
          t.level[LEVEL[chapter.difficulty]],
          " · ",
          read ? t.read : t.notRead)),
      read ? icon("check", 16) : null);
  });

  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: `#/lesson/${lesson.id}` },
        icon("back", 16), displayTitle(lesson)),
      el("a", { class: "icon-button", href: `#/lesson/${lesson.id}/exercises`,
                "aria-label": t.practise }, icon("practise", 21))),
    el("h1", { class: "page-title" }, t.basics),
    el("div", { class: "list" }, ...rows));
}

/**
 * One chapter, as a sheet over whatever the learner came from.
 *
 * `action` is the button at the bottom: it is the only way the chapter counts
 * as read, so it has to be reached, which means the chapter has been scrolled.
 */
export function chapterSheet({ lesson, chapter, behind, action, closeHref }) {
  const index = lesson.chapters.indexOf(chapter) + 1;

  const body = el("div", { class: "sheet-body" });
  // The chapter is authored HTML from the lesson file, not learner input.
  body.innerHTML = chapter.html;
  // The lesson file marks the rule; naming it is the app's job, so the word
  // stays in text.js with every other German string.
  for (const box of body.querySelectorAll(".rule")) {
    box.prepend(el("p", { class: "rule-head" }, icon("idea", 18), t.theRule));
  }

  return el("div", { class: "sheet-screen" },
    el("div", { class: "sheet-behind", "aria-hidden": "true" }, behind ?? null),
    el("section", { class: "sheet", role: "dialog", "aria-label": chapter.title },
      el("div", { class: "sheet-grip" }, el("span", {})),
      el("div", { class: "sheet-head" },
        el("div", { class: "sheet-head-text" },
          el("p", { class: "eyebrow" }, t.chapterNo(index)),
          el("h2", {}, chapter.title)),
        el("a", { class: "icon-button", href: closeHref, "aria-label": t.close },
          icon("close", 17))),
      body,
      el("div", { class: "sheet-foot" },
        el("button", { class: "button button--wide", type: "button", onclick: action.run },
          action.label))));
}

/** The faded hint of the question a learner left behind to look something up. */
export function behindQuestion(text) {
  return el("p", { class: "behind-question" }, text);
}
