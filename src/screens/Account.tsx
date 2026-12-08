import React, { useState } from "react";
import { Alert, Linking, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import Constants from "expo-constants";
import { api, API_BASE } from "../api";
import { useAuth } from "../auth";
import { C, naira } from "../theme";
import { Btn, Card, ErrorBox, Field, Loading, Screen, SectionHead, T, copy, toast } from "../ui";
import { ServiceGrid } from "./Home";

const version = Constants.expoConfig?.version || "1.0.0";

function Row({ icon, label, onPress, danger }: { icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14 }, pressed && { backgroundColor: "#f8fafc" }]}>
      <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: danger ? C.redBg : "#f8fafc", borderWidth: danger ? 0 : 1, borderColor: C.line }}>
        <Feather name={icon} size={17} color={danger ? "#ef4444" : C.muted} />
      </View>
      <T w="bold" style={{ flex: 1, fontSize: 14.5, color: danger ? C.red : C.ink }}>{label}</T>
      <Feather name="chevron-right" size={17} color={danger ? "#fca5a5" : "#cbd5e1"} />
    </Pressable>
  );
}
const Group = ({ children }: { children: React.ReactNode }) => (
  <View style={{ backgroundColor: "#fff", borderRadius: 24, borderWidth: 1, borderColor: "#e8edf3", overflow: "hidden" }}>{children}</View>
);
const Divider = () => <View style={{ height: 1, backgroundColor: "#f1f5f9" }} />;

export function ProfileScreen() {
  const nav = useNavigation<any>();
  const { me, signOut } = useAuth();
  if (!me) return <Screen><Loading /></Screen>;
  const u = me.user;
  const since = new Date(u.createdAt).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "Africa/Lagos" });
  const deact = `https://wa.me/${me.contact.whatsapp}?text=${encodeURIComponent(`Hello, I want to deactivate my AREWASUB account (${u.email}).`)}`;
  return (
    <Screen>
      <View style={{ backgroundColor: C.primary, borderRadius: 26, padding: 20, overflow: "hidden" }}>
        <View style={{ position: "absolute", right: -40, top: -48, width: 144, height: 144, borderRadius: 72, backgroundColor: "rgba(255,255,255,0.06)" }} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }}><Feather name="user" size={26} color="#fff" /></View>
          <View style={{ flex: 1 }}>
            <T w="extrabold" style={{ color: "#fff", fontSize: 19 }} numberOfLines={1}>{u.fullName}</T>
            <T style={{ color: "rgba(221,224,246,0.8)", fontSize: 12.5 }}>Referral code · <T w="bold" style={{ color: C.gold300, fontSize: 12.5 }}>{u.referralCode}</T></T>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          {[["ACCOUNT TYPE", u.role === "admin" ? "Admin" : "Customer"], ["MEMBER SINCE", since]].map(([k, v]) => (
            <View key={k} style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 }}>
              <T w="extrabold" style={{ fontSize: 9.5, letterSpacing: 1.6, color: "rgba(221,224,246,0.7)" }}>{k}</T>
              <T w="extrabold" style={{ color: "#fff", fontSize: 14, marginTop: 2 }}>{v}</T>
            </View>
          ))}
        </View>
      </View>

      <Group>
        {[{ label: "EMAIL ADDRESS", value: u.email, icon: "mail" as const }, { label: "PHONE NUMBER", value: u.phone, icon: "phone" as const }].map((r, i) => (
          <View key={r.label}>
            {i ? <Divider /> : null}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14 }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#f8fafc", borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" }}><Feather name={r.icon} size={18} color={C.muted} /></View>
              <View style={{ flex: 1 }}>
                <T w="extrabold" style={{ fontSize: 9.5, letterSpacing: 1.5, color: C.faint }}>{r.label}</T>
                <T w="bold" style={{ fontSize: 15 }} numberOfLines={1}>{r.value}</T>
              </View>
              <Pressable onPress={() => copy(r.value)} hitSlop={8}><Feather name="copy" size={17} color={C.primary} /></Pressable>
            </View>
          </View>
        ))}
      </Group>

      <Group>
        <Row icon="shield" label="Change transaction PIN" onPress={() => nav.navigate("ChangePin")} />
        <Divider />
        <Row icon="lock" label="Security · Change password" onPress={() => nav.navigate("ChangePassword")} />
        <Divider />
        <Row icon="gift" label="My Rewards" onPress={() => nav.navigate("Referral")} />
        <Divider />
        <Row icon="bell" label="Notifications" onPress={() => nav.navigate("Notifications")} />
      </Group>

      <Group>
        <Row icon="help-circle" label="Help & FAQ" onPress={() => nav.navigate("Support")} />
        <Divider />
        <Row icon="info" label="About" onPress={() => Linking.openURL(`${API_BASE}/about`)} />
        <Divider />
        <Row icon="shield" label="Privacy Policy" onPress={() => Linking.openURL(`${API_BASE}/privacy`)} />
        <Divider />
        <Row icon="file-text" label="Terms & Conditions" onPress={() => Linking.openURL(`${API_BASE}/terms`)} />
      </Group>

      <Group>
        <T w="extrabold" style={{ fontSize: 10, letterSpacing: 2, color: C.faint, paddingHorizontal: 16, paddingTop: 14 }}>DANGER ZONE</T>
        <Row icon="user-x" label="Deactivate Account" danger onPress={() => Linking.openURL(deact)} />
      </Group>

      <Btn title="Sign Out" icon="log-out" variant="danger" onPress={() => Alert.alert("Sign out", "Do you want to sign out?", [{ text: "Cancel", style: "cancel" }, { text: "Sign out", style: "destructive", onPress: signOut }])} />

      <View style={{ alignItems: "center", paddingVertical: 6 }}>
        <T w="extrabold" style={{ fontSize: 15, color: "#1d1d55" }}>AREWA<T w="extrabold" style={{ fontSize: 15, color: C.gold }}>SUB</T></T>
        <T w="semibold" style={{ fontSize: 12, color: C.faint }}>AREWASUB v{version}</T>
      </View>
    </Screen>
  );
}

export function ReferralScreen() {
  const { me, refreshMe } = useAuth();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (!me) return <Screen><Loading /></Screen>;
  const u = me.user;
  async function move() {
    setBusy(true);
    const r = await api("/api/wallet/bonus", { body: {} });
    setBusy(false);
    setMsg(r.ok ? "Bonus moved to your wallet." : r.message);
    refreshMe();
  }
  return (
    <Screen>
      <Card style={{ gap: 16 }}>
        <T style={{ color: C.muted, fontSize: 13.5 }}>Earn <T w="bold" style={{ fontSize: 13.5 }}>{naira(me.settings.referralBonusAmount)}</T> when someone you invite funds their wallet for the first time.</T>
        <View style={{ gap: 6 }}>
          <T w="bold" style={{ fontSize: 11, letterSpacing: 1.4, color: C.faint }}>YOUR REFERRAL CODE</T>
          <Pressable onPress={() => copy(u.referralCode, "Code copied")} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: C.arewa50, borderRadius: 14, padding: 14 }}>
            <T w="extrabold" style={{ fontSize: 20, letterSpacing: 3 }}>{u.referralCode}</T>
            <Feather name="copy" size={18} color={C.primary} />
          </Pressable>
        </View>
        <View style={{ gap: 6 }}>
          <T w="bold" style={{ fontSize: 11, letterSpacing: 1.4, color: C.faint }}>YOUR INVITE LINK</T>
          <Pressable onPress={() => copy(me.referral.link, "Link copied")} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, backgroundColor: C.arewa50, borderRadius: 14, padding: 14 }}>
            <T style={{ flex: 1, fontSize: 13 }} numberOfLines={1}>{me.referral.link}</T>
            <Feather name="copy" size={18} color={C.primary} />
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {[["Invited", String(me.referral.invited), C.arewa50], ["Funded", String(me.referral.funded), C.arewa50], ["Bonus", naira(u.referralBonus), C.gold100]].map(([k, v, bg]) => (
            <View key={k} style={{ flex: 1, backgroundColor: bg, borderRadius: 14, padding: 12, alignItems: "center" }}>
              <T w="extrabold" style={{ fontSize: k === "Bonus" ? 14 : 20 }} numberOfLines={1}>{v}</T>
              <T style={{ fontSize: 12, color: C.arewa600 }}>{k}</T>
            </View>
          ))}
        </View>
        <Btn title="Move bonus to wallet" variant="gold" loading={busy} disabled={u.referralBonus <= 0} onPress={move} />
        {msg ? <T style={{ textAlign: "center", color: C.arewa600 }}>{msg}</T> : null}
      </Card>
    </Screen>
  );
}

export function NotificationsScreen() {
  const { me } = useAuth();
  const a = me?.settings.announcement;
  return (
    <Screen>
      {a ? (
        <Card style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: C.gold100, alignItems: "center", justifyContent: "center" }}><Feather name="volume-2" size={19} color={C.gold700} /></View>
          <View style={{ flex: 1 }}>
            <T w="extrabold" style={{ fontSize: 14 }}>Announcement</T>
            <T style={{ fontSize: 13.5, color: "#475569", marginTop: 2, lineHeight: 20 }}>{a}</T>
          </View>
        </Card>
      ) : (
        <View style={{ alignItems: "center", paddingVertical: 80 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }}><Feather name="bell" size={28} color="#cbd5e1" /></View>
          <T w="bold" style={{ marginTop: 16, color: C.faint, fontSize: 15 }}>No notifications</T>
          <T style={{ marginTop: 4, color: C.faint, fontSize: 12.5 }}>Updates and announcements will show here.</T>
        </View>
      )}
    </Screen>
  );
}

const FAQ: [string, string][] = [
  ["How do I fund my wallet?", "Go to Fund Wallet. Copy your account number and send money to it from any bank app (OPay, PalmPay, Moniepoint or your bank). Your wallet is credited automatically, usually in under 2 minutes."],
  ["How long does airtime or data delivery take?", "Most airtime and data arrive in a few seconds. Sometimes the network is slow and it can take a few minutes. You can see the status in History."],
  ["What should I do if my transaction fails?", "If a purchase fails, your money is returned to your wallet automatically. If you were charged and did not get the value, send us the reference (REF) on WhatsApp."],
  ["How do I buy airtime?", "Tap Airtime, choose the network, type the phone number, pick an amount, then tap Pay Now and enter your 4-digit PIN."],
  ["How do I buy data?", "Tap Data, choose the network, type the phone number, then tap the plan you want. Check the details, tap Pay Now and enter your PIN."],
  ["Where can I find my transaction history?", "Tap History at the bottom of the screen. You can search and filter by Money In, Money Out, Airtime, Data and Bonus."],
];

export function SupportScreen() {
  const { me } = useAuth();
  const [open, setOpen] = useState<number | null>(null);
  const c = me?.contact || { phone: "08155429652", whatsapp: "2348155429652", email: "support@arewasub.com.ng", address: "" };
  const wa = `https://wa.me/${c.whatsapp}`;
  const links = [
    { label: "WhatsApp", sub: "Direct Message", href: wa, icon: "message-circle" as const, fg: C.green, bg: C.greenBg },
    { label: "Email", sub: "Send a message", href: `mailto:${c.email}`, icon: "mail" as const, fg: "#475569", bg: "#f1f5f9" },
    { label: "Call us", sub: c.phone, href: `tel:${c.phone}`, icon: "phone" as const, fg: C.arewa600, bg: C.arewa50 },
  ];
  return (
    <Screen>
      <Pressable onPress={() => Linking.openURL(wa)} style={{ backgroundColor: C.primary, borderRadius: 26, padding: 20, flexDirection: "row", gap: 14 }}>
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }}><Feather name="headphones" size={22} color="#fff" /></View>
        <View style={{ flex: 1 }}>
          <T w="extrabold" style={{ color: "#fff", fontSize: 19 }}>Need help?</T>
          <T style={{ color: "rgba(221,224,246,0.85)", fontSize: 13, marginTop: 4 }}>Chat with us for help with your account or any issue you are facing. Muna nan don taimaka maka.</T>
        </View>
        <Feather name="chevron-right" size={18} color="rgba(221,224,246,0.7)" />
      </Pressable>
      <SectionHead title="Direct Connect" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 }}>
        {links.map((l, i) => (
          <View key={l.label} style={{ width: i === links.length - 1 && links.length % 2 ? "100%" : "50%", padding: 6 }}>
            <Pressable onPress={() => Linking.openURL(l.href).catch(() => toast("Could not open"))} style={{ backgroundColor: "#fff", borderRadius: 24, paddingVertical: 20, alignItems: "center", borderWidth: 1, borderColor: "#e8edf3" }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: l.bg, alignItems: "center", justifyContent: "center" }}><Feather name={l.icon} size={20} color={l.fg} /></View>
              <T w="extrabold" style={{ marginTop: 10, fontSize: 15 }}>{l.label}</T>
              <T w="bold" style={{ fontSize: 11.5, color: l.fg }}>{l.sub}</T>
            </Pressable>
          </View>
        ))}
      </View>
      <SectionHead title="Answered Questions" />
      {FAQ.map(([q, a], i) => (
        <Pressable key={q} onPress={() => setOpen(open === i ? null : i)} style={{ backgroundColor: "#fff", borderRadius: 18, borderWidth: 1, borderColor: open === i ? C.arewa200 : "#e8edf3", padding: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <T w="bold" style={{ flex: 1, fontSize: 14 }}>{q}</T>
            <Feather name={open === i ? "chevron-up" : "chevron-down"} size={18} color={C.faint} />
          </View>
          {open === i ? <T style={{ marginTop: 10, color: "#475569", fontSize: 13.5, lineHeight: 20 }}>{a}</T> : null}
        </Pressable>
      ))}
    </Screen>
  );
}

const SERVICES = [
  { title: "Airtime", desc: "Instant top-up for all networks, with a discount on every recharge.", live: true },
  { title: "Data Bundles", desc: "SME, gifting and corporate data at low prices for all networks.", live: true },
  { title: "Cable TV", desc: "Renew DStv, GOtv and StarTimes without leaving home.", live: false },
  { title: "Electricity", desc: "Prepaid and postpaid tokens for every DisCo, day or night.", live: false },
  { title: "Exam Pins", desc: "WAEC, NECO, NABTEB and JAMB result checker pins.", live: false },
  { title: "Recharge Pins", desc: "Print recharge card pins for your shop or customers.", live: false },
  { title: "Airtime to Cash", desc: "Turn extra airtime into money in your wallet.", live: false },
  { title: "Bulk SMS", desc: "Reach many people at once with branded text messages.", live: false },
];

export function ServicesScreen() {
  return (
    <Screen>
      <Card style={{ paddingVertical: 20, paddingHorizontal: 6 }}><ServiceGrid /></Card>
      <SectionHead title="About each service" />
      {SERVICES.map((s) => (
        <Card key={s.title} style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <T w="extrabold" style={{ fontSize: 14.5 }}>{s.title}</T>
            <View style={{ backgroundColor: s.live ? C.greenBg : "#f1f5f9", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 2 }}>
              <T w="extrabold" style={{ fontSize: 10, letterSpacing: 1, color: s.live ? "#047857" : C.faint }}>{s.live ? "LIVE" : "SOON"}</T>
            </View>
          </View>
          <T style={{ fontSize: 13, color: C.muted }}>{s.desc}</T>
        </Card>
      ))}
    </Screen>
  );
}

export function ChangePinScreen() {
  const nav = useNavigation<any>();
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit() {
    setErr("");
    if (!password) return setErr("Enter your password");
    if (!/^\d{4}$/.test(pin)) return setErr("PIN must be exactly 4 digits");
    if (pin !== pin2) return setErr("The two PINs do not match");
    setBusy(true);
    const r = await api("/api/me/pin", { body: { password, pin } });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    toast("Transaction PIN changed");
    nav.goBack();
  }
  const digits = (f: (v: string) => void) => (v: string) => f(v.replace(/\D/g, "").slice(0, 4));
  return (
    <Screen>
      <Card style={{ gap: 14 }}>
        <T style={{ color: C.muted }}>Your 4-digit PIN confirms every purchase. Enter your account password to set a new one.</T>
        <Field label="Account password" icon="lock" value={password} onChangeText={setPassword} secure />
        <Field label="New PIN" icon="shield" value={pin} onChangeText={digits(setPin)} secure keyboardType="number-pad" maxLength={4} placeholder="••••" />
        <Field label="Confirm new PIN" icon="shield" value={pin2} onChangeText={digits(setPin2)} secure keyboardType="number-pad" maxLength={4} placeholder="••••" />
        <ErrorBox message={err} />
        <Btn title="Save PIN" onPress={submit} loading={busy} />
      </Card>
    </Screen>
  );
}

export function ChangePasswordScreen() {
  const nav = useNavigation<any>();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [next2, setNext2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit() {
    setErr("");
    if (!cur) return setErr("Enter your current password");
    if (next.length < 8) return setErr("Password must be at least 8 characters");
    if (next !== next2) return setErr("The new passwords do not match");
    setBusy(true);
    const r = await api("/api/me/password", { body: { currentPassword: cur, newPassword: next } });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    toast("Password changed");
    nav.goBack();
  }
  return (
    <Screen>
      <Card style={{ gap: 14 }}>
        <Field label="Current password" icon="lock" value={cur} onChangeText={setCur} secure />
        <Field label="New password" icon="lock" value={next} onChangeText={setNext} secure placeholder="At least 8 characters" />
        <Field label="Confirm new password" icon="lock" value={next2} onChangeText={setNext2} secure />
        <ErrorBox message={err} />
        <Btn title="Change password" onPress={submit} loading={busy} />
      </Card>
    </Screen>
  );
}
