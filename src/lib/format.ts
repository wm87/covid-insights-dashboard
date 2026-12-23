import type { Observation } from "../domain/types";

const LOCALE = "de-DE";
export const NOT_REPORTED = "k. A.";

const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const compactFormat = new Intl.NumberFormat(LOCALE, {
  notation: "compact",
  maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

const toUtcDate = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

export function formatNumber(value: Observation): string {
  return value === null ? NOT_REPORTED : integerFormat.format(value);
}

/** Shortens millions. Smaller numbers keep the grouping dot that compact notation would drop. */
export function formatCompact(value: Observation): string {
  if (value === null) return NOT_REPORTED;
  return Math.abs(value) < 1_000_000 ? integerFormat.format(value) : compactFormat.format(value);
}

export function formatDate(isoDate: string): string {
  return dateFormat.format(toUtcDate(isoDate));
}

export function formatDay(isoDate: string): string {
  return dayFormat.format(toUtcDate(isoDate));
}

export function formatMonth(isoDate: string): string {
  return monthFormat.format(toUtcDate(isoDate));
}

export function formatRange({ from, to }: { readonly from: string; readonly to: string }): string {
  return `${formatDate(from)} – ${formatDate(to)}`;
}

export function matchesSearch(text: string, query: string): boolean {
  return text.toLocaleLowerCase(LOCALE).includes(query.trim().toLocaleLowerCase(LOCALE));
}
