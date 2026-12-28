// Starts the app and connects the tabs, the calendar and the event pop-up.
import { closeWeeksOnOutsideClick, findDay, pinWeek, renderCalendar } from "./calendar.js";
import { APP_NAME, DAY_END_HOUR, DAY_START_HOUR, FREE_SLOT_RULES } from "./config.js";
import { closeEventForm, openEventForm } from "./eventForm.js";
import {
  clearEvents, data, deleteEvent, getViewer, loadSampleData, saveEvent, setViewer,
} from "./store.js";
import { addDays, startOfWeek, toDateKey, toTime } from "./time.js";

const WEEKS_SHOWN = 2;
const NEW_EVENT_MINUTES = 60;
const currentWeek = startOfWeek(new Date());

let tab = "mine"; // "mine", "ours" or "free"
let weeksAhead = 0;
let draft = null; // the event being added or edited, shown on the calendar as you type

const byId = (id) => document.getElementById(id);
const calendar = byId("calendar");
const firstSunday = () => addDays(currentWeek, weeksAhead * 7);

// ---- Drawing ----

function drawViewer() {
  const viewer = getViewer();
  byId("viewer").style.setProperty("--color", viewer.color);
  byId("viewer-initial").textContent = viewer.name[0];
  byId("viewer-select").replaceChildren(
    ...data.members.map((member) => new Option(member.name, member.id, false, member === viewer)),
  );
}

function drawLegend() {
  const entries = [
    ...data.members.map((member) => ({ className: "dot", label: member.name, color: member.color })),
    { className: "free-swatch", label: "Free slot" },
    { className: "star", label: "Date with a free slot", text: "★" },
  ];
  byId("legend").replaceChildren(...entries.map(({ className, label, color, text }) => {
    const item = document.createElement("li");
    const symbol = document.createElement("span");
    symbol.className = className;
    symbol.setAttribute("aria-hidden", "true");
    if (text) symbol.textContent = text;
    if (color) symbol.style.setProperty("--color", color);
    item.append(symbol, label);
    return item;
  }));
}

function drawCalendar() {
  const start = firstSunday();
  const format = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  byId("date-range").textContent = `${format(start)} – ${format(addDays(start, WEEKS_SHOWN * 7 - 1))}`;
  byId("previous").disabled = weeksAhead === 0;

  if (tab === "mine") {
    const events = draft
      ? [...data.events.filter((event) => event.id !== draft.id), draft]
      : data.events;
    renderCalendar(calendar, start, {
      members: [getViewer()],
      events,
      rules: null, // free slots belong to the whole family, so they aren't shown here
      draftId: draft?.id,
      onEmptyClick: (date, minutes) => startNewEvent(date, minutes),
      onEventClick: (eventId, date) => startEditing(eventId, date),
    });
  } else {
    renderCalendar(calendar, start, {
      members: data.members, events: data.events, rules: FREE_SLOT_RULES,
    });
  }
}

function draw() {
  for (const button of byId("tabs").children) {
    if (button.dataset.tab === tab) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  const showsCalendar = tab !== "free";
  byId("calendar-bar").hidden = !showsCalendar;
  calendar.hidden = !showsCalendar;
  byId("free-slots").hidden = showsCalendar;
  byId("legend").hidden = tab !== "ours";
  byId("add-event").hidden = tab !== "mine";
  byId("calendar-title").textContent = tab === "mine" ? `${getViewer().name}'s calendar` : "Family schedule";

  drawViewer();
  drawLegend();
  if (showsCalendar) drawCalendar();
}

// ---- Adding and editing events ----

function openForm(event, isNew, date) {
  draft = event;
  drawCalendar();
  openEventForm({
    event,
    isNew,
    member: getViewer(),
    day: findDay(calendar, date),
    onChange: (changed) => {
      draft = changed;
      drawCalendar();
    },
    onSave: saveEvent,
    onDelete: deleteEvent,
    onClose: () => {
      draft = null;
      drawCalendar();
    },
  });
}

function startNewEvent(date, minutes) {
  const start = Math.min(minutes, DAY_END_HOUR * 60 - NEW_EVENT_MINUTES);
  openForm({
    id: crypto.randomUUID(),
    memberId: data.viewerId,
    title: "",
    date: toDateKey(date),
    start: toTime(start),
    end: toTime(start + NEW_EVENT_MINUTES),
    repeat: "never",
    repeatUntil: null,
    location: null, // not used yet; reserved for the location tag
  }, true, date);
}

function startEditing(eventId, date) {
  const event = data.events.find((existing) => existing.id === eventId);
  if (event) openForm({ ...event }, false, date);
}

// The button starts from the next full hour today, or the first day shown on later weeks.
function addFromButton() {
  const now = new Date();
  const date = weeksAhead === 0 ? now : firstSunday();
  const hour = Math.max(DAY_START_HOUR, now.getHours() + 1);
  pinWeek(calendar, 0);
  startNewEvent(date, hour * 60);
}

// ---- Buttons ----

// Anything that changes what the calendar shows closes the pop-up first.
function change(action) {
  return (event) => {
    closeEventForm();
    action(event);
    draw();
  };
}

function runDemoTool(action) {
  return change(() => {
    action();
    byId("demo-tools").open = false;
  });
}

document.title = APP_NAME;
byId("app-name").textContent = APP_NAME;

for (const button of byId("tabs").children) {
  button.addEventListener("click", change(() => { tab = button.dataset.tab; }));
}
byId("previous").addEventListener("click", change(() => { weeksAhead = Math.max(0, weeksAhead - WEEKS_SHOWN); }));
byId("next").addEventListener("click", change(() => { weeksAhead += WEEKS_SHOWN; }));
byId("viewer-select").addEventListener("change", change((event) => setViewer(event.target.value)));
byId("add-event").addEventListener("click", addFromButton);
byId("load-sample").addEventListener("click", runDemoTool(loadSampleData));
byId("clear-events").addEventListener("click", runDemoTool(clearEvents));
document.addEventListener("click", (event) => {
  if (!event.target.closest("#demo-tools")) byId("demo-tools").open = false;
});

closeWeeksOnOutsideClick(calendar);
draw();
