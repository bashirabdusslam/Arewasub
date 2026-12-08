import React, { useEffect } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from "@expo-google-fonts/plus-jakarta-sans";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { AuthProvider, useAuth } from "./src/auth";
import { C, F } from "./src/theme";
import { LoginScreen, RegisterScreen, ForgotScreen } from "./src/screens/Auth";
import { HomeScreen } from "./src/screens/Home";
import { DataScreen, AirtimeScreen } from "./src/screens/Buy";
import { FundScreen, TransactionsScreen, ReceiptScreen } from "./src/screens/Wallet";
import { ProfileScreen, ReferralScreen, NotificationsScreen, SupportScreen, ServicesScreen, ChangePinScreen, ChangePasswordScreen } from "./src/screens/Account";

SplashScreen.preventAutoHideAsync().catch(() => {});

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const headerOpts = {
  headerStyle: { backgroundColor: C.primary },
  headerTintColor: "#fff",
  headerTitleStyle: { fontFamily: F.extrabold, fontSize: 17 },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: C.bg },
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...headerOpts,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: "#94a3b8",
        tabBarLabelStyle: { fontFamily: F.extrabold, fontSize: 10, letterSpacing: 0.8 },
        tabBarStyle: { backgroundColor: "#fff", borderTopColor: "#e2e8f0", height: undefined },
        tabBarIcon: ({ color, size }) => {
          const icon = route.name === "HomeTab" ? "home" : route.name === "TransactionsTab" ? "clock" : "user";
          return <Feather name={icon as any} size={size - 2} color={color} />;
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ headerShown: false, title: "HOME" }} />
      <Tab.Screen name="TransactionsTab" component={TransactionsScreen} options={{ title: "HISTORY", headerTitle: "Transaction History" }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: "PROFILE", headerTitle: "Profile" }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready, signedIn } = useAuth();
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.primary }} />;
  return (
    <Stack.Navigator screenOptions={headerOpts}>
      {signedIn ? (
        <>
          <Stack.Screen name="Main" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen name="Data" component={DataScreen} options={{ title: "Buy Data" }} />
          <Stack.Screen name="Airtime" component={AirtimeScreen} options={{ title: "Buy Airtime" }} />
          <Stack.Screen name="Fund" component={FundScreen} options={{ title: "Fund Wallet" }} />
          <Stack.Screen name="Receipt" component={ReceiptScreen} options={{ title: "Receipt" }} />
          <Stack.Screen name="Referral" component={ReferralScreen} options={{ title: "Invite & earn" }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: "Notifications" }} />
          <Stack.Screen name="Support" component={SupportScreen} options={{ title: "Support" }} />
          <Stack.Screen name="Services" component={ServicesScreen} options={{ title: "All Services" }} />
          <Stack.Screen name="ChangePin" component={ChangePinScreen} options={{ title: "Transaction PIN" }} />
          <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: "Change Password" }} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: "Create account" }} />
          <Stack.Screen name="Forgot" component={ForgotScreen} options={{ title: "Forgot password" }} />
        </>
      )}
    </Stack.Navigator>
  );
}

function Gate() {
  const { ready } = useAuth();
  const [fontsLoaded, fontErr] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  const done = ready && (fontsLoaded || !!fontErr);
  useEffect(() => { if (done) SplashScreen.hideAsync().catch(() => {}); }, [done]);
  if (!done) return null;
  return (
    <NavigationContainer theme={{ ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.bg, primary: C.primary } }}>
      <StatusBar style="light" />
      <Root />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
