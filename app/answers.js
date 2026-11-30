// Whether an answer is right. No DOM, no state, no scheduling — so it can be
// tested by itself, and so the rules live in one place instead of being
// scattered through the view that happens to collect the answer.

const GAP = /\{([^}]*)\}/;

/**
 * How a question is answered:
 *   "pick"   one word out of a bank      (gap with a bank)
 *   "type"   write into the gap          (gap without a bank)
 *   "choice" one option out of a list
 *   "build"  tap word cards into order
 */
export function modeOf(exercise, _item) {
  if (exercise.type === "build") return "build";
  if (exercise.type === "choice") return "choice";
  return exercise.bank ? "pick" : "type";
}

/** The spellings a gap accepts: "{darauf|drauf}" → ["darauf", "drauf"]. */
export function gapAnswers(item) {
  const found = GAP.exec(item.text ?? "");
  return found ? found[1].split("|").map(s => s.trim()).filter(Boolean) : [];
}

/** The sentence around the gap: ["Er ärgert sich ", " den Stau."]. */
export function gapParts(item) {
  const text = item.text ?? "";
  const found = GAP.exec(text);
  if (!found) return [text, ""];
  return [text.slice(0, found.index), text.slice(found.index + found[0].length)];
}

/** The options to show, wherever this exercise keeps them. */
export function optionsOf(exercise, item) {
  return item.options ?? exercise.options ?? exercise.bank ?? [];
}

/**
 * Loose comparison. Case, outer spaces, doubled spaces, the various
 * apostrophes and a trailing full stop are not what is being learned here.
 * Umlauts are: "uber" is not "über", and letting that pass would teach the
 * wrong thing.
 */
export function same(a, b) {
  return normalise(a) === normalise(b);
}

function normalise(value) {
  return String(value ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’ʼ´`']/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?]+$/, "")
    .trim();
}

export const checkGap = (item, value) =>
  gapAnswers(item).some(answer => same(answer, value));

export const checkChoice = (item, index) =>
  Number.isInteger(index) && index === item.answer;

export const checkBuild = (item, words) =>
  (item.accepted ?? []).some(sentence => same(sentence, words.join(" ")));

/** One entry point, so a view never has to know which check belongs to which. */
export function check(exercise, item, response) {
  switch (modeOf(exercise, item)) {
    case "build": return checkBuild(item, response ?? []);
    case "choice": return checkChoice(item, response);
    case "pick": return checkGap(item, optionsOf(exercise, item)[response] ?? "");
    default: return checkGap(item, response ?? "");
  }
}

/** What the right answer looks like, for the line shown after a mistake. */
export function solutionOf(exercise, item) {
  switch (modeOf(exercise, item)) {
    case "build": return (item.accepted ?? [])[0] ?? "";
    case "choice": return optionsOf(exercise, item)[item.answer] ?? "";
    default: return gapAnswers(item)[0] ?? "";
  }
}
