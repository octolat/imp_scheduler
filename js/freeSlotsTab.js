// The Free slots tab: shared time, activity suggestions, the bucket list, plans and ratings.
import { button, element, input, select, showNotice } from "./dom.js";
import { findUpcomingSlots } from "./freeSlots.js";
import { suggestShift } from "./shifts.js";
import {
  addToBucketList, agreeToRequest, canSeeDetails, cancelPlan, data, dropRequest, findMember, isFinished,
  isStillPossible, plansToRate, ratePlan, removeFromBucketList, requestShift, requestsForViewer,
} from "./store.js";
import { drawSuggestions, drawTip, listNames } from "./suggestionPanel.js";
import { addDays, formatDay, formatDuration, formatRange, formatTime, fromDateKey, startOfWeek, toMinutes } from "./time.js";

const DAYS_AHEAD = 14;
const MAX_SHIFTS = 3;
const LENGTHS = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300];

function upcomingDates() {
  const firstSunday = startOfWeek(new Date());
  return Array.from({ length: DAYS_AHEAD }, (_, day) => addDays(firstSunday, day));
}

function group(title, note, ...content) {
  const section = element("section", "group");
  section.append(element("h2", "", title));
  if (note) section.append(element("p", "hint", note));
  section.append(...content);
  return section;
}

const empty = (message) => element("p", "empty", message);

// ---- Shared time ----

function drawSlots(selected, onSelect) {
  const slots = upcomingDates().flatMap((date) => (
    findUpcomingSlots(data, date).map((slot) => ({ date, slot }))
  ));
  if (!slots.length) return [empty("No time together in these two weeks yet.")];

  return slots.map(({ date, slot }) => {
    const choice = button("", "slot-choice", () => onSelect(date, slot));
    const isSelected = selected && fromDateKey(selected.date).getTime() === date.getTime() && selected.end === slot.end;
    choice.setAttribute("aria-pressed", String(Boolean(isSelected)));
    choice.append(
      element("strong", "", formatDay(date)),
      element("span", "", formatRange(slot.start, slot.end)),
      element("span", "slot-length", formatDuration(slot.end - slot.start)),
    );
    return choice;
  });
}

// ---- Schedule shifts ----

function describeMove(move) {
  const event = data.events.find((existing) => existing.id === move.eventId);
  const title = canSeeDetails(move.memberId) ? event.title : "event";
  const name = move.memberId === data.viewerId ? "Your" : `${findMember(move.memberId).name}'s`;
  return `${name} ${title}: ${formatTime(move.from)} → ${formatTime(move.start)}`;
}

function drawMoves(moves) {
  const list = element("ul", "moves");
  list.append(...moves.map((move) => {
    const item = element("li", "", describeMove(move));
    item.style.setProperty("--color", findMember(move.memberId).color);
    return item;
  }));
  return list;
}

const announce = (result, names = "") => showNotice({
  waiting: `Request sent to ${names}.`,
  moved: "Done. You have new time together.",
  changed: "Someone's schedule has changed, so this no longer works.",
}[result]);

function drawShift(shift, redraw) {
  const card = element("article", "card");
  const others = shift.moves.filter((move) => move.memberId !== data.viewerId);
  const names = listNames([...new Set(others.map((move) => findMember(move.memberId).name))]);
  card.append(
    element("h4", "", `${formatDay(fromDateKey(shift.date))}, ${formatRange(shift.slot.start, shift.slot.end)}`),
    drawMoves(shift.moves),
    button(others.length ? `Ask ${names}` : "Move it", "button small", () => {
      announce(requestShift(shift), names);
      redraw();
    }),
  );
  return card;
}

function drawWaiting(request, redraw) {
  const card = element("article", "card waiting");
  const names = request.moves.filter((move) => !move.agreed).map((move) => findMember(move.memberId).name);
  card.append(
    element("h4", "", `${formatDay(fromDateKey(request.date))}, ${formatRange(request.slot.start, request.slot.end)}`),
    drawMoves(request.moves),
    element("p", "hint", `Waiting for ${listNames([...new Set(names)])} to agree`),
  );
  if (request.fromId === data.viewerId) {
    card.append(button("Cancel request", "button small quiet", () => {
      dropRequest(request.id);
      redraw();
    }));
  }
  return card;
}

function drawShifts(redraw) {
  const waiting = data.requests.filter(isStillPossible);
  const asked = new Set(waiting.map((request) => request.date));
  const shifts = upcomingDates()
    .map((date) => suggestShift(data, date))
    .filter((shift) => shift && !asked.has(shift.date))
    .sort((a, b) => a.cost - b.cost)
    .slice(0, MAX_SHIFTS)
    .sort((a, b) => a.date.localeCompare(b.date));

  const cards = [
    ...waiting.map((request) => drawWaiting(request, redraw)),
    ...shifts.map((shift) => drawShift(shift, redraw)),
  ];
  return cards.length ? cards : [empty("No easy changes to suggest right now.")];
}

// ---- Things that need the viewer ----

function drawRequest(request, redraw) {
  const card = element("article", "card attention");
  const from = findMember(request.fromId)?.name ?? "Your family";
  card.append(
    element("h3", "", `${from} would like some time together`),
    element("p", "", `${formatDay(fromDateKey(request.date))}, ${formatRange(request.slot.start, request.slot.end)}. This would mean moving:`),
    drawMoves(request.moves),
  );
  const actions = element("div", "actions");
  actions.append(
    button("Agree", "button small primary", () => {
      const names = listNames(request.moves.filter((move) => !move.agreed && move.memberId !== data.viewerId)
        .map((move) => findMember(move.memberId).name));
      const result = agreeToRequest(request.id);
      if (result === "waiting") showNotice(`Thanks. Now waiting for ${names}.`);
      else announce(result);
      redraw();
    }),
    button("Not this time", "button small quiet", () => {
      dropRequest(request.id);
      redraw();
    }),
  );
  card.append(actions);
  return card;
}

function drawRating(plan, redraw) {
  const card = element("article", "card attention");
  card.append(
    element("h3", "", `How was ${plan.title}?`),
    element("p", "", `${formatDay(fromDateKey(plan.date))}. Your rating helps us suggest better activities.`),
  );
  const stars = element("div", "rating");
  for (let count = 5; count >= 1; count--) { // drawn in reverse, so CSS can light up the stars before
    const star = button("★", "rating-star", () => {
      ratePlan(plan, count);
      showNotice("Thanks! Future suggestions will take this into account.");
      redraw();
    });
    star.setAttribute("aria-label", `${count} star${count === 1 ? "" : "s"}`);
    stars.append(star);
  }
  card.append(stars);
  return card;
}

// How many things are waiting for the viewer, shown on the tab.
export function countForViewer() {
  return requestsForViewer().length + plansToRate().length;
}

// ---- Bucket list and plans ----

function drawBucketList(redraw) {
  const list = element("ul", "bucket-list");
  list.append(...data.bucketList.map((item) => {
    const owner = findMember(item.memberId);
    const row = element("li");
    const text = element("div");
    text.append(
      element("strong", "", item.title),
      element("span", "hint", `${formatDuration(item.minutes)}, added by ${item.memberId === data.viewerId ? "you" : owner.name}`),
    );
    row.style.setProperty("--color", owner.color);
    row.append(element("span", "dot"), text);
    if (item.memberId === data.viewerId) {
      const remove = button("×", "icon-button tiny", () => {
        removeFromBucketList(item.id);
        redraw();
      });
      remove.setAttribute("aria-label", `Remove ${item.title}`);
      row.append(remove);
    }
    return row;
  }));

  const form = element("form", "add-row");
  const title = input("text", "", { placeholder: "Something you'd love to do", maxlength: 60, "aria-label": "Activity" });
  const length = select(LENGTHS.map((minutes) => [String(minutes), formatDuration(minutes)]), "60");
  length.setAttribute("aria-label", "How long it takes");
  const add = element("button", "button small primary", "Add");
  form.append(title, length, add);
  form.addEventListener("submit", (submission) => {
    submission.preventDefault();
    if (!title.value.trim()) {
      title.focus();
      return;
    }
    addToBucketList(title.value.trim(), Number(length.value));
    redraw();
    document.querySelector("#free-slots .add-row input").focus();
  });
  return [form, data.bucketList.length ? list : empty("Your bucket list is empty. Add the first thing!")];
}

function drawPlans(redraw) {
  const plans = data.plans.filter((plan) => !isFinished(plan))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  if (!plans.length) return [empty("Nothing planned yet. Pick an activity for a free slot.")];
  return plans.map((plan) => {
    const card = element("article", "card planned");
    card.append(
      element("h4", "", plan.title),
      element("p", "", `${formatDay(fromDateKey(plan.date))}, ${formatRange(toMinutes(plan.start), toMinutes(plan.end))}`),
      drawTip(plan.tip),
      button("Cancel for everyone", "button small quiet", () => {
        cancelPlan(plan.id);
        redraw();
      }),
    );
    return card;
  });
}

// ---- The whole tab ----

export function drawFreeSlotsTab(root, { selected, onSelect, onPick, redraw }) {
  const needsYou = [
    ...requestsForViewer().map((request) => drawRequest(request, redraw)),
    ...plansToRate().map((plan) => drawRating(plan, redraw)),
  ];

  const times = element("div", "column");
  times.append(
    group("Time together", "When the whole family is free.", ...drawSlots(selected, onSelect)),
    group("Make more time", "Small changes that would free everyone up on a busy day.", ...drawShifts(redraw)),
  );

  const ideas = element("div", "column ideas");
  ideas.append(...needsYou, drawSuggestions(selected, onPick));

  const lists = element("div", "column");
  lists.append(
    group("Planned together", "", ...drawPlans(redraw)),
    group("Family bucket list", "", ...drawBucketList(redraw)),
  );
  // Keep each column where it was scrolled to.
  const scrolls = [...root.children].map((column) => column.scrollTop);
  root.replaceChildren(times, ideas, lists);
  scrolls.forEach((top, index) => { if (root.children[index]) root.children[index].scrollTop = top; });
}
