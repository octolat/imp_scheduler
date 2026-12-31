// Values you are most likely to want to change.

export const APP_NAME = "Scheduler";

// Hours covered by each day column (24-hour clock).
export const DAY_START_HOUR = 7;
export const DAY_END_HOUR = 23;

// Pause before a week expands or shrinks, so it doesn't flicker as the mouse passes.
export const HOVER_DELAY_MS = 120;

// Starting values for the settings page.
export const DEFAULT_SETTINGS = {
  theme: "dark", // "dark" or "light"
  weekday: { start: "17:00", end: "22:00" },
  weekend: { start: "09:00", end: "22:00" },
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

// The nature of an event. A higher cost means the app is slower to suggest moving it.
export const EVENT_KINDS = {
  other: { label: "Other", moveCost: 2 },
  work: { label: "Work", moveCost: null }, // null: never moved
  school: { label: "School", moveCost: null },
  tuition: { label: "Tuition or class", moveCost: 4 },
  sport: { label: "Sport or hobby", moveCost: 3 },
  social: { label: "Seeing friends", moveCost: 3 },
  study: { label: "Homework or study", moveCost: 1 },
  chores: { label: "Chores", moveCost: 1 },
  rest: { label: "Rest or games", moveCost: 1 },
};

export const URGENCIES = {
  low: { label: "Low: can move", moveCost: 0 },
  medium: { label: "Medium", moveCost: 1 },
  high: { label: "High: can't move", moveCost: null },
};

// Schedule shifts aim to open up at least this much time, using at most this many moves.
export const SHIFT_SLOT_MINUTES = 60;
export const MAX_MOVES = 2;

export const INTERESTS = [
  "Nature", "Sports", "Food", "Games", "Music", "Movies", "Art", "Reading", "Helping others", "Science",
];
