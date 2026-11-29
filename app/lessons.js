// Loading lessons. The index carries enough for the list screen, so opening the
// app does not pull in every lesson; a lesson file is fetched when it is opened.

let indexPromise = null;
const lessonCache = new Map();

export function loadIndex() {
  indexPromise ??= fetch(new URL("../lessons/index.json", import.meta.url))
    .then(r => {
      if (!r.ok) throw new Error(`lessons/index.json: ${r.status}`);
      return r.json();
    })
    .then(data => data.lessons ?? [])
    .catch(error => { indexPromise = null; throw error; });
  return indexPromise;
}

export async function loadLesson(id) {
  if (lessonCache.has(id)) return lessonCache.get(id);
  const entry = (await loadIndex()).find(l => l.id === id);
  if (!entry) throw new Error(`unknown lesson: ${id}`);
  const module = await import(new URL(`../lessons/${entry.file}`, import.meta.url).href);
  lessonCache.set(id, module.default);
  return module.default;
}

/** Every lesson, in index order. Needed for the day's round, which spans them. */
export async function loadAll() {
  const entries = await loadIndex();
  return Promise.all(entries.map(e => loadLesson(e.id)));
}

export const displayTitle = lessonOrEntry => lessonOrEntry.shortTitle || lessonOrEntry.title;
