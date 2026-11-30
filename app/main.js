// Boot and routing. Holds the state, picks a view, puts it on the page.
// Views receive what they need and hand back a node; they never reach in here.

import { el, clear, icon } from "./ui.js";
import { t } from "./text.js";
import { load, save, rememberDue, markRead } from "./state.js";
import { dayRound, lessonStatus, hasRead } from "./progress.js";
import { loadAll } from "./lessons.js";
import { lessonList } from "./views/lesson-list.js";
import { lessonPage } from "./views/lesson.js";
import { chapterList, chapterSheet } from "./views/chapters.js";
import { exerciseList } from "./views/exercises.js";

const root = document.getElementById("app");

const app = {
  state: load(),
  lessons: [],
  filter: "all"
};

/** Everything that changes the state goes through here, so saving is not forgotten. */
export function update(change) {
  change(app.state);
  save(app.state);
  render();
}

const hashOf = () => location.hash.replace(/^#\/?/, "");

function route() {
  const hash = hashOf();
  const [name, ...rest] = hash.split("/").filter(Boolean);
  return { name: name ?? "", rest };
}

function render() {
  const { name, rest } = route();
  clear(root);

  if (name === "") {
    rememberDue(app.state, dayRound(app.state, app.lessons).due);
    save(app.state);
    root.append(lessonList({
      state: app.state,
      lessons: app.lessons,
      filter: app.filter,
      onFilter: id => { app.filter = id; render(); }
    }));
    return;
  }

  if (name === "lesson" && rest.length >= 1) {
    const lesson = app.lessons.find(l => String(l.id) === rest[0]);
    const node = lesson && lessonRoute(lesson, rest.slice(1));
    if (node) { root.append(node); return; }
  }

  root.append(notBuiltYet(hashOf()));
}

/** Everything under #/lesson/<id>/… . Returns null when nothing matches. */
function lessonRoute(lesson, rest) {
  const [part, arg] = rest;
  const status = () => lessonStatus(app.state, lesson);

  if (rest.length === 0) {
    return lessonPage({
      lesson,
      status: status(),
      myQuestions: app.state.myQuestions.filter(q => String(q.lessonId) === String(lesson.id)).length
    });
  }

  if (part === "chapters") return chapterList({ lesson, state: app.state });

  if (part === "exercises") {
    return exerciseList({ lesson, state: app.state, status: status(), hasRead });
  }

  if (part === "chapter" && arg) {
    const chapter = lesson.chapters.find(c => c.id === arg);
    if (!chapter) return null;
    const index = lesson.chapters.indexOf(chapter) + 1;
    const after = lesson.chapters[index] ?? null;
    return chapterSheet({
      lesson, chapter,
      behind: chapterList({ lesson, state: app.state }),
      closeHref: `#/lesson/${lesson.id}/chapters`,
      action: {
        label: after ? `${t.understood} · ${t.nextChapter(index + 1)}` : t.understood,
        // Always the next chapter in order, never the next unread one: the
        // button says where it goes, and a jump backwards would be a lie.
        run: () => {
          update(state => markRead(state, lesson.id, chapter.id));
          location.hash = after
            ? `#/lesson/${lesson.id}/chapter/${after.id}`
            : `#/lesson/${lesson.id}/chapters`;
        }
      }
    });
  }

  return null;
}

/** Honest placeholder: the screens arrive one at a time. */
function notBuiltYet(name) {
  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/" }, icon("back", 16), t.lessons)),
    el("div", { class: "empty empty--page" },
      el("p", {}, `„${name}" ist noch nicht gebaut.`)));
}

function boot() {
  root.append(el("div", { class: "empty empty--page" }, t.loading));
  loadAll()
    .then(lessons => { app.lessons = lessons; render(); })
    .catch(error => {
      console.error(error);
      clear(root).append(el("div", { class: "empty empty--page" },
        el("p", {}, t.loadFailed),
        el("button", { class: "button", type: "button", onclick: () => location.reload() }, t.retry)));
    });
}

window.addEventListener("hashchange", render);
boot();
