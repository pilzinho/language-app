// The focus run: one question at a time, nothing else on the screen.
//
// The view holds no state. It is handed the round, where in it the learner is,
// and what they have answered so far, and it hands every action back out. That
// is what lets the same screen serve one exercise and a mixed day's round.

import { el, icon } from "../ui.js";
import { t } from "../text.js";
import { modeOf, gapParts, optionsOf, solutionOf } from "../answers.js";

/** The segmented bar: one segment per question, so progress is countable. */
function steps(total, done) {
  const bar = el("div", { class: "steps", role: "img",
                          "aria-label": t.answeredOf(done, total) });
  for (let i = 0; i < total; i += 1) {
    bar.append(el("span", { class: i < done ? "step step--done" : "step" }));
  }
  return bar;
}

function gapSlot({ mode, response, result, exercise, item }) {
  if (mode === "type") {
    const field = el("input", {
      class: "gap-field", type: "text", value: response ?? "",
      autocomplete: "off", autocapitalize: "off", autocorrect: "off",
      spellcheck: "false", "aria-label": t.yourAnswer,
      disabled: result ? "" : null
    });
    if (result) field.classList.add(result.correct ? "is-right" : "is-wrong");
    return field;
  }
  const chosen = response == null ? null : optionsOf(exercise, item)[response];
  const slot = el("span", { class: "gap-slot" }, chosen ?? "      ");
  if (result) slot.classList.add(result.correct ? "is-right" : "is-wrong");
  return slot;
}

/** Build items carry no sentence to show — the cards are the question. */
function question({ exercise, item, mode, response, result }) {
  if (mode === "build") return null;
  if (mode === "choice") {
    const text = item.text ?? "";
    if (!text.includes("___")) return el("p", { class: "ask" }, text);
    const [before, after] = text.split("___");
    return el("p", { class: "ask" },
      before, gapSlot({ mode, response, result, exercise, item }), after);
  }
  const [before, after] = gapParts(item);
  return el("p", { class: "ask" },
    before, gapSlot({ mode, response, result, exercise, item }), after);
}

function chips({ exercise, item, response, result, onRespond }) {
  const options = optionsOf(exercise, item);
  const row = el("div", { class: "chips chips--answer" });

  options.forEach((label, i) => {
    const chip = el("button", { class: "answer", type: "button",
                                "aria-pressed": String(response === i),
                                onclick: result ? null : () => onRespond(i) },
      label);
    if (response === i) chip.classList.add("is-chosen");
    if (result) {
      chip.disabled = true;
      const isRight = exercise.type === "choice"
        ? i === item.answer
        : rightIndex(exercise, item) === i;
      if (isRight) chip.classList.add("is-right");
      else if (response === i) chip.classList.add("is-wrong");
    }
    row.append(chip);
  });
  return row;
}

/** Which chip in a bank holds the answer, so it can be shown after a mistake. */
function rightIndex(exercise, item) {
  const solution = solutionOf(exercise, item);
  return optionsOf(exercise, item).findIndex(o => o === solution);
}

function builder({ item, response, result, onRespond }) {
  const picked = response ?? [];
  // The lesson file leaves the sentence unpunctuated and says which mark it
  // takes, so the learner can see whether they are building a question.
  const mark = item.question ? "?" : ".";
  const used = new Set();
  const indexOfCard = [];
  // Cards may repeat; match each picked word to one unused card.
  for (const word of picked) {
    const i = item.cards.findIndex((c, n) => c === word && !used.has(n));
    used.add(i);
    indexOfCard.push(i);
  }

  const line = el("div", { class: "built" });
  if (picked.length === 0) line.append(el("span", { class: "built-empty" }, t.tapWords));
  picked.forEach((word, n) => {
    line.append(el("button", { class: "card-word", type: "button",
                               onclick: result ? null : () => onRespond(picked.filter((_, i) => i !== n)) },
      word));
  });
  if (picked.length) line.append(el("span", { class: "built-mark" }, mark));
  if (result) line.classList.add(result.correct ? "is-right" : "is-wrong");

  const pool = el("div", { class: "card-pool" });
  item.cards.forEach((word, i) => {
    if (used.has(i)) return;
    pool.append(el("button", { class: "card-word", type: "button",
                               onclick: result ? null : () => onRespond([...picked, word]) },
      word));
  });

  return el("div", { class: "build" }, line, pool);
}

export function runScreen({ run, onRespond, onType, onCheck, onNext, onLeave, onBook, onRemind, onAsk, reminded }) {
  const { items, at, response, result } = run;
  const { exercise, item } = items[at];
  const mode = modeOf(exercise, item);
  const ready = mode === "build" ? (response ?? []).length > 0
    : mode === "type" ? String(response ?? "").trim() !== ""
      : response != null;

  const middle = el("div", { class: "run-middle" },
    el("div", { class: "ask-block" },
      question({ exercise, item, mode, response, result }),
      // The bracket from the original worksheet: the verb, the noun, the
      // sentence being rewritten. It is part of the question, not a reward
      // for getting it wrong, so it is there from the start.
      item.hint ? el("p", { class: "ask-hint" }, item.hint) : null),
    mode === "build"
      ? builder({ item, response, result, onRespond })
      : chips({ exercise, item, response, result, onRespond }));

  if (result) {
    middle.append(el("div", { class: `verdict verdict--${result.correct ? "right" : "wrong"}` },
      el("p", { class: "verdict-head" },
        icon(result.correct ? "check" : "close", 17),
        result.correct ? t.right : t.wrong),
      result.correct
        ? null
        : el("p", { class: "verdict-solution" },
            solutionOf(exercise, item) + (mode === "build" ? (item.question ? "?" : ".") : "")),
      item.why ? el("p", { class: "verdict-why" }, item.why) : null));
  } else {
    middle.append(el("div", { class: "run-tools" },
      el("button", { class: "tool-round", type: "button", "aria-label": t.basics,
                     onclick: onBook }, icon("book", 19)),
      el("button", { class: `tool-round${reminded ? " is-on" : ""}`, type: "button",
                     "aria-label": t.remind, onclick: onRemind }, icon("bookmark", 19)),
      el("button", { class: "tool-round", type: "button", "aria-label": t.askAboutThis,
                     onclick: onAsk }, icon("question", 19))));
  }

  const action = result
    ? el("button", { class: "button button--wide button--primary", type: "button", onclick: onNext },
        at + 1 < items.length ? t.next : t.finishRound)
    : el("button", { class: "button button--wide button--primary", type: "button",
                     disabled: ready ? null : "", onclick: () => onCheck() },
        t.checkAnswer);

  // Typing has to keep the caret, so it reports the value without a redraw and
  // switches the button here rather than rebuilding the screen on every letter.
  const field = mode === "type" && !result ? middle.querySelector(".gap-field") : null;
  if (field) {
    field.oninput = () => {
      onType(field.value);
      action.disabled = field.value.trim() === "";
    };
    field.onkeydown = event => {
      if (event.key === "Enter" && !action.disabled) { event.preventDefault(); onCheck(); }
    };
    // A typing question wants the keyboard without a second tap.
    queueMicrotask(() => field.focus({ preventScroll: true }));
  }

  return el("div", { class: "run" },
    el("header", { class: "run-top" },
      el("button", { class: "tool-round tool-round--solid", type: "button",
                     "aria-label": t.leaveExercise, onclick: onLeave }, icon("close", 17)),
      steps(items.length, at + (result ? 1 : 0)),
      el("span", { class: "run-count" }, `${at + (result ? 1 : 0)}/${items.length}`)),

    el("p", { class: "run-instruction" }, exercise.instruction),

    middle,

    el("div", { class: "run-foot" }, action));
}

/**
 * "Ich habe eine Frage" — a note to self, kept with the lesson.
 *
 * It is deliberately not sent anywhere and not answered: writing down what is
 * unclear is worth something on its own, and the note is waiting on the lesson
 * page when there is someone to ask.
 */
export function askSheet({ item, onSave, onClose }) {
  const field = el("textarea", { class: "ask-field", rows: "4",
                                 placeholder: t.askPlaceholder, "aria-label": t.askTitle });
  const save = el("button", { class: "button button--wide button--primary", type: "button",
                              disabled: "", onclick: () => onSave(field.value.trim()) },
    t.saveQuestion);
  field.oninput = () => { save.disabled = field.value.trim() === ""; };
  queueMicrotask(() => field.focus({ preventScroll: true }));

  return el("div", { class: "sheet-screen" },
    el("div", { class: "sheet-behind", "aria-hidden": "true" },
      el("p", { class: "behind-question" }, item.text ?? "")),
    el("section", { class: "sheet", role: "dialog", "aria-label": t.askTitle },
      el("div", { class: "sheet-grip" }, el("span", {})),
      el("div", { class: "sheet-head" },
        el("div", { class: "sheet-head-text" }, el("h2", {}, t.askTitle)),
        el("button", { class: "icon-button", type: "button", "aria-label": t.close,
                       onclick: onClose }, icon("close", 17))),
      el("div", { class: "sheet-body" },
        el("p", { class: "muted" }, t.askHint),
        field),
      el("div", { class: "sheet-foot" }, save)));
}
