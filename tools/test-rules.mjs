// The Firestore rules for groups, against the emulator: who may read and
// write public/{uid} and codes/{code}, and what a public document may hold.
// Children's data is shown to their group and to nobody else; this is where
// that promise is checked.
//
// Needs the Firestore emulator (and with it Java). Run as:
//
//   firebase emulators:exec --only firestore --project demo-language-app "node tools/test-rules.mjs"
//
// The project id starts with "demo-", so the emulator never talks to the real
// project. No dependencies: plain fetch against the emulator's REST API, with
// the unsigned sign-in tokens the emulator accepts.

import { readFileSync } from "node:fs";

const HOST = process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8085";   // firebase.json
const PROJECT = "demo-language-app";
const BASE = `http://${HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
const DOC = path => `projects/${PROJECT}/databases/(default)/documents/${path}`;

let ran = 0, failed = 0;
const is = (got, want, what) => {
  ran += 1;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failed += 1;
    console.error(`  ✗ ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`);
  }
};

// --- talking to the emulator ---------------------------------------------------
const b64 = obj => Buffer.from(JSON.stringify(obj)).toString("base64url");
const token = uid => {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: "none", typ: "JWT" })}.${b64({
    iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, sub: uid, user_id: uid,
    iat: now, exp: now + 3600, auth_time: now, firebase: { sign_in_provider: "password", identities: {} }
  })}.`;
};
const headers = who => ({
  "Content-Type": "application/json",
  ...(who === "admin" ? { Authorization: "Bearer owner" } : who ? { Authorization: `Bearer ${token(who)}` } : {})
});

function value(v) {
  if (v === null) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (Number.isInteger(v)) return { integerValue: String(v) };
  if (typeof v === "number") return { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  return { mapValue: { fields: fields(v) } };
}
const fields = obj => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, value(v)]));
const SERVER_TIME = Symbol("server time");

/** Writes one document; fields set to SERVER_TIME get the server's clock. Returns the HTTP status. */
async function write(who, path, data) {
  const plain = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== SERVER_TIME));
  const stamped = Object.keys(data).filter(k => data[k] === SERVER_TIME);
  const res = await fetch(`${BASE}:commit`, {
    method: "POST", headers: headers(who),
    body: JSON.stringify({ writes: [{
      update: { name: DOC(path), fields: fields(plain) },
      updateTransforms: stamped.map(fieldPath => ({ fieldPath, setToServerValue: "REQUEST_TIME" }))
    }] })
  });
  return res.status;
}
const read = async (who, path) => (await fetch(`${BASE}/${path}`, { headers: headers(who) })).status;
const remove = async (who, path) => (await fetch(`${BASE}/${path}`, { method: "DELETE", headers: headers(who) })).status;
const list = async (who, collection) => (await fetch(`${BASE}/${collection}`, { headers: headers(who) })).status;

/** The leaderboard query. Returns the HTTP status and the names found. */
async function group(who, code) {
  const res = await fetch(`${BASE}:runQuery`, {
    method: "POST", headers: headers(who),
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: "public" }],
      ...(code ? { where: { fieldFilter: { field: { fieldPath: "group" }, op: "EQUAL", value: { stringValue: code } } } } : {})
    } })
  });
  const body = await res.json();
  const names = res.ok ? body.filter(r => r.document).map(r => r.document.fields.name.stringValue).sort() : null;
  return [res.status, names];
}

// --- set up --------------------------------------------------------------------
// The emulator answers its root with "Ok"; anything else is some other server.
const running = await fetch(`http://${HOST}/`).then(r => r.text()).catch(() => "");
if (running.trim() !== "Ok") {
  console.error(`The Firestore emulator is not running at ${HOST}. Run:\n` +
    `  firebase emulators:exec --only firestore --project ${PROJECT} "node tools/test-rules.mjs"`);
  process.exitCode = 1;
} else {
  await run();
}

async function run() {
const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
const loaded = await fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}:securityRules`, {
  method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: rules }] } })
});
if (!loaded.ok) { console.error("The emulator refused the rules:", await loaded.text()); process.exitCode = 1; return; }
await fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });

const OK = 200, NO = 403;
const entry = (extra = {}) => ({
  name: "Ana", avatar: "girl-long-hair", group: "ABCDEF", week: "2026-12-07",
  weekPoints: 350, weekAnswered: 35, totalPoints: 1200, firstDay: "2026-11-20", streak: 3,
  updatedAt: SERVER_TIME, ...extra
});
const code = (uid, extra = {}) => ({ uid, kind: "group", createdAt: SERVER_TIME, ...extra });

// --- codes ---------------------------------------------------------------------
is(await write("ana", "codes/ABCDEF", code("ana")), OK, "a learner starts a group");
is(await write("cara", "codes/GHJKMN", code("cara")), OK, "another learner starts another");
is(await write("ana", "codes/ABCDEF", code("ana")), NO, "a code is never written twice");
is(await write("ben", "codes/ABCDEF", code("ben")), NO, "nobody takes over someone's code");
is(await write("ana", "codes/ABCDE0", code("ana")), NO, "a code with a zero is no code");
is(await write("ana", "codes/abcdef", code("ana")), NO, "nor one in small letters");
is(await write("ana", "codes/PQRSTU", code("ben")), NO, "a code is made in one's own name");
is(await write("ana", "codes/PQRSTU", code("ana", { kind: "friend" })), NO, "only group codes for now");
is(await write("ana", "codes/PQRSTU", code("ana", { note: "x" })), NO, "nothing else in a code");
is(await write("ana", "codes/PQRSTU", code("ana", { createdAt: new Date("2020-01-01") })), NO,
   "the time a code was made is the server's");
is(await remove("ana", "codes/ABCDEF"), NO, "a code is never deleted, even by its maker");
is(await read("ben", "codes/ABCDEF"), OK, "a signed-in learner looks a code up");
is(await read(null, "codes/ABCDEF"), NO, "nobody signed out does");
is(await list("ben", "codes"), NO, "nobody lists the codes");

// --- joining and reading -------------------------------------------------------
is(await write("ana", "public/ana", entry()), OK, "the maker joins her group");
is(await write("ben", "public/ben", entry({ name: "Ben" })), OK, "someone with the code joins it");
is(await write("cara", "public/cara", entry({ name: "Cara", group: "GHJKMN" })), OK, "another group, its own member");

is(await read("ana", "public/ana"), OK, "one's own document");
is(await read("ben", "public/ana"), OK, "a member of the same group");
is(await read("cara", "public/ana"), NO, "not a member of another group");
is(await read("dan", "public/ana"), NO, "not someone in no group");
is(await read(null, "public/ana"), NO, "not someone signed out");

is(await group("ben", "ABCDEF"), [OK, ["Ana", "Ben"]], "the leaderboard of one's own group");
is((await group("cara", "ABCDEF"))[0], NO, "not of another group, even with its code at hand");
is((await group("dan", "ABCDEF"))[0], NO, "not for someone who has not joined");
is((await group("ben", null))[0], NO, "nobody lists every document");
is(await list("ben", "public"), NO, "not even by listing");

is(await write("ana", "public/ben", entry({ name: "Ana" })), NO, "nobody writes someone else's document");
is(await remove("ana", "public/ben"), NO, "nor deletes it");

// --- what a document may hold --------------------------------------------------
const bad = async (extra, what) => is(await write("ben", "public/ben", entry({ name: "Ben", ...extra })), NO, what);
await bad({ name: "Maximiliane-Josephina" }, "a name of 21 characters");
await bad({ name: "" }, "no name");
await bad({ name: 7 }, "a name that is not text");
await bad({ weekPoints: 7001 }, "more than seven full days in a week");
await bad({ weekPoints: -1 }, "negative points");
await bad({ weekPoints: 10.5 }, "points that are not whole");
await bad({ weekPoints: "100" }, "points as text");
await bad({ group: "PQRSTU" }, "a group whose code does not exist");
await bad({ group: "abcdef" }, "a group that is no code");
await bad({ week: "7.12.2026" }, "a week in another format");
await bad({ firstDay: null }, "a first day of null; it is left out instead");
await bad({ avatar: "../x" }, "an avatar that is not an id");
await bad({ wrong: 3 }, "a field that is not shared");
await bad({ email: "ben@example.com" }, "the sign-in address");
await bad({ updatedAt: new Date("2030-01-01") }, "a time from the device instead of the server");
{
  const { streak, ...noStreak } = entry({ name: "Ben" });
  is(await write("ben", "public/ben", noStreak), NO, "a field missing");
  const { firstDay, ...early } = entry({ name: "Ben", totalPoints: 0, weekPoints: 0, weekAnswered: 0 });
  is(await write("ben", "public/ben", early), OK, "no first day yet, before the first answer");
}
is(await write("ben", "public/ben", entry({ name: "Jürgen-Bärbel Öztürk" })), OK, "twenty characters with umlauts");
is(await write("ben", "public/ben", entry({ name: "Ben", weekPoints: 7000 })), OK, "seven full days");

// A code of another kind, put there from outside the app, is no group.
await write("admin", "codes/VWXYZ2", { uid: "eve", kind: "friend", createdAt: new Date() });
await bad({ group: "VWXYZ2" }, "a group whose code is not a group code");

// --- leaving -------------------------------------------------------------------
is(await write("ben", "public/ben", entry({ name: "Ben" })), OK, "back to a valid document");
is(await remove("ben", "public/ben"), OK, "leaving deletes one's own document");
is(await read("ben", "public/ana"), NO, "after leaving, the group is out of sight");
is(await group("ana", "ABCDEF"), [OK, ["Ana"]], "and the group no longer sees the one who left");
is(await write("ben", "public/ben", entry({ name: "Ben", group: "GHJKMN" })), OK, "joining another group");
is(await read("ben", "public/cara"), OK, "shows that group");
is(await read("ben", "public/ana"), NO, "and not the old one");

// --- the rest is as it was -----------------------------------------------------
is(await write("ana", "users/ana/state/current", { points: 1 }), OK, "one's own progress");
is(await read("ben", "users/ana/state/current"), NO, "never someone else's, group or not");

if (failed) { console.error(`${failed} of ${ran} failed`); process.exitCode = 1; return; }
console.log(`rules: ok — ${ran} checks`);
}
