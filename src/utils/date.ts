const MS_PER_DAY = 24 * 60 * 60 * 1000;

function normalizeDateParts(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function parseIsoDate(dateText: string): Date {
  const parsed = new Date(dateText);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date value: ${dateText}`);
  }

  return parsed;
}

export function toIsoDate(date: Date): string {
  return normalizeDateParts(date).toISOString().slice(0, 10);
}

export function diffInDays(fromDate: Date, toDate: Date): number {
  const start = normalizeDateParts(fromDate).getTime();
  const end = normalizeDateParts(toDate).getTime();

  return Math.round((end - start) / MS_PER_DAY);
}

export function isOverdue(dueDate: string, referenceDate: Date): boolean {
  const due = parseIsoDate(dueDate);

  return diffInDays(due, referenceDate) > 0;
}

export function addDays(referenceDate: Date, days: number): Date {
  return new Date(referenceDate.getTime() + days * MS_PER_DAY);
}
