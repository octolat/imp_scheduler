// Holds the app's data and keeps a copy in this browser, so it survives a refresh.
import { buildSampleEvents, sampleMembers } from "./sampleData.js";
import { startOfWeek } from "./time.js";

const STORAGE_KEY = "scheduler-data";

export const data = load() ?? sampleData();

function sampleData() {
  return {
    members: sampleMembers,
    events: buildSampleEvents(startOfWeek(new Date())),
    viewerId: sampleMembers[0].id,
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const isUsable = saved?.members?.length > 0 && Array.isArray(saved.events)
      && saved.members.some((member) => member.id === saved.viewerId);
    return isUsable ? saved : null;
  } catch {
    return null; // nothing saved, or it can't be read
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// The family member the app is being viewed as.
export function getViewer() {
  return data.members.find((member) => member.id === data.viewerId);
}

export function setViewer(memberId) {
  data.viewerId = memberId;
  save();
}

// Adds the event, or replaces the one with the same id. People can only save their own.
export function saveEvent(event) {
  if (event.memberId !== data.viewerId) return;
  const index = data.events.findIndex((existing) => existing.id === event.id);
  if (index === -1) data.events.push(event);
  else if (data.events[index].memberId === data.viewerId) data.events[index] = event;
  save();
}

export function deleteEvent(eventId) {
  data.events = data.events.filter(
    (event) => event.id !== eventId || event.memberId !== data.viewerId,
  );
  save();
}

// ---- Demo tools ----

export function clearEvents() {
  data.events = [];
  save();
}

export function loadSampleData() {
  const { members, events } = sampleData();
  Object.assign(data, { members, events }); // stays on the same viewer
  save();
}
