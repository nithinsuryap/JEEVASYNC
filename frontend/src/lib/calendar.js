export function dateInTimezone(value, timeZone = "UTC") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const fields = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export function addDays(date, amount) {
  const result = parseDate(date);
  result.setUTCDate(result.getUTCDate() + amount);
  return toDateString(result);
}

export function addMonths(date, amount) {
  const parsed = parseDate(date);
  return toDateString(new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth() + amount, 1)));
}

export function formatCalendarDate(value, options = { month: "short", day: "numeric" }) {
  return parseDate(value).toLocaleDateString(undefined, { ...options, timeZone: "UTC" });
}

export function formatReminderDateTime(value) {
  if (!value) return "Date not set";
  const [date, time] = value.split("T");
  if (!date || !time) return "Invalid date";
  return `${formatCalendarDate(date, { year: "numeric", month: "short", day: "numeric" })} at ${time.slice(0, 5)}`;
}

export function startOfWeek(date) {
  const day = parseDate(date).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}

export function monthGridStart(date) {
  const parsed = parseDate(date);
  const first = toDateString(new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), 1)));
  return startOfWeek(first);
}

function parseDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function toDateString(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
