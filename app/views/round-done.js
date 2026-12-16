// The end of a round.
//
// This is the one screen allowed to use the rare colour, and only when
// something was actually reached. A round that was merely finished gets the
// working colour — otherwise the celebration stops meaning anything.

import { el, svgEl, icon, medal, streakMedal, homeLink } from "../ui.js";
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
                      stroke: "var(--ring-track)", "stroke-width": width }),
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

/**
 * One fact about the day, written as a sentence. These were two tiles once,
 * value above label, which read as "erreicht Tagesziel" and looked like a pair
 * of buttons that could not be pressed. A fact is a line, not a control.
 */
function fact(mark, text, note, won) {
  return el("div", { class: `fact${won ? " fact--won" : ""}` },
    el("span", { class: "fact-mark" }, mark),
    el("span", { class: "fact-body" },
      el("p", { class: "fact-text" }, text),
      note ? el("p", { class: "fact-note" }, note) : null));
}

function dayFacts({ reachedGoal, dayPoints, dailyGoal, streak, badgeNote, week }) {
  const left = Math.max(0, (dailyGoal ?? 0) - (dayPoints ?? 0));
  return el("div", { class: `facts${week ? " facts--three" : ""}` },
    fact(icon(reachedGoal ? "check" : "target", 20),
         reachedGoal ? t.goalDone : t.goalLeft(left),
         reachedGoal ? t.pointsToday(dayPoints) : null,
         reachedGoal),
    fact(icon("flame", 20),
         streak > 0 ? t.streakLine(streak) : t.streakNone,
         streak > 0 ? badgeNote : t.streakStarts,
         streak > 0),
    // Only at the end of the round that reached it, so once a week.
    week ? fact(icon("flag", 20), t.weekGoalReached, week.joker ? t.jokerEarned : t.jokersFull, true) : null);
}

export function roundDone({ round, again, againLabel, onwards, onwardsLabel }) {
  const { right, total, earned, streak, badges, reachedGoal, reachedGoalNow, isBest,
          dayPoints, dailyGoal, extras = [], streakBadge = null, week = null } = round;

  const headline = badges.length
    ? { text: t.newBadge, mark: medal(badges[0].badge, 26), celebrate: true }
    : streakBadge
      ? { text: t.newBadge, mark: streakMedal(streakBadge, 26), celebrate: true }
    : right === total && total > 0
      ? { text: t.allRight, mark: icon("star", 26), celebrate: true }
      : isBest
        ? { text: t.bestRound, mark: icon("star", 26), celebrate: true }
        // Only the round that crossed the line celebrates it. Every round after
        // that still says the goal is met, below, but does not cheer again.
        : reachedGoalNow
          ? { text: t.goalReached, mark: icon("star", 26), celebrate: true }
          // A plain round keeps the same shape, with a quiet mark in the
          // working colour; the star stays for something won.
          // Larger and heavier than other line icons: it stands where the
          // filled star stands, and a thin one looked lost there.
          : { text: t.roundDone, mark: icon("check", 32, { stroke: 2.4 }), celebrate: false };

  // After an exercise the two buttons lead to the same exercise and the next
  // one; neither goes home. When one of them already does, the corner stays
  // empty rather than offering the same way twice.
  const leadsHome = again === "#/" || onwards === "#/";

  return el("div", { class: `done${headline.celebrate ? " done--celebrate" : ""}` },
    leadsHome ? null : el("header", { class: "topbar done-top" }, homeLink()),
    el("div", { class: "done-middle" },
      headline.celebrate ? el("div", { class: "done-glow", "aria-hidden": "true" }) : null,

      // The score is one block so that the two facts below it can take the
      // whole of the space that is left and sit in the middle of it.
      el("div", { class: "done-score" },
        el("div", { class: "done-head" },
          headline.mark,
          el("h1", {}, headline.text)),

        scoreRing(right, total, headline.celebrate),

        el("div", { class: "done-pay" },
          el("p", { class: "done-points" }, `+${earned}`),
          // What of that the extras paid, named, so a +25 is not a mystery.
          extras.length
            ? el("p", { class: "done-extras" }, extras.map(x => t.extraLine(x.points,
                x.kind === "round" ? t.extraRound : x.kind === "goal" ? t.extraGoal : t.extraTop(x.count))).join(" · "))
            : null)),

      dayFacts({ reachedGoal, dayPoints, dailyGoal, streak, week,
                 // A lesson's badge has the headline; the streak's is not lost for it.
                 badgeNote: streakBadge && badges.length ? t.newBadge : null })),

    el("div", { class: "done-foot" },
      el("a", { class: "button button--wide done-again", href: again }, againLabel ?? t.again),
      el("a", { class: "button button--wide button--primary done-on", href: onwards }, onwardsLabel)));
}
