// The leaderboard: weeks over month and year borders, points per day, the
// seven-day line for newcomers, shared places, and what leaves the device.

import { weekStart, weekTotals, totals, publicEntry, publicName, perDay, rank, standing, rival, shownStreak,
         newCode, readCode, CODE_ALPHABET } from "../app/board.js";
import { empty } from "../app/state.js";

let ran = 0, failed = 0;
const is = (got, want, what) => {
  ran += 1;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failed += 1;
    console.error(`  ✗ ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`);
  }
};

// --- weeks -----------------------------------------------------------------
is(weekStart("2026-12-07"), "2026-12-07", "a Monday is its own week's start");
is(weekStart("2026-12-13"), "2026-12-07", "Sunday belongs to the week before it");
is(weekStart("2026-12-10"), "2026-12-07", "a Thursday");
is(weekStart("2026-12-02"), "2026-11-30", "a week that starts in the month before");
is(weekStart("2027-01-01"), "2026-12-28", "a week that starts in the year before");
is(weekStart("2028-03-01"), "2028-02-28", "across a leap day");
is(weekStart("2026-03-29"), "2026-03-23", "the night the clocks go forward");
is(weekStart("2026-10-25"), "2026-10-19", "the night the clocks go back");

const day = (points, answered = points / 10) => ({ points, answered, right: answered });
const log = {
  "2026-12": { "27": day(100), "28": day(50), "31": day(20) },
  "2027-01": { "01": day(30), "03": day(40), "04": day(70) }
};
is(weekTotals(log, "2027-01-03"), { week: "2026-12-28", points: 140, answered: 14 },
   "a week over the turn of the year, the Sunday before not counted");
is(weekTotals(log, "2027-01-01"), { week: "2026-12-28", points: 100, answered: 10 },
   "days after today do not count");
is(weekTotals(log, "2027-01-04"), { week: "2027-01-04", points: 70, answered: 7 }, "a new week starts at zero");
is(weekTotals({}, "2027-01-04"), { week: "2027-01-04", points: 0, answered: 0 }, "no log");

is(totals(log), { points: 310, firstDay: "2026-12-27" }, "all points and the first day");
is(totals({ "2026-12": { "01": { points: 0, answered: 0 }, "02": day(10) } }),
   { points: 10, firstDay: "2026-12-02" }, "a day opened but not practised does not start the count");
is(totals({}), { points: 0, firstDay: null }, "no log, no first day");

// --- points per day ----------------------------------------------------------
is(perDay({ totalPoints: 700, firstDay: "2026-12-01" }, "2026-12-07"), 100,
   "seven calendar days, both ends counted");
is(perDay({ totalPoints: 700, firstDay: "2026-12-01" }, "2026-12-14"), 50,
   "days without practice count as days");
is(perDay({ totalPoints: 1000, firstDay: "2028-02-23" }, "2028-03-03"), 100, "a leap day is a day");
is(perDay({ totalPoints: 0, firstDay: null }, "2026-12-07"), 0, "never practised");
is(perDay({ totalPoints: 700, firstDay: "2026-12-07" }, "2026-12-07"), 100,
   "a first day divides by seven, so one long afternoon does not lead");
is(perDay({ totalPoints: 700, firstDay: "2026-12-04" }, "2026-12-07"), 100, "and so does the fourth");

// --- ranking ---------------------------------------------------------------
const today = "2026-12-10";
const member = (uid, name, extra) => ({ uid, name, avatar: "girl-long-hair", group: "ABCDEF",
  week: "2026-12-07", weekPoints: 0, weekAnswered: 0, totalPoints: 0, firstDay: "2026-11-01", streak: 0, ...extra });
const group = [
  member("a", "Mia", { weekPoints: 300 }),
  member("b", "Ben", { weekPoints: 450 }),
  member("c", "Lea", { weekPoints: 300 }),
  member("d", "Tom", { weekPoints: 900, week: "2026-11-30" }),
  member("e", "Ida", { weekPoints: 120 })
];
const week = rank(group, { view: "week", today });
is(week.map(r => [r.name, r.place, r.value]),
   [["Ben", 1, 450], ["Lea", 2, 300], ["Mia", 2, 300], ["Ida", 4, 120], ["Tom", 5, 0]],
   "a tie shares the place and skips the next; last week's points count as nothing");

const all = rank([
  member("a", "Mia", { totalPoints: 4000, firstDay: "2026-09-01" }),    // 101 days -> 39.6 -> 40
  member("b", "Ben", { totalPoints: 1000, firstDay: "2026-11-16" }),    // 25 days  -> 40
  member("c", "Lea", { totalPoints: 1200, firstDay: "2026-12-08" }),    // 3 days, counted as 7 -> 171
  member("d", "Ada", { totalPoints: 0, firstDay: null })
], { view: "total", today });
is(all.map(r => [r.name, r.place, r.value]),
   [["Lea", 1, 171], ["Ben", 2, 40], ["Mia", 2, 40], ["Ada", 4, 0]],
   "everyone ranked from the first day; three months in does not lead for that alone; a tie shares");

is(rank([], { view: "week", today }), [], "an empty group");
is(standing(group, "c", today), { place: 2, of: 5 }, "the home screen's line");
is(standing(group, "x", today), null, "not in the list");

// --- what leaves the device ------------------------------------------------
const state = empty();
state.settings.name = "  Sofia  ";
state.settings.group = "ABCDEF";
state.log = { "2026-12": { "07": { ...day(150), goal: true }, "09": { ...day(160), goal: true },
                           "10": { ...day(40), goal: false }, "01": day(30) } };
state.questions = { secret: { level: 1, seen: 3, wrong: 2 } };
state.reminders = { "3083:x": { at: null, changedAt: 1, deletedAt: null } };
const entry = publicEntry(state, today);
is(Object.keys(entry).sort(),
   ["avatar", "firstDay", "group", "name", "streak", "totalPoints", "week", "weekAnswered", "weekPoints"],
   "only the agreed fields, nothing about mistakes, answers or bookmarks");
is(entry.name, "Sofia", "the name is trimmed");
is([entry.week, entry.weekPoints, entry.weekAnswered], ["2026-12-07", 350, 35], "this week");
is([entry.totalPoints, entry.firstDay], [380, "2026-12-01"], "all time");
is(entry.streak, 1, "the streak, as the home screen counts it");
is(publicEntry({ ...state, settings: { ...state.settings, group: "" } }, today), null, "no group, nothing shared");
is(publicEntry({ ...state, settings: { ...state.settings, avatar: "" } }, today).avatar, "none",
   "no avatar chosen: the list gets \"none\", which the rules take as an id");
is(publicEntry({ ...state, pointsBase: 400 }, today).totalPoints, 780, "points from before the day log count in the total");
is(publicEntry({ ...state, settings: { ...state.settings, name: "   " } }, today), null, "no name, nothing shared");
is(publicName("Maximiliane-Josephina Amalia"), "Maximiliane-Josephin", "at most twenty characters");
is(publicName("Zoë 👩‍🎓"), "Zoë 👩‍🎓", "characters, not bytes");

// --- codes -----------------------------------------------------------------
is(/[01OIL]/.test(CODE_ALPHABET), false, "no characters that read alike");
let r = 0;
const code = newCode(() => (r = (r + 0.137) % 1));
is(code.length, 6, "six characters");
is([...code].every(c => CODE_ALPHABET.includes(c)), true, "from the alphabet");
is(newCode(() => 0.9999999), "ZZZZZZ", "the top of the range stays in the alphabet");
is(readCode(" abc def "), "ABCDEF", "case and spaces do not matter");
is(readCode("abc-def"), "ABCDEF", "nor a dash");
is(readCode("ABCDE0"), null, "a zero is never in a code");
is(readCode("ABCDE"), null, "too short");

// --- streaks of members who have gone quiet --------------------------------------
is(shownStreak({ streak: 12, seen: "2026-12-11" }, "2026-12-11"), 12, "written today");
is(shownStreak({ streak: 12, seen: "2026-12-10" }, "2026-12-11"), 12, "written yesterday: may still go on today");
is(shownStreak({ streak: 12, seen: "2026-12-09" }, "2026-12-11"), 0, "a day missed since: broken");
is(shownStreak({ streak: 3, seen: "2026-11-30" }, "2026-12-01"), 3, "yesterday across a month");
is(shownStreak({ streak: 5 }, "2026-12-11"), 5, "the own row, made here, is current");
is(rank([{ uid: "a", name: "Mia", week: "2026-12-07", weekPoints: 5, streak: 9, seen: "2026-12-01" }],
        { view: "week", today: "2026-12-11" })[0].streak, 0, "the list shows it so");

// --- the home screen's second line ----------------------------------------------
const ofWeek = (...list) => rank(list.map(([uid, name, weekPoints]) =>
  ({ uid, name, week: "2026-12-07", weekPoints })), { view: "week", today: "2026-12-11" });
is(rival(ofWeek(["me", "Thomas", 610], ["m", "Mia", 640], ["b", "Ben", 100]), "me"),
   { kind: "behind", name: "Mia", gap: 30, share: 610 / 640 }, "behind: the one just above, not the leader");
is(rival(ofWeek(["me", "Thomas", 610], ["m", "Mia", 900], ["b", "Ben", 611]), "me"),
   { kind: "behind", name: "Ben", gap: 1, share: 610 / 611 }, "one point to the next place");
is(rival(ofWeek(["me", "Thomas", 100], ["m", "Mia", 640], ["b", "Ben", 640]), "me"),
   { kind: "behind", name: "Ben", gap: 540, share: 100 / 640 }, "two on the place above: the first by name");
is(rival(ofWeek(["me", "Thomas", 690], ["m", "Mia", 640], ["b", "Ben", 100]), "me"),
   { kind: "ahead", name: "Mia", gap: 50, share: 1 }, "first: the gap to second");
is(rival(ofWeek(["me", "Thomas", 640], ["m", "Mia", 640], ["b", "Ben", 100]), "me"),
   { kind: "tied", name: "Mia", others: 0, share: 1 }, "level with one");
is(rival(ofWeek(["me", "Thomas", 0], ["m", "Mia", 0], ["b", "Ben", 0], ["l", "Lena", 5]), "me"),
   { kind: "tied", name: "Ben", others: 1, share: 0 }, "level with two: one named, one counted");
is(rival(ofWeek(["me", "Thomas", 50]), "me"), { kind: "alone" }, "alone in the group");
is(rival(ofWeek(["m", "Mia", 50]), "me"), null, "not in the rows");

if (failed) { console.error(`${failed} of ${ran} failed`); process.exit(1); }
console.log(`ok (${ran})`);
