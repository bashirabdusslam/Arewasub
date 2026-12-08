import React, { useState } from "react";
import { Alert, Image, Linking, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { API_BASE } from "./api";
import { useAuth } from "./auth";
import { C } from "./theme";
import { Btn, FeatherName, Icon, Sheet, T, shadow, toast } from "./ui";

const short = (n: number) => "₦" + Math.floor(Number(n) || 0).toLocaleString("en-NG");

/** Website UserShell header: logo, AREWA(SUB), wallet pill, bell (+ announcement banner). Shown on every signed-in screen. */
export function AppHeader() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const { me } = useAuth();
  const banner = me?.settings.announcement;
  return (
    <View>
      <View style={{ backgroundColor: C.primary, paddingTop: insets.top, paddingHorizontal: 16 }}>
        <View style={{ height: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Pressable onPress={() => nav.navigate("Home")} style={{ flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 }}>
            <Image source={require("../assets/icon.png")} style={{ width: 36, height: 36, borderRadius: 10 }} />
            <T w="extrabold" style={{ color: "#fff", fontSize: 17, letterSpacing: -0.3 }} numberOfLines={1}>AREWA<T w="extrabold" style={{ color: C.gold400, fontSize: 17 }}>SUB</T></T>
          </Pressable>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable onPress={() => nav.navigate("Fund")} style={pill}>
              <Feather name="credit-card" size={15} color="#fff" />
              <T w="bold" style={{ color: "#fff", fontSize: 13 }}>{short(me?.user.balance || 0)}</T>
            </Pressable>
            <Pressable onPress={() => nav.navigate("Notifications")} style={[pill, { width: 36, paddingHorizontal: 0, justifyContent: "center" }]} accessibilityLabel="Notifications">
              <Feather name="bell" size={17} color="#fff" />
              {banner ? <View style={{ position: "absolute", top: 7, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: C.gold400, borderWidth: 2, borderColor: C.primary }} /> : null}
            </Pressable>
          </View>
        </View>
      </View>
      {banner ? (
        <Pressable onPress={() => nav.navigate("Notifications")} style={{ flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: C.gold100, paddingHorizontal: 16, paddingVertical: 8 }}>
          <Feather name="volume-2" size={15} color={C.gold700} />
          <T w="medium" style={{ flex: 1, fontSize: 13 }} numberOfLines={1}>{banner}</T>
        </Pressable>
      ) : null}
    </View>
  );
}
const pill = { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, height: 36, borderRadius: 18, paddingHorizontal: 12, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" };

const NAV: { route: string; label: string; icon: FeatherName; also?: string[] }[] = [
  { route: "Home", label: "HOME", icon: "home" },
  { route: "History", label: "HISTORY", icon: "clock", also: ["Receipt"] },
  { route: "#menu", label: "", icon: "grid" },
  { route: "Support", label: "SUPPORT", icon: "headphones" },
  { route: "Profile", label: "PROFILE", icon: "user" },
];

/** Website bottom nav: Home, History, raised centre grid (services menu), Support, Profile. */
export function BottomNav({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [menu, setMenu] = useState(false);
  const current = state.routes[state.index]?.name;
  return (
    <View style={{ backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: insets.bottom }}>
      <View style={{ height: 64, flexDirection: "row", alignItems: "flex-end" }}>
        {NAV.map((n) => {
          if (n.route === "#menu") {
            return (
              <View key="menu" style={{ flex: 1, alignItems: "center" }}>
                <Pressable onPress={() => setMenu(true)} accessibilityLabel="Open services menu"
                  style={({ pressed }) => [{ marginTop: -28, marginBottom: 12, width: 72, height: 72, borderRadius: 36, backgroundColor: C.card, alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
                  <View style={[{ width: 60, height: 60, borderRadius: 30, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" }, shadow(10, "#1d1d55")]}>
                    <Feather name="grid" size={26} color="#fff" />
                  </View>
                </Pressable>
              </View>
            );
          }
          const on = current === n.route || !!n.also?.includes(current);
          const color = on ? C.accent : C.faint;
          return (
            <Pressable key={n.route} onPress={() => navigation.navigate(n.route)} style={{ flex: 1, alignItems: "center", gap: 4, paddingBottom: 10 }}>
              <Feather name={n.icon} size={21} color={color} />
              <T w={on ? "extrabold" : "semibold"} style={{ fontSize: 9.5, letterSpacing: 0.9, color }}>{n.label}</T>
            </Pressable>
          );
        })}
      </View>
      <MenuSheet open={menu} onClose={() => setMenu(false)} go={(r) => { setMenu(false); navigation.navigate(r); }} />
    </View>
  );
}

function MenuSheet({ open, onClose, go }: { open: boolean; onClose: () => void; go: (route: string) => void }) {
  const { me, signOut } = useAuth();
  const items: { label: string; icon: string; route?: string }[] = [
    { label: "Buy Data", icon: "wifi", route: "Data" },
    { label: "Buy Airtime", icon: "smartphone", route: "Airtime" },
    { label: "Electricity", icon: "zap" },
    { label: "Exam Pins", icon: "exam" },
    { label: "Recharge Pin", icon: "pins" },
    { label: "Airtime Swap", icon: "repeat" },
    { label: "All Services", icon: "grid", route: "Services" },
    { label: "My Rewards", icon: "gift", route: "Referral" },
    { label: "My Account", icon: "user", route: "Profile" },
  ];
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Image source={require("../assets/icon.png")} style={{ width: 36, height: 36, borderRadius: 10 }} />
          <T w="extrabold" style={{ fontSize: 18, color: C.ink, letterSpacing: -0.3 }}>AREWA<T w="extrabold" style={{ fontSize: 18, color: C.gold }}>SUB</T></T>
        </View>
        <Pressable onPress={onClose} accessibilityLabel="Close menu" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.soft2, alignItems: "center", justifyContent: "center" }}>
          <Feather name="x" size={18} color={C.muted} />
        </Pressable>
      </View>
      <Btn title="Fund Wallet" icon="plus" onPress={() => go("Fund")} style={{ marginTop: 20 }} />
      <View style={{ marginTop: 8 }}>
        {items.map((m, i) => (
          <Pressable key={m.label} onPress={() => (m.route ? go(m.route) : toast("Coming soon — ana kan shiryawa"))}
            style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: C.divider }}>
            <Icon name={m.icon} size={19} color={m.route ? C.muted : C.faint} />
            <T w="semibold" style={{ flex: 1, fontSize: 15, color: C.body }}>{m.label}</T>
            {!m.route ? <View style={{ backgroundColor: C.soft2, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 }}><T w="bold" style={{ fontSize: 10, letterSpacing: 1, color: C.faint }}>SOON</T></View> : null}
          </Pressable>
        ))}
      </View>
      <View style={{ marginTop: 6, borderTopWidth: 1, borderTopColor: C.divider, paddingTop: 8 }}>
        {me?.user.role === "admin" ? (
          <MenuRow icon="shield" label="Admin panel" fg={C.gold700} bg={C.gold100} onPress={() => { onClose(); Linking.openURL(`${API_BASE}/admin`); }} />
        ) : null}
        <MenuRow icon="headphones" label="Help & Support" fg={C.green} bg={C.greenBg} onPress={() => go("Support")} />
        <MenuRow icon="log-out" label="Sign Out" fg={C.red} bg={C.redBg} textColor={C.red}
          onPress={() => Alert.alert("Sign out", "Do you want to sign out?", [{ text: "Cancel", style: "cancel" }, { text: "Sign out", style: "destructive", onPress: () => { onClose(); signOut(); } }])} />
      </View>
    </Sheet>
  );
}

function MenuRow({ icon, label, fg, bg, textColor, onPress }: { icon: FeatherName; label: string; fg: string; bg: string; textColor?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 }}>
      <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}><Feather name={icon} size={17} color={fg} /></View>
      <T w="semibold" style={{ fontSize: 15, color: textColor || (label === "Admin panel" ? C.gold700 : C.body) }}>{label}</T>
    </Pressable>
  );
}
