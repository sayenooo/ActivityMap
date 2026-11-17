import { hasValidActivityCoordinates } from './mapNavigation.ts';
import type { ActivityWithCoordinates } from './mapNavigation.ts';

/** Pin Browser v40.0: navigate ONLY currently discoverable, valid-coordinate events. */
export function browsableMapPins<T extends ActivityWithCoordinates>(
  filteredResults: readonly T[],
): T[] {
  const seen = new Set<string>();
  return filteredResults.filter(item => {
    if (!hasValidActivityCoordinates(item) || !item.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export function mapPinPosition<T extends ActivityWithCoordinates>(
  filteredResults: readonly T[],
  focusedId: string | null,
): { index: number; total: number } {
  const pins = browsableMapPins(filteredResults);
  return { index: focusedId ? pins.findIndex(pin => pin.id === focusedId) : -1,
    total: pins.length };
}

/** Wrap deterministically; choosing a pin cannot reveal filtered/invalid events. */
export function relativeMapPinId<T extends ActivityWithCoordinates>(
  filteredResults: readonly T[],
  focusedId: string | null,
  direction: -1 | 1,
): string | null {
  const pins = browsableMapPins(filteredResults);
  if (!pins.length) return null;
  const index = focusedId ? pins.findIndex(pin => pin.id === focusedId) : -1;
  if (index < 0) return direction === 1 ? pins[0].id : pins[pins.length - 1].id;
  return pins[(index + direction + pins.length) % pins.length].id;
}
