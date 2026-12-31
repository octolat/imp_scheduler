// Dragging an event to another time or day.
import { DAY_END_HOUR, DAY_START_HOUR } from "./config.js";
import { element } from "./dom.js";
import { formatRange, toDateKey } from "./time.js";

const DAY_START = DAY_START_HOUR * 60;
const DAY_END = DAY_END_HOUR * 60;
const STEP = 15;
const MIN_MOVE = 5; // pixels; anything smaller is a click

// These already happen on several days a week, so only their time can change.
const FIXED_DAYS = ["daily", "weekdays"];

// The time of day at a height on the screen, or null if the day is folded away.
function minutesAt(body, y) {
  const { top, height } = body.getBoundingClientRect();
  return height < 40 ? null : DAY_START + ((y - top) / height) * (DAY_END - DAY_START);
}

// Moves in steps of 15 minutes and stays inside the hours the calendar shows.
function snap(event, wanted) {
  const { startMinutes: start, endMinutes: end } = event;
  if (Math.abs(wanted - start) < STEP / 2) return start;
  const earliest = Math.min(DAY_START, start);
  const latest = Math.max(DAY_END - (end - start), start);
  return Math.max(earliest, Math.min(Math.round(wanted / STEP) * STEP, latest));
}

// The browser also reports a click when a drag ends, which would open the event.
function ignoreNextClick() {
  const stop = (click) => click.stopPropagation();
  window.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", stop, { capture: true }));
}

// onStart() runs once the mouse has really moved.
// onEnd(dateKey, minutes) gets the new day and start time, or nothing if it was cancelled.
export function makeDraggable(block, event, date, { onStart, onEnd }) {
  block.addEventListener("pointerdown", (press) => {
    if (press.button !== 0 || press.pointerType === "touch") return; // a finger scrolls the page instead
    const homeBody = block.closest(".day-body");
    const pressedAt = minutesAt(homeBody, press.clientY);
    if (pressedAt === null) return;

    const grabbed = pressedAt - event.startMinutes; // how far down the event it was picked up
    const length = event.endMinutes - event.startMinutes;
    let body = homeBody;
    let start = event.startMinutes;
    let ghost = null;

    function begin() {
      ghost = element("div", "block event draft ghost first last");
      ghost.style.setProperty("--color", block.style.getPropertyValue("--color"));
      const fill = element("div", "fill");
      fill.append(element("span", "block-title"));
      ghost.append(fill);
      for (const piece of homeBody.querySelectorAll(`[data-event-id="${event.id}"]`)) piece.classList.add("lifted");
      document.body.classList.add("dragging");
      onStart();
    }

    function move(pointer) {
      const distance = Math.hypot(pointer.clientX - press.clientX, pointer.clientY - press.clientY);
      if (!ghost && distance < MIN_MOVE) return;
      if (!ghost) begin();

      const under = document.elementFromPoint(pointer.clientX, pointer.clientY)?.closest(".calendar .day");
      if (under && !FIXED_DAYS.includes(event.repeat)) body = under.querySelector(".day-body");
      const pointed = minutesAt(body, pointer.clientY);
      if (pointed !== null) start = snap(event, pointed - grabbed);

      const top = Math.max(start, DAY_START);
      const bottom = Math.min(start + length, DAY_END);
      ghost.style.top = `${((top - DAY_START) / (DAY_END - DAY_START)) * 100}%`;
      ghost.style.height = `${((bottom - top) / (DAY_END - DAY_START)) * 100}%`;
      ghost.querySelector(".block-title").textContent = formatRange(start, start + length);
      if (ghost.parentNode !== body) body.append(ghost);
    }

    function finish(isDropped) {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", drop);
      document.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", escape, { capture: true });
      if (!ghost) return; // it was only a click
      ghost.remove();
      document.body.classList.remove("dragging");
      for (const piece of homeBody.querySelectorAll(".lifted")) piece.classList.remove("lifted");
      ignoreNextClick();

      const dateKey = body.closest(".day").dataset.date;
      const hasMoved = dateKey !== toDateKey(date) || start !== event.startMinutes;
      if (isDropped && hasMoved) onEnd(dateKey, start);
      else onEnd();
    }

    const drop = () => finish(true);
    const cancel = () => finish(false);
    const escape = (key) => { if (key.key === "Escape") cancel(); };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", drop);
    document.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape, { capture: true });
  });
}
