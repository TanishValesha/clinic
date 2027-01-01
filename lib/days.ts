/*
 * Days are YYYY-MM-DD strings, as the API sends them. They are read as UTC so
 * the browser's own time zone can never move them to another day.
 */

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: "UTC",
  });

  return (day: string) => format.format(toDate(day));
};

export const weekday = formatter({ weekday: "long" });
export const shortWeekday = formatter({ weekday: "short" });
export const dayOfMonth = formatter({ day: "numeric" });
export const monthAndYear = formatter({ month: "long", year: "numeric" });

export const longMonth = formatter({ month: "long" });

/** The first three letters, because en-GB shortens September to "Sept". */
export const shortMonth = (day: string) => longMonth(day).slice(0, 3);

/** "Tuesday, 29 December" */
export const longDay = (day: string) =>
  `${weekday(day)}, ${dayOfMonth(day)} ${longMonth(day)}`;

/** "Tue, 29 December" */
export const mediumDay = (day: string) =>
  `${shortWeekday(day)}, ${dayOfMonth(day)} ${longMonth(day)}`;

/** "29 December 2026" */
export const fullDate = (day: string) =>
  `${dayOfMonth(day)} ${monthAndYear(day)}`;

/** "29 Dec 2026" */
export const shortDate = (day: string) =>
  `${dayOfMonth(day)} ${shortMonth(day)} ${day.slice(0, 4)}`;

/** "Tue, 29 Dec" */
export const shortDay = (day: string) =>
  `${shortWeekday(day)}, ${dayOfMonth(day)} ${shortMonth(day)}`;

export function addDays(day: string, count: number) {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + count);

  return date.toISOString().slice(0, 10);
}

/** How many days the second day is after the first. */
export const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);

/** The Monday of the week a day is in. */
export const startOfWeek = (day: string) =>
  addDays(day, -((toDate(day).getUTCDay() + 6) % 7));

/** The day it is in India at a moment, as YYYY-MM-DD. */
export const dayInIndia = (moment: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(moment);

/** Today in India as YYYY-MM-DD. */
export const todayInIndia = () => dayInIndia(new Date());

/** Whether it is a day that exists, as YYYY-MM-DD. */
export const isDay = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) &&
  !Number.isNaN(toDate(text).getTime()) &&
  addDays(text, 0) === text;

/** "15:00:00" becomes 3:00 and pm. */
export function clockTime(time: string) {
  const [hours, minutes] = time.split(":");
  const hour = Number(hours);

  return {
    clock: `${hour % 12 || 12}:${minutes}`,
    period: hour < 12 ? "am" : "pm",
  };
}
