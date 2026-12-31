// Other ways to add events: scanning a paper schedule, speaking, and Google Calendar.
import { button, element, input, showNotice } from "./dom.js";
import { isViewOnly } from "./events.js";
import { datePicker, timeRange } from "./pickers.js";
import { connectionsOf, data, disconnectGoogle, getViewer, saveEvent, setConnections } from "./store.js";
import { addDays, toDateKey, toMinutes } from "./time.js";
import { parseSentence } from "./voice.js";

const dialog = document.getElementById("add-dialog");
const content = document.getElementById("add-dialog-content");
let stopListening = null;

function open(title, ...nodes) {
  content.replaceChildren(element("h2", "", title), ...nodes);
  if (!dialog.open) dialog.showModal();
}

export function closeDialog() {
  if (dialog.open) dialog.close();
}

document.getElementById("add-dialog-close").addEventListener("click", closeDialog);
dialog.addEventListener("close", () => {
  // The browser reports closing a moment late, when another dialog may already be open.
  if (dialog.open) return;
  stopListening?.();
  content.replaceChildren();
});

function actions(...buttons) {
  const row = element("div", "form-actions");
  row.append(...buttons);
  return row;
}

// ---- Checking events before they are added ----

// found: [{ title, date, start, end, repeat, location }]
function reviewEvents(title, note, found, source, onAdded) {
  const rows = found.map((event) => {
    const row = element("div", "review-row");
    const [start, end] = timeRange("Start time", "End time");
    const fields = {
      include: input("checkbox", true, { "aria-label": `Add ${event.title}` }),
      title: input("text", event.title, { maxlength: 80, "aria-label": "Title" }),
      date: datePicker("Date"),
      start,
      end,
    };
    for (const name of ["date", "start", "end"]) fields[name].value = event[name];
    // These can be left out, but not changed here.
    if (isViewOnly({ source })) for (const name of ["title", "date", "start", "end"]) fields[name].inert = true;
    row.append(...Object.values(fields));
    if (event.repeat !== "never") row.append(element("span", "hint", "Every week"));
    return { row, fields, event };
  });
  const problem = element("p", "problem");
  problem.setAttribute("role", "alert");

  const add = button("Add to my calendar", "button primary", () => {
    const chosen = rows.filter(({ fields }) => fields.include.checked);
    const isComplete = ({ fields: { title: name, date, start, end } }) => (
      name.value.trim() && date.value && start.value && end.value && toMinutes(end.value) > toMinutes(start.value)
    );
    if (!chosen.length) problem.textContent = "Tick at least one event.";
    else if (!chosen.every(isComplete)) problem.textContent = "Each event needs a title, a date, and an end time after its start time.";
    else {
      for (const { fields, event } of chosen) {
        saveEvent({
          id: crypto.randomUUID(),
          memberId: data.viewerId,
          title: fields.title.value.trim(),
          date: fields.date.value,
          start: fields.start.value,
          end: fields.end.value,
          repeat: event.repeat,
          repeatUntil: null,
          location: data.places.some((place) => place.id === event.location) ? event.location : null,
          travel: null,
          urgency: "medium",
          source,
        });
      }
      closeDialog();
      showNotice(`Added ${chosen.length} event${chosen.length === 1 ? "" : "s"} to your calendar.`);
      onAdded();
    }
  });
  open(title, element("p", "hint", note), ...rows.map(({ row }) => row), problem, actions(add));
}

// The next date that falls on a weekday (0 = Sunday), as a date key.
function next(weekday) {
  const today = new Date();
  return toDateKey(addDays(today, ((weekday - today.getDay() + 6) % 7) + 1));
}

// ---- Scanning a paper schedule ----

function examplePhoto() {
  const paper = element("div", "paper");
  paper.append(
    element("strong", "", "Term 1 timetable"),
    ...["Mon  Choir  3.30 - 5pm", "Wed  Robotics club  3 - 4.30pm", "Sat  First aid course  10 - 12"].map((line) => element("span", "", line)),
  );
  return paper;
}

export function openScan(onAdded) {
  const preview = element("div", "scan-preview");
  preview.append(element("p", "empty", "No photo yet"));
  const read = button("Read schedule", "button primary", () => {
    read.disabled = true;
    read.textContent = "Reading…";
    preview.classList.add("scanning");
    setTimeout(() => {
      if (!dialog.open || !read.isConnected) return; // closed while reading
      reviewEvents("Check what we found",
        "Prototype: the photo isn't really read, so these are example results. Fix anything that looks wrong, then add them.",
        [
          { title: "Choir", date: next(1), start: "15:30", end: "17:00", repeat: "weekly", location: "school" },
          { title: "Robotics club", date: next(3), start: "15:00", end: "16:30", repeat: "weekly", location: "school" },
          { title: "First aid course", date: next(6), start: "10:00", end: "12:00", repeat: "never", location: "town" },
        ], "scan", onAdded);
    }, 1600);
  });
  read.disabled = true;

  const show = (node) => {
    preview.replaceChildren(node);
    read.disabled = false;
  };
  const file = input("file", "", { accept: "image/*", capture: "environment", id: "scan-file" });
  file.addEventListener("change", () => {
    if (!file.files[0]) return;
    const image = element("img");
    image.alt = "Your schedule";
    image.src = URL.createObjectURL(file.files[0]);
    image.addEventListener("load", () => URL.revokeObjectURL(image.src));
    show(image);
  });
  const choose = element("label", "button", "Take or choose a photo");
  choose.append(file);

  const choices = element("div", "actions");
  choices.append(choose, button("Use an example", "button", () => show(examplePhoto())));
  open("Scan a paper schedule",
    element("p", "hint", "Photograph a school timetable or work roster and we'll turn it into events. The photo stays on this device."),
    choices, preview, actions(read));
}

// ---- Speaking an event ----

export function openVoice(onParsed) {
  const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const sentence = input("text", "", { placeholder: "Basketball every Friday from 4 to 6pm", "aria-label": "Your event in one sentence", maxlength: 200 });
  const status = element("p", "hint", Recognition
    ? "Tap the microphone and say your event, or type it. Your browser's speech service turns the recording into text."
    : "This browser can't listen, so type your event instead. Chrome and Edge support speaking.");
  status.setAttribute("role", "status");
  const microphone = button("🎤", "microphone", () => (stopListening ? stopListening() : listen()));
  microphone.setAttribute("aria-label", "Speak");
  microphone.hidden = !Recognition;

  function listen() {
    const recognition = new Recognition();
    recognition.lang = "en-SG";
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      sentence.value = [...event.results].map((result) => result[0].transcript).join("");
    };
    recognition.onerror = (event) => {
      status.textContent = event.error === "not-allowed"
        ? "The microphone is blocked. Allow it in your browser, or type your event."
        : "Sorry, that didn't work. Try again, or type your event.";
    };
    recognition.onend = () => {
      microphone.classList.remove("listening");
      stopListening = null;
      if (sentence.value) status.textContent = "Check the words, then continue.";
    };
    stopListening = () => recognition.stop();
    microphone.classList.add("listening");
    status.textContent = "Listening…";
    recognition.start();
  }

  const form = element("form", "voice-form");
  const go = element("button", "button primary", "Continue");
  form.append(microphone, sentence, status, actions(go));
  form.addEventListener("submit", (submission) => {
    submission.preventDefault();
    if (!sentence.value.trim()) {
      status.textContent = "Say or type your event first.";
      return;
    }
    const { missing, ...event } = parseSentence(sentence.value, data.places);
    closeDialog();
    if (missing.length) showNotice(`We didn't catch ${missing.join(" or ")}, so please check before saving.`);
    onParsed(event);
  });
  open("Speak an event", form);
  sentence.focus();
}

// ---- Google Calendar ----

const STAYS_UPDATED = "Connect once and it stays up to date. Anything you add, change or delete in Google Calendar shows up here by itself.";

export function openGoogle(onAdded) {
  if (connectionsOf(data.viewerId).google) {
    open("Google Calendar",
      element("p", "", `${getViewer().name}'s Google Calendar is connected (example).`),
      element("p", "", "New events and changes show up here by themselves, so there's nothing to update. They are view-only: change them in Google Calendar."),
      element("p", "hint", "Prototype: no real account is connected, so these example events won't change."),
      actions(button("Disconnect and remove its events", "button delete", () => {
        disconnectGoogle();
        closeDialog();
        showNotice("Google Calendar disconnected.");
        onAdded();
      })));
    return;
  }
  const connect = button("Connect (example)", "button primary", () => {
    reviewEvents("Check your first events",
      "Later events will be added by themselves. Prototype: these are examples, not from a real account.",
      [
        { title: "Dentist", date: next(2), start: "16:00", end: "16:45", repeat: "never", location: "town" },
        { title: "Book club", date: next(4), start: "18:00", end: "19:00", repeat: "weekly", location: null },
        { title: "Lunch with cousins", date: next(6), start: "12:30", end: "14:00", repeat: "never", location: "town" },
      ], "google", () => {
        setConnections(data.viewerId, { google: true });
        showNotice("Google Calendar connected. It will stay up to date.");
        onAdded();
      });
  });
  open("Google Calendar",
    element("p", "", "Already use Google Calendar? Keep using it, and never update your events in two places."),
    element("p", "", STAYS_UPDATED),
    element("p", "hint", "Prototype: this doesn't open a real Google account or ask for a password."),
    actions(connect));
}
