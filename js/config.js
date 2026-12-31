// Values you are most likely to want to change.

export const APP_NAME = "Scheduler";

// Hours covered by each day column, and searched for free slots (24-hour clock).
export const DAY_START_HOUR = 7;
export const DAY_END_HOUR = 23;

// Pause before a week expands or shrinks, so it doesn't flicker as the mouse passes.
export const HOVER_DELAY_MS = 120;

// Starting values for the settings page.
export const DEFAULT_SETTINGS = {
  theme: "dark", // "dark" or "light"
  minMinutes: 30,
  includeTravel: true,
  parentsSeeTeenDetails: true,
};

// Pastel colours members can choose from. Purple is left out because it means "free".
export const MEMBER_COLORS = [
  { name: "Red", value: "#ffadad" },
  { name: "Blue", value: "#a0c4ff" },
  { name: "Green", value: "#b5e8b0" },
  { name: "Orange", value: "#ffcf9f" },
  { name: "Pink", value: "#f7b5e0" },
  { name: "Teal", value: "#9fe3dc" },
  { name: "Yellow", value: "#f5e69a" },
  { name: "Sand", value: "#d9c7a7" },
];

// How freely an event can move. A higher cost means the app is slower to suggest moving it.
export const URGENCIES = {
  low: { label: "Low: can move", moveCost: 0 },
  medium: { label: "Medium", moveCost: 1 },
  high: { label: "High: can't move", moveCost: null }, // null: never moved
};

// The most events the app will suggest moving to make room for one activity.
export const MAX_MOVES = 2;

export const INTERESTS = [
  "Nature", "Sports", "Food", "Games", "Music", "Movies", "Art", "Reading", "Helping others", "Science",
];
