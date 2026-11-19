export type ManagedActivity = {
  id: string;
  title: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  location_name: string;
  start_at: string;
  end_at: string;
  cancelled_at?: string | null;
  capacity: number | null;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  registration_open: boolean;
  attendance_enabled: boolean;
  check_in_opens_at?: string | null;
  check_in_closes_at?: string | null;
};


export type Draft = {
  title: string;
  description: string;
  category: string;
  latitude: string;
  longitude: string;
  locationName: string;
  startAt: string;
  endAt: string;
  capacity: string;
  registrationOpen: boolean;
  attendanceEnabled: boolean;
  checkInOpensAt: string;
  checkInClosesAt: string;
};

export function localTimestamp(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const pad = (num: number) => String(Math.abs(num)).padStart(2, '0');
  return local.toISOString().slice(0, 19) + sign + pad(Math.floor(Math.abs(offset) / 60)) + ':' + pad(offset % 60);
}

export function blankDraft(): Draft {
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  return {
    title: '', description: '', category: 'Campus', locationName: '',
    latitude: '37.5503', longitude: '127.0731',
    startAt: localTimestamp(start), endAt: localTimestamp(end), capacity: '',
    registrationOpen: true, attendanceEnabled: false,
    checkInOpensAt: localTimestamp(new Date(start.getTime() - 15 * 60 * 1000)),
    checkInClosesAt: localTimestamp(new Date(start.getTime() + 30 * 60 * 1000)),
  };
}

/**
 * A one-tap staging schedule for testing the complete join -> attendance flow.
 * The event starts in 10 minutes, making the -15/+30 minute check-in window
 * available immediately. This does NOT bypass API or database validations.
 */
export function withDemoSchedule(draft: Draft, now = new Date()): Draft {
  const start = new Date(now.getTime() + 10 * 60_000);
  const end = new Date(start.getTime() + 2 * 60 * 60_000);
  return {
    ...draft,
    startAt: localTimestamp(start),
    endAt: localTimestamp(end),
    attendanceEnabled: true,
    checkInOpensAt: localTimestamp(new Date(start.getTime() - 15 * 60_000)),
    checkInClosesAt: localTimestamp(new Date(start.getTime() + 30 * 60_000)),
  };
}

export function draftFromActivity(activity: ManagedActivity): Draft {
  return {
    title: activity.title, description: activity.description ?? '', category: activity.category,
    locationName: activity.location_name, latitude: String(activity.latitude),
    longitude: String(activity.longitude), startAt: activity.start_at, endAt: activity.end_at,
    capacity: activity.capacity === null ? '' : String(activity.capacity),
    registrationOpen: activity.registration_open, attendanceEnabled: activity.attendance_enabled,
    checkInOpensAt: activity.check_in_opens_at ?? '',
    checkInClosesAt: activity.check_in_closes_at ?? '',
  };
}

function timestamp(value: string, field: string): number {
  const input = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/.exec(input);
  if (!match) {
    throw new Error(field + ': enter ISO date/time with timezone, e.g. 2026-11-20T15:00:00+09:00');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] ?? 0);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  // Date.parse() silently rolls e.g. 30 February into March on some JS engines.
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1] ||
      hour > 23 || minute > 59 || second > 59) {
    throw new Error(field + ': invalid date or time');
  }
  const parsed = Date.parse(input);
  if (!Number.isFinite(parsed)) throw new Error(field + ': invalid date or time');
  return parsed;
}

/**
 * Supabase returns PostgreSQL timestamps with up to six fractional digits.
 * Date.parse() only retains milliseconds. When editing an unrelated field,
 * preserve an unchanged timestamp exactly so PostgreSQL does not mistake it
 * for a rescheduled activity and incorrectly reject an in-progress edit.
 */
function serializedTimestamp(input: string, original: string | null | undefined, parsed: number): string {
  return original && input.trim() === original ? original : new Date(parsed).toISOString();
}

export function validateActivityDraft(draft: Draft, editing: ManagedActivity | null, now = Date.now()) {
  const title = draft.title.trim();
  const category = draft.category.trim();
  const locationName = draft.locationName.trim();
  if (!title || title.length > 120) throw new Error('Title is required (maximum 120 characters).');
  if (!category || category.length > 60) throw new Error('Category is required (maximum 60 characters).');
  if (!locationName || locationName.length > 200) throw new Error('Location name is required (maximum 200 characters).');
  if (draft.description.length > 3000) throw new Error('Description is too long.');
  const latitude = Number(draft.latitude);
  const longitude = Number(draft.longitude);
  if (!draft.latitude.trim() || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !draft.longitude.trim() || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('Choose a valid map location or enter valid coordinates.');
  }
  const start = timestamp(draft.startAt, 'Start');
  const end = timestamp(draft.endAt, 'End');
  if (end <= start) throw new Error('End must be later than start.');
  // Existing events can be edited without rescheduling an already-started event.
  if (!editing || start !== Date.parse(editing.start_at)) {
    if (start <= now || start > now + 14 * 24 * 60 * 60 * 1000) {
      throw new Error('Start must be in the future and no more than 14 days away.');
    }
  }
  let capacity: number | null = null;
  if (draft.capacity.trim()) {
    capacity = Number(draft.capacity);
    if (!Number.isSafeInteger(capacity) || capacity <= 0) {
      throw new Error('Capacity must be a positive whole number or left empty.');
    }
  }
  let opens: string | null = null;
  let closes: string | null = null;
  if (draft.attendanceEnabled) {
    const openTime = timestamp(draft.checkInOpensAt, 'Check-in opens');
    const closeTime = timestamp(draft.checkInClosesAt, 'Check-in closes');
    if (openTime >= closeTime || closeTime > end) {
      throw new Error('Check-in must open before it closes and end no later than the activity.');
    }
    if (openTime < start - 15 * 60 * 1000 || closeTime > start + 30 * 60 * 1000) {
      throw new Error('Check-in must stay within 15 minutes before to 30 minutes after the event starts.');
    }
    opens = serializedTimestamp(draft.checkInOpensAt, editing?.check_in_opens_at, openTime);
    closes = serializedTimestamp(draft.checkInClosesAt, editing?.check_in_closes_at, closeTime);
  }
  return {
    title, description: draft.description.trim(), category, latitude, longitude,
    location_name: locationName, start_at: serializedTimestamp(draft.startAt, editing?.start_at, start),
    end_at: serializedTimestamp(draft.endAt, editing?.end_at, end), capacity,
    registration_open: draft.registrationOpen, attendance_enabled: draft.attendanceEnabled,
    check_in_opens_at: opens, check_in_closes_at: closes,
  };
}

