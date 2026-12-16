// The welcome screen: shown once, before the home screen, to everyone who has
// not seen it yet — new learners and those who used the app before it existed.
// Drawn after design/welcome.html.

import { el, svgEl, icon, medal } from "../ui.js";
import { t } from "../text.js";
import { avatarChoice } from "./account.js";
import { APP_AVATAR } from "../avatars.js";

/**
 * The picture above the text: the avatar inside a progress ring, with the
 * signs the app rewards with around it. Decoration only, hidden from screen
 * readers; the avatar button in the middle is the one control.
 */
function hero(current, onAvatar, locked) {
  const c = 150;              // the centre, in the 390-wide drawing
  const ring = 100;
  const around = 2 * Math.PI * ring;
  return el("div", { class: "welcome-hero" },
    svgEl("svg", { class: "welcome-rings", width: 390, height: 300, viewBox: "0 0 390 300",
                   fill: "none", "aria-hidden": "true" },
      svgEl("circle", { class: "welcome-orbit", cx: 195, cy: c, r: 134, "stroke-width": 2 }),
      svgEl("circle", { class: "ring-track", cx: 195, cy: c, r: ring, "stroke-width": 14 }),
      svgEl("circle", { class: "ring-fill", cx: 195, cy: c, r: ring, "stroke-width": 14,
                        "stroke-linecap": "round", "stroke-dasharray": `${around * 0.68} ${around}`,
                        transform: `rotate(-90 195 ${c})` }),
      svgEl("circle", { class: "welcome-orbit", cx: 195, cy: c, r: 68, "stroke-width": 2,
                        "stroke-dasharray": "3 7" })),
    el("span", { class: "welcome-deco welcome-gold", "aria-hidden": "true" }, medal("gold", 34)),
    el("span", { class: "welcome-deco welcome-silver", "aria-hidden": "true" }, medal("silver", 28)),
    el("span", { class: "welcome-deco welcome-bronze", "aria-hidden": "true" }, medal("bronze", 24)),
    el("span", { class: "welcome-deco welcome-chip welcome-streak", "aria-hidden": "true" },
      icon("flame", 15), "3"),
    el("span", { class: "welcome-deco welcome-chip welcome-plus", "aria-hidden": "true" }, "+10"),
    el("div", { class: "welcome-avatar" }, avatarChoice(current, onAvatar, locked, 96, current || APP_AVATAR)));
}

// No name field: nothing shows the name yet, so asking for it here had no
// visible point. The leaderboard asks for it, where it is plainly needed.
//
// The second button leads to signing in. It is left out where it means
// nothing: already signed in, or Firebase not reachable at all.
export function welcome({ state, profileLocked = false, offerAccount = true, loggedOut = false,
                          onAvatar, onStart, onAccount }) {
  const w = t.welcome;
  return el("div", { class: "screen welcome" },
    hero(state.settings.avatar, onAvatar, profileLocked),
    el("div", { class: "welcome-head" },
      el("h1", {}, w.title),
      el("p", {}, w.lead)),
    el("ul", { class: "welcome-points" },
      w.points.map(p => el("li", {},
        el("span", { class: "welcome-mark" }, icon(p.icon, 20)),
        el("span", {},
          el("strong", {}, p.head),
          el("span", {}, p.text))))),
    el("div", { class: "welcome-actions" },
      el("button", { class: "button button--wide button--primary", type: "button", onclick: onStart }, w.start),
      offerAccount ? [
        el("button", { class: "button button--wide", type: "button", onclick: onAccount }, w.withAccount),
        el("p", { class: "welcome-note" }, loggedOut ? w.loggedOutNote : w.accountNote)
      ] : null));
}
