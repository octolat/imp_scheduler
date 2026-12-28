// The pop-up for adding and editing events.
import { DAY_END_HOUR, DAY_START_HOUR } from "./config.js";
import { formatHour, toMinutes } from "./time.js";

const GAP = 12; // space between the pop-up and the day it belongs to

const form = document.getElementById("event-form");
const fields = form.elements;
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
  const box = day.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = form;
  const fitsRight = box.right + GAP + width <= window.innerWidth;
  const left = fitsRight ? box.right + GAP : box.left - GAP - width;
  form.style.left = `${Math.max(GAP, left)}px`;
  form.style.top = `${Math.max(GAP, (window.innerHeight - height) / 2)}px`;
}

export function openEventForm({ event, isNew, member, day, ...callbacks }) {
  current = { event, isNew, ...callbacks };
  for (const name of ["title", "date", "start", "end", "repeat"]) fields[name].value = event[name];
  fields.repeatUntil.value = event.repeatUntil ?? "";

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
