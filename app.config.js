// AREWASUB native app config (Expo prebuild -> native Android project).
const versionCode = Number(process.env.VERSION_CODE || 1);

module.exports = {
  expo: {
    name: "AREWASUB",
    slug: "arewasub-app",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    backgroundColor: "#f8fafc",
    android: {
      package: "com.arewasub.mobile",
      versionCode,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#2d2d7f",
      },
      predictiveBackGestureEnabled: false,
      softwareKeyboardLayoutMode: "resize",
      permissions: ["android.permission.INTERNET"],
      blockedPermissions: [
        "android.permission.SYSTEM_ALERT_WINDOW",
        "android.permission.READ_EXTERNAL_STORAGE",
        "android.permission.WRITE_EXTERNAL_STORAGE",
        "android.permission.RECORD_AUDIO",
      ],
    },
    plugins: [
      "expo-secure-store",
      "expo-font",
      [
        "expo-splash-screen",
        { image: "./assets/splash-icon.png", imageWidth: 180, resizeMode: "contain", backgroundColor: "#2d2d7f" },
      ],
      "./plugins/withReleaseSigning",
    ],
    extra: { apiBase: "https://arewasub.vercel.app" },
  },
};
