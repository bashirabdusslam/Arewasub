import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, Share, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { api, Tx, TxDetail, VirtualAccount } from "../api";
import { useAuth } from "../auth";
import { expectExternal, useAllowScreenshotsHere } from "../applock";
import { C, F, NETWORKS, TX_LABEL, darkOn, fmtDate, naira, statusOf } from "../theme";
import { Btn, CopyPill, ErrorBox, Loading, PageCard, PageTitle, Retry, Screen, SectionHead, Sheet, T, TxEmpty, TxItem, copy, shadow } from "../ui";

/** Website /dashboard/fund + VirtualAccountCard */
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
  const tints = [C.card, darkOn() ? "rgba(16,185,129,0.08)" : "rgba(236,253,245,0.6)", darkOn() ? "rgba(14,165,233,0.08)" : "rgba(240,249,255,0.6)"];
  return (
    <Screen gap={24} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await Promise.all([load(), refreshMe()]); setRefreshing(false); }}>
      <PageTitle title="Fund Wallet" sub="Add money by bank transfer" />
      <View style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", gap: 12, backgroundColor: C.arewa50, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.arewa100 }}>
          <View style={[{ width: 44, height: 44, borderRadius: 16, backgroundColor: C.card, alignItems: "center", justifyContent: "center" }, shadow(2)]}><Feather name="zap" size={20} color={C.accent} /></View>
          <View style={{ flex: 1 }}>
            <T w="extrabold" style={{ fontSize: 13, letterSpacing: 0.6, color: darkOn() ? C.accent : "#25256a" }}>INSTANT FUNDING</T>
            <T style={{ fontSize: 12.5, color: darkOn() ? C.body : "rgba(45,45,127,0.8)", marginTop: 2, lineHeight: 17 }}>Transfer to any account below and your wallet is credited automatically.</T>
          </View>
        </View>
        {loadErr && !data ? <Retry message={loadErr} onRetry={load} /> : null}
        {!data && !loadErr ? <Loading label="Getting your account number…" /> : null}
        {data && data.accounts.length ? data.accounts.map((a, i) => (
          <View key={a.account_number} style={{ backgroundColor: tints[i % 3], borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line2 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: C.card, borderWidth: 1, borderColor: C.line2, alignItems: "center", justifyContent: "center" }}><Feather name="home" size={20} color={C.muted} /></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T w="extrabold" style={{ fontSize: 14, letterSpacing: 0.5 }} numberOfLines={1}>{a.bank_name.toUpperCase()}</T>
                <T w="bold" style={{ fontSize: 10.5, color: C.faint, letterSpacing: 0.9 }}>CHARGE: {(charge || "None").toUpperCase()}</T>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: darkOn() ? C.greenBg : "#d1fae5", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#10b981" }} />
                <T w="extrabold" style={{ fontSize: 10, color: C.greenDeep }}>ON</T>
              </View>
            </View>
            <View style={{ marginTop: 14, backgroundColor: C.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.line2 }}>
              <T w="extrabold" style={{ fontSize: 10, letterSpacing: 1.6, color: C.faint }}>ACCOUNT NUMBER</T>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 4 }}>
                <T w="extrabold" style={{ fontSize: 24, letterSpacing: 0.6 }}>{a.account_number}</T>
                <CopyPill text={a.account_number} />
              </View>
              <T style={{ fontSize: 12, color: C.muted, marginTop: 2 }} numberOfLines={1}>{a.account_name}</T>
            </View>
          </View>
        )) : null}
        {data && !data.accounts.length ? (
          <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, gap: 12, borderWidth: 1, borderColor: C.line2 }}>
            <T style={{ color: C.body, fontSize: 14 }}>{data.error || "Your funding account is not ready yet."}</T>
            <ErrorBox message={genErr} />
            <Btn title={gen ? "Generating…" : "Generate my account number"} variant="gold" onPress={generate} loading={gen} />
          </View>
        ) : null}
      </View>
      <View style={{ gap: 14 }}>
        <SectionHead title="How it works" />
        <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, gap: 10, borderWidth: 1, borderColor: C.line2 }}>
          {["Open your bank app (any bank, OPay, PalmPay, Moniepoint…).", "Send money to the account number above.", "Your wallet is credited automatically, usually in under 2 minutes."].map((t, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.arewa50, alignItems: "center", justifyContent: "center" }}><T w="extrabold" style={{ fontSize: 12, color: C.accent }}>{i + 1}</T></View>
              <T style={{ flex: 1, fontSize: 13.5, color: C.body, lineHeight: 20 }}>{t}</T>
            </View>
          ))}
          <View style={{ borderTopWidth: 1, borderTopColor: C.divider, paddingTop: 10 }}>
            <T style={{ fontSize: 12.5, color: C.muted, lineHeight: 18 }}>{charge ? `A funding charge of ${charge} applies to each transfer.` : "No funding charge."} Not credited after 15 minutes? Contact support with your bank receipt.</T>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const CHIPS: { label: string; type?: string; dir?: string }[] = [
  { label: "All" }, { label: "Money In", dir: "credit" }, { label: "Money Out", dir: "debit" },
  { label: "Airtime", type: "airtime" }, { label: "Data", type: "data" }, { label: "Cashback/Bonus", type: "bonus_withdraw" },
];
const STATUS_OPTS = [["", "All status"], ["success", "Completed"], ["pending", "Pending"], ["failed", "Failed"], ["refunded", "Refunded"]];
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Website HistoryFilters sheet: status + date range */
function FilterSheet({ open, onClose, value, onApply }: {
  open: boolean; onClose: () => void; value: { status: string; from: string; to: string }; onApply: (v: { status: string; from: string; to: string }) => void;
}) {
  const [st, setSt] = useState(value.status);
  const [from, setFrom] = useState(value.from);
  const [to, setTo] = useState(value.to);
  const [err, setErr] = useState("");
  useEffect(() => { if (open) { setSt(value.status); setFrom(value.from); setTo(value.to); setErr(""); } }, [open, value]);
  const dateInput = (v: string, set: (x: string) => void) => (
    <TextInput value={v} onChangeText={(x) => {
      const d = x.replace(/[^\d]/g, "").slice(0, 8);
      set(d.length > 6 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4)}` : d);
    }} placeholder="YYYY-MM-DD" placeholderTextColor={C.faint} keyboardType="number-pad" maxLength={10}
      style={{ height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: darkOn() ? "#11142a" : "#fff", paddingHorizontal: 16, fontFamily: F.medium, fontSize: 15, color: C.ink }} />
  );
  return (
    <Sheet open={open} onClose={onClose}>
      <T w="extrabold" style={{ fontSize: 18 }}>Filter transactions</T>
      <T w="medium" style={{ fontSize: 13, color: C.body, marginTop: 16, marginBottom: 8 }}>Status</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {STATUS_OPTS.map(([k, label]) => (
          <Pressable key={k} onPress={() => setSt(k)} style={{ height: 40, paddingHorizontal: 14, borderRadius: 12, justifyContent: "center", backgroundColor: st === k ? C.chipOn : C.card, borderWidth: 1, borderColor: st === k ? C.chipOn : C.line }}>
            <T w="bold" style={{ fontSize: 13, color: st === k ? "#fff" : C.body }}>{label}</T>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 12, marginTop: 14 }}>
        <View style={{ flex: 1 }}><T w="medium" style={{ fontSize: 13, color: C.body, marginBottom: 8 }}>From</T>{dateInput(from, setFrom)}</View>
        <View style={{ flex: 1 }}><T w="medium" style={{ fontSize: 13, color: C.body, marginBottom: 8 }}>To</T>{dateInput(to, setTo)}</View>
      </View>
      {err ? <View style={{ marginTop: 12 }}><ErrorBox message={err} /></View> : null}
      <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
        <Btn title="Clear" variant="ghost" style={{ flex: 1, height: 48, borderRadius: 12 }} onPress={() => { onApply({ status: "", from: "", to: "" }); onClose(); }} />
        <Btn title="Apply" style={{ flex: 1, height: 48, borderRadius: 12 }} onPress={() => {
          if ((from && !isDate(from)) || (to && !isDate(to))) return setErr("Dates must look like 2026-12-08");
          onApply({ status: st, from, to }); onClose();
        }} />
      </View>
    </Sheet>
  );
}

/** Website /dashboard/transactions */
export function TransactionsScreen() {
  const nav = useNavigation<any>();
  const [chip, setChip] = useState(0);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [filt, setFilt] = useState({ status: "", from: "", to: "" });
  const [fOpen, setFOpen] = useState(false);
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
    if (filt.status) sp.set("status", filt.status);
    if (filt.from) sp.set("from", filt.from);
    if (filt.to) sp.set("to", filt.to);
    setBusy(true);
    const r = await api<{ transactions: Tx[]; hasMore: boolean; page: number }>(`/api/transactions?${sp.toString()}`);
    setBusy(false);
    if (!r.ok) { setErr(r.message); return; }
    setErr("");
    setRows((old) => (p === 1 ? r.transactions : [...(old || []), ...r.transactions]));
    setHasMore(r.hasMore); setPage(p);
  }, [chip, query, filt]);

  useFocusEffect(useCallback(() => { fetchPage(1); }, [fetchPage]));
  const nFilters = [filt.status, filt.from, filt.to].filter(Boolean).length;

  const head = (
    <View style={{ gap: 16, marginBottom: 16 }}>
      <PageCard icon={<Feather name="file-text" size={21} color="#fff" />} title="Transaction History" sub="All your transactions at a glance"
        right={
          <Pressable onPress={() => setFOpen(true)} accessibilityLabel="Filters" style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" }}>
            <Feather name="sliders" size={17} color="#fff" />
            {nFilters ? <View style={{ position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold400, alignItems: "center", justifyContent: "center" }}><T w="extrabold" style={{ fontSize: 10, color: "#12123a" }}>{nFilters}</T></View> : null}
          </Pressable>
        } />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16 }}>
        <Feather name="search" size={18} color={C.faint} />
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => setQuery(q.trim())} returnKeyType="search" placeholder="Search transactions…" placeholderTextColor={C.faint}
          style={{ flex: 1, height: 52, fontFamily: F.regular, fontSize: 15, color: C.ink }} />
        {q ? <Pressable onPress={() => { setQ(""); setQuery(""); }} hitSlop={10}><Feather name="x" size={18} color={C.faint} /></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -16 }} contentInset={{ left: 16 }}>
        <View style={{ width: 8 }} />
        {CHIPS.map((c, i) => (
          <Pressable key={c.label} onPress={() => setChip(i)} style={{ height: 40, paddingHorizontal: 16, borderRadius: 12, justifyContent: "center", backgroundColor: chip === i ? C.chipOn : C.card, borderWidth: 1, borderColor: chip === i ? C.chipOn : C.line }}>
            <T w="bold" style={{ fontSize: 13, color: chip === i ? "#fff" : C.body }}>{c.label}</T>
          </Pressable>
        ))}
        <View style={{ width: 8 }} />
      </ScrollView>
      {err ? <Retry message={err} onRetry={() => fetchPage(1)} /> : null}
    </View>
  );

  return (
    <>
      <FlatList
        style={{ flex: 1, backgroundColor: C.bg }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 36 }}
        data={rows || []}
        keyExtractor={(t) => t.reference}
        ListHeaderComponent={head}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => <TxItem t={item} onPress={() => nav.navigate("Receipt", { reference: item.reference })} />}
        ListEmptyComponent={!rows ? (err ? undefined : <Loading />) : <TxEmpty text={chip || query || nFilters ? "No transactions match your filters." : "No transactions yet."} />}
        ListFooterComponent={hasMore ? (
          <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 16 }}>
            <Btn title="Load more" variant="ghost" loading={busy} onPress={() => fetchPage(page + 1)} style={{ height: 44, paddingHorizontal: 28, borderRadius: 12 }} />
          </View>
        ) : undefined}
        refreshControl={<RefreshControl refreshing={refreshing} colors={[C.primary]} onRefresh={async () => { setRefreshing(true); await fetchPage(1); setRefreshing(false); }} />}
      />
      <FilterSheet open={fOpen} onClose={() => setFOpen(false)} value={filt} onApply={setFilt} />
    </>
  );
}

/** Website /dashboard/transactions/[ref] receipt */
export function ReceiptScreen() {
  const nav = useNavigation<any>();
  useAllowScreenshotsHere(); // receipts can be screenshotted even with "Hide in recent apps" on
  const route = useRoute<any>();
  const reference: string = route.params?.reference;
  const { me, refreshMe } = useAuth();
  const [t, setT] = useState<TxDetail | null>(null);
  const [err, setErr] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkMsg, setCheckMsg] = useState("");

  const load = useCallback(async () => {
    setErr("");
    if (!reference) return;
    const r = await api<{ transaction: TxDetail }>(`/api/transactions/${encodeURIComponent(reference)}`);
    if (!r.ok) return setErr(r.message);
    setT(r.transaction);
  }, [reference]);
  useEffect(() => { setT(null); setCheckMsg(""); load(); }, [load]);

  async function check() {
    setChecking(true); setCheckMsg("");
    const r = await api<{ status: string; message: string }>("/api/transactions/requery", { body: { reference }, timeoutMs: 40000 });
    setChecking(false);
    setCheckMsg(r.message || "");
    await load();
    refreshMe();
  }

  const back = (
    <Pressable onPress={() => nav.navigate("History")} style={{ flexDirection: "row", alignItems: "center", gap: 6 }} hitSlop={8}>
      <Feather name="arrow-left" size={16} color={C.arewa600} />
      <T w="semibold" style={{ fontSize: 14, color: C.arewa600 }}>All transactions</T>
    </Pressable>
  );
  if (err && !t) return <Screen>{back}<Retry message={err} onRetry={load} /></Screen>;
  if (!t) return <Screen>{back}<Loading /></Screen>;

  const st = statusOf(t.status);
  const net = t.networkId ? NETWORKS[t.networkId] : null;
  const headline = t.type === "data" ? `${net?.name ?? ""} ${t.planName ?? "Data"}`.trim()
    : t.type === "airtime" ? `${net?.name ?? ""} ₦${Number(t.faceValue || 0).toLocaleString()} Airtime`.trim()
    : TX_LABEL[t.type] || t.type;
  const rows: [string, string | null | undefined][] = [
    ["Service", TX_LABEL[t.type] || t.type],
    ["Network", net?.name],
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
  const headIcon = t.type === "data" ? "wifi" : t.type === "airtime" ? "smartphone" : t.direction === "credit" ? "arrow-down-left" : t.type === "funding" ? "credit-card" : "arrow-up-right";
  const wa = me?.contact.whatsapp || "2348155429652";
  const waPretty = "0" + wa.replace(/^234/, "").replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");

  return (
    <Screen onRefresh={load}>
      {back}
      <View style={[{ backgroundColor: C.card, borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: C.divider }, shadow(8)]}>
        <View style={{ backgroundColor: "#25256a", paddingHorizontal: 24, paddingTop: 24, paddingBottom: 56, overflow: "hidden" }}>
          <View style={{ position: "absolute", right: -40, top: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(255,255,255,0.05)" }} />
          <View style={{ position: "absolute", left: -24, bottom: -64, width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(251,191,36,0.1)" }} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <T w="extrabold" style={{ color: "#fff", fontSize: 18 }}>AREWASUB<T w="extrabold" style={{ color: C.gold400, fontSize: 18 }}>.</T></T>
            <View style={{ backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 }}><T w="semibold" style={{ color: "#fde68a", fontSize: 11, letterSpacing: 2 }}>RECEIPT</T></View>
          </View>
        </View>
        <View style={{ alignItems: "center", marginTop: -40, paddingHorizontal: 24 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: st.ring, borderWidth: 8, borderColor: C.card, alignItems: "center", justifyContent: "center" }}>
            <Feather name={icon as any} size={40} color={st.color} />
          </View>
          <T w="bold" style={{ marginTop: 12, fontSize: 14 }}>{st.title}</T>
          <T w="extrabold" style={{ fontSize: 36, marginTop: 14, letterSpacing: -0.6, color: t.direction === "credit" ? C.green : C.ink }}>{t.direction === "credit" ? "+" : ""}{naira(t.amount)}</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
            {net ? (
              <View style={{ backgroundColor: net.bg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}><T w="extrabold" style={{ fontSize: 11, color: net.fg }}>{net.name}</T></View>
            ) : <Feather name={headIcon as any} size={16} color={C.arewa600} />}
            <T w="semibold" style={{ fontSize: 14, color: darkOn() ? C.accent : "#25256a" }}>{headline.replace(net?.name ?? "@@", "").trim() || headline}</T>
          </View>
          {t.phone ? <T style={{ color: C.arewa600, marginTop: 4, fontSize: 14 }}>to <T w="bold" style={{ fontSize: 14, letterSpacing: 0.4, color: darkOn() ? C.ink : "#1d1d55" }}>{t.phone}</T></T> : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 20 }}>
          <View style={{ marginLeft: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: C.bg, borderWidth: 1, borderColor: C.divider }} />
          <View style={{ flex: 1, marginHorizontal: 8, borderTopWidth: 2, borderStyle: "dashed", borderColor: C.line }} />
          <View style={{ marginRight: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: C.bg, borderWidth: 1, borderColor: C.divider }} />
        </View>
        <View style={{ paddingHorizontal: 24, gap: 12 }}>
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 16 }}>
              <T style={{ color: C.muted, fontSize: 14 }}>{k}</T>
              <T w="semibold" style={{ fontSize: 14, flexShrink: 1, textAlign: "right" }}>{v}</T>
            </View>
          ))}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <T style={{ color: C.muted, fontSize: 14 }}>Status</T>
            <View style={{ backgroundColor: st.bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2 }}><T w="bold" style={{ color: st.color, fontSize: 12, textTransform: "capitalize" }}>{t.status}</T></View>
          </View>
        </View>
        <View style={{ marginHorizontal: 24, marginTop: 16, backgroundColor: C.soft, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T style={{ fontSize: 11, color: C.muted, letterSpacing: 1 }}>REFERENCE</T>
            <T w="semibold" style={{ fontSize: 14 }} numberOfLines={1}>{t.reference}</T>
          </View>
          <Pressable onPress={() => copy(t.reference, "Reference copied")} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>
            <Feather name="copy" size={14} color={C.accent} /><T w="semibold" style={{ fontSize: 12, color: C.accent }}>Copy</T>
          </Pressable>
        </View>
        <View style={{ marginTop: 20, backgroundColor: darkOn() ? "rgba(107,114,204,0.10)" : "rgba(238,240,251,0.6)", paddingVertical: 16, paddingHorizontal: 24, alignItems: "center" }}>
          <T style={{ fontSize: 12, color: darkOn() ? C.accent : "#2d2d7f", textAlign: "center" }}>Thank you for choosing <T w="bold" style={{ fontSize: 12, color: darkOn() ? C.accent : "#2d2d7f" }}>AREWASUB</T> — fast data, airtime & bills.</T>
          <T style={{ fontSize: 11, color: "#4a51ad", marginTop: 2 }}>Support: WhatsApp {waPretty}</T>
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 8 }}>
        {[
          { label: "Share", icon: "share-2", color: darkOn() ? C.accent : "#25256a", on: () => { expectExternal(); Share.share({ message: shareText }); } },
          { label: "WhatsApp", icon: "message-circle", color: C.greenDeep, on: () => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(shareText)}`) },
          { label: "Copy", icon: "copy", color: darkOn() ? C.accent : "#25256a", on: () => copy(shareText, "Receipt copied") },
        ].map((b) => (
          <Pressable key={b.label} onPress={b.on} style={[{ flex: 1, alignItems: "center", gap: 4, backgroundColor: C.card, borderRadius: 16, paddingVertical: 12, borderWidth: 1, borderColor: C.divider }, shadow(1)]}>
            <Feather name={b.icon as any} size={20} color={b.color} />
            <T w="semibold" style={{ fontSize: 12, color: b.color }}>{b.label}</T>
          </Pressable>
        ))}
      </View>
      {t.status === "pending" ? (
        <View style={{ gap: 8 }}>
          <Btn title={checking ? "Checking…" : "Check status"} variant="gold" icon="refresh-cw" loading={checking} onPress={check} />
          {checkMsg ? <T style={{ textAlign: "center", color: C.arewa600, fontSize: 12.5 }}>{checkMsg}</T> : null}
        </View>
      ) : null}
      {t.status === "refunded" ? <T style={{ textAlign: "center", color: C.muted, fontSize: 14 }}>This purchase did not go through, so the money was returned to your wallet.</T> : null}
      <Btn title="Buy again" onPress={() => nav.navigate(t.type === "airtime" ? "Airtime" : "Data")} style={{ borderRadius: 12 }} />
    </Screen>
  );
}
