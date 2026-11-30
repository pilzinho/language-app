// The lesson page: what this lesson is, and the two ways into it.
//
// The order of the two big buttons never changes — reading on top, practice
// below, within thumb reach. A learner who has used the app twice reaches for
// a position, not for a label, and a button that moves is a button that gets
// mistapped.

import { el, icon, ring, medal } from "../ui.js";
import { t } from "../text.js";
import { displayTitle } from "../lessons.js";

/** What the reading button says underneath its ring. */
function readingLines(lesson, status) {
  const next = status.nextChapter;
  if (!next) return { lead: t.allRead, note: t.allReadHint };
  const index = lesson.chapters.indexOf(next) + 1;
  return {
    lead: index === 1 ? t.startReading : t.continueWith(index),
    note: next.title
  };
}

/** What the practice button says underneath its ring. */
function practiceLines(status) {
  if (status.due > 0) {
    const from = status.exercises.filter(e => e.due > 0).length;
    return { lead: t.repeatQuestions(status.due), note: t.fromExercises(from) };
  }
  if (status.started) {
    return { lead: t.keepPractising, note: t.secureOf(status.secureExercises, status.totalExercises) };
  }
  return { lead: t.startPractising, note: t.exerciseCount(status.totalExercises) };
}

function bigButton({ href, name, iconName, done, total, lines, accent }) {
  return el("a", { class: `card big-button${accent ? " card--accent" : ""}`, href },
    el("span", { class: "big-mark" }, icon(iconName, 34)),
    el("span", { class: "big-body" },
      el("h2", {}, name),
      ring(done, total, { size: 84, width: 8, label: `${done} von ${total}` }),
      el("span", { class: "big-lines" },
        el("p", { class: "big-lead" }, lines.lead),
        el("p", { class: "big-note" }, lines.note))));
}

export function lessonPage({ lesson, status, myQuestions }) {
  return el("div", { class: "screen screen--lesson" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/" }, icon("back", 16), t.lessons),
      el("span", { class: "pill" }, lesson.level)),

    el("div", { class: "lesson-title" },
      el("h1", {}, displayTitle(lesson)),
      status.badge ? medal(status.badge, 24) : null),

    el("div", { class: "big-buttons" },
      bigButton({
        // The button names a chapter, so it opens that chapter. The list is
        // one tap further on, from the sheet or from the exercises.
        href: status.nextChapter
          ? `#/lesson/${lesson.id}/chapter/${status.nextChapter.id}`
          : `#/lesson/${lesson.id}/chapters`,
        name: t.basics,
        iconName: "book",
        done: status.chaptersRead,
        total: status.totalChapters,
        lines: readingLines(lesson, status)
      }),
      bigButton({
        href: `#/lesson/${lesson.id}/exercises`,
        name: t.practise,
        iconName: "practise",
        done: status.secureExercises,
        total: status.totalExercises,
        lines: practiceLines(status),
        accent: true
      })),

    el("div", { class: "spacer" }),

    el("div", { class: "lesson-tools" },
      el("a", { class: "tool", href: `#/lesson/${lesson.id}/questions` },
        icon("question", 15),
        // At zero the number would only say that there is nothing to see.
        myQuestions > 0 ? `${t.myQuestions} ${myQuestions}` : t.myQuestions),
      el("a", { class: "tool", href: `#/lesson/${lesson.id}/stats` },
        icon("chart", 15), t.statistics)),

    el("p", { class: "lesson-code" }, lesson.code));
}
