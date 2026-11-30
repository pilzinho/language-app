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
  readOn: "Weiterlesen",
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

  // lesson page
  basics: "Grundlagen",
  practise: "Üben",
  startReading: "Kapitel 1 lesen",
  continueWith: i => `Weiter mit Kapitel ${i}`,
  allRead: "Alles gelesen",
  allReadHint: "Du kannst jedes Kapitel nachlesen.",
  repeatQuestions: n => (n === 1 ? "1 Frage wiederholen" : `${n} Fragen wiederholen`),
  fromExercises: n => (n === 1 ? "aus 1 Übung" : `aus ${n} Übungen`),
  keepPractising: "Weiter üben",
  secureOf: (n, total) => `${n} von ${total} Übungen sicher`,
  startPractising: "Übungen starten",
  exerciseCount: n => (n === 1 ? "1 Übung" : `${n} Übungen`),
  myQuestions: "Meine Fragen",
  statistics: "Statistik",

  // chapters and exercises
  exercises: "Übungen",
  level: { easy: "leicht", medium: "mittel", hard: "schwer" },
  read: "gelesen",
  nothingDueHere: "nichts zu wiederholen",
  notRead: "noch nicht gelesen",
  chapterNo: i => `Kapitel ${i}`,
  close: "Schließen",
  theRule: "Die Regel",
  understood: "Verstanden",
  nextChapter: i => `Weiter zu Kapitel ${i}`,
  backToQuestion: "Zurück zur Aufgabe",
  opensWith: chapters => chapters.length === 1
    ? `öffnet Kapitel ${chapters[0]}`
    : `öffnet Kapitel ${chapters.slice(0, -1).join(", ")} und ${chapters.at(-1)}`,

  // badges
  badge: { bronze: "Bronze", silver: "Silber", gold: "Gold" },

  loading: "Einen Moment…",
  loadFailed: "Die Lektionen ließen sich nicht laden.",
  retry: "Noch einmal versuchen"
};
