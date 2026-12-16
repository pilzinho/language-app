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
import { publicEntry, newCode, readCode } from "./board.js";

/** How long to wait before writing the state up, so a round is one write. */
const SETTLE_MS = 4000;

let sdk = null;          // the loaded modules, once
let app = null;
let auth = null;
let db = null;
let pending = null;      // the debounce handle
let pulled = false;      // whether this session has read what is up there
let onPulled = [];       // waiting for the first read: see whenPulled()
let hooks = null;        // what start() was given: how to read and adopt the local copy
let listeners = new Set();

export const state = {
  available: null,       // null = not tried yet, false = no Firebase here
  user: null,            // { uid, email }
  status: "offline",     // offline | ready | working | error
  error: null,
  lastSync: null,
  // What went wrong with the group, apart from syncing: the leaderboard can
  // fail (a rule, a lost code) while progress syncs perfectly well.
  groupError: null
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
  // The code is for whoever looks into it; the screen says it in words.
  console.warn(`Firebase (${where}):`, error);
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
    published = null;
    state.groupError = null;
    clearTimeout(pending);
    if (!user) {
      state.user = null;
      state.status = "offline";
      announce();
      onUser?.(null);
      return;
    }
    state.user = { uid: user.uid, email: user.email, label: accountLabel(user.email) };
    state.status = "working";
    announce();

    // The progress on this device belongs to whoever last synced it. If that
    // was another account, it is set aside for that account rather than
    // merged into this one, and whatever was set aside for this account
    // earlier comes back. Progress from before any sign-in has no owner and
    // goes into the first account that signs in.
    // After logging out the device belongs to nobody and starts empty; what
    // was practised since joins the account's own copy as it comes back.
    const owner = localStore.owner();
    if (owner && owner !== user.uid) {
      localStore.setAside(owner, readLocal());
      adopt(localStore.takeBack(user.uid), { replace: true });
    } else if (!owner) {
      const kept = localStore.takeBack(user.uid);
      if (kept) adopt(kept);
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
    for (const done of onPulled.splice(0)) done(true);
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
    await publish(merged);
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

// --- the group ------------------------------------------------------------------
//
// What a group sees of a learner is a second, small document, public/{uid},
// written next to the private one and only while the learner is in a group.
// The rules in firestore.rules let only members of the same group read it.

const publicRef = uid => sdk.store.doc(db, "public", uid);
const codeRef = code => sdk.store.doc(db, "codes", code);
let published = null;    // what this session last wrote, to skip identical writes
const GONE = "gone";     // ...or that it took the document away

/**
 * Writes this learner's public document, if they are in a group and it has
 * changed. Never in the way of syncing: a failure here is reported as a group
 * error and the progress stays synced.
 */
async function publish(next) {
  const entry = publicEntry(next, dayOf());
  // Out of the group, or no name to show: the document must not be there.
  // Leaving deletes it at once, but not when the phone was offline then, so
  // every sync after it checks once more. Never in a group, nothing to do.
  if (!entry) return next.settings.groupAt > 0 && published !== GONE ? removePublic() : false;
  const key = JSON.stringify(entry);
  if (key === published) return true;
  // The rules want a first day or none at all, never null.
  const { firstDay, ...rest } = entry;
  try {
    await sdk.store.setDoc(publicRef(state.user.uid), {
      ...rest, ...(firstDay ? { firstDay } : {}),
      updatedAt: sdk.store.serverTimestamp()
    });
    published = key;
    state.groupError = null;
    return true;
  } catch (error) {
    if (!isOffline(error)) state.groupError = String(error?.code || error?.message || error);
    return false;
  }
}

/**
 * Looks a typed code up. Returns "ok", "unknown" (no such group, or not a
 * group), "invalid" (cannot be a code), or "offline". The answer comes from
 * the server, never from the cache: a code someone just made is not in it.
 */
export async function findGroup(typed) {
  const code = readCode(typed);
  if (!code) return "invalid";
  if (!state.user || !db || !(await whenPulled())) return "offline";
  try {
    const snap = await sdk.store.getDocFromServer(codeRef(code));
    return snap.exists() && snap.data()?.kind === "group" ? "ok" : "unknown";
  } catch (error) {
    if (isOffline(error)) return "offline";
    state.groupError = String(error?.code || error?.message || error);
    announce();
    return "unknown";
  }
}

/**
 * Makes a new group and returns its code, or null. A code that is already
 * taken is simply drawn again: the rules let a code be created once, so two
 * learners can never end up sharing one by chance.
 */
export async function newGroup(rand = Math.random) {
  if (!state.user || !db || !(await whenPulled())) return null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = newCode(rand);
    try {
      const made = await sdk.store.runTransaction(db, async tx => {
        const snap = await tx.get(codeRef(code));
        if (snap.exists()) return false;
        tx.set(codeRef(code), { uid: state.user.uid, kind: "group", createdAt: sdk.store.serverTimestamp() });
        return true;
      });
      if (made) return code;
    } catch (error) {
      if (isOffline(error)) return null;
      state.groupError = String(error?.code || error?.message || error);
      announce();
      return null;
    }
  }
  return null;
}

/**
 * Takes this learner's public document away: on leaving a group. The state
 * has been told first (setGroup(state, "")), so the next sync does not write
 * it back.
 */
export async function unpublish() {
  published = null;
  if (!state.user || !db) return false;
  return removePublic();
}

async function removePublic() {
  try {
    await sdk.store.deleteDoc(publicRef(state.user.uid));
    published = GONE;
    return true;
  } catch (error) {
    if (!isOffline(error)) { state.groupError = String(error?.code || error?.message || error); announce(); }
    return false;
  }
}

/**
 * Waits for this session's first read of the account, for at most `ms`.
 * A group is only looked up or made after it: before, the account may not be
 * known yet, which is not the same as having no connection.
 */
function whenPulled(ms = 8000) {
  if (pulled) return Promise.resolve(true);
  return new Promise(resolve => {
    onPulled.push(resolve);
    setTimeout(() => resolve(false), ms);
  });
}

/**
 * The public documents of a group: the leaderboard's rows, each with its
 * `uid`. null when they cannot be read — offline with nothing cached, or the
 * learner's own document not yet up, which the rules need first.
 */
export async function groupMembers(code) {
  if (!state.user || !db || !code) return null;
  try {
    const snap = await sdk.store.getDocs(sdk.store.query(
      sdk.store.collection(db, "public"), sdk.store.where("group", "==", code)));
    // When the document was last written, as a day on this device: a streak
    // is only as current as that (board.js, shownStreak).
    return snap.docs.map(d => {
      const at = d.data().updatedAt?.toDate?.();
      return { ...d.data(), uid: d.id, updatedAt: undefined, seen: at ? dayOf(at) : null };
    });
  } catch (error) {
    if (!isOffline(error)) { state.groupError = String(error?.code || error?.message || error); announce(); }
    return null;
  }
}

/**
 * What the sign-in field holds, as the address Firebase signs in with. With
 * "Ich habe keine E-Mail-Adresse" on, a user name becomes <name>@example.com,
 * a domain reserved for exactly this and owned by nobody, so no mail is ever
 * sent anywhere. A name with an @ in it is taken as an address as it is.
 * Returns null for a user name with characters it may not have.
 */
/**
 * How an account is named on the screen: a user name as the child typed it,
 * since <name>@example.com means nothing to them; an address as it is.
 */
export function accountLabel(email) {
  const value = String(email ?? "");
  return value.endsWith("@example.com") ? value.slice(0, -"@example.com".length) : value;
}

export function signInAddress(typed, noEmail) {
  const value = String(typed ?? "").trim();
  if (!noEmail || value.includes("@")) return value;
  const name = value.toLowerCase();
  return /^[a-z0-9.-]+$/.test(name) ? `${name}@example.com` : null;
}

/**
 * A user name to start from, made from the first name: what a child would
 * type themselves, in the characters a user name may have. "Zoë" gives
 * "zoe", "Jürgen" "juergen", "Anna Lena" "anna-lena". Only a suggestion: the
 * child can change it, and it is what they write down, so it never follows
 * the first name around afterwards.
 */
export function suggestUserName(name) {
  return String(name ?? "").trim().toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9.-]/g, "")
    .replace(/-{2,}/g, "-").replace(/\.{2,}/g, ".")
    .replace(/^[.-]+|[.-]+$/g, "");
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
  const uid = state.user?.uid;
  if (uid) await flush();
  try {
    await sdk.auth.signOut(auth);
  } catch (error) { return fail(error, "signOut"); }
  // Logged out, the device shows nobody's progress: the account's copy is set
  // aside here (in case the last answers did not reach the cloud) and comes
  // back at the next login, and the app starts as on a new device.
  if (uid && hooks) {
    localStore.setAside(uid, hooks.readLocal());
    localStore.setOwner(null);
    hooks.adopt(null, { replace: true });
  }
  return true;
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
  // What the group sees goes first: once the account is gone, nobody could
  // delete it any more, and it would sit in the leaderboard for good.
  for (const ref of [publicRef(state.user.uid), docRef()]) {
    try {
      await sdk.store.deleteDoc(ref);
    } catch (error) {
      // The document may not exist. Carry on to the account itself.
      if (error?.code !== "not-found") fail(error, "deleteData");
    }
  }
  published = null;
  try {
    await sdk.auth.deleteUser(auth.currentUser);
    localStore.setOwner(null);
    return true;
  } catch (error) { return fail(error, "deleteAccount"); }
}
