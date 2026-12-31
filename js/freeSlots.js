// Finds times when the whole family is free, allowing for travel.
import { DAY_END_HOUR, DAY_START_HOUR } from "./config.js";
import { eventsOn } from "./events.js";
import { roundUp, toDateKey, toMinutes } from "./time.js";

// Tidies up a number of travel minutes that someone typed.
export function readTravel(value) {
  return Math.min(180, Math.max(0, Math.round(Number(value) || 0)));
}

// Minutes needed to get between home and an event. An event has its own travel time
// if "Other" was chosen instead of a saved place.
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

// Returns [{ start, end }] in minutes, looking at every hour the calendar shows.
export function findFreeSlots(data, date) {
  const dayEnd = DAY_END_HOUR * 60;
  const slots = [];

  // Walk through the day, keeping the gaps that nobody's events cover.
  let freeFrom = DAY_START_HOUR * 60;
  const addSlot = (end) => {
    if (end - freeFrom >= data.settings.minMinutes) slots.push({ start: freeFrom, end });
  };

  for (const item of busyOn(data, date).sort((a, b) => a.busyFrom - b.busyFrom)) {
    addSlot(Math.min(item.busyFrom, dayEnd));
    freeFrom = Math.max(freeFrom, item.busyTo);
  }
  addSlot(dayEnd);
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
