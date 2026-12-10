// Every word the interface says, in one place. The app speaks German because
// the learner does; a second language would be a second file, never a hunt
// through the markup.

const nf = new Intl.NumberFormat("de-DE");

export const t = {

  // status
  ofTotal: (done, total) => `${done} von ${total}`,
  streakDays: n => (n === 1 ? "1 Tag" : `${n} Tage`),
  points: n => `${nf.format(n)} Punkte`,
  history: "Verlauf",
  account: "Konto",
  home: "Startseite",

  // the day's round
  today: "Heute",
  repeat: "Wiederholen",
  repeatFrom: n => (n === 1 ? "aus 1 Lektion" : `aus ${n} Lektionen`),
  nothingDue: "Nichts zu wiederholen",

  // a new version of the app is waiting
  updateReady: "Eine neue Version ist da",
  updateApply: "Neu laden",
  begunOf: (seen, total) => `${seen} von ${total} Fragen beantwortet`,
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
  notStarted: (chapters, exercises) => `${chapters} Kapitel · ${exercises} Übungen`,
  noLessons: "Noch keine Lektionen",
  noneMatch: "Hier steht gerade nichts.",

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
  noQuestionsYet: "Mit dem Fragezeichen in einer Übung schreibst du eine Frage auf. Sie erscheint dann hier.",
  toTheExercise: "Zur Übung",
  deleteQuestion: "Frage löschen",
  practiseMarked: "Vorgemerkte üben",
  unmark: "Nicht mehr vormerken",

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
  // On a greyed exercise: what to read first. Tapping the row opens it.
  opensWith: chapters => chapters.length === 1
    ? `Kapitel ${chapters[0]} lesen`
    : `Kapitel ${chapters.slice(0, -1).join(", ")} und ${chapters.at(-1)} lesen`,

  // the run
  answeredOf: (done, total) => `${done} von ${total} Fragen beantwortet`,
  tryAgain: "Versuch’s nochmal",
  retryOf: (at, of) => `Versuch’s nochmal: Frage ${at} von ${of}`,
  yourAnswer: "Deine Antwort",
  tapWords: "Tippe die Wörter an. Tippst du ein Wort noch einmal an, geht es zurück.",
  right: "Richtig",
  wrong: "Noch nicht",
  checkAnswer: "Prüfen",
  next: "Weiter",
  checksItself: "Prüft automatisch",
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
  streak: "Serie",
  // The end of a round reads as two sentences, not as two labelled boxes.
  goalDone: "Tagesziel erreicht",
  goalLeft: n => `Noch ${n} Punkte bis zum Tagesziel`,
  pointsToday: n => `${n} Punkte heute`,
  streakLine: n => (n === 1 ? "Erster Tag deiner Serie" : `${n} Tage in Folge`),
  streakNone: "Noch keine Serie",
  streakStarts: "Sie beginnt, wenn du das Tagesziel erreichst.",
  again: "Noch einmal",
  keepRepeating: "Weiter wiederholen",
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
  noDays: "Sobald du übst, stehen deine Tage hier.",

  // account
  account: "Konto",
  signIn: "Anmeldung",
  email: "E-Mail",
  emailPlaceholder: "name@beispiel.de",
  password: "Passwort",
  passwordPlaceholder: "mindestens 6 Zeichen",
  signUp: "Konto anlegen",
  signInNow: "Anmelden",
  signOut: "Abmelden",
  syncing: "Wird abgeglichen …",
  synced: "Abgeglichen",
  syncedAt: at => `Zuletzt abgeglichen um ${new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" }).format(at)}`,
  syncWaiting: "Wartet auf Verbindung. Dein Fortschritt ist auf diesem Gerät sicher.",
  syncFailed: "Abgleich fehlgeschlagen. Auf diesem Gerät ist alles da.",
  errorDetail: message => `Meldung: ${message}`,
  noCloud: "Ohne Verbindung",
  noCloudNote: "Die Anmeldung ist hier nicht erreichbar. Üben geht trotzdem, dein Fortschritt bleibt auf diesem Gerät.",
  confirmDelete: "Konto wirklich löschen? Der Fortschritt in deinem Konto ist danach weg. Auf diesem Gerät bleibt er erhalten.",
  signUpFailed: "Anlegen fehlgeschlagen",
  signInFailed: "Anmelden fehlgeschlagen",
  needEmailAndPassword: "Bitte E-Mail und Passwort eingeben.",
  // Proposed wording, not yet agreed: changeAvatar.
  // avatarName is never shown: it is what a screen reader says for each
  // avatar in the picker, which would otherwise be 22 identical buttons.
  yourName: "Dein Name",
  // Proposed wording, not yet agreed: profileLocked, accountOptional.
  profileLocked: "Melde dich an, um Name, Avatar und Farbe zu ändern.",
  accountOptional: "Ein Konto brauchst du nicht: Üben geht auch so, dein Fortschritt bleibt auf diesem Gerät. Mit Konto ist er auf all deinen Geräten.",
  avatar: "Avatar",
  changeAvatar: "Avatar ändern",
  avatarName: {
    "girl-long-hair": "Mädchen mit langen Haaren", "girl-braids": "Mädchen mit Zöpfen",
    "girl-curly-buns": "Mädchen mit Locken und Brille", "girl-glasses": "Mädchen mit Brille",
    "boy-blond": "Junge mit blonden Haaren", "boy-glasses": "Junge mit Brille",
    "boy-red-cap": "Junge mit roter Kappe", "boy-blue-cap": "Junge mit blauer Kappe",
    cat: "Katze", dog: "Hund", bunny: "Hase", fox: "Fuchs", bear: "Bär", panda: "Panda",
    lion: "Löwe", monkey: "Affe", mouse: "Maus", raccoon: "Waschbär", pig: "Schwein",
    penguin: "Pinguin", owl: "Eule", chick: "Küken"
  },
  colour: "Farbe",
  accentName: { teal: "Petrol", himmel: "Himmel", blau: "Blau",
                indigo: "Indigo", violett: "Violett", purpur: "Purpur" },
  practiceSettings: "Üben",
  autoCheck: "Automatisch prüfen",
  autoCheckNote: "Bei Antworten zum Antippen",
  autoNext: "Automatisch weiter",
  autoNextNote: "Nur bei richtiger Antwort",
  autoNextName: { off: "Aus", instant: "Sofort", 3: "3 s", 5: "5 s", 10: "10 s" },
  markedSection: "Vorgemerkt",
  nothingMarked: "Mit dem Lesezeichen in einer Übung merkst du dir eine Frage vor. Sie erscheint dann hier, und du kannst alle vorgemerkten Fragen auf einmal üben.",
  more: "Mehr",
  glossary: "Was bedeutet was?",
  glossaryNote: "Alle Symbole, Abzeichen und Begriffe",
  help: "So funktioniert’s",
  helpNote: "Runden, Fehler, Wiederholen und Vormerken",
  changes: "Was ist neu",
  changesNote: "Was sich in jeder Version geändert hat",
  changedOn: day => new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${day}T12:00:00`)),
  backup: "Sicherung speichern",
  backupNote: "Dein Fortschritt als Datei",
  friends: "Freunde",
  friendsNote: "Über einen Code verbinden, Bestenliste, Wochenwette",
  deleteAccount: "Konto löschen",
  notYetBuilt: "kommt noch",
  lessonsLoaded: n => (n === 1 ? "1 Lektion geladen" : `${n} Lektionen geladen`),
  version: v => `Version ${v}`,

  // glossary
  symbols: "Symbole",
  words: "Zahlen und Wörter",
  badges: "Abzeichen",
  explainRepeat: "Fragen, die heute wieder dran sind. Was du heute beantwortest, kommt frühestens morgen zurück.",
  explainBasics: "Die Kapitel zum Lesen. Sie schalten die Übungen frei, die darauf aufbauen.",
  explainPractise: "Die Übungen der Lektion.",
  explainRemind: "Merkt die Frage vor, die gerade gestellt ist. Du findest sie auf der Lektionsseite unter „Vorgemerkt“ und kannst dort alle vorgemerkten Fragen üben.",
  explainAsk: "Schreibt eine Frage auf, die du später stellen willst.",
  explainHistory: "Der Kalender: an welchen Tagen du geübt hast.",
  barWord: "Der Balken",
  explainBar: "Zwei Schichten über alle Fragen einer Lektion: blass, was du schon einmal beantwortet hast, kräftig, was davon sitzt.",
  secureWord: "sicher",
  explainSecure: "Wie viel einer Lektion sitzt. Eine Frage gilt als sicher nach vier richtigen Antworten — frühestens nach einer Woche, weil der Abstand dazwischen wächst.",
  dueWord: "zu wiederholen",
  explainDue: "Fragen, deren Abstand abgelaufen ist. Der Abstand wächst mit jeder richtigen Antwort: 1, 2, 4, 7, 14, 30 Tage.",
  explainStreak: "Tage hintereinander, an denen du das Tagesziel erreicht hast. Fehlt ein Tag, beginnt sie von vorn.",
  explainPoints: "Zehn Punkte je Frage, die du beim ersten Versuch richtig hast, fünf beim zweiten — einmal pro Frage und Tag, höchstens 600 am Tag.",
  dailyGoalWord: "Tagesziel",
  explainDailyGoal: "150 Punkte, also fünfzehn richtige Antworten. Erst dann zählt der Tag für die Serie.",
  explainBronze: "Wenn du jede Übung einer Lektion mindestens eine Runde lang geübt hast und 70 % deiner Antworten richtig sind.",
  explainSilver: "Dieselbe Lektion mit 85 % richtig.",
  explainGold: "Dieselbe Lektion mit 95 % richtig.",

  // how it works: one section per heading, one string per paragraph
  helpSections: [
    { title: "Eine Lektion", paragraphs: [
      "Jede Lektion hat zwei Teile: die Grundlagen zum Lesen und die Übungen. Eine Übung öffnet sich, sobald du die Kapitel gelesen hast, auf denen sie aufbaut. Ein Kapitel gilt als gelesen, wenn du unten auf „Verstanden“ tippst.",
      "Auf der Startseite zeigt dir die zweite Karte, was als Nächstes dran ist: zuerst das nächste Kapitel, dann die nächste Übung."
    ] },
    { title: "Eine Runde", paragraphs: [
      "Eine Runde stellt dir einige Fragen einer Übung, eine nach der anderen. Zuerst kommen die Fragen, die fällig sind, dann ein paar neue. Du antwortest, tippst auf „Prüfen“ und siehst sofort, ob es stimmt, oft mit einer kurzen Erklärung.",
      "Im Konto kannst du einstellen, dass Antworten zum Antippen von selbst geprüft werden und es nach einer richtigen Antwort von selbst weitergeht."
    ] },
    { title: "Versuch’s nochmal", paragraphs: [
      "Hast du eine Frage falsch, kommt sie am Ende der Runde noch einmal, und zwar genau einmal. Oben steht dann „Versuch’s nochmal“, damit klar ist, dass du diese Frage schon gesehen hast.",
      "Der Balken oben hat ein Stück je Frage. Richtig wird es in deiner Farbe, falsch blass rot. Beim zweiten Versuch ist die Frage umrandet; schaffst du sie, wird ihr Stück blass in deiner Farbe, sonst kräftig rot.",
      "Für das Ergebnis der Runde und für den Wiederholungsplan zählt nur der erste Versuch. Der zweite bringt halbe Punkte. Danach ist die Frage für heute erledigt, so bleibt niemand an einer Frage hängen."
    ] },
    { title: "Wiederholen", paragraphs: [
      "Jede Frage hat eine Stufe. Mit jeder richtigen Antwort steigt sie, und der Abstand bis zur nächsten Wiederholung wächst: 1, 2, 4, 7, 14, dann 30 Tage. Eine falsche Antwort setzt die Frage auf die erste Stufe zurück, sie kommt also schon morgen wieder.",
      "Was heute fällig ist, sammelt die Karte „Wiederholen“ auf der Startseite, aus allen Lektionen gemischt. Was du heute beantwortet hast, kommt frühestens morgen wieder. Nur die erste Antwort eines Tages bringt eine Frage eine Stufe höher: Fünf Runden am selben Abend machen sie nicht sicherer.",
      "Nach vier richtigen Antworten an verschiedenen Tagen gilt eine Frage als sicher."
    ] },
    { title: "Vormerken", paragraphs: [
      "Mit dem Lesezeichen unten in einer Runde merkst du dir die Frage vor, die gerade gestellt ist. Das ist für Fragen gedacht, die dir immer wieder schwerfallen.",
      "Deine vorgemerkten Fragen stehen auf der Lektionsseite unter „Vorgemerkt“. Dort kannst du sie alle auf einmal üben, so oft du willst, und mit dem Kreuz wieder von der Liste nehmen."
    ] },
    { title: "Meine Fragen", paragraphs: [
      "Mit dem Fragezeichen in einer Runde schreibst du auf, was dir unklar ist. Die Frage steht danach auf der Lektionsseite unter „Meine Fragen“, damit du sie später stellen kannst."
    ] },
    { title: "Punkte, Tagesziel und Serie", paragraphs: [
      "Für jede richtige Antwort gibt es Punkte. Mit 150 Punkten an einem Tag ist das Tagesziel erreicht, und der Tag zählt für deine Serie. Was die Zahlen, Symbole und Abzeichen genau bedeuten, steht unter „Was bedeutet was?“."
    ] }
  ],

  // badges
  badge: { bronze: "Bronze", silver: "Silber", gold: "Gold" },

  notBuiltYet: name => `„${name}“ ist noch nicht gebaut.`,
  loading: "Einen Moment …",
  loadFailed: "Die Lektionen ließen sich nicht laden.",
  retry: "Noch einmal versuchen"
};
