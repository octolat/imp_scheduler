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
  { id: "tuition", name: "Tuition centre", minutes: 15 },
  { id: "sports", name: "Sports hall", minutes: 20 },
  { id: "town", name: "Town", minutes: 30 },
  { id: "grandma", name: "Grandma's", minutes: 25 },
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
//  nature, urgency, place]
const rows = [
  // Work and school
  ["mom", "Work", 1, "08:30", "18:45", "weekdays", "work", "high", "office"],
  ["dad", "Work", 1, "09:00", "19:00", "weekdays", "work", "high", "office"],
  ["teen1", "School", 1, "07:30", "14:30", "weekdays", "school", "high", "school"],
  ["teen2", "School", 1, "07:30", "14:00", "weekdays", "school", "high", "school"],

  // Weekly activities
  ["teen1", "Basketball", 1, "15:00", "18:00", "weekly", "sport", "medium", "sports"],
  ["teen1", "Maths tuition", 1, "19:00", "21:00", "weekly", "tuition", "high", "tuition"],
  ["teen2", "Homework", 1, "19:00", "21:00", "weekly", "study", "medium", null],
  ["mom", "Work emails", 1, "21:00", "22:00", "weekly", "chores", "medium", null],
  ["dad", "Gym", 1, "21:00", "22:30", "weekly", "sport", "low", "sports"],

  ["teen2", "Dance", 2, "15:00", "18:00", "weekly", "sport", "medium", "sports"],
  ["teen1", "Homework", 2, "19:00", "20:30", "weekly", "study", "medium", null],

  ["teen1", "Homework", 3, "19:00", "21:30", "weekly", "study", "medium", null],
  ["teen2", "Science tuition", 3, "19:00", "21:00", "weekly", "tuition", "high", "tuition"],

  ["teen1", "Basketball", 4, "15:00", "18:00", "weekly", "sport", "medium", "sports"],
  ["mom", "Yoga", 4, "19:00", "20:15", "weekly", "sport", "low", null],
  ["dad", "Overseas call", 4, "19:00", "20:30", "weekly", "work", "high", null],
  ["teen1", "Study group", 4, "20:15", "22:00", "weekly", "study", "medium", null],
  ["teen2", "Homework", 4, "20:15", "22:00", "weekly", "study", "medium", null],

  ["teen2", "Dance", 5, "15:00", "17:30", "weekly", "sport", "medium", "sports"],
  ["teen1", "Gaming with friends", 5, "19:00", "22:00", "weekly", "rest", "low", null],

  ["teen1", "Basketball match", 6, "09:00", "12:00", "weekly", "sport", "high", "sports"],
  ["teen2", "English tuition", 6, "09:00", "11:30", "weekly", "tuition", "high", "tuition"],
  ["mom", "Groceries", 6, "11:30", "13:00", "weekly", "chores", "low", "town"],
  ["dad", "Car servicing", 6, "11:30", "13:00", "never", "chores", "medium", "town"],

  // First week only
  ["mom", "Brunch with friends", 0, "09:00", "12:00", "never", "social", "medium", "town"],
  ["dad", "Cycling", 0, "09:00", "12:00", "never", "sport", "low", null],
  ["teen1", "Movie with friends", 0, "12:00", "17:00", "never", "social", "medium", "town"],
  ["teen2", "Art project", 0, "12:00", "17:00", "never", "study", "medium", null],
  ["mom", "Meal prep", 0, "17:00", "19:00", "never", "chores", "low", null],
  ["dad", "Fix the sink", 0, "17:00", "19:00", "never", "chores", "low", null],
  ["teen1", "Homework", 0, "19:00", "22:00", "never", "study", "medium", null],
  ["teen2", "Homework", 0, "19:00", "22:00", "never", "study", "medium", null],
  ["teen2", "Group project", 2, "19:00", "20:30", "never", "study", "high", null],
  ["mom", "Team dinner", 5, "18:45", "22:00", "never", "work", "high", "town"],
  ["dad", "Drinks with colleagues", 5, "19:00", "22:00", "never", "social", "low", "town"],
  ["teen1", "Homework", 6, "13:00", "16:00", "never", "study", "medium", null],
  ["teen2", "Shopping with friends", 6, "13:00", "16:00", "never", "social", "low", "town"],
  ["mom", "Visit Grandma", 6, "16:00", "19:00", "never", "other", "high", "grandma"],
  ["dad", "Visit Grandma", 6, "16:00", "19:00", "never", "other", "high", "grandma"],
  ["teen1", "Birthday party", 6, "19:00", "22:00", "never", "social", "high", "town"],
  ["teen2", "Sleepover", 6, "19:00", "22:00", "never", "social", "medium", "town"],

  // Second week only
  ["teen1", "Homework", 7, "10:00", "12:00", "never", "study", "medium", null],
  ["teen2", "Dance practice", 7, "09:00", "12:00", "never", "sport", "medium", "sports"],
  ["mom", "Laundry", 7, "09:00", "10:00", "never", "chores", "low", null],
  ["dad", "Cycling", 7, "09:00", "10:30", "never", "sport", "low", null],
  ["teen2", "Homework", 7, "19:00", "22:00", "never", "study", "medium", null],
  ["teen1", "Online gaming", 7, "19:00", "22:00", "never", "rest", "low", null],
  ["mom", "Parents' meeting", 9, "19:00", "21:00", "never", "school", "high", "school"],
  ["dad", "Late meeting", 9, "19:00", "21:30", "never", "work", "high", "office"],
  ["teen2", "Homework", 9, "20:30", "22:00", "never", "study", "medium", null],
  ["teen1", "Shower and pack", 9, "21:00", "22:00", "never", "rest", "low", null],
  ["teen2", "Homework", 12, "19:00", "22:00", "never", "study", "medium", null],
  ["dad", "Work trip", 13, "09:00", "18:00", "never", "work", "high", "office"],
  ["teen1", "Homework", 13, "13:00", "16:00", "never", "study", "medium", null],
  ["teen2", "Babysitting", 13, "13:00", "16:00", "never", "other", "high", "grandma"],
];

export function buildSampleEvents(firstSunday) {
  return rows.map(([memberId, title, day, start, end, repeat, kind, urgency, location], index) => ({
    id: `sample-${index + 1}`,
    memberId,
    title,
    date: toDateKey(addDays(firstSunday, day)),
    start,
    end,
    repeat,
    repeatUntil: null,
    kind,
    urgency,
    location, // the id of a place, or null for home
  }));
}
