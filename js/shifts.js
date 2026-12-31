// Suggests moving a few events on days when the family has no time together.
//
// It tries each possible hour in the day, works out which events are in the way,
// and looks for the nearest other time that day for each one. Events that are hard
// to move (work, school, high urgency) are never touched, and the easiest option wins.
import { DAY_END_HOUR, DAY_START_HOUR, EVENT_KINDS, MAX_MOVES, SHIFT_SLOT_MINUTES, URGENCIES } from "./config.js";
import { busyOn, findUpcomingSlots, windowFor } from "./freeSlots.js";
import { roundUp, toDateKey } from "./time.js";

const STEP = 15;

// How hard an event is to move, or null if it shouldn't be.
export function moveCost(item) {
  if (!item.memberId) return null; // an activity the family already planned
  const kind = EVENT_KINDS[item.kind ?? "other"].moveCost;
  const urgency = URGENCIES[item.urgency ?? "medium"].moveCost;
  return kind === null || urgency === null ? null : 1 + kind + urgency;
}

const overlaps = (item, start, end) => item.busyFrom < end && item.busyTo > start;

// The nearest start for an event that avoids the slot and its owner's other events.
function findNewStart(item, slot, others, earliest) {
  const length = item.endMinutes - item.startMinutes;
  const own = others.filter((other) => !other.memberId || other.memberId === item.memberId);
  let best = null;
  for (let start = earliest; start + length <= DAY_END_HOUR * 60; start += STEP) {
    const from = start - item.travel;
    const to = start + length + item.travel;
    const clashes = (from < slot.end && to > slot.start) || own.some((other) => overlaps(other, from, to));
    if (clashes) continue;
    if (best === null || Math.abs(start - item.startMinutes) < Math.abs(best - item.startMinutes)) best = start;
  }
  return best;
}

function tryToOpen(slot, items, earliest) {
  const inTheWay = items.filter((item) => overlaps(item, slot.start, slot.end));
  if (inTheWay.length > MAX_MOVES || inTheWay.some((item) => moveCost(item) === null)) return null;
  if (inTheWay.some((item) => item.startMinutes < earliest)) return null; // already started

  let others = items.filter((item) => !inTheWay.includes(item));
  const moves = [];
  let cost = 0;
  for (const item of inTheWay) {
    const start = findNewStart(item, slot, others, earliest);
    if (start === null) return null;
    const end = start + item.endMinutes - item.startMinutes;
    moves.push({ eventId: item.id, memberId: item.memberId, from: item.startMinutes, fromEnd: item.endMinutes, start, end });
    others = [...others, { ...item, busyFrom: start - item.travel, busyTo: end + item.travel }];
    cost += moveCost(item) + Math.abs(start - item.startMinutes) / 60;
  }
  return { slot, moves, cost };
}

// Returns { date, slot, moves, cost } or null if the day has free time or nothing sensible can move.
export function suggestShift(data, date, now = new Date()) {
  const key = toDateKey(date);
  const today = toDateKey(now);
  if (key < today || findUpcomingSlots(data, date, now).length > 0) return null;

  const isToday = key === today;
  const earliest = Math.max(
    DAY_START_HOUR * 60,
    isToday ? roundUp(now.getHours() * 60 + now.getMinutes(), STEP) : 0,
  );
  const items = busyOn(data, date);
  const hours = windowFor(date, data.settings);
  const length = Math.max(SHIFT_SLOT_MINUTES, data.settings.minMinutes);

  let best = null;
  for (let start = roundUp(Math.max(hours.start, earliest), STEP); start + length <= hours.end; start += STEP) {
    const option = tryToOpen({ start, end: start + length }, items, earliest);
    if (option && option.moves.length > 0 && (!best || option.cost < best.cost)) best = option;
  }
  return best && { date: key, ...best };
}
