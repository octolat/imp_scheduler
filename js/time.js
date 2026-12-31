// Small helpers for dates and times. Times of day are handled as minutes since midnight.

export function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// 1110 -> "18:30"
export function toTime(minutes) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function formatTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = String(minutes % 60).padStart(2, "0");
  return `${hours % 12 || 12}:${mins}${hours % 24 < 12 ? "am" : "pm"}`;
}

export function formatRange(start, end) {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

// 13 -> "1pm"
export function formatHour(hour) {
  return `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;
}

// 90 -> "1 hr 30 min"
export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} hr`, rest && `${rest} min`].filter(Boolean).join(" ") || "0 min";
}

// "Wed 6 Jan"
export function formatDay(date) {
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

// "Wed, 6 Jan 2027"
export function formatDate(date) {
  return `${formatDay(date).replace(" ", ", ")} ${date.getFullYear()}`;
}

export function roundUp(minutes, step) {
  return Math.ceil(minutes / step) * step;
}

export function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function startOfWeek(date) {
  return addDays(date, -date.getDay()); // Sunday
}

// "2026-12-29", using local time
export function toDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function isWeekend(date) {
  return date.getDay() === 0 || date.getDay() === 6;
}
