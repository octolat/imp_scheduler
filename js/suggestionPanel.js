// Shows what the family could do in a free slot. Used beside the calendar and in the Free slots tab.
import { button, element } from "./dom.js";
import { suggestFromBucketList, suggestIdeas } from "./recommend.js";
import { data, findMember } from "./store.js";
import { formatDay, formatDuration, formatRange, formatTime, fromDateKey } from "./time.js";

// "Ethan and Chloe"
export function listNames(names) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function drawTip(tip) {
  const node = element("p", "tip");
  node.append(element("strong", "", "Pro tip: "), tip);
  return node;
}

function drawActivity(activity, details, onPick) {
  const card = element("article", "card");
  const title = element("h4", "", activity.title);
  card.append(title);

  const labels = element("div", "labels");
  if (activity.green) labels.append(element("span", "label green", "Sustainable"));
  if (activity.partner) labels.append(element("span", "label", `Partner: ${activity.partner}`));
  if (labels.children.length) card.append(labels);

  const travel = activity.travel ? `, plus ${activity.travel} min travel each way` : "";
  card.append(
    element("p", "", `${formatTime(activity.when.start)}, ${formatDuration(activity.minutes)}${travel}`),
    element("p", "hint", details),
    drawTip(activity.tip),
    button("Pick this", "button small", () => onPick(activity)),
  );
  return card;
}

function drawGroup(title, note, cards, emptyMessage) {
  const group = element("section", "group");
  group.append(element("h3", "", title));
  if (note) group.append(element("p", "hint", note));
  group.append(...(cards.length ? cards : [element("p", "empty", emptyMessage)]));
  return group;
}

// slot: { date: "2026-12-29", start, end } or null
export function drawSuggestions(slot, onPick) {
  const panel = element("div", "suggestions");
  if (!slot) {
    panel.append(element("p", "empty", "Choose a free slot to see what you could do together."));
    return panel;
  }

  const bucketCards = suggestFromBucketList(slot, data).map((activity) => (
    drawActivity(activity, `Added by ${findMember(activity.memberId)?.name ?? "your family"}`, onPick)
  ));
  const ideaCards = suggestIdeas(slot, data).map((activity) => {
    const fans = activity.fans.map((member) => member.name);
    const why = fans.length ? `Matches what ${listNames(fans)} ${fans.length === 1 ? "likes" : "like"}` : "Something new for everyone";
    return drawActivity(activity, why, onPick);
  });

  panel.append(
    element("h2", "", formatDay(fromDateKey(slot.date))),
    element("p", "slot-time", `${formatRange(slot.start, slot.end)}, ${formatDuration(slot.end - slot.start)} together`),
    drawGroup("From your bucket list", "", bucketCards, "Nothing on your bucket list fits this time."),
    drawGroup("AI picks for your family", "Based on your interests and past ratings.", ideaCards, "No ideas fit this time."),
  );
  return panel;
}
