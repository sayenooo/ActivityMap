/** Presentation-only local date/time helpers. API timestamps remain ISO 8601. */
export type LocalTimeParts = { date: string; time: string };
const two = (n: number) => String(n).padStart(2, '0');

export function dateTimeParts(value: string): LocalTimeParts {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return { date: '', time: '' };
  return {
    date: `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`,
    time: `${two(d.getHours())}:${two(d.getMinutes())}`,
  };
}

export function resolveLocalTime(parts: LocalTimeParts, original: string, field: string): string {
  // Editing only the event title must not lose PostgreSQL microseconds or
  // shift a timestamp when the user did not touch date/time fields.
  const originalParts = dateTimeParts(original);
  if (parts.date.trim() === originalParts.date && parts.time.trim() === originalParts.time) return original;
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(parts.date.trim());
  const t = /^(\d{2}):(\d{2})$/.exec(parts.time.trim());
  if (!m || !t) throw new Error(`${field}: enter date DD.MM.YYYY and time HH:mm.`);
  const day = Number(m[1]), month = Number(m[2]), year = Number(m[3]);
  const hour = Number(t[1]), minute = Number(t[2]);
  if (year < 1970 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    throw new Error(`${field}: invalid date or time.`);
  }
  const d = new Date(year, month - 1, day, hour, minute, 0);
  // Reject rolled-over dates and skipped DST local times.
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day ||
      d.getHours() !== hour || d.getMinutes() !== minute) {
    throw new Error(`${field}: invalid local date or time.`);
  }
  return d.toISOString();
}

export function displayEventTime(value: string): string {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return 'Time unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(d);
}

export function displayMessageTime(value: string): string {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
}
