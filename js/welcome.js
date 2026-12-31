// The one-second welcome page, and a short tutorial on the first visit.
import { APP_NAME } from "./config.js";

const WELCOME_MS = 800;
const FADE_MS = 200;
const SEEN_KEY = "scheduler-tutorial-seen";

const STEPS = [
  { tab: "mine", title: "Add your events", text: "This is your own calendar. Click an empty space on a day to add something you're busy with, or drag an event to move it." },
  { tab: "ours", title: "See when everyone is free", text: "Solid purple blocks are times when the whole family is free. A 🎉 marks a day you already have plans." },
  { tab: "ideas", title: "Collect ideas", text: "Add things you'd love to do together, and choose what you enjoy so we can suggest more." },
  { tab: "plan", title: "Plan something together", text: "Pick an activity, then pick a time. It goes on everyone's calendar." },
];

const byId = (id) => document.getElementById(id);
const welcome = byId("welcome");
const tutorial = byId("tutorial");
let openTab;
let step = 0;

function showStep(index) {
  step = index;
  const { tab, title, text } = STEPS[index];
  openTab(tab);
  byId("tutorial-count").textContent = `${index + 1} of ${STEPS.length}`;
  byId("tutorial-title").textContent = title;
  byId("tutorial-text").textContent = text;
  byId("tutorial-next").textContent = index === STEPS.length - 1 ? "Get started" : "Next";
}

function startTutorial() {
  showStep(0);
  tutorial.showModal();
  byId("tutorial-next").focus();
}

function showWelcome(onDone) {
  welcome.hidden = false;
  setTimeout(() => welcome.classList.add("leaving"), WELCOME_MS);
  setTimeout(() => {
    welcome.hidden = true;
    welcome.classList.remove("leaving");
    onDone();
  }, WELCOME_MS + FADE_MS);
}

export function replayWelcome() {
  showWelcome(startTutorial);
}

// showTab: opens a tab by name, so each step can show the part it describes.
export function startWelcome(showTab) {
  openTab = showTab;
  byId("welcome-name").textContent = APP_NAME;
  showWelcome(() => { if (!localStorage.getItem(SEEN_KEY)) startTutorial(); });
}

byId("tutorial-next").addEventListener("click", () => {
  if (step < STEPS.length - 1) showStep(step + 1);
  else tutorial.close();
});
byId("tutorial-skip").addEventListener("click", () => tutorial.close());
tutorial.addEventListener("close", () => {
  localStorage.setItem(SEEN_KEY, "yes");
  openTab("mine");
});
