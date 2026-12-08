import React, { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import * as SecureStore from "expo-secure-store";
import { api, Tx } from "../api";
import { useAuth } from "../auth";
import { C, darkOn, naira } from "../theme";
import { Icon, Loading, Retry, Screen, SectionHead, T, TxEmpty, TxItem, shadow, toast } from "../ui";

// Website components/app/services.ts SERVICE_TILES (pastel tiles)
export type Tile = { key: string; label: string; icon: string; fg: string; bg: () => string; route?: string };
export const SERVICE_TILES: Tile[] = [
  { key: "airtime", label: "Airtime", icon: "airtime", fg: "#059669", bg: () => C.greenBg, route: "Airtime" },
  { key: "data", label: "Data", icon: "data", fg: "#0284c7", bg: () => C.skyBg, route: "Data" },
  { key: "electricity", label: "Electricity", icon: "electricity", fg: "#f59e0b", bg: () => C.amberBg },
  { key: "cable", label: "Cable TV", icon: "cable", fg: "#7c3aed", bg: () => C.violetBg },
  { key: "pins", label: "Recharge", icon: "pins", fg: "#ec4899", bg: () => C.pinkBg },
  { key: "datapin", label: "Data Pin", icon: "datapin", fg: "#3a4096", bg: () => C.arewa50 },
  { key: "a2c", label: "Airtime Swap", icon: "a2c", fg: "#f97316", bg: () => C.orangeBg },
  { key: "more", label: "More", icon: "more", fg: "#0d9488", bg: () => C.tealBg, route: "Services" },
];

export function ServiceGrid({ tiles = SERVICE_TILES }: { tiles?: Tile[] }) {
  const nav = useNavigation<any>();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 20 }}>
      {tiles.map((t) => (
        <Pressable key={t.key} style={({ pressed }) => [{ width: "25%", alignItems: "center", paddingHorizontal: 4 }, pressed && { transform: [{ scale: 0.95 }] }]}
          onPress={() => (t.route ? nav.navigate(t.route) : toast(`${t.label}: coming soon`))}>
          <View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: t.bg(), alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(0,0,0,0.03)" }}>
            <Icon name={t.icon} size={22} color={darkOn() && t.fg === "#3a4096" ? C.arewa600 : t.fg} />
          </View>
          <T w="bold" style={{ fontSize: 9.5, lineHeight: 12, marginTop: 8, textAlign: "center", color: C.muted, letterSpacing: 0.9, textTransform: "uppercase" }}>{t.label}</T>
        </Pressable>
      ))}
    </View>
  );
}

/** Website components/app/BalanceCard.tsx */
function BalanceCard() {
  const nav = useNavigation<any>();
  const { me } = useAuth();
  const [hide, setHide] = useState(false);
  useEffect(() => { SecureStore.getItemAsync("aw_hide_bal").then((v) => setHide(v === "1")).catch(() => {}); }, []);
  const toggle = () => setHide((h) => { SecureStore.setItemAsync("aw_hide_bal", h ? "0" : "1").catch(() => {}); return !h; });
  const actions = [
    { label: "ADD MONEY", icon: "credit-card" as const, route: "Fund" },
    { label: "BUY DATA", icon: "wifi" as const, route: "Data" },
    { label: "BUY AIRTIME", icon: "smartphone" as const, route: "Airtime" },
  ];
  return (
    <View style={[{ backgroundColor: C.primary, borderRadius: 28, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 24, overflow: "hidden" }, shadow(12, "#1d1d55")]}>
      <View style={{ position: "absolute", right: -56, top: -64, width: 192, height: 192, borderRadius: 96, backgroundColor: "rgba(255,255,255,0.06)" }} />
      <View style={{ position: "absolute", left: -48, bottom: -80, width: 176, height: 176, borderRadius: 88, backgroundColor: "rgba(255,255,255,0.05)" }} />
      <T w="bold" style={{ color: "rgba(221,224,246,0.8)", fontSize: 11, letterSpacing: 2.4, textAlign: "center" }}>AVAILABLE BALANCE</T>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8 }}>
        <T w="extrabold" style={{ color: "#fff", fontSize: 34, letterSpacing: -0.6 }}>{hide ? "₦ ••••••" : naira(me?.user.balance)}</T>
        <Pressable onPress={toggle} hitSlop={10} style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" }} accessibilityLabel={hide ? "Show balance" : "Hide balance"}>
          <Feather name={hide ? "eye" : "eye-off"} size={18} color="rgba(221,224,246,0.8)" />
        </Pressable>
      </View>
      <Pressable onPress={() => nav.navigate("Referral")} style={{ alignSelf: "center", marginTop: 12, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 }}>
        <Icon name="sparkles" size={12} color={C.gold300} />
        <T w="extrabold" style={{ color: C.gold300, fontSize: 11, letterSpacing: 0.9 }}>+{naira(me?.user.referralBonus)} BONUS</T>
      </Pressable>
      <View style={{ height: 1, backgroundColor: "rgba(255,255,255,0.1)", marginTop: 20, marginBottom: 20 }} />
      <View style={{ flexDirection: "row" }}>
        {actions.map((a) => (
          <Pressable key={a.route} onPress={() => nav.navigate(a.route)} style={({ pressed }) => [{ flex: 1, alignItems: "center", gap: 8 }, pressed && { transform: [{ scale: 0.95 }] }]}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }}>
              <Feather name={a.icon} size={21} color="#fff" />
            </View>
            <T w="extrabold" style={{ color: "#fff", fontSize: 10.5, letterSpacing: 0.9 }}>{a.label}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function HomeScreen() {
  const nav = useNavigation<any>();
  const { me, meError, refreshMe } = useAuth();
  const [recent, setRecent] = useState<Tx[] | null>(null);
  const [err, setErr] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [, r] = await Promise.all([refreshMe(), api<{ transactions: Tx[] }>("/api/transactions?limit=5")]);
    if (r.ok) { setRecent(r.transactions); setErr(""); } else setErr(r.message);
  }, [refreshMe]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const first = me?.user.fullName.split(" ")[0] || "";
  return (
    <Screen gap={28} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      {!me && meError ? <Retry message={meError} onRetry={load} /> : null}
      {!me && !meError ? <Loading /> : null}
      {me ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T w="extrabold" style={{ fontSize: 22, letterSpacing: -0.4 }} numberOfLines={1}>Hi, {first}</T>
              <T style={{ color: C.muted, fontSize: 13 }}>Welcome back · Barka da zuwa</T>
            </View>
            <Pressable onPress={() => nav.navigate("Profile")} accessibilityLabel="Profile" style={[{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" }, shadow(5, "#1d1d55")]}>
              <Feather name="user" size={20} color="#fff" />
            </Pressable>
          </View>
          <BalanceCard />
          <View style={{ gap: 14 }}>
            <SectionHead title="Services" onAction={() => nav.navigate("Services")} />
            <View style={{ backgroundColor: C.card, borderRadius: 26, paddingVertical: 20, paddingHorizontal: 8, borderWidth: 1, borderColor: C.line2 }}><ServiceGrid /></View>
          </View>
          <View style={{ gap: 14 }}>
            <SectionHead title="Recent" onAction={() => nav.navigate("History")} />
            {err && !recent ? <Retry message={err} onRetry={load} /> : null}
            {!recent && !err ? <Loading /> : null}
            {recent && recent.length === 0 ? <TxEmpty /> : null}
            <View style={{ gap: 10 }}>
              {recent?.map((t) => <TxItem key={t.reference} t={t} onPress={() => nav.navigate("Receipt", { reference: t.reference })} />)}
            </View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}
