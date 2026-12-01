# language-app

A German-learning app for one learner: read the chapters of a lesson, practise
its exercises, and let spaced repetition bring back what has not settled yet.

Installable from the browser, works offline, and keeps progress in step across
devices.

- Plain HTML, CSS and JavaScript. No framework, no bundler, no dependencies.
- Served from GitHub Pages.
- Firebase for the account and for syncing progress.

| | |
|---|---|
| `app/` | the application: state, scheduler, derived numbers, views |
| `lessons/` | one file per lesson, plus `FORMAT.md` and the generated index |
| `styles/` | design tokens and component styles |
| `tools/` | checks that run before a commit |
| `design/` | exported artboards, for reference |
| `images/avatars/` | avatars the learner can pick, generated with Gemini |

## Artwork

The avatars in `images/avatars/` and the app icon were generated with
Gemini from scratch for this project, and are the project's own. Nothing
here comes from a stock library.

This matters: a set of licensed avatars was tried first and taken out again,
because the free licence required visible attribution and forbade making the
files available for download, which a public repository does. If more artwork
is added, it is generated or drawn for this project — not downloaded.

Working on it: see `CLAUDE.md`.
Where it is going: see `PLAN.md`.
