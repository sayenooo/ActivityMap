// Expo applies this configuration to Android native builds.
// Keep Google Maps credentials out of git and supply an Android-restricted key
// through EAS Build's environment. Expo Go works without this key.
module.exports = ({ config }) => {
  // Resolve during each Expo config evaluation, not when Node first loads
  // this module. EAS can supply the key after module initialization.
  const mapsKey = process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY?.trim();
  return {
    ...config,
    ...(mapsKey
      ? {
          plugins: [
            ...(config.plugins || []),
            ['react-native-maps', { androidGoogleMapsApiKey: mapsKey }],
          ],
        }
      : {}),
  };
};
