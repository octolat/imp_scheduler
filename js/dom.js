// Small helpers for building parts of the page.

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(label, className, onClick) {
  const node = element("button", className, label);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

// options: [[value, label], ...]
export function select(options, value, onChange) {
  const node = element("select");
  node.append(...options.map(([key, label]) => new Option(label, key, false, key === value)));
  if (onChange) node.addEventListener("change", () => onChange(node.value));
  return node;
}

export function input(type, value, attributes = {}) {
  const node = element("input");
  node.type = type;
  if (type === "checkbox") node.checked = value;
  else node.value = value;
  for (const [name, setting] of Object.entries(attributes)) node.setAttribute(name, setting);
  return node;
}

// A label with its field underneath (or beside, for checkboxes).
export function field(label, control, className = "field") {
  const node = element("label", className);
  node.append(element("span", "", label), control);
  return node;
}

// A titled part of a page.
export function group(title, note, ...content) {
  const node = element("section", "group");
  node.append(element("h2", "", title));
  if (note) node.append(element("p", "hint", note));
  node.append(...content);
  return node;
}

// Replaces what a page shows, keeping each column where it was scrolled to.
export function replaceColumns(root, columns) {
  const scrolls = [...root.children].map((column) => column.scrollTop);
  root.replaceChildren(...columns.map((sections) => {
    const column = element("div", "column");
    column.append(...sections);
    return column;
  }));
  scrolls.forEach((top, index) => { if (root.children[index]) root.children[index].scrollTop = top; });
}

let noticeTimer;

// A short message at the bottom of the screen.
export function showNotice(message) {
  const notice = document.getElementById("notice");
  notice.textContent = message;
  notice.classList.add("visible");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove("visible"), 4500);
}
