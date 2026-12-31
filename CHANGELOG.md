# Changelog

What changed in each version of the app, for the people working on it. The
learner's version of this list, in German and in their words, is
`app/changes.js`, shown in the app under Konto → Was ist neu.

`tools/release.mjs` refuses a version that has no entry in both files. Write
the entry as part of the work, not after it.

Versions are `major.minor.patch`: `0.x.y` while the app is in beta. The last
number for fixes, the middle one for something new. Commits on `scaffold`
between releases are not listed one by one.

## 0.7.1 — 2026-12-31

### Changed
- Example sentences in lessons 1032 and 3083 that sounded written for small
  children are more neutral: 19 exercise items and some chapter examples, with
  more varied names. Keys, blanks, options and answer positions are as they
  were, so progress stays; only the build item `u8-p3fp` has a new card
  (*zu Julia*).
- `gloss` follows where its word is gone (*Prüfung*, *gratulieren*), and three
  `inGermany` notes went with *Bub* and *Schularbeit*.

## 0.7.0 — 2026-12-16

### Added
- The weekly goal: on how many days from Monday to Sunday the day's goal is
  to be reached, 4 to 7, 5 until chosen (Konto → Üben). A new choice applies
  from next Monday; `state.weekGoals` keeps which goal applied from when.
- Jokers: a week that reaches its goal brings one, at most 2 in stock. They
  cover missed days by themselves, but only when there are enough for the
  whole gap, and only days after the one they were earned on. A covered day
  keeps the streak and does not add to it. Counting begins with the week the
  version is first opened (`state.jokersFrom`).
- `app/streak.js` reads streak, jokers and the week from the day log. Jokers
  are not stored, so two offline devices can neither earn nor spend one
  twice. The other side of that: a day that arrives from another device can
  change which gap a joker covered, and so shorten a streak.
- Badges for streaks of 7, 30 and 100 days, kept in `state.streakBadges` with
  the day of each, earlier streaks included. Setting the points back keeps
  them; the jokers go, since the log does.
- Glossary and "So funktioniert's" explain all three.

### Changed
- The history screen is one view instead of the tabs "Kalender" and "Liste".
  A streak card holds the streak, the jokers (a tap explains them) and the
  badges as stops on a line. Below it is this week, and a button unfolds the
  month. Days of a streak join into a band, a covered day shows a shield, a
  badge sits on its day, and a day short of its goal is filled by its share.
  Every day up to today can be tapped, and so can the flag of a week that
  reached its goal. Days, points and the longest streak have a card of their
  own. The list of the last 30 days is gone; three recent days remain.
- `history.js` gained `dayFacts`, `monthWeeks` and `badgeLine`; `streakOf`
  also returns `weeks`, from the week counting began.
- Home screen: the weekly goal and the leaderboard card stand under a heading
  "Diese Woche", in the build of the day's cards but slimmer. The leaderboard
  card gives the gap to the next place rather than to a person; `rival()`
  returns `place` for that.
- `currentStreak` and `longestStreak` moved from `history.js` into
  `streakOf`, `weekStart` from `board.js` to `scheduler.js`.

### Note
- A device still on 0.6.0 drops the new fields when it syncs and writes a
  streak without jokers to the group. The next sync of an updated device puts
  both right. Update all devices of a learner.

## 0.6.0 — 2026-12-16

### Added
- The leaderboard. A learner with an account starts a group or joins one by a
  six-character code (Konto → Bestenliste), and is in one group at most. The
  list has two views: this week's points, Monday to today, and points per
  calendar day since the first day, divided by at least seven. Equal numbers
  share a place. The numbers come from `app/board.js` (no DOM), the screens
  from `app/views/leaderboard.js`. The home screen shows the week's place and
  the gap to the next learner as a card that opens the list.
- `public/{uid}`: what a group sees of a learner (name, avatar, group, week,
  points, answers, first day, streak). Written with the private document, only
  while `settings.group` is set, and deleted on leaving and with the account.
  `codes/{code}` holds the groups. `firestore.rules` lets only members of the
  same group read an entry; tested with `tools/test-rules.mjs` against the
  emulator and deployed before this release.
- Extra points ("Extrapunkte"): 25 for a round of at least five questions
  without a mistake, once per exercise and day; 30 for the day's goal, once a
  day; 20 for a question reaching the top level, once ever. They are marks in
  the day's log (`extras`), not part of a device's count, so two devices
  merged never pay one twice. Rounds of bookmarked or single saved questions
  pay no round extra. The end of a round names what it paid.
- Accounts without an email address: a user name, stored as
  `<name>@example.com`. Logging in takes anything without an "@" as a user
  name. Such a password cannot be reset by mail.
- "So funktioniert's" has sections on points, the account and the group.

### Changed
- A day pays at most 1000 points, up from 600 (`DAILY_MAX`).
- Logging out asks first and empties the device. The account's copy is set
  aside and merged back at the next login.
- "Anmelden"/"Abmelden" are now "Einloggen"/"Ausloggen", and failed logins
  say why in German instead of showing Firebase's code.
- A name, once given, can be changed but not emptied: the group's list needs
  one. Saving it no longer redraws the page, which used to swallow the next tap.
- No avatar until one is chosen; an outline figure stands in.
- Verlauf and the leaderboard say "Antworten" instead of "Fragen" for what
  they always counted: every answer, second tries included.

### Fixed
- In Android browsers that shrink the page for the keyboard (Chrome lays it
  over the page), the foot of a round slid up over the question. A round now
  keeps its full height while typing, so the foot stays covered as in Chrome
  (`app/views/keyboard.js`, `--held-height`). The question does not move
  either: the sizes for short screens follow the round's height, not the
  window's, the field is only scrolled to when it is out of sight, and the
  verdict scrolls the middle of the round, never the page.
- Tapping a word for its English no longer opens the keyboard. The answer
  field had the focus without its keyboard, and Android opens it on the next
  touch anywhere. With the keyboard already up, typing goes on as before.

### Note
- A copy still on 0.5.x that syncs the same account writes the state back
  without `group` and `extras`. A device on 0.6.0 that still has them puts
  them back at its next sync, but every device should update.

## 0.5.2 — 2026-12-13

### Fixed
- The sheets over a question (a chapter opened with Grundlagen, and „Ich habe
  eine Frage“) scroll with one finger again. `.sheet-screen` had only a
  `min-height`, so the sheet grew to its full length and the page scrolled;
  a drag that began on `.sheet-body` (`overflow-y: auto`, `overscroll-behavior:
  contain`, nothing to scroll) was held there and moved nothing. It is now
  exactly `100dvh`, so the body is the scroller and the foot stays on screen.

## 0.5.1 — 2026-12-13

### Added
- A learner's points can be set back to nothing, and it sticks on every
  device. The saved state has `resetAt` (ms, 0 = never); `resetPoints(state,
  at)` in `app/state.js` drops the log before that day, `pointsBase` and
  `best`, and keeps questions, chapters, bookmarks, notes, badges and
  settings. Merging applies it to the copy that has not seen the reset, so an
  old phone cannot bring the points back; days from the reset's day on count.
  There is no button for it: it is set on the account's cloud copy. A copy
  still on 0.5.0 drops the field when it syncs, so a reset is set only once
  the learner's devices run 0.5.1.

## 0.5.0 — 2026-12-13

### Added
- Every exercise item of lessons 1032 and 3083 is rewritten around one word
  from the learner's B1 word list, named with its English meaning in the new
  optional item field `gloss: { word, en }` (`lessons/FORMAT.md`). 1032 has
  213 items, 3083 has 234. All rewritten items have new keys, none reused
  from any earlier commit, so their progress starts over; points and badges
  stay. Exercise u3 of both lessons asks only for the case after a bare verb
  or preposition: its questions and keys are unchanged, and 3083 u3 gains 19
  verbs.
- Konto → Üben has a switch "Wörter auf Englisch zeigen", off by default
  (`settings.showEnglish`, merged like the other settings by its time). On,
  the list word of an item with a `gloss` is underlined, dotted, where it
  stands: in the sentence, else in the hint (a verb's base form is only
  there). The whole written word is marked, so "Zeugen" for "Zeuge". A tap
  opens a small bubble with the English above the word, or below it where the
  top of the screen would cut it off. The bubble lets touches through and
  closes on the next one, and the tap does not take the focus from a typing
  field. A word that stands only on a card of a sentence to build gets a
  pill under the cards instead, since a card is tapped to build; the pill
  opens in place and stays open while building.
- Austrian words. The learner lives in Austria, so sentences use the word
  said there, and a new optional item field `inGermany: { "Topfen": "Quark" }`
  names the German one. Such a word carries a small raised "DE" in the
  accent and is tappable for everyone, English switched on or not; the
  bubble says "in Deutschland: Quark", after the English where both apply.
  Changed: Quark → Topfen, Januar → Jänner, Junge → Bub, Rentner →
  Pensionist, Klassenarbeit → Schularbeit, Krankenwagen → Rettung,
  Fahrkarte → Fahrschein, Nachtisch → Nachspeise; in chapters Brötchen →
  Semmeln, Junge → Bub, Schrank → Kasten, Stuhl → Sessel; "lecker" → "gut".
  Three questions got a new answer and so a new key: 3083 u4 "auf {die}
  Rettung" (`u4-b547`), 1032 u1 "Statt {der} Nachspeise" (`u1-2knp`) and the
  3083 u8 sentence "Ich warte auf die Nachspeise" (`u8-rkzx`). Where the list
  word is the German one, `coverage` follows `inGermany` to it. The glossary
  explains the DE.
- A chapter can be bookmarked, with the same bookmark as a question, at the
  foot of the chapter. Bookmarked chapters are listed under "Vorgemerkt"
  above the questions and stored in `reminders` as
  `<lesson>:chapter:<chapter id>`. Chapter ids are now as permanent as item
  keys.
- Every chapter page has the bookmark and the question mark at its foot,
  whether opened from Grundlagen, Vorgemerkt or Meine Fragen; only the big
  button and the way back depend on where it was opened (`chapterScreen` in
  `app/main.js`). From Meine Fragen the question mark opens the question it
  came from, and the question sheet closes back to the same chapter page.
- Lesson 1032 has a chapter of its own for the short forms (zum, im, ins).
- Long chapters have jump buttons to their sections after the introduction;
  folding headings look like buttons, and a plain h3 is a non-folding
  subheading. Genitiv has a colour of its own.

### Changed
- The chapters of both lessons were reviewed on a phone: nothing scrolls
  sideways, each chapter opens with an example and closes with a "Schau
  genau hin", and example sentences that were exercise items word for word
  are replaced.
- "Zurück zu Vorgemerkt" is now "Zu Vorgemerkt", like "Zu meinen Fragen".
- With two round buttons beside it, the chapter button's "· Kapitel 3" drops
  out when it no longer fits (a larger phone font) instead of wrapping: each
  line of the button is as tall as the button, and a second line is clipped.
- Items are mixed by answer in the file. Unseen items are drawn in file
  order and a round is not shuffled, so 1032 u4 (all "einfach" first, as
  rewritten) and 3083 u3 (all Akkusativ first, since the lesson was made)
  gave first rounds with one answer throughout; 3083 u1 and u2 had long
  stretches too. `check-lesson.mjs` now refuses five items in a row with the
  same answer. Where items carry their own options, the right one moved
  through the positions in a cycle (1032 u7: 0, 1, 0, 1 …; 3083 u6: 0, 1,
  2 …); it is now placed irregularly, and the checker refuses a cycle or four
  in the same place running. 1032 u3 is spread more evenly too. Keys are
  unchanged.
- `tools/wordlist.mjs` gains `coverage` and `suggest`; `check-lesson.mjs`
  validates `gloss`. `test-run.mjs` checks the evenness of the due pile as
  the mean over eight simulated runs instead of one.

## 0.4.3 — 2026-12-11

### Changed
- The button under each chapter is quieter: the plain surface of a wide
  button instead of the accent fill, with an accent tick, "Verstanden" in
  bold and the next chapter after it in muted text ("✓ Verstanden ·
  Kapitel 3"). It was "Verstanden · Weiter zu Kapitel 3" on the accent fill,
  which broke inside its words on a phone with a larger system font once the
  question mark took room beside it. The shorter label stays on one line at
  390 px up to a 125 % font. `t.nextChapter` is gone; the label uses
  `t.chapterNo`.

## 0.4.2 — 2026-12-11

### Fixed
- The answer field of a typing question is an editable span
  (`contenteditable="plaintext-only"`, `role="textbox"`) instead of an
  `<input>`. Chrome on Android put its autofill strip (key, card, location)
  over the keyboard for every form field, `autocomplete="off"` or not. Enter
  is also caught as `beforeinput`, for keyboards that send no key event, and
  a pasted line break becomes a space. The field carries `data-focus`, so the
  redraw after Prüfen no longer moves the focus to the first tool.

Tried during 0.4.2 and taken out again before release: shrinking the page
above the keyboard (`interactive-widget=resizes-content`) with a one-row foot
on short screens. The foot jumped each time the keyboard opened and closed;
the keyboard's own Enter key checks the answer anyway. The keyboard covers the
foot, as in 0.4.1.

### Changed
- Lesson 1032, "Wo oder wohin?": the instruction is cut from 180 to 82
  characters. It also no longer mentions brackets, which the app never shows.
- Lesson 1032, "Artikel nach Präpositionen": the instruction says the noun
  stands under the sentence, where the app shows it, instead of in brackets.

## 0.4.1 — 2026-12-10

### Changed
- The welcome screen's third line is headed "Spaß haben" instead of "Spaß".

## 0.4.0 — 2026-12-10

From the first round of feedback by the learner.

### Added
- A home icon in the top right of every screen whose back link leads
  somewhere other than home: chapter list, chapter page, exercise list, the
  lesson's questions and bookmarks, the glossary and the new pages, and the end
  of a round after an exercise.
- The chapter page names its lesson above the chapter title. The home
  screen's "Neu" card opens a chapter directly, past the lesson page, and
  nothing said which lesson it was.
- "Versuch's nochmal": a missed question comes back once at the end of the
  round, under that label, instead of three questions later. The label is a
  banner above the exercise in the wrong colour, with which retry this is
  ("Frage 1 von 3, die du falsch hattest"). The progress
  bar has a state per question: right, missed (faint wrong colour), being
  retried (ringed), right on the second try (dimmed accent), wrong twice.
  Pure logic in `app/run.js` (`retryLater`, `retrying`, `segments`,
  `retryCount`), tested in `tools/test-run.mjs`.
- Bookmarks on single questions. Stored in `reminders` under
  `<lessonId>:<itemKey>`, so `clean` and the merge rules are unchanged. Listed
  per lesson under "Vorgemerkt" on the lesson page, with a round of all of
  them (`#/lesson/<id>/marked/run`, `markedRound` in `app/run.js`).
- "Was ist neu" (`#/account/changes`, from `app/changes.js`) and "So
  funktioniert's" (`#/account/help`, written for children: lessons, home screen, rounds, retry, repeating, bookmarks, own questions, points), both under Konto → Mehr. The version
  line in Konto opens "Was ist neu".
- This file, and the check in `tools/release.mjs` that both changelogs have
  an entry for the version being released.
- A welcome screen (`app/views/welcome.js`, drawn after
  `design/welcome.html`), shown in place of the home screen until it has been
  seen once: the avatar in a progress ring with badges, a streak and points
  around it, three lines on lessons, repeating and friends, the avatar picker,
  "Los geht’s", and "Mit Konto starten" with a line on what an account is
  for. That button opens Konto at `#/account/signin`, which focuses the
  email field; it is left out when signed in or when Firebase is not
  available. Either button marks the screen as seen. No name field:
  nothing shows the name yet; the leaderboard will ask for it.
  Seen is `settings.welcomedAt`, the time it was first left, 0 for
  not yet. A copy without the field counts as not seen, so learners who used
  the app before also see it once. Merging keeps the earliest real time on
  either side; `tools/test-merge.mjs` checks that seen is never undone.
- Until anything is read or answered, the home screen's first-chapter card
  says "Starte hier" instead of "Neu".
- Meine Fragen shows the task each question was asked about, above the
  question. A saved question now stores `itemKey`; older ones get it back from
  their id (`<itemKey>-<ms>`) in `clean`.
- A saved question can be reworded or deleted: tapping it opens the ask sheet
  at `#/lesson/<id>/questions/<questionId>`, filled in. Edits carry
  `changedAt`; on merge a removal still wins, then the later wording, then the
  text that sorts first, so both directions agree (`tools/test-merge.mjs`).

### Changed
- The home screen's lesson filters are hidden below five lessons
  (`FILTERS_FROM` in `app/views/lesson-list.js`). A "Lektionen" heading sits
  between the day's cards and the lesson list, since without the filters
  nothing separated the two.
- The lesson page's two small buttons show whether anything is behind them:
  in the accent (text and edge) when there are questions or bookmarks, a
  greyed "Keine Fragen" / "Nichts vorgemerkt" label that does not open when
  there are none. Neither shows a count any more.
- Below 760px of height the lesson page's big buttons drop their fixed
  height and shrink their rings, so the whole page fits in a phone browser
  with its address bar and toolbar showing.
- The button beside a saved question practises that one task
  (`#/lesson/<id>/questions/<questionId>/run`, `singleRound` in
  `app/run.js`) instead of starting a whole round of its exercise. Leaving
  the round or finishing it leads straight back to Meine Fragen, without the
  end-of-round screen unless a badge or the day's goal was won; its last
  button says where it goes instead of "Runde beenden". The delete button on
  the row moved into the sheet.
- In a round, the question-mark button is drawn in the accent when a live
  question exists on that task (matched by `lessonId` and `itemKey`), and
  opens the newest one in the sheet, filled in, to change or delete, instead
  of starting a second note.
- A bookmarked question's bookmark button is drawn in the accent, like the
  question mark above, instead of the rare (gold) colour, which is kept for
  something won.
- The same for bookmarks: each row under "Vorgemerkt" has a button that
  practises that one question (`#/lesson/<id>/marked/<itemKey>/run`) and
  leads straight back to the list. The round of all bookmarks ends there too
  ("Zurück zu Vorgemerkt" instead of the next helping or the lessons).
- Each bookmark under "Vorgemerkt" shows the day it was set, like a saved
  question. It is the bookmark's `changedAt`; no new field.
- A bookmark whose question has become secure (`isSettled`) gets a green
  check mark in front of its sentence ("sicher" for screen readers), so the
  list shows what could come off it. It is not removed by itself.
- Questions while reading: a question mark beside the chapter's
  "Verstanden" button, in the foot that stays on screen while reading
  (`#/lesson/<id>/chapter/<chapterId>/ask`), lit when a question on that
  chapter exists, opening it the same way as in a round. Stored with
  `chapterId` instead of `where`/`itemKey`; ids start `chapter-`. Under Meine
  Fragen such a question shows the chapter and a book button that opens it
  (`…/questions/<questionId>/chapter`), whose button leads back to the list.
  Not on the chapter sheet over a round, which has its own question mark.

### Fixed
- The task shown dimmed behind the ask sheet and the chapter sheet during a
  round showed the lesson's raw text, answers in braces included
  ("Er ärgert sich {über} den Stau"). It now leaves the blanks open, and
  shows nothing for a sentence to build.

### Removed
- "Sicherung speichern" in Konto. It downloaded the state as JSON but nothing
  could read it back in; the account covers what it was for.
- Bookmarks on whole exercises: the bookmark button, the flag on the exercise
  list and the "Vorgemerkt" list in Konto. Saved exercise bookmarks
  (`"3083:u7"`) stay in the stored state and still merge, but match no
  question and are not shown.

## 0.3.1 — 2026-12-08

### Changed
- The installed app shows its full name under the icon.

## 0.3.0 — 2026-12-08

The first version served from `main`. (0.2.4 was set on `scaffold` and never
released.)

### Added
- Lesson 1032, Zweiteilige Präpositionen.
- A gap can hold more than one blank; every blank must be right.
- Avatars: 22 pictures to choose from, shown beside the name and in place of
  the person glyph.
- "Automatisch prüfen" checks tapped answers by themselves; "Automatisch
  weiter" moves on after a right answer (off, instant, 3, 5 or 10 seconds).

### Changed
- The profile (name, avatar, colour) is locked while signed out on a device
  that belongs to an account. The account screen says an account is optional.
- App icons: the figure is centred; the browser tab has its own icon.

### Fixed
- An app opened offline connects to Firebase once it is back online.

## 0.2.3 — 2026-12-01

### Changed
- The checkmark at the end of a plain round is larger and heavier.

## 0.2.2 — 2026-12-01

### Changed
- A plain round end shows a quiet checkmark instead of a star.

## 0.2.1 — 2026-12-01

### Changed
- Shorter round-end buttons, and a shorter note on an exercise that is not
  open yet.

## 0.2.0 — 2026-12-01

### Changed
- Only the first answer of a day moves a question up the schedule.
- The day is counted per device, and the streak is read from the day log.
- The daily goal is celebrated only in the round that reached it.
- Badges are for the whole lesson; a second try pays half.
- Reviewed German wording throughout; all interface strings in `app/text.js`.

### Fixed
- Progress is never written to the cloud before the remote copy was read.
- A folded group in a chapter ends at any heading, tip or rule box.
- Focus survives redraws; sheets and the verdict work with a screen reader;
  the verdict scrolls into view after Prüfen.
- Text on and in the accent colour meets AA contrast.

## 0.1.2 — 2026-12-01

### Fixed
- Progress is not written up before the remote copy has been read.
- Unselected filters carry `aria-pressed="false"`.

## 0.1.1 — 2026-12-01

### Changed
- A waiting update shows on whatever screen is open, except during a round.

## 0.1.0 — 2026-11-30

The first numbered version.

### Added
- Lesson 3083 with its chapters and exercises: gaps, choices and sentences
  built from cards.
- Spaced repetition with levels of 1, 2, 4, 7, 14 and 30 days; a missed
  question comes back once in the same round.
- Home screen with the day's round (Wiederholen, then something new), lesson
  page, chapter list and sheet, exercise list, the focus run and the round
  end.
- History with calendar and list; account screen with the glossary and the
  colour choice; "Meine Fragen".
- Sign-in with Firebase, progress mirrored to Firestore and merged across
  devices.
- Installable, starts without a network, says when an update is waiting;
  kill switch in `sw.js`.
