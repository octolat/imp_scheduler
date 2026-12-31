// The settings page: free slot rules, privacy, appearance, family and places.
import { MEMBER_COLORS } from "./config.js";
import { button, element, field, group, input, replaceColumns, select, showNotice } from "./dom.js";
import { readTravel } from "./freeSlots.js";
import { addMember, addPlace, data, removeMember, removePlace, save } from "./store.js";

function toggle(label, value, onChange) {
  const control = input("checkbox", value, { role: "switch" });
  control.addEventListener("change", () => onChange(control.checked));
  return field(label, control, "toggle");
}

// ---- Free slot rules ----

function drawRules(update) {
  const shortest = select(
    [["15", "15 min"], ["30", "30 min"], ["45", "45 min"], ["60", "1 hr"], ["90", "1 hr 30 min"], ["120", "2 hr"]],
    String(data.settings.minMinutes),
    (value) => update(() => { data.settings.minMinutes = Number(value); }),
  );
  return group("Free slots", "A slot is free when the whole family is free.",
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
  return group("Family", "Everyone can pick their own colour.", ...cards,
    unused ? form : element("p", "hint", "The family is full: every colour is taken."));
}

// ---- Places ----

function drawPlaces(update) {
  const rows = data.places.map((place) => {
    const row = element("div", "settings-row");
    const name = input("text", place.name, { maxlength: 30, "aria-label": "Place" });
    name.addEventListener("change", () => {
      if (!name.value.trim()) name.value = place.name;
      else update(() => { place.name = name.value.trim(); });
    });
    const minutes = input("number", place.minutes, { min: 0, max: 180, "aria-label": `Minutes from home to ${place.name}` });
    minutes.addEventListener("change", () => {
      minutes.value = readTravel(minutes.value);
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
    if (name.value.trim()) update(() => addPlace(name.value.trim(), readTravel(minutes.value)), true);
    else name.focus();
  });
  return group("Places", "How long each place takes to reach from home. Add a place to an event under More options.", ...rows, form);
}

// ---- The whole page ----

// redraw(isWholePage): most changes only refresh the top bar, so you can keep typing.
export function drawSettingsPage(root, redraw) {
  const update = (action, isWholePage = false) => {
    action();
    save();
    redraw(isWholePage);
  };

  const privacy = group("Privacy", "",
    toggle("Parents can see details of teens' events", data.settings.parentsSeeTeenDetails, (value) => {
      update(() => { data.settings.parentsSeeTeenDetails = value; });
      showNotice(value ? "Parents can see what teens are doing." : "Parents only see when teens are busy.");
    }));
  const appearance = group("Appearance", "",
    toggle("Light mode", data.settings.theme === "light", (value) => {
      update(() => { data.settings.theme = value ? "light" : "dark"; });
    }));

  replaceColumns(root, [
    [drawRules(update), privacy, appearance],
    [drawFamily(update)],
    [drawPlaces(update)],
  ]);
}
