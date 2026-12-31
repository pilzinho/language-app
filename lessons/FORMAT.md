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

`id` is **stable forever**, like an item key: whether a chapter has been read
and whether it is bookmarked are stored against it, in the browser and in
Firestore. A new chapter gets a new id, wherever it is placed; the ids of the
others stay as they are, even when that leaves them out of numeric order.
Never reuse the id of a removed chapter.

`difficulty` is `easy` | `medium` | `hard`, set by hand.
`html` is the chapter body. It may use the classes the stylesheet defines
(`tip`, `rule`, `k akk`, `k dat`, `k gen`, `bul`, `rows`/`prow`, `vrow`,
`h3`, `h3.grp`). `scroll` still exists for older chapters but is not for new
ones: see "Writing chapters".

## Writing chapters

The main learner is an adult; children of 10 to 14 may use the app too. Keep
the language simple, but the content neutral: work, travel, friends and home
rather than ponies, homework and "Mama". Nothing unsuitable for a ten-year-old.
Vary the names. This goes for chapters and exercises alike.

Everyone reads on a phone. A chapter should give them a
feel for the grammar through examples, not a table to learn by heart. These
rules grow as each chapter is reviewed; follow them from the first draft.

- **Nothing scrolls sideways.** At 390 px wide no element may be wider than the
  screen. Whatever scrolls sideways hides part of itself, and learners miss it.
  A table that needs more than about four short columns becomes rows instead.
- **Example before rule.** Every point gets at least one whole example
  sentence. In it, only the word being learned is bold.
- **The first chapter names the lesson's topic** with one example pair, even
  when the topic itself is explained later. The learner should know why they
  are reading the basics.
- **Let the learner notice.** A short pair such as *der Tisch → auf dem Tisch*
  in a `tip` box (`<b>Schau genau hin:</b> …`) shows the pattern before a
  later chapter names it. It goes at the end of the chapter, where it leads on
  to the next one.
- **Plain headings for parts, folding headings for lists.** `<h3>` splits a
  chapter into parts and always stays open. `<h3 class="grp">` folds its rows
  and is only for long lists a learner looks things up in.
- **Question and example as rows.** For "what does it answer / what does it
  look like", use `rows` with `prow`: the short label in `w`, the example
  sentences beside it. It stacks on a phone instead of squeezing.
- **A story instead of a list to learn by heart.** No "Merke dir: durch, für,
  gegen …". Put the words into three or four short sentences about one person,
  chosen so the pattern repeats (*durch den, um den, gegen den*). The list
  stays underneath for looking things up.
- **Every form an exercise asks for is shown in a chapter it needs.** If an
  exercise asks for *meinem* or *eines*, a chapter in its `needs` shows that
  form with an example.
- **No form before its chapter.** A chapter's examples use only what this or
  an earlier chapter explains. Before the chapter on short forms, write *in der
  Küche*, not *im Kino*; in a lesson that does not teach pronouns, *neben dem
  Schrank*, not *neben mir*.
- **Examples are not exercise answers.** A chapter sentence that is also an
  exercise item gives the answer away. Write a different one.
- **Short folding headings.** A folding chapter gets a row of jump buttons named
  after its headings, so keep them to a word or two ("Die wichtigsten",
  "Noch mehr"). A heading with a case marker or a preposition is named after
  that. Rows may not come before the first folding heading; an opening example
  pair there is a `bul` list.
- **One topic per chapter.** When a part belongs to another topic, it becomes a
  chapter of its own, placed after the chapter it builds on. Add the new
  chapter to the `needs` of every exercise that uses it.
- **Point to other chapters by name, not by number** ("zeigt das nächste
  Kapitel"). Numbers shift when a chapter is added.
- **One name per thing.** Use the lesson's own word (*zweiteilig*, not
  *zweifach*) everywhere, in the title, the chapters and the exercises.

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

**The order of the items is the order a learner meets them.** Unseen
questions are drawn in file order, and a round is not shuffled. Mix the
answers: never group the items by answer, or the first rounds are all one
answer and can be tapped through without reading. The checker refuses five
items in a row with the same answer. Reordering never touches a key.
Where items carry their own `options`, put the right one in no fixed cycle
(0, 1, 0, 1 …) and not four times running in the same place.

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

`gloss` is optional: the one word of the learner's word list that the item is
built around, with its English meaning. New items name their list word here,
so `node tools/wordlist.mjs coverage` can count it.

```js
{ key: "u1-wxeb", text: "Der Hund achtet {auf} jedes Geräusch.", hint: "achten",
  why: "achten auf + Akkusativ", gloss: { word: "achten", en: "to pay attention" } }
```

- `word` is the list's own form (`achten`, `Ankunft`, `sich beschweren`), and
  it must appear in the text, the cards or the hint, where the learner can tap it.
- It never includes the preposition, and `en` never names one that maps onto
  the answer ("to think about" → *über*): the meaning must not give the blank away.
- Items without a list word have no `gloss`.

**Austrian words.** The learner lives in Austria, so a sentence uses the word
said there: *Topfen*, not *Quark*; *Jänner*, not *Januar*. Where Germany says
it differently, `inGermany` names the German word, and the app marks the word
with a small DE and shows "in Deutschland: Quark" on a tap, for everyone,
English switched on or not. Keys are the words as written in the text, cards
or hint; values the German word in the same form.

```js
{ key: "u5-1lyq", text: "{Bis} {auf} den Topfen hat Tim alles gegessen.",
  gloss: { word: "Topfen", en: "curd cheese" }, inGermany: { "Topfen": "Quark" } }
```

When the list word is the German one (the list is German), `gloss.word` is
the Austrian word in the text and `inGermany` leads `coverage` to the list
entry. Words that are only a little more usual in Germany (*Tschüss*) stay.
Chapters have no tap: write the Austrian word and leave it at that.
`question: true` marks a build item whose sentence ends in a question mark.

## Before committing

```
node tools/check-lesson.mjs lessons/3083.js
node tools/build-index.mjs
```

The checker is the contract. If it passes, the app can read the file.
