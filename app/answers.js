// Whether an answer is right. No DOM, no state, no scheduling — so it can be
// tested by itself, and so the rules live in one place instead of being
// scattered through the view that happens to collect the answer.

// Global, so a sentence can carry any number of blanks. Always used through
// matchAll or replace, never exec, so the regex's lastIndex never leaks.
const GAP = /\{([^}]*)\}/g;

/**
 * How a question is answered:
 *   "pick"   words out of a bank, one per blank   (gap with a bank)
 *   "type"   write into each blank                (gap without a bank)
 *   "choice" one option out of a list
 *   "build"  tap word cards into order
 */
export function modeOf(exercise, _item) {
  if (exercise.type === "build") return "build";
  if (exercise.type === "choice") return "choice";
  return exercise.bank ? "pick" : "type";
}

/**
 * The spellings each blank accepts, one list per blank:
 * "{Von} nächster Woche {an|ab} …" → [["Von"], ["an", "ab"]].
 */
export function gapAnswers(item) {
  return [...(item.text ?? "").matchAll(GAP)]
    .map(found => found[1].split("|").map(s => s.trim()).filter(Boolean));
}

/**
 * The sentence around the blanks, always one piece more than there are
 * blanks: ["Er ärgert sich ", " den Stau."].
 */
export function gapParts(item) {
  return (item.text ?? "").split(GAP).filter((_, i) => i % 2 === 0);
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

/**
 * A gap's response is one value per blank: a typed string, or for a bank the
 * index of the chosen word (null while the blank is empty). A single value
 * stands for a one-blank gap.
 */
const perBlank = response => Array.isArray(response) ? response : [response];

/** Which blanks the learner got right, one boolean per blank. */
export function gapMarks(exercise, item, response) {
  const values = perBlank(response);
  const bank = modeOf(exercise, item) === "pick" ? optionsOf(exercise, item) : null;
  return gapAnswers(item).map((accepted, n) => {
    const value = bank ? (values[n] == null ? null : bank[values[n]]) : values[n];
    return value != null && String(value).trim() !== ""
      && accepted.some(answer => same(answer, value));
  });
}

/** Every blank has to be right for the item to count. */
const allRight = marks => marks.length > 0 && marks.every(Boolean);

/** A gap answered without a bank: one typed value per blank. */
export const checkGap = (item, values) => allRight(gapMarks({ type: "gap" }, item, values));

export const checkChoice = (item, index) =>
  Number.isInteger(index) && index === item.answer;

export const checkBuild = (item, words) =>
  (item.accepted ?? []).some(sentence => same(sentence, words.join(" ")));

/** One entry point, so a view never has to know which check belongs to which. */
export function check(exercise, item, response) {
  switch (modeOf(exercise, item)) {
    case "build": return checkBuild(item, response ?? []);
    case "choice": return checkChoice(item, response);
    default: return allRight(gapMarks(exercise, item, response));
  }
}

/** What the right answer looks like, for the line shown after a mistake. */
export function solutionOf(exercise, item) {
  switch (modeOf(exercise, item)) {
    case "build": return (item.accepted ?? [])[0] ?? "";
    case "choice": return optionsOf(exercise, item)[item.answer] ?? "";
    default: return gapSolution(item);
  }
}

/**
 * The blanks' words in order, which is what was asked; the whole sentence
 * would only repeat what is on screen. Blanks that sit side by side read as
 * one phrase ("Bis auf"), blanks apart are joined the way the explanations
 * write them ("Von … an").
 */
function gapSolution(item) {
  const parts = gapParts(item);
  return gapAnswers(item).map((spellings, n) =>
    (n === 0 ? "" : parts[n].trim() === "" ? " " : " … ") + (spellings[0] ?? "")).join("");
}

/**
 * Whether an answer is finished, so it can be checked: every blank holds
 * something, an option is chosen, or every card is in the sentence. A build
 * is finished only when all its cards are placed, because every accepted
 * order uses each card once.
 */
export function isComplete(exercise, item, response, cards = item.cards ?? []) {
  const mode = modeOf(exercise, item);
  if (mode === "choice") return response != null;
  if (mode === "build") return Array.isArray(response) && response.length > 0 &&
    response.length >= cards.length;
  const blanks = gapAnswers(item).length;
  const values = Array.from({ length: blanks }, (_, n) =>
    Array.isArray(response) ? response[n] : n === 0 ? response : null);
  return values.every(v => v != null && String(v).trim() !== "");
}

/** Whether a mode can be checked by itself the moment the answer is complete.
    Typing cannot: a word can be finished and still be the start of a longer one. */
export const checksItself = mode => mode !== "type";

/**
 * Tapping a word in the bank: a word already placed frees its blank, any
 * other word goes into the first free blank. With every blank full a tap does
 * nothing, so a word the learner may already have right is never pushed out.
 * The same rule as tapping cards in a build item.
 */
export function tapBank(response, blanks, index) {
  const placed = Array.from({ length: blanks }, (_, n) =>
    Array.isArray(response) ? response[n] ?? null : n === 0 ? response ?? null : null);
  const at = placed.indexOf(index);
  if (at !== -1) { placed[at] = null; return placed; }
  const free = placed.indexOf(null);
  if (free !== -1) placed[free] = index;
  return placed;
}
