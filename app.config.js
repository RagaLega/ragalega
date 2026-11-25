const appJson = require('./app.json');

const mapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';

module.exports = () => ({
  ...appJson.expo,
  android: {
    ...appJson.expo.android,
    package: 'com.ragalega.app',
    versionCode: 1,
    permissions: [
      'android.permission.INTERNET',
      'android.permission.CAMERA',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
    ],
    blockedPermissions: ['android.permission.RECORD_AUDIO'],
  },
  ios: {
    ...appJson.expo.ios,
    bundleIdentifier: 'com.ragalega.app',
  },
  plugins: [
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: mapsApiKey,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'RagaLega menggunakan lokasi untuk mencari usaha terdekat dan memantau kedatangan terapis Home Service.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'RagaLega mengakses galeri untuk foto usaha, dokumen pendukung, dan bukti pembayaran.',
        microphonePermission: false,
      },
    ],
  ],
});
