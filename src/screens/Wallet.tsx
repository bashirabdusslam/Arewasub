import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, Share, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { api, Tx, TxDetail, VirtualAccount } from "../api";
import { useAuth } from "../auth";
import { C, F, NETWORKS, STATUS, TX_LABEL, fmtDate, naira } from "../theme";
import { Btn, Card, Empty, ErrorBox, Loading, NetBadge, Retry, Screen, SectionHead, T, TxItem, copy } from "../ui";

export function FundScreen() {
  const [data, setData] = useState<{ accounts: VirtualAccount[]; error: string | null; charge: string } | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [gen, setGen] = useState(false);
  const [genErr, setGenErr] = useState("");
  const { refreshMe } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoadErr("");
    const r = await api<{ accounts: VirtualAccount[]; error: string | null; charge: string }>("/api/wallet/account", { timeoutMs: 40000 });
    if (!r.ok) return setLoadErr(r.message);
    setData(r);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function generate() {
    setGen(true); setGenErr("");
    const r = await api<{ accounts: VirtualAccount[] }>("/api/wallet/account", { body: {}, timeoutMs: 40000 });
    setGen(false);
    if (!r.ok) return setGenErr(r.message);
    setData((d) => ({ accounts: r.accounts, error: null, charge: d?.charge || "" }));
  }

  const charge = data?.charge || "";
  return (
    <Screen refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await Promise.all([load(), refreshMe()]); setRefreshing(false); }}>
      <View style={{ flexDirection: "row", gap: 12, backgroundColor: C.arewa50, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.arewa100 }}>
        <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}><Feather name="zap" size={20} color={C.primary} /></View>
        <View style={{ flex: 1 }}>
          <T w="extrabold" style={{ fontSize: 13, letterSpacing: 0.6, color: "#25256a" }}>INSTANT FUNDING</T>
          <T style={{ fontSize: 12.5, color: C.arewa600, marginTop: 2 }}>Transfer to any account below and your wallet is credited automatically.</T>
        </View>
      </View>
      {loadErr && !data ? <Retry message={loadErr} onRetry={load} /> : null}
      {!data && !loadErr ? <Loading label="Getting your account number…" /> : null}
      {data && data.accounts.length ? data.accounts.map((a) => (
        <Card key={a.account_number} style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: "#f8fafc", borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" }}><Feather name="home" size={19} color={C.muted} /></View>
            <View style={{ flex: 1 }}>
              <T w="extrabold" style={{ fontSize: 14, letterSpacing: 0.5 }} numberOfLines={1}>{a.bank_name.toUpperCase()}</T>
              <T w="bold" style={{ fontSize: 10.5, color: C.faint, letterSpacing: 0.8 }}>CHARGE: {charge || "NONE"}</T>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#d1fae5", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#10b981" }} />
              <T w="extrabold" style={{ fontSize: 10, color: "#047857" }}>ON</T>
            </View>
          </View>
          <View style={{ backgroundColor: "#f8fafc", borderRadius: 18, padding: 14 }}>
            <T w="extrabold" style={{ fontSize: 10, letterSpacing: 1.6, color: C.faint }}>ACCOUNT NUMBER</T>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
              <T w="extrabold" style={{ fontSize: 26, letterSpacing: 1 }}>{a.account_number}</T>
              <Pressable onPress={() => copy(a.account_number, "Account number copied")} style={{ flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: C.primary, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 }}>
                <Feather name="copy" size={14} color="#fff" /><T w="bold" style={{ color: "#fff", fontSize: 12.5 }}>Copy</T>
              </Pressable>
            </View>
            <T style={{ fontSize: 12, color: C.muted, marginTop: 2 }} numberOfLines={1}>{a.account_name}</T>
          </View>
        </Card>
      )) : null}
      {data && !data.accounts.length ? (
        <Card style={{ gap: 12 }}>
          <T style={{ color: "#475569" }}>{data.error || "Your funding account is not ready yet."}</T>
          <ErrorBox message={genErr} />
          <Btn title={gen ? "Generating…" : "Generate my account number"} variant="gold" onPress={generate} loading={gen} />
        </Card>
      ) : null}
      <SectionHead title="How it works" />
      <Card style={{ gap: 12 }}>
        {["Open your bank app (any bank, OPay, PalmPay, Moniepoint…).", "Send money to the account number above.", "Your wallet is credited automatically, usually in under 2 minutes."].map((t, i) => (
          <View key={i} style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.arewa50, alignItems: "center", justifyContent: "center" }}><T w="extrabold" style={{ fontSize: 12, color: C.primary }}>{i + 1}</T></View>
            <T style={{ flex: 1, fontSize: 13.5, color: "#475569" }}>{t}</T>
          </View>
        ))}
        <View style={{ borderTopWidth: 1, borderTopColor: "#f1f5f9", paddingTop: 10 }}>
          <T style={{ fontSize: 12.5, color: C.muted }}>{charge ? `A funding charge of ${charge} applies to each transfer.` : "No funding charge."} Not credited after 15 minutes? Contact support with your bank receipt.</T>
        </View>
      </Card>
    </Screen>
  );
}

const CHIPS: { label: string; type?: string; dir?: string }[] = [
  { label: "All" }, { label: "Money In", dir: "credit" }, { label: "Money Out", dir: "debit" },
  { label: "Airtime", type: "airtime" }, { label: "Data", type: "data" }, { label: "Cashback/Bonus", type: "bonus_withdraw" },
];

export function TransactionsScreen() {
  const nav = useNavigation<any>();
  const [chip, setChip] = useState(0);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<Tx[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPage = useCallback(async (p: number) => {
    const c = CHIPS[chip];
    const sp = new URLSearchParams({ page: String(p) });
    if (c.type) sp.set("type", c.type);
    if (c.dir) sp.set("dir", c.dir);
    if (query) sp.set("q", query);
    setBusy(true);
    const r = await api<{ transactions: Tx[]; hasMore: boolean; page: number }>(`/api/transactions?${sp.toString()}`);
    setBusy(false);
    if (!r.ok) { setErr(r.message); return; }
    setErr("");
    setRows((old) => (p === 1 ? r.transactions : [...(old || []), ...r.transactions]));
    setHasMore(r.hasMore); setPage(p);
  }, [chip, query]);

  useFocusEffect(useCallback(() => { fetchPage(1); }, [fetchPage]));

  const head = (
    <View style={{ gap: 12, marginBottom: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 }}>
        <Feather name="search" size={18} color={C.faint} />
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => setQuery(q.trim())} returnKeyType="search" placeholder="Search transactions…" placeholderTextColor={C.faint}
          style={{ flex: 1, height: 50, fontFamily: F.medium, fontSize: 15, color: C.ink }} />
        {q ? <Pressable onPress={() => { setQ(""); setQuery(""); }} hitSlop={10}><Feather name="x" size={18} color={C.faint} /></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {CHIPS.map((c, i) => (
          <Pressable key={c.label} onPress={() => setChip(i)} style={{ height: 40, paddingHorizontal: 16, borderRadius: 12, justifyContent: "center", backgroundColor: chip === i ? "#0f172a" : "#fff", borderWidth: 1, borderColor: chip === i ? "#0f172a" : C.line }}>
            <T w="bold" style={{ fontSize: 13, color: chip === i ? "#fff" : "#475569" }}>{c.label}</T>
          </Pressable>
        ))}
      </ScrollView>
      {err ? <Retry message={err} onRetry={() => fetchPage(1)} /> : null}
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={rows || []}
      keyExtractor={(t) => t.reference}
      ListHeaderComponent={head}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      renderItem={({ item }) => <TxItem t={item} onPress={() => nav.navigate("Receipt", { reference: item.reference })} />}
      ListEmptyComponent={!rows ? (err ? undefined : <Loading />) : <Empty title="No transactions match your filters." />}
      ListFooterComponent={hasMore ? <Btn title="Load more" variant="light" loading={busy} onPress={() => fetchPage(page + 1)} style={{ marginTop: 14 }} /> : undefined}
      refreshControl={<RefreshControl refreshing={refreshing} colors={[C.primary]} onRefresh={async () => { setRefreshing(true); await fetchPage(1); setRefreshing(false); }} />}
    />
  );
}

export function ReceiptScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const reference: string = route.params?.reference;
  const { refreshMe } = useAuth();
  const [t, setT] = useState<TxDetail | null>(null);
  const [err, setErr] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkMsg, setCheckMsg] = useState("");

  const load = useCallback(async () => {
    setErr("");
    const r = await api<{ transaction: TxDetail }>(`/api/transactions/${encodeURIComponent(reference)}`);
    if (!r.ok) return setErr(r.message);
    setT(r.transaction);
  }, [reference]);
  useEffect(() => { load(); }, [load]);

  async function check() {
    setChecking(true); setCheckMsg("");
    const r = await api<{ status: string; message: string }>("/api/transactions/requery", { body: { reference }, timeoutMs: 40000 });
    setChecking(false);
    setCheckMsg(r.message || "");
    await load();
    refreshMe();
  }

  if (err && !t) return <Screen><Retry message={err} onRetry={load} /></Screen>;
  if (!t) return <Screen><Loading /></Screen>;

  const st = STATUS[t.status] || { title: t.status, color: C.muted, bg: "#f1f5f9", label: t.status };
  const net = t.networkId ? NETWORKS[t.networkId]?.name : null;
  const headline = t.type === "data" ? `${net ?? ""} ${t.planName ?? "Data"}`.trim()
    : t.type === "airtime" ? `${net ?? ""} ₦${Number(t.faceValue || 0).toLocaleString()} Airtime`.trim()
    : TX_LABEL[t.type] || t.type;
  const rows: [string, string | null | undefined][] = [
    ["Service", TX_LABEL[t.type] || t.type],
    ["Network", net],
    ["Data plan", t.type === "data" ? t.planName : null],
    ["Validity", t.type === "data" ? t.validity : null],
    ["Recipient", t.phone],
    ["Airtime value", t.type === "airtime" && t.faceValue ? naira(t.faceValue) : null],
    ["Amount received", t.type === "funding" && t.faceValue ? naira(t.faceValue) : null],
    ["Amount paid", naira(t.amount)],
    ["Fee", t.fee ? naira(t.fee) : null],
    ["Balance before", t.balanceBefore != null ? naira(t.balanceBefore) : null],
    ["Balance after", t.balanceAfter != null ? naira(t.balanceAfter) : null],
    ["Date & time", fmtDate(t.createdAt)],
  ];
  const shareText = ["AREWASUB RECEIPT", st.title, headline, t.phone ? `Recipient: ${t.phone}` : "", `Amount: ${naira(t.amount)}`, `Date: ${fmtDate(t.createdAt)}`, `Ref: ${t.reference}`].filter(Boolean).join("\n");
  const icon = t.status === "success" ? "check-circle" : t.status === "pending" ? "clock" : t.status === "refunded" ? "rotate-ccw" : "x-circle";

  return (
    <Screen onRefresh={load}>
      <View style={{ backgroundColor: "#fff", borderRadius: 26, overflow: "hidden", borderWidth: 1, borderColor: "#eef2f6" }}>
        <View style={{ backgroundColor: C.primary, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 52, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <T w="extrabold" style={{ color: "#fff", fontSize: 18 }}>AREWASUB<T w="extrabold" style={{ color: C.gold400, fontSize: 18 }}>.</T></T>
          <View style={{ backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 }}><T w="semibold" style={{ color: "#fde68a", fontSize: 11, letterSpacing: 2 }}>RECEIPT</T></View>
        </View>
        <View style={{ alignItems: "center", marginTop: -40, paddingHorizontal: 20 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: st.bg, borderWidth: 6, borderColor: "#fff", alignItems: "center", justifyContent: "center" }}>
            <Feather name={icon as any} size={40} color={st.color} />
          </View>
          <T w="bold" style={{ marginTop: 10 }}>{st.title}</T>
          <T w="extrabold" style={{ fontSize: 34, marginTop: 10, color: t.direction === "credit" ? C.green : C.ink }}>{t.direction === "credit" ? "+" : ""}{naira(t.amount)}</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
            {t.networkId ? <NetBadge id={t.networkId} size={30} /> : null}
            <T w="semibold" style={{ color: "#25256a" }}>{headline.replace(net ?? "@@", "").trim() || headline}</T>
          </View>
          {t.phone ? <T style={{ color: C.arewa600, marginTop: 4 }}>to <T w="bold">{t.phone}</T></T> : null}
        </View>
        <View style={{ borderTopWidth: 2, borderStyle: "dashed", borderColor: "#e2e8f0", marginHorizontal: 18, marginVertical: 18 }} />
        <View style={{ paddingHorizontal: 22, gap: 11 }}>
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
              <T style={{ color: C.muted, fontSize: 13.5 }}>{k}</T>
              <T w="semibold" style={{ fontSize: 13.5, flexShrink: 1, textAlign: "right" }}>{v}</T>
            </View>
          ))}
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T style={{ color: C.muted, fontSize: 13.5 }}>Status</T>
            <View style={{ backgroundColor: st.bg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 2 }}><T w="bold" style={{ color: st.color, fontSize: 12, textTransform: "capitalize" }}>{t.status}</T></View>
          </View>
        </View>
        <Pressable onPress={() => copy(t.reference, "Reference copied")} style={{ margin: 18, backgroundColor: "#f8fafc", borderRadius: 16, padding: 14, flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <T style={{ fontSize: 11, color: C.muted, letterSpacing: 1 }}>REFERENCE</T>
            <T w="semibold" style={{ fontSize: 13.5 }} numberOfLines={1}>{t.reference}</T>
          </View>
          <Feather name="copy" size={18} color={C.primary} />
        </Pressable>
        <View style={{ backgroundColor: "rgba(238,240,251,0.6)", paddingVertical: 14, paddingHorizontal: 20, alignItems: "center" }}>
          <T style={{ fontSize: 12, color: C.arewa600, textAlign: "center" }}>Thank you for choosing <T w="bold" style={{ fontSize: 12, color: C.arewa600 }}>AREWASUB</T> — fast data, airtime & bills.</T>
          <T style={{ fontSize: 11, color: "#6b72cc", marginTop: 2 }}>Support: WhatsApp 0815 542 9652</T>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Btn title="Share" icon="share-2" variant="light" style={{ flex: 1 }} onPress={() => Share.share({ message: shareText })} />
        <Btn title="WhatsApp" icon="message-circle" variant="light" style={{ flex: 1 }} onPress={() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(shareText)}`)} />
      </View>
      {t.status === "pending" ? (
        <View style={{ gap: 8 }}>
          <Btn title={checking ? "Checking…" : "Check status"} variant="gold" icon="refresh-cw" loading={checking} onPress={check} />
          {checkMsg ? <T style={{ textAlign: "center", color: C.arewa600, fontSize: 12.5 }}>{checkMsg}</T> : null}
        </View>
      ) : null}
      {t.status === "refunded" ? <T style={{ textAlign: "center", color: C.muted, fontSize: 13 }}>This purchase did not go through, so the money was returned to your wallet.</T> : null}
      {t.type === "data" || t.type === "airtime" ? <Btn title="Buy again" onPress={() => nav.navigate(t.type === "airtime" ? "Airtime" : "Data")} /> : null}
    </Screen>
  );
}
