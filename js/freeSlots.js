// Finds times when the whole family is free.
import { isWeekend, toMinutes } from "./time.js";

// dayEvents: everyone's events for one date. Returns [{ start, end }] in minutes.
export function findFreeSlots(dayEvents, date, rules) {
  const hours = isWeekend(date) ? rules.weekend : rules.weekday;
  const windowEnd = toMinutes(hours.end);
  const slots = [];

  // Walk through the day, keeping the gaps that nobody's events cover.
  let freeFrom = toMinutes(hours.start);
  const addSlot = (end) => {
    if (end - freeFrom >= rules.minMinutes) slots.push({ start: freeFrom, end });
  };

  for (const event of [...dayEvents].sort((a, b) => a.startMinutes - b.startMinutes)) {
    addSlot(Math.min(event.startMinutes, windowEnd));
    freeFrom = Math.max(freeFrom, event.endMinutes);
  }
  addSlot(windowEnd);
  return slots;
}
