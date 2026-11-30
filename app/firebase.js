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
 * Loads the SDK the first time it is needed. Three dynamic imports from the
 * CDN; if any of them fails there is no Firebase on this device, which is a
 * state the app knows how to be in.
 */
async function load() {
  if (sdk) return sdk;
  try {
    const [core, authModule, store] = await Promise.all([
      import(`${FIREBASE_CDN}/firebase-app.js`),
      import(`${FIREBASE_CDN}/firebase-auth.js`),
      import(`${FIREBASE_CDN}/firebase-firestore.js`)
    ]);
    sdk = { core, auth: authModule, store };
    state.available = true;
    return sdk;
  } catch (error) {
    state.available = false;
    state.status = "offline";
    state.error = { where: "load", message: String(error?.message || error) };
    announce();
    return null;
  }
}

/**
 * Starts Firebase and begins watching who is signed in.
 * `onUser` is called with the merged state after a sign-in, or null on
 * sign-out, so the app can take over the result.
 */
export async function start({ readLocal, writeLocal, onUser }) {
  const loaded = await load();
  if (!loaded) return false;

  try {
    app = loaded.core.initializeApp(firebaseConfig);
    auth = loaded.auth.getAuth(app);
    // Firestore keeps its own copy on the device, so an answer given on a
    // train lands when the train arrives rather than being lost. The cache is
    // set at startup — the older enableIndexedDbPersistence is deprecated and
    // throws if a cache is already configured. The multi-tab manager means a
    // second open tab is not an error.
    try {
      db = loaded.store.initializeFirestore(app, {
        localCache: loaded.store.persistentLocalCache({
          tabManager: loaded.store.persistentMultipleTabManager()
        })
      });
    } catch (error) {
      // A browser that will not keep a cache still gets a working app, it
      // just has to be online to sync.
      console.warn("Firestore ohne lokalen Zwischenspeicher:", error);
      db = loaded.store.getFirestore(app);
    }
  } catch (error) {
    return fail(error, "start") ?? false;
  }

  loaded.auth.onAuthStateChanged(auth, async user => {
    pulled = false;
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

    const merged = await pullAndMerge(readLocal());
    // Only a copy that has seen what is up there may replace it. After a
    // failed read the local copy is all there is, and writing it would
    // overwrite another device's progress with this one's.
    if (merged) {
      writeLocal(merged);
      await pushNow(merged);
      onUser?.(merged);
    }
    announce();
  });

  state.status = state.user ? "ready" : "offline";
  announce();
  return true;
}

const docRef = () =>
  sdk.store.doc(db, "users", state.user.uid, "state", "current");

/** Reads what is up there and merges the local copy into it. */
async function pullAndMerge(local) {
  try {
    const snap = await sdk.store.getDoc(docRef());
    const remote = snap.exists() ? snap.data()?.state ?? null : null;
    const merged = mergeStates(local, remote);
    pulled = true;
    state.status = "ready";
    state.error = null;
    return merged;
  } catch (error) {
    fail(error, "pull");
    // Signing in must never cost anyone their local progress — and it must
    // not cost the other device its progress either, so nothing is merged
    // and nothing is written. The local copy simply stays as it is.
    return null;
  }
}

async function pushNow(value) {
  // A write replaces the whole document. Until the remote copy has been read
  // and merged in, this device does not know what it would be replacing.
  if (!state.user || !db || !pulled) return false;
  try {
    await sdk.store.setDoc(docRef(), {
      state: value,
      updatedAt: Date.now(),
      // Written alongside so a future screen can show "last seen on …"
      // without reading the whole document.
      summary: {
        points: value.points ?? 0,
        streak: currentStreak(value.log, dayOf()),
        name: value.settings?.name ?? ""
      }
    });
    state.lastSync = Date.now();
    state.status = "ready";
    state.error = null;
    announce();
    return true;
  } catch (error) {
    fail(error, "push");
    return false;
  }
}

/**
 * Called after every local save. Writes are gathered up: a round of ten
 * questions is one write, not ten.
 */
export function push(value) {
  if (!state.user || !db || !pulled) return;
  clearTimeout(pending);
  pending = setTimeout(() => pushNow(value), SETTLE_MS);
}

/** Writes immediately — when a round ends, or the page is about to go away. */
export function flush(value) {
  clearTimeout(pending);
  return pushNow(value);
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

export async function signOutNow(value) {
  if (!auth) return false;
  // Whatever is on this device goes up before the door closes.
  if (state.user) await flush(value);
  try {
    await sdk.auth.signOut(auth);
    return true;
  } catch (error) { return fail(error, "signOut"); }
}

/**
 * Deletes the account and the progress behind it. Firebase refuses this for
 * a session that has been open too long and asks for a fresh sign-in; that
 * is reported rather than swallowed.
 */
export async function deleteAccount() {
  if (!auth?.currentUser) return false;
  try {
    await sdk.store.deleteDoc(docRef());
  } catch (error) {
    // The document may not exist. Carry on to the account itself.
    if (error?.code !== "not-found") fail(error, "deleteData");
  }
  try {
    await sdk.auth.deleteUser(auth.currentUser);
    return true;
  } catch (error) { return fail(error, "deleteAccount"); }
}
