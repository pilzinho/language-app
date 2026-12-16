// The leaderboard: the page under Konto (joining, starting and leaving a
// group) and the sheet with the list itself. Places and numbers come ready
// from app/board.js; nothing is counted here.

import { el, icon, avatar, homeLink } from "../ui.js";
import { t } from "../text.js";

/**
 * The page "Bestenliste" under Konto. `form` is { code, busy, error } and
 * lives in main.js, so a redraw keeps what was typed.
 */
export function boardPage({ signedIn, hasName, group, form, onCode, onJoin, onCreate, onLeave }) {
  const top = el("header", { class: "topbar" },
    el("a", { class: "back", href: "#/account" }, icon("back", 16), t.account),
    homeLink());
  const page = (...children) => el("div", { class: "screen" }, top,
    el("h1", { class: "page-title" }, t.board), ...children);
  const error = form.error ? el("p", { class: "block-note is-wrong", role: "alert" }, form.error) : null;

  if (!signedIn) return page(el("p", { class: "prose" }, t.boardSignIn));
  if (!hasName && !group) return page(el("p", { class: "prose" }, t.boardNeedsName));

  if (group) {
    return page(
      el("section", { class: "block" },
        el("h2", { class: "block-head" }, t.yourGroup),
        el("div", { class: "card group-code-card" },
          el("p", { class: "group-code", "aria-label": [...group].join(" ") }, t.showCode(group)),
          el("p", { class: "muted" }, t.shareCode)),
        el("a", { class: "button button--wide button--primary", href: "#/account/board/list" }, t.openBoard),
        error,
        el("button", { class: "button button--wide", type: "button",
                       disabled: form.busy ? "" : null, onclick: onLeave }, t.leaveGroup)));
  }

  const code = el("input", {
    class: "text-field group-code-field", type: "text", value: form.code,
    autocomplete: "off", autocapitalize: "characters", spellcheck: "false",
    maxlength: "9", placeholder: t.groupCodePlaceholder,
    oninput: event => onCode(event.target.value),
    onkeydown: event => { if (event.key === "Enter") onJoin(); }
  });
  return page(
    el("section", { class: "block" },
      el("h2", { class: "block-head" }, t.joinHead),
      el("p", { class: "prose" }, t.joinText),
      el("label", { class: "field" }, el("span", {}, t.groupCode), code),
      error,
      el("button", { class: "button button--wide button--primary", type: "button",
                     disabled: form.busy ? "" : null, onclick: onJoin }, t.join)),
    el("section", { class: "block" },
      el("h2", { class: "block-head" }, t.newGroupHead),
      el("p", { class: "prose" }, t.newGroupText),
      el("button", { class: "button button--wide", type: "button",
                     disabled: form.busy ? "" : null, onclick: onCreate }, t.newGroup)));
}

/**
 * One member's line: place, avatar, name, the number, the streak, and a bar
 * for the number against the first place's, so the gaps show at a glance.
 */
function boardRow(row, view, me, top) {
  const mine = row.uid === me;
  const [number, under] = view === "week"
    ? [String(row.value), t.answeredCount(row.weekAnswered ?? 0)]
    : [t.perDay(row.value), t.points(row.totalPoints ?? 0)];
  return el("li", { class: `board-row${mine ? " is-me" : ""}` },
    el("span", { class: "board-place" }, String(row.place)),
    el("span", { class: "board-avatar" }, avatar(row.avatar, 36)),
    el("span", { class: "board-who" },
      el("span", { class: "board-name" }, row.name, mine ? el("span", { class: "board-you" }, ` ${t.you}`) : null),
      el("span", { class: "bar board-bar", "aria-hidden": "true" },
        el("span", { class: "bar-fill", style: { width: `${top > 0 ? Math.round(row.value / top * 100) : 0}%` } })),
      row.streak > 0
        ? el("span", { class: "board-streak" }, icon("flame", 13), t.streakDays(row.streak))
        : null),
    el("span", { class: "board-number" },
      el("span", { class: "board-value" }, number),
      el("span", { class: "board-under" }, under)));
}

/**
 * The list, as a sheet over the screen it was opened from. `rows` comes from
 * board.rank() for the view shown; null while nothing has been read yet.
 */
export function boardSheet({ rows, view, me, offline, behind, closeHref, onView }) {
  const heading = el("h2", { tabindex: "-1" }, t.board);
  queueMicrotask(() => heading.focus({ preventScroll: true }));

  const views = [["week", t.thisWeek], ["total", t.allTime]];
  const switcher = el("div", { class: "segments board-views", role: "radiogroup", "aria-label": t.board },
    ...views.map(([id, label]) => el("button", {
      class: `segment${id === view ? " is-on" : ""}`, type: "button", role: "radio",
      "aria-checked": String(id === view), onclick: () => onView(id)
    }, label)));

  return el("div", { class: "sheet-screen" },
    el("div", { class: "sheet-behind", "aria-hidden": "true" }, behind ?? null),
    el("section", { class: "sheet board-sheet", role: "dialog", "aria-modal": "true", "aria-label": t.board,
                    onkeydown: event => { if (event.key === "Escape") location.hash = closeHref; } },
      el("div", { class: "sheet-grip" }, el("span", {})),
      el("div", { class: "sheet-head" },
        el("div", { class: "sheet-head-text" }, heading),
        el("a", { class: "icon-button", href: closeHref, "aria-label": t.close }, icon("close", 17))),
      el("div", { class: "sheet-body board-body" },
        switcher,
        offline ? el("p", { class: "block-note" }, t.boardOffline) : null,
        rows ? el("ol", { class: "board-list" }, ...rows.map(row => boardRow(row, view, me, rows[0]?.value ?? 0)))
             : el("p", { class: "muted board-wait" }, t.loading))));
}
