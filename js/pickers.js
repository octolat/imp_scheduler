// Date, time and menu pickers in the app's own style.
//
// Each function returns a node with a `value`, like a normal field:
//   datePicker  "2027-01-06"    timePicker  "18:30"    menuPicker  one of its options
// They send an "input" event when someone chooses something.
import { DAY_END_HOUR, DAY_START_HOUR } from "./config.js";
import { button, element } from "./dom.js";
import {
  addDays, formatDate, formatDuration, formatTime, fromDateKey, startOfWeek, toDateKey, toMinutes, toTime,
} from "./time.js";

const TIME_STEP = 15;
const DAY_START = DAY_START_HOUR * 60;
const DAY_END = DAY_END_HOUR * 60;
const GAP = 6; // space between a field and its panel
let nextId = 0;
let closeOpenPicker = () => {}; // only one panel is open at a time

// ---- Shared by all pickers ----

// Joins a field (a button or text box) to a panel that opens under it.
// The field keeps the keyboard focus, so onKey handles the arrow keys and Enter.
function buildPicker(trigger, label, className, { onOpen, onKey }) {
  const node = element("span", `picker ${className}`);
  const panel = element("div", "picker-panel");
  panel.id = `picker-${nextId++}`;
  panel.popover = "manual"; // shown above everything, so the pop-up can't cut it off
  trigger.classList.add("picker-field");
  trigger.setAttribute("role", "combobox");
  trigger.setAttribute("aria-label", label);
  trigger.setAttribute("aria-controls", panel.id);
  trigger.setAttribute("aria-expanded", "false");
  node.append(trigger, panel);

  const isOpen = () => panel.matches(":popover-open");

  function place() {
    const field = trigger.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = panel;
    const fitsBelow = field.bottom + GAP + height <= window.innerHeight;
    const top = fitsBelow ? field.bottom + GAP : Math.max(GAP, field.top - GAP - height);
    panel.style.top = `${top}px`;
    panel.style.left = `${Math.max(GAP, Math.min(field.left, window.innerWidth - width - GAP))}px`;
  }

  function open() {
    if (isOpen()) return;
    closeOpenPicker();
    closeOpenPicker = close;
    panel.showPopover();
    trigger.setAttribute("aria-expanded", "true");
    trigger.focus();
    onOpen();
    place();
  }

  function close() {
    if (isOpen()) panel.hidePopover();
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-activedescendant");
  }

  // Tells the keyboard and screen readers which choice is highlighted.
  function highlight(choice) {
    panel.querySelector(".active")?.classList.remove("active");
    choice.classList.add("active");
    choice.id ||= `picker-${nextId++}`;
    trigger.setAttribute("aria-activedescendant", choice.id);
  }

  panel.addEventListener("mousedown", (press) => press.preventDefault()); // keeps the focus on the field
  panel.addEventListener("click", (click) => click.stopPropagation());
  trigger.addEventListener("blur", close);
  trigger.addEventListener("keydown", (key) => {
    if (!isOpen()) {
      if (key.key !== "ArrowDown") return;
      key.preventDefault();
      open();
    } else if (key.key === "Escape") {
      key.preventDefault();
      key.stopPropagation(); // closes only the panel, not the pop-up behind it
      onKey("Escape");
      close();
    } else if (onKey(key.key)) {
      key.preventDefault();
    }
  });

  return {
    node, panel, isOpen, open, close, place, highlight,
    announce: () => node.dispatchEvent(new Event("input", { bubbles: true })),
  };
}

function withValue(node, get, set) {
  Object.defineProperty(node, "value", { get, set });
  return node;
}

// A panel with a list of choices, used for times and menus.
// choices: [{ value, label, note }]
function drawChoices(picker, choices, selected, onPick) {
  const nodes = choices.map(({ value, label, note }) => {
    const choice = button(label, "picker-choice", () => onPick(value));
    choice.tabIndex = -1;
    choice.setAttribute("role", "option");
    choice.setAttribute("aria-selected", String(value === selected));
    if (note) choice.append(element("span", "picker-note", ` (${note})`));
    return choice;
  });
  picker.panel.setAttribute("role", "listbox");
  picker.panel.replaceChildren(...nodes);
  return nodes;
}

// ---- Menu ----

// options: [[value, label], ...]
export function menuPicker(label, options) {
  let value = options[0][0];
  let nodes = [];
  let active = 0;

  const trigger = button("", "", () => (picker.isOpen() ? picker.close() : picker.open()));
  const picker = buildPicker(trigger, label, "pick-menu", {
    onOpen() {
      nodes = drawChoices(picker, options.map(([key, text]) => ({ value: key, label: text })), value, pick);
      move(options.findIndex(([key]) => key === value));
    },
    onKey(key) {
      if (key === "ArrowDown") move(active + 1);
      else if (key === "ArrowUp") move(active - 1);
      else if (key === "Enter" || key === " ") pick(options[active][0]);
      else return false;
      return true;
    },
  });

  function move(index) {
    active = Math.max(0, Math.min(index, nodes.length - 1));
    picker.highlight(nodes[active]);
  }

  function show(chosen) {
    value = chosen;
    trigger.textContent = options.find(([key]) => key === value)[1];
    trigger.setAttribute("aria-label", `${label}: ${trigger.textContent}`);
  }

  function pick(chosen) {
    show(chosen);
    picker.close();
    picker.announce();
  }

  show(value);
  return withValue(picker.node, () => value, show);
}

// ---- Time ----

// Understands "9:30pm", "9.30 pm", "930pm", "9pm", "21:30" and "9". Returns minutes, or null.
// Without am or pm, it takes the first time that the calendar shows and that is after `after`.
export function readTime(text, after = -1) {
  const match = text.trim().toLowerCase().match(/^(\d{1,2})(?:[:.]?(\d{2}))?\s*([ap])?\.?(?:m\.?)?$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const half = match[3];
  if (hour > 23 || minutes > 59 || (half && (hour < 1 || hour > 12))) return null;

  if (half) return ((hour % 12) + (half === "p" ? 12 : 0)) * 60 + minutes;
  const options = [hour * 60 + minutes];
  if (hour < 12) options.push((hour + 12) * 60 + minutes);
  return options.find((time) => time >= DAY_START && time <= DAY_END && time > after) ?? options[0];
}

// startOf: for an end time, returns the start time, so the list can show how long it lasts.
// onChange(before, after): runs before anything else hears about the change.
function timePicker(label, { startOf, onChange } = {}) {
  let value = "";
  let nodes = [];
  let times = [];
  let active = 0;
  let isTyping = false;

  const trigger = element("input");
  trigger.type = "text";
  trigger.autocomplete = "off";
  // On a phone the keyboard would cover the list, so there you only pick.
  if (window.matchMedia("(pointer: coarse)").matches) trigger.inputMode = "none";

  const start = () => (startOf?.() ? toMinutes(startOf()) : null);
  const picker = buildPicker(trigger, label, "pick-time", {
    onOpen() {
      const from = start();
      times = [];
      for (let time = DAY_START; time <= DAY_END; time += TIME_STEP) times.push(time);
      if (startOf) times = times.filter((time) => time > (from ?? DAY_START));
      else times.pop(); // nothing can start when the day ends
      nodes = drawChoices(picker, times.map((time) => ({
        value: toTime(time),
        label: formatTime(time),
        note: from === null ? "" : formatDuration(time - from),
      })), value, pick);
      if (value) showNearest(toMinutes(value));
    },
    onKey(key) {
      if (key === "ArrowDown") move(active + 1);
      else if (key === "ArrowUp") move(active - 1);
      else if (key === "Enter") {
        if (isTyping) finishTyping();
        else if (nodes.length) pick(toTime(times[active]));
        picker.close();
      } else if (key === "Escape") show(value);
      else return false;
      return true;
    },
  });

  function highlight(index) {
    if (!nodes.length) return;
    active = Math.max(0, Math.min(index, nodes.length - 1));
    picker.highlight(nodes[active]);
  }

  function move(index) {
    isTyping = false;
    highlight(index);
    nodes[active]?.scrollIntoView({ block: "nearest" });
  }

  function showNearest(minutes) {
    const index = times.findIndex((time) => time >= minutes);
    highlight(index === -1 ? times.length - 1 : index);
    if (nodes.length) picker.panel.scrollTop = nodes[active].offsetTop - picker.panel.clientHeight / 2;
  }

  function show(time) {
    value = time ?? "";
    isTyping = false;
    trigger.value = value ? formatTime(toMinutes(value)) : "";
  }

  function pick(time) {
    const before = value;
    show(time);
    picker.close();
    if (time === before) return;
    onChange?.(before, time);
    picker.announce();
  }

  // Anything that isn't a time goes back to what was there before.
  function finishTyping() {
    const minutes = readTime(trigger.value, start() ?? undefined);
    if (minutes === null) show(value);
    else pick(toTime(minutes));
  }

  trigger.addEventListener("click", () => {
    if (picker.isOpen()) return;
    picker.open();
    trigger.select(); // so typing replaces the old time
  });
  trigger.addEventListener("input", (typed) => {
    typed.stopPropagation(); // half a time isn't a choice yet
    if (!picker.isOpen()) picker.open();
    isTyping = true;
    const minutes = readTime(trigger.value, start() ?? undefined);
    if (minutes !== null) showNearest(minutes);
  });
  trigger.addEventListener("blur", () => { if (isTyping) finishTyping(); });

  return withValue(picker.node, () => value, show);
}

// Returns [start, end]. Changing the start also moves the end, so the length stays the same.
export function timeRange(startLabel, endLabel) {
  const start = timePicker(startLabel, {
    onChange(before, after) {
      if (!before || !end.value) return;
      const length = toMinutes(end.value) - toMinutes(before);
      if (length > 0) end.value = toTime(Math.max(Math.min(toMinutes(after) + length, DAY_END), toMinutes(after)));
    },
  });
  const end = timePicker(endLabel, { startOf: () => start.value });
  return [start, end];
}

// ---- Date ----

// emptyText: what to show when no date is chosen. Leave it out if a date is needed.
// opensAt: returns the date to start from when none is chosen, instead of today.
export function datePicker(label, { emptyText, opensAt } = {}) {
  let value = "";
  let active = new Date(); // the highlighted day; its month is the one shown

  const trigger = button("", "", () => (picker.isOpen() ? picker.close() : picker.open()));
  const picker = buildPicker(trigger, label, "pick-date", {
    onOpen() {
      const from = value || opensAt?.();
      move(from ? fromDateKey(from) : new Date());
    },
    onKey(key) {
      const days = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[key];
      if (days) move(addDays(active, days));
      else if (key === "PageUp") changeMonth(-1);
      else if (key === "PageDown") changeMonth(1);
      else if (key === "Enter" || key === " ") pick(toDateKey(active));
      else return false;
      return true;
    },
  });

  function changeMonth(months) {
    const lastDay = new Date(active.getFullYear(), active.getMonth() + months + 1, 0).getDate();
    move(new Date(active.getFullYear(), active.getMonth() + months, Math.min(active.getDate(), lastDay)));
  }

  function drawArrow(text, months, path) {
    const arrow = button("", "icon-button tiny", () => changeMonth(months));
    arrow.tabIndex = -1;
    arrow.setAttribute("aria-label", text);
    arrow.innerHTML = `<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    return arrow;
  }

  function drawDay(date) {
    const key = toDateKey(date);
    const day = button(date.getDate(), "month-day", () => pick(key));
    day.tabIndex = -1;
    day.setAttribute("aria-label", formatDate(date));
    day.setAttribute("aria-pressed", String(key === value));
    day.classList.toggle("other-month", date.getMonth() !== active.getMonth());
    day.classList.toggle("is-today", key === toDateKey(new Date()));
    return day;
  }

  // Shows the month this day is in, with the day highlighted.
  function move(date) {
    active = date;
    const header = element("div", "month-header");
    header.append(
      drawArrow("Previous month", -1, "M15 5l-7 7 7 7"),
      element("strong", "", date.toLocaleDateString("en-GB", { month: "long", year: "numeric" })),
      drawArrow("Next month", 1, "M9 5l7 7-7 7"),
    );

    const first = startOfWeek(new Date(date.getFullYear(), date.getMonth(), 1));
    const days = Array.from({ length: 42 }, (_, index) => addDays(first, index)); // always six weeks, so the size never changes
    const grid = element("div", "month");
    grid.append(...["S", "M", "T", "W", "T", "F", "S"].map((name) => element("span", "month-weekday", name)));
    const nodes = days.map(drawDay);
    grid.append(...nodes);

    picker.panel.replaceChildren(header, grid);
    if (emptyText && value) picker.panel.append(button("Remove date", "button small", () => pick("")));
    picker.highlight(nodes[days.findIndex((day) => toDateKey(day) === toDateKey(date))]);
  }

  function show(chosen) {
    value = chosen ?? "";
    trigger.textContent = value ? formatDate(fromDateKey(value)) : emptyText ?? "Choose a date";
    trigger.classList.toggle("is-empty", !value);
    trigger.setAttribute("aria-label", `${label}: ${trigger.textContent}`);
  }

  function pick(chosen) {
    show(chosen);
    picker.close();
    picker.announce();
  }

  show("");
  return withValue(picker.node, () => value, show);
}
