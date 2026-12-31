// The pop-up for adding and editing events.
import { DAY_END_HOUR, DAY_START_HOUR, URGENCIES } from "./config.js";
import { readTravel } from "./freeSlots.js";
import { datePicker, menuPicker, timeRange } from "./pickers.js";
import { formatHour, toMinutes } from "./time.js";

const GAP = 12; // space between the pop-up and the day it belongs to
const OTHER = "other"; // the place option for typing a travel time

const form = document.getElementById("event-form");
const fields = form.elements;
const fill = (name, options) => {
  fields[name].replaceChildren(...options.map(([value, label]) => new Option(label, value)));
};
const part = (name) => form.querySelector(`[data-part="${name}"]`);

const REPEATS = [
  ["never", "Does not repeat"],
  ["daily", "Every day"],
  ["weekdays", "Every weekday"],
  ["weekly", "Every week"],
  ["monthly", "Every month"],
];
const [start, end] = timeRange("Start time", "End time");
const pickers = {
  date: datePicker("Date"),
  start,
  end,
  repeat: menuPicker("Repeat", REPEATS),
  repeatUntil: datePicker("Repeat until", { emptyText: "No end date", opensAt: () => pickers.date.value }),
};
for (const [name, picker] of Object.entries(pickers)) part(name).replaceWith(picker);

let current = null; // { event, isNew, onChange, onSave, onDelete, onClose }

function readForm() {
  const repeat = pickers.repeat.value;
  const isOther = fields.location.value === OTHER;
  return {
    ...current.event,
    title: fields.title.value.trim(),
    date: pickers.date.value,
    start: pickers.start.value,
    end: pickers.end.value,
    repeat,
    repeatUntil: repeat === "never" ? null : pickers.repeatUntil.value || null,
    location: isOther ? null : fields.location.value || null,
    travel: isOther ? readTravel(fields.travel.value) : null,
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

function showOptions() {
  part("travel").hidden = fields.location.value !== OTHER;
  const repeats = pickers.repeat.value !== "never";
  part("until").hidden = !repeats;
  part("series-note").hidden = current.isNew || current.event.repeat === "never";
  keepOnScreen();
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

// Showing more options makes the pop-up taller, so move it up if it no longer fits.
function keepOnScreen() {
  if (!form.style.top) return; // on a phone it is fixed to the bottom instead
  const highest = window.innerHeight - form.offsetHeight - GAP;
  form.style.top = `${Math.max(GAP, Math.min(parseFloat(form.style.top), highest))}px`;
}
part("more").addEventListener("toggle", keepOnScreen);

export function openEventForm({ event, isNew, member, places, day, ...callbacks }) {
  current = { event, isNew, ...callbacks };
  fields.title.value = event.title;
  for (const [name, picker] of Object.entries(pickers)) picker.value = event[name];
  fill("location", [["", "Home or not set"], ...places.map((place) => [place.id, place.name]), [OTHER, "Other"]]);
  fields.location.value = event.travel != null ? OTHER : event.location ?? "";
  fields.travel.value = event.travel ?? 15;
  fields.urgency.value = event.urgency ?? "medium";
  part("more").open = false;

  part("owner").textContent = `${member.name}'s calendar`;
  form.style.setProperty("--color", member.color);
  form.setAttribute("aria-label", isNew ? "Add event" : "Edit event");
  part("delete").hidden = isNew;
  showProblem("");
  showOptions();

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

fill("urgency", Object.entries(URGENCIES).map(([key, { label }]) => [key, label]));

form.addEventListener("input", () => {
  if (!current) return; // a half-typed time can finish as the pop-up closes
  showOptions();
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
