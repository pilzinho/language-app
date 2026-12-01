// The service worker: keeps a copy of the app so it starts without a network.
//
// Infrastructure only. It knows file names, never what is in them, and imports
// nothing from app/.
//
// Releasing a change: `node tools/release.mjs <next version>`, which sets
// VERSION here and in app/version.js and records the fingerprint of the files
// it covers. The browser notices the changed bytes, installs the new worker
// beside the old one, and it waits. The home screen marks the account icon,
// and only the button on the account screen lets the new worker take over
// (see "message" below). It never takes over by itself, because a running
// page would be handed a mix of old and new modules.
//
// The kill switch, for a deploy that went wrong: set sw-kill.json to
// {"kill": true}, make a release, push. The new worker sees the flag on install,
// skips the precache and the waiting, deletes this app's caches and
// unregisters. The next load comes straight from the network, as before there
// was a worker. Set the flag back to false once a fixed worker is ready.

const VERSION = "0.2.4";
// Fingerprint: 83a4a99e361bb3e2

// GitHub Pages serves every repository of an account from one origin, and the
// Cache API is per origin, not per path. So every cache carries this prefix,
// which names the app and the path it is served from, and only caches with it
// are ever deleted. Two copies of the app on one origin (a fork, a test copy)
// then never empty each other's caches.
const PREFIX = `sofia-lernt-deutsch:${new URL("./", self.location).pathname}:`;
const SHELL = `${PREFIX}shell-${VERSION}`;
// Font files are versioned in their URLs, so their cache outlives releases.
const FONTS = `${PREFIX}fonts`;

// Everything the app needs to start and run offline. Relative to this file,
// which sits in the root next to index.html. tools/check-cache.mjs fails if
// this list and the files the app loads drift apart.
const PRECACHE = [
  "index.html",
  "manifest.webmanifest",
  "styles/tokens.css",
  "styles/app.css",
  "app/answers.js",
  "app/firebase-config.js",
  "app/firebase.js",
  "app/history.js",
  "app/lessons.js",
  "app/main.js",
  "app/merge.js",
  "app/progress.js",
  "app/pwa.js",
  "app/run.js",
  "app/scheduler.js",
  "app/state.js",
  "app/text.js",
  "app/ui.js",
  "app/version.js",
  "app/views/account.js",
  "app/views/chapters.js",
  "app/views/exercises.js",
  "app/views/history.js",
  "app/views/lesson-list.js",
  "app/views/lesson.js",
  "app/views/round-done.js",
  "app/views/run.js",
  "lessons/index.json",
  "lessons/3083.js",
  "icons/icon-3-tab.png",
  "icons/icon-3-192.png",
  "icons/icon-3-512.png",
  "icons/icon-3-maskable-192.png",
  "icons/icon-3-maskable-512.png"
];

const FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);
const here = path => new URL(path, self.location).href;

/** Whether sw-kill.json asks this app to stand down. Any failure means no. */
async function killed() {
  try {
    const response = await fetch(here("sw-kill.json"), {
      cache: "no-store",
      signal: AbortSignal.timeout(5000)
    });
    return response.ok && (await response.json()).kill === true;
  } catch {
    return false;
  }
}

async function dropCaches(keep = null) {
  for (const name of await caches.keys()) {
    if (name.startsWith(PREFIX) && name !== keep && name !== FONTS) await caches.delete(name);
  }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    if (await killed()) {
      // Stand down at once; waiting would leave the broken worker in charge.
      // Not awaited: in Chrome, awaiting it inside install left the worker
      // stuck in "waiting" during testing.
      self.skipWaiting();
      return;
    }
    // "reload" goes past the HTTP cache, so the copy matches this VERSION.
    // addAll is all or nothing: if one file fails, install fails and the old
    // worker stays in charge, rather than a half-filled cache going live.
    const cache = await caches.open(SHELL);
    await cache.addAll(PRECACHE.map(path => new Request(here(path), { cache: "reload" })));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    if (await killed()) {
      await dropCaches();
      await caches.delete(FONTS);
      await self.registration.unregister();
      return;
    }
    await dropCaches(SHELL);
  })());
});

// The page posts this when the learner taps the update line. Nothing else
// ever calls skipWaiting.
self.addEventListener("message", event => {
  if (event.data === "skipWaiting") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (FONT_HOSTS.has(url.hostname)) {
    event.respondWith(fromCacheThenNetwork(request, FONTS));
    return;
  }

  // Everything else from another origin — the Firebase SDK on www.gstatic.com
  // above all — goes to the network untouched and fails without one. The app
  // already treats it as optional.
  if (url.origin !== self.location.origin) return;

  // The app routes on the hash, so every page is index.html. Served from the
  // cache first, like the modules: a fresh index.html over cached modules
  // would be exactly the mix of versions the waiting is there to prevent.
  if (request.mode === "navigate") {
    event.respondWith(
      caches.match(here("index.html"), { cacheName: SHELL })
        .then(hit => hit ?? fetch(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request, { cacheName: SHELL, ignoreSearch: true })
      .then(hit => hit ?? fetch(request))
  );
});

/** Cache-first, filling the cache from the network on a miss. */
async function fromCacheThenNetwork(request, cacheName) {
  // No shell means this worker has stood down (the kill switch) and is only
  // waiting to be gone: it must not start filling caches again.
  if (!(await caches.has(SHELL))) return fetch(request);
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  // The stylesheet comes back opaque (no CORS on the <link>); it is still the
  // right file, and the browser will only use it where it would anyway.
  if (response.ok || response.type === "opaque") cache.put(request, response.clone());
  return response;
}
