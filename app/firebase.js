// Firebase: signing in, and keeping one learner's progress on more than one
// device.
//
// The rule this file is built around: **the app works without it.** The SDK is
// loaded from a CDN, over a network that may not be there, into a browser that
// may be offline for a week. Every failure here is caught and reported, and
// never stops anyone from practising. localStorage stays the working copy;
// Firestore is a mirror of it, not the source.
//
// Nothing in here touches the DOM. It reports through callbacks, and the
// account screen decides what to show.

import { FIREBASE_CDN, firebaseConfig } from "./firebase-config.js";
import { mergeStates } from "./merge.js";
import { localStore } from "./state.js";
import { currentStreak } from "./history.js";
import { dayOf } from "./scheduler.js";

/** How long to wait before writing the state up, so a round is one write. */
const SETTLE_MS = 4000;

let sdk = null;          // the loaded modules, once
let app = null;
let auth = null;
let db = null;
let pending = null;      // the debounce handle
let pulled = false;      // whether this session has read what is up there
let hooks = null;        // what start() was given: how to read and adopt the local copy
let listeners = new Set();

export const state = {
  available: null,       // null = not tried yet, false = no Firebase here
  user: null,            // { uid, email }
  status: "offline",     // offline | ready | working | error
  error: null,
  lastSync: null
};

function announce() {
  for (const listener of listeners) listener(state);
}

export function onChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function fail(error, where) {
  state.status = "error";
  state.error = { where, message: String(error?.code || error?.message || error) };
  announce();
  return null;
}

/**
 * How the SDK's modules are fetched. Always a plain `import()` in the app;
 * tools/test-firebase.mjs swaps it for one that fails and then succeeds, the
 * way a phone started on a train sees the network.
 */
let importModule = url => import(url);
export function useImporter(importer) { importModule = importer; }

/**
 * Loads the SDK the first time it is needed. Three dynamic imports from the
 * CDN; if any of them fails there is no Firebase on this device, which is a
 * state the app knows how to be in.
 *
 * A failure is not kept: the next call tries again, so an app started without
 * a network can still connect once it has one. Calls that overlap share one
 * attempt. The URLs are never changed to get past a browser that remembers a
 * failed import — the SDK's own modules import firebase-app.js by its exact
 * URL, and a second URL would be a second, separate Firebase. Such a browser
 * simply connects at the next start, as it did before.
 */
let loading = null;
function load() {
  if (sdk) return Promise.resolve(sdk);
  loading ??= (async () => {
    try {
      const [core, authModule, store] = await Promise.all([
        importModule(`${FIREBASE_CDN}/firebase-app.js`),
        importModule(`${FIREBASE_CDN}/firebase-auth.js`),
        importModule(`${FIREBASE_CDN}/firebase-firestore.js`)
      ]);
      sdk = { core, auth: authModule, store };
      state.available = true;
      if (state.error?.where === "load") state.error = null;
      return sdk;
    } catch (error) {
      state.available = false;
      state.status = "offline";
      state.error = { where: "load", message: String(error?.message || error) };
      announce();
      return null;
    } finally {
      loading = null;
    }
  })();
  return loading;
}

/**
 * Starts Firebase and begins watching who is signed in.
 *
 * `readLocal` gives the working copy as it is now. `adopt` is handed a state
 * that already holds the working copy merged with the remote one; the app
 * merges it into whatever it holds by then and keeps the result. With
 * `{ replace: true }` it is a different account's copy and replaces the
 * working copy instead. `onUser` says who is signed in (null on sign-out).
 *
 * If the SDK cannot be loaded, start() resolves to false and remembers what it
 * was given; wake() tries again later. Firebase is set up at most once, however
 * many attempts overlap.
 */
let startedWith = null;  // what start() was given, kept for wake()
let starting = null;     // the attempt under way
let started = false;     // set up, or tried to set up with the SDK in hand

export function start(options) {
  startedWith ??= options;
  if (started) return Promise.resolve(true);
  starting ??= begin(startedWith).finally(() => { starting = null; });
  return starting;
}

/**
 * The app is back: in the foreground, or online. If Firebase never started —
 * the app was opened without a network — this is the moment to try again;
 * otherwise it reads what other devices did since.
 */
export function wake() {
  if (!startedWith) return Promise.resolve(false);
  return started ? refresh() : start(startedWith);
}

async function begin({ readLocal, adopt, onUser }) {
  const loaded = await load();
  if (!loaded) return false;
  // From here on a failure is not the network's, and trying again would only
  // set Firebase up a second time.
  started = true;
  hooks = { readLocal, adopt };

  try {
    // Another copy of this module in the same page (a second tab shares
    // nothing, but a test page may) finds the app already made.
    app = loaded.core.getApps().length ? loaded.core.getApp()
                                       : loaded.core.initializeApp(firebaseConfig);
    auth = loaded.auth.getAuth(app);
    // Firestore keeps its own copy on the device. That is not what keeps an
    // answer given on a train — localStorage does, and the first write after
    // the train arrives takes it up — but it lets a read say whether it came
    // from the server or only from that copy. The cache is set at startup;
    // the multi-tab manager means a second open tab is not an error.
    try {
      db = loaded.store.initializeFirestore(app, {
        localCache: loaded.store.persistentLocalCache({
          tabManager: loaded.store.persistentMultipleTabManager()
        })
      });
    } catch (error) {
      // A browser that will not keep a cache still gets a working app, it
      // just has to be online to sync.
      console.warn("Firestore without a local cache:", error);
      db = loaded.store.getFirestore(app);
    }
  } catch (error) {
    return fail(error, "start") ?? false;
  }

  loaded.auth.onAuthStateChanged(auth, async user => {
    pulled = false;
    clearTimeout(pending);
    if (!user) {
      state.user = null;
      state.status = "offline";
      announce();
      onUser?.(null);
      return;
    }
    state.user = { uid: user.uid, email: user.email };
    state.status = "working";
    announce();

    // The progress on this device belongs to whoever last synced it. If that
    // was another account, it is set aside for that account rather than
    // merged into this one, and whatever was set aside for this account
    // earlier comes back. Progress from before any sign-in has no owner and
    // goes into the first account that signs in.
    const owner = localStore.owner();
    if (owner && owner !== user.uid) {
      localStore.setAside(owner, readLocal());
      adopt(localStore.takeBack(user.uid), { replace: true });
    }
    localStore.setOwner(user.uid);
    onUser?.(state.user);

    await refresh();
    announce();
  });

  state.status = state.user ? "ready" : "offline";
  announce();
  return true;
}

const docRef = () =>
  sdk.store.doc(db, "users", state.user.uid, "state", "current");

const remoteOf = snap => (snap.exists() ? snap.data()?.state ?? null : null);

/** Offline is a state the app knows how to be in, not an error. */
const isOffline = error =>
  error?.code === "unavailable" ||
  (typeof navigator !== "undefined" && navigator.onLine === false);

function waiting() {
  state.status = "offline";
  state.error = null;
  announce();
  return null;
}

/**
 * Reads what is up there and merges the local copy into it. A read answered
 * only from the device's own cache does not count: the cache may be days old,
 * and writing on the strength of it would replace what another device has
 * written since.
 */
async function pullAndMerge(local) {
  try {
    const snap = await sdk.store.getDoc(docRef());
    if (snap.metadata.fromCache) return waiting();
    const merged = mergeStates(local, remoteOf(snap));
    pulled = true;
    state.status = "ready";
    state.error = null;
    return merged;
  } catch (error) {
    // Signing in must never cost anyone their local progress — and it must
    // not cost the other device its progress either, so nothing is merged
    // and nothing is written. The local copy simply stays as it is.
    return isOffline(error) ? waiting() : fail(error, "pull");
  }
}

/**
 * Reads the remote copy again, takes in what is new there, and writes the
 * result back. Runs at sign-in, when the app comes back to the foreground and
 * when the network returns: a phone that sat in a pocket for a day holds an
 * old copy while another device may have moved on.
 */
let refreshing = null;
export function refresh() {
  if (!state.user || !db || !hooks) return Promise.resolve(false);
  refreshing ??= (async () => {
    try {
      const merged = await pullAndMerge(hooks.readLocal());
      if (!merged) return false;
      hooks.adopt(merged);
      return await pushNow();
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/**
 * Writes the local copy up — never blind. Inside a transaction the remote
 * copy is read, the local one merged into it, and the result written; if
 * another device writes in between, the transaction runs again. What came
 * from the other device is then taken into the local copy as well.
 */
async function pushNow() {
  if (!state.user || !db || !pulled || !hooks) return false;
  try {
    const merged = await sdk.store.runTransaction(db, async tx => {
      const snap = await tx.get(docRef());
      const next = mergeStates(hooks.readLocal(), remoteOf(snap));
      tx.set(docRef(), {
        state: next,
        updatedAt: Date.now(),
        // Written alongside so a future screen can show "last seen on …"
        // without reading the whole document.
        summary: {
          points: next.points,
          streak: currentStreak(next.log, dayOf()),
          name: next.settings.name
        }
      });
      return next;
    });
    hooks.adopt(merged);
    state.lastSync = Date.now();
    state.status = "ready";
    state.error = null;
    announce();
    return true;
  } catch (error) {
    // Offline, the write waits: the local copy holds everything, and the
    // next save or the network coming back sends it.
    if (isOffline(error)) { waiting(); return false; }
    fail(error, "push");
    return false;
  }
}

/**
 * Called after every local save. Writes are gathered up: a round of ten
 * questions is one write, not ten.
 */
export function push() {
  if (!state.user || !db || !pulled) return;
  clearTimeout(pending);
  pending = setTimeout(() => pushNow(), SETTLE_MS);
}

/** Writes immediately — when a round ends, or the page is about to go away. */
export function flush() {
  clearTimeout(pending);
  return pushNow();
}

export async function signUp(email, password) {
  const loaded = await load();
  if (!loaded || !auth) return fail("no-firebase", "signUp");
  try {
    await loaded.auth.createUserWithEmailAndPassword(auth, email, password);
    return true;
  } catch (error) { return fail(error, "signUp"); }
}

export async function signIn(email, password) {
  const loaded = await load();
  if (!loaded || !auth) return fail("no-firebase", "signIn");
  try {
    await loaded.auth.signInWithEmailAndPassword(auth, email, password);
    return true;
  } catch (error) { return fail(error, "signIn"); }
}

export async function signOutNow() {
  if (!auth) return false;
  // Whatever is on this device goes up before the door closes.
  if (state.user) await flush();
  try {
    await sdk.auth.signOut(auth);
    return true;
  } catch (error) { return fail(error, "signOut"); }
}

/**
 * Deletes the account and the progress stored with it. The copy on this
 * device stays and belongs to no account afterwards; the confirmation says
 * so. Firebase refuses this for a session that has been open too long and
 * asks for a fresh sign-in; that is reported rather than swallowed.
 */
export async function deleteAccount() {
  if (!auth?.currentUser) return false;
  clearTimeout(pending);
  // Nothing may write the document back while the account goes.
  pulled = false;
  try {
    await sdk.store.deleteDoc(docRef());
  } catch (error) {
    // The document may not exist. Carry on to the account itself.
    if (error?.code !== "not-found") fail(error, "deleteData");
  }
  try {
    await sdk.auth.deleteUser(auth.currentUser);
    localStore.setOwner(null);
    return true;
  } catch (error) { return fail(error, "deleteAccount"); }
}
