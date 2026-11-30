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

Working on it: see `CLAUDE.md`.
Where it is going: see `PLAN.md`.
