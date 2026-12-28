// Draws the two-week calendar and handles expanding a week.
import { DAY_END_HOUR, DAY_START_HOUR, HOVER_DELAY_MS } from "./config.js";
import { layoutDay } from "./dayLayout.js";
import { eventsOn } from "./events.js";
import { findFreeSlots } from "./freeSlots.js";
import { addDays, formatHour, formatRange, toDateKey } from "./time.js";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_START = DAY_START_HOUR * 60;
const DAY_END = DAY_END_HOUR * 60;
const CLICK_STEP = 30; // clicking an empty space rounds down to the half hour

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---- Drawing ----

const percent = (fraction) => `${fraction * 100}%`;
const dayFraction = (minutes) => (minutes - DAY_START) / (DAY_END - DAY_START);

// left and width are fractions of the day's width.
function drawBlock({ kind, start, end, left, width, title, tooltip, color, isFirst = true, isLast = true }) {
  const node = element("div", `block ${kind}`);
  node.style.top = percent(dayFraction(start));
  node.style.height = percent(dayFraction(end) - dayFraction(start));
  node.style.left = percent(left);
  node.style.width = percent(width);
  node.title = tooltip;
  if (color) node.style.setProperty("--color", color);
  node.classList.toggle("first", isFirst);
  node.classList.toggle("last", isLast);

  const fill = element("div", "fill");
  if (title) fill.append(element("span", "block-title", title));
  node.append(fill);
  return node;
}

// One person's events, inside their own column of the day.
function drawMemberColumn(member, column, columnCount, dayEvents, { draftId, onEventClick }) {
  const items = dayEvents
    .filter((event) => event.memberId === member.id)
    .map((event) => ({
      event,
      start: Math.max(event.startMinutes, DAY_START),
      end: Math.min(event.endMinutes, DAY_END),
    }))
    .filter((item) => item.end > item.start);

  return layoutDay(items).map((piece) => {
    const { event } = piece.item;
    const block = drawBlock({
      ...piece,
      kind: "event",
      left: (column + piece.left) / columnCount,
      width: piece.width / columnCount,
      title: piece.hasLabel ? event.title : "",
      tooltip: `${member.name}: ${event.title}, ${formatRange(event.startMinutes, event.endMinutes)}`,
      color: member.color,
    });
    block.classList.toggle("draft", event.id === draftId);
    if (onEventClick) block.dataset.eventId = event.id;
    return block;
  });
}

// Lets people click an event to edit it, or an empty space to add one.
function makeEditable(body, date, weekIndex, root, { onEmptyClick, onEventClick }) {
  const editEvent = (block) => {
    pinWeek(root, weekIndex);
    onEventClick(block.dataset.eventId, date);
  };

  body.classList.add("editable");
  body.addEventListener("click", (click) => {
    const block = click.target.closest(".block");
    click.stopPropagation(); // otherwise the week would close again
    if (block?.classList.contains("draft")) return; // already open in the pop-up
    if (block) {
      editEvent(block);
      return;
    }
    const box = body.getBoundingClientRect();
    const minutes = DAY_START + ((click.clientY - box.top) / box.height) * (DAY_END - DAY_START);
    pinWeek(root, weekIndex);
    onEmptyClick(date, Math.floor(minutes / CLICK_STEP) * CLICK_STEP);
  });

  for (const block of body.querySelectorAll(".block")) {
    block.tabIndex = 0;
    block.setAttribute("role", "button");
    block.addEventListener("keydown", (key) => {
      if (key.key !== "Enter") return;
      key.preventDefault(); // otherwise the same key press submits the pop-up
      editEvent(block);
    });
  }
}

// rules: null hides free slots. Passing onEmptyClick and onEventClick makes the day editable.
function drawDay(date, weekIndex, root, options) {
  const { members, events, rules } = options;
  const dayEvents = eventsOn(events, date);
  const freeSlots = rules ? findFreeSlots(dayEvents, date, rules) : [];
  const dateKey = toDateKey(date);
  const todayKey = toDateKey(new Date());

  const day = element("div", "day");
  day.dataset.date = dateKey;
  day.classList.toggle("past", dateKey < todayKey);
  day.classList.toggle("today", dateKey === todayKey);

  const header = element("div", "day-header");
  const number = element("span", "day-number", date.getDate());
  if (dateKey === todayKey) number.setAttribute("aria-current", "date");
  header.append(number);
  if (freeSlots.length > 0) {
    const star = element("span", "star", "★");
    star.setAttribute("role", "img");
    star.setAttribute("aria-label", "Has a free slot");
    header.append(star);
  }

  const body = element("div", "day-body");
  body.append(
    ...members.flatMap((member, column) => drawMemberColumn(member, column, members.length, dayEvents, options)),
    ...freeSlots.map((slot) => drawBlock({
      ...slot,
      kind: "free",
      left: 0,
      width: 1,
      title: "Free",
      tooltip: `Everyone is free, ${formatRange(slot.start, slot.end)}`,
    })),
  );
  if (options.onEmptyClick) makeEditable(body, date, weekIndex, root, options);
  day.append(header, body);
  return day;
}

// Hour labels on the left. Every fourth hour always shows; the rest show when expanded.
function drawTimeline() {
  const timeline = element("div", "timeline");
  for (let hour = DAY_START_HOUR + 1; hour < DAY_END_HOUR; hour++) {
    const label = element("span", hour % 4 === 0 ? "hour main-hour" : "hour", formatHour(hour));
    label.style.top = percent(dayFraction(hour * 60));
    timeline.append(label);
  }
  return timeline;
}

// ---- Expanding a week ----
// Hovering a week expands it. Clicking keeps it open until it is clicked again,
// or until you click anywhere outside the weeks.

let hoveredWeek = null;
let pinnedWeek = null;
let hoverTimer;

function updateFocus(root) {
  const focused = pinnedWeek ?? hoveredWeek;
  root.querySelectorAll(".week").forEach((week, index) => {
    week.classList.toggle("expanded", focused === index);
    week.classList.toggle("collapsed", focused !== null && focused !== index);
    week.classList.toggle("pinned", pinnedWeek === index);
  });
}

function hover(root, index) {
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => {
    hoveredWeek = index;
    updateFocus(root);
  }, HOVER_DELAY_MS);
}

function togglePin(root, index) {
  pinnedWeek = pinnedWeek === index ? null : index;
  updateFocus(root);
}

function closeWeeks(root) {
  clearTimeout(hoverTimer);
  pinnedWeek = null;
  hoveredWeek = null;
  updateFocus(root);
}

// ---- Public ----

export function pinWeek(root, index) {
  clearTimeout(hoverTimer);
  pinnedWeek = index;
  updateFocus(root);
}

export function findDay(root, date) {
  return root.querySelector(`[data-date="${toDateKey(date)}"]`);
}

export function renderCalendar(root, firstSunday, options) {
  const labels = element("div", "weekday-labels");
  labels.append(...WEEKDAYS.map((name) => element("span", "", name)));

  const weeks = [0, 1].map((index) => {
    const week = element("section", "week");
    week.tabIndex = 0;
    week.setAttribute("role", "group");
    week.setAttribute("aria-label", index === 0 ? "First week" : "Second week");
    week.append(drawTimeline());
    for (let day = 0; day < 7; day++) {
      week.append(drawDay(addDays(firstSunday, index * 7 + day), index, root, options));
    }
    week.addEventListener("mouseenter", () => hover(root, index));
    week.addEventListener("click", () => togglePin(root, index));
    week.addEventListener("keydown", (event) => {
      if (event.target !== week) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      togglePin(root, index);
    });
    return week;
  });

  root.style.setProperty("--hours", DAY_END_HOUR - DAY_START_HOUR);
  root.replaceChildren(labels, ...weeks);
  root.onmouseleave = () => hover(root, null);
  updateFocus(root);
}

// Call once, when the app starts. Anything marked data-keeps-week can be clicked safely.
export function closeWeeksOnOutsideClick(root) {
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".week, [data-keeps-week]")) closeWeeks(root);
  });
}
