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
| `assets/avatars/` | avatar images, third-party, see below |

## Third-party artwork

The avatars in `assets/avatars/` are **not** part of this project's own work
and are not covered by any licence this repository grants. They are cut from
"hand drawn animal avatars element collection", designed by
[Freepik - Magnific.com](https://www.magnific.com), and used under Magnific's
free licence with attribution. That licence allows using them in this app; it
does not allow reusing, redistributing or offering them for download. If you
want them for something else, get them from Magnific under your own licence.

Details and the source item for each avatar: `assets/avatars/CREDITS.md`.

Working on it: see `CLAUDE.md`.
Where it is going: see `PLAN.md`.
