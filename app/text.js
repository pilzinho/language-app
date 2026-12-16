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
  startHere: "Starte hier",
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
  noQuestions: "Meine Fragen",
  nothingMarkedShort: "Vorgemerkt",
  noQuestionsYet: "Mit dem Fragezeichen in einer Runde oder in einem Kapitel schreibst du auf, was dir unklar ist. Du findest es dann hier.",
  practiseThisOne: "Diese Aufgabe üben",
  readThisChapter: "Kapitel lesen",
  editQuestion: "Frage ändern",
  deleteQuestion: "Frage löschen",
  backToMyQuestions: "Zu meinen Fragen",
  backToMarked: "Zu Vorgemerkt",
  practiseMarked: "Vorgemerkte üben",
  unmark: "Von der Liste entfernen",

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
  backToQuestion: "Zurück zur Aufgabe",
  // On a greyed exercise: what to read first. Tapping the row opens it.
  opensWith: chapters => chapters.length === 1
    ? `Kapitel ${chapters[0]} lesen`
    : `Kapitel ${chapters.slice(0, -1).join(", ")} und ${chapters.at(-1)} lesen`,

  // the run
  answeredOf: (done, total) => `${done} von ${total} Fragen beantwortet`,
  tryAgain: "Versuch’s nochmal",
  retryWhich: (at, of) => `Frage ${at} von ${of}, die du falsch hattest`,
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
  yourQuestion: "Deine Frage ansehen",
  leaveExercise: "Übung verlassen",
  askTitle: "Deine Frage",
  askHint: "Schreib auf, was unklar ist. Du findest die Frage später auf der Lektionsseite wieder.",
  askPlaceholder: "Warum heißt es hier …?",
  saveQuestion: "Frage merken",
  saveChange: "Speichern",
  editHint: "Du kannst deine Frage ändern oder löschen.",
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
  // Extrapunkte at the end of a round, one short name each: "+25 Runde ohne Fehler".
  extraLine: (points, what) => `+${points} ${what}`,
  extraRound: "Runde ohne Fehler",
  extraGoal: "Tagesziel",
  // "gemeistert": a question that now only comes back after 30 days.
  extraTop: n => (n === 1 ? "Frage gemeistert" : `${n} Fragen gemeistert`),
  streakLine: n => (n === 1 ? "Erster Tag deiner Serie" : `${n} Tage in Folge`),
  streakNone: "Noch keine Serie",
  streakStarts: "Sie beginnt, wenn du das Tagesziel erreichst.",
  again: "Noch einmal",
  keepRepeating: "Weiter wiederholen",
  nextExercise: "Nächste Übung",
  backToLessons: "Zu den Lektionen",

  // the weekly goal and the jokers
  weekGoal: "Wochenziel",
  weekGoalReached: "Wochenziel erreicht",
  weekDays: (done, goal) => `${done} von ${goal} Tagen`,
  // Not "Noch 4 Tage" alone, which could be how long the week still lasts.
  weekLeft: n => `Noch ${n === 1 ? "1 Tag" : `${n} Tage`} bis zum Ziel`,
  weekOver: "Am Montag beginnt eine neue Woche",
  joker: "Joker",
  jokerCount: n => `${n} Joker`,
  jokerEarned: "Du hast einen Joker bekommen",
  jokersFull: "Du hast schon 2 Joker, mehr gehen nicht",
  jokerSaved: n => (n === 1 ? "Ein Joker hat deine Serie gerettet" : `${n} Joker haben deine Serie gerettet`),
  jokerStock: (n, max) => `Joker: ${n} von ${max}`,
  jokerHow: "Ein Joker rettet deine Serie, wenn du einen Tag verpasst. Für jedes erreichte Wochenziel bekommst du einen, höchstens 2 hast du auf einmal.",
  weekGoalNote: "Tage pro Woche mit Tagesziel. Eine Änderung gilt ab Montag.",
  // What a screen reader says for the medal.
  streakBadge: (n, earned) => `${n} Tage in Folge${earned ? "" : ", noch nicht geschafft"}`,

  // history
  back: "Zurück",
  calendar: "Kalender",
  lastDays: "Letzte Tage",
  tapADay: "Tippe auf einen Tag",
  daysInARow: n => (n === 1 ? "Tag in Folge" : "Tage in Folge"),
  // The box under the calendar: one line on what the day was.
  dayGoal: "Tagesziel geschafft",
  dayBadge: n => `Abzeichen für ${n} Tage in Folge`,
  dayJoker: "Ein Joker hat deine Serie gerettet",
  dayJokerNone: "An diesem Tag hast du nicht geübt",
  dayPart: (points, goal) => `${points} von ${goal} Punkten`,
  dayNone: "Nicht geübt",
  // "Tagesziel" here would break the line on a phone.
  todayLeft: n => `Noch ${n} Punkte bis zum Ziel`,
  todayOpen: "Heute ist noch alles offen",
  todayOpenNote: goal => `Dein Tagesziel sind ${goal} Punkte`,
  weekOf: monday => `Woche vom ${new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(`${monday}T12:00:00Z`))}`,
  weekDone: (days, joker) => `An ${days} Tagen geschafft · ${joker ? "Joker bekommen" : "Joker waren schon voll"}`,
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

  // account
  account: "Konto",
  signIn: "Anmeldung",
  email: "E-Mail",
  emailPlaceholder: "name@beispiel.de",
  password: "Passwort",
  passwordPlaceholder: "mindestens 6 Zeichen",
  signUp: "Konto anlegen",
  signInNow: "Einloggen",
  signOut: "Ausloggen",
  syncing: "Wird abgeglichen …",
  synced: "Abgeglichen",
  syncedAt: at => `Zuletzt abgeglichen um ${new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" }).format(at)}`,
  syncWaiting: "Wartet auf Verbindung. Dein Fortschritt ist auf diesem Gerät sicher.",
  syncFailed: "Abgleich fehlgeschlagen. Auf diesem Gerät ist alles da.",
  noCloud: "Ohne Verbindung",
  noCloudNote: "Die Anmeldung ist hier nicht erreichbar. Üben geht trotzdem, dein Fortschritt bleibt auf diesem Gerät.",
  confirmSignOut: "Wirklich ausloggen? Danach ist die App auf diesem Gerät leer. Dein Fortschritt bleibt in deinem Konto und ist wieder da, sobald du dich einloggst.",
  confirmDelete: "Konto wirklich löschen? Der Fortschritt in deinem Konto ist danach weg. Auf diesem Gerät bleibt er erhalten.",
  passwordTooShort: "Das Passwort ist zu kurz. Es braucht mindestens 6 Zeichen.",
  userNameTaken: "Diesen Benutzernamen gibt es schon. Ist es deiner? Dann tippe auf „Einloggen“. Sonst such dir einen anderen aus.",
  emailTaken: "Mit dieser E-Mail-Adresse gibt es schon ein Konto. Tippe auf „Einloggen“.",
  emailInvalid: "Das ist keine gültige E-Mail-Adresse.",
  tooManyTries: "Zu viele Versuche. Warte ein paar Minuten und versuch es dann noch einmal.",
  accountDisabled: "Dieses Konto ist gesperrt.",
  authFailed: "Das hat nicht geklappt. Versuch es später noch einmal.",
  deleteNeedsLogin: "Zum Löschen musst du dich einmal aus- und wieder einloggen. Danach geht es.",
  deleteFailed: "Das Konto ließ sich nicht löschen. Versuch es später noch einmal.",
  wrongSignIn: noEmail => `${noEmail ? "Benutzername" : "E-Mail"} oder Passwort stimmt nicht. Hast du schon ein Konto? Sonst tippe auf „Konto anlegen“.`,
  needEmailAndPassword: "Bitte E-Mail und Passwort eingeben.",
  // Signing in without an email address: a user name, made into
  // <name>@example.com behind the scenes.
  noEmail: "Ich habe keine E-Mail-Adresse",
  userName: "Benutzername",
  userNamePlaceholder: "z. B. sofia.b",
  userNameHint: "Nur kleine Buchstaben, Ziffern, Punkt und Bindestrich.",
  writeItDown: "Schreib dir beides auf, damit du dich immer wieder einloggen kannst.",
  notAnEmail: "Das ist keine E-Mail-Adresse. Hast du keine? Dann schalte „Ich habe keine E-Mail-Adresse“ ein.",
  userNameInvalid: "Im Benutzernamen gehen nur kleine Buchstaben, Ziffern, Punkt und Bindestrich.",
  needUserNameAndPassword: "Bitte Benutzername und Passwort eingeben.",
  // Proposed wording, not yet agreed: changeAvatar.
  // avatarName is never shown: it is what a screen reader says for each
  // avatar in the picker, which would otherwise be 22 identical buttons.
  yourName: "Dein Name",
  // Proposed wording, not yet agreed: profileLocked.
  profileLocked: "Logg dich ein, um Name, Avatar und Farbe zu ändern.",
  nameKept: "Dein Name kann nicht leer sein. Du kannst ihn aber ändern.",
  accountOptional: "Mit einem Konto ist dein Fortschritt auf all deinen Geräten verfügbar. Üben kannst du aber auch ohne.",
  avatar: "Avatar",
  changeAvatar: "Avatar ändern",
  chooseAvatar: "Avatar aussuchen",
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
  showEnglish: "Wörter auf Englisch zeigen",
  showEnglishNote: "Tippe in der Übung auf das Wort",
  englishOf: word => `${word} auf Englisch zeigen`,
  germanyOf: word => `Zeigen, wie man in Deutschland zu ${word} sagt`,
  englishAndGermanyOf: word => `${word} auf Englisch zeigen, und wie man in Deutschland dazu sagt`,
  inGermany: word => `in Deutschland: ${word}`,
  markedSection: "Vorgemerkt",
  markedChapters: "Kapitel",
  markedQuestions: "Fragen",
  nothingMarked: "Mit dem Lesezeichen merkst du dir eine Frage aus einer Runde oder ein Kapitel vor. Es steht dann hier. Alle vorgemerkten Fragen kannst du auf einmal üben.",
  more: "Mehr",
  glossary: "Was bedeutet was?",
  glossaryNote: "Alle Symbole, Abzeichen und Begriffe",
  help: "So funktioniert’s",
  helpNote: "Runden, Wiederholen, Vormerken, Punkte, Wochenziel, Konto und Bestenliste",
  changes: "Was ist neu",
  changesNote: "Was sich in jeder Version geändert hat",
  changedOn: day => new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${day}T12:00:00`)),

  // the leaderboard: the page under Konto, the line on the home screen, the sheet
  board: "Bestenliste",
  boardNote: "Mit Freunden um Punkte spielen",
  boardNoteIn: code => `Gruppe ${code}`,
  boardSignIn: "Für die Bestenliste brauchst du ein Konto. Leg oben unter „Anmeldung“ eins an oder logg dich ein.",
  boardNeedsName: "Gib oben im Konto zuerst deinen Namen ein. Den sehen die anderen in der Bestenliste.",
  joinHead: "Einer Gruppe beitreten",
  joinText: "Hast du einen Gruppencode bekommen? Gib ihn hier ein.",
  groupCode: "Gruppencode",
  groupCodePlaceholder: "ABCDEF",
  join: "Beitreten",
  newGroupHead: "Neue Gruppe",
  newGroupText: "Leg eine Gruppe an und gib den Code an deine Freunde weiter. Alle, die ihn eingeben, sind in derselben Bestenliste.",
  newGroup: "Gruppe anlegen",
  yourGroup: "Deine Gruppe",
  shareCode: "Gib diesen Code an deine Freunde weiter.",
  openBoard: "Bestenliste ansehen",
  leaveGroup: "Gruppe verlassen",
  confirmLeave: "Gruppe wirklich verlassen? Du verschwindest aus der Bestenliste. Mit dem Code kannst du jederzeit wieder beitreten.",
  codeInvalid: "Ein Gruppencode hat sechs Zeichen, zum Beispiel ABC DEF.",
  codeUnknown: "Diesen Gruppencode gibt es nicht. Schau noch einmal nach, ob er richtig ist.",
  groupOffline: "Gerade keine Verbindung. Versuch es gleich noch einmal.",
  groupFailed: "Das hat nicht geklappt.",
  // Read out by a screen reader; the card shows the two parts below it.
  standing: (place, of) => `Platz ${place} von ${of}`,
  placeNo: n => `${n}.`,
  placeOf: n => `von ${n}`,
  nobodyYet: "Diese Woche hat noch niemand Punkte",
  // The line under it, from board.rival(): how far to the next place. Only a
  // tie names someone; with whom one is level is not clear otherwise.
  rivalBehind: (gap, place) => `Noch ${gap === 1 ? "1 Punkt" : `${nf.format(gap)} Punkte`} bis Platz ${place}`,
  rivalAhead: gap => `${gap === 1 ? "1 Punkt" : `${nf.format(gap)} Punkte`} Vorsprung`,
  rivalTied: (name, others) =>
    `Gleich viele Punkte wie ${name}${others ? ` und ${others === 1 ? "noch jemand" : `${others} andere`}` : ""}`,
  rivalAlone: "Gib den Code an deine Freunde weiter.",
  thisWeek: "Diese Woche",
  allTime: "Insgesamt",
  // Answers, not questions: a second try in the same round counts as one more.
  answerCount: n => (n === 1 ? "1 Antwort" : `${nf.format(n)} Antworten`),
  perDay: n => `${nf.format(n)} pro Tag`,
  you: "(du)",
  boardOffline: "Gerade keine Verbindung. Du siehst den letzten Stand.",
  deleteAccount: "Konto löschen",
  notYetBuilt: "kommt noch",
  lessonsLoaded: n => (n === 1 ? "1 Lektion geladen" : `${n} Lektionen geladen`),
  version: v => `Version ${v}`,

  // glossary
  symbols: "Symbole",
  words: "Zahlen und Wörter",
  badges: "Abzeichen",
  explainRepeat: "Fragen, die heute wieder dran sind. Was du heute schon beantwortet hast, kommt frühestens morgen wieder.",
  explainBasics: "Die Kapitel zum Lesen. Wenn du ein Kapitel verstanden hast, werden die Übungen dazu freigeschaltet.",
  explainPractise: "Die Übungen der Lektion.",
  explainRemind: "Merkt dir die Frage vor, die du gerade siehst, oder das Kapitel, das du gerade liest. Du findest beides in der Lektion unter „Vorgemerkt“.",
  explainAsk: "Schreibt auf, was dir unklar ist. Du findest es in der Lektion unter „Meine Fragen“.",
  explainHistory: "Der Kalender zeigt dir, an welchen Tagen du geübt hast. Tippst du auf einen Tag, siehst du, was du geschafft hast.",
  germanyWord: "DE hinter einem Wort",
  explainGermany: "In Deutschland sagt man dazu ein anderes Wort. Tippe in der Übung auf das Wort, dann siehst du, welches.",
  barWord: "Der Balken",
  explainBar: "Er zeigt eine ganze Lektion. Der blasse Teil sind die Fragen, die du schon einmal beantwortet hast. Der kräftige Teil sind die, die davon sicher sitzen.",
  secureWord: "sicher",
  explainSecure: "Wie viel einer Lektion sitzt. Eine Frage gilt als sicher, wenn du sie an vier verschiedenen Tagen richtig beantwortet hast. Das dauert mindestens eine Woche.",
  dueWord: "zu wiederholen",
  explainDue: "Fragen, die heute wieder dran sind. Der Abstand wird mit jeder richtigen Antwort größer: 1, 2, 4, 7, 14, 30 Tage.",
  explainStreak: "Die Tage hintereinander, an denen du dein Tagesziel geschafft hast. Verpasst du einen Tag, fängt sie wieder von vorn an, außer ein Joker rettet sie.",
  explainWeekGoal: "An wie vielen Tagen du von Montag bis Sonntag dein Tagesziel schaffen willst. Unter Konto kannst du 4 bis 7 Tage einstellen.",
  explainJoker: "Rettet deine Serie, wenn du einen Tag verpasst. Du bekommst einen, wenn du dein Wochenziel erreichst. Mehr als 2 kannst du nicht haben.",
  streakBadgeWord: "Serien-Abzeichen",
  explainStreakBadges: "Für 7, 30 und 100 Tage in Folge. Du behältst sie für immer.",
  explainPoints: "10 Punkte für eine Frage, die du beim ersten Versuch richtig hast, 5 beim zweiten Versuch. Jede Frage zählt nur einmal am Tag. Dazu kommen Extrapunkte. Höchstens 1000 Punkte am Tag.",
  extrasWord: "Extrapunkte",
  explainExtras: "25 für eine Runde ohne Fehler, 30 für das Tagesziel, 20 für eine gemeisterte Frage.",
  masteredWord: "gemeistert",
  explainMastered: "Eine Frage, die erst nach 30 Tagen wiederkommt.",
  explainBoard: "Wer in deiner Gruppe wie viele Punkte hat.",
  dailyGoalWord: "Tagesziel",
  explainDailyGoal: "150 Punkte an einem Tag. Das sind zum Beispiel fünfzehn Fragen, die du beim ersten Versuch richtig hast. Erst dann zählt der Tag für die Serie.",
  explainBronze: "Du hast jede Übung einer Lektion mindestens eine Runde lang geübt und 70 % deiner Antworten waren richtig.",
  explainSilver: "Du hast jede Übung einer Lektion mindestens eine Runde lang geübt und 85 % deiner Antworten waren richtig.",
  explainGold: "Du hast jede Übung einer Lektion mindestens eine Runde lang geübt und 95 % deiner Antworten waren richtig. Ein Abzeichen behältst du für immer.",

  // how it works: one section per heading, one string per paragraph
  helpSections: [
    { title: "Eine Lektion", paragraphs: [
      "Jede Lektion hat zwei Teile: Grundlagen mit Kapiteln zum Lesen und Übungen zum Üben.",
      "Lies zuerst ein oder mehrere Kapitel. Wenn du ein Kapitel verstanden hast, tippst du unten auf „Verstanden“. Dann werden die Übungen dazu freigeschaltet.",
      "Tippst du auf eine Übung, deren Kapitel du noch nicht gelesen hast, öffnet sich das Kapitel von selbst."
    ] },
    { title: "Die Startseite", paragraphs: [
      "Oben auf der Startseite stehen Karten, die dir sagen, was du jetzt tun kannst.",
      "Die Karte „Wiederholen“ zeigt, was du heute wiederholen sollst.",
      "Die andere Karte wechselt. Hast du ein Kapitel noch nicht gelesen, steht dort „Neu“ oder „Weiterlesen“, ganz am Anfang „Starte hier“. Hast du alles gelesen, steht dort „Üben“ mit einer Übung, die du noch nicht gemacht hast. Und wenn es nichts Neues mehr gibt, steht dort „Nachlesen“.",
      "Unter „Diese Woche“ stehen dein Wochenziel und, wenn du in einer Gruppe bist, dein Platz in der Bestenliste."
    ] },
    { title: "Eine Runde", paragraphs: [
      "Eine Runde ist eine Reihe von Fragen, die du nacheinander beantwortest.",
      "Du startest eine Runde, wenn du auf eine Übung tippst oder auf „Wiederholen“. In einer Übung bekommst du Fragen aus genau dieser Übung. Bei „Wiederholen“ sind es Fragen, die heute wieder dran sind, auch aus mehreren Lektionen gemischt.",
      "Du gibst deine Antwort ein und tippst auf „Prüfen“. Dann siehst du gleich, ob sie stimmt. Oft steht auch eine kurze Erklärung dabei.",
      "Unter „Konto“ kannst du einstellen, dass die App Antworten zum Antippen selbst prüft und nach einer richtigen Antwort selbst zur nächsten Frage springt."
    ] },
    { title: "Versuch’s nochmal", paragraphs: [
      "Wenn du eine Frage falsch beantwortest, bekommst du sie am Ende der Runde noch einmal. Oben steht dann „Versuch’s nochmal“.",
      "Der Balken oben zeigt dir, welche Fragen du richtig oder falsch beantwortet hast. Bei der Wiederholung wird die Farbe dieser Fragen noch einmal angepasst.",
      "Eine richtige Antwort beim ersten Mal bringt 10 Punkte, beim zweiten Mal 5. Wann die Frage wiederkommt, hängt nur vom ersten Versuch ab."
    ] },
    { title: "Wiederholen", paragraphs: [
      "Die App fragt dich eine Frage nicht nur einmal. Sie kommt nach einem Tag wieder, dann nach 2, 4, 7, 14 und zuletzt nach 30 Tagen. Mit jeder richtigen Antwort wird der Abstand größer. Beantwortest du eine Frage falsch, kommt sie schon morgen wieder.",
      "Alles, was heute wieder dran ist, findest du auf der Startseite bei „Wiederholen“, aus allen Lektionen gemischt. Was du heute schon beantwortet hast, kommt frühestens morgen wieder.",
      "Wenn du eine Frage am selben Tag mehrmals richtig beantwortest, zählt nur die erste richtige Antwort für den Abstand. Fünf Runden am selben Abend machen eine Frage also nicht sicherer.",
      "Nach vier richtigen Antworten an verschiedenen Tagen gilt eine Frage als „sicher“."
    ] },
    { title: "Vormerken", paragraphs: [
      "Manche Fragen fallen dir immer wieder schwer. Die kannst du dir vormerken. Tippe dafür in einer Runde unten auf das Lesezeichen. Dann ist genau die Frage vorgemerkt, die du gerade siehst.",
      "Auch ein Kapitel kannst du vormerken, wenn du später noch einmal hineinschauen willst. Das Lesezeichen ist unten im Kapitel, neben dem Fragezeichen.",
      "Alle vorgemerkten Fragen findest du in der Lektion unter „Vorgemerkt“. Dort kannst du alle zusammen in einer Runde üben oder jede für sich, so oft du willst. Du kannst Fragen auch wieder von der Liste entfernen.",
      "Hast du eine vorgemerkte Frage oft genug richtig beantwortet, steht davor ein grüner Haken. Dann kannst du sie von der Liste entfernen, wenn du willst."
    ] },
    { title: "Meine Fragen", paragraphs: [
      "Wenn du etwas nicht verstehst, tippst du in einer Runde auf das Fragezeichen und schreibst auf, was dir unklar ist. Du findest deine Frage danach in der Lektion unter „Meine Fragen“, damit du sie nicht vergisst und sie später jemandem stellen kannst.",
      "Auch in jedem Kapitel der Grundlagen gibt es das Fragezeichen, unten neben „Verstanden“. Dort schreibst du auf, was du beim Lesen nicht verstehst.",
      "Hast du zu einer Aufgabe schon eine Frage geschrieben, ist das Fragezeichen in der Runde farbig. Tippst du darauf, siehst du deine Frage und kannst sie ändern.",
      "Unter „Meine Fragen“ steht über jeder Frage die Aufgabe, zu der du sie geschrieben hast. Tippst du auf eine Frage, kannst du sie ändern oder löschen. Mit dem Knopf daneben übst du genau diese Aufgabe noch einmal."
    ] },
    { title: "Punkte und Extrapunkte", paragraphs: [
      "Für jede richtige Antwort bekommst du Punkte: 10, wenn sie beim ersten Versuch stimmt, und 5 beim zweiten. Jede Frage bringt nur einmal am Tag Punkte.",
      "Extrapunkte gibt es zusätzlich:",
      "– 25 für eine Runde ohne Fehler, wenn sie mindestens fünf Fragen hat. Ohne Fehler heißt: Du hattest jede Frage beim ersten Versuch richtig. Das gibt es für jede Übung einmal am Tag, und für „Wiederholen“ auch einmal am Tag.",
      "– 30, wenn du dein Tagesziel schaffst. Einmal am Tag.",
      "– 20, wenn du eine Frage gemeistert hast. Das heißt: Du hast sie so oft hintereinander richtig beantwortet, dass sie erst nach 30 Tagen wiederkommt. Für jede Frage gibt es das nur einmal.",
      "Für vorgemerkte Fragen gibt es keine Extrapunkte für eine Runde ohne Fehler.",
      "An einem Tag kannst du höchstens 1000 Punkte sammeln. Extrapunkte zählen mit."
    ] },
    { title: "Tagesziel und Serie", paragraphs: [
      "Wenn du an einem Tag 150 Punkte erreichst, hast du dein Tagesziel geschafft.",
      "Jeden Tag, an dem du das Tagesziel schaffst, wird deine Serie um einen Tag länger. Verpasst du einen Tag, fängt die Serie wieder von vorn an, außer ein Joker rettet sie.",
      "Was die Symbole, Zahlen und Abzeichen bedeuten, steht unter „Was bedeutet was?“."
    ] },
    { title: "Wochenziel und Joker", paragraphs: [
      "Dein Wochenziel sagt, an wie vielen Tagen du von Montag bis Sonntag dein Tagesziel schaffen willst. Am Anfang sind es 5 Tage. Unter Konto kannst du es ändern, das gilt dann ab dem nächsten Montag.",
      "Erreichst du dein Wochenziel, bekommst du einen Joker. Du kannst höchstens 2 Joker haben.",
      "Verpasst du danach einen Tag, wird ein Joker von selbst eingesetzt und deine Serie bleibt. Der verpasste Tag zählt aber nicht mit. Für zwei verpasste Tage brauchst du zwei Joker. Reichen deine Joker nicht, endet die Serie. Die Joker behältst du dann."
    ] },
    { title: "Konto", paragraphs: [
      "Mit einem Konto ist dein Fortschritt auf jedem Gerät da, auf dem du dich einloggst. Ohne Konto bleibt er nur auf diesem Gerät.",
      "Loggst du dich aus, ist die App auf diesem Gerät leer. Dein Fortschritt ist nicht weg: Sobald du dich wieder einloggst, ist alles wieder da.",
      "Übst du, während niemand eingeloggt ist, kommen diese Punkte in das Konto, mit dem sich danach jemand auf diesem Gerät einloggt."
    ] },
    { title: "Gruppe und Bestenliste", paragraphs: [
      "In einer Gruppe spielst du mit deinen Freunden um Punkte. Jede Gruppe hat einen Gruppencode aus sechs Zeichen. Wer eine Gruppe anlegt, bekommt den Code und gibt ihn weiter. Wer ihn unter Konto → „Bestenliste“ eingibt, ist in derselben Gruppe. Dafür brauchst du ein Konto.",
      "Auf der Startseite siehst du dann, auf welchem Platz du diese Woche stehst. Tippst du darauf, öffnet sich die ganze Bestenliste.",
      "„Diese Woche“ zählt deine Punkte von Montag bis heute. Am Montag fängt jede Woche wieder bei null an.",
      "„Insgesamt“ zählt deine Punkte pro Tag, seit du angefangen hast. Auch Tage, an denen du nicht übst, zählen mit. Wer jeden Tag ein bisschen übt, steht so weiter oben als jemand, der nur einmal sehr viel geübt hat.",
      "Die anderen in deiner Gruppe sehen deinen Namen, deinen Avatar, deine Punkte, wie viele Antworten du diese Woche gegeben hast und deine Serie. Deine Fehler, was du geantwortet hast, „Meine Fragen“, „Vorgemerkt“ und womit du dich einloggst, sehen sie nicht. Niemand außerhalb deiner Gruppe sieht etwas.",
      "Die Punkte der anderen kommen an, sobald ihre App wieder Verbindung hat.",
      "Unter Konto → „Bestenliste“ kannst du die Gruppe jederzeit verlassen."
    ] }
  ],

  // badges
  badge: { bronze: "Bronze", silver: "Silber", gold: "Gold" },

  notBuiltYet: name => `„${name}“ ist noch nicht gebaut.`,
  // the welcome screen, shown once
  welcome: {
    title: "Willkommen!",
    lead: "Deutsch lernen, jeden Tag ein bisschen.",
    points: [
      { icon: "book", head: "Lernen", text: "Lektionen erklären ein Thema, das du danach üben kannst." },
      { icon: "repeat", head: "Wiederholen", text: "Jeden Tag ein bisschen, damit es im Kopf bleibt." },
      { icon: "people", head: "Spaß haben", text: "Lerne zusammen mit Freunden: Wer sammelt die meisten Punkte?" }
    ],
    start: "Los geht’s",
    withAccount: "Mit Konto starten",
    accountNote: "Mit einem Konto kommt dein Fortschritt auf jedes Gerät mit. Du kannst es auch später im Konto anlegen.",
    loggedOutNote: "Du bist ausgeloggt. Log dich wieder ein, damit dein Fortschritt wieder da ist."
  },

  loading: "Einen Moment …",
  loadFailed: "Die Lektionen ließen sich nicht laden.",
  retry: "Noch einmal versuchen"
};
