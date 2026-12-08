import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { expectExternal } from "../applock";
import * as Contacts from "expo-contacts/legacy";
import { api, Plan } from "../api";
import { useAuth } from "../auth";
import { C, F, NETWORKS, NETWORK_ORDER, darkOn, guessNetwork, nairaShort } from "../theme";
import { ConfirmSheet, ErrorBox, Icon, Loading, NetworkSelect, PageCard, PinPad, ResultBox, Retry, Screen, T, shadow, toast } from "../ui";

type TInput = React.ComponentRef<typeof TextInput>;
const DIAL = { data: "*323#", airtime: "*310#" };

/** Website DialStrip */
function DialStrip({ network, kind }: { network: number; kind: "data" | "airtime" }) {
  return (
    <View style={{ flexDirection: "row", borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: C.arewa200 }}>
      <View style={{ backgroundColor: C.primary, paddingHorizontal: 14, paddingVertical: 8, justifyContent: "center" }}>
        <T w="extrabold" style={{ color: "#fff", fontSize: 11, lineHeight: 14 }}>Balance?</T>
        <T style={{ color: "rgba(221,224,246,0.8)", fontSize: 10, lineHeight: 13 }}>Dial code</T>
      </View>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, backgroundColor: C.card }}>
        <T w="extrabold" style={{ fontSize: 17, color: C.red, letterSpacing: 0.4 }}>{DIAL[kind]}</T>
        <T w="medium" style={{ fontSize: 11, color: C.faint, flexShrink: 1 }} numberOfLines={1}>{NETWORKS[network]?.name} {kind} balance</T>
      </View>
    </View>
  );
}

/** Website PhoneField: big input, "080 0000 0000", contacts button on the right. */
function PhoneField({ value, onChange, hint, inputRef }: { value: string; onChange: (v: string) => void; hint?: React.ReactNode; inputRef: React.RefObject<TInput | null> }) {
  const [focus, setFocus] = useState(false);
  async function pick() {
    if (Platform.OS === "web") { inputRef.current?.focus(); return; }
    try {
      expectExternal();
      const perm = await Contacts.requestPermissionsAsync();
      if (perm.status !== "granted") { toast("Allow contacts to pick a number"); inputRef.current?.focus(); return; }
      const c = await Contacts.presentContactPickerAsync();
      const tel = c?.phoneNumbers?.find((p) => p.number)?.number;
      if (tel) onChange(tel.replace(/[^\d+]/g, "").replace(/^\+?234/, "0").slice(0, 16));
      else if (c) toast("That contact has no phone number");
    } catch {
      inputRef.current?.focus();
    }
  }
  return (
    <View>
      <View style={[{ height: 56, flexDirection: "row", alignItems: "center", backgroundColor: C.card, borderRadius: 16, paddingLeft: 16, paddingRight: 8, borderWidth: focus ? 2 : 1, borderColor: focus ? "#4a51ad" : C.line }]}>
        <TextInput ref={inputRef} value={value} onChangeText={(v) => onChange(v.replace(/[^\d+ ]/g, "").slice(0, 16))}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          keyboardType="phone-pad" autoComplete="tel" placeholder="080 0000 0000" placeholderTextColor={C.faint2} accessibilityLabel="Phone number"
          style={{ flex: 1, minWidth: 0, height: "100%", fontFamily: F.bold, fontSize: 17, letterSpacing: 0.4, color: C.ink }} />
        <Pressable onPress={pick} accessibilityLabel="Pick from contacts" style={({ pressed }) => [{ width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" }, pressed && { backgroundColor: C.soft }]}>
          <Icon name="contact" size={20} color={C.faint} />
        </Pressable>
      </View>
      {hint}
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
function typeStrip(t: string): [string, string] {
  if (t === "SME") return [C.greenBg, C.greenDeep];
  if (t === "Gifting") return [C.skyBg, darkOn() ? "#38bdf8" : "#0369a1"];
  if (t === "Corporate") return [C.amberBg, darkOn() ? "#fbbf24" : "#b45309"];
  return [C.soft2, C.body];
}
const fmt = (n: number) => "₦" + Number(n).toLocaleString("en-NG");
const balTxt = (n: number) => "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2 });

function WalletLine({ balance }: { balance: number }) {
  return <T style={{ textAlign: "center", color: C.faint, fontSize: 12, paddingBottom: 8 }}>Wallet balance: <T w="bold" style={{ color: C.body, fontSize: 12 }}>{balTxt(balance)}</T></T>;
}

/** Website BuyDataForm */
export function DataScreen() {
  const nav = useNavigation<any>();
  const { me, refreshMe } = useAuth();
  const balance = me?.user.balance ?? 0;
  const phoneRef = useRef<TInput>(null);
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
    const ps = r.plans.map((p) => ({ ...p, selling_price: Number(p.selling_price), network_id: Number(p.network_id) })).filter((p) => p.selling_price > 0);
    setPlans(ps);
    setNetwork((cur) => (ps.some((p) => p.network_id === cur) ? cur : NETWORK_ORDER.find((n) => ps.some((p) => p.network_id === n)) || 1));
  }, []);
  useEffect(() => { load(); }, [load]);
  // Fresh form each time the page is opened (like navigating to the web page again)
  useFocusEffect(useCallback(() => () => { setResult(null); setErr(""); setConfirm(false); }, []));

  const networks = useMemo(() => NETWORK_ORDER.filter((n) => plans?.some((p) => p.network_id === n)), [plans]);
  const list = useMemo(() => (plans || []).filter((p) => p.network_id === network), [plans, network]);
  const types = useMemo<string[]>(() => {
    const order: string[] = ["SME", "Gifting", "Corporate", "Other"];
    return Array.from(new Set(list.map((p) => planType(p.name)))).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }, [list]);
  const showTabs = types.length > 1 || (types.length === 1 && types[0] !== "Other");
  const activeTab = showTabs && types.includes(tab) ? tab : showTabs ? types[0] : "All";
  const shown = activeTab === "All" ? list : list.filter((p) => planType(p.name) === activeTab);
  const guessed = guessNetwork(phone);
  const mismatch = phone.length >= 4 && guessed !== null && guessed !== network;

  function choose(p: Plan) {
    setErr(""); setResult(null);
    if (phone.replace(/\D/g, "").length < 10) { toast("Enter the phone number first"); phoneRef.current?.focus(); return; }
    if (p.selling_price > balance) { toast("Insufficient balance. Please fund your wallet."); return; }
    setPlan(p); setConfirm(true);
  }

  async function buy(pin: string) {
    if (!plan) return;
    setLoading(true); setErr("");
    const r = await api<{ reference: string; status: string; message: string }>("/api/buy/data", { body: { planId: plan.id, phone, pin }, timeoutMs: 70000 });
    setLoading(false);
    if (!r.ok) {
      setErr(r.message);
      if (r.message.toLowerCase().includes("pin")) return; // stay on keypad
      setPinOpen(false); return;
    }
    setPinOpen(false);
    setResult({ status: r.status, message: r.message, reference: r.reference });
    setPhone(""); setPlan(null);
    refreshMe();
  }

  if (loadErr && !plans) return <Screen><Retry message={loadErr} onRetry={load} /></Screen>;
  if (!plans) return <Screen><Loading label="Loading data plans…" /></Screen>;
  if (!plans.length) return (
    <Screen>
      <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: C.line2 }}>
        <T style={{ fontSize: 14, color: C.muted }}>No data plans are available right now. Please check back soon.</T>
      </View>
    </Screen>
  );

  return (
    <Screen>
      <PageCard icon={<Feather name="wifi" size={22} color="#fff" />} title="Data Bundle" sub="Buy internet data bundles">
        <NetworkSelect value={network} options={networks} onChange={(n) => { setNetwork(n); setPlan(null); setTab("All"); }} />
      </PageCard>

      <PhoneField value={phone} onChange={setPhone} inputRef={phoneRef}
        hint={mismatch ? <T style={{ color: C.gold700, fontSize: 12, marginTop: 6, paddingHorizontal: 4 }}>This number looks like {NETWORKS[guessed!].name}. Ported numbers are fine — just double-check.</T> : null} />

      <DialStrip network={network} kind="data" />

      {result ? <ResultBox status={result.status} message={result.message} onView={result.reference ? () => nav.navigate("Receipt", { reference: result.reference }) : undefined} /> : null}
      {err && !pinOpen ? <ErrorBox message={err} /> : null}

      {showTabs ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
          {types.map((t) => {
            const on = activeTab === t;
            return (
              <Pressable key={t} onPress={() => setTab(t)} style={[{ height: 44, paddingHorizontal: 24, borderRadius: 12, justifyContent: "center", backgroundColor: on ? (darkOn() ? "#3a4096" : "#25256a") : C.soft2 }, on && shadow(5, "#1d1d55")]}>
                <T w="bold" style={{ fontSize: 15, color: on ? "#fff" : C.muted }}>{t === "Other" ? "Others" : t}</T>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6, marginTop: -4 }}>
        {shown.map((p) => {
          const t = planType(p.name);
          const [bg, fg] = typeStrip(t);
          const sel = plan?.id === p.id;
          return (
            <View key={p.id} style={{ width: "33.33%", padding: 6 }}>
              <Pressable onPress={() => choose(p)} style={({ pressed }) => [{ backgroundColor: C.card, borderRadius: 18, overflow: "hidden", borderWidth: sel ? 2 : 1, borderColor: sel ? C.arewa600 : C.divider, alignItems: "center", transform: [{ scale: pressed ? 0.97 : 1 }] }, shadow(3)]}>
                <T w="bold" style={{ fontSize: 11, letterSpacing: 0.9, marginTop: 16, paddingHorizontal: 6, textAlign: "center", color: darkOn() ? C.ink : "#1d1d55" }} numberOfLines={1}>{(p.validity || "—").toUpperCase()}</T>
                <T w="extrabold" style={{ fontSize: 22, marginTop: 6, textAlign: "center", paddingHorizontal: 4, letterSpacing: -0.4 }} numberOfLines={2} adjustsFontSizeToFit>{planSize(p.name)}</T>
                <T w="semibold" style={{ fontSize: 15, color: C.muted, marginTop: 8, marginBottom: 16 }}>{fmt(p.selling_price)}</T>
                <View style={{ alignSelf: "stretch", backgroundColor: bg, paddingVertical: 8, borderTopWidth: 1, borderTopColor: darkOn() ? "transparent" : "rgba(209,250,229,0.7)" }}>
                  <T w="extrabold" style={{ fontSize: 11, letterSpacing: 1.1, color: fg, textAlign: "center" }}>{t === "Other" ? "DATA" : t.toUpperCase()}</T>
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>

      <WalletLine balance={balance} />

      {plan ? (
        <ConfirmSheet open={confirm} total={fmt(plan.selling_price)}
          rows={[{ label: "Recipient", value: phone }, { label: "Network", value: NETWORKS[network].name }, { label: "Plan", value: plan.name }, { label: "Validity", value: plan.validity || "—" }]}
          onCancel={() => setConfirm(false)} onPay={() => { setConfirm(false); setErr(""); setPinOpen(true); }} />
      ) : null}
      <PinPad open={pinOpen} amount={plan ? fmt(plan.selling_price) : ""} loading={loading} error={pinOpen ? err : ""}
        onCancel={() => { if (!loading) { setPinOpen(false); setErr(""); } }} onSubmit={buy} />
    </Screen>
  );
}

const QUICK = [50, 100, 200, 500, 1000, 2000];

/** Website BuyAirtimeForm */
export function AirtimeScreen() {
  const nav = useNavigation<any>();
  const { me, refreshMe } = useAuth();
  const balance = me?.user.balance ?? 0;
  const s = me?.settings;
  const min = s?.airtimeMin ?? 50;
  const max = s?.airtimeMax ?? 50000;
  const phoneRef = useRef<TInput>(null);
  const [network, setNetwork] = useState(1);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [focus, setFocus] = useState(false);
  useFocusEffect(useCallback(() => () => { setResult(null); setErr(""); setConfirm(false); }, []));

  const amt = Number(amount) || 0;
  const pct = Number(s?.airtimeDiscount?.[String(network)] || 0);
  const costOf = (a: number) => Math.round((a - (a * pct) / 100) * 100) / 100;
  const cost = costOf(amt);

  function proceed(a: number) {
    setErr(""); setResult(null);
    if (phone.replace(/\D/g, "").length < 10) { toast("Enter the phone number first"); phoneRef.current?.focus(); return; }
    if (a < min || a > max) { toast(`Amount must be between ₦${min} and ₦${max.toLocaleString()}`); return; }
    if (costOf(a) > balance) { toast("Insufficient balance. Please fund your wallet."); return; }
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
      <PageCard icon={<Feather name="phone-call" size={21} color="#fff" />} title="Airtime Topup" sub="Recharge any network instantly">
        <NetworkSelect value={network} options={NETWORK_ORDER} onChange={setNetwork} sub={pct > 0 ? `${pct}% off · Tap to change network` : undefined} />
      </PageCard>

      <PhoneField value={phone} onChange={setPhone} inputRef={phoneRef} />
      <DialStrip network={network} kind="airtime" />

      {result ? <ResultBox status={result.status} message={result.message} onView={result.reference ? () => nav.navigate("Receipt", { reference: result.reference }) : undefined} /> : null}
      {err && !pinOpen ? <ErrorBox message={err} /> : null}

      <View>
        <T w="extrabold" style={{ fontSize: 15, paddingHorizontal: 4, marginBottom: 10 }}>Select Amount</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 }}>
          {QUICK.map((v) => {
            const on = amt === v;
            const save = Math.round(((v * pct) / 100) * 100) / 100;
            return (
              <View key={v} style={{ width: "33.33%", padding: 5 }}>
                <Pressable onPress={() => { setAmount(String(v)); proceed(v); }}
                  style={({ pressed }) => [{ backgroundColor: C.card, borderRadius: 16, paddingVertical: 14, alignItems: "center", borderWidth: on ? 2 : 1, borderColor: on ? C.arewa600 : C.line, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
                  <T w="extrabold" style={{ fontSize: 19 }}>₦{v.toLocaleString()}</T>
                  {pct > 0 ? <T w="bold" style={{ fontSize: 10.5, color: C.green, marginTop: 2 }}>Save {nairaShort(save)}</T> : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line }}>
        <T w="extrabold" style={{ fontSize: 11, letterSpacing: 1.5, color: C.faint, paddingHorizontal: 4 }}>OR ENTER AMOUNT (₦{min} – ₦{max.toLocaleString()})</T>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
          <TextInput value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, ""))} keyboardType="number-pad" placeholder="e.g. 750" placeholderTextColor={C.faint}
            onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
            style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 12, backgroundColor: C.soft, paddingHorizontal: 16, fontFamily: F.bold, fontSize: 17, color: C.ink, borderWidth: focus ? 2 : 1, borderColor: focus ? "#4a51ad" : C.line }} />
          <Pressable onPress={() => proceed(amt)} disabled={!amt} style={{ height: 48, borderRadius: 12, backgroundColor: C.primary, paddingHorizontal: 20, justifyContent: "center", opacity: amt ? 1 : 0.5 }}>
            <T w="bold" style={{ color: "#fff", fontSize: 14 }}>Continue</T>
          </Pressable>
        </View>
        {amt > 0 ? <T style={{ fontSize: 12, color: C.muted, marginTop: 8, paddingHorizontal: 4 }}>You pay <T w="bold" style={{ fontSize: 12 }}>{nairaShort(cost)}</T>{pct ? ` (${pct}% off)` : ""}</T> : null}
      </View>

      <WalletLine balance={balance} />

      <ConfirmSheet open={confirm} total={nairaShort(cost)}
        rows={[{ label: "Recipient", value: phone }, { label: "Network", value: NETWORKS[network].name }, { label: "Airtime", value: nairaShort(amt) }, ...(pct ? [{ label: "Discount", value: `${pct}%` }] : [])]}
        onCancel={() => setConfirm(false)} onPay={() => { setConfirm(false); setErr(""); setPinOpen(true); }} />
      <PinPad open={pinOpen} amount={nairaShort(cost)} loading={loading} error={pinOpen ? err : ""}
        onCancel={() => { if (!loading) { setPinOpen(false); setErr(""); } }} onSubmit={buy} />
    </Screen>
  );
}
