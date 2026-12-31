/* Times of day are HH:mm strings, or minutes after midnight for arithmetic. */

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isTime = (text: string) => timePattern.test(text);

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(":");
  return Number(hours) * 60 + Number(minutes);
}

export function fromMinutes(minutes: number) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** "18:20" becomes "6:20 PM". Seconds are left out. */
export function formatTime(time: string) {
  const [hours, minutes] = time.split(":");
  const hour = Number(hours);

  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

/**
 * Reads a typed time, such as "1120am", "5:30 pm", "17:05" or "6", as HH:mm.
 * Without AM or PM, 1 to 7 is in the evening and 8 to 11 in the morning.
 * Returns null if it isn't a time.
 */
export function parseTime(text: string) {
  const match =
    /^(\d{1,2})(?:[:. ]?(\d{2}))?\s*(?:([ap])\.?\s*(?:m\.?)?)?$/i.exec(
      text.trim()
    );
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const half = match[3]?.toLowerCase();

  if (minute > 59 || hour > 23) return null;

  if (half) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (half === "p" ? 12 : 0);
  } else if (hour >= 1 && hour <= 7) {
    hour += 12;
  }

  return fromMinutes(hour * 60 + minute);
}

/** The time in India now, as HH:mm. */
export function timeInIndia(moment = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(moment);
}
