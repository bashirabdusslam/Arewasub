import React, { useCallback, useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { api, Tx } from "../api";
import { useAuth } from "../auth";
import { C, naira } from "../theme";
import { Card, Empty, Loading, Retry, Screen, SectionHead, T, TxItem, toast } from "../ui";

type Tile = { key: string; label: string; icon: keyof typeof Feather.glyphMap; fg: string; bg: string; route?: string };
const TILES: Tile[] = [
  { key: "data", label: "Buy Data", icon: "wifi", fg: C.sky, bg: C.skyBg, route: "Data" },
  { key: "airtime", label: "Airtime", icon: "smartphone", fg: C.green, bg: C.greenBg, route: "Airtime" },
  { key: "fund", label: "Fund Wallet", icon: "credit-card", fg: C.primary, bg: C.arewa50, route: "Fund" },
  { key: "tx", label: "Transactions", icon: "clock", fg: "#7c3aed", bg: "#f5f3ff", route: "TransactionsTab" },
  { key: "electricity", label: "Electricity", icon: "zap", fg: "#f59e0b", bg: "#fffbeb" },
  { key: "cable", label: "Cable TV", icon: "tv", fg: "#7c3aed", bg: "#f5f3ff" },
  { key: "exam", label: "Exam Pins", icon: "book-open", fg: "#db2777", bg: "#fdf2f8" },
  { key: "more", label: "All Services", icon: "grid", fg: "#0d9488", bg: "#f0fdfa", route: "Services" },
];

export function ServiceGrid({ tiles = TILES }: { tiles?: Tile[] }) {
  const nav = useNavigation<any>();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 18 }}>
      {tiles.map((t) => (
        <Pressable key={t.key} style={{ width: "25%", alignItems: "center" }}
          onPress={() => (t.route ? nav.navigate(t.route) : toast("Coming soon — ana kan shiryawa"))}>
          <View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
            <Feather name={t.icon} size={22} color={t.fg} />
          </View>
          <T w="bold" style={{ fontSize: 11.5, marginTop: 7, textAlign: "center" }} numberOfLines={1}>{t.label}</T>
          {!t.route ? <T w="bold" style={{ fontSize: 9, color: C.faint, letterSpacing: 0.8 }}>SOON</T> : null}
        </Pressable>
      ))}
    </View>
  );
}

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const { me } = useAuth();
  return (
    <View style={{ backgroundColor: C.primary, paddingTop: insets.top, paddingHorizontal: 16 }}>
      <View style={{ height: 60, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Image source={require("../../assets/icon.png")} style={{ width: 34, height: 34, borderRadius: 10 }} />
          <T w="extrabold" style={{ color: "#fff", fontSize: 17 }}>AREWA<T w="extrabold" style={{ color: C.gold400, fontSize: 17 }}>SUB</T></T>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable onPress={() => nav.navigate("Fund")} style={pill}>
            <Feather name="credit-card" size={14} color="#fff" />
            <T w="bold" style={{ color: "#fff", fontSize: 13 }}>{"₦" + Math.floor(me?.user.balance || 0).toLocaleString("en-NG")}</T>
          </Pressable>
          <Pressable onPress={() => nav.navigate("Notifications")} style={[pill, { width: 36, paddingHorizontal: 0, justifyContent: "center" }]}>
            <Feather name="bell" size={16} color="#fff" />
            {me?.settings.announcement ? <View style={{ position: "absolute", top: 7, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: C.gold400 }} /> : null}
          </Pressable>
        </View>
      </View>
    </View>
  );
}
const pill = { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, height: 36, borderRadius: 18, paddingHorizontal: 12, backgroundColor: "rgba(255,255,255,0.12)" };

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
    <View style={{ backgroundColor: C.primary, borderRadius: 28, padding: 22, overflow: "hidden" }}>
      <View style={{ position: "absolute", right: -50, top: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: "rgba(255,255,255,0.06)" }} />
      <View style={{ position: "absolute", left: -50, bottom: -80, width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(255,255,255,0.05)" }} />
      <T w="bold" style={{ color: "rgba(221,224,246,0.85)", fontSize: 11, letterSpacing: 2.6, textAlign: "center" }}>AVAILABLE BALANCE</T>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8 }}>
        <T w="extrabold" style={{ color: "#fff", fontSize: 32 }}>{hide ? "₦ ••••••" : naira(me?.user.balance)}</T>
        <Pressable onPress={toggle} hitSlop={10}><Feather name={hide ? "eye" : "eye-off"} size={18} color="rgba(221,224,246,0.85)" /></Pressable>
      </View>
      <Pressable onPress={() => nav.navigate("Referral")} style={{ alignSelf: "center", marginTop: 12, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 }}>
        <Feather name="star" size={12} color={C.gold300} />
        <T w="extrabold" style={{ color: C.gold300, fontSize: 11, letterSpacing: 1 }}>+{naira(me?.user.referralBonus)} BONUS</T>
      </Pressable>
      <View style={{ height: 1, backgroundColor: "rgba(255,255,255,0.1)", marginVertical: 18 }} />
      <View style={{ flexDirection: "row" }}>
        {actions.map((a) => (
          <Pressable key={a.route} onPress={() => nav.navigate(a.route)} style={{ flex: 1, alignItems: "center", gap: 8 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }}>
              <Feather name={a.icon} size={21} color="#fff" />
            </View>
            <T w="extrabold" style={{ color: "#fff", fontSize: 10.5, letterSpacing: 0.8 }}>{a.label}</T>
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
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <AppHeader />
      {me?.settings.announcement ? (
        <Pressable onPress={() => nav.navigate("Notifications")} style={{ flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: C.gold100, paddingHorizontal: 16, paddingVertical: 9 }}>
          <Feather name="volume-2" size={15} color={C.gold700} />
          <T w="medium" style={{ flex: 1, fontSize: 13 }} numberOfLines={1}>{me.settings.announcement}</T>
        </Pressable>
      ) : null}
      <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
        {!me && meError ? <Retry message={meError} onRetry={load} /> : null}
        {!me && !meError ? <Loading /> : null}
        {me ? (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 }}>
              <View style={{ flex: 1 }}>
                <T w="extrabold" style={{ fontSize: 22 }} numberOfLines={1}>Hi, {first}</T>
                <T style={{ color: C.muted, fontSize: 13 }}>Welcome back · Barka da zuwa</T>
              </View>
              <Pressable onPress={() => nav.navigate("ProfileTab")} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" }}>
                <Feather name="user" size={20} color="#fff" />
              </Pressable>
            </View>
            <BalanceCard />
            <SectionHead title="Services" action="See all" onAction={() => nav.navigate("Services")} />
            <Card style={{ paddingVertical: 20, paddingHorizontal: 6 }}><ServiceGrid /></Card>
            <SectionHead title="Recent" action="See all" onAction={() => nav.navigate("TransactionsTab")} />
            {err && !recent ? <Retry message={err} onRetry={load} /> : null}
            {!recent && !err ? <Loading /> : null}
            {recent && recent.length === 0 ? <Empty title="No transactions yet." sub="Fund your wallet to get started." /> : null}
            {recent?.map((t) => <TxItem key={t.reference} t={t} onPress={() => nav.navigate("Receipt", { reference: t.reference })} />)}
          </>
        ) : null}
      </Screen>
    </View>
  );
}
