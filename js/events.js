// Works out which events happen on a date, including repeating ones.
import { fromDateKey, isWeekend, toDateKey, toMinutes } from "./time.js";

// Google Calendar events can only be changed in Google Calendar.
export function isViewOnly(event) {
  return event.source === "google";
}

function happensOn(event, date) {
  const key = toDateKey(date);
  if (key < event.date) return false;
  if (event.repeatUntil && key > event.repeatUntil) return false;
  if (event.skipDates?.includes(key)) return false; // moved to another time that day

  const first = fromDateKey(event.date);
  switch (event.repeat) {
    case "daily": return true;
    case "weekdays": return !isWeekend(date);
    case "weekly": return date.getDay() === first.getDay();
    case "monthly": return date.getDate() === first.getDate();
    default: return key === event.date; // "never"
  }
}

export function eventsOn(events, date) {
  return events
    .filter((event) => happensOn(event, date))
    .map((event) => ({
      ...event,
      startMinutes: toMinutes(event.start),
      endMinutes: toMinutes(event.end),
    }));
}
