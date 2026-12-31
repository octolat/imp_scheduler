// The settings page: free slot rules, privacy, appearance, family, places and interests.
import { DAY_END_HOUR, DAY_START_HOUR, INTERESTS, MEMBER_COLORS } from "./config.js";
import { button, element, field, input, select, showNotice } from "./dom.js";
import {
  addMember, addPlace, connectionsOf, data, getViewer, removeMember, removePlace, save, setConnections,
} from "./store.js";
import { toMinutes, toTime } from "./time.js";

// Made-up examples of what a social media partner might share. No real accounts are used.
const SOCIAL_APPS = [
  { name: "Video app", finds: ["Food", "Games", "Movies"] },
  { name: "Photo app", finds: ["Art", "Nature"] },
  { name: "Music app", finds: ["Music"] },
];

function section(title, note, ...content) {
  const node = element("section", "group");
  node.append(element("h2", "", title));
  if (note) node.append(element("p", "hint", note));
  node.append(...content);
  return node;
}

function toggle(label, value, onChange) {
  const control = input("checkbox", value, { role: "switch" });
  control.addEventListener("change", () => onChange(control.checked));
  return field(label, control, "toggle");
}

// ---- Free slot rules ----

function hoursRow(label, key, update) {
  const limits = { min: toTime(DAY_START_HOUR * 60), max: toTime(DAY_END_HOUR * 60) };
  const start = input("time", data.settings[key].start, { ...limits, "aria-label": `${label} from` });
  const end = input("time", data.settings[key].end, { ...limits, "aria-label": `${label} until` });
  const problem = element("p", "problem");
  const apply = () => {
    const isValid = start.value && end.value
      && start.value >= limits.min && end.value <= limits.max
      && toMinutes(start.value) < toMinutes(end.value);
    problem.textContent = isValid ? "" : "Choose times between 7am and 11pm, with the end after the start.";
    if (isValid) update(() => { data.settings[key] = { start: start.value, end: end.value }; });
  };
  start.addEventListener("change", apply);
  end.addEventListener("change", apply);

  const row = element("div", "settings-row");
  row.append(element("span", "", label), start, element("span", "", "to"), end);
  const wrapper = element("div");
  wrapper.append(row, problem);
  return wrapper;
}

function drawRules(update) {
  const shortest = select(
    [["15", "15 min"], ["30", "30 min"], ["45", "45 min"], ["60", "1 hr"], ["90", "1 hr 30 min"], ["120", "2 hr"]],
    String(data.settings.minMinutes),
    (value) => update(() => { data.settings.minMinutes = Number(value); }),
  );
  return section("Free slots", "A slot is free when the whole family is free.",
    hoursRow("Weekdays", "weekday", update),
    hoursRow("Weekends", "weekend", update),
    field("Shortest useful slot", shortest, "settings-row"),
    toggle("Allow for travelling time", data.settings.includeTravel, (value) => {
      update(() => { data.settings.includeTravel = value; });
    }));
}

// ---- Family ----

function drawColors(member, update) {
  const colors = element("div", "colors");
  colors.append(...MEMBER_COLORS.map(({ name, value }) => {
    const user = data.members.find((other) => other.color === value);
    const swatch = button("", "color", () => update(() => { member.color = value; }, true));
    swatch.style.setProperty("--color", value);
    swatch.setAttribute("aria-label", user && user !== member ? `${name}, used by ${user.name}` : name);
    swatch.setAttribute("aria-pressed", String(user === member));
    swatch.title = swatch.getAttribute("aria-label");
    swatch.disabled = Boolean(user && user !== member);
    return swatch;
  }));
  return colors;
}

// Asks for a second click, because removing someone also removes their events.
function drawRemove(member, card, update) {
  const confirm = button(`Remove ${member.name} and their events`, "button small delete", () => {
    update(() => removeMember(member.id), true);
  });
  const remove = button("×", "icon-button tiny", () => {
    if (confirm.isConnected) confirm.remove();
    else card.append(confirm);
  });
  remove.setAttribute("aria-label", `Remove ${member.name}`);
  return remove;
}

function drawFamily(update) {
  const cards = data.members.map((member) => {
    const card = element("div", "member");
    card.style.setProperty("--color", member.color);
    const name = input("text", member.name, { maxlength: 20, "aria-label": "Name" });
    name.addEventListener("change", () => {
      if (!name.value.trim()) name.value = member.name;
      else update(() => { member.name = name.value.trim(); });
    });
    const role = select([["parent", "Parent"], ["teen", "Teen"]], member.role, (value) => {
      update(() => { member.role = value; });
    });
    role.setAttribute("aria-label", `${member.name}'s role`);
    const row = element("div", "settings-row");
    row.append(element("span", "dot"), name, role);
    if (data.members.length > 1) row.append(drawRemove(member, card, update));
    card.append(row, drawColors(member, update));
    return card;
  });

  const unused = MEMBER_COLORS.find(({ value }) => !data.members.some((member) => member.color === value));
  const form = element("form", "add-row");
  const name = input("text", "", { placeholder: "Add a family member", maxlength: 20, "aria-label": "New member's name" });
  const role = select([["parent", "Parent"], ["teen", "Teen"]], "teen");
  role.setAttribute("aria-label", "New member's role");
  form.append(name, role, element("button", "button small primary", "Add"));
  form.addEventListener("submit", (submission) => {
    submission.preventDefault();
    if (name.value.trim()) update(() => addMember(name.value.trim(), role.value, unused.value), true);
    else name.focus();
  });
  return section("Family", "Everyone can pick their own colour.", ...cards,
    unused ? form : element("p", "hint", "The family is full: every colour is taken."));
}

// ---- Places ----

function drawPlaces(update) {
  const readMinutes = (control) => Math.min(180, Math.max(0, Math.round(Number(control.value) || 0)));
  const rows = data.places.map((place) => {
    const row = element("div", "settings-row");
    const name = input("text", place.name, { maxlength: 30, "aria-label": "Place" });
    name.addEventListener("change", () => {
      if (!name.value.trim()) name.value = place.name;
      else update(() => { place.name = name.value.trim(); });
    });
    const minutes = input("number", place.minutes, { min: 0, max: 180, "aria-label": `Minutes from home to ${place.name}` });
    minutes.addEventListener("change", () => {
      minutes.value = readMinutes(minutes);
      update(() => { place.minutes = Number(minutes.value); });
    });
    const remove = button("×", "icon-button tiny", () => update(() => removePlace(place.id), true));
    remove.setAttribute("aria-label", `Remove ${place.name}`);
    row.append(name, minutes, element("span", "hint", "min"), remove);
    return row;
  });

  const form = element("form", "add-row");
  const name = input("text", "", { placeholder: "Add a place", maxlength: 30, "aria-label": "New place" });
  const minutes = input("number", 15, { min: 0, max: 180, "aria-label": "Minutes from home" });
  form.append(name, minutes, element("span", "hint", "min"), element("button", "button small primary", "Add"));
  form.addEventListener("submit", (submission) => {
    submission.preventDefault();
    if (name.value.trim()) update(() => addPlace(name.value.trim(), readMinutes(minutes)), true);
    else name.focus();
  });
  return section("Places", "How long each place takes to reach from home. Add a place to an event under More options.", ...rows, form);
}

// ---- Interests ----

function drawInterests(update) {
  const viewer = getViewer();
  const chips = element("div", "chips");
  chips.append(...INTERESTS.map((interest) => {
    const chip = button(interest, "chip", () => update(() => {
      viewer.interests = viewer.interests.includes(interest)
        ? viewer.interests.filter((other) => other !== interest)
        : [...viewer.interests, interest];
    }, true));
    chip.setAttribute("aria-pressed", String(viewer.interests.includes(interest)));
    return chip;
  }));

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
    }, true)));
    return row;
  });

  return section(`${viewer.name}'s interests`, "Used to choose activities for your family.", chips,
    element("h3", "", "Learn from social media"),
    element("p", "hint", "Example only: no real account is opened. The full app would work with social media companies to learn what you enjoy watching, with your permission."),
    ...apps);
}

// ---- The whole page ----

// redraw(isWholePage): most changes only refresh the top bar, so you can keep typing.
export function drawSettingsPage(root, redraw) {
  const update = (action, isWholePage = false) => {
    action();
    save();
    redraw(isWholePage);
  };

  const privacy = section("Privacy", "",
    toggle("Parents can see details of teens' events", data.settings.parentsSeeTeenDetails, (value) => {
      update(() => { data.settings.parentsSeeTeenDetails = value; });
      showNotice(value ? "Parents can see what teens are doing." : "Parents only see when teens are busy.");
    }));
  const appearance = section("Appearance", "",
    toggle("Light mode", data.settings.theme === "light", (value) => {
      update(() => { data.settings.theme = value ? "light" : "dark"; });
    }));

  const columns = [
    [drawRules(update), privacy, appearance],
    [drawFamily(update)],
    [drawInterests(update), drawPlaces(update)],
  ].map((sections) => {
    const column = element("div", "column");
    column.append(...sections);
    return column;
  });
  const scrolls = [...root.children].map((column) => column.scrollTop);
  root.replaceChildren(...columns);
  scrolls.forEach((top, index) => { root.children[index].scrollTop = top; });
}
