// Rebuilds lessons/index.json from the lesson files, so the lesson list can be
// drawn without loading every lesson. Run it after adding or changing a lesson.
import { readdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve, join } from "node:path";

const dir = resolve("lessons");
const files = (await readdir(dir)).filter(f => f.endsWith(".js")).sort();

const lessons = [];
for (const file of files) {
  const lesson = (await import(pathToFileURL(join(dir, file)).href)).default;
  lessons.push({
    id: lesson.id,
    file,
    code: lesson.code,
    title: lesson.title,
    shortTitle: lesson.shortTitle ?? null,
    level: lesson.level,
    topics: lesson.topics,
    buildsOn: lesson.buildsOn,
    chapters: lesson.chapters.length,
    exercises: lesson.exercises.length,
    items: lesson.exercises.reduce((n, e) => n + e.items.length, 0)
  });
}

await writeFile(join(dir, "index.json"), JSON.stringify({ lessons }, null, 2) + "\n");
console.log(`lessons/index.json: ${lessons.length} lesson${lessons.length === 1 ? "" : "s"}`);
