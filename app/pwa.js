// The page's side of the service worker: register it, notice when a new
// version is waiting, and hand over only when the learner asks.
//
// Like firebase.js, everything here is optional. Without service workers, or
// when registering fails, the app runs as it always did, just not offline.

let waiting = null;
let notify = () => {};

/** Whether a new version is installed and waiting for the learner's tap. */
export const updateReady = () => waiting !== null;

/**
 * Registers sw.js. `onReady` is called when a waiting worker turns up, either
 * one found on start or one that arrives while the app is open.
 */
export async function start({ onReady }) {
  if (!("serviceWorker" in navigator)) return;
  notify = onReady;

  // Resolved against this module, so it is the root of the app wherever the
  // app is served from — on GitHub Pages that is a subpath. The worker's scope
  // defaults to its own folder, which is the same root.
  const url = new URL("../sw.js", import.meta.url);

  // The kill switch (see sw.js). The worker removes itself when it reads the
  // flag; without this the page would only register it again on every load.
  if (await killed()) {
    for (const old of await navigator.serviceWorker.getRegistrations()) {
      if (old.scope === new URL("./", url).href) await old.unregister();
    }
    return;
  }

  let registration;
  try {
    registration = await navigator.serviceWorker.register(url);
  } catch (error) {
    console.warn("Service Worker nicht verfügbar:", error);
    return;
  }

  // Only a worker that waits behind one already in charge is an update. The
  // very first install has no one to wait for and simply activates.
  const consider = worker => {
    if (worker && navigator.serviceWorker.controller) {
      waiting = worker;
      notify();
    }
  };

  consider(registration.waiting);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed") consider(worker);
    });
  });

  // Reload once, when the new worker has taken over. The flag stops a loop if
  // controllerchange fires again while the reload is under way.
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });

  // An installed app can stay open for days. Look for a new version on start
  // and whenever it comes back to the front.
  const check = () => registration.update().catch(() => {});
  check();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
  });
}

/** Whether sw-kill.json says to stand down. Offline, or any failure: no. */
async function killed() {
  // Offline the answer is no anyway, and asking would put an error in the
  // console on every offline start.
  if (!navigator.onLine) return false;
  try {
    const response = await fetch(new URL("../sw-kill.json", import.meta.url), { cache: "no-store" });
    return response.ok && (await response.json()).kill === true;
  } catch {
    return false;
  }
}

/** The learner's tap: let the waiting worker take over. The reload follows. */
export function applyUpdate() {
  waiting?.postMessage("skipWaiting");
}
