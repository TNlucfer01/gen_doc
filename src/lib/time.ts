export const IST_TIMEZONE = "Asia/Kolkata";
export const FIRST_HOUR_OFFSET_MINUTES = 60;
export const FIRST_WEEK_OFFSET_MINUTES = 10080;

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const NAIVE_DATETIME_REGEX = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * Parses an ISO date, datetime, or Date instance, interpreting timezone-naive
 * `YYYY-MM-DDTHH:mm` values explicitly as IST (+05:30) and `YYYY-MM-DD` date
 * values at UTC noon so server timezone never shifts the calendar date.
 */
export function parseDateValue(input: Date | string | null | undefined): Date | null {
  if (!input) {
    return null;
  }
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const utcNoon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    if (
      utcNoon.getUTCFullYear() !== year ||
      utcNoon.getUTCMonth() !== month - 1 ||
      utcNoon.getUTCDate() !== day
    ) {
      return null;
    }
    return utcNoon;
  }

  const normalized = NAIVE_DATETIME_REGEX.test(trimmed) ? `${trimmed}+05:30` : trimmed;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const istDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: IST_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const istTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: IST_TIMEZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const istIsoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IST_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const istDateTimePartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IST_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatIstDate(input: Date | string): string {
  const parsed = parseDateValue(input);
  if (!parsed) {
    return typeof input === "string" ? input : "";
  }
  return istDateFormatter.format(parsed);
}

export function formatIstDateTime(input: Date | string): string {
  const parsed = parseDateValue(input);
  if (!parsed) {
    return typeof input === "string" ? input : "";
  }
  const datePart = istDateFormatter.format(parsed);
  const timePart = istTimeFormatter.format(parsed);
  return `${datePart}, ${timePart} IST`;
}

export function toIstDateInputString(input: Date | string = new Date()): string {
  const parsed = parseDateValue(input);
  if (!parsed) {
    return "";
  }
  return istIsoDateFormatter.format(parsed);
}

export function toIstDateTimeLocalInputString(input: Date | string = new Date()): string {
  const parsed = parseDateValue(input);
  if (!parsed) {
    return "";
  }
  const parts = istDateTimePartsFormatter.formatToParts(parsed);
  const byType = new Map(parts.map((part) => [part.type, part.value]));
  const year = byType.get("year") ?? "2026";
  const month = byType.get("month") ?? "01";
  const day = byType.get("day") ?? "01";
  const hour = byType.get("hour") ?? "00";
  const minute = byType.get("minute") ?? "00";
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function addDaysToIsoDate(isoDate: string, dayOffset: number): string {
  const match = DATE_ONLY_REGEX.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO date "${isoDate}". Expected YYYY-MM-DD.`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const baseMs = Date.UTC(year, month - 1, day);
  const baseCheck = new Date(baseMs);
  if (
    baseCheck.getUTCFullYear() !== year ||
    baseCheck.getUTCMonth() !== month - 1 ||
    baseCheck.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date "${isoDate}".`);
  }

  const target = new Date(baseMs + Math.trunc(dayOffset) * 86_400_000);
  return target.toISOString().slice(0, 10);
}

export function addMinutes(base: Date | string, offsetMinutes: number): Date {
  const parsed = parseDateValue(base);
  if (!parsed) {
    throw new Error("Invalid base date for addMinutes.");
  }
  return new Date(parsed.getTime() + offsetMinutes * 60_000);
}

export function isChecklistItemOverdue(
  dueAt: Date | string,
  doneAt: Date | string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (doneAt) {
    return false;
  }
  const dueDate = parseDateValue(dueAt);
  if (!dueDate) {
    return false;
  }
  return now.getTime() > dueDate.getTime();
}

export function formatElapsedSince(from: Date | string, now: Date = new Date()): string {
  const start = parseDateValue(from);
  if (!start) {
    return "0 min since yes";
  }
  const totalMinutes = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 60_000));
  if (totalMinutes < 60) {
    return `${totalMinutes} min since yes`;
  }
  if (totalMinutes < 24 * 60) {
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return mins > 0 ? `${hours} hr ${mins} min since yes` : `${hours} hr since yes`;
  }
  const days = Math.floor(totalMinutes / (24 * 60));
  return days === 1 ? "1 day since yes" : `${days} days since yes`;
}
