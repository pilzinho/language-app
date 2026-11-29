// Every word the interface says, in one place. The app speaks German because
// the learner does; a second language would be a second file, never a hunt
// through the markup.

const nf = new Intl.NumberFormat("de-DE");

export const t = {
  appName: "Sofia lernt Deutsch",

  // status
  streakDays: n => (n === 1 ? "1 Tag" : `${n} Tage`),
  points: n => `${nf.format(n)} Punkte`,
  history: "Verlauf",
  account: "Konto",

  // the day's round
  repeat: "Wiederholen",
  repeatFrom: n => (n === 1 ? "aus 1 Lektion" : `aus ${n} Lektionen`),
  nothingDue: "Heute nichts zu wiederholen",
  nothingDueHint: "Schön. Du kannst trotzdem üben.",
  readNew: "Neu",
  readOn: "Weiter lesen",
  chapterOf: (i, n) => `Kapitel ${i} von ${n}`,

  // filters
  all: "Alle",
  toRepeat: "Zu wiederholen",
  withMistakes: "Mit Fehlern",

  // lesson list
  lessons: "Lektionen",
  secure: p => `${p} % sicher`,
  dueCount: n => `${n} wiederholen`,
  nothingToRepeat: "heute nichts zu wiederholen",
  notStarted: (chapters, exercises) => `${chapters} Kapitel · ${exercises} Übungen`,
  noLessons: "Noch keine Lektionen",
  noneMatch: "Hier steht gerade nichts.",
  noLessonsHint: "Sobald eine Lektion dazukommt, steht sie hier.",

  // badges
  badge: { bronze: "Bronze", silver: "Silber", gold: "Gold" },

  loading: "Einen Moment…",
  loadFailed: "Die Lektionen ließen sich nicht laden.",
  retry: "Noch einmal versuchen"
};
