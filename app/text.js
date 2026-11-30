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
  nothingDue: "Nichts zu wiederholen",
  begunOf: (seen, total) => `${seen} von ${total} begonnen`,
  readNew: "Neu",
  readOn: "Weiterlesen",
  lookUp: "Nachlesen",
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
  chapterOfShort: (i, n) => `${i} / ${n}`,
  close: "Schließen",
  theRule: "Die Regel",
  understood: "Verstanden",
  nextChapter: i => `Weiter zu Kapitel ${i}`,
  backToQuestion: "Zurück zur Aufgabe",
  opensWith: chapters => chapters.length === 1
    ? `öffnet Kapitel ${chapters[0]}`
    : `öffnet Kapitel ${chapters.slice(0, -1).join(", ")} und ${chapters.at(-1)}`,

  // the run
  answeredOf: (done, total) => `${done} von ${total} Fragen beantwortet`,
  yourAnswer: "Deine Antwort",
  tapWords: "Tippe die Wörter an. Noch einmal tippen legt zurück.",
  right: "Richtig",
  wrong: "Noch nicht",
  checkAnswer: "Prüfen",
  next: "Weiter",
  finishRound: "Runde beenden",
  remind: "Vormerken",
  askAboutThis: "Ich habe eine Frage",
  leaveExercise: "Übung verlassen",
  askTitle: "Deine Frage",
  askHint: "Schreib auf, was unklar ist. Du findest die Frage später auf der Lektionsseite wieder.",
  askPlaceholder: "Warum heißt es hier …?",
  saveQuestion: "Frage merken",
  noRound: "Hier ist gerade nichts zu üben.",

  // the end of a round
  rightOf: (n, total) => `${n} von ${total} richtig`,
  newBadge: "Neues Abzeichen",
  allRight: "Alles richtig",
  bestRound: "Beste Runde bisher",
  goalReached: "Tagesziel erreicht",
  roundDone: "Runde geschafft",
  reached: "erreicht",
  notYet: "noch nicht",
  dailyGoal: "Tagesziel",
  streak: "Serie",
  // The end of a round reads as two sentences, not as two labelled boxes.
  goalDone: "Tagesziel erreicht",
  goalLeft: n => `Noch ${n} Punkte bis zum Tagesziel`,
  pointsToday: n => `${n} Punkte heute`,
  streakLine: n => (n === 1 ? "Erster Tag deiner Serie" : `${n} Tage in Folge`),
  streakNone: "Noch keine Serie",
  streakStarts: "Das Tagesziel startet sie.",
  again: "Noch einmal",
  nextExercise: "Nächste Übung",
  backToLessons: "Zu den Lektionen",

  // history
  back: "Zurück",
  calendar: "Kalender",
  asList: "Liste",
  weekdayLetters: ["M", "D", "M", "D", "F", "S", "S"],
  previousMonth: "Vorheriger Monat",
  nextMonth: "Nächster Monat",
  monthName: (year, month) =>
    new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric" })
      .format(new Date(Date.UTC(year, month - 1, 1))),
  dayName: day => {
    const date = new Date(`${day}T12:00:00Z`);
    const weekday = new Intl.DateTimeFormat("de-DE", { weekday: "long", timeZone: "UTC" }).format(date);
    const rest = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", timeZone: "UTC" }).format(date);
    return `${weekday} ${rest}`;
  },
  questionCount: n => (n === 1 ? "1 Frage" : `${n} Fragen`),
  fromLessons: n => (n === 1 ? "aus 1 Lektion" : `aus ${n} Lektionen`),
  rightShare: p => `${p} % richtig`,
  daysPractised: "Tage geübt",
  longestStreak: "längste Serie",
  pointsNumber: n => nf.format(n),
  pointsLabel: "Punkte",
  noDays: "Hier steht, sobald du geübt hast.",

  // account
  account: "Konto",
  signIn: "Anmeldung",
  notSignedIn: "Noch nicht angemeldet. Dein Fortschritt liegt nur auf diesem Gerät.",
  whySignIn: "Mit einem Konto liegt dein Fortschritt nicht nur auf diesem Gerät. Üben geht auch ohne.",
  email: "E-Mail",
  password: "Passwort",
  passwordPlaceholder: "mindestens 6 Zeichen",
  signUp: "Neu anlegen",
  signInNow: "Anmelden",
  signOut: "Abmelden",
  syncing: "Wird abgeglichen …",
  synced: "Abgeglichen",
  syncedAt: at => `Zuletzt abgeglichen um ${new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" }).format(at)}`,
  syncWaiting: "Wartet auf Verbindung. Dein Fortschritt ist auf diesem Gerät sicher.",
  syncFailed: "Abgleich fehlgeschlagen. Auf diesem Gerät ist alles da.",
  errorDetail: message => `Meldung: ${message}`,
  noCloud: "Ohne Verbindung",
  noCloudNote: "Die Anmeldung ist hier nicht erreichbar. Üben und Fortschritt laufen weiter.",
  confirmDelete: "Wirklich alles löschen? Dein Fortschritt ist danach auch auf anderen Geräten weg.",
  signUpFailed: "Anlegen fehlgeschlagen",
  signInFailed: "Anmelden fehlgeschlagen",
  needEmailAndPassword: "Bitte E-Mail und Passwort eingeben.",
  noName: "Ohne Namen",
  yourName: "Dein Name",
  namePlaceholder: "Sofia",
  nameHint: "Nur für die Begrüßung und später für die Bestenliste unter Freunden.",
  colour: "Farbe",
  colourHint: "Gilt überall in der App. Ändert nichts an deinem Fortschritt.",
  accentName: { violett: "Violett", blau: "Blau", purpur: "Purpur", teal: "Teal" },
  markedSection: "Vorgemerkt",
  nothingMarked: "Noch nichts vorgemerkt. Das Lesezeichen im Durchgang legt eine Übung hierher.",
  more: "Mehr",
  glossary: "Was bedeutet was?",
  glossaryNote: "Alle Symbole, Abzeichen und Begriffe",
  backup: "Sicherung speichern",
  backupNote: "Dein Fortschritt als Datei",
  friends: "Freunde",
  friendsNote: "Über einen Code verbinden, Bestenliste, Wochenwette",
  deleteAccount: "Konto löschen",
  deleteAccountNote: "Entfernt alles, auch auf anderen Geräten",
  notYetBuilt: "kommt noch",
  lessonsLoaded: n => (n === 1 ? "1 Lektion geladen" : `${n} Lektionen geladen`),
  backupSaved: "Sicherung gespeichert.",

  // glossary
  glossaryLead: "Was die Symbole und Zahlen in der App bedeuten.",
  symbols: "Symbole",
  words: "Zahlen und Wörter",
  badges: "Abzeichen",
  explainRepeat: "Fragen, die heute wieder dran sind. Was du heute beantwortest, kommt frühestens morgen zurück.",
  explainBasics: "Die Kapitel zum Lesen. Sie schalten die Übungen frei, die darauf aufbauen.",
  explainPractise: "Die Übungen der Lektion.",
  explainRemind: "Legt eine Übung auf die Liste im Konto, damit du sie wiederfindest.",
  explainAsk: "Schreibt eine Frage auf, die du später stellen willst. Sie geht nirgendwohin, bis du es willst.",
  explainHistory: "Der Kalender: an welchen Tagen du geübt hast.",
  secureWord: "sicher",
  explainSecure: "Wie viel einer Lektion sitzt. Eine Frage gilt als sicher, wenn du sie viermal hintereinander richtig hattest.",
  dueWord: "zu wiederholen",
  explainDue: "Fragen, deren Abstand abgelaufen ist. Der Abstand wächst mit jeder richtigen Antwort: 1, 2, 4, 7, 14, 30 Tage.",
  explainStreak: "Tage hintereinander, an denen du das Tagesziel erreicht hast. Ein Tag ohne reicht, und sie beginnt von vorn.",
  explainPoints: "Zehn Punkte je Frage, die du richtig hast — einmal pro Frage und Tag, höchstens 600 am Tag.",
  dailyGoalWord: "Tagesziel",
  explainDailyGoal: "150 Punkte, also fünfzehn richtige Antworten. Erst dann zählt der Tag für die Serie.",
  explainBronze: "Ab 20 beantworteten Fragen einer Lektion und 70 % richtig.",
  explainSilver: "Dieselbe Lektion mit 85 % richtig.",
  explainGold: "Dieselbe Lektion mit 95 % richtig.",

  // badges
  badge: { bronze: "Bronze", silver: "Silber", gold: "Gold" },

  loading: "Einen Moment…",
  loadFailed: "Die Lektionen ließen sich nicht laden.",
  retry: "Noch einmal versuchen"
};
