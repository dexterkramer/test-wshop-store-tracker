const { getSentryExpoConfig } = require('@sentry/react-native/metro');
const { withNativeWind } = require('nativewind/metro');

const config = withNativeWind(getSentryExpoConfig(__dirname), { input: './global.css' });
const resolveRequest = config.resolver.resolveRequest;

// Sentry 8 probes this optional private module, which Expo Router 58 removed.
const routerStore = 'expo-router/build/global-state/router-store';
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === routerStore && /[/\\]@sentry[/\\]react-native[/\\]/.test(context.originModulePath)) {
    return { type: 'empty' };
  }
  return (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
