// AREWASUB native app config (Expo prebuild -> native Android project).
// versionCode must increase with every release (the in-app updater compares it with /api/app/version).
const versionCode = 5;

module.exports = {
  expo: {
    name: "AREWASUB",
    slug: "arewasub-app",
    version: "1.4.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "automatic",
    backgroundColor: "#f8fafc",
    android: {
      package: "com.arewasub.mobile",
      allowBackup: false,
      googleServicesFile: "./google-services.json",
      versionCode,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#2d2d7f",
      },
      predictiveBackGestureEnabled: false,
      softwareKeyboardLayoutMode: "resize",
      permissions: ["android.permission.INTERNET", "android.permission.REQUEST_INSTALL_PACKAGES", "android.permission.READ_CONTACTS", "android.permission.POST_NOTIFICATIONS", "android.permission.USE_BIOMETRIC", "android.permission.USE_FINGERPRINT"],
      blockedPermissions: [
        "android.permission.SYSTEM_ALERT_WINDOW",
        "android.permission.READ_EXTERNAL_STORAGE",
        "android.permission.WRITE_EXTERNAL_STORAGE",
        "android.permission.RECORD_AUDIO",
        "android.permission.WRITE_CONTACTS",
        "android.permission.READ_MEDIA_IMAGES",
      ],
    },
    plugins: [
      "expo-secure-store",
      "expo-font",
      [
        "expo-splash-screen",
        { image: "./assets/splash-icon.png", imageWidth: 180, resizeMode: "contain", backgroundColor: "#2d2d7f" },
      ],
      [
        "expo-notifications",
        { icon: "./assets/notification-icon.png", color: "#2d2d7f", defaultChannel: "arewasub" },
      ],
      ["expo-local-authentication", { faceIDPermission: "Allow AREWASUB to use Face ID to unlock the app." }],
      "./plugins/withReleaseSigning",
    ],
    extra: { apiBase: "https://arewasub.vercel.app", versionCode },
  },
};
