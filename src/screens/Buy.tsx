import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { api, Plan } from "../api";
import { useAuth } from "../auth";
import { C, NETWORKS, NETWORK_ORDER, guessNetwork, naira, nairaShort } from "../theme";
import { Btn, Card, ConfirmSheet, Empty, ErrorBox, Field, Loading, NetworkPicker, PinPad, ResultBox, Retry, Screen, T, toast } from "../ui";

const DIAL = { data: "*323#", airtime: "*310#" };

function DialStrip({ network, kind }: { network: number; kind: "data" | "airtime" }) {
  return (
    <View style={{ flexDirection: "row", borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: C.arewa200 }}>
      <View style={{ backgroundColor: C.primary, paddingHorizontal: 14, paddingVertical: 8, justifyContent: "center" }}>
        <T w="extrabold" style={{ color: "#fff", fontSize: 11 }}>Balance?</T>
        <T style={{ color: "rgba(221,224,246,0.8)", fontSize: 10 }}>Dial code</T>
      </View>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, backgroundColor: "#fff" }}>
        <T w="extrabold" style={{ fontSize: 17, color: C.red }}>{DIAL[kind]}</T>
        <T w="medium" style={{ fontSize: 11, color: C.faint }}>{NETWORKS[network]?.name} {kind} balance</T>
      </View>
    </View>
  );
}

function Header({ icon, title, sub, children }: { icon: keyof typeof Feather.glyphMap; title: string; sub: string; children?: React.ReactNode }) {
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: C.arewa50, alignItems: "center", justifyContent: "center" }}>
          <Feather name={icon} size={21} color={C.primary} />
        </View>
        <View>
          <T w="extrabold" style={{ fontSize: 18 }}>{title}</T>
          <T style={{ color: C.muted, fontSize: 12.5 }}>{sub}</T>
        </View>
      </View>
      {children}
    </Card>
  );
}

function PhoneInput({ value, onChange, network }: { value: string; onChange: (v: string) => void; network: number }) {
  const g = guessNetwork(value);
  const mismatch = value.length >= 4 && g !== null && g !== network;
  return (
    <View>
      <Field label="Phone number" icon="phone" value={value} onChangeText={(v) => onChange(v.replace(/[^\d+]/g, "").slice(0, 14))}
        keyboardType="phone-pad" placeholder="08012345678" maxLength={14} />
      {mismatch ? <T style={{ color: C.gold700, fontSize: 12, marginTop: 6, paddingHorizontal: 4 }}>This number looks like {NETWORKS[g!].name}. Ported numbers are fine — just double-check.</T> : null}
    </View>
  );
}

type Result = { status: string; message: string; reference?: string };

function planType(name: string): "SME" | "Gifting" | "Corporate" | "Other" {
  if (/\bsme\b/i.test(name)) return "SME";
  if (/gift/i.test(name)) return "Gifting";
  if (/corporate|\bcg\b/i.test(name)) return "Corporate";
  return "Other";
}
function planSize(name: string) {
  const m = name.match(/(\d+(?:\.\d+)?)\s*(TB|GB|MB)/i);
  return m ? `${m[1]}${m[2].toUpperCase()}` : name;
}
const TYPE_STRIP: Record<string, [string, string]> = {
  SME: ["#ecfdf5", "#047857"], Gifting: ["#f0f9ff", "#0369a1"], Corporate: ["#fffbeb", "#b45309"], Other: ["#f1f5f9", "#475569"],
};

export function DataScreen() {
  const nav = useNavigation<any>();
  const { me, refreshMe } = useAuth();
  const balance = me?.user.balance ?? 0;
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [network, setNetwork] = useState(1);
  const [tab, setTab] = useState("All");
  const [phone, setPhone] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  const load = useCallback(async () => {
    setLoadErr("");
    const r = await api<{ plans: Plan[] }>("/api/plans");
    if (!r.ok) return setLoadErr(r.message);
    const ps = r.plans.map((p) => ({ ...p, selling_price: Number(p.selling_price), network_id: Number(p.network_id) }));
    setPlans(ps);
    const first = NETWORK_ORDER.find((n) => ps.some((p) => p.network_id === n));
    if (first) setNetwork(first);
  }, []);
  useEffect(() => { load(); }, [load]);

  const networks = useMemo(() => NETWORK_ORDER.filter((n) => plans?.some((p) => p.network_id === n)), [plans]);
  const list = useMemo(() => (plans || []).filter((p) => p.network_id === network), [plans, network]);
  const types = useMemo<string[]>(() => {
    const order: string[] = ["SME", "Gifting", "Corporate", "Other"];
    return Array.from(new Set(list.map((p) => planType(p.name)))).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }, [list]);
  const showTabs = types.length > 1 || (types.length === 1 && types[0] !== "Other");
  const activeTab = showTabs && types.includes(tab) ? tab : showTabs ? types[0] : "All";
  const shown = activeTab === "All" ? list : list.filter((p) => planType(p.name) === activeTab);

  function choose(p: Plan) {
    setErr(""); setResult(null);
    if (phone.replace(/\D/g, "").length < 10) return toast("Enter the phone number first");
    if (p.selling_price > balance) return toast("Insufficient balance. Please fund your wallet.");
    setPlan(p); setConfirm(true);
  }

  async function buy(pin: string) {
    if (!plan) return;
    setLoading(true); setErr("");
    const r = await api<{ reference: string; status: string; message: string }>("/api/buy/data", { body: { planId: plan.id, phone, pin }, timeoutMs: 70000 });
    setLoading(false);
    if (!r.ok) {
      setErr(r.message);
      if (r.message.toLowerCase().includes("pin")) return;
      setPinOpen(false); return;
    }
    setPinOpen(false);
    setResult({ status: r.status, message: r.message, reference: r.reference });
    setPhone(""); setPlan(null);
    refreshMe();
  }

  if (loadErr && !plans) return <Screen><Retry message={loadErr} onRetry={load} /></Screen>;
  if (!plans) return <Screen><Loading label="Loading data plans…" /></Screen>;

  return (
    <Screen>
      <Header icon="wifi" title="Data Bundle" sub="Buy internet data bundles">
        {networks.length ? <NetworkPicker value={network} options={networks} onChange={(n) => { setNetwork(n); setPlan(null); setTab("All"); }} /> : null}
      </Header>
      {!plans.length ? <Empty icon="wifi-off" title="No data plans are available right now." sub="Please check back soon." /> : (
        <>
          <PhoneInput value={phone} onChange={setPhone} network={network} />
          <DialStrip network={network} kind="data" />
          {result ? <ResultBox {...result} onView={result.reference ? () => nav.navigate("Receipt", { reference: result.reference }) : undefined} /> : null}
          {err && !pinOpen ? <ErrorBox message={err} /> : null}
          {showTabs ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {types.map((t) => (
                <Pressable key={t} onPress={() => setTab(t)} style={{ height: 44, paddingHorizontal: 22, borderRadius: 14, justifyContent: "center", backgroundColor: activeTab === t ? "#25256a" : "#f1f5f9" }}>
                  <T w="bold" style={{ fontSize: 15, color: activeTab === t ? "#fff" : C.muted }}>{t === "Other" ? "Others" : t}</T>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 }}>
            {shown.map((p) => {
              const t = planType(p.name);
              const [bg, fg] = TYPE_STRIP[t];
              return (
                <View key={p.id} style={{ width: "33.33%", padding: 5 }}>
                  <Pressable onPress={() => choose(p)} style={({ pressed }) => [{ backgroundColor: "#fff", borderRadius: 18, overflow: "hidden", borderWidth: plan?.id === p.id ? 2 : 1, borderColor: plan?.id === p.id ? C.arewa600 : "#eef2f6", alignItems: "center", opacity: pressed ? 0.85 : 1 }]}>
                    <T w="bold" style={{ fontSize: 10.5, letterSpacing: 0.8, marginTop: 14, paddingHorizontal: 4, textAlign: "center" }} numberOfLines={1}>{(p.validity || "—").toUpperCase()}</T>
                    <T w="extrabold" style={{ fontSize: 21, marginTop: 6, textAlign: "center", paddingHorizontal: 4 }} numberOfLines={2}>{planSize(p.name)}</T>
                    <T w="semibold" style={{ fontSize: 14.5, color: C.muted, marginTop: 6, marginBottom: 12 }}>{nairaShort(p.selling_price)}</T>
                    <View style={{ alignSelf: "stretch", backgroundColor: bg, paddingVertical: 7 }}>
                      <T w="extrabold" style={{ fontSize: 10.5, letterSpacing: 1, color: fg, textAlign: "center" }}>{t === "Other" ? "DATA" : t.toUpperCase()}</T>
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
          {!shown.length ? <Empty icon="wifi-off" title="No plans for this network right now." /> : null}
          <T style={{ textAlign: "center", color: C.faint, fontSize: 12 }}>Wallet balance: <T w="bold" style={{ color: "#475569", fontSize: 12 }}>{naira(balance)}</T></T>
        </>
      )}
      {plan ? (
        <ConfirmSheet open={confirm} total={nairaShort(plan.selling_price)}
          rows={[{ label: "Recipient", value: phone }, { label: "Network", value: NETWORKS[network].name }, { label: "Plan", value: plan.name }, { label: "Validity", value: plan.validity || "—" }]}
          onCancel={() => setConfirm(false)} onPay={() => { setConfirm(false); setErr(""); setPinOpen(true); }} />
      ) : null}
      <PinPad open={pinOpen} amount={plan ? nairaShort(plan.selling_price) : ""} loading={loading} error={pinOpen ? err : ""}
        onCancel={() => { if (!loading) { setPinOpen(false); setErr(""); } }} onSubmit={buy} />
    </Screen>
  );
}

const QUICK = [50, 100, 200, 500, 1000, 2000];

export function AirtimeScreen() {
  const nav = useNavigation<any>();
  const { me, refreshMe } = useAuth();
  const balance = me?.user.balance ?? 0;
  const s = me?.settings;
  const min = s?.airtimeMin ?? 50;
  const max = s?.airtimeMax ?? 50000;
  const [network, setNetwork] = useState(1);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  const amt = Number(amount) || 0;
  const pct = Number(s?.airtimeDiscount?.[String(network)] || 0);
  const costOf = (a: number) => Math.round((a - (a * pct) / 100) * 100) / 100;
  const cost = costOf(amt);

  function proceed(a: number) {
    setErr(""); setResult(null);
    if (phone.replace(/\D/g, "").length < 10) return toast("Enter the phone number first");
    if (a < min || a > max) return toast(`Amount must be between ₦${min} and ₦${max.toLocaleString()}`);
    if (costOf(a) > balance) return toast("Insufficient balance. Please fund your wallet.");
    setConfirm(true);
  }

  async function buy(pin: string) {
    setLoading(true); setErr("");
    const r = await api<{ reference: string; status: string; message: string }>("/api/buy/airtime", { body: { networkId: network, amount: amt, phone, pin }, timeoutMs: 70000 });
    setLoading(false);
    if (!r.ok) {
      setErr(r.message);
      if (r.message.toLowerCase().includes("pin")) return;
      setPinOpen(false); return;
    }
    setPinOpen(false);
    setResult({ status: r.status, message: r.message, reference: r.reference });
    setAmount(""); setPhone("");
    refreshMe();
  }

  if (!me) return <Screen><Loading /></Screen>;

  return (
    <Screen>
      <Header icon="phone-call" title="Airtime Topup" sub={pct > 0 ? `Recharge any network instantly · ${pct}% off` : "Recharge any network instantly"}>
        <NetworkPicker value={network} options={NETWORK_ORDER} onChange={setNetwork} />
      </Header>
      <PhoneInput value={phone} onChange={setPhone} network={network} />
      <DialStrip network={network} kind="airtime" />
      {result ? <ResultBox {...result} onView={result.reference ? () => nav.navigate("Receipt", { reference: result.reference }) : undefined} /> : null}
      {err && !pinOpen ? <ErrorBox message={err} /> : null}
      <T w="extrabold" style={{ fontSize: 15, paddingHorizontal: 4 }}>Select Amount</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5, marginTop: -6 }}>
        {QUICK.map((v) => {
          const on = amt === v;
          return (
            <View key={v} style={{ width: "33.33%", padding: 5 }}>
              <Pressable onPress={() => { setAmount(String(v)); proceed(v); }}
                style={{ backgroundColor: "#fff", borderRadius: 16, paddingVertical: 14, alignItems: "center", borderWidth: on ? 2 : 1, borderColor: on ? C.arewa600 : C.line }}>
                <T w="extrabold" style={{ fontSize: 18 }}>₦{v.toLocaleString()}</T>
                {pct > 0 ? <T w="bold" style={{ fontSize: 10.5, color: C.green, marginTop: 2 }}>Save {nairaShort(Math.round(v * pct) / 100)}</T> : null}
              </Pressable>
            </View>
          );
        })}
      </View>
      <Card style={{ gap: 10 }}>
        <T w="extrabold" style={{ fontSize: 11, letterSpacing: 1.4, color: C.faint }}>OR ENTER AMOUNT (₦{min} – ₦{max.toLocaleString()})</T>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}><Field value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, ""))} keyboardType="number-pad" placeholder="e.g. 750" /></View>
          <Btn title="Continue" onPress={() => proceed(amt)} disabled={!amt} style={{ height: 54 }} />
        </View>
        {amt > 0 ? <T style={{ fontSize: 12.5, color: C.muted }}>You pay <T w="bold" style={{ fontSize: 12.5 }}>{nairaShort(cost)}</T>{pct ? ` (${pct}% off)` : ""}</T> : null}
      </Card>
      <T style={{ textAlign: "center", color: C.faint, fontSize: 12 }}>Wallet balance: <T w="bold" style={{ color: "#475569", fontSize: 12 }}>{naira(balance)}</T></T>
      <ConfirmSheet open={confirm} total={nairaShort(cost)}
        rows={[{ label: "Recipient", value: phone }, { label: "Network", value: NETWORKS[network].name }, { label: "Airtime", value: nairaShort(amt) }, ...(pct ? [{ label: "Discount", value: `${pct}%` }] : [])]}
        onCancel={() => setConfirm(false)} onPay={() => { setConfirm(false); setErr(""); setPinOpen(true); }} />
      <PinPad open={pinOpen} amount={nairaShort(cost)} loading={loading} error={pinOpen ? err : ""}
        onCancel={() => { if (!loading) { setPinOpen(false); setErr(""); } }} onSubmit={buy} />
    </Screen>
  );
}
