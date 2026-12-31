// A made-up family for demonstrations. Dates are set relative to the current week.
import { addDays, toDateKey } from "./time.js";

export const sampleMembers = [
  { id: "mom", name: "Mom", role: "parent", color: "#ffadad", interests: ["Food", "Nature"], socialInterests: [] },
  { id: "dad", name: "Dad", role: "parent", color: "#a0c4ff", interests: ["Sports", "Nature"], socialInterests: [] },
  { id: "teen1", name: "Ethan", role: "teen", color: "#b5e8b0", interests: ["Sports", "Games"], socialInterests: [] },
  { id: "teen2", name: "Chloe", role: "teen", color: "#ffcf9f", interests: ["Music", "Art"], socialInterests: [] },
];

// minutes: travel time each way from home
export const samplePlaces = [
  { id: "office", name: "Office", minutes: 35 },
  { id: "school", name: "School", minutes: 20 },
  { id: "town", name: "Town", minutes: 30 },
];

export const sampleBucketList = [
  { id: "bucket-1", title: "Beach picnic", minutes: 180, memberId: "mom" },
  { id: "bucket-2", title: "Bake banana bread", minutes: 90, memberId: "mom" },
  { id: "bucket-3", title: "Cycling at the park", minutes: 90, memberId: "dad" },
  { id: "bucket-4", title: "Basketball, two against two", minutes: 60, memberId: "teen1" },
  { id: "bucket-5", title: "Ice cream and a chat", minutes: 30, memberId: "teen2" },
  { id: "bucket-6", title: "Karaoke battle", minutes: 60, memberId: "teen2" },
];

// One activity from last week, so there is something to rate.
export function buildSamplePlans(firstSunday) {
  return [{
    id: "sample-plan",
    activityKey: "board-games",
    title: "Board game night",
    date: toDateKey(addDays(firstSunday, -2)),
    start: "20:00",
    end: "21:00",
    travel: 0,
    interests: ["Games"],
    tip: "Swap games with neighbours instead of buying new ones.",
    finished: true,
  }];
}

// [member, title, day (0 = first Sunday, 13 = second Saturday), start, end, repeat,
//  urgency, place (or minutes of travel, or null for home)]
const rows = [
  // Work and school
  ["mom", "Work", 1, "08:30", "18:45", "weekdays", "high", "office"],
  ["dad", "Work", 1, "09:00", "19:00", "weekdays", "high", "office"],
  ["teen1", "School", 1, "07:30", "14:30", "weekdays", "high", "school"],
  ["teen2", "School", 1, "07:30", "14:00", "weekdays", "high", "school"],

  // Weekly activities
  ["teen1", "Basketball", 1, "15:00", "18:00", "weekly", "medium", 20],
  ["teen1", "Maths tuition", 1, "19:00", "21:00", "weekly", "high", 15],
  ["teen2", "Homework", 1, "19:00", "21:00", "weekly", "medium", null],
  ["mom", "Work emails", 1, "21:00", "22:00", "weekly", "medium", null],
  ["dad", "Gym", 1, "21:00", "22:30", "weekly", "low", 20],

  ["teen2", "Dance", 2, "15:00", "18:00", "weekly", "medium", 20],
  ["teen1", "Homework", 2, "19:00", "20:30", "weekly", "medium", null],

  ["teen1", "Homework", 3, "19:00", "21:30", "weekly", "medium", null],
  ["teen2", "Science tuition", 3, "19:00", "21:00", "weekly", "high", 15],

  ["teen1", "Basketball", 4, "15:00", "18:00", "weekly", "medium", 20],
  ["mom", "Yoga", 4, "19:00", "20:15", "weekly", "low", null],
  ["dad", "Overseas call", 4, "19:00", "20:30", "weekly", "high", null],
  ["teen1", "Study group", 4, "20:15", "22:00", "weekly", "medium", null],
  ["teen2", "Homework", 4, "20:15", "22:00", "weekly", "medium", null],

  ["teen2", "Dance", 5, "15:00", "17:30", "weekly", "medium", 20],
  ["teen1", "Gaming with friends", 5, "19:00", "22:00", "weekly", "low", null],

  ["teen1", "Basketball match", 6, "09:00", "12:00", "weekly", "high", 20],
  ["teen2", "English tuition", 6, "09:00", "11:30", "weekly", "high", 15],
  ["mom", "Groceries", 6, "11:30", "13:00", "weekly", "low", "town"],
  ["dad", "Car servicing", 6, "11:30", "13:00", "never", "medium", "town"],

  // First week only
  ["mom", "Brunch with friends", 0, "09:00", "12:00", "never", "medium", "town"],
  ["dad", "Cycling", 0, "09:00", "12:00", "never", "low", null],
  ["teen1", "Movie with friends", 0, "12:00", "17:00", "never", "medium", "town"],
  ["teen2", "Art project", 0, "12:00", "17:00", "never", "medium", null],
  ["mom", "Meal prep", 0, "17:00", "19:00", "never", "low", null],
  ["dad", "Fix the sink", 0, "17:00", "19:00", "never", "low", null],
  ["teen1", "Homework", 0, "19:00", "22:00", "never", "medium", null],
  ["teen2", "Homework", 0, "19:00", "22:00", "never", "medium", null],
  ["teen2", "Group project", 2, "19:00", "20:30", "never", "high", null],
  ["mom", "Team dinner", 5, "18:45", "22:00", "never", "high", "town"],
  ["dad", "Drinks with colleagues", 5, "19:00", "22:00", "never", "low", "town"],
  ["teen1", "Homework", 6, "13:00", "16:00", "never", "medium", null],
  ["teen2", "Shopping with friends", 6, "13:00", "16:00", "never", "low", "town"],
  ["mom", "Visit Grandma", 6, "16:00", "19:00", "never", "high", 25],
  ["dad", "Visit Grandma", 6, "16:00", "19:00", "never", "high", 25],
  ["teen1", "Birthday party", 6, "19:00", "22:00", "never", "high", "town"],
  ["teen2", "Sleepover", 6, "19:00", "22:00", "never", "medium", "town"],

  // Second week only
  ["teen1", "Homework", 7, "10:00", "12:00", "never", "medium", null],
  ["teen2", "Dance practice", 7, "09:00", "12:00", "never", "medium", 20],
  ["mom", "Laundry", 7, "09:00", "10:00", "never", "low", null],
  ["dad", "Cycling", 7, "09:00", "10:30", "never", "low", null],
  ["teen2", "Homework", 7, "19:00", "22:00", "never", "medium", null],
  ["teen1", "Online gaming", 7, "19:00", "22:00", "never", "low", null],
  ["mom", "Parents' meeting", 9, "19:00", "21:00", "never", "high", "school"],
  ["dad", "Late meeting", 9, "19:00", "21:30", "never", "high", "office"],
  ["teen2", "Homework", 9, "20:30", "22:00", "never", "medium", null],
  ["teen1", "Shower and pack", 9, "21:00", "22:00", "never", "low", null],
  ["teen2", "Homework", 12, "19:00", "22:00", "never", "medium", null],
  ["dad", "Work trip", 13, "09:00", "18:00", "never", "high", "office"],
  ["teen1", "Homework", 13, "13:00", "16:00", "never", "medium", null],
  ["teen2", "Babysitting", 13, "13:00", "16:00", "never", "high", 25],
];

export function buildSampleEvents(firstSunday) {
  return rows.map(([memberId, title, day, start, end, repeat, urgency, place], index) => ({
    id: `sample-${index + 1}`,
    memberId,
    title,
    date: toDateKey(addDays(firstSunday, day)),
    start,
    end,
    repeat,
    repeatUntil: null,
    urgency,
    location: typeof place === "string" ? place : null, // the id of a place
    travel: typeof place === "number" ? place : null, // minutes each way, if it isn't a saved place
  }));
}
