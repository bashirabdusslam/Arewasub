import React, { useCallback, useState } from "react";
import { Alert, Linking, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import Constants from "expo-constants";
import { api, API_BASE, saveToken } from "../api";
import { useAuth } from "../auth";
import { usePrefs, ThemeMode } from "../prefs";
import { C, darkOn, fmtWhen, naira } from "../theme";
import { Btn, CopyPill, ErrorBox, FeatherName, Field, Icon, Loading, PageTitle, Screen, SectionHead, T, copy, shadow, toast } from "../ui";
import { SERVICE_TILES, ServiceGrid } from "./Home";

const version = Constants.expoConfig?.version || "1.1.0";

function Row({ icon, label, onPress, danger }: { icon: FeatherName; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14 }, pressed && { backgroundColor: C.soft }]}>
      <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: danger ? C.redBg : C.soft, borderWidth: danger ? 0 : 1, borderColor: C.line2 }}>
        <Feather name={icon} size={17} color={danger ? "#ef4444" : C.muted} />
      </View>
      <T w="bold" style={{ flex: 1, fontSize: 14.5, color: danger ? C.red : C.ink }}>{label}</T>
      <Feather name="chevron-right" size={17} color={danger ? "#fca5a5" : C.faint2} />
    </Pressable>
  );
}
const Group = ({ children }: { children: React.ReactNode }) => (
  <View style={{ backgroundColor: C.card, borderRadius: 24, borderWidth: 1, borderColor: C.line2, overflow: "hidden" }}>{children}</View>
);
const Divider = () => <View style={{ height: 1, backgroundColor: C.divider }} />;

/** Website components/app/Appearance.tsx */
function Appearance() {
  const { mode, setMode } = usePrefs();
  const opts: { k: ThemeMode; label: string; icon: FeatherName }[] = [
    { k: "light", label: "Light", icon: "sun" }, { k: "dark", label: "Dark", icon: "moon" }, { k: "system", label: "System", icon: "monitor" },
  ];
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line2 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Feather name="droplet" size={18} color={C.muted} />
        <T w="extrabold" style={{ fontSize: 15 }}>Appearance</T>
      </View>
      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        {opts.map((o) => {
          const on = mode === o.k;
          return (
            <Pressable key={o.k} onPress={() => setMode(o.k)} style={{ flex: 1, alignItems: "center", gap: 6, borderRadius: 16, paddingVertical: 14, backgroundColor: on ? C.arewa50 : C.card, borderWidth: on ? 2 : 1, borderColor: on ? C.arewa600 : C.line }}>
              <Feather name={o.icon} size={19} color={on ? C.accent : C.muted} />
              <T w="bold" style={{ fontSize: 12.5, color: on ? C.accent : C.muted }}>{o.label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Website /dashboard/profile */
export function ProfileScreen() {
  const nav = useNavigation<any>();
  const { me, signOut } = useAuth();
  if (!me) return <Screen><Loading /></Screen>;
  const u = me.user;
  const since = new Date(u.createdAt).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "Africa/Lagos" });
  const deact = `https://wa.me/${me.contact.whatsapp}?text=${encodeURIComponent(`Hello, I want to deactivate my AREWASUB account (${u.email}).`)}`;
  return (
    <Screen>
      <View style={[{ backgroundColor: C.primary, borderRadius: 26, padding: 20, overflow: "hidden" }, shadow(8, "#1d1d55")]}>
        <View style={{ position: "absolute", right: -40, top: -48, width: 144, height: 144, borderRadius: 72, backgroundColor: "rgba(255,255,255,0.06)" }} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(255,255,255,0.15)", borderWidth: 2, borderColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" }}><Feather name="user" size={26} color="#fff" /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T w="extrabold" style={{ color: "#fff", fontSize: 19 }} numberOfLines={1}>{u.fullName}</T>
            <T style={{ color: "rgba(221,224,246,0.8)", fontSize: 12.5 }}>Referral code · <T w="bold" style={{ color: C.gold300, fontSize: 12.5 }}>{u.referralCode}</T></T>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          {[["ACCOUNT TYPE", u.role === "admin" ? "Admin" : "Customer"], ["MEMBER SINCE", since]].map(([k, v]) => (
            <View key={k} style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 }}>
              <T w="extrabold" style={{ fontSize: 9.5, letterSpacing: 1.7, color: "rgba(221,224,246,0.7)" }}>{k}</T>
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
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.soft, borderWidth: 1, borderColor: C.line2, alignItems: "center", justifyContent: "center" }}><Feather name={r.icon} size={18} color={C.muted} /></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T w="extrabold" style={{ fontSize: 9.5, letterSpacing: 1.5, color: C.faint }}>{r.label}</T>
                <T w="bold" style={{ fontSize: 15 }} numberOfLines={1}>{r.value}</T>
              </View>
              <CopyPill text={r.value} dark={false} />
            </View>
          </View>
        ))}
      </Group>

      <Appearance />

      <Group>
        <Row icon="lock" label="Security · Change password" onPress={() => nav.navigate("ChangePassword")} />
        <Divider />
        <Row icon="shield" label="Transaction PIN" onPress={() => nav.navigate("ChangePin")} />
        <Divider />
        <Row icon="lock" label="App lock · Kulle app" onPress={() => nav.navigate("AppLock")} />
        <Divider />
        <Row icon="gift" label="My Rewards" onPress={() => nav.navigate("Referral")} />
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

      <Pressable onPress={() => Alert.alert("Sign out", "Do you want to sign out?", [{ text: "Cancel", style: "cancel" }, { text: "Sign out", style: "destructive", onPress: () => { signOut(); } }])}
        style={{ height: 56, borderRadius: 16, backgroundColor: C.redBg, borderWidth: 1, borderColor: darkOn() ? "transparent" : "#fee2e2", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Feather name="log-out" size={18} color={C.red} />
        <T w="extrabold" style={{ fontSize: 15, color: C.red }}>Sign Out</T>
      </Pressable>
      <Pressable onPress={() => Alert.alert("Sign out of all devices", "This signs your account out on every phone and browser, including this one.", [
          { text: "Cancel", style: "cancel" },
          { text: "Sign out everywhere", style: "destructive", onPress: async () => {
            const r = await api("/api/auth/logout-all", { body: {} });
            if (!r.ok) { toast(r.message || "Could not sign out everywhere"); return; }
            signOut({ expired: true });
          } },
        ])}
        style={{ height: 44, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 }}>
        <Feather name="smartphone" size={15} color={C.red} />
        <T w="bold" style={{ fontSize: 13, color: C.red }}>Sign out of all devices</T>
      </Pressable>

      <View style={{ alignItems: "center", paddingTop: 4, paddingBottom: 8 }}>
        <T w="extrabold" style={{ fontSize: 15, color: darkOn() ? C.ink : "#1d1d55" }}>AREWA<T w="extrabold" style={{ fontSize: 15, color: C.gold }}>SUB</T></T>
        <T w="semibold" style={{ fontSize: 12, color: C.faint }}>AREWASUB v{version}</T>
      </View>
    </Screen>
  );
}

/** Website /dashboard/referral */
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
  const copyBtn = (text: string, label: string) => (
    <Pressable onPress={() => copy(text, label)} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>
      <Feather name="copy" size={14} color={C.accent} /><T w="semibold" style={{ fontSize: 12, color: C.accent }}>Copy</T>
    </Pressable>
  );
  return (
    <Screen>
      <T w="extrabold" style={{ fontSize: 24, letterSpacing: -0.4 }}>Invite & earn</T>
      <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 20, gap: 16, borderWidth: 1, borderColor: C.line2 }}>
        <T style={{ color: C.muted, fontSize: 14 }}>Earn <T w="bold" style={{ fontSize: 14 }}>{naira(me.settings.referralBonusAmount)}</T> when someone you invite funds their wallet for the first time.</T>
        <View>
          <T w="medium" style={{ fontSize: 13, color: C.body, marginBottom: 8 }}>Your referral code</T>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: C.arewa50, borderRadius: 12, padding: 12 }}>
            <T w="extrabold" style={{ fontSize: 20, letterSpacing: 2.5 }}>{u.referralCode}</T>
            {copyBtn(u.referralCode, "Code copied")}
          </View>
        </View>
        <View>
          <T w="medium" style={{ fontSize: 13, color: C.body, marginBottom: 8 }}>Your invite link</T>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, backgroundColor: C.arewa50, borderRadius: 12, padding: 12 }}>
            <T style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>{me.referral.link}</T>
            {copyBtn(me.referral.link, "Link copied")}
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          {[["Invited", String(me.referral.invited), C.arewa50], ["Funded", String(me.referral.funded), C.arewa50], ["Bonus", naira(u.referralBonus), C.gold100]].map(([k, v, bg]) => (
            <View key={k} style={{ flex: 1, backgroundColor: bg, borderRadius: 12, padding: 12, alignItems: "center" }}>
              <T w="extrabold" style={{ fontSize: 20 }} numberOfLines={1} adjustsFontSizeToFit>{v}</T>
              <T style={{ fontSize: 12, color: C.arewa600 }}>{k}</T>
            </View>
          ))}
        </View>
        <Btn title={busy ? "Moving…" : "Move bonus to wallet"} variant="gold" loading={busy} disabled={u.referralBonus <= 0} onPress={move} style={{ height: 48, borderRadius: 12 }} />
        {msg ? <T style={{ textAlign: "center", color: C.arewa600, fontSize: 13.5 }}>{msg}</T> : null}
      </View>
    </Screen>
  );
}

/** Website /dashboard/notifications */
type AppNotification = { id: number; kind: string; title: string; body: string; ref: string | null; createdAt: string };

export function NotificationsScreen() {
  const { me } = useAuth();
  const nav = useNavigation<any>();
  const [list, setList] = useState<AppNotification[] | null>(null);
  const [announcement, setAnnouncement] = useState<string>(me?.settings.announcement || "");
  const [err, setErr] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const r = await api<{ announcement: string; notifications: AppNotification[] }>("/api/notifications");
    if (r.ok) { setList(r.notifications || []); setAnnouncement(r.announcement || ""); setErr(""); }
    else { setErr(r.message); setList((l) => l || []); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const a = announcement || me?.settings.announcement;
  const empty = list !== null && !list.length && !a;
  return (
    <Screen gap={14} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}>
      <T w="extrabold" style={{ fontSize: 26, letterSpacing: -0.5, paddingHorizontal: 4, marginBottom: 6 }}>Notifications</T>
      {a ? (
        <View style={{ flexDirection: "row", gap: 12, backgroundColor: C.card, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line2 }}>
          <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: C.gold100, alignItems: "center", justifyContent: "center" }}><Feather name="volume-2" size={19} color={C.gold700} /></View>
          <View style={{ flex: 1 }}>
            <T w="extrabold" style={{ fontSize: 14 }}>Announcement</T>
            <T style={{ fontSize: 13.5, color: C.body, marginTop: 2, lineHeight: 21 }}>{a}</T>
          </View>
        </View>
      ) : null}
      {list === null && !err ? <Loading /> : null}
      {err && !list?.length ? <ErrorBox message={err} /> : null}
      {list?.map((n) => {
        const failed = n.kind === "purchase" && /fail/i.test(n.title);
        const icon: FeatherName = n.kind === "funding" ? "credit-card" : n.kind === "purchase" ? (failed ? "x-circle" : "check-circle") : "bell";
        const fg = n.kind === "admin" ? C.arewa600 : failed ? C.red : C.green;
        const bg = n.kind === "admin" ? C.arewa50 : failed ? C.redBg : C.greenBg;
        return (
          <Pressable key={n.id} disabled={!n.ref} onPress={() => n.ref && nav.navigate("Receipt", { reference: n.ref })}
            style={({ pressed }) => [{ flexDirection: "row", gap: 12, backgroundColor: C.card, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line2 }, pressed && { opacity: 0.85 }]}>
            <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}><Feather name={icon} size={19} color={fg} /></View>
            <View style={{ flex: 1 }}>
              <T w="extrabold" style={{ fontSize: 14 }}>{n.title}</T>
              <T style={{ fontSize: 13.5, color: C.body, marginTop: 2, lineHeight: 20 }}>{n.body}</T>
              <T style={{ fontSize: 11.5, color: C.faint, marginTop: 6 }}>{fmtWhen(n.createdAt)}{n.ref ? "  ·  View receipt" : ""}</T>
            </View>
          </Pressable>
        );
      })}
      {empty ? (
        <View style={{ alignItems: "center", paddingVertical: 80 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.soft2, alignItems: "center", justifyContent: "center" }}><Feather name="bell" size={30} color={C.faint2} /></View>
          <T w="bold" style={{ marginTop: 16, color: C.faint, fontSize: 15 }}>No notifications</T>
          <T style={{ marginTop: 4, color: C.faint, fontSize: 12.5 }}>Updates and announcements will show here.</T>
        </View>
      ) : null}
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

/** Website /dashboard/support */
export function SupportScreen() {
  const { me } = useAuth();
  const [open, setOpen] = useState<number | null>(null);
  const c = me?.contact || { phone: "08155429652", whatsapp: "2348155429652", email: "support@arewasub.com.ng", address: "", facebook: "", instagram: "" };
  const wa = `https://wa.me/${c.whatsapp}`;
  const links: { label: string; sub: string; href: string; icon: string; fg: string; bg: string }[] = [
    { label: "WhatsApp", sub: "Direct Message", href: wa, icon: "message-circle", fg: C.green, bg: C.greenBg },
    ...(c.facebook ? [{ label: "Facebook", sub: "Direct Message", href: c.facebook, icon: "users", fg: "#2563eb", bg: C.blueBg }] : []),
    ...(c.instagram ? [{ label: "Instagram", sub: "Direct Message", href: c.instagram, icon: "at-sign", fg: "#db2777", bg: C.pinkBg }] : []),
    { label: "Email", sub: "Send a message", href: `mailto:${c.email}`, icon: "mail", fg: C.muted, bg: C.soft2 },
    { label: "Call us", sub: c.phone, href: `tel:${c.phone}`, icon: "phone", fg: C.arewa600, bg: C.arewa50 },
  ];
  return (
    <Screen gap={24}>
      <Pressable onPress={() => Linking.openURL(wa)} style={[{ backgroundColor: C.primary, borderRadius: 26, padding: 20, flexDirection: "row", gap: 14, overflow: "hidden" }, shadow(8, "#1d1d55")]}>
        <View style={{ position: "absolute", right: -40, top: -48, width: 144, height: 144, borderRadius: 72, backgroundColor: "rgba(255,255,255,0.06)" }} />
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.15)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }}><Feather name="headphones" size={22} color="#fff" /></View>
        <View style={{ flex: 1 }}>
          <T w="extrabold" style={{ color: "#fff", fontSize: 19 }}>Need help?</T>
          <T style={{ color: "rgba(221,224,246,0.85)", fontSize: 13, marginTop: 4, lineHeight: 18 }}>Chat with us for help with your account or any issue you are facing. Muna nan don taimaka maka.</T>
        </View>
        <Feather name="chevron-right" size={18} color="rgba(221,224,246,0.7)" style={{ marginTop: 4 }} />
      </Pressable>
      <View style={{ gap: 14 }}>
        <SectionHead title="Direct Connect" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6, marginTop: -6 }}>
          {links.map((l, i) => (
            <View key={l.label} style={{ width: i === links.length - 1 && links.length % 2 ? "100%" : "50%", padding: 6 }}>
              <Pressable onPress={() => Linking.openURL(l.href).catch(() => toast("Could not open"))} style={({ pressed }) => [{ backgroundColor: C.card, borderRadius: 24, paddingVertical: 20, paddingHorizontal: 12, alignItems: "center", borderWidth: 1, borderColor: C.line2 }, pressed && { transform: [{ scale: 0.98 }] }]}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: l.bg, alignItems: "center", justifyContent: "center" }}><Feather name={l.icon as FeatherName} size={20} color={l.fg} /></View>
                <T w="extrabold" style={{ marginTop: 12, fontSize: 15 }}>{l.label}</T>
                <T w="bold" style={{ fontSize: 11.5, color: l.fg, marginTop: 2 }} numberOfLines={1}>{l.sub}</T>
              </Pressable>
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: 14 }}>
        <SectionHead title="Answered Questions" />
        <View style={{ gap: 10 }}>
          {FAQ.map(([q, a], i) => (
            <Pressable key={q} onPress={() => setOpen(open === i ? null : i)} style={{ backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: open === i ? C.arewa200 : C.line2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 16 }}>
                <T w="bold" style={{ flex: 1, fontSize: 14 }}>{q}</T>
                <Feather name={open === i ? "chevron-up" : "chevron-down"} size={18} color={C.faint} />
              </View>
              {open === i ? <T style={{ paddingHorizontal: 16, paddingBottom: 16, color: C.body, fontSize: 13.5, lineHeight: 21 }}>{a}</T> : null}
            </Pressable>
          ))}
        </View>
      </View>
    </Screen>
  );
}

// Website config/site.ts SERVICES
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

/** Website /dashboard/services */
export function ServicesScreen() {
  return (
    <Screen gap={24}>
      <PageTitle title="All Services" sub="Everything you can pay for on AREWASUB" />
      <View style={{ backgroundColor: C.card, borderRadius: 26, paddingVertical: 20, paddingHorizontal: 8, borderWidth: 1, borderColor: C.line2 }}>
        <ServiceGrid tiles={SERVICE_TILES.filter((t) => t.key !== "more")} />
      </View>
      <View style={{ gap: 14 }}>
        <SectionHead title="About each service" />
        <View style={{ gap: 10 }}>
          {SERVICES.map((s) => (
            <View key={s.title} style={{ backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line2 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <T w="extrabold" style={{ fontSize: 14.5 }}>{s.title}</T>
                <View style={{ backgroundColor: s.live ? C.greenBg : C.soft2, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 2 }}>
                  <T w="extrabold" style={{ fontSize: 10, letterSpacing: 1, color: s.live ? C.greenDeep : C.faint }}>{s.live ? "LIVE" : "SOON"}</T>
                </View>
              </View>
              <T style={{ fontSize: 13, color: C.muted, marginTop: 4, lineHeight: 20 }}>{s.desc}</T>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

export function ChangePinScreen() {
  const nav = useNavigation<any>();
  const { me, refreshMe } = useAuth();
  const creating = me?.user.hasPin === false;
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
    toast(creating ? "Transaction PIN created" : "Transaction PIN changed");
    refreshMe();
    nav.navigate("Profile");
  }
  const digits = (f: (v: string) => void) => (v: string) => f(v.replace(/\D/g, "").slice(0, 4));
  return (
    <Screen>
      <PageTitle title={creating ? "Create PIN · Kirkiri PIN" : "Transaction PIN"} sub="Your 4-digit PIN confirms every purchase and unlocks the app." />
      <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, gap: 14, borderWidth: 1, borderColor: C.line2 }}>
        <Field label="Account password" icon="lock" value={password} onChangeText={setPassword} secure />
        <Field label="New PIN" icon="shield" value={pin} onChangeText={digits(setPin)} secure keyboardType="number-pad" maxLength={4} placeholder="••••" />
        <Field label="Confirm new PIN" icon="shield" value={pin2} onChangeText={digits(setPin2)} secure keyboardType="number-pad" maxLength={4} placeholder="••••" />
        <ErrorBox message={err} />
        <Btn title="Save PIN" onPress={submit} loading={busy} />
      </View>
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
    const r = await api<{ token?: string }>("/api/me/password", { body: { currentPassword: cur, newPassword: next } });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    // The server signs out every other device and gives this phone a fresh session.
    if (r.token) await saveToken(r.token);
    toast("Password changed. Other devices were signed out.");
    nav.navigate("Profile");
  }
  return (
    <Screen>
      <PageTitle title="Change Password" sub="Keep your account safe." />
      <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, gap: 14, borderWidth: 1, borderColor: C.line2 }}>
        <Field label="Current password" icon="lock" value={cur} onChangeText={setCur} secure />
        <Field label="New password" icon="lock" value={next} onChangeText={setNext} secure placeholder="At least 8 characters" />
        <Field label="Confirm new password" icon="lock" value={next2} onChangeText={setNext2} secure />
        <ErrorBox message={err} />
        <Btn title="Change password" onPress={submit} loading={busy} />
      </View>
    </Screen>
  );
}

