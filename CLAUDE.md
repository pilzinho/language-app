# Working on this repo

A small German-learning app for one learner, built as an installable web app
served straight from GitHub Pages. Practice works offline; progress syncs
through Firebase so it follows the person across devices.

## Language

**Everything is English: code, identifiers, comments, file names, commit
messages, and documentation in this repo.** Three exceptions, all deliberate:

- The lesson content is German. It is the material.
- The app's own interface text is German, because the learner is German-speaking.
  Keep every such string in one place so a second language is a second file,
  never a hunt through the markup.
- `PLAN.md` is German, because it is written for Ferdi and was a German
  document before it moved into the repo. Keep writing it in German.

This includes **field names in the data**. These names end up as keys in
Firestore and in saved progress, and renaming them later forces a migration.
`title`, not `titel`. `dueAt`, not `faellig`.

## The rule that keeps this reversible

We chose plain HTML, CSS and JavaScript: no framework, no bundler, no
dependencies. A change is a changed file you push. That holds as long as one
boundary holds:

**The scheduler, the stored state and the derived numbers never touch the DOM.
The views never schedule anything.**

- `app/state.js` — load, save, migrate. No DOM.
- `app/scheduler.js` — levels, intervals, what is due, what a round draws. No DOM.
- `app/progress.js` — derived numbers for the screens. No DOM.
- `app/answers.js` — whether an answer is right. No DOM, no state.
- `app/history.js` — reading the day log into grids and totals. No DOM.
- `app/streak.js` — the streak, the weekly goal and the jokers, from the day log. No DOM.
- `app/run.js` — puts a round together and records what comes back. No DOM.
- `app/views/*` — build screens from what those return. No scheduling.
- `app/main.js` — the router, and the only place that holds mutable app state.

Keep that line and moving to React later is a rewrite of the views over a day,
with the heart of the app untouched. Blur it and the choice becomes permanent.

## Item keys are forever

Every exercise item carries a `key`. Progress is stored against it, in the
browser and in Firestore. **Never change an existing key**, and never reuse one
for a different question. Reordering, rewording and deleting other items must
leave the remaining keys alone. If a sentence changes enough to be a different
question, give it a new key and let the old one fall away.

## Lessons

`lessons/<id>.js`, one ES module per lesson. The contract is in
`lessons/FORMAT.md` — read it before touching a lesson file. Write for an adult
first, with children of 10 to 14 reading along: simple language, neutral
content, nothing childish (see "Writing chapters" there). Before committing:

```
node tools/check-lesson.mjs lessons/<id>.js
node tools/build-index.mjs
```

The checker is the contract. If it passes, the app can read the file.

## Tests

No framework, no dependencies: scripts that either print `ok` or exit 1.

```
node tools/test-core.mjs       # dates, scheduling, points, streak, progress
node tools/test-answers.mjs    # the answer rules, against the real lesson
node tools/test-history.mjs    # the calendar, including leap years
node tools/test-streak.mjs     # the streak, the weekly goal, jokers and streak badges
node tools/test-merge.mjs      # putting two devices' progress back together
node tools/test-run.mjs        # what a round is made of, over sixty days
node tools/test-firebase.mjs   # an app opened offline still connects once it is back online
node tools/check-cache.mjs     # the service worker's precache list vs. what the app loads
node tools/test-board.mjs      # weeks, points per day, places and what a group sees
```

The Firestore rules are tested against the emulator, which needs Java:

```
firebase emulators:exec --only firestore --project demo-language-app "node tools/test-rules.mjs"
```

Run it before every deploy of `firestore.rules`.

A new or renamed module also goes into `PRECACHE` in `sw.js`;
`check-cache.mjs` fails until it does.

## Releases

Installed copies only change when the version does. The app is versioned
`major.minor.patch`: `0.x.y` while it is in beta, `1.0.0` when it is not. Last
number for fixes, middle one for something new.

Before merging to `main` (which is what GitHub Pages serves):

```
node tools/release.mjs 0.1.1
node tools/check-cache.mjs --strict
```

`release.mjs` writes the version into `sw.js` and `app/version.js` (the
account screen shows it) and records a fingerprint of every file it covers.
While working, `check-cache.mjs` only warns when files have changed since the
last release; `--strict` fails. Commits on `scaffold` need no release each.

**Releasing is part of finishing the work, not a separate chore.** When a
piece of work changes what the learner gets, make the release
in the same go: pick the number by the rule above, write the version's entry
in both changelogs — `CHANGELOG.md` (English, for developers) and
`app/changes.js` (German, in the learner's words, shown under Konto → Was ist
neu) — run both commands, and say in the reply which version it is and why that
number. `release.mjs` refuses a version missing from either changelog. Changes that never reach
a phone (tools, docs, tests) get no release.

If a release goes wrong after it is live, the kill switch is described at the
top of `sw.js`.

`test-answers.mjs` checks that every item in the lesson has a reachable right
answer. That is the one a learner would otherwise find by being stuck forever.

`test-merge.mjs` ends with 300 random pairs of states rather than only the
cases someone thought of, and asserts the promise directly: no question lost,
no total lowered, no badge taken away, same answer whichever side is merged
into which. A merge bug costs a learner real work and leaves no trace.

Screens are checked in a browser at 390x844 against `design/`, which carries
the agreed measurements. Read values out of the artboard markup rather than
guessing them.

## Firebase

Project `language-app-406ec`, SDK 13.4.0, loaded as ES modules from
`https://www.gstatic.com/firebasejs/13.4.0/…`. The config in
`app/firebase-config.js` is public by design; what protects the data are the
Firestore rules and the authorised-domain list.

Collections: `users/{uid}/…` (private), `public/{uid}` (first name, weekly
points, streak, badges), `codes/{code}`, `nudges/{id}`, `questions/{id}`.

**Write the daily log from the first version**: one small record per day with
date, questions answered, how many were right, points, lessons touched and new
badges, one document per month. The history screen comes much later, but a
calendar cannot be filled in retrospect.

## The Firebase MCP server

Not needed for most work. Reach for it when a task touches Firestore rules, the
live data or the auth users — reading the deployed rules before changing them
is what caught a deploy that would have switched four collections off.

It is configured per tool, so the Claude desktop app having it says nothing
about Claude Code. For Claude Code:

```
npm install -g firebase-tools
firebase login
claude mcp add --scope local --transport stdio firebase -- cmd /c firebase mcp
```

Two things cost an evening the first time, both on Windows:

- **`npx` does not work as the command.** It is a `.cmd` shim, and the server is
  spawned without a shell, so it is never found. Hence `cmd /c`.
- **`npx -y firebase-tools@latest` corrupts the connection.** The install prints
  its progress to stdout, which is the channel the protocol speaks over. The
  server appears to start and then dies right after `initialize`. Installing
  globally once and calling the installed binary avoids it entirely.

`--scope local` keeps it in `~/.claude.json` for this project. `--scope project`
would write `.mcp.json`, which is shared through git — that file decides what
executes on whoever's machine, so it is deliberately not writable by an agent
working remotely. Add `--dir <path>` after `firebase mcp` to pin the server to
one Firebase project directory.

Firebase is not reachable from a sandboxed environment — only from this machine
and its browser. A sync error seen there says nothing about the app.

## Design

The canvas is the original: https://claude.ai/artifact/N6eNNsYsNiUxCyWjF556cp
`design/` holds an export of the artboards as readable HTML — measurements,
colours and spacing can be read straight out of the markup. It is a snapshot,
not a source: change the canvas, then export again.

Colours, type and spacing live in `styles/tokens.css`. Take values from there,
never by hand out of an artboard.

## Plan

`PLAN.md` is the plan: what is decided, why, and where the project stands.
Edit it directly. A decision made in a session goes into it in the same go,
and its "Stand" section is brought up to date whenever work finishes — it is
what the next session reads to know what has been done.

Until 1 December 2026 the plan was a claude.ai document
(https://claude.ai/artifact/DssqFaZP2SeJRq1BJNoyPd) exported into this file.
Sessions had edited the file by hand since, so it had moved ahead of the
document. The document is archived; do not edit it or export it over this file.
