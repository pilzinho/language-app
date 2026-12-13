// The lesson page: what this lesson is, and the two ways into it.
//
// The order of the two big buttons never changes — reading on top, practice
// below, within thumb reach. A learner who has used the app twice reaches for
// a position, not for a label, and a button that moves is a button that gets
// mistapped.

import { el, icon, ring, medal, homeLink } from "../ui.js";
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
      ring(done, total, { size: 84, width: 8, label: t.ofTotal(done, total) }),
      el("span", { class: "big-lines" },
        el("p", { class: "big-lead" }, lines.lead),
        el("p", { class: "big-note" }, lines.note))));
}

/**
 * The questions written down during a round. They go nowhere yet: there is no
 * one to answer them until the teacher's account exists. Until then this is
 * the place they can be found again, with the task they were asked about
 * printed above them, so nobody has to go looking for it.
 */
// Short month: the exercise name and the date share one line, and
// "29. November" pushed it onto two.
const when = at => new Intl.DateTimeFormat("de-DE",
  { day: "numeric", month: "short" }).format(new Date(at));

export function questionList({ lesson, questions }) {
  const base = `#/lesson/${lesson.id}/questions`;

  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: `#/lesson/${lesson.id}` },
        icon("back", 16), displayTitle(lesson)),
      homeLink()),
    el("h1", { class: "page-title" }, t.myQuestions),

    questions.length
      ? el("div", { class: "list" },
          ...questions.map(q => {
            const { exercise, item, chapter } = askedAbout(lesson, q);
            const id = encodeURIComponent(q.id);
            const task = item ? questionLine(exercise, item) : chapter ? chapter.title : null;
            const area = exercise ? exercise.shortTitle || exercise.title
              : chapter ? `${t.basics} · ${t.chapterNo(lesson.chapters.indexOf(chapter) + 1)}` : null;
            return el("div", { class: "row row--question" },
              el("a", { class: "row-body question-body", href: `${base}/${id}`,
                        "aria-label": `${t.editQuestion}: ${q.text}` },
                task ? el("p", { class: "question-task" }, task) : null,
                el("p", { class: "question-text" }, q.text),
                el("p", { class: "row-note" }, area ? `${area} · ${when(q.at)}` : when(q.at))),
              // Asked in a round: practise that task. Asked while reading:
              // read that chapter again.
              item
                ? el("a", { class: "tool-round", "aria-label": t.practiseThisOne,
                            href: `${base}/${id}/run` },
                    icon("practise", 18))
                : chapter
                  ? el("a", { class: "tool-round", "aria-label": t.readThisChapter,
                              href: `${base}/${id}/chapter` },
                      icon("book", 18))
                  : null);
          }))
      : el("p", { class: "block-note" }, t.noQuestionsYet));
}

/** The exercise and task, or the chapter, a saved question was asked about, where they still exist. */
export function askedAbout(lesson, question) {
  const exercise = lesson.exercises.find(e => e.id === question.where) ?? null;
  const item = exercise?.items.find(i => i.key === question.itemKey) ?? null;
  const chapter = question.chapterId
    ? lesson.chapters.find(c => c.id === question.chapterId) ?? null
    : null;
  return { exercise, item, chapter };
}

/**
 * How a question reads in a list: the sentence with its blanks left open, or
 * for a sentence to build, the sentence itself — there is nothing else to show.
 */
export function questionLine(exercise, item) {
  if (exercise.type === "build") return `${(item.accepted ?? [])[0] ?? ""}${item.question ? "?" : "."}`;
  return String(item.text ?? "").replace(/\{[^}]*\}/g, "___");
}

/**
 * What was bookmarked in this lesson: chapters to read again, and questions
 * from a round. One button practises all the questions; each question can be
 * practised or taken off the list on its own, each chapter opened or taken
 * off. The two groups are named only when both are there.
 */
export function markedList({ lesson, marked, chapters = [], onUnmark, onUnmarkChapter }) {
  const both = marked.length > 0 && chapters.length > 0;
  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: `#/lesson/${lesson.id}` },
        icon("back", 16), displayTitle(lesson)),
      homeLink()),
    el("h1", { class: "page-title" }, t.markedSection),

    chapters.length
      ? [
          both ? el("h2", { class: "block-head" }, t.markedChapters) : null,
          el("div", { class: "list" },
            ...chapters.map(({ chapter, index, at }) => el("div", { class: "row row--question" },
              el("span", { class: "row-body" },
                el("p", { class: "question-text" }, chapter.title),
                el("p", { class: "row-note" },
                  at ? `${t.chapterNo(index)} · ${when(at)}` : t.chapterNo(index))),
              el("a", { class: "tool-round", "aria-label": t.lookUp,
                        href: `#/lesson/${lesson.id}/marked/chapter/${encodeURIComponent(chapter.id)}` },
                icon("book", 18)),
              el("button", { class: "tool-round", type: "button", "aria-label": t.unmark,
                             onclick: () => onUnmarkChapter(chapter) },
                icon("close", 16)))))
        ]
      : null,

    marked.length
      ? [
          both ? el("h2", { class: "block-head" }, t.markedQuestions) : null,
          el("a", { class: "card card--accent jump", href: `#/lesson/${lesson.id}/marked/run` },
            el("span", { class: "jump-body" },
              el("h2", {}, t.practiseMarked),
              el("p", {}, t.questionCount(marked.length))),
            icon("forward", 19)),
          el("div", { class: "list" },
            ...marked.map(({ exercise, item, at, secure }) => el("div", { class: "row row--question" },
              el("span", { class: "row-body" },
                // A green check in front once it is learned: it can come off
                // the list, but that stays the learner's choice. In front of
                // the sentence, not after the note, where a full line pushed
                // it onto one of its own. A screen reader hears "sicher".
                el("p", { class: "question-text" },
                  secure ? el("span", { class: "secure-mark", title: t.secureWord },
                    icon("check", 15, { stroke: 2.2 }),
                    el("span", { class: "visually-hidden" }, t.secureWord)) : null,
                  questionLine(exercise, item)),
                // The date it was bookmarked, as on Meine Fragen; none for a
                // bookmark kept from before that was recorded.
                el("p", { class: "row-note" },
                  at ? `${exercise.shortTitle || exercise.title} · ${when(at)}`
                     : exercise.shortTitle || exercise.title)),
              el("a", { class: "tool-round", "aria-label": t.practiseThisOne,
                        href: `#/lesson/${lesson.id}/marked/${encodeURIComponent(item.key)}/run` },
                icon("practise", 18)),
              el("button", { class: "tool-round", type: "button", "aria-label": t.unmark,
                             onclick: () => onUnmark(item) },
                icon("close", 16)))))
        ]
      : chapters.length ? null : el("p", { class: "block-note" }, t.nothingMarked));
}

/**
 * One of the two small buttons under the big ones. With something behind it,
 * it is drawn in the accent and leads to its list; with nothing, it is a
 * greyed label that says so, because a list that only says it is empty is a
 * tap wasted. No count: whether there is something is what the button is
 * for, how much is on the page behind it.
 */
function tool(href, iconName, label, filled) {
  return filled
    ? el("a", { class: "tool tool--filled", href }, icon(iconName, 15), label)
    : el("span", { class: "tool tool--empty", "aria-disabled": "true" }, icon(iconName, 15), label);
}

export function lessonPage({ lesson, status, myQuestions, marked = 0 }) {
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

    // There was a second tool here, "Statistik". It would have been a page of
    // numbers one tap away from the numbers already on this screen, and the
    // one useful thing on it — the questions that still wobble — is what the
    // repeat round already serves first. So it is gone rather than built.
    el("div", { class: "lesson-tools" },
      tool(`#/lesson/${lesson.id}/questions`, "question",
           myQuestions > 0 ? t.myQuestions : t.noQuestions, myQuestions > 0),
      tool(`#/lesson/${lesson.id}/marked`, "bookmark",
           marked > 0 ? t.markedSection : t.nothingMarkedShort, marked > 0)),

    el("p", { class: "lesson-code" }, lesson.code));
}
