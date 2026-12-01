# Handoff: let a gap hold more than one blank

Read `CLAUDE.md` first — it holds the rules this project is built on — and the
`Stand` section of `PLAN.md` for where things are. `PLAN.md` is the one German
document; everything else, including your commit messages, is English. The
lesson content stays German: it is the material.

This replaces the review brief that used to live here. That review is done and
its findings are fixed.

## What is wrong

A `gap` item can only carry one blank. `app/answers.js` opens with

    const GAP = /\{([^}]*)\}/;

no `g` flag, and `gapParts` returns exactly two pieces — the text before the
blank and the text after it. Everything downstream assumes one answer per item.

Lesson 1032 needs two. Its exercise u5 teaches two-part prepositions, where the
two parts sit at two different places in the sentence:

    Von nächster Woche an arbeite ich im Homeoffice.
    Bis auf den Nachtisch hat mir alles geschmeckt.

The exercise was written with both parts blank. It had to be cut down to one
blank to fit the engine, which is why u5 currently prints the first part and
asks only for the second. The whole point of the exercise is that the learner
places *both* parts, so the engine should grow instead.

## What to build

Make `gap` take any number of blanks. One blank is then just the case n = 1, so
nothing about lesson 3083 changes.

### The one interaction rule

With a word bank the learner taps chips. Do not invent a focused-slot concept.
One rule covers it:

> Tapping a chip that is already placed frees its slot. Otherwise the chip goes
> into the **first free** slot.

If every slot is full, a tap does nothing. Do not replace the last-placed word —
that would destroy an answer the learner may already have got right.

This is the rule `builder()` in `app/views/run.js` already uses for build items,
so the learner meets it in u8 as well. Mirror that function rather than writing
a second interaction from scratch.

### Decisions already taken — do not reopen

* The bank holds each word **once, lowercase**: `same()` in `app/answers.js`
  ignores case, so a bank with both `Von` and `von` would offer two chips that
  are both right. A lowercase word in a sentence-initial slot is the accepted
  cost; the solution line after a mistake still shows the proper spelling.
* No item in u5 needs the same word in both of its slots. Checked.
* Keep the existing u5 item keys in `lessons/1032.js`. The sentences change but
  the questions do not, and nothing has been released or practised against them.

## The files

`app/answers.js`
* `GAP` global; `gapAnswers(item)` returns one list of accepted spellings per
  blank (so `[["Von"], ["an"]]`), `gapParts(item)` returns n + 1 pieces.
* `checkGap` takes the learner's values and wants every blank right.
* `solutionOf` joins the first spelling of each blank, so it stays a string —
  `app/main.js` line 362 prints it straight into the "wrong" line.
* These are the signatures every caller reads; changing their shape is the
  actual work, and the file has no DOM, no state and no scheduling in it on
  purpose. Keep it that way.

`app/views/run.js`
* `question()` interleaves the n + 1 text pieces with n slots.
* `gapWidth()` is currently one width for the item; it needs one per blank.
* The response becomes an array (`null` for an empty slot). `ready` at line 145
  must require every slot filled before "Prüfen" is live.
* Mark each slot right or wrong, not just the item.
* `onRespond` / `onType` in `app/main.js` (lines 347–349) only store the value,
  so an array passes through untouched.

`app/run.js` and the scheduler are **not** in scope. Scoring is per item through
its `key`, so progress, points, streak and merge stay exactly as they are. There
is no migration here.

`lessons/1032.js`
* Restore u5 to the 24 items below, both parts blank, with the bank
  `["an", "auf", "aus", "bis", "hin", "innerhalb", "von", "zum", "zur"]`
  and the instruction
  `"Schreib die beiden Teile in die Lücken. Stehen sie zusammen oder getrennt? Achtung: zu + dem = zum, zu + der = zur."`
* Title back to `"Zweiteilige Präpositionen einsetzen"`, short title
  `"Zweiteilige einsetzen"`. `pick`, `difficulty` and `needs` are unchanged.

`lessons/FORMAT.md`
* Document that a gap may carry several blanks, and that a bank fills them in
  order. Say that every blank must be right for the item to count.

`tools/test-answers.mjs`
* The unit checks at lines 32–35 and 61 assert the old one-blank shapes.
* The sweep at the end builds a response per mode (lines 72–77); `type` and
  `pick` now need one value per blank.
* Add checks for a two-blank item: both right, first wrong, second wrong, and
  that freeing a slot by tapping again leaves the other slot alone.

`tools/test-run.mjs` plays rounds over 3083 only, so it should stay green
untouched. If it does not, something in the n = 1 path moved.

## The 24 items for u5

    { text: "{Von} nächster Woche {an} arbeite ich im Homeoffice.", why: "von … an = ab (Startpunkt in der Zeit)" },
    { text: "{Innerhalb} {von} drei Stunden war alles fertig.", why: "innerhalb von = nicht länger als" },
    { text: "{Auf} ihre Bitte {hin} habe ich das Fenster geschlossen.", why: "auf … hin = als Reaktion auf" },
    { text: "{Bis} {auf} den Nachtisch hat mir alles geschmeckt.", why: "bis auf = außer" },
    { text: "{Von} meinem Balkon {aus} sieht man die Berge.", why: "von … aus = Ausgangspunkt" },
    { text: "{Bis} {zum} Bahnhof sind es nur fünf Minuten.", why: "bis zu + dem = bis zum (Endpunkt)" },
    { text: "{Von} mir {aus} kann das Meeting jetzt stattfinden.", why: "von mir aus = ich bin einverstanden" },
    { text: "{Von} Montag {an} arbeite ich in eurem Team.", why: "von … an = ab Montag" },
    { text: "{Bis} {auf} Jens sind heute alle anwesend.", why: "bis auf Jens = alle außer Jens" },
    { text: "Bitte sag mir {innerhalb} {von} zwei Tagen Bescheid.", why: "innerhalb von = in maximal zwei Tagen" },
    { text: "{Auf} deinen Rat {hin} verschieben wir die Deadline.", why: "auf … hin = weil du es geraten hast" },
    { text: "{Bis} {zur} nächsten Haltestelle gehe ich zu Fuß.", why: "bis zu + der = bis zur" },
    { text: "{Von} hier {aus} sind es nur zwei Kilometer.", why: "von … aus = Ausgangspunkt" },
    { text: "{Bis} {auf} einen kleinen Fehler war alles richtig.", why: "bis auf = außer" },
    { text: "{Auf} seine Frage {hin} habe ich ihm alles erklärt.", why: "auf … hin = als Reaktion auf die Frage" },
    { text: "{Von} Anfang {an} hat mir die Arbeit Spaß gemacht.", why: "von … an = seit dem Start" },
    { text: "Der Techniker kommt {innerhalb} {von} 24 Stunden.", why: "innerhalb von = nicht später als" },
    { text: "{Bis} {zum} Wochenende muss der Bericht fertig sein.", why: "bis zu + dem = bis zum" },
    { text: "{Von} jetzt {an} trinke ich keinen Kaffee mehr.", why: "von … an = ab jetzt" },
    { text: "{Bis} {auf} meine Mutter mögen alle Fisch.", why: "bis auf = alle außer meiner Mutter" },
    { text: "{Von} unserem Hotel {aus} kann man zum Strand laufen.", why: "von … aus = Ausgangspunkt" },
    { text: "{Auf} Wunsch der Kunden {hin} öffnet der Laden jetzt früher.", why: "auf … hin = als Reaktion auf den Wunsch" },
    { text: "Wir müssen {innerhalb} {von} einer Woche umziehen.", why: "innerhalb von = in maximal einer Woche" },
    { text: "Ich laufe {bis} {zur} Ecke und warte dort.", why: "bis zu + der = bis zur" }

Each item keeps the key it has in `lessons/1032.js` today, in this order.

## Before you commit

    node tools/test-core.mjs
    node tools/test-answers.mjs
    node tools/test-history.mjs
    node tools/test-merge.mjs
    node tools/test-run.mjs
    node tools/check-lesson.mjs lessons/1032.js
    node tools/check-lesson.mjs lessons/3083.js
    node tools/build-index.mjs

`node tools/check-cache.mjs --strict` will ask for a release before main. That
is expected and not yours to do here.

Then open the app and play u5 on a narrow window: place both words, tap one
again to free its slot, place it in the other slot, and check that "Prüfen"
only wakes up when both slots are full. A test cannot see any of that.

You cannot push from a sandbox. Commit, and say so.
