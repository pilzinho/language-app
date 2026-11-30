# Handoff: make the app installable and offline-capable

Read `CLAUDE.md` first — it holds the rules this repo is built on — and the
`Stand` section of `PLAN.md` for where the project is. `PLAN.md` is the one
German document; everything else here, including your commit messages, is
English.

This is the next task and it is self-contained. Nothing else is waiting on you.

## What exists

A German-learning app for one learner. Plain HTML, CSS and ES modules, **no
build step and no dependencies**, served statically from GitHub Pages. The
entry point is `index.html`, which loads `styles/tokens.css`, `styles/app.css`
and `app/main.js`; `app/main.js` pulls in the rest of `app/` and, at runtime,
`lessons/index.json` and the lesson modules under `lessons/`.

Two things come from the network at runtime and are **not** part of the app:

- Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`).
- The Firebase SDK, imported dynamically from `www.gstatic.com` by
  `app/firebase.js`. The app is built so that every failure there is survivable:
  sign-in simply reports itself unavailable and practice carries on.

`icon.svg` is in the repo root: a 64×64 rounded square with a violet gradient.

## The task

Make the app installable on a phone and able to start without a network.

### 1. A web app manifest

Add `manifest.webmanifest` and link it from `index.html`.

- `name` "Sofia lernt Deutsch", a `short_name` that fits under an icon.
- `display: "standalone"`, `background_color` and `theme_color` `#0E1014` (the
  `--ground` token; `index.html` already carries the matching `theme-color`).
- `lang: "de"`.
- **Every URL in it must be relative.** GitHub Pages serves this repo from a
  subpath, so an absolute `start_url: "/"` would point at the wrong place. The
  same goes for `scope`.
- Icons: 192 and 512 PNG, plus a maskable one. Generate them from `icon.svg`
  with whatever is already on the machine (`rsvg-convert`, ImageMagick,
  `sharp` if it happens to be installed) and commit the results. **Do not add a
  dependency or a build step to produce them.** If nothing can rasterise the
  SVG, say so rather than shipping a manifest that points at files you did not
  create — an icon that 404s makes the app uninstallable, silently.

### 2. A service worker

Add `sw.js` in the repo root and register it from `index.html`.

- Register it with a relative path, so its scope matches the subpath. Guard the
  registration and let a failure pass quietly: the app must work when service
  workers are unavailable, exactly as it does when Firebase is.
- Precache the shell: `index.html`, both stylesheets, every module under `app/`,
  `lessons/index.json` and every lesson module, `icon.svg`, the manifest and the
  icons. Serve those cache-first.
- **Do not precache `www.gstatic.com` or the Firebase SDK.** It is versioned,
  cross-origin and already optional. Let those requests go to the network and
  fail when there is none.
- Google Fonts: cache at runtime, cache-first, in a cache of their own. The
  URLs are versioned, so staleness is not a risk. The first offline start
  before they are cached falls back to a system font, which is acceptable —
  do not block installation on it.
- Navigation requests: serve `index.html` from the cache when the network is
  gone, so a reload of any route works offline. Note the app routes on the hash,
  so every route is the same document.
- Versioning: one `const VERSION` in `sw.js`, caches named after it, old caches
  deleted on `activate`. Do **not** call `skipWaiting()` on install: taking
  over mid-session can hand a running page a mix of old and new modules. It is
  called only when the learner asks for it — see the next section.

### 3. Tell the learner when a new version is waiting

Ferdi wants this, so `skipWaiting()` comes back — but only on the learner's
say-so, never on its own. The pattern:

- The worker installs and waits, as it would anyway.
- The page listens for a waiting worker (`registration.waiting`, plus
  `updatefound` for one that arrives while the app is open).
- When there is one, the **home screen** shows a quiet, tappable line, in the
  register of the existing "Nichts zu wiederholen" line — not a card, not a
  bar that floats over the app, and nothing at all during an exercise. We spent
  a long time making sure that screen never moves under the learner's thumb.
- Tapping it posts a message to the waiting worker, which calls
  `skipWaiting()`; the page reloads on `controllerchange`.

Two German strings are needed. Put them in `app/text.js` with the rest, nowhere
else. Propose the wording rather than inventing it — something in the register
of the app's other lines, e.g. a heading and a verb, not a sentence.

Guard against the reload loop: reload once, not every time `controllerchange`
fires.

Also call `registration.update()` on load and when the page becomes visible, so
a new worker is actually noticed. An installed app can go a long time without
being closed.

### 4. A kill switch

This is the first service worker to go live, and a service worker is the one
thing in a static site that can make a bad deploy stick: a browser that has
cached a broken shell keeps serving it. Make it recoverable without the
learner having to clear data:

- If the precache step fails during `install`, do not activate a half-filled
  cache — let the install fail, so the old worker stays in charge.
- Honour a kill file: fetch a small file (say `sw-kill.json`) on `activate`,
  and if it says so, delete every cache and `self.registration.unregister()`.
  It costs ten lines and it is the difference between pushing a fix and talking
  someone through Chrome's settings over the phone.

### 5. A guard against a stale precache list

Add `tools/check-cache.mjs`: it reads the precache list out of `sw.js` and
fails if any entry is missing on disk, or if any file the app actually loads is
missing from the list. A renamed module that silently stops being cached is the
failure this project cannot notice by hand, and the repo's habit is that every
such invariant gets a checker.

Add an empty `.nojekyll` in the repo root while you are here: Pages runs
Jekyll by default, which skips files and folders whose names begin with an
underscore. It costs nothing and removes a class of confusing failures.

## Do not

- Add a dependency, a bundler or a build step.
- Touch `app/scheduler.js`, `app/state.js`, `app/progress.js`, `app/answers.js`,
  `app/merge.js` or `app/run.js`. The boundary in `CLAUDE.md` is that scheduling
  and stored state never meet the DOM; a service worker is infrastructure and
  has no business importing from `app/`.
- Change any German interface text. If something needs wording, propose it.

## How to check it

All of these must pass before you commit:

```
node tools/test-core.mjs
node tools/test-answers.mjs
node tools/test-history.mjs
node tools/test-merge.mjs
node tools/test-run.mjs
node tools/check-lesson.mjs lessons/3083.js
node tools/check-cache.mjs
```

Then, in a browser against a local server (`npx serve` or
`python3 -m http.server`, **not** `file://` — ES modules will not load):

- First load, then go offline and reload: the home screen appears, a lesson
  opens, a chapter reads, a round can be answered and the answer is saved.
- No console errors on any route, at 390×844 and at 360×640.
- Install the app (Chrome's install prompt, or DevTools → Application →
  Manifest) and confirm the icon and name are right.
- Change a file, bump `VERSION`, reload twice: the change actually arrives.
  A service worker that cannot be updated is worse than none.

While iterating, DevTools → Application → Service workers → "Update on reload"
saves a lot of confusion.

## When you are done

Commit in English, one commit, with a message that says what changed and why —
look at `git log` for the register this repo uses. **Do not push.** Pushing
happens from Ferdi's own machine:

```
git push origin scaffold
```

Then say in two or three sentences what you built, what you decided about
`skipWaiting`, and anything you could not do.
