// The account screen — or rather, everything that is not a lesson.
//
// Half of what belongs here needs Firebase and is not built. Those rows are
// still shown, greyed and labelled, rather than left out: a screen that grows
// new rows between visits is harder to trust than one that says what is
// coming.

import { el, icon, medal, streakMedal, avatar, homeLink } from "../ui.js";
import { t } from "../text.js";
import { ACCENTS, AUTO_NEXT } from "../state.js";
import { AVATARS } from "../avatars.js";
import { weekGoalOf, nextWeek, WEEK_GOALS } from "../streak.js";
import { dayOf } from "../scheduler.js";
import { VERSION } from "../version.js";
import { CHANGES } from "../changes.js";

function section(title, ...children) {
  return el("section", { class: "block" },
    el("h2", { class: "block-head" }, title),
    ...children);
}

/** A row that leads somewhere, or one that says why it does not yet. */
function linkRow({ href, name, note, mark, soon }) {
  const inner = [
    el("span", { class: "tool-mark" }, icon(mark, 19)),
    el("span", { class: "row-body" },
      el("p", { class: "row-title" }, name),
      note ? el("p", { class: "row-note" }, note) : null),
    soon ? el("span", { class: "soon" }, t.notYetBuilt)
         : el("span", { class: "row-go" }, icon("forward", 16))
  ];
  if (soon) return el("div", { class: "row row--soon" }, ...inner);
  return el("a", { class: "row", href }, ...inner);
}

function accentPicker(current, onAccent, locked) {
  return el("div", { class: "swatches", role: "radiogroup", "aria-label": t.colour,
                     "aria-describedby": locked ? "profile-locked" : null },
    ...ACCENTS.map(id => el("button", {
      class: `swatch swatch--${id}${id === current ? " is-on" : ""}`,
      type: "button", role: "radio",
      "aria-checked": String(id === current),
      "aria-label": t.accentName[id],
      disabled: locked ? "" : null,
      onclick: locked ? null : () => onAccent(id)
    }, id === current ? icon("check", 18) : null)));
}

/**
 * How a round behaves: checking by itself, and moving on by itself. Locked
 * with the profile, for the same reason: they are the account's settings.
 */
function practiceSettings(state, { onAutoCheck, onAutoNext, onShowEnglish, onWeekGoal }, locked) {
  const settings = state.settings;
  const describedBy = locked ? "profile-locked" : null;
  const toggleFor = (on, id, onChange) => el("button", {
    class: `switch${on ? " is-on" : ""}`, type: "button", role: "switch",
    "aria-checked": String(on), "aria-labelledby": `${id}-title`,
    "aria-describedby": describedBy, "data-focus": id,
    disabled: locked ? "" : null,
    onclick: locked ? null : () => onChange(!on)
  }, el("span", { class: "switch-knob" }));
  const toggle = toggleFor(settings.autoCheck, "auto-check", onAutoCheck);

  const segmentsFor = (id, values, current, nameOf, onPick) => el("div", {
    class: "segments", role: "radiogroup", "aria-labelledby": `${id}-title`, "aria-describedby": describedBy
  }, ...values.map(value => el("button", {
    class: `segment${value === current ? " is-on" : ""}`,
    type: "button", role: "radio", "aria-checked": String(value === current),
    "data-focus": `${id}-${value}`,
    disabled: locked ? "" : null,
    onclick: locked ? null : () => onPick(value)
  }, nameOf(value))));
  // What was chosen, which is what applies from Monday, not the goal of the
  // week that is running.
  const weekGoal = weekGoalOf(state.weekGoals, nextWeek(dayOf()));

  return el("div", { class: "list" },
    el("div", { class: "row setting setting--stacked" },
      el("span", { class: "row-body" },
        el("p", { class: "row-title", id: "week-goal-title" }, t.weekGoal),
        el("p", { class: "row-note" }, t.weekGoalNote)),
      segmentsFor("week-goal", WEEK_GOALS, weekGoal, t.streakDays, onWeekGoal)),
    el("div", { class: "row setting" },
      el("span", { class: "row-body" },
        el("p", { class: "row-title", id: "auto-check-title" }, t.autoCheck),
        el("p", { class: "row-note" }, t.autoCheckNote)),
      toggle),
    el("div", { class: "row setting setting--stacked" },
      el("span", { class: "row-body" },
        el("p", { class: "row-title", id: "auto-next-title" }, t.autoNext),
        el("p", { class: "row-note" }, t.autoNextNote)),
      segmentsFor("auto-next", AUTO_NEXT, settings.autoNext, value => t.autoNextName[value], onAutoNext)),
    el("div", { class: "row setting" },
      el("span", { class: "row-body" },
        el("p", { class: "row-title", id: "show-english-title" }, t.showEnglish),
        el("p", { class: "row-note" }, t.showEnglishNote)),
      toggleFor(settings.showEnglish, "show-english", onShowEnglish)));
}

/**
 * The current avatar as a row; tapping it opens the picker in a card above
 * the screen. A popover rather than a grid on the page: 22 pictures would push
 * the sign-in off the first screen for a choice made about once. Picking
 * redraws the screen, which closes the card. The welcome screen uses it too,
 * larger.
 */
export function avatarChoice(current, onAvatar, locked, size = 64, shown = current) {
  const id = "avatar-card";
  // Locked: the picture alone, without the pencil that says it can be changed.
  if (locked) return el("span", { class: "avatar-edit" }, avatar(shown, size));
  return [
    el("button", { class: "avatar-edit", type: "button", popovertarget: id,
                   "aria-haspopup": "dialog", "aria-label": current ? t.changeAvatar : t.chooseAvatar },
      avatar(shown, size),
      el("span", { class: "avatar-edit-mark" }, icon("pencil", 14))),
    el("div", { id, popover: "auto", class: "popover-card", role: "dialog", "aria-label": t.avatar },
      el("h2", { class: "block-head" }, t.avatar),
      avatarPicker(current, onAvatar))
  ];
}

/** The same pattern as the colours: one radio per avatar, named for screen readers. */
function avatarPicker(current, onAvatar) {
  return el("div", { class: "avatars", role: "radiogroup", "aria-label": t.avatar },
    ...AVATARS.map(id => el("button", {
      class: `avatar-pick${id === current ? " is-on" : ""}`,
      type: "button", role: "radio",
      "aria-checked": String(id === current),
      "aria-label": t.avatarName[id],
      onclick: () => onAvatar(id)
    }, avatar(id, 52))));
}

/**
 * The sign-in block, in whichever of its states applies. It never hides a
 * failure: an app that quietly stops syncing is worse than one that says it
 * could not.
 */
function signInBlock({ cloud, form, onForm, onSignIn, onSignUp, onSignOut, onDelete, name, picture,
                       optional }) {
  if (cloud.available === false) {
    return el("div", { class: "card who" },
      el("span", { class: "avatar" }, avatar(picture, 52)),
      el("span", { class: "row-body" },
        el("p", { class: "row-title" }, t.noCloud),
        el("p", { class: "row-note" }, t.noCloudNote)));
  }

  if (cloud.user) {
    const line = {
      working: t.syncing,
      ready: cloud.lastSync ? t.syncedAt(cloud.lastSync) : t.synced,
      error: t.syncFailed,
      offline: t.syncWaiting
    }[cloud.status];

    return el("div", { class: "signed-in" },
      el("div", { class: "card who" },
        el("span", { class: "avatar" }, avatar(picture, 52)),
        el("span", { class: "row-body" },
          el("p", { class: "row-title" }, name || cloud.user.label || cloud.user.email),
          el("p", { class: `row-note${cloud.status === "error" ? " is-wrong" : ""}` }, line))),
      // Only deleting the account says more than the status line: the rest
      // is a sync that will be tried again, and its code helps nobody here.
      cloud.status === "error" && cloud.error?.where === "deleteAccount"
        ? el("p", { class: "block-note is-wrong" },
             cloud.error.message === "auth/requires-recent-login" ? t.deleteNeedsLogin : t.deleteFailed)
        : null,
      el("div", { class: "pair" },
        el("button", { class: "button", type: "button", onclick: onSignOut }, t.signOut),
        el("button", { class: "button button--danger", type: "button", onclick: onDelete },
          t.deleteAccount)));
  }

  // Signed out: one form, two buttons. Registering and signing in take the
  // same two fields, so they are not two screens. Without an email address
  // the first field takes a user name instead; main.js turns it into one.
  const noEmail = !!form.noEmail;
  const email = el("input", {
    class: "text-field", value: form.email,
    ...(noEmail
      ? { type: "text", autocomplete: "username", autocapitalize: "none", spellcheck: "false",
          placeholder: t.userNamePlaceholder, "aria-describedby": "user-name-hint" }
      : { type: "email", autocomplete: "email", inputmode: "email", placeholder: t.emailPlaceholder }),
    oninput: event => onForm({ email: event.target.value })
  });
  const noEmailSwitch = el("div", { class: "row setting no-email" },
    el("span", { class: "row-body" },
      el("p", { class: "row-title", id: "no-email-title" }, t.noEmail)),
    el("button", {
      class: `switch${noEmail ? " is-on" : ""}`, type: "button", role: "switch",
      "aria-checked": String(noEmail), "aria-labelledby": "no-email-title",
      onclick: () => onForm({ noEmail: !noEmail, error: null }, { redraw: true })
    }, el("span", { class: "switch-knob" })));
  const password = el("input", {
    class: "text-field", type: "password", value: form.password,
    autocomplete: "current-password", placeholder: t.passwordPlaceholder,
    "aria-describedby": noEmail ? "password-hint" : null,
    oninput: event => onForm({ password: event.target.value })
  });

  return el("div", { class: "signed-out" },
    // Said where the form is, so nobody takes it for a gate: everything in
    // the app works without an account.
    optional ? el("p", { class: "block-note" }, t.accountOptional) : null,
    // Without an email address each field says what it needs right under it.
    el("label", { class: "field" }, el("span", {}, noEmail ? t.userName : t.email), email,
      noEmail ? el("small", { class: "field-hint", id: "user-name-hint" }, t.userNameHint) : null),
    el("label", { class: "field" }, el("span", {}, t.password), password,
      noEmail ? el("small", { class: "field-hint", id: "password-hint" }, t.writeItDown) : null),
    noEmailSwitch,
    form.error ? el("p", { class: "block-note is-wrong" }, form.error) : null,
    // Without an email address the child is almost always new (user names came
    // with 0.6.0), so creating the account is the button that stands out.
    el("div", { class: "pair" },
      el("button", { class: noEmail ? "button button--primary" : "button", type: "button",
                     disabled: form.busy ? "" : null, onclick: onSignUp }, t.signUp),
      el("button", { class: noEmail ? "button" : "button button--primary", type: "button",
                     disabled: form.busy ? "" : null, onclick: onSignIn }, t.signInNow)));
}

export function account({ state, lessons, cloud, form, profileLocked = false,
                          onName, onAvatar, onAccent, onAutoCheck, onAutoNext, onShowEnglish, onWeekGoal, onForm,
                          onSignIn, onSignUp, onSignOut, onDelete, onUpdate = null, group = "" }) {
  const name = state.settings.name;

  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/" }, icon("back", 16), t.lessons)),
    el("h1", { class: "page-title" }, t.account),

    // A new version is waiting; the home screen marks the account icon.
    onUpdate
      ? el("div", { class: "card update" },
          el("p", { class: "row-title" }, t.updateReady),
          el("button", { class: "button update-button", type: "button", onclick: onUpdate },
            icon("download", 18), t.updateApply))
      : null,

    // Who you are first, then your account, then how the app looks. The name
    // is not part of signing in: under the password it read as a third
    // required field. No placeholder: one that looks like the right answer
    // invites leaving the field empty. Name, avatar and colour are read-only
    // while signed out on a device that belongs to an account: they are that
    // account's.
    el("div", { class: "me" },
      avatarChoice(state.settings.avatar, onAvatar, profileLocked),
      el("label", { class: "field me-name" },
        el("span", {}, t.yourName),
        el("input", {
          class: "text-field", type: "text", value: name, maxlength: "40",
          autocomplete: "given-name",
          readonly: profileLocked ? "" : null,
          "aria-describedby": profileLocked ? "profile-locked" : "name-kept",
          // Emptied after a name was given: the old one comes back with a
          // word why, here in the field, without a redraw (see main.js).
          // The field remembers the last name it saved: saving does not
          // redraw, so `name` from when the page was drawn may be old.
          onchange: profileLocked ? null : event => {
            const field = event.target;
            const value = field.value.trim();
            const before = field.dataset.saved ?? name;
            const kept = !value && before;
            field.value = kept ? before : value;
            document.getElementById("name-kept").hidden = !kept;
            if (!kept) { field.dataset.saved = value; onName(value); }
          }
        }))),
    profileLocked ? el("p", { id: "profile-locked", class: "block-note" }, t.profileLocked)
                  : el("p", { id: "name-kept", class: "block-note", hidden: "", "aria-live": "polite" }, t.nameKept),

    section(t.signIn,
      signInBlock({ cloud, form, name, picture: state.settings.avatar, optional: !profileLocked,
                    onForm, onSignIn, onSignUp, onSignOut, onDelete })),

    section(t.colour,
      accentPicker(state.settings.accent, onAccent, profileLocked)),

    section(t.practiceSettings,
      practiceSettings(state, { onAutoCheck, onAutoNext, onShowEnglish, onWeekGoal }, profileLocked)),

    section(t.more,
      el("div", { class: "list" },
        linkRow({ href: "#/account/help", name: t.help, note: t.helpNote, mark: "book" }),
        linkRow({ href: "#/account/glossary", name: t.glossary, note: t.glossaryNote, mark: "question" }),
        linkRow({ href: "#/account/changes", name: t.changes, note: t.changesNote, mark: "idea" }),
        linkRow({ href: "#/account/board", name: t.board,
                  note: group ? t.boardNoteIn(group) : t.boardNote, mark: "people" }))),

    el("p", { class: "lesson-code" },
      el("a", { href: "#/account/changes" }, t.version(VERSION)),
      ` · ${t.lessonsLoaded(lessons.length)}`));
}

/** A page of text under the account screen, with its way back and home. */
function textPage(title, ...children) {
  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/account" }, icon("back", 16), t.account),
      homeLink()),
    el("h1", { class: "page-title" }, title),
    ...children);
}

/**
 * How the app works, in more words than the glossary has room for: the place
 * to point someone who wonders why a question came back.
 */
export function help() {
  return textPage(t.help,
    ...t.helpSections.map(({ title, paragraphs }) => section(title,
      ...paragraphs.map(text => el("p", { class: "prose" }, text)))));
}

/** What changed, newest first, in the learner's words. */
export function changes() {
  return textPage(t.changes,
    ...CHANGES.map(({ version, date, lines }) => section(
      [t.version(version), el("span", { class: "block-head-note" }, t.changedOn(date))],
      el("ul", { class: "changes" }, ...lines.map(line => el("li", {}, line))))));
}

/** Every symbol and word the app uses, in the place people look afterwards. */
export function glossary() {
  const entry = (mark, name, text) => el("div", { class: "entry" },
    el("span", { class: "entry-mark" }, mark),
    el("span", {},
      el("p", { class: "row-title" }, name),
      el("p", { class: "entry-text" }, text)));

  return el("div", { class: "screen" },
    el("header", { class: "topbar" },
      el("a", { class: "back", href: "#/account" }, icon("back", 16), t.account),
      homeLink()),
    el("h1", { class: "page-title" }, t.glossary),

    section(t.symbols,
      entry(icon("repeat", 22), t.repeat, t.explainRepeat),
      entry(icon("book", 22), t.basics, t.explainBasics),
      entry(icon("practise", 22), t.practise, t.explainPractise),
      entry(icon("bookmark", 22), t.remind, t.explainRemind),
      entry(icon("question", 22), t.askAboutThis, t.explainAsk),
      entry(icon("calendar", 22), t.history, t.explainHistory)),

    section(t.words,
      entry(el("span", { class: "entry-word" }, "%"), t.secureWord, t.explainSecure),
      entry(el("span", { class: "entry-bar" },
              el("span", { class: "entry-bar-met" }), el("span", { class: "entry-bar-fill" })),
            t.barWord, t.explainBar),
      entry(el("span", { class: "entry-word" }, "⟳"), t.dueWord, t.explainDue),
      entry(el("span", { class: "entry-word" }, "150"), t.dailyGoalWord, t.explainDailyGoal),
      entry(icon("flame", 22), t.streak, t.explainStreak),
      entry(icon("flag", 22), t.weekGoal, t.explainWeekGoal),
      entry(icon("shield", 22), t.joker, t.explainJoker),
      entry(el("span", { class: "entry-word" }, "+10"), t.pointsLabel, t.explainPoints),
      entry(el("span", { class: "entry-word" }, "DE"), t.germanyWord, t.explainGermany),
      entry(el("span", { class: "entry-word" }, "+25"), t.extrasWord, t.explainExtras),
      entry(el("span", { class: "entry-word" }, "30"), t.masteredWord, t.explainMastered),
      entry(icon("people", 22), t.board, t.explainBoard)),

    section(t.badges,
      entry(medal("bronze", 22), t.badge.bronze, t.explainBronze),
      entry(medal("silver", 22), t.badge.silver, t.explainSilver),
      entry(medal("gold", 22), t.badge.gold, t.explainGold),
      entry(streakMedal(7, 22), t.streakBadgeWord, t.explainStreakBadges)));
}
