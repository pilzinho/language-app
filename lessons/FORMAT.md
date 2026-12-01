# Lesson file format

One file per lesson, `lessons/<id>.js`, an ES module with a default export.
The content is German — it is the material. Everything around it is English.

```js
export default {
  id: "3083",                       // stable, never changes
  code: "DE_B1_3083G",              // the source lesson's own number
  title: "Verben mit Präpositionen",
  level: "B1",
  language: "de",
  source: "Lingoda",
  topics: ["praepositionen", "kasus"],   // free tags, used for filtering
  buildsOn: [],                     // ids of lessons that must come first; usually empty
  chapters: [...],
  exercises: [...]
}
```

## Chapters

The reading part. Shown one at a time, and opened from an exercise that needs one.

```js
{ id: "g1", title: "Vorwissen: Akkusativ und Dativ", difficulty: "easy", html: "<p>…</p>" }
```

`difficulty` is `easy` | `medium` | `hard`, set by hand.
`html` is the chapter body. It may use the classes the stylesheet defines
(`tip`, `rule`, `k akk`, `k dat`, `k gen`, `bul`, `scroll`).

## Exercises

```js
{
  id: "u1",
  title: "Verben mit Akkusativ: Präposition ergänzen",
  shortTitle: "Akkusativ-Verben + Präposition",   // only when the title does not fit one line
  type: "gap",                      // gap | choice | build
  difficulty: "easy",
  pick: 10,                         // how many items one round draws
  needs: ["g3"],                    // chapters this exercise rests on
  instruction: "Schreib die richtige Präposition…",
  bank: ["auf", "für", "über", "um"],   // gap only, optional: the word bank
  options: ["Akkusativ", "Dativ"],      // choice only, optional: options shared by all items
  items: [...]
}
```

`needs` is what gates new questions: an exercise only contributes unseen
questions once every chapter it names has been read. It never blocks practice.

## Items

Every item carries a `key` that is **stable forever**. Progress is stored
against it. Reordering, rewording or deleting other items must never change
an existing key. If the sentence changes so much that it is a different
question, give it a new key instead of editing the old one.

```js
// gap — braces mark a blank, | separates accepted alternatives
{ key: "u1-tpk2", text: "Er ärgert sich {über} den Stau.", hint: "sich ärgern", why: "sich ärgern über + Akkusativ" }
// a gap may carry several blanks
{ key: "u5-8w27", text: "{Von} nächster Woche {an} arbeite ich im Homeoffice.", why: "von … an = ab" }

// choice — answer is the index into options (own or the exercise's)
{ key: "u3-62xd", text: "sich ärgern über", answer: 0, why: "über + Akkusativ: …" }
{ key: "u6-abcd", text: "Ich denke ___.", options: ["daran", "an ihn"], answer: 0, why: "…" }

// build — cards get arranged into a sentence; every accepted order must use every card once
{ key: "u8-hiyj", cards: ["ich", "freue", "mich", "auf den Urlaub"],
  accepted: ["Ich freue mich auf den Urlaub", "Auf den Urlaub freue ich mich"], question: true }
```

A gap may carry any number of blanks, and **every blank must be right** for
the item to count. Without a bank each blank gets its own field. With a bank
the learner taps words and they fill the blanks in order: a tapped word goes
into the first free blank, tapping a placed word frees its blank again, and
with every blank full a tap does nothing. Write the bank lowercase with each
word once — case is ignored when comparing, so `Von` and `von` would be two
chips that are both right.

`why` is shown as the explanation, and next to the example in the chapter sheet.
`question: true` marks a build item whose sentence ends in a question mark.

## Before committing

```
node tools/check-lesson.mjs lessons/3083.js
node tools/build-index.mjs
```

The checker is the contract. If it passes, the app can read the file.
