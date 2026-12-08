import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from "@expo-google-fonts/plus-jakarta-sans";
import { NavigationContainer, DefaultTheme, DarkTheme, createNavigationContainerRef } from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/auth";
import { PrefsProvider, usePrefs } from "./src/prefs";
import { C } from "./src/theme";
import { ToastHost } from "./src/ui";
import { AppHeader, BottomNav } from "./src/Shell";
import { UpdateGate } from "./src/updater";
import { AppLockProvider, LockScreen, useAppLock } from "./src/applock";
import { AppLockScreen } from "./src/screens/AppLock";
import { Alert } from "react-native";
import { registerForPush, setupNotificationHandler, targetOf, watchTokenChanges } from "./src/push";
import { LoginScreen, RegisterScreen, ForgotScreen } from "./src/screens/Auth";
import { HomeScreen } from "./src/screens/Home";
import { DataScreen, AirtimeScreen } from "./src/screens/Buy";
import { FundScreen, TransactionsScreen, ReceiptScreen } from "./src/screens/Wallet";
import { ProfileScreen, ReferralScreen, NotificationsScreen, SupportScreen, ServicesScreen, ChangePinScreen, ChangePasswordScreen } from "./src/screens/Account";

SplashScreen.preventAutoHideAsync().catch(() => {});
setupNotificationHandler();

const navRef = createNavigationContainerRef<any>();

/** Opens the screen a tapped notification points to (receipt when it carries a ref, else Notifications). */
function openFromNotification(resp: Notifications.NotificationResponse | null) {
  const t = targetOf(resp);
  if (!t) return false;
  if (!navRef.isReady()) return false;
  const route = navRef.getRootState()?.routeNames || [];
  if (!route.includes("Main")) return false; // signed out: ignore
  if (t.screen === "Receipt") navRef.navigate("Main", { screen: "Receipt", params: t.params });
  else navRef.navigate("Main", { screen: "Notifications" });
  return true;
}

/** Signed in: ask for notification permission, register the FCM token, and handle taps. */
function PushBridge({ navReady }: { navReady: boolean }) {
  const { signedIn } = useAuth();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!signedIn || Platform.OS !== "android") return;
    registerForPush();
    return watchTokenChanges();
  }, [signedIn]);
  useEffect(() => {
    if (!signedIn || !navReady || Platform.OS !== "android") return;
    // App opened from a notification tap while it was closed
    Notifications.getLastNotificationResponseAsync().then((r) => {
      const id = r?.notification.request.identifier;
      if (r && id && handled.current !== id) { handled.current = id; setTimeout(() => openFromNotification(r), 300); }
    }).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      handled.current = r.notification.request.identifier;
      openFromNotification(r);
    });
    return () => sub.remove();
  }, [signedIn, navReady]);
  return null;
}

/** Signed in without a transaction PIN: ask once per app session to create one (the app lock needs it). */
function PinNudge({ navReady }: { navReady: boolean }) {
  const { me } = useAuth();
  const { locked } = useAppLock();
  const asked = useRef(false);
  useEffect(() => {
    if (!navReady || locked || asked.current || me?.user.hasPin !== false) return;
    asked.current = true;
    Alert.alert("Kirkiri PIN · Create your PIN", "Ka kirkiri PIN mai lamba 4 don kare app dinka da sayayya.\nCreate a 4-digit transaction PIN to lock the app and confirm purchases.", [
      { text: "Daga baya · Later", style: "cancel" },
      { text: "Kirkiri · Create", onPress: () => { if (navRef.isReady()) navRef.navigate("Main", { screen: "ChangePin" }); } },
    ]);
  }, [navReady, locked, me?.user.hasPin]);
  return null;
}

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

/**
 * Signed-in area = the website's UserShell: every page keeps the AREWASUB header (logo, wallet pill, bell)
 * and the bottom nav (Home, History, centre menu, Support, Profile). All dashboard pages are routes of one
 * tab navigator with a custom tab bar; Android back walks the visit history.
 */
function Dashboard() {
  return (
    <Tab.Navigator
      backBehavior="history"
      tabBar={(p) => <BottomNav {...p} />}
      screenOptions={{ header: () => <AppHeader />, sceneStyle: { backgroundColor: C.bg }, lazy: true }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="History" component={TransactionsScreen} />
      <Tab.Screen name="Support" component={SupportScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
      <Tab.Screen name="Data" component={DataScreen} />
      <Tab.Screen name="Airtime" component={AirtimeScreen} />
      <Tab.Screen name="Fund" component={FundScreen} />
      <Tab.Screen name="Receipt" component={ReceiptScreen} />
      <Tab.Screen name="Referral" component={ReferralScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
      <Tab.Screen name="Services" component={ServicesScreen} />
      <Tab.Screen name="ChangePin" component={ChangePinScreen} />
      <Tab.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Tab.Screen name="AppLock" component={AppLockScreen} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready, signedIn } = useAuth();
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.primary }} />;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      {signedIn ? (
        <Stack.Screen name="Main" component={Dashboard} />
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="Forgot" component={ForgotScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

function Gate() {
  const { ready, signedIn } = useAuth();
  const { dark, loaded } = usePrefs();
  const navState = useRef<any>(undefined);
  const lastSigned = useRef(signedIn);
  if (lastSigned.current !== signedIn) { lastSigned.current = signedIn; navState.current = undefined; }
  const [navReady, setNavReady] = useState(false);
  const [fontsLoaded, fontErr] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  const { lockReady } = useAppLock();
  const done = ready && loaded && lockReady && (fontsLoaded || !!fontErr);
  useEffect(() => { if (done) SplashScreen.hideAsync().catch(() => {}); }, [done]);
  useEffect(() => { SystemUI.setBackgroundColorAsync(C.bg).catch(() => {}); }, [dark]);
  if (!done) return null;
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* key forces a re-render of every screen with the new palette; navigation state is kept */}
      <NavigationContainer ref={navRef} onReady={() => setNavReady(true)} key={dark ? "dark" : "light"} initialState={navState.current} onStateChange={(s) => { navState.current = s; }}
        theme={{ ...base, colors: { ...base.colors, background: C.bg, card: C.card, primary: C.primary, text: C.ink, border: C.line } }}>
        <StatusBar style="light" />
        <Root />
      </NavigationContainer>
      <PushBridge navReady={navReady} />
      <PinNudge navReady={navReady} />
      <UpdateGate />
      <LockScreen />
      <ToastHost />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <AuthProvider>
          <AppLockProvider>
            <Gate />
          </AppLockProvider>
        </AuthProvider>
      </PrefsProvider>
    </SafeAreaProvider>
  );
}
