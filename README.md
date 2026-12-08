# language-app

A German-learning app for one learner: read the chapters of a lesson, practise
its exercises, and let spaced repetition bring back what has not settled yet.

Installable from the browser, works offline, and keeps progress in step across
devices.

- Plain HTML, CSS and JavaScript. No framework, no bundler, no dependencies.
- Served from GitHub Pages.
- Firebase for the account and for syncing progress.

## Try it

**https://pilzinho.github.io/language-app/** — it runs straight from the link,
in any current browser. The app is in beta.

Installing it puts it on the home screen or desktop like any other app, opens
it without the browser around it, and lets it start without a connection:

| | |
|---|---|
| iPhone, iPad | Open the link in Safari, tap Share, then *Add to Home Screen*. |
| Android | Open the link in Chrome, open the ⋮ menu, then *Install app* (or *Add to Home screen*). |
| Windows, macOS, Linux: Chrome or Edge | Click the install icon at the right of the address bar, or open the ⋮ / … menu and choose *Install* (in Chrome under *Cast, save and share*, in Edge under *Apps*). |
| macOS: Safari | *File* → *Add to Dock*. |
| Firefox | Use it in a tab; desktop Firefox does not install web apps. |

An account is optional. Without one, progress stays in that browser on that
device; with one, it follows you to every device you sign in on. Updates arrive
by themselves: the app notices a new version the next time it starts.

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
