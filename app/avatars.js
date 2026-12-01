// The avatars the learner can pick from. No DOM.
//
// Each id is the file name in images/avatars/ without ".png", and it is
// permanent, like an item key: the choice is stored and synced by id, so a
// renamed file silently loses it. Add new ones; never rename or reuse.
//
// The order is the order of the picker. tools/check-cache.mjs checks that this
// list, the files on disk and the service worker's precache list agree.

export const AVATARS = [
  "girl-long-hair", "girl-braids", "girl-curly-buns", "girl-glasses",
  "boy-blond", "boy-glasses", "boy-red-cap", "boy-blue-cap",
  "cat", "dog", "bunny", "fox", "bear", "panda",
  "lion", "monkey", "mouse", "raccoon", "pig", "penguin", "owl", "chick"
];

/** What a learner has before choosing, so there is no "nothing chosen" state. */
export const DEFAULT_AVATAR = "girl-long-hair";

/** Where an avatar's picture is, relative to index.html. */
export const avatarPath = id => `images/avatars/${id}.png`;
