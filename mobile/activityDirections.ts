import { hasValidActivityCoordinates } from './mapNavigation.ts';
import type { ActivityWithCoordinates } from './mapNavigation.ts';

/**
 * Directions v26.0: build an HTTPS Maps destination from an actual activity pin.
 * No device location, name, address, username or private data is included.
 * Maps chooses the origin/transport mode after the user opens the link.
 */
export function directionsUrlForActivity(
  activity: ActivityWithCoordinates | null | undefined,
): string | null {
  if (!hasValidActivityCoordinates(activity)) return null;
  const destination = encodeURIComponent(`${activity.latitude},${activity.longitude}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}
