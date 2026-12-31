// Suggests moving a few events to make room for an activity.
//
// It tries each possible start time in the day, works out which events are in the way,
// and looks for the nearest other time that day for each one. High urgency and
// Google Calendar events are never touched, and the easiest option wins.
import { DAY_END_HOUR, DAY_START_HOUR, MAX_MOVES, URGENCIES } from "./config.js";
import { isViewOnly } from "./events.js";
import { busyOn } from "./freeSlots.js";
import { roundUp, toDateKey } from "./time.js";

const STEP = 15;

// How hard an event is to move, or null if it shouldn't be.
export function moveCost(item) {
  if (!item.memberId) return null; // an activity the family already planned
  if (isViewOnly(item)) return null; // can only be moved in Google Calendar
  const urgency = URGENCIES[item.urgency ?? "medium"].moveCost;
  return urgency === null ? null : 1 + urgency;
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

// Returns { date, slot, when, moves, cost }, or null if nothing sensible can move.
// slot includes travel; when is the activity itself.
export function suggestShift(data, date, activity, now = new Date()) {
  const key = toDateKey(date);
  const today = toDateKey(now);
  if (key < today) return null;

  const isToday = key === today;
  const earliest = Math.max(
    DAY_START_HOUR * 60,
    isToday ? roundUp(now.getHours() * 60 + now.getMinutes(), STEP) : 0,
  );
  const items = busyOn(data, date);
  const travel = activity.travel ?? 0;
  const first = Math.max(earliest + travel, (activity.from ?? 0) * 60);
  const last = Math.min(DAY_END_HOUR * 60 - travel, (activity.to ?? 24) * 60) - activity.minutes;

  let best = null;
  for (let start = roundUp(first, STEP); start <= last; start += STEP) {
    const when = { start, end: start + activity.minutes };
    const option = tryToOpen({ start: when.start - travel, end: when.end + travel }, items, earliest);
    if (option && option.moves.length > 0 && (!best || option.cost < best.cost)) best = { ...option, when };
  }
  return best && { date: key, ...best };
}
