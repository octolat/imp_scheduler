// The pop-up for adding and editing events.
import { DAY_END_HOUR, DAY_START_HOUR, EVENT_KINDS, URGENCIES } from "./config.js";
import { formatHour, toMinutes } from "./time.js";

const GAP = 12; // space between the pop-up and the day it belongs to

const form = document.getElementById("event-form");
const fields = form.elements;
const fill = (name, options) => {
  fields[name].replaceChildren(...options.map(([value, label]) => new Option(label, value)));
};
const part = (name) => form.querySelector(`[data-part="${name}"]`);

let current = null; // { event, isNew, onChange, onSave, onDelete, onClose }

function readForm() {
  const repeat = fields.repeat.value;
  return {
    ...current.event,
    title: fields.title.value.trim(),
    date: fields.date.value,
    start: fields.start.value,
    end: fields.end.value,
    repeat,
    repeatUntil: repeat === "never" ? null : fields.repeatUntil.value || null,
    location: fields.location.value || null,
    kind: fields.kind.value,
    urgency: fields.urgency.value,
  };
}

// Returns a message for the first problem with the times, or "" if they are fine.
function findTimeProblem(event) {
  if (!event.date) return "Choose a date.";
  if (!event.start || !event.end) return "Choose a start and end time.";
  if (toMinutes(event.end) <= toMinutes(event.start)) return "The end time must be after the start time.";
  if (toMinutes(event.end) <= DAY_START_HOUR * 60 || toMinutes(event.start) >= DAY_END_HOUR * 60) {
    return `The calendar only shows ${formatHour(DAY_START_HOUR)} to ${formatHour(DAY_END_HOUR)}.`;
  }
  if (event.repeatUntil && event.repeatUntil < event.date) return "The repeat must end after the event's date.";
  return "";
}

function showProblem(message) {
  part("problem").textContent = message;
}

function showRepeatOptions() {
  const repeats = fields.repeat.value !== "never";
  part("until").hidden = !repeats;
  part("series-note").hidden = current.isNew || current.event.repeat === "never";
}

// Beside the day, on whichever side has room.
function placeBeside(day) {
  if (!day || window.innerWidth <= 720) { // on a phone the pop-up fills the bottom of the screen
    form.style.left = "";
    form.style.top = "";
    return;
  }
  const box = day.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = form;
  const fitsRight = box.right + GAP + width <= window.innerWidth;
  const left = fitsRight ? box.right + GAP : box.left - GAP - width;
  form.style.left = `${Math.max(GAP, left)}px`;
  form.style.top = `${Math.max(GAP, (window.innerHeight - height) / 2)}px`;
}

// Opening "More options" makes the pop-up taller, so move it up if it no longer fits.
part("more").addEventListener("toggle", () => {
  if (!form.style.top) return; // on a phone it is fixed to the bottom instead
  const highest = window.innerHeight - form.offsetHeight - GAP;
  form.style.top = `${Math.max(GAP, Math.min(parseFloat(form.style.top), highest))}px`;
});

export function openEventForm({ event, isNew, member, places, day, ...callbacks }) {
  current = { event, isNew, ...callbacks };
  for (const name of ["title", "date", "start", "end", "repeat"]) fields[name].value = event[name];
  fields.repeatUntil.value = event.repeatUntil ?? "";
  fill("location", [["", "Home or not set"], ...places.map((place) => [place.id, place.name])]);
  fields.location.value = event.location ?? "";
  fields.kind.value = event.kind ?? "other";
  fields.urgency.value = event.urgency ?? "medium";
  part("more").open = false;

  part("owner").textContent = `${member.name}'s calendar`;
  form.style.setProperty("--color", member.color);
  form.setAttribute("aria-label", isNew ? "Add event" : "Edit event");
  part("delete").hidden = isNew;
  showProblem("");
  showRepeatOptions();

  form.hidden = false;
  placeBeside(day);
  fields.title.focus();
}

export function closeEventForm() {
  if (!current) return;
  const { onClose } = current;
  current = null;
  form.hidden = true;
  onClose();
}

fill("kind", Object.entries(EVENT_KINDS).map(([key, { label }]) => [key, label]));
fill("urgency", Object.entries(URGENCIES).map(([key, { label }]) => [key, label]));

form.addEventListener("input", () => {
  showRepeatOptions();
  showProblem("");
  const event = readForm();
  if (!findTimeProblem(event)) current.onChange(event);
});

form.addEventListener("submit", (submission) => {
  submission.preventDefault();
  const event = readForm();
  const problem = event.title ? findTimeProblem(event) : "Add a title.";
  if (problem) {
    showProblem(problem);
    if (!event.title) fields.title.focus();
    return;
  }
  current.onSave(event);
  closeEventForm();
});

part("delete").addEventListener("click", () => {
  current.onDelete(current.event.id);
  closeEventForm();
});

part("close").addEventListener("click", closeEventForm);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeEventForm();
});
