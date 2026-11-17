/** Map navigation uses only coordinates already returned for discoverable events. */
export type ActivityWithCoordinates = {
  id: string;
  latitude: number;
  longitude: number;
};

export type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export const CAMPUS_MAP_REGION: MapRegion = {
  latitude: 37.5503,
  longitude: 127.0731,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

/** Never pass NaN, out-of-range or absent coordinates to native MapView. */
export function hasValidActivityCoordinates(
  activity: ActivityWithCoordinates | null | undefined,
): activity is ActivityWithCoordinates {
  return !!activity && Number.isFinite(activity.latitude) &&
    Number.isFinite(activity.longitude) &&
    Math.abs(activity.latitude) <= 90 && Math.abs(activity.longitude) <= 180;
}

/** Focus only on an event in the currently filtered, discoverable result set. */
export function findVisibleMapFocus<T extends ActivityWithCoordinates>(
  visibleActivities: T[], requestedId: string | null,
): T | null {
  if (!requestedId) return null;
  const match = visibleActivities.find(item => item.id === requestedId);
  return hasValidActivityCoordinates(match) ? match : null;
}

export function regionForActivity(activity: ActivityWithCoordinates): MapRegion | null {
  if (!hasValidActivityCoordinates(activity)) return null;
  return {
    latitude: activity.latitude,
    longitude: activity.longitude,
    latitudeDelta: 0.012,
    longitudeDelta: 0.012,
  };
}

/** A camera instruction built strictly from already-filtered, valid map pins. */
export type VisibleMapViewport =
  | { kind: 'empty' }
  | { kind: 'single'; region: MapRegion }
  | { kind: 'multiple'; coordinates: Array<{ latitude: number; longitude: number }> };

/**
 * Fit a single pin with a comfortable zoom, or fit all distinct pin locations.
 * Identical coordinates must not create a degenerate map bounding box.
 */
export function viewportForVisibleActivities(
  activities: ActivityWithCoordinates[],
): VisibleMapViewport {
  const valid = activities.filter(hasValidActivityCoordinates);
  if (!valid.length) return { kind: 'empty' };
  const first = valid[0];
  const samePosition = valid.every(activity =>
    activity.latitude === first.latitude && activity.longitude === first.longitude);
  if (samePosition) {
    const region = regionForActivity(first);
    return region ? { kind: 'single', region } : { kind: 'empty' };
  }
  return {
    kind: 'multiple',
    coordinates: valid.map(activity => ({
      latitude: activity.latitude, longitude: activity.longitude,
    })),
  };
}
