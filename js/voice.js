// Turns a spoken or typed sentence into an event, such as
// "Basketball every Friday from 4 to 6pm at Sports hall".
import { addDays, startOfWeek, toDateKey, toTime } from "./time.js";

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const dayPattern = DAYS.join("|");
const monthPattern = MONTHS.map((month) => `${month}|${month.slice(0, 3)}`).join("|");
const timePattern = String.raw`(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?`;

function readTime(hourText, minuteText, meridiem) {
  const hour = Number(hourText);
  const minutes = Number(minuteText ?? 0);
  if (hour > 23 || minutes > 59) return null;
  const half = meridiem?.replaceAll(".", "").toLowerCase();
  if (half === "pm") return ((hour % 12) + 12) * 60 + minutes;
  if (half === "am") return (hour % 12) * 60 + minutes;
  return { hour, minutes }; // not said, so guess later
}

const isGuess = (time) => typeof time === "object" && time !== null;

// With no am or pm: 1 to 6 is most likely the afternoon.
function guess(time) {
  if (!isGuess(time)) return time;
  return (time.hour >= 1 && time.hour <= 6 ? time.hour + 12 : time.hour) * 60 + time.minutes;
}

function readRange(first, second) {
  let start = guess(first);
  let end = guess(second);
  if (isGuess(first) && !isGuess(second)) {
    // "4 to 6pm" means 4pm, but "11 to 1pm" means 11am
    const later = ((first.hour % 12) + 12) * 60 + first.minutes;
    start = later < end ? later : (first.hour % 12) * 60 + first.minutes;
  } else if (isGuess(second) && end <= start && end + 720 < 1440) {
    end += 720;
  }
  return { start, end };
}

export function parseSentence(sentence, places, now = new Date()) {
  let rest = ` ${sentence.trim()} `;
  // Finds a pattern, removes it from the sentence and returns the match.
  const take = (pattern) => {
    const match = rest.match(new RegExp(pattern, "i"));
    if (match) rest = rest.replace(match[0], " ");
    return match;
  };

  // Place, if it's one the family has saved
  let location = null;
  for (const place of [...places].sort((a, b) => b.name.length - a.name.length)) {
    const name = place.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (take(String.raw`\s(?:at|in)\s+(?:the\s+|my\s+)?${name}(?=\W)`)) {
      location = place.id;
      break;
    }
  }

  // Repeats
  const today = addDays(now, 0);
  let repeat = "never";
  let date = null;
  let match;
  if (take(String.raw`\s(every day|everyday|daily)(?=\W)`)) repeat = "daily";
  else if (take(String.raw`\s(every weekday|on weekdays)(?=\W)`)) repeat = "weekdays";
  else if ((match = take(String.raw`\severy (${dayPattern})(?=\W)`)) || (match = take(String.raw`\son (${dayPattern})s(?=\W)`))) {
    repeat = "weekly";
    date = addDays(today, (DAYS.indexOf(match[1].toLowerCase()) - today.getDay() + 7) % 7);
  } else if (take(String.raw`\s(every week|weekly)(?=\W)`)) repeat = "weekly";
  else if (take(String.raw`\s(every month|monthly)(?=\W)`)) repeat = "monthly";

  // Date
  const dated = take(String.raw`\s(?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)?(?: of)? (${monthPattern})(?=\W)`);
  const datedOther = dated ? null : take(String.raw`\s(?:on )?(${monthPattern}) (\d{1,2})(?:st|nd|rd|th)?(?=\W)`);
  let isTonight = false;
  if (dated || datedOther) {
    const [day, month] = dated ? [dated[1], dated[2]] : [datedOther[2], datedOther[1]];
    const monthIndex = MONTHS.findIndex((name) => name.startsWith(month.slice(0, 3).toLowerCase()));
    date = new Date(today.getFullYear(), monthIndex, Number(day));
    if (date < today) date = new Date(today.getFullYear() + 1, monthIndex, Number(day));
  } else if (take(String.raw`\s(tonight|this evening)(?=\W)`)) {
    date = today;
    isTonight = true;
  } else if (take(String.raw`\stoday(?=\W)`)) date = today;
  else if (take(String.raw`\stomorrow(?=\W)`)) date = addDays(today, 1);
  else if ((match = take(String.raw`\s(?:on )?next (${dayPattern})(?=\W)`))) {
    date = addDays(startOfWeek(today), 7 + DAYS.indexOf(match[1].toLowerCase()));
  } else if ((match = take(String.raw`\s(?:on |this )?(${dayPattern})(?=\W)`))) {
    date = addDays(today, (DAYS.indexOf(match[1].toLowerCase()) - today.getDay() + 7) % 7);
  }

  // Length, then times
  const length = take(String.raw`\sfor (?:(an|one|\d+(?:\.\d+)?) hours?)(?: and a half)?(?: ?(?:and )?(\d+) min(?:ute)?s?)?(?=\W)`);
  const lengthMinutes = length ? null : take(String.raw`\sfor (\d+) min(?:ute)?s?(?=\W)`);
  let duration = 60;
  if (length) {
    const hours = /an|one/i.test(length[1]) ? 1 : Number(length[1]);
    duration = hours * 60 + (/and a half/i.test(length[0]) ? 30 : 0) + Number(length[2] ?? 0);
  } else if (lengthMinutes) duration = Number(lengthMinutes[1]);

  let start = null;
  let end = null;
  const range = take(String.raw`\s(?:from |between |at )?${timePattern}\s*(?:to|until|till|and|-|–)\s*${timePattern}(?=\W)`);
  const single = range ? null : take(String.raw`\s(?:at|from|by)\s+${timePattern}(?=\W)`)
    ?? take(String.raw`\s(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)(?=\W)`);
  if (range) {
    const first = readTime(range[1], range[2], range[3]);
    const second = readTime(range[4], range[5], range[6]);
    if (first !== null && second !== null) ({ start, end } = readRange(first, second));
  } else if (single) {
    start = guess(readTime(single[1], single[2], single[3]));
  } else if (take(String.raw`\s(?:at )?noon(?=\W)`)) start = 720;
  if (isTonight && start !== null && start < 720) {
    start += 720;
    if (end !== null && end < 720) end += 720;
  }

  const title = rest
    .replace(/^\s*(please\s+)?(add|create|schedule|put in|put|i have|i've got|there's|remind me about)\s+(an?\s+|my\s+)?/i, " ")
    .replace(/[.,!?]+(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s+(on|at|from|in|and)$/i, "");

  const finalStart = start ?? 18 * 60;
  const finalEnd = Math.min(end !== null && end > finalStart ? end : finalStart + duration, 1439);
  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    date: toDateKey(date ?? today),
    start: toTime(finalStart),
    end: toTime(finalEnd),
    repeat,
    location,
    missing: [!title && "a title", !date && repeat === "never" && "a date", start === null && "a time"].filter(Boolean),
  };
}
