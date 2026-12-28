// Values you are most likely to want to change.

export const APP_NAME = "Scheduler";

// Hours covered by each day column (24-hour clock).
export const DAY_START_HOUR = 7;
export const DAY_END_HOUR = 23;

// Pause before a week expands or shrinks, so it doesn't flicker as the mouse passes.
export const HOVER_DELAY_MS = 120;

// Starting rules for free slots. These move to the settings page later.
export const FREE_SLOT_RULES = {
  weekday: { start: "17:00", end: "22:00" },
  weekend: { start: "09:00", end: "22:00" },
  minMinutes: 30,
};
