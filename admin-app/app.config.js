// Level X Admin: app config.
// Cleartext (http://) traffic is allowed only in development builds (APP_VARIANT=development),
// so a phone can reach the WAMP API on the PC's LAN address. Production builds are HTTPS only.
const isDev = process.env.APP_VARIANT === 'development';

module.exports = {
  expo: {
    name: isDev ? 'Level X Admin (Dev)' : 'Level X Admin',
    slug: 'levelx-admin',
    scheme: 'levelxadmin',
    version: '1.0.0',
    orientation: 'default',
    icon: './assets/icon.png',
    userInterfaceStyle: 'dark',
    backgroundColor: '#070a14',
    ios: {
      supportsTablet: true,
      bundleIdentifier: isDev ? 'com.levelx.admin.dev' : 'com.levelx.admin',
    },
    android: {
      package: isDev ? 'com.levelx.admin.dev' : 'com.levelx.admin',
      adaptiveIcon: {
        backgroundColor: '#070a14',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
    },
    web: { favicon: './assets/favicon.png' },
    plugins: [
      'expo-router',
      'expo-secure-store',
      'expo-sharing',
      'expo-font',
      ['expo-splash-screen', { backgroundColor: '#070a14', image: './assets/splash-icon.png', imageWidth: 160 }],
      ['expo-build-properties', { android: { usesCleartextTraffic: isDev } }],
    ],
    experiments: { typedRoutes: true },
  },
};
