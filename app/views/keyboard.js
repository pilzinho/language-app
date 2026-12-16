// What the on-screen keyboard does to the page, made the same everywhere.
//
// Chrome lays the keyboard over the page, and a round is built for that: the
// foot is covered while typing and back afterwards. Other Android browsers
// shrink the page instead, which pushed the foot up over the question. While
// the keyboard is up in such a browser, `--held-height` on the root keeps a
// round as tall as it was before; app.css reads it, with 100dvh otherwise.

/** Less of the height than this is a keyboard; an address bar takes far less. */
const KEYBOARD_SHARE = 0.8;
/** A keyboard sliding away fires several resizes after the field is gone. */
const SETTLE_MS = 400;

const root = document.documentElement;
const touch = matchMedia("(pointer: coarse)");

let width = innerWidth;
let full = innerHeight;   // the page's height without a keyboard
let settling = null;

/** The field the keyboard belongs to, or null. */
function typingIn() {
  const at = document.activeElement;
  return at && (at.isContentEditable || at.matches("input, textarea")) ? at : null;
}

function release() {
  width = innerWidth;
  full = innerHeight;
  root.style.removeProperty("--held-height");
}

function measure() {
  clearTimeout(settling);
  const shrunk = innerWidth === width && innerHeight < full * KEYBOARD_SHARE;
  if (!shrunk || !touch.matches) { release(); return; }
  if (typingIn()) root.style.setProperty("--held-height", `${full}px`);
  // No field any more: either the keyboard is on its way out, or the window
  // really is this small now.
  else settling = setTimeout(settle, SETTLE_MS);
}

function settle() {
  if (!typingIn()) release();
}

addEventListener("resize", measure);
window.visualViewport?.addEventListener("resize", measure);
document.addEventListener("focusout", () => { if (root.style.getPropertyValue("--held-height")) setTimeout(measure); });

/** Whether the keyboard is up, in either kind of browser. */
export const keyboardUp = () =>
  (window.visualViewport?.height ?? innerHeight) < full * KEYBOARD_SHARE;

/** Room under the field for the line below it, such as the hint. */
const BELOW = 56;

/**
 * Brings the field into what the keyboard leaves of the screen, but only if
 * it is not there already: centring one that can be seen makes the page jump.
 */
export function showField(field) {
  const box = field.getBoundingClientRect();
  const room = field.closest(".run-middle")?.getBoundingClientRect();
  const top = Math.max(0, room?.top ?? 0);
  const bottom = Math.min(window.visualViewport?.height ?? innerHeight, room?.bottom ?? Infinity);
  if (box.top < top || box.bottom + BELOW > bottom) field.scrollIntoView({ block: "center" });
}

/**
 * For a touch on something that is not typing. A field that has the focus
 * without its keyboard gets the keyboard on the next touch anywhere, so the
 * field lets go of the focus first. With the keyboard already up nothing
 * changes, and typing goes on.
 */
export function keepKeyboardAway(event) {
  if (event.pointerType !== "mouse" && !keyboardUp()) typingIn()?.blur();
}
