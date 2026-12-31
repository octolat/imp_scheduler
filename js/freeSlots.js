// Finds times when the whole family is free, allowing for travel.
import { eventsOn } from "./events.js";
import { isWeekend, roundUp, toDateKey, toMinutes } from "./time.js";

// Minutes needed to get between home and an event's place.
export function travelMinutes(item, { places, settings }) {
  if (!settings.includeTravel) return 0;
  return item.travel ?? places.find((place) => place.id === item.location)?.minutes ?? 0;
}

export function plansOn(plans, date) {
  const key = toDateKey(date);
  return plans
    .filter((plan) => plan.date === key)
    .map((plan) => ({ ...plan, startMinutes: toMinutes(plan.start), endMinutes: toMinutes(plan.end) }));
}

// Everything that keeps someone busy on a date, widened by the travel on each side.
export function busyOn(data, date) {
  return [...eventsOn(data.events, date), ...plansOn(data.plans, date)].map((item) => {
    const travel = travelMinutes(item, data);
    return { ...item, travel, busyFrom: item.startMinutes - travel, busyTo: item.endMinutes + travel };
  });
}

// The hours that count for a date, from the settings.
export function windowFor(date, settings) {
  const { start, end } = isWeekend(date) ? settings.weekend : settings.weekday;
  return { start: toMinutes(start), end: toMinutes(end) };
}

// Returns [{ start, end }] in minutes.
export function findFreeSlots(data, date) {
  const { start, end: windowEnd } = windowFor(date, data.settings);
  const slots = [];

  // Walk through the day, keeping the gaps that nobody's events cover.
  let freeFrom = start;
  const addSlot = (end) => {
    if (end - freeFrom >= data.settings.minMinutes) slots.push({ start: freeFrom, end });
  };

  for (const item of busyOn(data, date).sort((a, b) => a.busyFrom - b.busyFrom)) {
    addSlot(Math.min(item.busyFrom, windowEnd));
    freeFrom = Math.max(freeFrom, item.busyTo);
  }
  addSlot(windowEnd);
  return slots;
}

// Leaves out time that has already passed.
export function findUpcomingSlots(data, date, now = new Date()) {
  const key = toDateKey(date);
  const today = toDateKey(now);
  if (key < today) return [];
  const slots = findFreeSlots(data, date);
  if (key > today) return slots;

  const earliest = roundUp(now.getHours() * 60 + now.getMinutes(), 15);
  return slots
    .map((slot) => ({ start: Math.max(slot.start, earliest), end: slot.end }))
    .filter((slot) => slot.end - slot.start >= data.settings.minMinutes);
}
