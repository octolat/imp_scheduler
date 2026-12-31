// Starts the app and connects the tabs, the calendar and the pop-ups.
import { openGoogle, openScan, openVoice } from "./addDialogs.js";
import {
  closeWeeksOnOutsideClick, findDay, pinWeekOf, renderCalendar, renderPhoneCalendar,
} from "./calendar.js";
import { APP_NAME, DAY_END_HOUR, DAY_START_HOUR } from "./config.js";
import { element, showNotice } from "./dom.js";
import { closeEventForm, openEventForm } from "./eventForm.js";
import { findFreeSlots, findUpcomingSlots, plansOn, travelMinutes } from "./freeSlots.js";
import { countForViewer, drawFreeSlotsTab } from "./freeSlotsTab.js";
import { drawSettingsPage } from "./settingsPage.js";
import {
  addPlan, canSeeDetails, clearEverything, data, deleteEvent, finishAllPlans, getViewer, loadSampleData,
  saveEvent, setViewer,
} from "./store.js";
import { drawSuggestions } from "./suggestionPanel.js";
import { addDays, formatDay, formatTime, fromDateKey, startOfWeek, toDateKey, toTime } from "./time.js";

const WEEKS_SHOWN = 2;
const NEW_EVENT_MINUTES = 60;
const currentWeek = startOfWeek(new Date());
const phone = window.matchMedia("(max-width: 720px)");

let tab = "mine"; // "mine", "ours", "free" or "settings"
let weeksAhead = 0;
let draft = null; // the event being added or edited, shown on the calendar as you type
let selectedSlot = null; // { date, start, end }: the free slot being filled
let phoneDate = new Date(); // the day shown on a phone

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
    { className: "plan-swatch", label: "Planned together" },
    ...(data.settings.includeTravel ? [{ className: "travel-swatch", label: "Travel" }] : []),
  ];
  byId("legend").replaceChildren(...entries.map(({ className, label, color, text }) => {
    const item = element("li");
    const symbol = element("span", className, text);
    symbol.setAttribute("aria-hidden", "true");
    if (color) symbol.style.setProperty("--color", color);
    item.append(symbol, label);
    return item;
  }));
}

function placeText(event) {
  const place = data.places.find((other) => other.id === event.location);
  return place ? `, ${place.name}` : "";
}

function calendarOptions() {
  const shared = {
    plansOn: (date) => plansOn(data.plans, date),
    onPlanClick: change(() => { tab = "free"; }),
  };
  if (tab === "mine") {
    return {
      ...shared,
      members: [getViewer()],
      events: draft ? [...data.events.filter((event) => event.id !== draft.id), draft] : data.events,
      freeSlotsOn: () => [], // free slots belong to the whole family, so they aren't shown here
      titleFor: (event) => event.title,
      placeFor: placeText,
      draftId: draft?.id,
      onEmptyClick: startNewEvent,
      onEventClick: startEditing,
    };
  }
  return {
    ...shared,
    members: data.members,
    events: data.events,
    freeSlotsOn: (date) => findFreeSlots(data, date),
    titleFor: (event) => (canSeeDetails(event.memberId) ? event.title : "Busy"),
    placeFor: (event) => (canSeeDetails(event.memberId) ? placeText(event) : ""),
    travelFor: (event) => travelMinutes(event, data),
    onFreeClick: openSlot,
  };
}

function drawCalendar() {
  const start = firstSunday();
  const format = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  byId("date-range").textContent = `${format(start)} – ${format(addDays(start, WEEKS_SHOWN * 7 - 1))}`;
  byId("previous").disabled = weeksAhead === 0;

  if (phone.matches) {
    const isShown = phoneDate >= start && phoneDate < addDays(start, WEEKS_SHOWN * 7);
    if (!isShown) phoneDate = start;
    renderPhoneCalendar(calendar, start, phoneDate, {
      ...calendarOptions(),
      onDateClick: change((date) => { phoneDate = date; }),
    });
  } else {
    renderCalendar(calendar, start, calendarOptions());
  }
}

function drawSlotPanel() {
  const panel = byId("slot-panel");
  panel.hidden = tab !== "ours" || !selectedSlot;
  if (!panel.hidden) byId("slot-panel-content").replaceChildren(drawSuggestions(selectedSlot, pickActivity));
}

// The top bar, and anything that applies to the whole app.
function drawTop() {
  document.documentElement.dataset.theme = data.settings.theme;
  for (const button of byId("tabs").children) {
    if (button.dataset.tab === tab) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  if (tab === "settings") byId("open-settings").setAttribute("aria-current", "page");
  else byId("open-settings").removeAttribute("aria-current");

  const count = countForViewer();
  byId("free-count").hidden = count === 0;
  byId("free-count").textContent = count;
  byId("free-count").setAttribute("aria-label", `${count} waiting for you`);
  drawViewer();
}

function draw() {
  drawTop();
  const showsCalendar = tab === "mine" || tab === "ours";
  byId("calendar-bar").hidden = !showsCalendar;
  byId("calendar-area").hidden = !showsCalendar;
  byId("free-slots").hidden = tab !== "free";
  byId("settings").hidden = tab !== "settings";

  if (showsCalendar) {
    byId("legend").hidden = tab !== "ours";
    byId("add-tools").hidden = tab !== "mine";
    byId("calendar-title").textContent = tab === "mine" ? `${getViewer().name}'s calendar` : "Family schedule";
    drawLegend();
    drawCalendar();
    drawSlotPanel();
  } else if (tab === "free") {
    keepSlotValid();
    drawFreeSlotsTab(byId("free-slots"), {
      selected: selectedSlot,
      onSelect: (date, slot) => {
        selectedSlot = { date: toDateKey(date), ...slot };
        draw();
        if (phone.matches) document.querySelector("#free-slots .suggestions").scrollIntoView({ behavior: "smooth" });
      },
      onPick: pickActivity,
      redraw: draw,
    });
  } else {
    drawSettingsPage(byId("settings"), (isWholePage) => (isWholePage ? draw() : drawTop()));
  }
}

// ---- Free slots and activities ----

// The upcoming slot that a calendar block stands for, without any time that has passed.
function findSlot(dateKey, end) {
  const slot = findUpcomingSlots(data, fromDateKey(dateKey)).find((other) => other.end === end);
  return slot ? { date: dateKey, ...slot } : null;
}

// Schedules may have changed since the slot was chosen.
function keepSlotValid() {
  if (selectedSlot) selectedSlot = findSlot(selectedSlot.date, selectedSlot.end);
}

function openSlot(date, slot) {
  selectedSlot = findSlot(toDateKey(date), slot.end);
  if (!selectedSlot) showNotice("That time has already passed.");
  if (!phone.matches) pinWeekOf(calendar, date);
  drawSlotPanel();
}

function pickActivity(activity) {
  const { date } = selectedSlot;
  addPlan(activity, date);
  selectedSlot = null;
  showNotice(`${activity.title} is on everyone's calendar: ${formatDay(fromDateKey(date))}, ${formatTime(activity.when.start)}.`);
  draw();
}

// ---- Adding and editing events ----

function openForm(event, isNew, date) {
  draft = event;
  drawCalendar();
  if (!phone.matches) pinWeekOf(calendar, date);
  openEventForm({
    event,
    isNew,
    member: getViewer(),
    places: data.places,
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

function newEvent(details) {
  return {
    id: crypto.randomUUID(),
    memberId: data.viewerId,
    title: "",
    repeat: "never",
    repeatUntil: null,
    location: null, // the id of a place, or null for home
    kind: "other",
    urgency: "medium",
    ...details,
  };
}

function startNewEvent(date, minutes) {
  const start = Math.min(minutes, DAY_END_HOUR * 60 - NEW_EVENT_MINUTES);
  openForm(newEvent({
    date: toDateKey(date),
    start: toTime(start),
    end: toTime(start + NEW_EVENT_MINUTES),
  }), true, date);
}

function startEditing(eventId, date) {
  const event = data.events.find((existing) => existing.id === eventId);
  if (event) openForm({ ...event }, false, date);
}

// The button starts from the next full hour today, or the first day shown on later weeks.
function addFromButton() {
  const now = new Date();
  const hour = Math.max(DAY_START_HOUR, now.getHours() + 1);
  const date = phone.matches ? phoneDate : (weeksAhead === 0 ? now : firstSunday());
  startNewEvent(date, hour * 60);
}

// Shows the weeks around the spoken date, then opens the pop-up with everything filled in.
function addFromSentence(details) {
  const date = fromDateKey(details.date);
  const daysAhead = Math.round((date - currentWeek) / 86400000);
  weeksAhead = Math.max(0, Math.floor(daysAhead / (WEEKS_SHOWN * 7)) * WEEKS_SHOWN);
  phoneDate = date;
  draw();
  openForm(newEvent(details), true, date);
}

// ---- Buttons ----

// Anything that changes what the page shows closes the pop-up first.
function change(action) {
  return (event) => {
    closeEventForm();
    action(event);
    draw();
  };
}

function runDemoTool(action, message) {
  return change(() => {
    action();
    selectedSlot = null;
    byId("demo-tools").open = false;
    showNotice(message);
  });
}

function openTab(name) {
  return change(() => {
    tab = name;
    selectedSlot = null;
  });
}

document.title = APP_NAME;
byId("app-name").textContent = APP_NAME;

for (const button of byId("tabs").children) button.addEventListener("click", openTab(button.dataset.tab));
byId("open-settings").addEventListener("click", openTab("settings"));
byId("previous").addEventListener("click", change(() => {
  weeksAhead = Math.max(0, weeksAhead - WEEKS_SHOWN);
  selectedSlot = null;
}));
byId("next").addEventListener("click", change(() => {
  weeksAhead += WEEKS_SHOWN;
  selectedSlot = null;
}));
byId("viewer-select").addEventListener("change", change((event) => setViewer(event.target.value)));

byId("add-event").addEventListener("click", addFromButton);
byId("add-scan").addEventListener("click", () => openScan(draw));
byId("add-voice").addEventListener("click", () => openVoice(addFromSentence));
byId("add-google").addEventListener("click", () => openGoogle(draw));
byId("close-panel").addEventListener("click", () => {
  selectedSlot = null;
  drawSlotPanel();
});

byId("load-sample").addEventListener("click", runDemoTool(loadSampleData, "Sample data loaded."));
byId("clear-events").addEventListener("click", runDemoTool(clearEverything, "All events and lists cleared."));
byId("finish-plans").addEventListener("click", runDemoTool(finishAllPlans, "Planned activities are done. Rate them in Free slots."));

// Menus close when you choose something or click elsewhere.
document.addEventListener("click", (event) => {
  for (const menu of document.querySelectorAll(".menu[open]")) {
    if (!menu.contains(event.target) || event.target.closest(".menu-panel button")) menu.open = false;
  }
});

phone.addEventListener("change", change(() => {}));
closeWeeksOnOutsideClick(calendar);
draw();
