# Handoff: review this repository

Read `CLAUDE.md` first — it holds the rules this project is built on — and the
`Stand` section of `PLAN.md` for where things are. `PLAN.md` is the one German
document; everything else, including your commit messages, is English.

This is a review, not a rewrite.

## Why

Most of this code has never been read by anyone who did not write it. The tests
are the author's, the screenshots are the author's, the reasoning is the
author's. That is not a review, it is self-inspection, and it has already let
two things through:

- Nine selectors in `styles/app.css` lost their opening brace in an edit. Every
  chapter rendered as one wall of text for weeks. No test looks at CSS.
- The sentence-building exercise never shuffled its cards, and the lesson file
  stores 17 of 18 items in the order of the solution. Tapping left to right
  answered the question. It was found by a person playing the exercise.

You wrote the PWA work; that part has already been reviewed by the other side
and came through intact. Everything else is open to you.

## What to look at, in this order

**1. `firestore.rules`.** This is security, and it has never been read
independently. Check it against what the data model in `PLAN.md` says each
collection is for, and against what the app actually writes. One gap is already
known: the `questions` rule has no `to == request.auth.uid`, so the teacher
account cannot read the questions addressed to it.

Read the deployed rules before trusting the file. They have drifted before: the
repo copy once had four collections switched off that were live, and deploying
it would have silently removed them. `CLAUDE.md` explains how to attach the
Firebase MCP server to Claude Code, including the two Windows traps.

**2. `app/merge.js`.** The most dangerous module in the repo: it decides what
happens when two devices disagree, and a mistake there loses work silently.
`tools/test-merge.mjs` runs 327 checks including 300 random state pairs — but a
test only shows the code does what its author expected. Ask whether the
expectation is right. Points are taken as the maximum, never summed; badges are
never downgraded; `chaptersRead` keeps the earlier date. Does each of those
still hold for a learner who practises on two devices on the same day?

**3. What no test sees.** Valid CSS — there is still no check, and that is how
the nine braces survived. Keyboard and screen-reader use: the app is tapped
with a thumb, but nothing should be unreachable. Contrast, particularly white
on the six accent colours. The very first run, with empty storage, on every
screen.

Run it at 390×844 and at 360×640; those are the two sizes the layout work was
measured at.

**4. The German texts.** A batch was rewritten recently and none of it was read
by anyone else. Propose wording; do not change it yourself.

## Be suspicious of the newest work

These landed last and have been examined least:

- `app/scheduler.js`: due dates are spread by about a sixth of their interval,
  and `drawRound` holds up to three seats for unseen questions, never more than
  a third of a round. `tools/test-run.mjs` simulates sixty days. Does the
  simulation model a real learner, or one convenient to the conclusion?
- The lesson percentage counts questions rather than averaging exercise shares,
  and the bar has two layers. Can the solid layer ever overtake the pale one?
- `app/views/chapters.js` folds chapter groups from the HTML's own structure.
  What happens to a lesson whose chapters are shaped differently?
- The end of a round, and the fixed frame on the question screen.

## How to report

Findings, most serious first. For each: where it is, what breaks, and a
concrete case that makes it break. Separate a defect from a matter of taste and
say which you think it is.

Fix only what is unambiguous — a missing brace, a typo, a wrong constant — and
list what you fixed. Anything that involves a judgement call goes in the report
instead. A reviewer who starts refactoring destroys what the review is for, and
two agents rewriting each other's work in turn is how a codebase loses its
shape.

If you find nothing serious in one of the four areas, say so plainly. "Nothing
found here" is a useful result; a padded list is not.

## Do not

- Change German interface text, `PLAN.md`, or this file.
- Add dependencies or a build step.
- Push. That happens from Ferdi's own machine: `git push origin scaffold`.

## Before you report

```
node tools/test-core.mjs
node tools/test-answers.mjs
node tools/test-history.mjs
node tools/test-merge.mjs
node tools/test-run.mjs
node tools/check-lesson.mjs lessons/3083.js
node tools/check-cache.mjs --strict
```
