// The home screen: where you stand, what today asks of you, and the lessons.

import { el, icon, ring, medal, bar, avatar } from "../ui.js";
import { t } from "../text.js";
import { lessonStatus, dayRound } from "../progress.js";
import { currentStreak } from "../history.js";
import { dayOf } from "../scheduler.js";
import { displayTitle } from "../lessons.js";

const FILTERS = [
  { id: "all", label: t.all, keep: () => true },
  { id: "due", label: t.toRepeat, keep: s => s.due > 0 },
  { id: "mistakes", label: t.withMistakes, keep: s => s.withMistakes > 0 }
];

/**
 * Below this many lessons the filters are not shown. With two lessons they
 * hardly ever leave anything out, and they cost the space under the day's
 * cards. They come back by themselves once the list is long enough to search.
 */
export const FILTERS_FROM = 5;

export function lessonList({ state, lessons, filter = "all", onFilter, updateReady = false, standing = null }) {
  const round = dayRound(state, lessons);
  const statuses = new Map(lessons.map(l => [l.id, lessonStatus(state, l)]));
  const filtering = lessons.length >= FILTERS_FROM;
  const active = (filtering && FILTERS.find(f => f.id === filter)) || FILTERS[0];
  const shown = lessons.filter(l => active.keep(statuses.get(l.id)));

  return el("div", { class: "screen" },
    statusBar(state, updateReady),
    dailyRound(round, state),
    standing ? standingLine(standing) : null,
    el("h2", { class: "section-title" }, t.lessons),
    filtering ? el("nav", { class: "chips", "aria-label": t.lessons },
      FILTERS.map(f => el("button", {
        class: `chip${f.id === active.id ? " chip--on" : ""}`,
        type: "button",
        // A string: el() drops a plain `false`, which would leave the other
        // filters without any pressed state for a screen reader to announce.
        "aria-pressed": String(f.id === active.id),
        // The label is repeated in a data attribute so the CSS can reserve the
        // width of its bold form: selecting a filter must not widen the pill
        // and push the next one sideways.
        "data-label": f.label,
        onclick: () => onFilter(f.id)
      }, el("span", {}, f.label)))) : null,
    el("ul", { class: "lessons" },
      shown.length
        ? shown.map(l => el("li", {}, lessonCard(l, statuses.get(l.id))))
        : el("li", { class: "empty" }, lessons.length ? t.noneMatch : t.noLessons))
  );
}

/**
 * A waiting update shows only as a dot on the account icon; the button to
 * apply it is on the account screen. A dot adds nothing to the layout, so it
 * can appear while the screen is open without moving anything.
 */
function statusBar(state, updateReady) {
  // Read from the log, so a streak that broke last week does not still show.
  const streak = currentStreak(state.log, dayOf());
  return el("header", { class: "topbar" },
    el("div", { class: "status" },
      // A streak of nothing is not an achievement, so it does not get the
      // colour that is meant to appear about once a session.
      streak > 0
        ? el("span", { class: "streak" }, icon("flame", 15), t.streakDays(streak))
        : null,
      el("span", { class: "muted" }, t.points(state.points))),
    el("nav", { class: "topbar-actions" },
      el("a", { class: "icon-button", href: "#/history", "aria-label": t.history }, icon("calendar", 22)),
      el("a", {
        class: `icon-button${updateReady ? " has-dot" : ""}`, href: "#/account",
        "aria-label": updateReady ? `${t.account} · ${t.updateReady}` : t.account
      }, avatar(state.settings.avatar, 34))));
}

/**
 * Where the learner stands in their group this week, under the day's cards.
 * The reason to come back tomorrow; a tap opens the whole list.
 */
function standingLine(standing) {
  const r = standing.rival;
  return el("a", { class: "card standing", href: "#/board" },
    el("span", { class: "standing-head" },
      icon("people", 18),
      el("span", { class: "standing-text" }, standing.nobody ? t.nobodyYet : t.standing(standing.place, standing.of)),
      icon("forward", 14)),
    // How far to the next place, as the gap would look on the list.
    r && r.kind !== "alone"
      ? el("span", { class: "bar", "aria-hidden": "true" },
          el("span", { class: "bar-fill", style: { width: `${Math.round(Math.min(1, Math.max(0, r.share)) * 100)}%` } }))
      : null,
    r ? el("span", { class: "standing-next" }, rivalText(r)) : null);
}

function rivalText(r) {
  if (r.kind === "behind") return t.rivalBehind(r.gap, r.name);
  if (r.kind === "ahead") return t.rivalAhead(r.gap, r.name);
  if (r.kind === "tied") return t.rivalTied(r.name, r.others);
  return t.rivalAlone;
}

function dailyRound(round, state) {
  const cards = [];
  // The accent means "this is next". On a day with nothing due it belongs on
  // the card that actually is next, not on an empty repeat button.
  const repeatIsNext = round.due > 0;

  if (repeatIsNext) {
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
  } else if (Object.keys(state.questions).length > 0) {
    // Before the first answer there is nothing to repeat and never was. A card
    // saying so would be the first thing a new learner reads.
    // Not a card. A card invites a tap, and there is nothing here to tap:
    // this is a state of affairs, so it is written as one.
    cards.push(el("p", { class: "daily-quiet" },
      icon("repeat", 18), el("span", {}, t.nothingDue)));
  }

  // Before anything is read or answered, the first chapter is where to begin,
  // and the card says so rather than "Neu".
  const beginning = !Object.keys(state.questions).length && !Object.keys(state.chaptersRead).length;
  if (round.next) cards.push(nextCard(round.next, !repeatIsNext, beginning));
  // Named for what it holds on any day: repetition, or only what comes next.
  return el("section", { class: "daily-round", "aria-label": t.today }, cards);
}

/**
 * The second card. It always says something: a chapter still to read, then a
 * question never seen, then the chapters to look up again. A card that
 * disappears leaves the screen with no way back into the material.
 */
function nextCard(next, accent, beginning = false) {
  const { kind, lesson, index, total } = next;
  const where = {
    read: `#/lesson/${lesson.id}/chapter/${next.chapter?.id}`,
    practise: `#/lesson/${lesson.id}/run/${next.exercise?.id}`,
    reread: `#/lesson/${lesson.id}/chapters`
  }[kind];
  const heading = { read: index === 1 ? (beginning ? t.startHere : t.readNew) : t.readOn,
                    practise: t.practise, reread: t.lookUp }[kind];
  const under = { read: displayTitle(lesson),
                  practise: next.exercise?.shortTitle || next.exercise?.title,
                  // Naming the lesson, not repeating the heading back at it.
                  reread: displayTitle(lesson) }[kind];
  const label = { read: t.chapterOf(index, total),
                  practise: t.secureOf(index, total), reread: t.basics }[kind];

  return el("a", { class: `card daily${accent ? " card--accent" : ""}`, href: where },
    el("span", { class: "daily-mark" }, icon(kind === "practise" ? "practise" : "book", 28)),
    el("span", { class: "daily-inner" },
      el("span", { class: "daily-body" },
        el("h2", {}, heading),
        el("p", {}, under)),
      kind === "reread" ? null : ring(kind === "read" ? index - 1 : index, total, { size: 56, label })));
}

function lessonCard(lesson, status) {
  const line = status.started
    ? el("p", { class: "muted" },
        t.begunOf(status.seenItems, status.totalItems), " · ", t.secure(status.percent),
        status.due > 0 ? [" · ", el("b", { class: "accent" }, t.dueCount(status.due))] : null)
    : el("p", { class: "muted" }, t.notStarted(status.totalChapters, status.totalExercises));

  return el("a", { class: "card lesson", href: `#/lesson/${lesson.id}` },
    el("div", { class: "lesson-head" },
      el("h3", {}, displayTitle(lesson)),
      status.badge ? medal(status.badge, 18) : null),
    line,
    status.started
      ? bar(status.settledItems / status.totalItems, status.seenItems / status.totalItems)
      : null);
}
