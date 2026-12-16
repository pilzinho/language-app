// Small helpers so views describe what a screen holds instead of assembling
// strings. Nothing here knows about lessons or progress.

import { t } from "./text.js";
import { AVATARS, avatarPath } from "./avatars.js";

const SVG = "http://www.w3.org/2000/svg";

/**
 * An avatar picture. Decorative by default: wherever it appears, the control
 * around it already says what it is. Never clipped — what overhangs the
 * square, like a thumb, is part of the figure.
 */
export function avatar(id, size, alt = "") {
  // None chosen yet: an outline figure in a dim circle, the same size.
  if (!AVATARS.includes(id)) {
    return svgEl("svg", { class: "avatar-img avatar-none", viewBox: "0 0 48 48",
                          width: size, height: size, role: alt ? "img" : null,
                          "aria-label": alt || null, "aria-hidden": alt ? null : "true" },
      svgEl("circle", { cx: 24, cy: 24, r: 23, class: "avatar-none-ground" }),
      svgEl("circle", { cx: 24, cy: 19, r: 7.5, class: "avatar-none-line" }),
      svgEl("path", { d: "M10.5 39.5c2.2-7.2 7.4-11 13.5-11s11.3 3.8 13.5 11", class: "avatar-none-line" }));
  }
  return el("img", { class: "avatar-img", src: avatarPath(id), alt,
                     width: String(size), height: String(size), decoding: "async" });
}

/** el("div", { class: "card", onclick }, child, "text") */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  apply(node, attrs);
  add(node, children);
  return node;
}

export function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    node.setAttribute(name, String(value));
  }
  add(node, children);
  return node;
}

function apply(node, attrs) {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (name === "class") node.className = value;
    else if (name === "style" && typeof value === "object") Object.assign(node.style, value);
    else if (name === "dataset") Object.assign(node.dataset, value);
    else if (name.startsWith("on") && typeof value === "function") {
      node.addEventListener(name.slice(2).toLowerCase(), value);
    } else node.setAttribute(name, value === true ? "" : String(value));
  }
}

function add(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export function clear(node) {
  while (node.firstChild) node.firstChild.remove();
  return node;
}

/**
 * Says something to a screen reader without showing it. The screen is rebuilt
 * on every tap, and a live region built along with it is new each time, which
 * screen readers do not announce; this one lives outside the app's root and
 * survives every redraw.
 */
let liveRegion = null;
export function announce(text) {
  if (!liveRegion) {
    liveRegion = el("div", { class: "visually-hidden", role: "status", "aria-live": "polite" });
    document.body.append(liveRegion);
  }
  // Emptied first, so the same words twice in a row are still read out.
  liveRegion.textContent = "";
  setTimeout(() => { liveRegion.textContent = text; }, 60);
}

// --- icons -------------------------------------------------------------------
// Drawn as strokes so they take the colour of the text around them.

const PATHS = {
  book: "M3 4.5A1.5 1.5 0 014.5 3H9v13H4.5A1.5 1.5 0 013 14.5zM17 4.5A1.5 1.5 0 0015.5 3H11v13h4.5a1.5 1.5 0 001.5-1.5z",
  practise: "M3.5 7.5v5M6.5 5v10M13.5 5v10M16.5 7.5v5M6.5 10h7",
  repeat: "M4 8a6 6 0 019.9-3.2M16 12a6 6 0 01-9.9 3.2M14 2.5V5h-2.5M6 17.5V15h2.5",
  calendar: "M4 5.5h12v11H4zM4 8.5h12M7.5 3.5v3M12.5 3.5v3",
  people: "M7.5 9.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM2.8 16c.8-2 2.5-3 4.7-3s3.9 1 4.7 3M13.5 9.5a2.2 2.2 0 100-4.4M14.5 13c1.4.3 2.3 1.3 2.8 3",
  person: "M10 10.5a2.8 2.8 0 100-5.6 2.8 2.8 0 000 5.6zM4.6 17c1-2.1 2.9-3.2 5.4-3.2s4.4 1.1 5.4 3.2",
  pencil: "M12.5 4.5l3 3L7.5 15.5H4.5v-3zM10.5 6.5l3 3",
  flame: "M10 2c.7 3 2.5 4 3.7 5.7 1.6 2.3 1.4 5.5-.7 7.4-2 1.8-4.9 1.8-6.9 0-2.4-2.1-2.5-5.6-.6-7.7.4 1.3 1.1 1.9 1.9 2.1C6.9 6.8 7.9 3.9 10 2z",
  back: "M12 4L7 10l5 6",
  home: "M3.5 9.5L10 3.8l6.5 5.7M5.5 8v8.5h3.3v-4.3h2.4v4.3h3.3V8",
  forward: "M8 4l5 6-5 6",
  down: "M4 8l6 5 6-5",
  up: "M4 12l6-5 6 5",
  close: "M5.5 5.5l9 9M14.5 5.5l-9 9",
  bookmark: "M5 2.5h10v15l-5-3.7-5 3.7z",
  question: "M7.5 7.5a2.5 2.5 0 113.7 2.1c-.75.5-1.2 1-1.2 1.9M10 14.5h.01",
  chart: "M4 16V9m6 7V4m6 12V8",
  check: "M4 10.5l4 4 8-9",
  bolt: "M11.5 2.5L5 11h4.5L8.5 17.5 15 9h-4.5z",
  lock: "M6 9V6.5a4 4 0 118 0V9M4.5 9h11v8h-11z",
  idea: "M10 2.5a5 5 0 00-3 9v2h6v-2a5 5 0 00-3-9zM8 16.5h4",
  download: "M10 3.5v9M6 8.5l4 4 4-4M4.5 16.5h11",
  // What a joker does: it shields the streak.
  shield: "M10 2.8l5.8 2v4.6c0 3.6-2.3 6.3-5.8 7.8-3.5-1.5-5.8-4.2-5.8-7.8V4.8z",
  // The weekly goal: the flag at a finish line. Its chequers are in CHEQUERS.
  flag: "M4 3h12.8v9H4M4 2.4v15.2",
  // The day's goal while it is still ahead: an open ring, not a verdict. One
  // circle only — a ring with a centre dot closes into a blob at this size.
  target: "M10 3.4a6.6 6.6 0 100 13.2 6.6 6.6 0 000-13.2z"
};

// Drawn as a shape rather than a line: a hollow star does not read as a reward.
const FILLED = {
  star: "M10 2l2.4 4.9 5.4.8-3.9 3.8.92 5.4L10 14.4l-4.8 2.5.92-5.4L2.2 7.7l5.4-.8z"
};

// The dark squares of the flag: four across, three down, every other one.
const CHEQUERS = "M4 3h3.2v3H4zM10.4 3h3.2v3h-3.2zM7.2 6h3.2v3H7.2zM13.6 6h3.2v3h-3.2zM4 9h3.2v3H4zM10.4 9h3.2v3h-3.2z";

/** `stroke` thickens a line icon where it stands in for a filled one. */
export function icon(name, size = 18, { stroke = 1.6 } = {}) {
  const solid = FILLED[name];
  return svgEl("svg", { class: "icon", width: size, height: size, viewBox: "0 0 20 20",
                        fill: "none", "aria-hidden": "true" },
    name === "flag" ? svgEl("path", { d: CHEQUERS, fill: "currentColor" }) : null,
    solid
      ? svgEl("path", { d: solid, fill: "currentColor" })
      : svgEl("path", { d: PATHS[name], stroke: "currentColor", "stroke-width": stroke,
                        "stroke-linecap": "round", "stroke-linejoin": "round" }));
}

/**
 * The way home, on every screen whose back link leads somewhere else. Going
 * back one level at a time from a chapter or the end of a round took three or
 * four taps; this is always one, in the same corner.
 */
export function homeLink() {
  return el("a", { class: "icon-button", href: "#/", "aria-label": t.home }, icon("home", 21));
}

/** A ring with its fraction inside. done/total, never more than full. */
export function ring(done, total, { size = 56, width = 6, label } = {}) {
  const r = (size - width) / 2;
  const circumference = 2 * Math.PI * r;
  const share = total > 0 ? Math.min(1, done / total) : 0;
  return svgEl("svg", { class: "ring", width: size, height: size,
                        viewBox: `0 0 ${size} ${size}`, role: "img",
                        "aria-label": label ?? t.ofTotal(done, total) },
    svgEl("circle", { class: "ring-track", cx: size / 2, cy: size / 2, r, fill: "none",
                      "stroke-width": width }),
    // At zero the rounded cap would still leave a dot, which reads as progress.
    share > 0
      ? svgEl("circle", { class: "ring-fill", cx: size / 2, cy: size / 2, r, fill: "none",
                          "stroke-width": width, "stroke-linecap": "round",
                          "stroke-dasharray": `${circumference * share} ${circumference}`,
                          transform: `rotate(-90 ${size / 2} ${size / 2})` })
      : null,
    // The label grows with the ring. Both ratios are read off the drawn boards.
    svgEl("text", { class: "ring-text", x: size / 2, y: size / 2 + size * 0.092,
                    "font-size": Math.round(size * 0.265),
                    "text-anchor": "middle" }, `${done}/${total}`));
}

export function medal(kind, size = 20) {
  return medalShape(kind, size, t.badge[kind] ?? kind,
    svgEl("path", { d: "M13 15.6l1.5 3.1 3.4.5-2.45 2.4.58 3.4L13 23.4l-3.03 1.6.58-3.4-2.45-2.4 3.4-.5z",
                    fill: "currentColor" }));
}

/** The metal of each streak badge; the same three as a lesson's. */
const STREAK_METAL = { 7: "bronze", 30: "silver", 100: "gold" };

/** The badge for a streak: the same medal with a flame on it. Dim while not yet earned. */
export function streakMedal(days, size = 20, earned = true) {
  return medalShape(earned ? STREAK_METAL[days] : "open", size, t.streakBadge(days, earned),
    svgEl("path", { d: PATHS.flame, fill: "currentColor", transform: "translate(7.6 14.6) scale(.54)" }));
}

function medalShape(look, size, label, mark) {
  return svgEl("svg", { class: `medal medal--${look}`, width: size, height: size * 32 / 26,
                        viewBox: "0 0 26 32", fill: "none", role: "img", "aria-label": label },
    svgEl("path", { d: "M7.5 2.5l3.6 8M18.5 2.5l-3.6 8", stroke: "currentColor",
                    "stroke-width": 2.4, "stroke-linecap": "round" }),
    svgEl("circle", { cx: 13, cy: 20.5, r: 9, fill: "none", stroke: "currentColor",
                      "stroke-width": 2.2 }),
    mark);
}

/** A thin bar. Used where a ring would be too loud. */
/**
 * Two layers over one track: pale for what has been met, solid for what has
 * settled. A single-layer bar stood at nothing for a week however much was
 * practised, because settling takes four correct answers on four days.
 */
export function bar(settled, met = settled) {
  const pc = n => `${Math.round(Math.min(1, Math.max(0, n)) * 100)}%`;
  return el("div", { class: "bar" },
    el("div", { class: "bar-met", style: { width: pc(met) } }),
    el("div", { class: "bar-fill", style: { width: pc(settled) } }));
}
