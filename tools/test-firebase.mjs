// An app opened without a network must still connect once it has one.
//
// The SDK is swapped for a fake that counts what is called on it, and the
// importer for one that fails until it is told the network is back. What is
// checked: the first start gives up quietly, a later wake() starts Firebase,
// a failed load is not remembered, and however many wakes overlap, Firebase is
// set up exactly once.

import * as cloud from "../app/firebase.js";

let ran = 0, failed = 0;
const is = (got, want, what) => {
  ran += 1;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failed += 1;
    console.error(`  ✗ ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`);
  }
};

// --- a fake SDK and a network that can be switched on ----------------------

const calls = { imports: 0, initializeApp: 0, onAuthStateChanged: 0 };
let authListener = null;
const apps = [];
const fakeSdk = {
  "firebase-app.js": {
    getApps: () => apps,
    getApp: () => apps[0],
    initializeApp: config => { calls.initializeApp += 1; const a = { config }; apps.push(a); return a; }
  },
  "firebase-auth.js": {
    getAuth: app => ({ app }),
    onAuthStateChanged: (auth, listener) => { calls.onAuthStateChanged += 1; authListener = listener; }
  },
  "firebase-firestore.js": {
    initializeFirestore: app => ({ app }),
    persistentLocalCache: () => ({}),
    persistentMultipleTabManager: () => ({}),
    getFirestore: app => ({ app })
  }
};

let online = false;
cloud.useImporter(async url => {
  calls.imports += 1;
  await new Promise(resolve => setTimeout(resolve, 5));
  if (!online) throw new TypeError(`Failed to fetch dynamically imported module: ${url}`);
  return fakeSdk[url.split("/").pop()];
});

const seen = [];
cloud.onChange(s => seen.push(s.available));
const users = [];
const options = { readLocal: () => null, adopt: () => {}, onUser: user => users.push(user) };

// --- before start(), waking does nothing -------------------------------------

is(await cloud.wake(), false, "wake() before start() does nothing");
is(calls.imports, 0, "and loads nothing");

// --- opened on a train -------------------------------------------------------

is(await cloud.start(options), false, "start() without a network gives up");
is(cloud.state.available, false, "and says there is no Firebase here");
is(cloud.state.error?.where, "load", "with the load as the reason");
is(calls.initializeApp, 0, "nothing was set up");
is(seen.at(-1), false, "the account screen was told");

const before = calls.imports;
is(await cloud.wake(), false, "still no network: wake() gives up again");
is(calls.imports > before, true, "but it did try: a failed load is not remembered");
is(calls.initializeApp, 0, "and still set nothing up");

// --- the network comes back, and the app is woken twice at once ---------------

online = true;
const importsBefore = calls.imports;
const [a, b, c] = await Promise.all([cloud.wake(), cloud.wake(), cloud.start(options)]);
is([a, b, c], [true, true, true], "overlapping wakes all report Firebase started");
is(calls.imports - importsBefore, 3, "they shared one load of the three modules");
is(calls.initializeApp, 1, "Firebase was set up once");
is(calls.onAuthStateChanged, 1, "and is watching sign-ins once");
is(cloud.state.available, true, "it is available now");
is(cloud.state.error, null, "and the load error is gone");
is(seen.at(-1), true, "the account screen was told");

// The SDK reports who is signed in; nobody is, here.
authListener(null);
is(users, [null], "start()'s onUser is the one in use");
is(cloud.state.status, "offline", "signed out reads as such");

// --- later wakes only refresh --------------------------------------------------

const importsAfter = calls.imports;
is(await cloud.wake(), false, "a later wake() refreshes; signed out there is nothing to read");
is(await cloud.start(options), true, "and start() again is a no-op that says it is running");
is(calls.imports, importsAfter, "no further loads");
is(calls.initializeApp, 1, "and still one Firebase");

// --- signing in without an email address --------------------------------------
is(cloud.signInAddress(" mia.k ", true), "mia.k@example.com", "a user name becomes an address nobody owns");
is(cloud.accountLabel("sofia.b@example.com"), "sofia.b", "a user name account is shown by its user name");
is(cloud.accountLabel("ferdi@example.org"), "ferdi@example.org", "an address is shown as it is");
is(cloud.accountLabel(null), "", "no address, no label");
is(cloud.signInAddress("Mia-K", true), "mia-k@example.com", "capitals are taken as small letters");
is(cloud.signInAddress("mia k", true), null, "a space is not allowed");
is(cloud.signInAddress("mia_k", true), null, "nor an underscore");
is(cloud.signInAddress("ferdi@example.org", true), "ferdi@example.org", "with an @ it is an address, switch or not");
is(cloud.signInAddress(" Mia@Example.org ", false), "Mia@Example.org", "an address is only trimmed");

is(cloud.suggestUserName("Mia"), "mia", "a first name, in small letters");
is(cloud.suggestUserName("Zoë"), "zoe", "accents dropped");
is(cloud.suggestUserName("Jürgen Öztürk"), "juergen-oeztuerk", "umlauts written out, a space as a dash");
is(cloud.suggestUserName("  Anna  Lena "), "anna-lena", "spaces trimmed and joined");
is(cloud.suggestUserName("Groß"), "gross", "ß as ss");
is(cloud.suggestUserName("Mia 🦊!"), "mia", "what cannot be in a user name is left out");
is(cloud.suggestUserName(""), "", "no name, no suggestion");
for (const name of ["Mia", "Zoë", "Jürgen Öztürk", "Anna-Lena", "Mia 🦊!", "Ángel"]) {
  const suggested = cloud.suggestUserName(name);
  is(cloud.signInAddress(suggested, true), `${suggested}@example.com`, `"${name}" gives a user name that signs in`);
}

if (failed) {
  console.error(`${failed} of ${ran} checks failed`);
  process.exit(1);
}
console.log(`firebase: ok — ${ran} checks`);
