// The Plan an activity tab: upcoming plans, then choosing an activity, then choosing a time.
import { celebrate } from "./confetti.js";
import { button, element, showNotice } from "./dom.js";
import { findTimes, rankBucketList, suggestIdeas, upcomingDates } from "./recommend.js";
import { suggestShift } from "./shifts.js";
import {
  addPlan, agreeToRequest, canSeeDetails, cancelPlan, data, dropRequest, findMember, isFinished,
  isStillPossible, plansToRate, ratePlan, requestShift, requestsForViewer, upcomingPlans,
} from "./store.js";
import { formatDay, formatDuration, formatRange, formatTime, fromDateKey, toMinutes } from "./time.js";

const MAX_SHIFTS = 3;

const empty = (message) => element("p", "empty", message);
const formatWhen = (dateKey, start, end) => `${formatDay(fromDateKey(dateKey))}, ${formatRange(start, end)}`;

// "Ethan and Chloe"
function listNames(names) {
  const unique = [...new Set(names)];
  return unique.length < 2 ? unique.join("") : `${unique.slice(0, -1).join(", ")} and ${unique.at(-1)}`;
}

const namesOf = (list) => listNames(list.map((move) => findMember(move.memberId).name));

function announcePlan(activity, dateKey, start) {
  celebrate();
  showNotice(`${activity.title} is on everyone's calendar: ${formatDay(fromDateKey(dateKey))}, ${formatTime(start)}.`);
}

// ---- Things that need the viewer ----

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

const CHANGED = "Someone's schedule has changed, so this no longer works.";

function drawRequest(request, redraw) {
  const card = element("article", "card attention");
  const from = findMember(request.fromId)?.name ?? "Your family";
  card.append(
    element("h3", "", `${from} would like to do this together: ${request.activity.title}`),
    element("p", "", `${formatWhen(request.date, request.when.start, request.when.end)}. This would mean moving:`),
    drawMoves(request.moves),
  );
  const actions = element("div", "actions");
  actions.append(
    button("Agree", "button small primary", () => {
      const result = agreeToRequest(request.id);
      if (result === "moved") announcePlan(request.activity, request.date, request.when.start);
      else showNotice(result === "waiting" ? `Thanks. Now waiting for ${namesOf(request.moves.filter((move) => !move.agreed))}.` : CHANGED);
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

// ---- Upcoming plans ----

function drawPlan(plan, redraw) {
  const isDone = isFinished(plan);
  const card = element("article", "card planned");
  card.append(
    element("h4", "", plan.title),
    element("p", "", formatWhen(plan.date, toMinutes(plan.start), toMinutes(plan.end))),
    button(isDone ? "Done. Remove it" : "Cancel for everyone", "button small quiet", () => {
      cancelPlan(plan.id);
      redraw();
    }),
  );
  return card;
}

function drawWaiting(request, redraw) {
  const card = element("article", "card waiting");
  card.append(
    element("h4", "", request.activity.title),
    element("p", "", formatWhen(request.date, request.when.start, request.when.end)),
    element("p", "hint", `Waiting for ${namesOf(request.moves.filter((move) => !move.agreed))} to agree`),
  );
  if (request.fromId === data.viewerId) {
    card.append(button("Cancel request", "button small quiet", () => {
      dropRequest(request.id);
      redraw();
    }));
  }
  return card;
}

function drawUpcoming(redraw) {
  const cards = [
    ...upcomingPlans().map((plan) => drawPlan(plan, redraw)),
    ...data.requests.filter(isStillPossible).map((request) => drawWaiting(request, redraw)),
  ];
  const list = element("div", "upcoming-list");
  list.append(...(cards.length ? cards : [empty("Nothing planned yet. Pick an activity below.")]));
  const strip = element("section", "upcoming");
  strip.append(element("h2", "", "Upcoming plans"), list);
  return strip;
}

// ---- Step 1: pick an activity ----

function drawTip(tip) {
  const node = element("p", "tip");
  node.append(element("strong", "", "Pro tip: "), tip);
  return node;
}

function describeLength(activity) {
  return `${formatDuration(activity.minutes)}${activity.travel ? `, plus ${activity.travel} min travel each way` : ""}`;
}

function drawActivity(activity, why, onChoose) {
  const card = button("", "card activity", () => onChoose(activity));
  card.append(element("strong", "activity-title", activity.title));
  if (activity.partner) card.append(element("span", "label", `Partner: ${activity.partner}`));
  card.append(element("span", "", describeLength(activity)), element("span", "hint", why));
  if (!activity.fits) card.append(element("span", "hint", "No free slot is long enough yet"));
  return card;
}

function describeFans({ fans }) {
  const names = fans.map((member) => member.name);
  return names.length ? `Matches what ${listNames(names)} ${names.length === 1 ? "likes" : "like"}` : "Something new for everyone";
}

function drawPart(title, ...content) {
  const part = element("section", "group");
  part.append(element("h3", "", title), ...content);
  return part;
}

function drawPair(left, right) {
  const pair = element("div", "pair");
  for (const parts of [left, right]) {
    const side = element("div", "side");
    side.append(...parts);
    pair.append(side);
  }
  return pair;
}

function drawActivityStep(onChoose) {
  const { highlight, picks } = suggestIdeas(data);
  const ideas = [];
  if (highlight) {
    const part = drawPart("Sustainable highlight!", drawActivity(highlight, describeFans(highlight), onChoose));
    part.classList.add("highlight");
    ideas.push(part);
  }
  ideas.push(drawPart("AI picks", ...(picks.length
    ? picks.map((activity) => drawActivity(activity, describeFans(activity), onChoose))
    : [empty("You've planned every idea we have!")])));

  const bucket = rankBucketList(data).map((activity) => (
    drawActivity(activity, `Added by ${findMember(activity.memberId)?.name ?? "your family"}`, onChoose)
  ));
  return [
    element("p", "step", "Pick an activity"),
    drawPair(ideas, [drawPart("From your bucket list", ...(bucket.length
      ? bucket
      : [empty("Your bucket list is empty. Add to it in Activity ideas.")]))]),
  ];
}

// ---- Step 2: pick a time ----

function drawTime({ date, slot, when }, onPick) {
  const choice = button("", "slot-choice", onPick);
  choice.append(
    element("strong", "", formatDay(fromDateKey(date))),
    element("span", "", formatRange(when.start, when.end)),
    element("span", "slot-length", `Free ${formatRange(slot.start, slot.end)}`),
  );
  return choice;
}

function drawShift(shift, activity, onDone) {
  const card = element("article", "card");
  const others = shift.moves.filter((move) => move.memberId !== data.viewerId);
  const names = namesOf(others);
  card.append(
    element("h4", "", formatWhen(shift.date, shift.when.start, shift.when.end)),
    drawMoves(shift.moves),
    button(others.length ? `Ask ${names}` : "Move it", "button small", () => {
      const result = requestShift(shift, activity);
      if (result === "moved") announcePlan(activity, shift.date, shift.when.start);
      else showNotice(result === "waiting" ? `Request sent to ${names}. We'll plan it once everyone agrees.` : CHANGED);
      onDone();
    }),
  );
  return card;
}

// The easiest changes, on days when the activity doesn't already fit.
function findShifts(activity, times) {
  const skip = new Set([
    ...times.map(({ date }) => date),
    ...data.requests.filter(isStillPossible).map((request) => request.date),
  ]);
  return upcomingDates()
    .map((date) => suggestShift(data, date, activity))
    .filter((shift) => shift && !skip.has(shift.date))
    .sort((a, b) => a.cost - b.cost)
    .slice(0, MAX_SHIFTS)
    .sort((a, b) => a.date.localeCompare(b.date));
}

function drawTimeStep(activity, onChoose) {
  const done = () => onChoose(null);
  const chosen = element("div", "card chosen");
  const text = element("div");
  text.append(element("h3", "", activity.title), element("p", "", describeLength(activity)), drawTip(activity.tip));
  chosen.append(text, button("Change activity", "button small", done));

  const times = findTimes(activity, data);
  const shifts = findShifts(activity, times);
  return [
    chosen,
    element("p", "step", "Pick a time"),
    drawPair(
      [drawPart("Possible slots", ...(times.length
        ? times.map((time) => drawTime(time, () => {
          addPlan(activity, time.date, time.when);
          announcePlan(activity, time.date, time.when.start);
          done();
        }))
        : [empty("No free slot fits this in the next two weeks.")]))],
      [drawPart("Or, make more time", ...(shifts.length
        ? shifts.map((shift) => drawShift(shift, activity, done))
        : [empty("No easy changes to suggest right now.")]))],
    ),
  ];
}

// ---- The whole tab ----

// chosen: the activity being planned, or null    onChoose: changes it and redraws
export function drawPlanTab(root, { chosen, onChoose, redraw }) {
  const title = element("h2", "", "Plan a new activity");
  if (chosen) {
    root.replaceChildren(title, ...drawTimeStep(chosen, onChoose));
    return;
  }
  root.replaceChildren(
    ...requestsForViewer().map((request) => drawRequest(request, redraw)),
    ...plansToRate().map((plan) => drawRating(plan, redraw)),
    drawUpcoming(redraw),
    title,
    ...drawActivityStep(onChoose),
  );
}
