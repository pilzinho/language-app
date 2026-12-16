// Checks the parts that never draw anything: the scheduler, the stored state
// and the derived numbers. Run before committing a change to any of them.
//   node tools/test-core.mjs

import { INTERVALS, SETTLED, DAILY_MAX, DAILY_GOAL, TOP_LEVEL, blank, answer, isDue, hasOpenMistake,
         isSettled, drawRound, addDays, daysBetween, reachesTop } from "../app/scheduler.js";
import { empty, clean, startDay, scoreAnswer, logDay, editQuestion, toggleReminder, payExtra, hasExtra, VERSION,
         EXTRA_ROUND, EXTRA_TOP, EXTRA_GOAL } from "../app/state.js";
import { exerciseStatus, lessonStatus, dayRound, badgeFor, markKey, markedItems, chapterMarkKey,
         markedChapters } from "../app/progress.js";
import { retryLater, finish, roundExtraId } from "../app/run.js";
import { streakOf } from "../app/streak.js";

// The log alone, so no jokers: what they do to a streak is in test-streak.mjs.
const currentStreak = (log, today) => streakOf({ log }, today).current;
const longestStreak = log => streakOf({ log }, "2026-12-31").longest;

let failed = 0, ran = 0;
const is = (got, want, what) => {
  ran += 1;
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) { failed += 1; console.error(`  ${what}\n    got  ${a}\n    want ${b}`); }
};
const ok = (cond, what) => is(!!cond, true, what);

const TODAY = "2026-11-29";

// --- dates ------------------------------------------------------------------
is(addDays(TODAY, 3), "2026-12-02", "addDays crosses the month");
is(addDays("2026-12-31", 1), "2027-01-01", "addDays crosses the year");
is(daysBetween("2026-11-29", "2026-12-02"), 3, "daysBetween");

// --- answering --------------------------------------------------------------
let r = blank();
r = answer(r, true, TODAY);
is(r.level, 1, "first correct answer reaches level 1");
is(r.dueAt, addDays(TODAY, 1), "a first right answer waits until tomorrow, never the same day");
const DAY2 = addDays(TODAY, 1);
r = answer(r, true, DAY2);
is(r.level, 2, "second correct answer, a day later, reaches level 2");
is(r.dueAt, addDays(DAY2, INTERVALS[2]), "the second step waits two days");

r = answer(r, false, DAY2);
is(r.level, 1, "a mistake drops to level 1, not one step down");
is(r.wrong, 1, "the mistake is counted");
ok(hasOpenMistake(r), "a mistake below the settled level stays open");

for (let i = 1; i <= 4; i += 1) r = answer(r, true, addDays(DAY2, i));
ok(isSettled(r), `level ${r.level} counts as settled`);
ok(!hasOpenMistake(r), "once settled the mistake is no longer open");
is(r.wrong, 1, "the mistake is remembered even so");

let top = blank();
for (let i = 0; i < 20; i += 1) top = answer(top, true, addDays(TODAY, i * 40));
is(top.level, INTERVALS.length - 1, "the level stops at the top");

// --- a second answer on the same day moves nothing up ------------------------
// Twelve rounds of one exercise in one evening used to carry its questions to
// level 6, thirty days out. The same day can only hold a question back.
{
  let same = answer(blank(), true, TODAY);
  const first = { ...same };
  for (let i = 0; i < 11; i += 1) same = answer(same, true, TODAY);
  is(same.level, first.level, "right again on the same day: the level stays");
  is(same.dueAt, first.dueAt, "and so does the day it comes back");
  is(same.seen, 12, "but every answer is counted as seen");
  const slip = answer(same, false, TODAY);
  is(slip.level, 1, "a mistake on the same day still counts");
  is(slip.wrong, 1, "and is counted as one");
  is(answer(slip, true, TODAY).level, 1, "and right again that day does not undo it");
  is(answer(first, true, DAY2).level, 2, "the next day moves it up as usual");
}

// --- due --------------------------------------------------------------------
ok(!isDue(blank(), TODAY), "an unseen question is not due, it is new");
ok(isDue({ seen: 1, dueAt: TODAY }, TODAY), "due today counts as due");
ok(isDue({ seen: 1, dueAt: "2026-11-01" }, TODAY), "overdue counts as due");
ok(!isDue({ seen: 1, dueAt: "2026-12-24" }, TODAY), "not yet due");

// --- drawing a round --------------------------------------------------------
const items = ["a", "b", "c", "d", "e"].map(key => ({ key }));
const records = {
  a: { seen: 3, wrong: 0, level: 2, dueAt: "2026-11-20", lastAt: "2026-11-20" },
  b: { seen: 5, wrong: 4, level: 1, dueAt: "2026-11-28", lastAt: "2026-11-28" },
  c: { seen: 0 },
  d: { seen: 2, wrong: 0, level: 5, dueAt: "2026-12-20", lastAt: "2026-11-10" },
  e: { seen: 0 }
};
is(drawRound({ items, pick: 3, records, today: TODAY }).map(i => i.key), ["b", "a", "c"],
   "due first and the worst of them first, then something new");
is(drawRound({ items, pick: 4, records, today: TODAY, allowNew: false }).map(i => i.key),
   ["b", "a", "d"], "without new questions the round falls back to the longest unseen");
is(drawRound({ items: [], pick: 5, records, today: TODAY }), [], "an empty pool draws nothing");
{
  // Ties are ties: the same records draw the same round, whatever order the
  // items arrive in. A comparator that never answers "equal" cannot promise it.
  const tied = ["k3", "k1", "k2", "k5", "k4"].map(key => ({ key }));
  const same = Object.fromEntries(tied.map(({ key }) =>
    [key, { seen: 2, wrong: 1, level: 1, dueAt: "2026-11-20", lastAt: "2026-11-19" }]));
  const one = drawRound({ items: tied, pick: 3, records: same, today: TODAY }).map(i => i.key);
  const other = drawRound({ items: [...tied].reverse(), pick: 3, records: same, today: TODAY }).map(i => i.key);
  is(one, ["k1", "k2", "k3"], "tied questions are drawn in key order");
  is(other, one, "whatever order they arrive in");
}

// --- points -----------------------------------------------------------------
let s = empty();
is(scoreAnswer(s, "a", true, TODAY), 10, "a correct answer pays");
is(scoreAnswer(s, "a", true, TODAY), 0, "the same question pays once a day");
is(scoreAnswer(s, "b", false, TODAY), 0, "a wrong answer pays nothing");
is(s.day.answered, 3, "every answer is counted");
is(s.day.right, 2, "the right ones are counted apart");
is(scoreAnswer(s, "a", true, "2026-11-30"), 10, "the next day it pays again");
is(s.day.answered, 1, "the day rolls over");

let rich = empty();
for (let i = 0; i < 200; i += 1) scoreAnswer(rich, "q" + i, true, TODAY);
is(rich.day.points, DAILY_MAX, "the day stops paying at the cap");

// --- streak -----------------------------------------------------------------
// The streak is read from the log: days on which the goal was reached.
const reachGoal = (state, day, from = 0) => {
  for (let i = 0; i < 15; i += 1) scoreAnswer(state, `goal-${from + i}`, true, day);
};
let st = empty();
reachGoal(st, "2026-11-27");
reachGoal(st, "2026-11-28");
reachGoal(st, "2026-11-28", 100);
is(currentStreak(st.log, "2026-11-28"), 2, "twice on one day does not count twice");
reachGoal(st, "2026-11-29");
is(currentStreak(st.log, "2026-11-29"), 3, "consecutive days add up");
is(currentStreak(st.log, "2026-11-30"), 3, "today is still open: yesterday's streak stands");
is(currentStreak(st.log, "2026-12-01"), 0, "a day without the goal ends it, even before anything is done");
reachGoal(st, "2026-12-02");
is(currentStreak(st.log, "2026-12-02"), 1, "a gap starts over");
is(longestStreak(st.log), 3, "and the longest run is still known");
{
  let short = empty();
  for (let i = 0; i < 14; i += 1) scoreAnswer(short, `s${i}`, true, TODAY);
  is(currentStreak(short.log, TODAY), 0, "practising without reaching the goal is not a streak");
  is(longestStreak(short.log), 0, "not on the history screen either");
}

// --- the round end celebrates the goal once ----------------------------------
{
  let g = empty();
  const lessonless = [];
  for (let i = 0; i < 10; i += 1) scoreAnswer(g, `r1-${i}`, true, TODAY);
  let end = finish(g, lessonless, TODAY, { earned: 100 });
  ok(!end.reached && !end.reachedNow, "a hundred points: not there yet");
  for (let i = 0; i < 10; i += 1) scoreAnswer(g, `r2-${i}`, true, TODAY);
  end = finish(g, lessonless, TODAY, { earned: 100 });
  ok(end.reached && end.reachedNow, "the round that crosses the line reaches the goal");
  is(end.streak, 1, "and starts the streak");
  for (let i = 0; i < 10; i += 1) scoreAnswer(g, `r3-${i}`, false, TODAY);
  end = finish(g, lessonless, TODAY, { earned: 0 });
  ok(end.reached && !end.reachedNow, "a later round, nought out of ten, does not reach it again");
}

// --- a second try pays half -------------------------------------------------
{
  let retry = empty();
  is(scoreAnswer(retry, "x", true, TODAY, { firstTry: false }), 5, "right on the second try: five points");
  is(scoreAnswer(retry, "x", true, TODAY), 0, "and the question has paid for the day");
  is(scoreAnswer(retry, "y", true, TODAY), 10, "right the first time: ten");
}

// --- the daily log ----------------------------------------------------------
let logged = empty();
scoreAnswer(logged, "x", true, TODAY);
logDay(logged, { lessonId: "3083", badge: "bronze" }, TODAY);
{
  const { answered, right, points, lessons, badges } = logged.log["2026-11"]["29"];
  is({ answered, right, points, lessons, badges },
     { answered: 1, right: 1, points: 10, lessons: ["3083"], badges: ["bronze"] },
     "the day is written to the log");
  is(logged.log["2026-11"]["29"].by[logged.device], { answered: 1, right: 1, points: 10 },
     "on this device's own line");
}
logDay(logged, { lessonId: "3083" }, TODAY);
is(logged.log["2026-11"]["29"].lessons, ["3083"], "the same lesson is not listed twice");

// --- cleaning ---------------------------------------------------------------
is(clean(null).version, VERSION, "nothing at all still gives a usable state");
is(clean({ questions: { a: { level: 99, seen: -3, wrong: "x" } } }).questions.a,
   { level: 6, seen: 0, wrong: 0, dueAt: null, lastAt: null }, "nonsense is clamped, not trusted");
is(clean({ points: "lots" }).points, 0, "a bad number becomes zero");
is(Object.keys(clean({ surprise: true })).includes("surprise"), false, "unknown fields are dropped");

// --- a lesson ---------------------------------------------------------------
const lesson = {
  id: "t", chapters: [{ id: "g1" }, { id: "g2" }],
  exercises: [
    { id: "u1", pick: 10, needs: ["g1"], items: Array.from({ length: 25 }, (_, i) => ({ key: `u1-${i}` })) },
    { id: "u2", pick: 10, needs: ["g2"], items: Array.from({ length: 20 }, (_, i) => ({ key: `u2-${i}` })) }
  ]
};

let p = empty();
is(lessonStatus(p, lesson, TODAY).percent, 0, "an untouched lesson stands at zero");
ok(!lessonStatus(p, lesson, TODAY).started, "and counts as not started");
ok(!exerciseStatus(p, lesson, lesson.exercises[0], TODAY).available,
   "an exercise whose chapter is unread serves no new questions");

p.chaptersRead["t:g1"] = TODAY;
ok(exerciseStatus(p, lesson, lesson.exercises[0], TODAY).available, "reading the chapter opens it");
is(lessonStatus(p, lesson, TODAY).nextChapter.id, "g2", "the next chapter is the first unread one");

// One settled question out of twenty-five must not read as a finished exercise.
p.questions["u1-0"] = { level: 6, seen: 1, wrong: 0, dueAt: "2027-01-01", lastAt: TODAY };
is(exerciseStatus(p, lesson, lesson.exercises[0], TODAY).share, 0.1,
   "the round size is the floor under the denominator");
// The lesson percentage counts questions, not exercises: one settled question
// out of forty-five is two percent, whatever the round size is. The round size
// is still the floor under a single exercise's share, just above.
is(lessonStatus(p, lesson, TODAY).percent, 2, "the lesson percentage counts questions");
is(lessonStatus(p, lesson, TODAY).totalItems, 45, "over every question in the lesson");
is(lessonStatus(p, lesson, TODAY).seenItems, 1, "one question has been met");
is(lessonStatus(p, lesson, TODAY).settledItems, 1, "and it has settled");

for (let i = 0; i < 10; i += 1)
  p.questions[`u1-${i}`] = { level: 5, seen: 1, wrong: 0, dueAt: "2027-01-01", lastAt: TODAY };
is(exerciseStatus(p, lesson, lesson.exercises[0], TODAY).share, 1, "ten settled of ten seen is full");
ok(exerciseStatus(p, lesson, lesson.exercises[0], TODAY).secure, "and the exercise counts as secure");

p.questions["u1-3"] = { level: 2, seen: 4, wrong: 2, dueAt: "2026-11-01", lastAt: "2026-11-01" };
ok(!exerciseStatus(p, lesson, lesson.exercises[0], TODAY).secure, "one open mistake takes that away");
is(exerciseStatus(p, lesson, lesson.exercises[0], TODAY).due, 1, "and the question is due again");

// --- nothing answered today is due again today ------------------------------
// The rule the counts on the home screen depend on: answering can only ever
// shrink the pile of what is waiting, never grow it.
for (const level of [0, 1, 2, 3, 4, 5, 6]) {
  for (const correct of [true, false]) {
    const before = { ...blank(), level, seen: level ? 2 : 0 };
    const after = answer(before, correct, TODAY);
    ok(!isDue(after, TODAY), `level ${level}, ${correct ? "right" : "wrong"}: not due again today`);
  }
}

// --- a missed question comes back inside the round, at its end ---------------
// The whole second part is played through in test-run.mjs.
is(retryLater([0, 1, 2, 3, 4], 0), [0, 1, 2, 3, 4, 0], "after every other question");
is(retryLater([0], 0), [0, 0], "a round of one still repeats once");

// --- the day's round --------------------------------------------------------
const round = dayRound(p, [lesson], TODAY);
is(round.due, 1, "the day's round finds the due question");
is(round.lessons, 1, "and knows which lesson it came from");
is(round.next.chapter.id, "g2", "and what reading would open up next");
is(round.next.opens, 1, "including how many exercises that frees");


// --- a saved day survives being read back -----------------------------------
// Every field a real save carries has to come back through clean(), or a
// learner loses their points on the next reload. This is a version-1 save, as
// the app wrote it before the log counted per device.
const saved = {
  version: 1,
  questions: { "u1-0": { level: 5, seen: 3, wrong: 0, dueAt: "2027-06-01", lastAt: "2026-11-20" } },
  chaptersRead: { "3083:g1": "2026-11-20" },
  reminders: { "3083:u2": { at: null }, "3083:u3": "2026-11-21" },
  myQuestions: [{ text: "Warum Dativ?", at: 1764000000000 }],
  points: 1240,
  streak: { days: 3, lastDay: TODAY },
  badges: { 3083: "bronze" },
  day: { date: TODAY, points: 40, answered: 4, right: 3, dueAtStart: 14 },
  scored: { "u1-0": TODAY },
  log: { "2026-11": { "29": { answered: 4, right: 3, points: 40, lessons: ["3083"], badges: [] },
                      "20": { answered: 9, right: 9, points: 90, lessons: ["3083"], badges: [] } } },
  settings: { name: "Sofia", accent: "teal" },
  updatedAt: 1764000000000
};
const back = clean(JSON.parse(JSON.stringify(saved)));
is(back.version, VERSION, "an old save is brought up to date");
is(back.points, 1240, "points survive a save and a load");
is(back.pointsBase, 1110, "what the log does not account for is kept as a base");
is(currentStreak(back.log, TODAY), 3, "the streak survives, as the days it stood for");
is(currentStreak(back.log, "2026-11-30"), 3, "and still stands the next morning");
is(Object.keys(back.chaptersRead).length, 1, "read chapters survive");
is(Object.keys(back.reminders).length, 2, "reminders survive");
is(back.reminders["3083:u3"].at, "2026-11-21", "with their date");
is(back.myQuestions.length, 1, "own questions survive");
ok(back.myQuestions[0].id, "and get an id to be told apart by");
{
  // Before 0.4.0's last change a question did not name its task; its id did.
  const older = clean({ myQuestions: [
    { id: "u1-tpk2-1765360000000", lessonId: "3083", where: "u1", text: "Warum?", at: 1765360000000 },
    { id: "q-5", lessonId: "3083", where: "u1", text: "Und?", at: 5 }] });
  const byId = (state, id) => state.myQuestions.find(x => x.id === id);
  is(byId(older, "u1-tpk2-1765360000000").itemKey, "u1-tpk2", "the task is read back out of an older id");
  is(byId(older, "q-5").itemKey, null, "and an id without one names none");
  is(byId(older, "u1-tpk2-1765360000000").changedAt, 1765360000000,
     "a question never changed was last changed when written");
  const edited = byId(editQuestion(clean(older), "u1-tpk2-1765360000000", "Warum hier?", 10), "u1-tpk2-1765360000000");
  is(edited.text, "Warum hier?", "a question can be reworded");
  ok(edited.changedAt > 1765360000000, "and its change is never older than the question");

  // Asked while reading: a chapter, no task, whatever the id looks like.
  const read = clean({ myQuestions: [
    { id: "chapter-g3-1765360000000", lessonId: "3083", chapterId: "g3", text: "Warum?", at: 1765360000000 }] });
  is([read.myQuestions[0].chapterId, read.myQuestions[0].itemKey], ["g3", null],
     "a question on a chapter keeps its chapter and names no task");
  is(byId(older, "u1-tpk2-1765360000000").chapterId, null, "and one from a round names no chapter");
}
is(back.badges["3083"], "bronze", "badges survive");
is(back.day.dueAtStart, 14, "the pile measured at the start of the day survives");
is(back.day.answered, 4, "and what has been answered since");
is(back.day.points, 40, "and what it paid");
is(Object.keys(back.scored).length, 1, "what already earned points survives");
is(back.log["2026-11"]["29"].right, 3, "and the day's line in the log");
is(back.log["2026-11"]["20"].points, 90, "and every other day in it");
is(Object.keys(back.questions).length, 1, "the questions themselves survive");
is(back.settings, { name: "Sofia", accent: "teal", avatar: "",
                   autoCheck: true, autoNext: "off", showEnglish: false,
                   nameAt: 0, accentAt: 0, avatarAt: 0, autoCheckAt: 0, autoNextAt: 0,
                   showEnglishAt: 0, group: "", groupAt: 0, welcomedAt: 0 },
   "and the settings, with no avatar yet and the default practice settings");

// A state written by the app must read back identically a second time.
const twice = clean(JSON.parse(JSON.stringify(back)));
is(JSON.stringify(twice), JSON.stringify(back), "cleaning an already clean state changes nothing");

// Answering after the upgrade adds to the old total rather than replacing it.
scoreAnswer(back, "u1-1", true, TODAY);
is(back.points, 1250, "a new answer adds to the old total");
is(back.day.points, 50, "and to the day");

// --- a badge is for the lesson, not for its first exercise -------------------
{
  const two = {
    id: "b", chapters: [],
    exercises: [
      { id: "e1", pick: 10, items: Array.from({ length: 30 }, (_, i) => ({ key: `e1-${i}` })) },
      { id: "e2", pick: 10, items: Array.from({ length: 4 }, (_, i) => ({ key: `e2-${i}` })) }
    ]
  };
  let b = empty();
  for (let i = 0; i < 30; i += 1) b.questions[`e1-${i}`] = { level: 2, seen: 1, wrong: 0, dueAt: null, lastAt: TODAY };
  is(badgeFor(b, two), null, "thirty right in one exercise of two: no badge yet");
  for (let i = 0; i < 4; i += 1) b.questions[`e2-${i}`] = { level: 2, seen: 1, wrong: 0, dueAt: null, lastAt: TODAY };
  is(badgeFor(b, two), "gold", "with every exercise practised, the share decides");
  b.badges.b = "gold";
  b.questions["e1-0"].wrong = 1; b.questions["e1-1"].wrong = 1;
  is(badgeFor(b, two), "silver", "a worse share would be silver");
  is(finish(b, [two], TODAY).badges.length, 0, "but a badge once won is not taken back");
  is(b.badges.b, "gold", "it stays gold");
}

// --- bookmarked chapters ----------------------------------------------------
{
  const lesson = {
    id: "L", chapters: [{ id: "g1", title: "Eins" }, { id: "g2", title: "Zwei" }, { id: "g3", title: "Drei" }],
    exercises: [{ id: "e1", items: [{ key: "g1" }, { key: "e1-1" }] }]
  };
  const s = empty();
  toggleReminder(s, chapterMarkKey("L", "g3"), 300);
  toggleReminder(s, chapterMarkKey("L", "g1"), 200);
  is(markedChapters(s, lesson).map(m => [m.chapter.id, m.index, m.at]), [["g1", 1, 200], ["g3", 3, 300]],
     "bookmarked chapters come in lesson order, with their number and time");
  is(markedItems(s, lesson).length, 0, "a chapter bookmark is no question bookmark, even where an item key looks like a chapter id");
  toggleReminder(s, markKey("L", "g1"), 400);
  is(markedChapters(s, lesson).length, 2, "and a question bookmark is no chapter bookmark");
  toggleReminder(s, chapterMarkKey("L", "g1"), 500);
  is(markedChapters(s, lesson).map(m => m.chapter.id), ["g3"], "taken off again");
  is(Object.keys(clean(JSON.parse(JSON.stringify(s))).reminders).length, 3, "chapter bookmarks survive a save");
}

// --- extra points and how often they pay -------------------------------------
{
  const lesson = { id: "x", chapters: [], exercises: [] };
  const fill = (s, n, day = TODAY) => { for (let i = 0; i < n; i += 1) scoreAnswer(s, `fill-${day}-${i}`, true, day); };
  const one = { kind: "exercise", lessonId: "3083", exerciseId: "u2", size: 10, clean: true };

  is(roundExtraId(one), "round:3083:u2", "an exercise round's mark names the exercise");
  is(roundExtraId({ kind: "due" }), "round:due", "the home screen's mixed round has one mark");
  is(roundExtraId({ kind: "due", lessonId: "3083" }), "round:due:3083", "a lesson's own review round has its own");
  is(roundExtraId({ kind: "single" }), null, "one saved question practised again: no round extra");
  is(roundExtraId({}), null, "a round of no stated kind: no round extra");
  is(roundExtraId({ kind: "marked" }), null, "bookmarked rounds never pay the round extra");

  let s = empty();
  fill(s, 10);
  let end = finish(s, [lesson], TODAY, { earned: 100, round: one });
  is(end.extras, [{ kind: "round", points: EXTRA_ROUND }], "a clean round of ten pays 25");
  is(s.day.points, 125, "and it is in the day");
  end = finish(s, [lesson], TODAY, { earned: 0, round: one });
  is(end.extras, [], "the same exercise again the same day: nothing");
  end = finish(s, [lesson], TODAY, { earned: 0, round: { ...one, exerciseId: "u3" } });
  is(end.extras.map(x => x.kind), ["round", "goal"], "another exercise pays, and the goal (150) is reached with it");
  is(s.day.points, 125 + EXTRA_ROUND + EXTRA_GOAL, "both extras are in the day");
  ok(end.reached && end.reachedNow, "the goal was reached by this round");
  end = finish(s, [lesson], TODAY, { earned: 0, round: { ...one, exerciseId: "u4" } });
  is(end.extras.map(x => x.kind), ["round"], "the goal pays once a day");
  ok(!end.reachedNow, "and is not cheered again");

  s = empty(); fill(s, 4);
  is(finish(s, [lesson], TODAY, { earned: 40, round: { ...one, size: 4 } }).extras, [], "fewer than five questions: no round extra");
  is(finish(s, [lesson], TODAY, { earned: 0, round: { ...one, clean: false } }).extras, [], "a round with a second try: no round extra");
  is(finish(s, [lesson], TODAY, { earned: 0, round: { kind: "marked", size: 10, clean: true } }).extras, [], "a bookmarked round: no round extra");
  is(finish(s, [lesson], TODAY).extras, [], "a round with nothing said about it pays nothing extra");

  s = empty(); fill(s, 5);
  const home = { kind: "due", size: 20, clean: true }, own = { kind: "due", lessonId: "3083", size: 8, clean: true };
  is(finish(s, [lesson], TODAY, { round: home }).extras.length, 1, "the home review round pays");
  is(finish(s, [lesson], TODAY, { round: home }).extras, [], "its second helping the same day does not");
  is(finish(s, [lesson], TODAY, { round: own }).extras.length, 1, "a lesson's review round pays on its own mark");

  // The goal reached in a round that was left before its end is paid at the next end.
  s = empty(); fill(s, 15);
  ok(!hasExtra(s, "goal", TODAY), "the goal extra is not paid per answer");
  end = finish(s, [lesson], TODAY, { earned: 0, round: { kind: "marked", size: 1, clean: true } });
  is(end.extras, [{ kind: "goal", points: EXTRA_GOAL }], "it is paid at the next round's end");
  ok(!end.reachedNow, "but that round did not reach it");

  // Top level: once per question, ever.
  let r = { level: TOP_LEVEL - 1, seen: 9, wrong: 0, dueAt: null, lastAt: "2026-10-01" };
  const up = answer(r, true, TODAY);
  ok(reachesTop(r, up), "the step onto the top level is seen");
  ok(!reachesTop(up, answer(up, true, addDays(TODAY, 40))), "staying on top is not reaching it");
  s = empty();
  is(payExtra(s, "top:k1", EXTRA_TOP, TODAY), EXTRA_TOP, "a question on the top level pays 20");
  is(payExtra(s, "top:k1", EXTRA_TOP, addDays(TODAY, 60)), 0, "and never again, even after falling and climbing back");
  is(payExtra(s, "top:k2", EXTRA_TOP, TODAY), EXTRA_TOP, "another question pays its own");
  is(payExtra(s, "nonsense", 99, TODAY), 0, "an unknown mark is refused");

  // The daily cap covers the extras.
  s = empty(); fill(s, DAILY_MAX / 10 - 1);
  is(payExtra(s, "goal", EXTRA_GOAL, TODAY), 10, "near the cap, an extra pays only up to it");
  is(s.day.points, DAILY_MAX, "the day stops at the cap");
  is(payExtra(s, "round:due", EXTRA_ROUND, TODAY), 0, "a full day pays no extra");
  ok(!hasExtra(s, "round:due", TODAY), "and leaves no mark used up for nothing");
  is(scoreAnswer(s, "late", true, TODAY), 0, "nor any answer");

  // Stored, cleaned and read back.
  s = empty(); fill(s, 5); payExtra(s, "round:due", EXTRA_ROUND, TODAY);
  const back = clean(JSON.parse(JSON.stringify(s)));
  is(back.day.points, 75, "extras survive a save and load");
  const forged = clean({ version: 2, log: { "2026-11": { "29": { by: {}, extras: { goal: 5000, "evil key": 30 } } } } });
  is(forged.log["2026-11"]["29"].extras, { goal: 50 }, "a forged extra is cut down, an unknown one dropped");
  ok(DAILY_GOAL === 150, "the goal is still 150");
}

// ----------------------------------------------------------------------------
if (failed) {
  console.error(`\n${failed} of ${ran} checks failed`);
  process.exit(1);
}
console.log(`core: ok — ${ran} checks`);
