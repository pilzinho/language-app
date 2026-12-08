# Developing Sofia lernt Deutsch

A German-learning app for one learner, with spaced repetition. The repository
is called `language-app` on purpose: the name is part of the address the
installed app hangs on, so it stays neutral (see `PLAN.md`, "Das Repo"). Installable
from the browser, works offline, and keeps progress in step across devices.

- Plain HTML, CSS and JavaScript. No framework, no bundler, no dependencies.
- Served from GitHub Pages, from the `main` branch.
- Firebase for the account and for syncing progress.

| | |
|---|---|
| `app/` | the application: state, scheduler, derived numbers, views |
| `lessons/` | one file per lesson, plus `FORMAT.md` and the generated index |
| `styles/` | design tokens and component styles |
| `tools/` | checks that run before a commit |
| `design/` | exported artboards, for reference |
| `images/avatars/` | avatars the learner can pick, generated with Gemini |

How to work on it — the rules, the tests, how to release: see `CLAUDE.md`.
Where it is going: see `PLAN.md`.

## Artwork

The avatars in `images/avatars/` and the app icon were generated with
Gemini from scratch for this project, and are the project's own. Nothing
here comes from a stock library.
