import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from "@expo-google-fonts/plus-jakarta-sans";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/auth";
import { PrefsProvider, usePrefs } from "./src/prefs";
import { C } from "./src/theme";
import { ToastHost } from "./src/ui";
import { AppHeader, BottomNav } from "./src/Shell";
import { UpdateGate } from "./src/updater";
import { LoginScreen, RegisterScreen, ForgotScreen } from "./src/screens/Auth";
import { HomeScreen } from "./src/screens/Home";
import { DataScreen, AirtimeScreen } from "./src/screens/Buy";
import { FundScreen, TransactionsScreen, ReceiptScreen } from "./src/screens/Wallet";
import { ProfileScreen, ReferralScreen, NotificationsScreen, SupportScreen, ServicesScreen, ChangePinScreen, ChangePasswordScreen } from "./src/screens/Account";

SplashScreen.preventAutoHideAsync().catch(() => {});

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
  const [fontsLoaded, fontErr] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  const done = ready && loaded && (fontsLoaded || !!fontErr);
  useEffect(() => { if (done) SplashScreen.hideAsync().catch(() => {}); }, [done]);
  useEffect(() => { SystemUI.setBackgroundColorAsync(C.bg).catch(() => {}); }, [dark]);
  if (!done) return null;
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* key forces a re-render of every screen with the new palette; navigation state is kept */}
      <NavigationContainer key={dark ? "dark" : "light"} initialState={navState.current} onStateChange={(s) => { navState.current = s; }}
        theme={{ ...base, colors: { ...base.colors, background: C.bg, card: C.card, primary: C.primary, text: C.ink, border: C.line } }}>
        <StatusBar style="light" />
        <Root />
      </NavigationContainer>
      <UpdateGate />
      <ToastHost />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </PrefsProvider>
    </SafeAreaProvider>
  );
}
