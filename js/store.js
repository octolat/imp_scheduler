// Holds the app's data and keeps a copy in this browser, so it survives a refresh.
import { DEFAULT_SETTINGS } from "./config.js";
import {
  buildSampleEvents, buildSamplePlans, sampleBucketList, sampleMembers, samplePlaces,
} from "./sampleData.js";
import { eventsOn, isViewOnly } from "./events.js";
import { busyOn } from "./freeSlots.js";
import { addDays, fromDateKey, startOfWeek, toDateKey, toMinutes, toTime } from "./time.js";

const STORAGE_KEY = "scheduler-data";

export const data = load();

function sampleData() {
  const firstSunday = startOfWeek(new Date());
  return structuredClone({
    members: sampleMembers,
    places: samplePlaces,
    events: buildSampleEvents(firstSunday),
    bucketList: sampleBucketList,
    plans: buildSamplePlans(firstSunday), // activities the family has picked
    ratings: [], // { planId, memberId, activityKey, interests, stars }
    requests: [], // schedule shifts waiting for people to agree
    connections: {}, // memberId: { google: true, social: ["Video app"] }
    settings: DEFAULT_SETTINGS,
    viewerId: sampleMembers[0].id,
  });
}

function load() {
  const fresh = sampleData();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const isUsable = saved?.members?.length > 0 && Array.isArray(saved.events)
      && saved.members.some((member) => member.id === saved.viewerId);
    if (!isUsable) return fresh;
    // Data saved by an older version is missing the newer parts, so fill those in.
    const members = saved.members.map((member) => ({
      interests: [],
      socialInterests: [],
      ...fresh.members.find(({ id }) => id === member.id),
      ...member,
    }));
    const requests = (saved.requests ?? []).filter((request) => request.activity);
    return { ...fresh, ...saved, members, requests, settings: { ...fresh.settings, ...saved.settings } };
  } catch {
    return fresh; // nothing saved, or it can't be read
  }
}

export function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ---- Family ----

// The family member the app is being viewed as.
export function getViewer() {
  return findMember(data.viewerId);
}

export function findMember(memberId) {
  return data.members.find((member) => member.id === memberId);
}

export function setViewer(memberId) {
  data.viewerId = memberId;
  save();
}

export function addMember(name, role, color) {
  data.members.push({ id: crypto.randomUUID(), name, role, color, interests: [], socialInterests: [] });
  save();
}

// Also removes everything that belongs to them.
export function removeMember(memberId) {
  if (data.members.length === 1) return;
  const isNotTheirs = (item) => item.memberId !== memberId;
  data.members = data.members.filter((member) => member.id !== memberId);
  data.events = data.events.filter(isNotTheirs);
  data.bucketList = data.bucketList.filter(isNotTheirs);
  data.ratings = data.ratings.filter(isNotTheirs);
  data.requests = data.requests.filter((request) => request.moves.every(isNotTheirs));
  delete data.connections[memberId];
  if (data.viewerId === memberId) data.viewerId = data.members[0].id;
  save();
}

// Parents may only see that a teen is busy, depending on the settings.
export function canSeeDetails(memberId) {
  const viewer = getViewer();
  return data.settings.parentsSeeTeenDetails
    || viewer.role !== "parent"
    || findMember(memberId)?.role !== "teen";
}

// ---- Places ----

export function addPlace(name, minutes) {
  data.places.push({ id: crypto.randomUUID(), name, minutes });
  save();
}

export function removePlace(placeId) {
  data.places = data.places.filter((place) => place.id !== placeId);
  for (const event of data.events) if (event.location === placeId) event.location = null;
  save();
}

// ---- Events ----

// People can only change their own events, and not the ones from Google Calendar.
function canChange(event) {
  return event.memberId === data.viewerId && !isViewOnly(event);
}

// Adds the event, or replaces the one with the same id.
export function saveEvent(event) {
  if (event.memberId !== data.viewerId) return;
  const index = data.events.findIndex((existing) => existing.id === event.id);
  if (index === -1) data.events.push(event);
  else if (canChange(data.events[index])) data.events[index] = event;
  save();
}

// The first date of a monthly event after one of its repeats is dragged to another date.
function moveMonthly(first, from, to) {
  let month = first.getFullYear() * 12 + first.getMonth()
    + (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
  // Skip months that are too short to have this date.
  while (new Date(Math.floor(month / 12), (month % 12) + 1, 0).getDate() < to.getDate()) month += 1;
  return new Date(Math.floor(month / 12), month % 12, to.getDate());
}

// Moves an event from one date to another. If it repeats, every repeat moves with it.
export function moveEvent(eventId, fromKey, toKey, start) {
  const event = data.events.find((existing) => existing.id === eventId && canChange(existing));
  const from = fromDateKey(fromKey);
  const to = fromDateKey(toKey);
  const days = Math.round((to - from) / 86400000);
  const shift = (key) => toDateKey(addDays(fromDateKey(key), days));
  const length = toMinutes(event.end) - toMinutes(event.start);

  if (days !== 0) {
    event.date = event.repeat === "monthly"
      ? toDateKey(moveMonthly(fromDateKey(event.date), from, to))
      : shift(event.date);
    if (event.repeatUntil) event.repeatUntil = shift(event.repeatUntil);
    if (event.skipDates) event.skipDates = event.skipDates.map(shift);
  }
  event.start = toTime(start);
  event.end = toTime(start + length);
  save();
  return event;
}

// Deletes every repeat, including any that were moved to another time.
export function deleteEvent(eventId) {
  data.events = data.events.filter((event) => (
    (event.id !== eventId && event.seriesId !== eventId) || !canChange(event)
  ));
  save();
}

// ---- Google Calendar (demonstration) ----

export function connectionsOf(memberId) {
  return data.connections[memberId] ?? { google: false, social: [] };
}

export function setConnections(memberId, connections) {
  data.connections[memberId] = { ...connectionsOf(memberId), ...connections };
  save();
}

export function disconnectGoogle() {
  data.events = data.events.filter((event) => event.memberId !== data.viewerId || event.source !== "google");
  setConnections(data.viewerId, { google: false });
}

// ---- Bucket list ----

export function addToBucketList(title, minutes) {
  data.bucketList.push({ id: crypto.randomUUID(), title, minutes, memberId: data.viewerId });
  save();
}

export function removeFromBucketList(itemId) {
  data.bucketList = data.bucketList.filter((item) => item.id !== itemId || item.memberId !== data.viewerId);
  save();
}

// ---- Planned activities ----
// A plan belongs to the whole family, so it shows on everyone's calendar.

export function addPlan(activity, dateKey, when) {
  data.plans.push({
    id: crypto.randomUUID(),
    activityKey: activity.key,
    title: activity.title,
    date: dateKey,
    start: toTime(when.start),
    end: toTime(when.end),
    travel: activity.travel ?? 0,
    interests: activity.interests,
    tip: activity.tip,
    finished: false,
  });
  save();
}

export function cancelPlan(planId) {
  data.plans = data.plans.filter((plan) => plan.id !== planId);
  save();
}

export function isFinished(plan, now = new Date()) {
  const today = toDateKey(now);
  return plan.finished || plan.date < today
    || (plan.date === today && toMinutes(plan.end) <= now.getHours() * 60 + now.getMinutes());
}

// Everything still on the calendar from today, so each plan there can be found and cancelled.
export function upcomingPlans() {
  const today = toDateKey(new Date());
  return data.plans.filter((plan) => plan.date >= today)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

export function plansToRate() {
  return data.plans.filter((plan) => isFinished(plan)
    && !data.ratings.some((rating) => rating.planId === plan.id && rating.memberId === data.viewerId));
}

export function ratePlan(plan, stars) {
  data.ratings.push({
    planId: plan.id, memberId: data.viewerId, activityKey: plan.activityKey, interests: plan.interests, stars,
  });
  save();
}

// ---- Schedule shifts ----
// Moves events to make room for an activity, then plans it. People can only change their own
// events, so everyone who has to move something must agree first.

function findOccurrence(move, dateKey) {
  const event = data.events.find((existing) => existing.id === move.eventId);
  const happens = event && !isViewOnly(event) && eventsOn([event], fromDateKey(dateKey)).length > 0;
  return happens && toMinutes(event.start) === move.from && toMinutes(event.end) === move.fromEnd ? event : null;
}

// False if someone has since changed one of the events, or filled the time with something else.
export function isStillPossible(request) {
  const moving = new Set(request.moves.map((move) => move.eventId));
  const isTaken = busyOn(data, fromDateKey(request.date)).some((item) => (
    !moving.has(item.id) && item.busyFrom < request.slot.end && item.busyTo > request.slot.start
  ));
  return !isTaken && request.moves.every((move) => findOccurrence(move, request.date));
}

function moveOccurrence(move, dateKey) {
  const event = findOccurrence(move, dateKey);
  const times = { start: toTime(move.start), end: toTime(move.end) };
  if (event.repeat === "never") {
    Object.assign(event, times);
    return;
  }
  // Only this one day changes; the rest of the series stays as it is.
  event.skipDates = [...(event.skipDates ?? []), dateKey];
  data.events.push({
    ...event, ...times, id: crypto.randomUUID(), seriesId: event.id, date: dateKey,
    repeat: "never", repeatUntil: null, skipDates: [],
  });
}

function finishRequest(request) {
  data.requests = data.requests.filter((other) => other.id !== request.id);
  const isPossible = isStillPossible(request);
  if (isPossible) {
    request.moves.forEach((move) => moveOccurrence(move, request.date));
    addPlan(request.activity, request.date, request.when);
  }
  return isPossible ? "moved" : "changed";
}

// Each of these returns "waiting", "moved" or "changed" (no longer possible).
export function requestShift(suggestion, activity) {
  const request = {
    id: crypto.randomUUID(),
    fromId: data.viewerId,
    date: suggestion.date,
    slot: suggestion.slot,
    when: suggestion.when,
    activity,
    moves: suggestion.moves.map((move) => ({ ...move, agreed: move.memberId === data.viewerId })),
  };
  data.requests.push(request);
  const result = request.moves.every((move) => move.agreed) ? finishRequest(request) : "waiting";
  save();
  return result;
}

export function agreeToRequest(requestId) {
  const request = data.requests.find((other) => other.id === requestId);
  for (const move of request.moves) if (move.memberId === data.viewerId) move.agreed = true;
  const result = request.moves.every((move) => move.agreed) ? finishRequest(request) : "waiting";
  save();
  return result;
}

export function dropRequest(requestId) {
  data.requests = data.requests.filter((request) => request.id !== requestId);
  save();
}

export function requestsForViewer() {
  return data.requests.filter((request) => isStillPossible(request)
    && request.moves.some((move) => move.memberId === data.viewerId && !move.agreed));
}

// ---- Demo tools ----

// Keeps the family, places and settings.
export function clearEverything() {
  Object.assign(data, { events: [], bucketList: [], plans: [], ratings: [], requests: [], connections: {} });
  for (const member of data.members) member.socialInterests = [];
  save();
}

// Keeps the settings and, if possible, who the app is being viewed as.
export function loadSampleData() {
  const { settings, viewerId } = data;
  Object.assign(data, sampleData(), { settings });
  if (findMember(viewerId)) data.viewerId = viewerId;
  save();
}

// Marks planned activities as done, so they can be rated without waiting for the day.
export function finishAllPlans() {
  for (const plan of data.plans) plan.finished = true;
  save();
}
