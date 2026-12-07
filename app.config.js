module.exports = ({ config }) => {
  const profile = process.env.STORETRACKER_PROFILE;
  if (profile === 'production' || process.env.EAS_BUILD_PROFILE === 'production') {
    const rawUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? '';
    const url = URL.canParse(rawUrl) ? new URL(rawUrl) : null;
    if (process.env.EXPO_PUBLIC_API_MODE !== 'remote' || !url ||
        !/^https:\/\//i.test(rawUrl) || /[?#\s\\]/.test(rawUrl) ||
        url.username || url.password || url.hostname === 'storetracker.invalid') {
      throw new Error('Production requires EXPO_PUBLIC_API_MODE=remote and an HTTPS EXPO_PUBLIC_API_BASE_URL without credentials, query or fragment.');
    }
  }

  const preview = profile === 'preview';
  const identifier = preview ? 'app.storetracker.mobile.preview' : 'app.storetracker.mobile';
  return {
    ...config,
    name: preview ? 'StoreTracker Preview' : config.name,
    ios: { ...config.ios, bundleIdentifier: identifier },
    android: { ...config.android, package: identifier },
    plugins: [
      ...config.plugins,
      ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY }],
      ['@sentry/react-native/expo', {
        organization: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
        disableAutoUpload: preview && !process.env.EXPO_PUBLIC_SENTRY_DSN,
      }],
    ],
  };
};
