// The Activity ideas tab: the family bucket list, and what each person enjoys.
import { INTERESTS } from "./config.js";
import { button, element, group, input, replaceColumns, select } from "./dom.js";
import {
  addToBucketList, connectionsOf, data, findMember, getViewer, removeFromBucketList, save, setConnections,
} from "./store.js";
import { formatDuration } from "./time.js";

const LENGTHS = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300]; // minutes

// Made-up examples of what a social media partner might share. No real accounts are used.
const SOCIAL_APPS = [
  { name: "Video app", finds: ["Food", "Games", "Movies"] },
  { name: "Photo app", finds: ["Art", "Nature"] },
  { name: "Music app", finds: ["Music"] },
];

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
    document.querySelector("#ideas .add-row input").focus();
  });
  return group("Family bucket list", "", form,
    data.bucketList.length ? list : element("p", "empty", "Your bucket list is empty. Add the first thing!"));
}

function drawInterests(update) {
  const viewer = getViewer();
  const chips = element("div", "chips");
  chips.append(...INTERESTS.map((interest) => {
    const chip = button(interest, "chip", () => update(() => {
      viewer.interests = viewer.interests.includes(interest)
        ? viewer.interests.filter((other) => other !== interest)
        : [...viewer.interests, interest];
    }));
    chip.setAttribute("aria-pressed", String(viewer.interests.includes(interest)));
    return chip;
  }));

  return group(`${viewer.name}'s interests`, "Used to choose activities for your family.", chips);
}

function drawSocial(update) {
  const viewer = getViewer();
  const connected = connectionsOf(viewer.id).social;
  const apps = SOCIAL_APPS.map((app) => {
    const isConnected = connected.includes(app.name);
    const row = element("div", "settings-row app");
    const text = element("div");
    text.append(
      element("strong", "", app.name),
      element("span", "hint", isConnected ? `Found: ${app.finds.join(", ")}` : "Not connected"),
    );
    row.append(text, button(isConnected ? "Disconnect" : "Connect", "button small", () => update(() => {
      const social = isConnected ? connected.filter((name) => name !== app.name) : [...connected, app.name];
      setConnections(viewer.id, { social });
      viewer.socialInterests = SOCIAL_APPS.filter(({ name }) => social.includes(name)).flatMap(({ finds }) => finds);
    })));
    return row;
  });

  return group("Learn from social media", "Example only: no real account is opened. The full app would work with social media companies to learn what you enjoy watching, with your permission.",
    ...apps);
}

export function drawIdeasTab(root, redraw) {
  const update = (action) => {
    action();
    save();
    redraw();
  };
  replaceColumns(root, [[drawBucketList(redraw)], [drawInterests(update)], [drawSocial(update)]]);
}
