/** Calendar v27.0: prepare an external Google Calendar draft, never save it. */
export type CalendarActivity = {
  title: string;
  location_name: string;
  start_at: string;
  end_at: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};

/** Only already-available event fields are sent, after an explicit user tap. */
export function calendarDraftUrlForActivity(
  activity: CalendarActivity | null | undefined,
  now = Date.now(),
): string | null {
  if (!activity || activity.status !== 'ACTIVE' || !Number.isFinite(now)) return null;
  if (typeof activity.title !== 'string' ||
      typeof activity.start_at !== 'string' || typeof activity.end_at !== 'string') return null;
  const start = new Date(activity.start_at);
  const end = new Date(activity.end_at);
  const begins = start.getTime();
  const finishes = end.getTime();
  if (!Number.isFinite(begins) || !Number.isFinite(finishes) ||
      finishes <= begins || finishes <= now) return null;

  // Limit untrusted text and remove control characters; encode every query value.
  const clean = (value: string, limit: number) =>
    value.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').trim().slice(0, limit);
  const title = clean(activity.title, 120);
  if (!title) return null;
  const location = typeof activity.location_name === 'string'
    ? clean(activity.location_name, 200) : '';

  // A UTC instant preserves the published time regardless of device timezone.
  const compactUTC = (date: Date) => date.toISOString()
    .replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  let url = 'https://calendar.google.com/calendar/render?action=TEMPLATE';
  url += `&text=${encodeURIComponent(title)}`;
  url += `&dates=${compactUTC(start)}%2F${compactUTC(end)}`;
  if (location) url += `&location=${encodeURIComponent(location)}`;
  return url;
}
