// A made-up family for demonstrations. Dates are set relative to the current week.
import { addDays, toDateKey } from "./time.js";

export const sampleMembers = [
  { id: "mom", name: "Mom", role: "parent", color: "#ffadad" },
  { id: "dad", name: "Dad", role: "parent", color: "#a0c4ff" },
  { id: "teen1", name: "Ethan", role: "teen", color: "#b5e8b0" },
  { id: "teen2", name: "Chloe", role: "teen", color: "#ffcf9f" },
];

// [member, title, day (0 = first Sunday, 13 = second Saturday), start, end, repeat]
const rows = [
  // Work and school
  ["mom", "Work", 1, "08:30", "18:45", "weekdays"],
  ["dad", "Work", 1, "09:00", "19:00", "weekdays"],
  ["teen1", "School", 1, "07:30", "14:30", "weekdays"],
  ["teen2", "School", 1, "07:30", "14:00", "weekdays"],

  // Weekly activities
  ["teen1", "Basketball", 1, "15:00", "18:00", "weekly"],
  ["teen1", "Maths tuition", 1, "19:00", "21:00", "weekly"],
  ["teen2", "Homework", 1, "19:00", "21:00", "weekly"],
  ["mom", "Work emails", 1, "21:00", "22:00", "weekly"],
  ["dad", "Gym", 1, "21:00", "22:30", "weekly"],

  ["teen2", "Dance", 2, "15:00", "18:00", "weekly"],
  ["teen1", "Homework", 2, "19:00", "20:30", "weekly"],

  ["teen1", "Homework", 3, "19:00", "21:30", "weekly"],
  ["teen2", "Science tuition", 3, "19:00", "21:30", "weekly"],

  ["teen1", "Basketball", 4, "15:00", "18:00", "weekly"],
  ["mom", "Yoga", 4, "19:00", "20:15", "weekly"],
  ["dad", "Overseas call", 4, "19:00", "20:30", "weekly"],
  ["teen1", "Study group", 4, "20:15", "22:00", "weekly"],
  ["teen2", "Homework", 4, "20:15", "22:00", "weekly"],

  ["teen2", "Dance", 5, "15:00", "17:30", "weekly"],
  ["teen1", "Gaming with friends", 5, "19:00", "22:00", "weekly"],

  ["teen1", "Basketball match", 6, "09:00", "12:00", "weekly"],
  ["teen2", "English tuition", 6, "09:00", "11:30", "weekly"],
  ["mom", "Groceries", 6, "11:30", "13:00", "weekly"],
  ["dad", "Car servicing", 6, "11:30", "13:00", "never"],

  // First week only
  ["mom", "Brunch with friends", 0, "09:00", "12:00", "never"],
  ["dad", "Cycling", 0, "09:00", "12:00", "never"],
  ["teen1", "Movie with friends", 0, "12:00", "17:00", "never"],
  ["teen2", "Art project", 0, "12:00", "17:00", "never"],
  ["mom", "Meal prep", 0, "17:00", "19:00", "never"],
  ["dad", "Fix the sink", 0, "17:00", "19:00", "never"],
  ["teen1", "Homework", 0, "19:00", "22:00", "never"],
  ["teen2", "Homework", 0, "19:00", "22:00", "never"],
  ["teen2", "Group project", 2, "19:00", "20:30", "never"],
  ["mom", "Team dinner", 5, "18:45", "22:00", "never"],
  ["dad", "Drinks with colleagues", 5, "19:00", "22:00", "never"],
  ["teen1", "Homework", 6, "13:00", "16:00", "never"],
  ["teen2", "Shopping with friends", 6, "13:00", "16:00", "never"],
  ["mom", "Visit Grandma", 6, "16:00", "19:00", "never"],
  ["dad", "Visit Grandma", 6, "16:00", "19:00", "never"],
  ["teen1", "Birthday party", 6, "19:00", "22:00", "never"],
  ["teen2", "Sleepover", 6, "19:00", "22:00", "never"],

  // Second week only
  ["teen1", "Homework", 7, "10:00", "12:00", "never"],
  ["teen2", "Dance practice", 7, "09:00", "12:00", "never"],
  ["mom", "Laundry", 7, "09:00", "10:00", "never"],
  ["dad", "Cycling", 7, "09:00", "10:30", "never"],
  ["teen2", "Homework", 7, "19:00", "22:00", "never"],
  ["teen1", "Online gaming", 7, "19:00", "22:00", "never"],
  ["mom", "Parents' meeting", 9, "19:00", "21:00", "never"],
  ["dad", "Late meeting", 9, "19:00", "21:30", "never"],
  ["teen2", "Homework", 9, "20:30", "22:00", "never"],
  ["teen1", "Shower and pack", 9, "21:00", "22:00", "never"],
  ["teen2", "Homework", 12, "19:00", "22:00", "never"],
  ["dad", "Work trip", 13, "09:00", "18:00", "never"],
  ["teen1", "Homework", 13, "13:00", "16:00", "never"],
  ["teen2", "Babysitting", 13, "13:00", "16:00", "never"],
];

export function buildSampleEvents(firstSunday) {
  return rows.map(([memberId, title, day, start, end, repeat], index) => ({
    id: `sample-${index + 1}`,
    memberId,
    title,
    date: toDateKey(addDays(firstSunday, day)),
    start,
    end,
    repeat,
    repeatUntil: null,
    location: null, // not used yet; reserved for the location tag
  }));
}
