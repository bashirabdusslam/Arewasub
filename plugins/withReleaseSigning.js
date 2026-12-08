// Release signing for android/app/build.gradle.
// If CI provides AW_KEYSTORE_FILE (+ AW_KEYSTORE_PASSWORD, AW_KEY_ALIAS, AW_KEY_PASSWORD), the release APK is signed with it.
// Otherwise the release APK is left UNSIGNED (app-release-unsigned.apk) so it can be signed offline with apksigner.
// It is never signed with the public debug key.
const { withAppBuildGradle } = require("expo/config-plugins");

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let g = cfg.modResults.contents;
    if (g.includes("AW_KEYSTORE_FILE")) return cfg;
    const release = `
        release {
            if (System.getenv("AW_KEYSTORE_FILE")) {
                storeFile file(System.getenv("AW_KEYSTORE_FILE"))
                storePassword System.getenv("AW_KEYSTORE_PASSWORD")
                keyAlias System.getenv("AW_KEY_ALIAS")
                keyPassword System.getenv("AW_KEY_PASSWORD")
                storeType "pkcs12"
            }
        }`;
    g = g.replace(/signingConfigs\s*\{/, (m) => `${m}${release}`);
    g = g.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
      `$1signingConfig System.getenv("AW_KEYSTORE_FILE") ? signingConfigs.release : null`
    );
    cfg.modResults.contents = g;
    return cfg;
  });
};
