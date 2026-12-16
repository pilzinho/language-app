// The focus run: one question at a time, nothing else on the screen.
//
// The view holds no state. It is handed the round, where in it the learner is,
// and what they have answered so far, and it hands every action back out. That
// is what lets the same screen serve one exercise and a mixed day's round.

import { el, icon } from "../ui.js";
import { t } from "../text.js";
import { keepKeyboardAway, showField } from "./keyboard.js";
import { modeOf, gapParts, gapAnswers, gapMarks, tapBank, optionsOf, same, solutionOf, checksItself } from "../answers.js";

/**
 * The segmented bar: one segment per question, so progress is countable. A
 * segment fills as soon as its question is answered, right or wrong, so the
 * bar always moves on; a wrong answer fills it faintly in the colour for
 * wrong. In the second part the question being tried again is ringed, and its
 * segment takes the colour of how the second try went.
 */
function steps(states, label) {
  return el("div", { class: "steps", role: "img", "aria-label": label },
    ...states.map(state => el("span", { class: `step step--${state}` })));
}

/**
 * How wide each blank has to be so no word can push the sentence around. It is
 * the longest answer that could ever land there: for a bank, the longest word
 * in the bank; for a typed blank, that blank's right answer itself.
 */
function widthOf(words) {
  const longest = words.reduce((n, word) => Math.max(n, String(word).length), 0);
  // A little air: the font is proportional, so characters are not all one wide.
  return `${Math.max(3, longest + 1)}ch`;
}

function gapWidths(mode, exercise, item) {
  const answers = gapAnswers(item);
  if (mode === "pick") return answers.map(() => widthOf(optionsOf(exercise, item)));
  return answers.map(widthOf);
}

/** A gap's response, one value per blank, null where nothing is in it yet. */
function perBlank(response, blanks) {
  return Array.from({ length: blanks }, (_, n) => (Array.isArray(response) ? response[n] : null) ?? null);
}

function gapSlot({ mode, value, mark, exercise, item, width, n }) {
  if (mode === "type") {
    // An editable span, not an <input>: Chrome on Android puts its autofill
    // strip (passwords, cards, addresses) over the keyboard for every form
    // field, autocomplete="off" or not, and an answer is never any of those.
    const field = el("span", {
      class: "gap-field", role: "textbox",
      style: { width },
      contenteditable: mark == null ? "plaintext-only" : null,
      inputmode: "text", enterkeyhint: "go",
      autocapitalize: "off", autocorrect: "off", spellcheck: "false",
      "aria-label": t.yourAnswer,
      "aria-disabled": mark == null ? null : "true",
      // Named, so a redraw after Prüfen looks for this field (no longer
      // editable, so it takes no focus) instead of the control at its index.
      "data-focus": `answer-${n}`,
      "data-blank": String(n)
    }, value ?? "");
    if (mark != null) field.classList.add(mark ? "is-right" : "is-wrong");
    return field;
  }
  const chosen = value == null ? null : optionsOf(exercise, item)[value];
  const slot = el("span", { class: "gap-slot", style: { minWidth: width } },
    chosen ?? " ");
  if (mark != null) slot.classList.add(mark ? "is-right" : "is-wrong");
  return slot;
}

/** Build items carry no sentence to show — the cards are the question. */
function question({ exercise, item, mode, response, result, mark = text => [text] }) {
  if (mode === "build") return null;
  if (mode === "choice") {
    const text = item.text ?? "";
    if (!text.includes("___")) return el("p", { class: "ask" }, ...mark(text));
    const [before, after] = text.split("___");
    const width = widthOf(optionsOf(exercise, item));
    return el("p", { class: "ask" },
      ...mark(before), gapSlot({ mode, value: response, mark: result ? result.correct : null,
                                 exercise, item, width, n: 0 }), ...mark(after));
  }
  // n + 1 pieces of sentence around n blanks, each blank marked on its own.
  const parts = gapParts(item);
  const widths = gapWidths(mode, exercise, item);
  const values = perBlank(response, widths.length);
  const marks = result ? gapMarks(exercise, item, values) : [];
  const line = el("p", { class: "ask" }, ...mark(parts[0]));
  widths.forEach((width, n) => line.append(
    gapSlot({ mode, value: values[n], mark: result ? marks[n] : null, exercise, item, width, n }),
    ...mark(parts[n + 1])));
  return line;
}

function chips({ exercise, item, mode, response, result, onRespond }) {
  const options = optionsOf(exercise, item);
  const row = el("div", { class: "chips chips--answer" });
  const blanks = mode === "pick" ? gapAnswers(item).length : 0;
  const placed = mode === "pick" ? perBlank(response, blanks) : [response];
  const right = mode === "pick" ? rightIndexes(exercise, item) : new Set([item.answer]);

  options.forEach((label, i) => {
    const isPlaced = placed.includes(i);
    const chip = el("button", { class: "answer", type: "button",
                                "aria-pressed": String(isPlaced),
                                "data-focus": `answer-${i}`,
                                onclick: result ? null
                                  : () => onRespond(mode === "pick" ? tapBank(response, blanks, i) : i) },
      label);
    if (isPlaced) chip.classList.add("is-chosen");
    if (result) {
      chip.disabled = true;
      if (right.has(i)) chip.classList.add("is-right");
      else if (isPlaced) chip.classList.add("is-wrong");
    }
    row.append(chip);
  });
  return row;
}

/** Which chips in a bank hold an answer, so they can be shown after a mistake. */
function rightIndexes(exercise, item) {
  const options = optionsOf(exercise, item);
  return new Set(gapAnswers(item).map(spellings =>
    options.findIndex(o => same(o, spellings[0] ?? ""))));
}

function builder({ item, cards, response, result, onRespond }) {
  const picked = response ?? [];
  // The lesson file leaves the sentence unpunctuated and says which mark it
  // takes, so the learner can see whether they are building a question.
  const mark = item.question ? "?" : ".";
  const used = new Set();
  const indexOfCard = [];
  // Cards may repeat; match each picked word to one unused card.
  for (const word of picked) {
    const i = cards.findIndex((c, n) => c === word && !used.has(n));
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
  cards.forEach((word, i) => {
    if (used.has(i)) return;
    pool.append(el("button", { class: "card-word", type: "button",
                               onclick: result ? null : () => onRespond([...picked, word]) },
      word));
  });

  return el("div", { class: "build" }, line, pool);
}

/**
 * Weiter, filling up from the left until the round moves on by itself. The
 * fill is a second copy of the button clipped from the right, so the label
 * reads in both colours, whatever the accent. It pauses while the app is in
 * the background, and `stop` takes it away for good: any touch other than on
 * Weiter means the learner is still looking.
 */
function countdown(button, ms, onDone) {
  const fill = el("span", { class: "countdown-fill", "aria-hidden": "true" }, button.textContent);
  button.classList.add("is-counting");
  button.style.setProperty("--count", `${ms}ms`);
  button.append(fill);

  let left = ms, began = 0, timer = null;
  const listening = new AbortController();
  const end = () => { clearTimeout(timer); listening.abort(); };
  const go = () => {
    began = performance.now();
    fill.style.animationPlayState = "running";
    timer = setTimeout(() => { end(); if (button.isConnected) onDone(); }, Math.max(0, left));
  };
  document.addEventListener("visibilitychange", () => {
    if (!button.isConnected) { end(); return; }
    if (document.visibilityState === "hidden") {
      clearTimeout(timer);
      left -= performance.now() - began;
      fill.style.animationPlayState = "paused";
    } else {
      go();
    }
  }, { signal: listening.signal });
  go();

  return function stop() {
    end();
    fill.remove();
    button.classList.remove("is-counting");
  };
}

/**
 * What can be tapped in an item. The lesson's list word, with its English
 * meaning, while English is switched on: only the one word, never the
 * sentence, since a translated sentence often names the answer. And always
 * any word that Austria says differently from Germany (`inGermany`), so the
 * learner meets the German word too. Where both are one word, one tap shows
 * both.
 */
function tappable(item, english) {
  const list = english && item.gloss ? { word: item.gloss.word, en: item.gloss.en } : null;
  const targets = [];
  for (const [word, de] of Object.entries(item.inGermany ?? {})) {
    if (list && word.toLowerCase() === list.word.toLowerCase()) list.de = de;
    else targets.push({ word, de });
  }
  return list ? [list, ...targets] : targets;
}

/**
 * Marks each tappable word where it already stands, the first place it is
 * found: the sentence, else the hint (a verb is on the list in its base form,
 * which only the hint shows). `mark` is handed each piece of text in that
 * order; what is found nowhere stays in `left`. A tap opens a small bubble
 * above the word, which lets every touch through and closes on the next one,
 * so it never stands between the learner and the field or the answers. The
 * tap neither closes the keyboard while something is being typed nor opens it
 * when it is away (keepKeyboardAway).
 */
function wordMarker(targets) {
  const left = [...targets];
  const mark = text => {
    if (typeof text !== "string" || !left.length) return [text];
    let found = null;
    for (const target of left) {
      const at = findWord(text, target.word);
      if (at >= 0 && (!found || at < found.at)) found = { target, at };
    }
    if (!found) return [text];
    const { target, at } = found;
    left.splice(left.indexOf(target), 1);
    // The whole written word: "Zeugen" for the list's "Zeuge".
    const from = at - text.slice(0, at).match(/\p{L}*$/u)[0].length;
    const end = at + target.word.length;
    const to = end + text.slice(end).match(/^\p{L}*/u)[0].length;
    return [text.slice(0, from), inlineWord(text.slice(from, to), target), ...mark(text.slice(to))];
  };
  return { mark, left };
}

/**
 * Where the word starts in the text: at the start of a written word if it is
 * anywhere there ("Ort" in "vor Ort", not in "dort"), else wherever it is
 * ("Hut" in "Sonnenhut"). -1 when it is not there at all.
 */
function findWord(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const start = new RegExp(`(?<!\\p{L})${escaped}`, "iu").exec(text);
  return start ? start.index : text.toLowerCase().indexOf(word.toLowerCase());
}

/** What a tap shows: the English, the German word, or both. */
function meaning({ en, de }) {
  return [
    en ? el("span", { lang: "en" }, en) : null,
    en && de ? el("span", { class: "gloss-sep", "aria-hidden": "true" }, " · ") : null,
    de ? el("span", { class: "gloss-de" }, t.inGermany(de)) : null
  ];
}

/** Closed, the button says what a tap would show; open, it reads it out. */
function labelOf({ word, en, de }) {
  return en && de ? t.englishAndGermanyOf(word) : en ? t.englishOf(word) : t.germanyOf(word);
}

function inlineWord(text, target) {
  const tip = el("span", { class: "gloss-tip", hidden: "" }, ...meaning(target));
  const button = el("button", { class: "gloss-inline", type: "button",
                                "aria-expanded": "false", "aria-label": labelOf(target) },
    text,
    // A word Germany says differently carries a small DE, so it is seen
    // before it is tapped.
    target.de ? el("span", { class: "gloss-mark", "aria-hidden": "true" }, "DE") : null,
    tip);
  let away = null;
  const close = () => {
    tip.hidden = true;
    button.classList.remove("is-open", "is-below");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", labelOf(target));
    if (away) document.removeEventListener("pointerdown", away, true);
    away = null;
  };
  const open = () => {
    tip.hidden = false;
    tip.style.removeProperty("--shift");
    button.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    button.removeAttribute("aria-label");
    // Kept inside the screen, and under the word where the top would cut it off.
    const room = button.closest(".run-middle")?.getBoundingClientRect();
    let box = tip.getBoundingClientRect();
    if (room && box.top < room.top) { button.classList.add("is-below"); box = tip.getBoundingClientRect(); }
    const edge = 8;
    const shift = box.left < edge ? edge - box.left
      : box.right > innerWidth - edge ? innerWidth - edge - box.right : 0;
    if (shift) tip.style.setProperty("--shift", `${Math.round(shift)}px`);
    // The next touch anywhere else closes it, and still does what it does.
    away = event => { if (!button.contains(event.target)) close(); };
    document.addEventListener("pointerdown", away, true);
  };
  button.onpointerdown = event => { event.preventDefault(); keepKeyboardAway(event); };
  button.onclick = () => (tip.hidden ? open() : close());
  return button;
}

/**
 * Where the word is on no line of text, only on a card of a sentence to
 * build: a card is tapped to build, so it cannot also show the meaning. The
 * word then stands once more, under the cards, in a quiet pill that opens in
 * place and stays open while the sentence is built.
 */
function glossPill(target, shown, onEnglish) {
  const button = el("button", { class: "gloss", type: "button" });
  const show = open => {
    button.classList.toggle("is-open", open);
    if (open) button.removeAttribute("aria-label");
    else button.setAttribute("aria-label", labelOf(target));
    button.setAttribute("aria-expanded", String(open));
    button.replaceChildren(
      el("span", { class: "gloss-word" }, target.word),
      ...(open ? [el("span", { class: "gloss-en" }, ...meaning(target))]
               : [target.en ? el("span", { class: "gloss-tag", "aria-hidden": "true" }, "EN") : null,
                  target.de ? el("span", { class: "gloss-tag", "aria-hidden": "true" }, "DE") : null]));
  };
  show(shown);
  button.onpointerdown = event => { event.preventDefault(); keepKeyboardAway(event); };
  // In place rather than by a redraw, which would close it again.
  button.onclick = () => {
    const open = !button.classList.contains("is-open");
    show(open);
    onEnglish(open);
  };
  return button;
}

export function runScreen({ run, bar, retry = null, onRespond, onType, onCheck, onNext, onLeave, onBook, onRemind, onAsk, reminded, asked = false,
                            autoCheck = false, countdownMs = null, onStopCountdown = () => {},
                            english = false, englishShown = false, onEnglish = () => {} }) {
  const { items, queue, at, response, result } = run;
  const index = queue[at];
  const { exercise, item, cards } = items[index];
  // A missed question is still to come, so this is not the last one yet.
  const comesBack = result && !result.correct && run.attempts.get(index) === 1;
  // The bar has one segment per question, not per answer: a question that
  // comes back does not make the round look longer than it is.
  const answered = bar.filter(state => state !== "open").length;
  const mode = modeOf(exercise, item);
  // Prüfen wakes up only once every blank has something in it.
  const blanks = mode === "pick" || mode === "type" ? gapAnswers(item).length : 0;
  const filled = values => values.every(v => v != null && String(v).trim() !== "");
  const ready = mode === "build" ? (response ?? []).length > 0
    : mode === "choice" ? response != null
      : filled(perBlank(response, blanks));

  const words = wordMarker(tappable(item, english));
  const mark = words.mark;
  const middle = el("div", { class: "run-middle" },
    el("div", { class: "ask-block" },
      question({ exercise, item, mode, response, result, mark }),
      // The bracket from the original worksheet: the verb, the noun, the
      // sentence being rewritten. It is part of the question, not a reward
      // for getting it wrong, so it is there from the start.
      item.hint ? el("p", { class: "ask-hint" }, ...mark(item.hint)) : null),
    mode === "build"
      ? builder({ item, cards, response, result, onRespond })
      : chips({ exercise, item, mode, response, result, onRespond }),
    ...words.left.map(target => glossPill(target, englishShown, onEnglish)));

  // The verdict opens under the answers. Nothing above it moves, because the
  // screen is anchored at the top rather than centred.
  const after = el("div", { class: "run-after" });
  middle.append(after);

  if (result) {
    const verdict = el("div", { class: `verdict verdict--${result.correct ? "right" : "wrong"}` },
      el("p", { class: "verdict-head" },
        icon(result.correct ? "check" : "close", 17),
        result.correct ? t.right : t.wrong),
      result.correct
        ? null
        : el("p", { class: "verdict-solution" },
            solutionOf(exercise, item) + (mode === "build" ? (item.question ? "?" : ".") : "")),
      item.why ? el("p", { class: "verdict-why" }, item.why) : null);
    after.append(verdict);
    // On a short screen the verdict opens below the fold of the scrolling
    // middle; the learner has to see it to know what happened.
    // Only the middle scrolls, never the page: while a keyboard is closing the
    // page is taller than the screen, and would jump up and back.
    queueMicrotask(() => {
      const box = verdict.getBoundingClientRect();
      const room = middle.getBoundingClientRect();
      const under = box.bottom - room.bottom;
      if (under > 0) middle.scrollTop += Math.min(under, box.top - room.top);
    });
  }

  // The three tools live in the foot, which is stuck to the bottom of the
  // screen. Anywhere in the flow of the question they were pushed about by
  // whatever appeared above them; here they cannot move at all, and they sit
  // apart from the question instead of among the answers.
  const tools = el("div", { class: "run-tools" },
    el("button", { class: "tool-round", type: "button", "aria-label": t.basics,
                   "data-focus": "book", onclick: onBook }, icon("book", 19)),
    el("button", { class: `tool-round${reminded ? " is-on" : ""}`, type: "button",
                   "aria-label": t.remind, "aria-pressed": String(!!reminded),
                   "data-focus": "remind", onclick: onRemind }, icon("bookmark", 19)),
    // With a question already written on this task it lights up in the
    // accent, and opens that question rather than starting a second one.
    el("button", { class: `tool-round${asked ? " is-asked" : ""}`, type: "button",
                   "aria-label": asked ? t.yourQuestion : t.askAboutThis,
                   "data-focus": "ask", onclick: onAsk }, icon("question", 19)));

  // One name for both states: after Prüfen the focus stays on the button,
  // which is now Weiter.
  // With checking on its own, the place of Prüfen says so instead: it is not
  // a button, and Weiter appears in exactly the same spot afterwards.
  const action = result
    ? el("button", { class: "button button--wide button--primary", type: "button",
                     "data-focus": "action", onclick: onNext },
        // A task practised from a list goes straight back there, and says so.
        at + 1 < queue.length || comesBack ? t.next : run.after?.direct ? run.after.label : t.finishRound)
    : autoCheck && checksItself(mode)
      ? el("div", { class: "button button--wide auto-note" }, icon("bolt", 17), t.checksItself)
      : el("button", { class: "button button--wide button--primary", type: "button",
                       "data-focus": "action", disabled: ready ? null : "",
                       onpointerdown: keepKeyboardAway, onclick: () => onCheck() },
          t.checkAnswer);

  // Typing has to keep the caret, so it reports the value without a redraw and
  // switches the button here rather than rebuilding the screen on every letter.
  const fields = mode === "type" && !result ? [...middle.querySelectorAll(".gap-field")] : [];
  const valueOf = f => f.textContent;
  // Enter checks once every blank is filled, and otherwise moves on to the
  // next empty one.
  const enter = () => {
    if (!action.disabled) { onCheck(); return; }
    const empty = fields.find(f => valueOf(f).trim() === "");
    if (empty) empty.focus();
  };
  for (const field of fields) {
    field.oninput = () => {
      // A field is one line. A line break pasted in becomes a space.
      if (/[\r\n]/.test(field.textContent)) {
        field.textContent = field.textContent.replace(/[\r\n]+/g, " ");
        getSelection()?.collapse(field, field.childNodes.length);
      }
      const values = fields.map(valueOf);
      onType(values);
      action.disabled = !filled(values);
    };
    field.onkeydown = event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      enter();
    };
    // Some Android keyboards send Enter only as an input, never as a key.
    field.addEventListener("beforeinput", event => {
      if (event.inputType !== "insertParagraph" && event.inputType !== "insertLineBreak") return;
      event.preventDefault();
      enter();
    });
    // Once the keyboard is up it covers the lower half of the screen, so the
    // field is brought into what is left of it.
    field.onfocus = () => setTimeout(() => showField(field), 300);
  }
  // A typing question wants the keyboard without a second tap.
  if (fields.length) queueMicrotask(() => fields[0].focus({ preventScroll: true }));

  const screen = el("div", { class: "run" },
    el("header", { class: "run-top" },
      el("button", { class: "tool-round tool-round--solid", type: "button",
                     "aria-label": t.leaveExercise, onclick: onLeave }, icon("close", 17)),
      steps(bar, retry ? t.retryOf(retry.at, retry.of) : t.answeredOf(answered, items.length)),
      el("span", { class: "run-count" },
        retry ? `${retry.at}/${retry.of}` : `${answered}/${items.length}`)),

    // Which exercise this is. In a mixed day's round it changes from question
    // to question, and that is the point: it says what kind of thing is asked.
    el("div", { class: "run-head" },
      // Said on every question of the second part, so a question seen before
      // is never taken for a mistake in the round.
      retry ? el("div", { class: "run-retry" },
        el("span", { class: "run-retry-mark" }, icon("repeat", 18)),
        el("div", {},
          el("p", { class: "run-retry-title" }, t.tryAgain),
          el("p", { class: "run-retry-which" }, t.retryWhich(retry.at, retry.of)))) : null,
      el("p", { class: "run-title" }, exercise.shortTitle || exercise.title),
      el("p", { class: "run-instruction" }, exercise.instruction)),

    middle,

    el("div", { class: "run-foot" }, tools, action));

  if (result && countdownMs != null) {
    const stop = countdown(action, countdownMs, onNext);
    // Scrolling is caught by the touch or wheel that starts it, never by the
    // scroll event: the verdict scrolls itself into view.
    const kinds = ["pointerdown", "wheel", "keydown"];
    const hold = event => {
      if (action.contains(event.target)) return;
      stop();
      onStopCountdown();
      for (const kind of kinds) screen.removeEventListener(kind, hold, true);
    };
    for (const kind of kinds) screen.addEventListener(kind, hold, true);
  }
  return screen;
}

/**
 * "Ich habe eine Frage" — a note to self, kept with the lesson.
 *
 * It is deliberately not sent anywhere and not answered: writing down what is
 * unclear is worth something on its own, and the note is waiting on the lesson
 * page when there is someone to ask.
 */
/**
 * The sheet for writing a question down, over the task it is about. Opened
 * from Meine Fragen it holds the question already written, to change or to
 * delete; from a round it starts empty.
 */
export function askSheet({ item, behind = item?.text ?? "", text = "", onSave, onClose, onDelete = null }) {
  const field = el("textarea", { class: "ask-field", rows: "4",
                                 placeholder: t.askPlaceholder, "aria-label": t.askTitle });
  field.value = text;
  const unchanged = () => field.value.trim() === "" || field.value.trim() === text.trim();
  const save = el("button", { class: "button button--wide button--primary", type: "button",
                              onclick: () => onSave(field.value.trim()) },
    text ? t.saveChange : t.saveQuestion);
  save.disabled = unchanged();
  field.oninput = () => { save.disabled = unchanged(); };
  queueMicrotask(() => field.focus({ preventScroll: true }));

  return el("div", { class: "sheet-screen" },
    el("div", { class: "sheet-behind", "aria-hidden": "true" },
      el("p", { class: "behind-question" }, behind)),
    el("section", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": t.askTitle,
                    onkeydown: event => { if (event.key === "Escape") onClose(); } },
      el("div", { class: "sheet-grip" }, el("span", {})),
      el("div", { class: "sheet-head" },
        el("div", { class: "sheet-head-text" }, el("h2", {}, t.askTitle)),
        el("button", { class: "icon-button", type: "button", "aria-label": t.close,
                       onclick: onClose }, icon("close", 17))),
      el("div", { class: "sheet-body" },
        el("p", { class: "muted" }, text ? t.editHint : t.askHint),
        field),
      el("div", { class: `sheet-foot${onDelete ? " sheet-foot--two" : ""}` },
        onDelete
          ? el("button", { class: "button button--wide", type: "button", onclick: onDelete },
              t.deleteQuestion)
          : null,
        save)));
}
