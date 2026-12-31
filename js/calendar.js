// Draws the two-week calendar and handles expanding a week.
import { DAY_END_HOUR, DAY_START_HOUR, HOVER_DELAY_MS } from "./config.js";
import { layoutDay } from "./dayLayout.js";
import { makeDraggable } from "./drag.js";
import { eventsOn, isViewOnly } from "./events.js";
import { element } from "./dom.js";
import { addDays, formatHour, formatRange, fromDateKey, toDateKey } from "./time.js";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_START = DAY_START_HOUR * 60;
const DAY_END = DAY_END_HOUR * 60;
const CLICK_STEP = 30; // clicking an empty space rounds down to the half hour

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

// Makes a block respond to a click or the Enter key.
function makeClickable(block, action) {
  block.classList.add("clickable");
  block.tabIndex = 0;
  block.setAttribute("role", "button");
  block.addEventListener("click", (click) => {
    click.stopPropagation(); // otherwise the week would close again
    action();
  });
  block.addEventListener("keydown", (key) => {
    if (key.key !== "Enter") return;
    key.preventDefault(); // otherwise the same key press submits the pop-up
    action();
  });
}

// Thin strips before and after an event, for getting there and back.
function drawTravel(item, minutes, column, columnCount, color) {
  return [
    [item.startMinutes - minutes, item.startMinutes],
    [item.endMinutes, item.endMinutes + minutes],
  ]
    .map(([start, end]) => [Math.max(start, DAY_START), Math.min(end, DAY_END)])
    .filter(([start, end]) => end > start)
    .map(([start, end]) => drawBlock({
      kind: "travel",
      start,
      end,
      left: column / columnCount,
      width: 1 / columnCount,
      tooltip: `Travel, ${minutes} min`,
      color,
    }));
}

// One person's events, inside their own column of the day.
function drawMemberColumn(member, column, date, dayEvents, options) {
  const columnCount = options.members.length;
  const own = dayEvents.filter((event) => event.memberId === member.id);
  const items = own
    .map((event) => ({
      event,
      start: Math.max(event.startMinutes, DAY_START),
      end: Math.min(event.endMinutes, DAY_END),
    }))
    .filter((item) => item.end > item.start);

  const travel = own.flatMap((event) => {
    const minutes = options.travelFor?.(event) ?? 0;
    return minutes > 0 ? drawTravel(event, minutes, column, columnCount, member.color) : [];
  });

  const blocks = layoutDay(items).map((piece) => {
    const { event } = piece.item;
    const title = options.titleFor(event);
    const block = drawBlock({
      ...piece,
      kind: "event",
      left: (column + piece.left) / columnCount,
      width: piece.width / columnCount,
      title: piece.hasLabel ? title : "",
      tooltip: `${member.name}: ${title}, ${formatRange(event.startMinutes, event.endMinutes)}${options.placeFor(event)}`,
      color: member.color,
    });
    block.dataset.eventId = event.id;
    if (event.id === options.draftId) {
      block.classList.add("draft"); // already open in the pop-up
      block.addEventListener("click", (click) => click.stopPropagation());
    } else if (options.onEventClick) {
      makeClickable(block, () => options.onEventClick(event.id, date));
      if (options.onEventDrop && !isViewOnly(event)) letDrag(block, event, date, options.onEventDrop);
    }
    return block;
  });
  return [...travel, ...blocks];
}

// Something the whole family does, across the full width of the day.
function drawSharedBlock(kind, item, title, tooltip, onClick) {
  const start = Math.max(item.start, DAY_START);
  const end = Math.min(item.end, DAY_END);
  if (end <= start) return [];
  const block = drawBlock({ kind, start, end, left: 0, width: 1, title, tooltip });
  if (onClick) makeClickable(block, onClick);
  return [block];
}

function drawDay(date, options) {
  const dayEvents = eventsOn(options.events, date);
  const freeSlots = options.freeSlotsOn(date);
  const dateKey = toDateKey(date);
  const todayKey = toDateKey(new Date());

  const day = element("div", "day");
  day.dataset.date = dateKey;
  day.classList.toggle("past", dateKey < todayKey);
  day.classList.toggle("today", dateKey === todayKey);

  const body = element("div", "day-body");
  body.append(
    ...options.members.flatMap((member, column) => drawMemberColumn(member, column, date, dayEvents, options)),
    ...freeSlots.flatMap((slot) => drawSharedBlock(
      "free", slot, "Free", `Everyone is free, ${formatRange(slot.start, slot.end)}`,
      options.onFreeClick && (() => options.onFreeClick(date, slot)),
    )),
    ...options.plansOn(date).flatMap((plan) => drawSharedBlock(
      "plan", { start: plan.startMinutes, end: plan.endMinutes }, plan.title,
      `Family: ${plan.title}, ${formatRange(plan.startMinutes, plan.endMinutes)}`,
      () => options.onPlanClick(plan),
    )),
  );

  if (options.onEmptyClick) {
    body.classList.add("editable");
    body.addEventListener("click", (click) => {
      click.stopPropagation();
      const box = body.getBoundingClientRect();
      const minutes = DAY_START + ((click.clientY - box.top) / box.height) * (DAY_END - DAY_START);
      options.onEmptyClick(date, Math.floor(minutes / CLICK_STEP) * CLICK_STEP);
    });
  }
  day.append(drawDayHeader(date, freeSlots.length > 0, options.plansOn(date).length > 0), body);
  return day;
}

// A date with a plan gets a party popper instead of the free slot star.
function drawDayHeader(date, hasFreeSlot, hasPlan) {
  const header = element("div", "day-header");
  const number = element("span", "day-number", date.getDate());
  if (toDateKey(date) === toDateKey(new Date())) number.setAttribute("aria-current", "date");
  header.append(number);
  if (hasPlan || hasFreeSlot) {
    const star = element("span", "star", hasPlan ? "🎉" : "★");
    star.setAttribute("role", "img");
    star.setAttribute("aria-label", hasPlan ? "Has a family plan" : "Has a free slot");
    header.append(star);
  }
  return header;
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

// While dragging, the week under the mouse opens, even if another was kept open.
function letDrag(block, event, date, onDrop) {
  let root;
  let wasPinned;
  makeDraggable(block, event, date, {
    onStart() {
      root = block.closest(".calendar");
      wasPinned = pinnedWeek !== null;
      if (wasPinned) hoveredWeek = pinnedWeek;
      pinnedWeek = null;
    },
    onEnd(dateKey, minutes) {
      if (dateKey) onDrop(event.id, toDateKey(date), dateKey, minutes);
      if (wasPinned) pinWeekOf(root, dateKey ? fromDateKey(dateKey) : date);
    },
  });
}

// ---- Public ----

// Keeps the week with this date open.
export function pinWeekOf(root, date) {
  const weeks = [...root.querySelectorAll(".week")];
  const index = weeks.findIndex((week) => week.contains(findDay(root, date)));
  if (index === -1) return;
  clearTimeout(hoverTimer);
  pinnedWeek = index;
  updateFocus(root);
}

export function findDay(root, date) {
  return root.querySelector(`[data-date="${toDateKey(date)}"]`);
}

// options:
//   members, events          who and what to show
//   freeSlotsOn, plansOn     functions that take a date
//   titleFor, placeFor       functions that take an event and return text
//   travelFor                (optional) minutes of travel to draw around an event
//   draftId                  (optional) the event open in the pop-up
//   onEmptyClick, onEventClick, onFreeClick    (optional) what clicking does
//   onEventDrop              (optional) what dragging an event does
//   onPlanClick              what clicking a planned activity does
export function renderCalendar(root, firstSunday, options) {
  root.classList.remove("phone");
  const labels = element("div", "weekday-labels");
  labels.append(...WEEKDAYS.map((name) => element("span", "", name)));

  const weeks = [0, 1].map((index) => {
    const week = element("section", "week");
    week.tabIndex = 0;
    week.setAttribute("role", "group");
    week.setAttribute("aria-label", index === 0 ? "First week" : "Second week");
    week.append(drawTimeline());
    for (let day = 0; day < 7; day++) {
      week.append(drawDay(addDays(firstSunday, index * 7 + day), options));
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

// ---- Phone ----
// There is no hover on a phone, so tapping a date shows that day below the two weeks.

export function renderPhoneCalendar(root, firstSunday, selectedDate, options) {
  const labels = element("div", "weekday-labels");
  labels.append(...WEEKDAYS.map((name) => element("span", "", name.slice(0, 3))));

  const dates = element("div", "date-picker");
  for (let day = 0; day < 14; day++) {
    const date = addDays(firstSunday, day);
    const choice = element("button", "date-choice");
    choice.type = "button";
    choice.classList.toggle("past", toDateKey(date) < toDateKey(new Date()));
    choice.classList.toggle("today", toDateKey(date) === toDateKey(new Date()));
    choice.setAttribute("aria-pressed", String(toDateKey(date) === toDateKey(selectedDate)));
    choice.append(drawDayHeader(date, options.freeSlotsOn(date).length > 0, options.plansOn(date).length > 0));
    choice.addEventListener("click", () => options.onDateClick(date));
    dates.append(choice);
  }

  const single = element("section", "phone-day expanded");
  single.append(drawTimeline(), drawDay(selectedDate, options));

  root.classList.add("phone");
  root.style.setProperty("--hours", DAY_END_HOUR - DAY_START_HOUR);
  root.onmouseleave = null;
  root.replaceChildren(labels, dates, single);
}

// Call once, when the app starts. Anything marked data-keeps-week can be clicked safely.
export function closeWeeksOnOutsideClick(root) {
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".week, [data-keeps-week]")) closeWeeks(root);
  });
}
