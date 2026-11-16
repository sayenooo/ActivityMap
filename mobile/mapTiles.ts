/**
 * Optional raster tile provider for an OSM-derived basemap.
 * Supply a licensed, production-ready XYZ template via EXPO_PUBLIC_ACTIVITYMAP_TILE_URL.
 * This must be a PUBLIC URL: all EXPO_PUBLIC_ variables are embedded in app bundles.
 *
 * Do not use the community tile.openstreetmap.org service here without meeting its
 * identification, caching and attribution policy. Standard react-native-maps URLTile
 * requests may not meet that policy (particularly on Android).
 */
export const TILE_URL = process.env.EXPO_PUBLIC_ACTIVITYMAP_TILE_URL?.trim() || undefined;
