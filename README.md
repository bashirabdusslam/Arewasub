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

## Push notifications (v1.2.0)
- Firebase Cloud Messaging via `expo-notifications` (native FCM token from `getDevicePushTokenAsync`, no Expo push service).
- `google-services.json` (Firebase project `arewasub-e9e51`, client config only) is wired through `android.googleServicesFile` in `app.config.js`.
- After login the app creates the `arewasub` channel ("AREWASUB"), asks for POST_NOTIFICATIONS (Android 13+), and registers the token with `POST /api/devices`; logout calls `DELETE /api/devices`.
- Tapping a notification opens the receipt when the message has `data.ref`, otherwise the Notifications screen (which lists `GET /api/notifications` + the announcement).
- The server sends with the Firebase service account (Vercel env `FIREBASE_SERVICE_ACCOUNT`), which is never stored in this repo.

## Security update (v1.3.0, versionCode 4)
- In-app updater only accepts APK links on arewasub.vercel.app / arewasub.com.ng and checks the file's SHA-256
  (from `/api/app/version`) before opening the installer; a mismatching file is deleted.
- `android:allowBackup="false"`.
- Admin two-factor login (6-digit authenticator code) on the login screen.
- "Sign out of all devices"; changing the password keeps this phone signed in with a fresh session and signs out the others.

## App lock (v1.4.0, versionCode 5)
- The app locks after it has been in the background longer than **Lock after** (Profile › App lock: Immediately / 1 min / 5 min / 15 min, default 1 min) and on every cold start with a saved session.
- Lock screen: 4-digit transaction PIN checked by the server (`POST /api/me/pin/verify`, Bearer only, rate limited; wrong PINs share the purchase lockout 15 min → 1 h → 24 h), or fingerprint / face unlock (`expo-local-authentication`, auto-prompts when turned on). Offline: PIN cannot be checked, fingerprint still works. "Forgot PIN / Sign out" signs out; after a server lockout a Sign out button is shown.
- Users without a PIN are asked to create one (the lock then needs a PIN or fingerprint).
- Privacy: FLAG_SECURE (`expo-screen-capture`) blanks the Recent apps preview and blocks screenshots while "Hide in recent apps" is on (default) and always while locked; receipts may still be screenshotted. A blank AREWASUB cover is also drawn while in the background.
- Opening the contacts picker, share sheet, notification permission dialog or the APK installer does not count as leaving the app (grace window).
- Logic tests: `npm test` (Node 22+).
