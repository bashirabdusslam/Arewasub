# AREWASUB — native Android app

React Native (Expo, TypeScript) app for AREWASUB: wallet, buy data, buy airtime, transactions.
It talks to the AREWASUB JSON API at https://arewasub.vercel.app using a Bearer session token
(`X-Client: arewasub-android` on login/register returns the token; it is stored with expo-secure-store).

- Package id: `com.arewasub.mobile`
- Build: GitHub Actions (`.github/workflows/android.yml`): `npx expo prebuild -p android` then `./gradlew assembleRelease`.
- Signing: no key is stored in this repo. With repo secrets `AW_KEYSTORE_B64` (base64 PKCS12, alias `arewasub`) and
  `AW_KEYSTORE_PASSWORD`, CI signs the APK. Without them CI uploads an unsigned release APK that is signed offline with apksigner.

Screens: Login, Register, Forgot password, Home (balance card, services grid, recent), Buy Data, Buy Airtime,
Fund Wallet (BillStack virtual account), Transactions (search, filters, paging), Receipt (share, check status),
Profile, Change PIN, Change password, Invite & earn, Notifications, Support/FAQ, All services.
