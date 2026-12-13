// Reading: the list of chapters, and the sheet that holds one.
//
// The sheet is the same object whether it is opened to read a chapter or
// pulled up mid-question to check a rule. Only what sits behind it and what
// the button at the bottom says differ, and both are passed in.

import { el, icon, homeLink } from "../ui.js";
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
      read ? el("span", { class: "row-done" }, icon("check", 16)) : null);
  });

  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: `#/lesson/${lesson.id}` },
        icon("back", 16), displayTitle(lesson)),
      el("nav", { class: "topbar-actions" },
        el("a", { class: "icon-button", href: `#/lesson/${lesson.id}/exercises`,
                  "aria-label": t.practise }, icon("practise", 21)),
        homeLink())),
    el("h1", { class: "page-title" }, t.basics),
    el("div", { class: "list" }, ...rows));
}

/**
 * Chapters that list verbs by preposition are written as a heading followed by
 * its rows. Two of them run to sixteen screens, which is fine to read through
 * once and miserable to look something up in, so each group becomes a section
 * that folds. Whether it starts open is the caller's business: reading wants
 * it open, looking up wants the list of headings first.
 *
 * Nothing new is asked of the lesson file — the structure already says which
 * chapters have groups.
 */
const GROUP_END = "h1, h2, h3, h4, h5, h6, .tip, .rule";

function foldGroups(body, open) {
  const groups = [];
  for (const head of [...body.querySelectorAll("h3.grp")]) {
    // A group runs to the next heading, not merely to the next element: some
    // groups open with a sentence before their rows. A tip or a rule box ends
    // it too — those speak about the chapter, and folded into the last group
    // they would be hidden whenever the groups start shut.
    const inside = [];
    for (let node = head.nextElementSibling; node; node = node.nextElementSibling) {
      if (node.matches(GROUP_END)) break;
      inside.push(node);
    }
    if (inside.length === 0) continue;

    const box = el("details", { class: "grp-box" });
    if (open) box.setAttribute("open", "");
    const summary = el("summary", { class: "grp-head" });
    groups.push({ box, label: jumpLabel(head) });
    while (head.firstChild) summary.append(head.firstChild);
    summary.append(el("span", { class: "grp-chevron" }, icon("forward", 16)));

    head.replaceWith(box);
    box.append(summary, ...inside);
  }

  // Read as a page, a long chapter can hide its last part screens down. A row
  // of buttons names every part and goes to it. It sits after the chapter's
  // introduction, right before the first part, so the chapter still opens
  // with its own words. The sheet starts with its parts shut, so its headings
  // already are that list.
  if (open && groups.length >= 2) {
    groups[0].box.before(el("nav", { class: "grp-jump" }, ...groups.map(({ box, label }) =>
      el("button", { class: `grp-jump-item${label.kase ? ` k ${label.kase}` : ""}`, type: "button",
                     onclick: () => {
                       box.open = true;
                       box.scrollIntoView({ behavior: "smooth", block: "start" });
                     } },
        label.text, icon("forward", 14)))));
  }
}

/**
 * What a jump button says: the case if the heading names one, else its
 * prepositions, else its whole text. Taken from the heading as the lesson
 * wrote it, so it needs nothing new from the lesson file.
 */
function jumpLabel(head) {
  const kase = head.querySelector(".k");
  if (kase) {
    return { text: kase.textContent.trim(),
             kase: ["akk", "dat", "gen"].find((c) => kase.classList.contains(c)) };
  }
  const preps = [...head.querySelectorAll(".prep")].map((p) => p.textContent.trim());
  if (preps.length) return { text: preps.join(" / ") };
  return { text: head.textContent.trim() };
}

/** The chapter's own text. The same body whether it is a page or a sheet. */
function chapterBody(chapter, className, { foldedShut = false } = {}) {
  const body = el("div", { class: className });
  // The chapter is authored HTML from the lesson file, not learner input.
  body.innerHTML = chapter.html;
  // The lesson file marks the rule; naming it is the app's job, so the word
  // stays in text.js with every other German string.
  for (const box of body.querySelectorAll(".rule")) {
    box.prepend(el("p", { class: "rule-head" }, icon("idea", 18), t.theRule));
  }
  foldGroups(body, !foldedShut);
  return body;
}

/**
 * Reading a chapter. A page, not a sheet: reading is the task here, there is
 * nothing behind to go back to, and a page scrolls and shares like a page.
 *
 * The button at the bottom is the only thing that marks the chapter read, so
 * it has to be reached, which means the chapter has been scrolled.
 */
export function chapterPage({ lesson, chapter, action, backHref, backLabel = t.basics,
                              askHref = null, asked = false, onMark = null, marked = false }) {
  const index = lesson.chapters.indexOf(chapter) + 1;

  return el("div", { class: "screen screen--chapter" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: backHref }, icon("back", 16), backLabel),
      el("nav", { class: "topbar-actions" },
        el("span", { class: "pill" }, t.chapterOfShort(index, lesson.chapters.length)),
        homeLink())),

    el("div", { class: "chapter-head" },
      // The home screen opens a chapter directly, past the lesson page; this
      // line is what says which lesson it belongs to.
      el("p", { class: "eyebrow" }, `${displayTitle(lesson)} · ${t.chapterNo(index)}`),
      el("h1", {}, chapter.title)),

    chapterBody(chapter, "chapter-body"),

    // The foot stays on screen while the chapter scrolls, so the question
    // mark beside the button is always in reach. Beside it rather than in a
    // row of its own: a second row would cover more of the text. Lit when a
    // question on this chapter is already written, which it then opens. The
    // bookmark before it, in the order of the tools in a round.
    el("div", { class: "chapter-foot" },
      el("div", { class: "chapter-foot-row" },
        onMark
          ? el("button", { class: `tool-round${marked ? " is-on" : ""}`, type: "button",
                           "aria-label": t.remind, "aria-pressed": String(!!marked),
                           "data-focus": "remind", onclick: onMark },
              icon("bookmark", 19))
          : null,
        askHref
          ? el("a", { class: `tool-round${asked ? " is-asked" : ""}`, href: askHref,
                      "aria-label": asked ? t.yourQuestion : t.askAboutThis },
              icon("question", 19))
          : null,
        // A plain surface rather than the accent fill: the button sits under
        // every chapter, and the text is what the page is for. The tick and
        // the chapter it leads to keep it reading as the way on.
        el("button", { class: "button button--wide chapter-go", type: "button",
                       onclick: action.run },
          action.tick ? icon("check", 18) : null,
          action.label,
          action.note ? el("span", { class: "chapter-go-note" }, `· ${action.note}`) : null))));
}

/**
 * The same chapter as a sheet over a question: this is the looking-something-up
 * case, where there really is a place to go back to.
 */
export function chapterSheet({ lesson, chapter, behind, action, closeHref }) {
  const index = lesson.chapters.indexOf(chapter) + 1;
  // Looking something up: the groups start shut, so the headings are the
  // first thing on the screen instead of the sixteenth.
  const body = chapterBody(chapter, "sheet-body", { foldedShut: true });
  // The focus moves into the sheet as it opens, so a keyboard or a screen
  // reader starts where the content is, and Escape closes it from anywhere.
  const heading = el("h2", { tabindex: "-1" }, chapter.title);
  queueMicrotask(() => heading.focus({ preventScroll: true }));

  return el("div", { class: "sheet-screen" },
    el("div", { class: "sheet-behind", "aria-hidden": "true" }, behind ?? null),
    el("section", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": chapter.title,
                    onkeydown: event => { if (event.key === "Escape") location.hash = closeHref; } },
      el("div", { class: "sheet-grip" }, el("span", {})),
      el("div", { class: "sheet-head" },
        el("div", { class: "sheet-head-text" },
          el("p", { class: "eyebrow" }, t.chapterNo(index)),
          heading),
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
