// Boot and routing. Holds the state, picks a view, puts it on the page.
// Views receive what they need and hand back a node; they never reach in here.

import { el, clear, icon, announce } from "./ui.js";
import { t } from "./text.js";
import { load, save, clean, startDay, rememberDue, markRead, isReminded, toggleReminder, liveQuestions,
         addQuestion, editQuestion, removeQuestion, setName, setAccent, setAvatar,
         setAutoCheck, setAutoNext, setShowEnglish, setWelcomed, setGroup, setWeekGoal,
         keepStreakBadges, localStore } from "./state.js";
import { rank, rival, publicEntry, publicName, readCode } from "./board.js";
import { dayOf, DAILY_GOAL } from "./scheduler.js";
import { solutionOf, modeOf, isComplete, checksItself } from "./answers.js";
import { dayRound, lessonStatus, hasRead, markKey, markedItems, chapterMarkKey, markedChapters } from "./progress.js";
import { loadAll } from "./lessons.js";
import { lessonList } from "./views/lesson-list.js";
import { lessonPage, questionList, markedList, askedAbout, questionLine } from "./views/lesson.js";
import { chapterList, chapterPage, chapterSheet, behindQuestion } from "./views/chapters.js";
import { exerciseList } from "./views/exercises.js";
import { runScreen, askSheet } from "./views/run.js";
import { roundDone } from "./views/round-done.js";
import { history } from "./views/history.js";
import { account, glossary, help, changes } from "./views/account.js";
import { welcome } from "./views/welcome.js";
import { boardPage, boardSheet } from "./views/leaderboard.js";
import * as cloud from "./firebase.js";
import { mergeStates } from "./merge.js";
import * as pwa from "./pwa.js";
import { monthOf } from "./history.js";
import { exerciseRound, dueRound, markedRound, singleRound, record, retryLater, retrying, retryCount, segments, finish,
         advanceDelay } from "./run.js";

const root = document.getElementById("app");

const app = {
  state: load(),
  lessons: [],
  filter: "all",
  run: null,       // the round in progress, or null
  // The history screen: whether the month is unfolded, which one it shows, what
  // was tapped ({ day } or { week }, null for today), and the word on jokers.
  history: { open: false, month: null, pick: null, jokerHelp: false },
  form: { email: "", password: "", busy: false, error: null, noEmail: false },
  // The group's public documents as last read, and when. Not part of the
  // state: it is other people's, and read again rather than kept.
  board: { code: null, members: null, at: 0, loading: false, offline: false },
  boardView: "week",
  boardOpened: false,
  groupForm: { code: "", busy: false, error: null },
};

/** Everything that changes the state goes through here, so saving is not forgotten. */
export function update(change, { redraw = true } = {}) {
  change(app.state);
  save(app.state);
  // Firebase gathers these up: a round of ten questions is one write.
  cloud.push();
  applyAccent();
  if (redraw) render();
}

const hashOf = () => location.hash.replace(/^#\/?/, "");

function route() {
  const hash = hashOf();
  const [name, ...rest] = hash.split("/").filter(Boolean);
  return { name: name ?? "", rest };
}

let shownRoute = null;

/** Signed out on a device whose progress belongs to an account: name and avatar are that account's. */
const profileLocked = () =>
  cloud.state.available === true && !cloud.state.user && localStore.owner() != null;

function render() {
  const { name, rest } = route();
  const before = whereWeWere();
  clear(root);
  // Scroll and focus are settled once, after whatever this route appends.
  queueMicrotask(() => keepOrResetScroll(before));

  // The welcome screen stands in for the home screen until it has been seen
  // once. Only there: a link into the app, or "Ich habe schon ein Konto",
  // still goes where it points.
  if (name === "" && !app.state.settings.welcomedAt) {
    root.append(welcome({
      state: app.state,
      profileLocked: profileLocked(),
      offerAccount: cloud.state.available !== false && !cloud.state.user,
      loggedOut: !cloud.state.user && localStore.hasAside(),
      onAvatar: id => update(state => setAvatar(state, id)),
      onStart: () => update(state => setWelcomed(state)),
      // Seen counts here too: whoever chose the account has met the app.
      onAccount: () => {
        location.hash = "#/account/signin";
        update(state => setWelcomed(state));
      }
    }));
    return;
  }

  if (name === "") {
    rememberDue(app.state, dayRound(app.state, app.lessons).due);
    save(app.state);
    loadBoard();
    root.append(home());
    return;
  }

  // The leaderboard as a sheet over the home screen.
  if (name === "board") {
    readBoardOnOpen();
    root.append(sheetOfBoard(home(), "#/"));
    return;
  }

  if (name === "account" && rest[0] === "board") {
    const page = () => boardPage({
      signedIn: !!cloud.state.user,
      hasName: !!publicName(app.state.settings.name),
      group: app.state.settings.group,
      form: app.groupForm,
      onCode: value => { app.groupForm.code = value; },
      onJoin: () => joinGroup(app.groupForm.code),
      onCreate: createGroup,
      onLeave: leaveGroup
    });
    if (rest[1] === "list" && app.state.settings.group) {
      readBoardOnOpen();
      root.append(sheetOfBoard(page(), "#/account/board"));
    } else {
      root.append(page());
    }
    return;
  }

  if (name === "account") {
    if (rest[0] === "glossary") { root.append(glossary()); return; }
    if (rest[0] === "help") { root.append(help()); return; }
    if (rest[0] === "changes") { root.append(changes()); return; }
    // From the welcome screen: the same screen, with the sign-in form ready.
    if (rest[0] === "signin") {
      requestAnimationFrame(() => {
        const field = root.querySelector(".signed-out input[type=email]");
        field?.scrollIntoView({ block: "center" });
        field?.focus({ preventScroll: true });
      });
    }
    root.append(account({
      state: app.state,
      lessons: app.lessons,
      cloud: cloud.state,
      form: app.form,
      // Signed out, the progress on this device still belongs to the account
      // that last synced it, and so do name, avatar and colour. Changing them
      // here would change that account, not the person about to sign in.
      profileLocked: profileLocked(),
      // No redraw: the field already shows the name, and the change fires as
      // the field loses focus, which is when a finger is already pressing the
      // next control. Redrawing then swaps that control out and the tap is lost.
      onName: value => update(state => setName(state, value), { redraw: false }),
      onAvatar: id => update(state => setAvatar(state, id)),
      onAccent: id => update(state => setAccent(state, id)),
      onAutoCheck: on => update(state => setAutoCheck(state, on)),
      onAutoNext: value => update(state => setAutoNext(state, value)),
      onShowEnglish: on => update(state => setShowEnglish(state, on)),
      onWeekGoal: days => update(state => setWeekGoal(state, days)),
      // Typing does not redraw: the caret would jump and the password field
      // would lose what is in it.
      // Except the switch for signing in without an email address, which
      // changes the field.
      // Turned on with the field empty, it suggests a user name from the first name.
      onForm: (patch, { redraw = false } = {}) => {
        Object.assign(app.form, patch);
        if (patch.noEmail && !app.form.email.trim()) app.form.email = cloud.suggestUserName(app.state.settings.name);
        if (redraw) render();
      },
      onSignUp: () => enter(cloud.signUp),
      onSignIn: () => enter(cloud.signIn, { signingIn: true }),
      onSignOut: async () => {
        if (!confirm(t.confirmSignOut)) return;
        await cloud.signOutNow();
        location.hash = "#/";
        render();
      },
      onUpdate: pwa.updateReady() ? pwa.applyUpdate : null,
      group: app.state.settings.group,
      onDelete: async () => {
        if (!confirm(t.confirmDelete)) return;
        await cloud.deleteAccount();
        render();
      }
    }));
    return;
  }

  if (name === "history") {
    const today = dayOf();
    const show = change => { Object.assign(app.history, change); render(); };
    root.append(history({
      state: app.state, today, ...app.history, month: app.history.month ?? monthOf(today),
      // Folding either way starts from today again: what was tapped in another
      // month has no place in this week.
      onToggle: () => show({ open: !app.history.open, month: null, pick: null }),
      onMonth: month => show({ month, pick: null }),
      onPick: pick => show({ pick }),
      onJokerHelp: () => show({ jokerHelp: !app.history.jokerHelp })
    }));
    return;
  }

  if (name === "done") {
    const last = app.lastRound;
    if (!last) { location.hash = "#/"; return; }
    const next = last.lesson ? nextExerciseAfter(last.lesson, last.exercise) : null;
    // A repeat round serves twenty at a time. That is a helping, not a limit
    // on the day: if more are waiting, going on is the obvious next step and
    // the screen offers it rather than sending the learner back to count.
    const dueLeft = dayRound(app.state, app.lessons).due;
    const cameFromDaily = last.again === "#/round";

    // After the day's round with more waiting, the two ways out are plainly
    // back (home, where the round began) and on (the next helping). After an
    // exercise, "back" would be ambiguous, so the labels say where they go.
    const moreOfTheSame = cameFromDaily && dueLeft > 0;
    // A round started from a list — all the bookmarks, or one task that won
    // something — ends with the way back to that list.
    if (last.after) {
      root.append(roundDone({ round: last, again: last.again, againLabel: t.again,
                              onwards: last.after.href, onwardsLabel: last.after.label }));
      return;
    }
    root.append(roundDone({
      round: last,
      again: moreOfTheSame ? "#/" : last.again,
      againLabel: moreOfTheSame ? t.back : t.again,
      onwards: dueLeft > 0 ? "#/round" : next ? `#/lesson/${last.lesson.id}/run/${next.id}` : "#/",
      onwardsLabel: moreOfTheSame ? t.next
        : dueLeft > 0 ? t.keepRepeating
          : next ? t.nextExercise : t.backToLessons
    }));
    return;
  }

  if (name === "round") {
    startRun(() => dueRound(app.state, app.lessons), "#/", { kind: "due" });
    root.append(runView());
    return;
  }

  if (name === "lesson" && rest.length >= 1) {
    const lesson = app.lessons.find(l => String(l.id) === rest[0]);
    const node = lesson && lessonRoute(lesson, rest.slice(1));
    if (node) { root.append(node); return; }
  }

  root.append(notBuiltYet(hashOf()));
}

/** Everything under #/lesson/<id>/… . Returns null when nothing matches. */
function lessonRoute(lesson, rest) {
  const [part, arg, sub] = rest;
  const status = () => lessonStatus(app.state, lesson);

  if (rest.length === 0) {
    return lessonPage({
      lesson,
      status: status(),
      myQuestions: liveQuestions(app.state).filter(q => String(q.lessonId) === String(lesson.id)).length,
      marked: markedItems(app.state, lesson).length + markedChapters(app.state, lesson).length
    });
  }

  // A bookmarked chapter, opened from Vorgemerkt: read it again, and back.
  if (part === "marked" && arg === "chapter" && sub) {
    const list = `#/lesson/${lesson.id}/marked`;
    const chapter = lesson.chapters.find(c => c.id === decodeURIComponent(sub));
    if (!chapter) return null;
    return chapterScreen(lesson, chapter, {
      here: `${list}/chapter/${encodeURIComponent(chapter.id)}`, asking: rest[3] === "ask",
      backHref: list, backLabel: t.markedSection,
      action: { label: t.backToMarked, run: () => { location.hash = list; } }
    });
  }

  if (part === "marked" && arg === "run") {
    const list = `#/lesson/${lesson.id}/marked`;
    startRun(() => markedRound(app.state, lesson), list,
             { mixed: true, kind: "marked", after: { href: list, label: t.backToMarked } });
    return runView();
  }

  if (part === "marked" && arg && sub === "run") {
    const list = `#/lesson/${lesson.id}/marked`;
    const found = markedItems(app.state, lesson).find(({ item }) => item.key === decodeURIComponent(arg));
    if (!found) { location.replace(list); return el("div"); }
    startRun(() => singleRound(lesson, found.exercise, found.item), list,
             { mixed: true, kind: "marked", after: { href: list, label: t.backToMarked, direct: true } });
    return runView();
  }

  if (part === "marked") {
    return markedList({
      lesson,
      marked: markedItems(app.state, lesson),
      chapters: markedChapters(app.state, lesson),
      onUnmark: item => {
        update(state => toggleReminder(state, markKey(lesson.id, item.key)));
        render();
      },
      onUnmarkChapter: chapter => {
        update(state => toggleReminder(state, chapterMarkKey(lesson.id, chapter.id)));
      }
    });
  }

  if (part === "questions" && arg) {
    const id = decodeURIComponent(arg);
    const question = liveQuestions(app.state).find(q => q.id === id);
    const list = `#/lesson/${lesson.id}/questions`;
    // Gone on another device, or deleted a moment ago: the list says what is left.
    if (!question) { location.replace(list); return el("div"); }
    const { exercise, item, chapter } = askedAbout(lesson, question);

    // Asked while reading: the chapter again, and back to the list. Its
    // question mark opens this question, not whichever is newest.
    if (sub === "chapter") {
      if (!chapter) return null;
      return chapterScreen(lesson, chapter, {
        here: `${list}/${encodeURIComponent(id)}/chapter`, asking: rest[3] === "ask", asked: question,
        backHref: list, backLabel: t.myQuestions,
        action: { label: t.backToMyQuestions, run: () => { location.hash = list; } }
      });
    }

    if (sub === "run") {
      if (!item) return null;
      startRun(() => singleRound(lesson, exercise, item), list,
               { mixed: true, kind: "single", after: { href: list, label: t.backToMyQuestions, direct: true } });
      return runView();
    }

    return askSheet({
      item,
      behind: item ? questionLine(exercise, item) : chapter ? chapter.title : "",
      text: question.text,
      onClose: () => { location.hash = list; },
      onSave: text => {
        update(state => editQuestion(state, id, text));
        location.hash = list;
      },
      onDelete: () => {
        update(state => removeQuestion(state, id));
        location.hash = list;
      }
    });
  }

  if (part === "questions") {
    return questionList({
      lesson,
      questions: liveQuestions(app.state)
        .filter(q => String(q.lessonId) === String(lesson.id))
        .sort((a, b) => b.at - a.at)
    });
  }

  if (part === "chapters") return chapterList({ lesson, state: app.state });

  if (part === "exercises") {
    return exerciseList({ lesson, state: app.state, status: status(), hasRead });
  }

  if (part === "run") {
    const exercise = arg ? lesson.exercises.find(e => e.id === arg) : null;
    if (arg && !exercise) return null;
    startRun(
      () => exercise ? exerciseRound(app.state, lesson, exercise) : dueRound(app.state, [lesson]),
      `#/lesson/${lesson.id}/exercises`,
      exercise ? { kind: "exercise", lessonId: lesson.id, exerciseId: exercise.id } : { kind: "due", lessonId: lesson.id }
    );
    return runView();
  }

  if (part === "chapter" && arg) {
    const chapter = lesson.chapters.find(c => c.id === arg);
    if (!chapter) return null;
    const index = lesson.chapters.indexOf(chapter) + 1;
    const after = lesson.chapters[index] ?? null;
    const waiting = app.run && app.run.at < app.run.items.length ? app.run : null;
    if (waiting) {
      return chapterSheet({
        lesson, chapter,
        behind: behindQuestion(openTask(waiting.items[waiting.at])),
        closeHref: waiting.href,
        action: { label: t.backToQuestion, run: () => { location.hash = waiting.href; } }
      });
    }

    return chapterScreen(lesson, chapter, {
      here: `#/lesson/${lesson.id}/chapter/${chapter.id}`, asking: rest[2] === "ask",
      backHref: `#/lesson/${lesson.id}/chapters`,
      action: {
        label: t.understood,
        // Quieter, after the label: where the button goes next.
        note: after ? t.chapterNo(index + 1) : null,
        tick: true,
        // Always the next chapter in order, never the next unread one: the
        // button says where it goes, and a jump backwards would be a lie.
        run: () => {
          update(state => markRead(state, lesson.id, chapter.id));
          location.hash = after
            ? `#/lesson/${lesson.id}/chapter/${after.id}`
            : `#/lesson/${lesson.id}/chapters`;
        }
      }
    });
  }

  return null;
}

/**
 * Signing up and signing in differ by one call, so they share everything
 * else: the same two fields, the same busy flag, the same place for the
 * message when it fails.
 */
/**
 * What a failed sign-up or sign-in says, in words: Firebase's codes are for
 * the console (firebase.js logs them). Firebase does not say which of name
 * and password was wrong, nor whether the account exists; the older SDKs'
 * codes mean the same.
 */
function authErrorText(code, asName) {
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(code)) {
    return t.wrongSignIn(asName);
  }
  if (code === "auth/email-already-in-use") return asName ? t.userNameTaken : t.emailTaken;
  if (code === "auth/missing-password" || code === "auth/missing-email") {
    return asName ? t.needUserNameAndPassword : t.needEmailAndPassword;
  }
  return {
    "auth/weak-password": t.passwordTooShort,
    "auth/password-does-not-meet-requirements": t.passwordTooShort,
    "auth/invalid-email": t.emailInvalid,
    "auth/too-many-requests": t.tooManyTries,
    "auth/network-request-failed": t.groupOffline,
    "auth/user-disabled": t.accountDisabled
  }[code] ?? t.authFailed;
}

async function enter(call, { signingIn = false } = {}) {
  const { email, password, noEmail } = app.form;
  if (!email.trim() || !password) {
    app.form.error = noEmail ? t.needUserNameAndPassword : t.needEmailAndPassword;
    render();
    return;
  }
  // Without an @ it cannot be an address. Logging in, it is taken as the user
  // name it must be, switch or not; a new account is not guessed at, since it
  // may be an address typed wrong.
  const noAt = !email.includes("@");
  if (noAt && !noEmail && !signingIn) {
    app.form.error = t.notAnEmail;
    render();
    return;
  }
  const asName = noEmail || noAt;
  const address = cloud.signInAddress(email, asName);
  if (!address) {
    app.form.error = t.userNameInvalid;
    render();
    return;
  }
  app.form.busy = true;
  app.form.error = null;
  render();

  const done = await call(address, password);
  app.form.busy = false;
  if (done) {
    app.form = { email: "", password: "", busy: false, error: null, noEmail };
  } else {
    app.form.error = authErrorText(cloud.state.error?.message, asName);
  }
  render();
}

// --- the leaderboard ------------------------------------------------------------

/** The home screen, also drawn behind the leaderboard sheet. */
function home() {
  return lessonList({
    state: app.state,
    lessons: app.lessons,
    filter: app.filter,
    onFilter: id => { app.filter = id; render(); },
    updateReady: pwa.updateReady(),
    standing: homeStanding()
  });
}

/**
 * The rows of the leaderboard for one view. The learner's own row is made
 * from this device's state rather than read back: it is newer than what was
 * last written, and the screen should agree with the points just earned.
 */
function boardRows(view) {
  const { members, code } = app.board;
  const me = cloud.state.user?.uid;
  if (!members || code !== app.state.settings.group) return null;
  const own = publicEntry(app.state, dayOf());
  const list = members.filter(m => m.uid !== me);
  if (own && me) list.push({ ...own, uid: me });
  return rank(list, { view, today: dayOf() });
}

/** What the home screen says about the week: a place, that nobody has points yet, or nothing. */
function homeStanding() {
  if (!cloud.state.user || !app.state.settings.group) return null;
  const rows = boardRows("week");
  if (!rows?.length) return null;
  if (rows.every(r => r.value === 0)) return { nobody: true };
  const me = rows.find(r => r.uid === cloud.state.user.uid);
  return me ? { place: me.place, of: rows.length, rival: rival(rows, me.uid) } : null;
}

function sheetOfBoard(behind, closeHref) {
  return boardSheet({
    rows: boardRows(app.boardView),
    view: app.boardView,
    me: cloud.state.user?.uid,
    offline: app.board.offline,
    behind, closeHref,
    onView: id => { app.boardView = id; render(); }
  });
}

/**
 * The sheet reads the group afresh each time it is opened, but not on every
 * redraw: the read itself ends in a redraw, which would read again, forever.
 * Opening is a change of address, so the mark is cleared on each one.
 */
function readBoardOnOpen() {
  // Before sign-in is known nothing is read, and the next redraw tries again.
  if (!app.boardOpened) app.boardOpened = loadBoard({ force: true }) !== null;
}

/** How long the group's numbers are good for before the home screen reads them again. */
const BOARD_FRESH_MS = 60_000;

/**
 * Reads the group's public documents, unless that was done a moment ago.
 * Never waits on the screen: it redraws when the answer is in. Returns the
 * read, or null when there was nothing to read.
 */
function loadBoard({ force = false } = {}) {
  const code = app.state.settings.group;
  if (!cloud.state.user || !code || app.board.loading) return null;
  if (!force && app.board.code === code && Date.now() - app.board.at < BOARD_FRESH_MS) return null;
  return readBoard(code);
}

async function readBoard(code) {
  app.board.loading = true;
  const members = await cloud.groupMembers(code);
  app.board.loading = false;
  app.board.at = Date.now();
  if (members) Object.assign(app.board, { code, members, offline: false });
  else app.board.offline = true;
  redrawQuietly();
}

/**
 * Joins a group by a typed code. The order matters: the code is checked, then
 * kept in the state, then synced, which writes this learner's public document
 * — the rules only let a member read the group once their own document says
 * they are in it — and only then is the group read.
 */
async function joinGroup(typed, { checked = false } = {}) {
  const form = app.groupForm;
  const code = readCode(typed);
  if (!code) { form.error = t.codeInvalid; render(); return; }
  form.busy = true; form.error = null; render();
  const found = checked ? "ok" : await cloud.findGroup(code);
  if (found !== "ok") {
    form.busy = false;
    form.error = { invalid: t.codeInvalid, unknown: t.codeUnknown, offline: t.groupOffline }[found] ?? t.groupFailed;
    render();
    return;
  }
  update(state => setGroup(state, code));
  // The group is joined either way; without a sync the others do not see it
  // yet, and the list cannot be read until they can.
  const synced = await cloud.flush();
  app.groupForm = { code: "", busy: false, error: synced ? null : t.groupOffline };
  // Read for this code even if another read is still under way.
  if (synced) await readBoard(code);
  render();
}

async function createGroup() {
  app.groupForm.busy = true; app.groupForm.error = null; render();
  const code = await cloud.newGroup();
  if (!code) {
    app.groupForm.busy = false;
    app.groupForm.error = navigator.onLine === false ? t.groupOffline : t.groupFailed;
    render();
    return;
  }
  await joinGroup(code, { checked: true });
}

/** Leaves the group: out of the state first, so no sync writes the document back, then the document. */
async function leaveGroup() {
  if (!confirm(t.confirmLeave)) return;
  app.groupForm.busy = true; render();
  update(state => setGroup(state, ""));
  await cloud.unpublish();
  await cloud.flush();
  app.board = { code: null, members: null, at: 0, loading: false, offline: false };
  app.groupForm = { code: "", busy: false, error: null };
  render();
}

/** The next exercise a learner can actually do, or null at the end. */
function nextExerciseAfter(lesson, exercise) {
  const from = lesson.exercises.indexOf(exercise) + 1;
  return lesson.exercises.slice(from)
    .find(e => (e.needs ?? []).every(id => hasRead(app.state, lesson.id, id))) ?? null;
}

/** Opens a round unless one is already running for this very screen. */
function startRun(draw, back, { mixed = false, after = null, kind = null, lessonId = null, exerciseId = null } = {}) {
  // A round in progress survives a detour to a chapter and back, but opening
  // a different exercise has to start a different round.
  if (app.run && app.run.href === location.hash && app.run.at < app.run.queue.length) return;
  const items = draw();
  app.run = items.length
    ? {
        items,                                   // the questions, fixed
        queue: items.map((_, i) => i),           // the order to ask them in
        at: 0,
        attempts: new Map(),                     // index -> how often asked
        outcomes: new Map(),                     // index -> [right?, right?]
        response: null, result: null, earned: 0, top: 0, topCount: 0, right: 0,
        href: location.hash, back,
        // Which round-extra this round can earn (run.js, roundExtraId).
        round: { kind, lessonId, exerciseId },
        // A round of bookmarked questions may come from one exercise, but it
        // is not a round of that exercise: no best round, no "next exercise".
        mixed,
        // Where the end of the round leads on to, when it is not the usual.
        after
      }
    : null;
}

function runView() {
  if (app.asking) {
    const { lesson, exercise, item, question } = app.asking;
    const done = () => { app.asking = null; render(); };
    // A question already written on this task opens to be read, changed or
    // deleted; otherwise the sheet starts empty.
    return askSheet({
      item,
      behind: openTask({ exercise, item }),
      text: question?.text ?? "",
      onClose: done,
      onSave: text => {
        update(state => question
          ? editQuestion(state, question.id, text)
          : addQuestion(state, {
              id: `${item.key}-${Date.now()}`,
              lessonId: lesson.id, where: exercise.id, itemKey: item.key, text
            }));
        done();
      },
      onDelete: question
        ? () => { update(state => removeQuestion(state, question.id)); done(); }
        : null
    });
  }

  if (!app.run) return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/" }, icon("back", 16), t.lessons)),
    el("div", { class: "empty empty--page" }, el("p", {}, t.noRound)));

  const run = app.run;
  const index = run.queue[run.at];
  const { lesson, exercise, item } = run.items[index];
  const reminderKey = markKey(lesson.id, item.key);
  const asked = askedOn(lesson, item);

  const check = () => {
    const attempt = (run.attempts.get(index) ?? 0) + 1;
    run.attempts.set(index, attempt);
    update(state => {
      run.result = record(state, run.items[index], run.response, undefined,
                          { schedule: attempt === 1 });
      run.countdown = advanceDelay(state.settings, item, run.result);
      // Inside the update, which redraws: set afterwards, the bar lagged a step.
      run.outcomes.set(index, [...(run.outcomes.get(index) ?? []), run.result.correct]);
    });
    run.earned += run.result.earned;
    run.top += run.result.top;
    if (run.result.top) run.topCount += 1;
    if (run.result.correct && attempt === 1) run.right += 1;
    // The verdict appears on the screen; a screen reader is told as well.
    const { exercise: ex, item: it } = run.items[index];
    announce(run.result.correct ? t.right
      : `${t.wrong}. ${solutionOf(ex, it)}${ex.type === "build" ? (it.question ? "?" : ".") : ""}`);
  };
  const checksAlone = app.state.settings.autoCheck && checksItself(modeOf(exercise, item));

  return runScreen({
    run,
    bar: segments(run),
    retry: retrying(run) ? retryCount(run) : null,
    reminded: isReminded(app.state, reminderKey),
    asked: !!asked,
    autoCheck: app.state.settings.autoCheck,
    english: app.state.settings.showEnglish,
    // Kept on the round, so tapping an answer does not close it again.
    englishShown: run.english === index,
    onEnglish: open => { run.english = open ? index : null; },
    countdownMs: run.result ? run.countdown ?? null : null,
    // Touched while counting: the learner is still looking, so it waits for Weiter.
    onStopCountdown: () => { run.countdown = null; },
    onRespond: value => {
      // The finished answer is already on its way to being checked.
      if (run.checking) return;
      run.response = value;
      if (checksAlone && isComplete(exercise, item, value, run.items[index].cards)) {
        // A moment to see what was tapped before the verdict covers it.
        run.checking = true;
        const at = run.at;
        setTimeout(() => {
          run.checking = false;
          if (app.run === run && run.at === at && !run.result) check();
        }, AUTO_CHECK_MS);
      }
      render();
    },
    // Typed answers do not redraw: the caret would jump to the end.
    onType: value => { run.response = value; },
    onCheck: check,
    onNext: () => {
      // A miss comes back once, at the end of the round. After that the
      // question is done for today whatever happened, so nobody gets stuck.
      if (!run.result.correct && run.attempts.get(index) === 1) {
        run.queue = retryLater(run.queue, index);
      }

      run.countdown = null;
      if (run.at + 1 < run.queue.length) {
        run.at += 1; run.response = null; run.result = null;
        render();
        return;
      }
      const lessons = [...new Set(run.items.map(e => e.lesson))];
      const right = run.right;
      const total = run.items.length;
      const share = total ? right / total : 0;
      // One exercise can have a best round; a mixed round is not comparable
      // to anything, so it never claims one.
      const single = !run.mixed && new Set(run.items.map(e => e.exercise)).size === 1
        ? run.items[0].exercise : null;
      let isBest = false;

      update(state => {
        if (single && share > (state.best[single.id] ?? 0) && total > 1) {
          isBest = (state.best[single.id] ?? null) !== null;
          state.best[single.id] = share;
        }
        run.done = finish(state, lessons, undefined, {
          earned: run.earned + run.top,
          round: { ...run.round, size: total, clean: right === total }
        });
      });

      // One task practised from a list is not a round to sum up: straight
      // back to the list. Unless it won something — that still gets its screen.
      if (run.after?.direct && !run.done.badges.length && !run.done.reachedNow &&
          !run.done.streakBadge && !run.done.week) {
        app.run = null;
        location.hash = run.after.href;
        return;
      }

      app.lastRound = {
        right, total, isBest,
        // Everything the round paid, and the extras in it named one by one.
        earned: run.earned + run.top + run.done.extras.reduce((n, x) => n + x.points, 0),
        extras: [
          ...(run.top ? [{ kind: "top", points: run.top, count: run.topCount }] : []),
          ...run.done.extras
        ],
        // The day's own figures, so the goal can be shown as a distance rather
        // than a yes or no: "noch 30 Punkte" says what to do, "nicht erreicht"
        // only says you failed.
        dayPoints: app.state.day.points, dailyGoal: DAILY_GOAL,
        streak: run.done.streak, badges: run.done.badges,
        streakBadge: run.done.streakBadge, week: run.done.week,
        reachedGoal: run.done.reached, reachedGoalNow: run.done.reachedNow,
        again: run.href, lesson: single ? run.items[0].lesson : null, exercise: single,
        after: run.after
      };
      app.run = null;
      location.hash = "#/done";
    },
    onLeave: () => { const back = run.back; app.run = null; location.hash = back; },
    // The run stays open behind the sheet; closing it comes straight back.
    onBook: () => {
      const chapterId = (exercise.needs ?? [])[0] ?? lesson.chapters[0].id;
      location.hash = `#/lesson/${lesson.id}/chapter/${chapterId}`;
    },
    onRemind: () => update(state => toggleReminder(state, reminderKey)),
    onAsk: () => { app.asking = { lesson, exercise, item, question: askedOn(lesson, item) }; render(); }
  });
}

/**
 * The task as it shows behind a sheet during a round: blanks left open. The
 * lesson text carries its answers in braces, and a sentence to build is its
 * own answer, so neither may show through.
 */
function openTask({ exercise, item }) {
  return exercise.type === "build" ? "" : questionLine(exercise, item);
}

/** The newest of these questions, or null. */
const newest = list => list.reduce((found, q) => (!found || q.at > found.at ? q : found), null);

/** The newest question written on this task, if any. */
function askedOn(lesson, item) {
  return newest(liveQuestions(app.state)
    .filter(q => String(q.lessonId) === String(lesson.id) && q.itemKey === item.key));
}

/** The newest question written while reading this chapter, if any. */
/**
 * A chapter as a page, wherever it was opened from: the bookmark and the
 * question mark are always at the bottom, and only the big button and the way
 * back change. `here` is the page's own address; the question sheet opens at
 * `here/ask` and closes back to it, so the way back is kept. `asked` is the
 * question the mark opens, by default the newest one on the chapter.
 */
function chapterScreen(lesson, chapter, { here, asking, asked = askedOnChapter(lesson, chapter), ...page }) {
  // The question sheet over the chapter: a question already written on it
  // opens to be changed or deleted, otherwise the sheet starts empty.
  if (asking) {
    const done = () => { location.hash = here; };
    return askSheet({
      item: null,
      behind: chapter.title,
      text: asked?.text ?? "",
      onClose: done,
      onSave: text => {
        update(state => asked
          ? editQuestion(state, asked.id, text)
          : addQuestion(state, {
              id: `chapter-${chapter.id}-${Date.now()}`,
              lessonId: lesson.id, chapterId: chapter.id, text
            }));
        done();
      },
      onDelete: asked
        ? () => { update(state => removeQuestion(state, asked.id)); done(); }
        : null
    });
  }

  const key = chapterMarkKey(lesson.id, chapter.id);
  return chapterPage({
    lesson, chapter, ...page,
    askHref: `${here}/ask`,
    asked: !!asked,
    marked: isReminded(app.state, key),
    onMark: () => update(state => toggleReminder(state, key))
  });
}

function askedOnChapter(lesson, chapter) {
  return newest(liveQuestions(app.state)
    .filter(q => String(q.lessonId) === String(lesson.id) && q.chapterId === chapter.id));
}

/** How long a finished answer stays visible before it checks itself. */
const AUTO_CHECK_MS = 400;

/** Honest placeholder: the screens arrive one at a time. */
function notBuiltYet(name) {
  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/" }, icon("back", 16), t.lessons)),
    el("div", { class: "empty empty--page" },
      el("p", {}, t.notBuiltYet(name))));
}

/** The chosen accent, on the root element, where tokens.css picks it up. */
function applyAccent() {
  document.documentElement.dataset.accent = app.state.settings.accent;
}

/**
 * Firebase is started after the lessons, never before: it may be slow, it may
 * be blocked, and nothing on the screen waits for it.
 */
function connect() {
  cloud.onChange(() => { if (route().name === "account") render(); });
  cloud.start({
    readLocal: () => app.state,
    adopt,
    onUser: () => redrawQuietly()
  }).catch(error => console.warn("Firebase not available:", error));

  // The last answers of a session go up as the page closes. pagehide fires
  // where unload does not, which on a phone is most of the time. Coming back
  // to the foreground, or back online, reads what other devices did since —
  // or, for an app that was opened without a network, starts Firebase now.
  const wake = () => cloud.wake().catch(error => console.warn("Firebase not available:", error));
  addEventListener("pagehide", () => cloud.flush());
  addEventListener("online", wake);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") cloud.flush();
    else wake();
  });
}

/**
 * Takes in a state that came back from the cloud. It already holds this
 * device's copy as it was when the sync began; merging it into the copy as it
 * is now keeps anything answered in the meantime. A different account's copy
 * replaces this one instead (the old one has been set aside for its owner).
 */
function adopt(incoming, { replace = false } = {}) {
  app.state = keepStreakBadges(startDay(replace ? clean(incoming) : mergeStates(app.state, incoming)));
  save(app.state);
  applyAccent();
  redrawQuietly();
}

/**
 * Something changed behind the screen: a new version is waiting, or another
 * device's progress came in. The current screen is redrawn so it shows at
 * once — except during a round, and while the learner is typing (a redraw
 * would take the caret out of the field). Those pick it up the next time
 * they are drawn.
 */
function redrawQuietly() {
  if (!app.lessons.length || inRound()) return;
  const typing = document.activeElement?.matches?.("input, textarea") &&
                 root.contains(document.activeElement);
  if (!typing) render();
}

/** A round's own screen, or a chapter opened from a question still waiting. */
function inRound() {
  const { name, rest } = route();
  if (name === "round") return true;
  if (name !== "lesson") return false;
  if (rest[1] === "run") return true;
  return rest[1] === "chapter" && !!app.run && app.run.at < app.run.items.length;
}

function boot() {
  applyAccent();
  // Before the lessons, not after: if a bad deploy breaks loading them, the
  // worker still has to be able to find the fixed version (or the kill file).
  pwa.start({ onReady: redrawQuietly });
  root.append(el("div", { class: "empty empty--page" }, t.loading));
  loadAll()
    .then(lessons => { app.lessons = lessons; render(); connect(); })
    .catch(error => {
      console.error(error);
      clear(root).append(el("div", { class: "empty empty--page" },
        el("p", {}, t.loadFailed),
        el("button", { class: "button", type: "button", onclick: () => location.reload() }, t.retry)));
    });
}

/** The scrolling boxes inside a screen, which a redraw would put back to the top. */
const SCROLLERS = ".run-middle, .sheet-body";
const FOCUSABLE = "a[href], button, input, textarea, select, summary, [tabindex], [contenteditable]";

/**
 * Notes, before a redraw, where the learner was: which screen, how far its
 * inner boxes were scrolled, and which control had the focus — by its
 * data-focus name where it has one, else by its place among the controls.
 */
function whereWeWere() {
  const active = document.activeElement;
  const inside = active && active !== document.body && root.contains(active);
  return {
    hash: location.hash,
    scrolls: [...root.querySelectorAll(SCROLLERS)].map(box => box.scrollTop),
    focus: inside
      ? { name: active.dataset.focus ?? null,
          index: [...root.querySelectorAll(FOCUSABLE)].indexOf(active) }
      : null
  };
}

/**
 * A new screen starts at the top. Without this the browser keeps the old
 * scroll position and the next chapter opens halfway down.
 *
 * A redraw of the same screen — switching a filter, answering a question —
 * keeps where the learner was, scroll and focus alike: every tap rebuilds the
 * screen, and without this a keyboard user would start again from the top
 * after each one.
 */
function keepOrResetScroll(before) {
  const here = location.hash;
  if (here !== shownRoute) {
    shownRoute = here;
    window.scrollTo(0, 0);
    for (const box of root.querySelectorAll(".sheet-body")) box.scrollTop = 0;
    return;
  }
  if (!before || before.hash !== here) return;
  root.querySelectorAll(SCROLLERS).forEach((box, i) => {
    if (before.scrolls[i] != null) box.scrollTop = before.scrolls[i];
  });
  // A view that moved the focus itself (a typing field) has the last word.
  const active = document.activeElement;
  if (!before.focus || (active && active !== document.body && root.contains(active))) return;
  const controls = [...root.querySelectorAll(FOCUSABLE)];
  const target = (before.focus.name &&
                  root.querySelector(`[data-focus="${CSS.escape(before.focus.name)}"]`)) ||
                 controls[Math.min(before.focus.index, controls.length - 1)];
  target?.focus({ preventScroll: true });
}

window.addEventListener("hashchange", () => {
  app.boardOpened = false;
  Object.assign(app.history, { month: null, pick: null, jokerHelp: false });
  render();
});
boot();
