# AREWASUB — native Android app

React Native (Expo, TypeScript) app for AREWASUB: wallet, buy data, buy airtime, transactions.
It talks to the AREWASUB JSON API at https://arewasub.vercel.app using a Bearer session token
(`X-Client: arewasub-android` on login/register returns the token; it is stored with expo-secure-store).

- Package id: `com.arewasub.mobile`
- Build: GitHub Actions (`.github/workflows/android.yml`): `npx expo prebuild -p android` then `./gradlew assembleRelease`.
- Signing: no key is stored in this repo. With repo secrets `AW_KEYSTORE_B64` (base64 PKCS12, alias `arewasub`) and
  `AW_KEYSTORE_PASSWORD`, CI signs the APK. Without them CI uploads an unsigned release APK that is signed offline with apksigner.

Version 1.1.0 (versionCode 2) matches the website screen for screen: every signed-in page keeps the AREWASUB header
(logo, wallet pill, bell, announcement banner) and the bottom nav (Home, History, centre services menu, Support, Profile).

Screens: Sign In, Register, Reset Password, Home (balance card with bonus, services grid, recent), services menu sheet,
All Services, Buy Data (network sheet, plan tabs, confirm sheet, PIN pad), Buy Airtime, Fund Wallet (virtual accounts),
History (search, chips, status/date filters), Receipt (share, WhatsApp, copy, check status), Support (Direct Connect, FAQ),
Profile (appearance light/dark/system), Invite & earn, Notifications, Transaction PIN, Change password.

In-app updates: on launch (and on resume, at most every 3 hours) the app calls `GET /api/app/version`
(`{latestVersionCode, versionName, apkUrl, notes, force}`, set in Admin › Settings › App update). If `latestVersionCode`
is higher than this build's `versionCode` (app.config.js) it shows "Update available / Sabon update", downloads the APK
and opens the Android installer. Bump `versionCode` in app.config.js for every release.
