// Two devices, one learner. These rules decide what survives, so each one is
// checked against the case that would otherwise lose work silently.

import { mergeStates } from "../app/merge.js";
import { empty, clean, scoreAnswer, toggleReminder, addQuestion, editQuestion, removeQuestion,
         setName, setAccent, setAvatar, setAutoCheck, setAutoNext, setShowEnglish, setWelcomed, setGroup, isReminded, liveQuestions,
         resetPoints, payExtra } from "../app/state.js";
import { streakOf } from "../app/streak.js";
import { DAILY_MAX, TOP_LEVEL, reachesTop } from "../app/scheduler.js";

// The log alone, so no jokers: what they do to a streak is in test-streak.mjs.
const currentStreak = (log, today) => streakOf({ log }, today).current;

let ran = 0, failed = 0;
const is = (got, want, what) => {
  ran += 1;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failed += 1;
    console.error(`  ✗ ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`);
  }
};
const ok = (v, what) => is(!!v, true, what);
const TODAY = "2026-11-30";
const q = (level, seen, wrong, lastAt, dueAt) => ({ level, seen, wrong, lastAt, dueAt });

/** A device of its own: a fresh state, cleaned, with a name for its counts. */
const device = (name, fields = {}) => clean({ ...empty(), device: name, updatedAt: 1000, ...fields });
/** A state as version 1 wrote it, before the counts were kept per device. */
const old = fields => ({ version: 1, updatedAt: 1000, ...fields });
const copy = state => JSON.parse(JSON.stringify(state));
const answerRight = (state, day, n, prefix) => {
  for (let i = 0; i < n; i += 1) scoreAnswer(state, `${prefix}-${i}`, true, day);
};

// --- a question is known as well as the later answer says --------------------
{
  const mine = device("dA", { questions: { a: q(2, 2, 0, "2026-11-28", "2026-11-30") } });
  const theirs = device("dB", { questions: { a: q(4, 4, 0, "2026-11-29", "2026-12-06") } });
  is(mergeStates(mine, theirs, TODAY).questions.a.level, 4, "the later answer decides the level");
  is(mergeStates(theirs, mine, TODAY).questions.a.level, 4, "and it decides it from either side");
}
{
  const mine = device("dA", { questions: { a: q(3, 5, 1, TODAY, "2026-12-03") } });
  const theirs = device("dB", { questions: { a: q(1, 2, 2, TODAY, "2026-12-01") } });
  const merged = mergeStates(mine, theirs, TODAY).questions.a;
  is(merged.seen, 5, "answered on the same day: the side that has seen it more");
  is(merged.wrong, 2, "but a mistake made on either device is still a mistake");
}
{
  const mine = device("dA", { questions: { a: q(1, 1, 0, TODAY, TODAY) } });
  const theirs = device("dB", { questions: { b: q(1, 1, 0, TODAY, TODAY) } });
  is(Object.keys(mergeStates(mine, theirs, TODAY).questions).sort(), ["a", "b"],
     "questions only one side knows about are kept");
}

// --- totals of one shared history are never added up -------------------------
{
  const mine = old({ points: 1240 });
  const theirs = old({ points: 900 });
  is(mergeStates(mine, theirs, TODAY).points, 1240, "old totals take the larger, never the sum");
  is(mergeStates(theirs, mine, TODAY).points, 1240, "from either side");
}

// --- two devices on the same day add up --------------------------------------
// Both start from the same synced copy at 1000 points. Each earns 50 that day
// without seeing the other. Both fifties are real work.
{
  const synced = clean(old({ points: 1000 }));
  const a = clean({ ...copy(synced), device: "dA" });
  const b = clean({ ...copy(synced), device: "dB" });
  answerRight(a, TODAY, 5, "a");
  answerRight(b, TODAY, 5, "b");
  const merged = mergeStates(a, b, TODAY);
  is(merged.points, 1100, "fifty here and fifty there make a hundred on top");
  is(merged.day.points, 100, "the day's tally holds both");
  is(merged.day.answered, 10, "and every answer");
  is(merged.log["2026-11"]["30"].points, 100, "so does the day in the log");
  is(mergeStates(b, a, TODAY).points, 1100, "whichever side is merged into which");

  // The merged copy goes back to both, and each carries on.
  const a2 = mergeStates(a, merged, TODAY);
  answerRight(a2, TODAY, 2, "a-later");
  const again = mergeStates(a2, mergeStates(b, merged, TODAY), TODAY);
  is(again.points, 1120, "a history both sides have seen is not counted twice");
  is(again.day.points, 120, "nor is the day");
}
{
  // Two devices together cannot pay more than one day's maximum.
  const a = device("dA"), b = device("dB");
  answerRight(a, TODAY, 60, "a");
  answerRight(b, TODAY, 60, "b");
  is(mergeStates(a, b, TODAY).day.points, DAILY_MAX, "the day is capped as a whole");
}

// --- a chapter read is read; the first time is the true one ------------------
{
  const mine = device("dA", { chaptersRead: { "3083:g1": "2026-11-20" } });
  const theirs = device("dB", { chaptersRead: { "3083:g1": "2026-11-12", "3083:g2": "2026-11-25" } });
  const merged = mergeStates(mine, theirs, TODAY).chaptersRead;
  is(merged["3083:g1"], "2026-11-12", "the earlier reading date wins");
  is(merged["3083:g2"], "2026-11-25", "and a chapter read only there is kept");
}

// --- badges only ever go up --------------------------------------------------
{
  const mine = device("dA", { badges: { 3083: "gold" } });
  const theirs = device("dB", { badges: { 3083: "bronze", 1032: "silver" } });
  const merged = mergeStates(mine, theirs, TODAY).badges;
  is(merged["3083"], "gold", "a better badge is never replaced by a worse one");
  is(merged["1032"], "silver", "and one earned only there is kept");
  is(mergeStates(theirs, mine, TODAY).badges["3083"], "gold", "from either side");
}

// --- the streak is read from both devices' days ------------------------------
// P reached the goal on the 29th (day nine of a streak) and on the 30th. Q
// last synced on the 29th and reaches the goal on 1 December. Together that
// is eleven days in a row, not the one day Q's copy knows about.
{
  const shared = clean(old({ streak: { days: 9, lastDay: "2026-11-29" } }));
  const p = clean({ ...copy(shared), device: "dP" });
  const qq = clean({ ...copy(shared), device: "dQ" });
  answerRight(p, "2026-11-30", 15, "p");
  answerRight(qq, "2026-12-01", 15, "q");
  is(currentStreak(qq.log, "2026-12-01"), 1, "on its own, Q's copy starts over");
  is(currentStreak(mergeStates(qq, p, "2026-12-01").log, "2026-12-01"), 11,
     "merged, the streak runs on across both devices");
  is(currentStreak(mergeStates(p, qq, "2026-12-01").log, "2026-12-01"), 11, "from either side");
}

// --- the day's tally only merges within the same day -------------------------
{
  const mine = device("dA"); answerRight(mine, TODAY, 4, "a");
  const theirs = device("dB"); answerRight(theirs, TODAY, 9, "b");
  mine.day.dueAtStart = 14; theirs.day.dueAtStart = 20;
  const merged = mergeStates(mine, theirs, TODAY).day;
  is(merged, { date: TODAY, points: 130, answered: 13, right: 13, dueAtStart: 20 },
     "same day: both devices' answers, and the pile as the earlier side measured it");
  const stale = device("dC"); answerRight(stale, "2026-11-20", 60, "c");
  is(mergeStates(mine, stale, TODAY).day.date, TODAY, "an old day never overwrites today");
  is(mergeStates(stale, theirs, TODAY).day.date, TODAY, "and today replaces an old one");
  is(mergeStates(stale, theirs, TODAY).day.points, 90, "with today's tally, not the old one");
}

// --- the log keeps every day either side knows -------------------------------
{
  const mine = old({ log: { "2026-11": { "28": { answered: 10, right: 9, points: 90, lessons: ["3083"], badges: [] } } } });
  const theirs = old({ log: {
    "2026-11": { "28": { answered: 4, right: 4, points: 40, lessons: ["1032"], badges: ["bronze"] },
                 "29": { answered: 7, right: 6, points: 70, lessons: ["3083"], badges: [] } },
    "2026-10": { "31": { answered: 3, right: 3, points: 30, lessons: [], badges: [] } } } });
  const log = mergeStates(mine, theirs, TODAY).log;
  is(log["2026-11"]["28"].answered, 10, "an old shared day keeps the fuller record");
  is(log["2026-11"]["28"].lessons.sort(), ["1032", "3083"], "lessons from both devices");
  is(log["2026-11"]["28"].badges, ["bronze"], "and a badge noted on only one");
  ok(log["2026-11"]["29"] && log["2026-10"]["31"], "days and months known to only one side survive");
}

// --- notes and flags: kept, and removed when removed -------------------------
{
  const mine = device("dA", { myQuestions: [{ id: "a", at: 2, text: "Warum Dativ?" }] });
  const theirs = device("dB", { myQuestions: [{ id: "b", at: 1, text: "Und hier?" }, { id: "a", at: 2, text: "Warum Dativ?" }] });
  is(mergeStates(mine, theirs, TODAY).myQuestions.map(x => x.id), ["b", "a"],
     "own questions are unioned by id and ordered oldest first");

  const flags = mergeStates(
    old({ reminders: { "3083:u1": { at: null } } }),
    old({ reminders: { "3083:u1": { at: "2026-12-05" }, "3083:u7": { at: null } } }), TODAY).reminders;
  is(flags["3083:u1"].at, "2026-12-05", "between two old flags, one with a date wins: it does something");
  ok(flags["3083:u7"], "and a flag set only there is kept");
}
{
  // Both devices hold the bookmark. One removes it; the other's copy must not
  // bring it back.
  const synced = device("dA");
  toggleReminder(synced, "3083:u7", 100);
  addQuestion(synced, { id: "n1", lessonId: "3083", where: "u7", text: "Warum?", at: 100 });
  const a = clean({ ...copy(synced), device: "dA" });
  const b = clean({ ...copy(synced), device: "dB" });
  toggleReminder(a, "3083:u7", 200);
  removeQuestion(a, "n1", 200);
  ok(!isReminded(a, "3083:u7"), "removed here");

  const merged = mergeStates(b, a, TODAY);
  ok(!isReminded(merged, "3083:u7"), "a removed bookmark stays removed after a merge");
  is(liveQuestions(merged).length, 0, "and so does a removed question");
  ok(!isReminded(mergeStates(a, b, TODAY), "3083:u7"), "from either side");
  is(merged.myQuestions[0].text, undefined, "the mark keeps no text");

  toggleReminder(b, "3083:u7", 300);   // removed on the other device too, later
  toggleReminder(b, "3083:u7", 400);   // and set again after that
  ok(isReminded(mergeStates(a, b, TODAY), "3083:u7"), "setting it again later is meant too");
}

{
  // A question reworded on one device, and on the other later still.
  const synced = device("dA");
  addQuestion(synced, { id: "u1-x-1765360000000", lessonId: "3083", where: "u1", itemKey: "u1-x",
                        text: "Warum?", at: 100 });
  const a = clean({ ...copy(synced), device: "dA" });
  const b = clean({ ...copy(synced), device: "dB" });
  editQuestion(a, "u1-x-1765360000000", "Warum Dativ?", 200);
  is(liveQuestions(mergeStates(b, a, TODAY))[0].text, "Warum Dativ?", "a reworded question travels");
  is(liveQuestions(mergeStates(a, b, TODAY))[0].text, "Warum Dativ?", "from either side");
  editQuestion(b, "u1-x-1765360000000", "Warum hier Dativ?", 300);
  is(liveQuestions(mergeStates(a, b, TODAY))[0].text, "Warum hier Dativ?", "the later wording stands");
  is(liveQuestions(mergeStates(b, a, TODAY))[0].text, "Warum hier Dativ?", "whichever side it is on");
  removeQuestion(a, "u1-x-1765360000000", 250);
  is(liveQuestions(mergeStates(a, b, TODAY)).length, 0, "a removal beats a later wording");
  is(liveQuestions(mergeStates(b, a, TODAY)).length, 0, "from either side");
}

// --- settings are a choice, so the newer choice is meant ---------------------
{
  const mine = device("dA");
  const theirs = device("dB");
  setAccent(mine, "teal", 500);
  setName(theirs, "Sofi", 600);
  is(setName(clean(copy(theirs)), "  ", 700).settings.name, "Sofi", "a name once given cannot be emptied");
  is(setName(clean({ version: 2 }), " Mia ", 700).settings.name, "Mia", "a first name is taken, trimmed");
  setName(mine, "Sofia", 100);
  // The other device answers after the colour was chosen here: its copy is
  // newer as a whole, but its colour is not.
  theirs.updatedAt = 9000;
  const merged = mergeStates(theirs, mine, TODAY).settings;
  is(merged.accent, "teal", "the colour chosen last, not the copy saved last");
  is(merged.name, "Sofi", "a rename travels to the other device");
  is(mergeStates(mine, theirs, TODAY).settings, merged, "from either side");

  const named = mergeStates(old({ settings: { name: "", accent: "violett" } }),
                            old({ settings: { name: "Sofia", accent: "violett" } }), TODAY).settings;
  is(named.name, "Sofia", "between old copies, a name typed anywhere beats an empty one");
}

// --- the avatar is a choice of its own, with its own time ---------------------
{
  const mine = device("dA");
  const theirs = device("dB");
  setAvatar(mine, "fox", 700);
  setAvatar(theirs, "owl", 800);
  // This device saved last, but the avatar was picked later on the other.
  mine.updatedAt = 9000;
  const merged = mergeStates(mine, theirs, TODAY);
  is(merged.settings.avatar, "owl", "the avatar picked last wins");
  is(merged.settings.avatarAt, 800, "and keeps the time it was picked");
  is(mergeStates(theirs, mine, TODAY).settings, merged.settings, "from either side");
  is(mergeStates(merged, theirs, TODAY), merged, "merging again changes nothing");
  is(mergeStates(merged, merged, TODAY), merged, "nor does merging with itself");

  // Picking an avatar does not drag an older colour or name along with it.
  setAccent(mine, "teal", 900);
  const both = mergeStates(mine, theirs, TODAY).settings;
  is([both.avatar, both.accent], ["owl", "teal"], "each setting travels on its own");

  // A copy from before avatars existed has none, and keeps none.
  is(clean(old({})).settings.avatar, "", "an old copy has no avatar");
  is(mergeStates(old({}), theirs, TODAY).settings.avatar, "owl", "and a real choice beats it");
  is(clean({ version: 2, settings: { avatar: "../../evil" } }).settings.avatar, "",
     "an unknown avatar is dropped");
  const before = clean({ version: 2, settings: { avatar: "girl-long-hair" } });   // an old app's default, never picked
  is(mergeStates(clean({ version: 2 }), before, TODAY).settings.avatar, "girl-long-hair",
     "a device without one takes the account's avatar, even one never picked");
  is(mergeStates(before, clean({ version: 2 }), TODAY).settings.avatar, "girl-long-hair", "whichever way round");
}

// --- the two practice settings travel like the others -----------------------
{
  const mine = device("dA");
  const theirs = device("dB");
  is([clean(old({})).settings.autoCheck, clean(old({})).settings.autoNext], [true, "off"],
     "an old copy gets checking on and moving on off");
  setAutoCheck(mine, false, 700);
  setAutoNext(theirs, 5, 800);
  setAutoNext(mine, "instant", 600);
  mine.updatedAt = 9000;
  const merged = mergeStates(mine, theirs, TODAY).settings;
  is([merged.autoCheck, merged.autoNext], [false, 5], "each newer choice wins on its own");
  is(mergeStates(theirs, mine, TODAY).settings, merged, "from either side");

  // Equally old and different: the same answer whichever side is merged into which.
  const a = old({ settings: { autoCheck: false, autoNext: "instant" } });
  const b = old({ settings: { autoCheck: true, autoNext: 10 } });
  is(mergeStates(a, b, TODAY).settings, mergeStates(b, a, TODAY).settings,
     "without times the result still does not depend on the order");
  is(clean({ version: 2, settings: { autoCheck: "yes", autoNext: 7 } }).settings.autoNext, "off",
     "an unknown duration falls back to off");
}

// --- the English meanings: off by default, and the newer choice travels ----
{
  is(clean(old({})).settings.showEnglish, false, "an old copy shows no English");
  is(clean({ version: 2, settings: { showEnglish: "yes" } }).settings.showEnglish, false,
     "anything but true counts as off");
  const mine = device("dA");
  const theirs = device("dB");
  setShowEnglish(theirs, true, 800);
  setShowEnglish(mine, false, 600);
  const merged = mergeStates(mine, theirs, TODAY).settings;
  is([merged.showEnglish, merged.showEnglishAt], [true, 800], "the newer choice wins");
  is(mergeStates(theirs, mine, TODAY).settings, merged, "from either side");
  const a = old({ settings: { showEnglish: true } });
  const b = old({ settings: { showEnglish: false } });
  is(mergeStates(a, b, TODAY).settings, mergeStates(b, a, TODAY).settings,
     "without times the result still does not depend on the order");
}

// --- the welcome screen, once seen anywhere, stays seen ----------------------
{
  is(clean(old({})).settings.welcomedAt, 0, "a copy from before the welcome screen has not seen it");
  const mine = device("dA");
  const theirs = device("dB");
  setWelcomed(theirs, 800);
  setWelcomed(theirs, 900);
  is(theirs.settings.welcomedAt, 800, "seeing it again keeps the first time");
  is(mergeStates(mine, theirs, TODAY).settings.welcomedAt, 800, "seen on the other device is seen here");
  is(mergeStates(theirs, mine, TODAY).settings.welcomedAt, 800, "from either side");
  setWelcomed(mine, 700);
  is(mergeStates(mine, theirs, TODAY).settings.welcomedAt, 700, "both seen: the earlier time");
  is(clean({ version: 2, settings: { welcomedAt: "soon" } }).settings.welcomedAt, 0, "nonsense counts as not seen");
}

// --- what comes from outside is cleaned before it is used -------------------
{
  const mine = device("dA", { questions: { a: q(2, 2, 0, "2026-11-28", "2026-11-30") } });
  const theirs = { version: 2, questions: { a: { level: 99, seen: -4, wrong: "x", lastAt: "2026-11-29" } },
                   surprise: { anything: true }, settings: { accent: "neon" } };
  const merged = mergeStates(mine, theirs, TODAY);
  is(merged.questions.a.level, 6, "a level out of range is clamped");
  is(merged.questions.a.seen, 0, "a negative count is not trusted");
  ok(!("surprise" in merged), "unknown fields do not get in");
  is(merged.settings.accent, "violett", "nor does an unknown colour");
  is(merged.device, "dA", "and this device keeps its own name");
}

// --- a reset of the points reaches the copy that has not seen it -------------
{
  const phone = device("dA", { questions: { a: q(2, 2, 0, "2026-11-08", "2026-11-10") },
                               chaptersRead: { "1032:g1": "2026-11-08" }, settings: { ...empty().settings, name: "Sofia" } });
  answerRight(phone, "2026-11-08", 20, "old");
  phone.best = { u1: 0.8 };
  phone.badges = { "1032": "bronze" };
  ok(phone.points > 0, "the phone has points before the reset");
  const at = new Date(2026, 10, 13, 14, 0).getTime();
  const cloud = resetPoints(clean(copy(phone)), at);
  is([cloud.points, cloud.log, cloud.best], [0, {}, {}], "the reset copy has no points, days or best rounds");
  answerRight(phone, "2026-11-13", 3, "later");           // practised after the reset, not yet synced
  for (const [m, what] of [[mergeStates(phone, cloud, TODAY), "phone into cloud"], [mergeStates(cloud, phone, TODAY), "cloud into phone"]]) {
    is(m.points, 30, `${what}: only the points from the reset's day on count`);
    is(Object.keys(m.log["2026-11"]), ["13"], `${what}: the days before the reset are gone`);
    is(m.best, {}, `${what}: the best rounds are gone`);
    is(m.resetAt, at, `${what}: the reset travels on`);
    is([m.settings.name, m.chaptersRead["1032:g1"], m.questions.a.level, m.badges["1032"]],
       ["Sofia", "2026-11-08", 2, "bronze"], `${what}: everything that is not points stays`);
    is(JSON.stringify(mergeStates(m, phone, TODAY)), JSON.stringify(m), `${what}: the old copy cannot bring the points back`);
  }
}

// --- a reset of the points takes the extra points with it -------------------
{
  const phone = device("dA", { questions: { a: q(TOP_LEVEL, 9, 0, "2026-11-08", "2026-12-08") } });
  answerRight(phone, "2026-11-08", 15, "old");
  payExtra(phone, "goal", 30, "2026-11-08");
  payExtra(phone, "top:a", 20, "2026-11-08");
  is(phone.points, 200, "before: 150 for the answers, 30 for the goal, 20 for the question at the top");
  const at = new Date(2026, 10, 13, 9, 0).getTime();
  const cloud = resetPoints(clean(copy(phone)), at);
  answerRight(phone, "2026-11-13", 3, "later");
  payExtra(phone, "round:due", 25, "2026-11-13");          // after the reset, not yet synced
  for (const [m, what] of [[mergeStates(phone, cloud, TODAY), "phone into cloud"], [mergeStates(cloud, phone, TODAY), "cloud into phone"]]) {
    is(m.points, 55, `${what}: the extras before the reset are gone, the one after it stays`);
    is(Object.keys(m.log["2026-11"]["13"].extras), ["round:due"], `${what}: only the later mark is left`);
    is(m.questions.a.level, TOP_LEVEL, `${what}: the question is still at the top`);
  }
  // The mark is gone, but the extra is paid for reaching the top, and a
  // question already there cannot reach it again: the reset pays nothing twice.
  is(reachesTop(phone.questions.a, { ...phone.questions.a }), false, "a question at the top does not reach it again");
}

// --- merging is safe to repeat ------------------------------------------------
{
  const mine = old({ points: 500, questions: { a: q(2, 2, 1, "2026-11-28", "2026-11-30") },
                     badges: { 3083: "silver" }, log: { "2026-11": { "28": { answered: 5, right: 4, points: 50, lessons: ["3083"], badges: [] } } } });
  const theirs = device("dB", { questions: { a: q(4, 6, 0, "2026-11-29", "2026-12-06"), b: q(1, 1, 0, TODAY, TODAY) },
                                badges: { 3083: "gold" } });
  answerRight(theirs, TODAY, 7, "b");
  const once = mergeStates(mine, theirs, TODAY);
  const twice = mergeStates(once, theirs, TODAY);
  is(JSON.stringify(twice), JSON.stringify(once), "merging the same thing again changes nothing");
}

// --- a group joined and left on two devices -----------------------------------
{
  const a = clean({ version: 2, device: "dA" }), b = clean({ version: 2, device: "dB" });
  setGroup(a, "abc def", 100);
  is(a.settings.group, "ABCDEF", "a typed code is stored as a code");
  is(mergeStates(b, a, TODAY).settings.group, "ABCDEF", "joining on one device joins the other");
  const left = mergeStates(b, a, TODAY);
  setGroup(left, "", 200);
  is(mergeStates(a, left, TODAY).settings.group, "", "leaving later wins over the older join");
  is(mergeStates(left, a, TODAY).settings.group, "", "whichever side is merged into which");
  setGroup(a, "GHJKMN", 300);
  is(mergeStates(left, a, TODAY).settings.group, "GHJKMN", "and joining again later wins over leaving");
  setGroup(a, "ABC0EF", 400);
  is(a.settings.group, "GHJKMN", "something that cannot be a code changes nothing");
  is(clean({ settings: { group: "<script>" } }).settings.group, "", "nor does one from storage");
}

// --- extras paid on two devices -----------------------------------------------
{
  const dayOf = (by, extras = {}) => ({ lessons: [], badges: [], by, extras });
  // Both offline on the same day, both reach the goal and finish a clean daily round.
  const a = clean({ version: 2, device: "dA", log: { "2026-11": { "28": dayOf({ dA: { answered: 15, right: 15, points: 150 } },
                                                                          { goal: 30, "round:due": 25 }) } } });
  const b = clean({ version: 2, device: "dB", log: { "2026-11": { "28": dayOf({ dB: { answered: 16, right: 16, points: 160 } },
                                                                          { goal: 30, "round:due": 25 }) } } });
  const m = mergeStates(a, b, TODAY);
  is(m.log["2026-11"]["28"].points, 150 + 160 + 30 + 25, "a goal and a round paid on both devices count once");
  is(mergeStates(m, a, TODAY).log["2026-11"]["28"].points, 365, "and merging again changes nothing");

  // The same question reaches the top on two devices, on different days.
  const c = clean({ version: 2, device: "dA", log: { "2026-11": { "20": dayOf({ dA: { answered: 5, right: 5, points: 50 } }, { "top:k": 20 }) } } });
  const d = clean({ version: 2, device: "dB", log: { "2026-11": { "22": dayOf({ dB: { answered: 5, right: 5, points: 50 } }, { "top:k": 20 }) } } });
  const cd = mergeStates(c, d, TODAY);
  is(cd.points, 50 + 50 + 20, "a top-level extra counts once, whichever device paid it");
  is(cd.log["2026-11"]["20"].points, 70, "on the earlier day");

  // The earlier day is full: counting it there would swallow it.
  const e = clean({ version: 2, device: "dA", log: { "2026-11": {
    "20": dayOf({ dA: { answered: 100, right: 100, points: DAILY_MAX } }, { "top:k": 20 }) } } });
  const f = clean({ version: 2, device: "dB", log: { "2026-11": {
    "20": dayOf({ dB: { answered: 0, right: 0, points: 0 } }),
    "22": dayOf({ dB: { answered: 5, right: 5, points: 50 } }, { "top:k": 20 }) } } });
  const ef = mergeStates(e, f, TODAY);
  is(ef.points, DAILY_MAX + 70, "it counts on the first day that had room, so no total goes down");
  ok(ef.points >= Math.max(e.points, f.points), "neither device's total is lowered");
  is(mergeStates(f, e, TODAY).points, ef.points, "whichever side is merged into which");
}

// --- the property that matters, on random pairs ------------------------------
// The cases above are the ones I thought of. This checks the promise itself
// against pairs I did not: whatever two states turn up, merging keeps every
// question either side knows, never lowers a total or a streak, never takes a
// badge away, never brings back what was removed, and gives the same answer
// whichever side is merged into which.
{
  let seed = 20261130;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = list => list[Math.floor(rnd() * list.length)];
  const day = () => `2026-11-${String(10 + Math.floor(rnd() * 20)).padStart(2, "0")}`;
  const DEVICES = ["dA", "dB", "dC"];
  const EXTRAS = [["goal", 30], ["round:due", 25], ["round:3083:u1", 25], ["top:u1-1", 20], ["top:u2-3", 20]];

  const someState = () => {
    const raw = rnd() < 0.3
      // a version-1 copy, totals and all
      ? { version: 1, points: Math.floor(rnd() * 5000),
          streak: { days: Math.floor(rnd() * 12), lastDay: day() } }
      : { version: 2, device: pick(DEVICES), pointsBase: Math.floor(rnd() * 2000) };
    raw.updatedAt = Math.floor(rnd() * 1e6);
    raw.questions = {};
    for (let i = 0; i < 12; i += 1) {
      if (rnd() < 0.6) {
        const key = `u${1 + Math.floor(rnd() * 3)}-${i}`;
        raw.questions[key] = q(Math.floor(rnd() * 7), 1 + Math.floor(rnd() * 6),
                               Math.floor(rnd() * 3), day(), day());
      }
    }
    raw.badges = rnd() < 0.7 ? { 3083: pick(["bronze", "silver", "gold"]) } : {};
    raw.log = { "2026-11": {} };
    for (let d = 0; d < 6; d += 1) {
      if (rnd() < 0.5) {
        const entry = { lessons: ["3083"], badges: [] };
        const tally = () => ({ answered: Math.floor(rnd() * 40), right: Math.floor(rnd() * 40),
                               points: Math.floor(rnd() * 300) });
        if (raw.version === 1) Object.assign(entry, tally());
        else {
          entry.by = Object.fromEntries(DEVICES.filter(() => rnd() < 0.5).map(dev => [dev, tally()]));
          entry.extras = Object.fromEntries(EXTRAS.filter(() => rnd() < 0.3).map(([id, p]) => [id, p]));
        }
        raw.log["2026-11"][String(10 + d)] = entry;
      }
    }
    if (raw.version === 2) {
      raw.jokersFrom = rnd() < 0.8 ? pick(["2026-11-09", "2026-11-16"]) : null;
      raw.weekGoals = {};
      for (const monday of ["2026-11-09", "2026-11-16", "2026-11-23"]) {
        if (rnd() < 0.4) raw.weekGoals[monday] = { days: 4 + Math.floor(rnd() * 4), at: Math.floor(rnd() * 3) };
      }
      raw.streakBadges = rnd() < 0.5 ? { [pick([7, 30, 100])]: day() } : {};
    }
    raw.reminders = {};
    raw.myQuestions = [];
    for (let i = 0; i < 4; i += 1) {
      if (rnd() < 0.5) {
        const at = Math.floor(rnd() * 1000);
        raw.reminders[`3083:u${i}`] = rnd() < 0.4 ? { at: null, changedAt: at, deletedAt: at }
                                                  : { at: null, changedAt: at, deletedAt: null };
      }
      if (rnd() < 0.5) {
        const changedAt = i + Math.floor(rnd() * 3);
        raw.myQuestions.push(rnd() < 0.3
          ? { id: `n${i}`, lessonId: "3083", at: i, deletedAt: 500 + i }
          : { id: `n${i}`, lessonId: "3083", where: "u1", text: `?${Math.floor(rnd() * 3)}`, at: i, changedAt });
      }
    }
    return clean(raw);
  };

  const RANK = ["bronze", "silver", "gold"];
  const removedIds = s => s.myQuestions.filter(x => x.deletedAt != null).map(x => x.id);
  const complain = what => { failed += 1; console.error(`  ✗ ${what}`); };
  let rounds = 0;
  for (let n = 0; n < 300; n += 1) {
    const a = someState(), b = someState();
    const m = mergeStates(a, b, TODAY);

    for (const key of new Set([...Object.keys(a.questions), ...Object.keys(b.questions)])) {
      if (!m.questions[key]) complain(`question ${key} lost`);
    }
    if (m.points < Math.max(a.points, b.points)) complain("points went down");
    if ((a.settings?.welcomedAt || b.settings?.welcomedAt) && !m.settings.welcomedAt) complain("welcome seen was forgotten");
    for (const at of ["2026-11-12", "2026-11-15", "2026-11-20", "2026-11-30"]) {
      if (currentStreak(m.log, at) < Math.max(currentStreak(a.log, at), currentStreak(b.log, at))) {
        complain(`streak on ${at} went down`);
      }
    }
    const bestBadge = Math.max(RANK.indexOf(a.badges["3083"]), RANK.indexOf(b.badges["3083"]));
    if (RANK.indexOf(m.badges["3083"]) !== bestBadge) complain("badge downgraded");
    for (const side of [a, b]) {
      for (const [days, on] of Object.entries(side.streakBadges)) {
        if (!(m.streakBadges[days] <= on)) complain(`streak badge ${days} lost or moved later`);
      }
      for (const monday of Object.keys(side.weekGoals)) if (!m.weekGoals[monday]) complain("a chosen goal was lost");
      if (side.jokersFrom && !(m.jokersFrom <= side.jokersFrom)) complain("the start of the jokers moved later");
    }
    for (const d of new Set([...Object.keys(a.log["2026-11"] ?? {}), ...Object.keys(b.log["2026-11"] ?? {})])) {
      if (!m.log["2026-11"][d]) complain(`logged day ${d} lost`);
      for (const side of [a, b]) {
        const e = side.log["2026-11"]?.[d];
        if (e && m.log["2026-11"][d].answered < e.answered) complain(`day ${d} lost answers`);
      }
    }
    // Every extra either side paid is still marked, and a top-level extra
    // counts on one day only, however many devices paid it.
    for (const side of [a, b]) {
      for (const [d, e] of Object.entries(side.log["2026-11"] ?? {})) {
        for (const id of Object.keys(e.extras ?? {})) {
          if (!(id in (m.log["2026-11"][d].extras ?? {}))) complain(`extra ${id} on ${d} lost`);
        }
      }
    }
    for (const id of ["top:u1-1", "top:u2-3"]) {
      const marked = Object.keys(m.log["2026-11"] ?? {}).filter(d => id in (m.log["2026-11"][d].extras ?? {})).sort();
      if (marked.length > 1) {
        const without = clean(JSON.parse(JSON.stringify(m)));
        for (const d of marked.slice(1)) delete without.log["2026-11"][d].extras[id];
        if (clean(without).points !== m.points) complain(`${id} paid more than once`);
      }
    }
    for (const id of [...removedIds(a), ...removedIds(b)]) {
      if (liveQuestions(m).some(x => x.id === id)) complain(`removed question ${id} came back`);
    }

    // Same result whichever way round, for everything that is not a tie-break.
    const flipped = mergeStates(b, a, TODAY);
    if (flipped.points !== m.points ||
        JSON.stringify(flipped.badges) !== JSON.stringify(m.badges) ||
        JSON.stringify(flipped.log) !== JSON.stringify(m.log) ||
        JSON.stringify(flipped.weekGoals) !== JSON.stringify(m.weekGoals) ||
        JSON.stringify(flipped.streakBadges) !== JSON.stringify(m.streakBadges) ||
        flipped.jokersFrom !== m.jokersFrom ||
        Object.keys(flipped.questions).length !== Object.keys(m.questions).length ||
        Object.keys(m.reminders).some(k => isReminded(m, k) !== isReminded(flipped, k)) ||
        JSON.stringify(liveQuestions(m)) !== JSON.stringify(liveQuestions(flipped))) {
      complain("merging the other way round gave something else");
    }
    // And again changes nothing.
    if (JSON.stringify(mergeStates(m, b, TODAY)) !== JSON.stringify(m)) complain("merging twice changed something");
    rounds += 1;
  }
  ran += rounds;
  console.log(`  ${rounds} random pairs checked: nothing lost, nothing lowered, nothing brought back`);
}

if (failed) { console.error(`\n${failed} of ${ran} checks failed`); process.exit(1); }
console.log(`merge: ok — ${ran} checks`);
