// The end of a round.
//
// This is the one screen allowed to use the rare colour, and only when
// something was actually reached. A round that was merely finished gets the
// working colour — otherwise the celebration stops meaning anything.

import { el, svgEl, icon, medal } from "../ui.js";
import { t } from "../text.js";

/** The big score ring. Its own drawing: nothing else on this scale exists. */
function scoreRing(right, total, celebrate) {
  const size = 188, width = 14, radius = 82;
  const circumference = 2 * Math.PI * radius;
  const share = total > 0 ? right / total : 0;

  const ring = svgEl("svg", { class: "score-ring", width: size, height: size,
                              viewBox: `0 0 ${size} ${size}`, role: "img",
                              "aria-label": t.rightOf(right, total) },
    svgEl("defs", {},
      svgEl("linearGradient", { id: "score-gradient", x1: "0", y1: "0", x2: "1", y2: "1" },
        // The one place a gradient is built in script: it follows whichever
        // accent is set, and turns to the rare colour when something was won.
        svgEl("stop", { offset: "0%",
                        "stop-color": celebrate ? "var(--celebrate-light)" : "var(--accent-ink)" }),
        svgEl("stop", { offset: "100%",
                        "stop-color": celebrate ? "var(--celebrate-deep)" : "var(--accent)" }))),
    svgEl("circle", { cx: 94, cy: 94, r: radius, fill: "none",
                      stroke: "#1E232D", "stroke-width": width }),
    share > 0
      ? svgEl("circle", { cx: 94, cy: 94, r: radius, fill: "none",
                          stroke: "url(#score-gradient)", "stroke-width": width,
                          "stroke-linecap": "round",
                          "stroke-dasharray": `${circumference * share} ${circumference}`,
                          transform: "rotate(-90 94 94)" })
      : null);

  return el("div", { class: "score" }, ring,
    el("div", { class: "score-text" },
      el("span", { class: "score-num" },
        el("span", { class: "score-right" }, String(right)),
        el("span", { class: "score-total" }, `/${total}`))));
}

function tile(value, label) {
  return el("div", { class: "tile" },
    el("p", { class: "tile-value" }, value),
    el("p", { class: "tile-label" }, label));
}

export function roundDone({ round, again, onwards, onwardsLabel }) {
  const { right, total, earned, streak, badges, reachedGoal, isBest } = round;

  const headline = badges.length
    ? { text: t.newBadge, mark: medal(badges[0].badge, 26), celebrate: true }
    : right === total && total > 0
      ? { text: t.allRight, mark: icon("star", 26), celebrate: true }
      : isBest
        ? { text: t.bestRound, mark: icon("star", 26), celebrate: true }
        : reachedGoal
          ? { text: t.goalReached, mark: icon("star", 26), celebrate: true }
          : { text: t.roundDone, mark: null, celebrate: false };

  return el("div", { class: `done${headline.celebrate ? " done--celebrate" : ""}` },
    el("div", { class: "done-middle" },
      headline.celebrate ? el("div", { class: "done-glow", "aria-hidden": "true" }) : null,

      el("div", { class: "done-head" },
        headline.mark,
        el("h1", {}, headline.text)),

      scoreRing(right, total, headline.celebrate),

      el("p", { class: "done-points" }, `+${earned}`),

      el("div", { class: "tiles" },
        tile(reachedGoal ? t.reached : t.notYet, t.dailyGoal),
        tile(t.streakDays(streak.days), t.streak))),

    el("div", { class: "done-foot" },
      el("a", { class: "button button--wide done-again", href: again }, t.again),
      el("a", { class: "button button--wide button--primary done-on", href: onwards }, onwardsLabel)));
}
