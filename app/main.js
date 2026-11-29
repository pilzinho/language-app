// Boot and routing. Holds the state, picks a view, puts it on the page.
// Views receive what they need and hand back a node; they never reach in here.

import { el, clear, icon } from "./ui.js";
import { t } from "./text.js";
import { load, save, rememberDue } from "./state.js";
import { dayRound } from "./progress.js";
import { loadAll } from "./lessons.js";
import { lessonList } from "./views/lesson-list.js";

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

function route() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [name, ...rest] = hash.split("/").filter(Boolean);
  return { name: name ?? "", rest };
}

function render() {
  const { name } = route();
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

  root.append(notBuiltYet(name));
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
