import React, { useState } from "react";
import { Image, Linking, Pressable, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { api, API_BASE } from "../api";
import { useAuth } from "../auth";
import { C, darkOn } from "../theme";
import { Btn, ErrorBox, Screen, T, ULine } from "../ui";

const WA = "2348155429652"; // siteConfig.contact.whatsapp
const PHONE = "08155429652";

/** Website components/AuthShell.tsx (mobile layout) */
function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Screen gap={0} contentStyle={{ paddingHorizontal: 24, paddingTop: 56, paddingBottom: 40 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 32 }}>
        <Image source={require("../../assets/icon.png")} style={{ width: 36, height: 36, borderRadius: 10 }} />
        <T w="extrabold" style={{ fontSize: 18, letterSpacing: -0.3, color: darkOn() ? C.ink : "#1d1d55" }}>AREWA<T w="extrabold" style={{ fontSize: 18, color: C.gold }}>SUB</T></T>
      </View>
      <T w="extrabold" style={{ fontSize: 30, letterSpacing: -0.6, lineHeight: 36 }}>{title}</T>
      <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <T w="bold" style={{ fontSize: 12.5 }}>Need help? Contact us</T>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable onPress={() => Linking.openURL(`https://wa.me/${WA}`)} accessibilityLabel="WhatsApp" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.greenBg, alignItems: "center", justifyContent: "center" }}>
            <MaterialCommunityIcons name="whatsapp" size={19} color={C.green} />
          </Pressable>
          <Pressable onPress={() => Linking.openURL(`tel:${PHONE}`)} accessibilityLabel="Call" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.arewa50, alignItems: "center", justifyContent: "center" }}>
            <Feather name="phone" size={16} color={C.accent} />
          </Pressable>
        </View>
      </View>
      <View style={{ marginTop: 12, height: 3, width: 28, borderRadius: 2, backgroundColor: darkOn() ? "#3a4096" : "#25256a" }} />
      {subtitle ? <T style={{ marginTop: 16, fontSize: 14, color: C.muted, lineHeight: 20 }}>{subtitle}</T> : null}
      <View style={{ marginTop: 28 }}>{children}</View>
      {footer ? <View style={{ marginTop: 28, alignItems: "center" }}>{footer}</View> : null}
    </Screen>
  );
}

const Link = ({ text, onPress, pre }: { text: string; onPress: () => void; pre?: string }) => (
  <Pressable onPress={onPress} hitSlop={8}>
    <T style={{ fontSize: 14.5, color: C.muted }}>{pre}<T w="bold" style={{ fontSize: 14.5, color: darkOn() ? C.accent : "#25256a" }}>{text}</T></T>
  </Pressable>
);

/** Website /login (LoginForm) */
export function LoginScreen() {
  const nav = useNavigation<any>();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [ticket, setTicket] = useState<string | null>(null);
  const [code, setCode] = useState("");

  async function submit() {
    setErr("");
    if (!email.trim()) return setErr("Enter your email or phone");
    if (!password) return setErr("Enter your password");
    setLoading(true);
    const r = await api<{ token?: string; needs2fa?: boolean; ticket?: string }>("/api/auth/login", { body: { email: email.trim(), password } });
    setLoading(false);
    if (!r.ok) return setErr(r.message || "Login failed");
    if (r.needs2fa && r.ticket) { setTicket(r.ticket); setPassword(""); return; }
    if (!r.token) return setErr("Login worked but the server did not return a session. Please update the app.");
    await signIn(r.token);
  }

  async function submitCode() {
    setErr("");
    if (code.trim().length < 6) return setErr("Enter the 6-digit code");
    setLoading(true);
    const r = await api<{ token?: string; restart?: boolean }>("/api/auth/login/2fa", { body: { ticket, code: code.trim() } });
    setLoading(false);
    if (!r.ok) {
      if ((r as any).status === 401 && /expired/i.test(r.message)) { setTicket(null); setCode(""); }
      return setErr(r.message || "Wrong code");
    }
    if (!r.token) return setErr("Login worked but the server did not return a session. Please update the app.");
    await signIn(r.token);
  }

  if (ticket) {
    return (
      <AuthShell title="Verify." footer={<Link text="Back to Sign In" onPress={() => { setTicket(null); setCode(""); setErr(""); }} />}>
        <View style={{ gap: 28 }}>
          <ULine label="Two-factor code" value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="6-digit code or backup code" autoComplete="one-time-code" onSubmitEditing={submitCode} />
          <T style={{ fontSize: 12.5, color: C.muted }}>Open your authenticator app and type the code for AREWASUB.</T>
          <ErrorBox message={err} />
          <Btn variant="auth" title={loading ? "Checking…" : "Verify"} iconRight={loading ? undefined : "arrow-right"} onPress={submitCode} loading={loading} style={{ borderRadius: 12 }} />
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Sign In." footer={<Link text="Create New Account" onPress={() => nav.navigate("Register")} />}>
      <View style={{ gap: 28 }}>
        <ULine label="Identity" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email or phone number" autoComplete="username" />
        <View>
          <ULine label="Secret" value={password} onChangeText={setPassword} secure placeholder="Enter password" autoComplete="password" onSubmitEditing={submit} />
          <Pressable onPress={() => nav.navigate("Forgot")} style={{ marginTop: 12, alignSelf: "flex-start" }} hitSlop={8}>
            <T w="bold" style={{ fontSize: 12.5 }}>Forgot Password?</T>
          </Pressable>
        </View>
        <ErrorBox message={err} />
        <Btn variant="auth" title={loading ? "Signing in…" : "Login Account"} iconRight={loading ? undefined : "arrow-right"} onPress={submit} loading={loading} style={{ borderRadius: 12 }} />
      </View>
    </AuthShell>
  );
}

/** Website /register (RegisterForm) */
export function RegisterScreen() {
  const nav = useNavigation<any>();
  const { signIn } = useAuth();
  const [f, setF] = useState({ first: "", last: "", email: "", phone: "", password: "", pin: "", referral: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  async function submit() {
    setErr("");
    const fullName = `${f.first.trim()} ${f.last.trim()}`.trim();
    if (!f.first.trim() || !f.last.trim()) return setErr("Enter your first name and surname");
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setErr("Enter a valid email");
    if (f.phone.replace(/\D/g, "").length < 10) return setErr("Enter a valid phone number");
    if (!/^\d{4}$/.test(f.pin)) return setErr("PIN must be exactly 4 digits");
    if (f.password.length < 8) return setErr("Password must be at least 8 characters");
    setLoading(true);
    const r = await api<{ token?: string }>("/api/auth/register", {
      body: { fullName, email: f.email.trim(), phone: f.phone.trim(), password: f.password, pin: f.pin, referral: f.referral.trim() }, timeoutMs: 45000,
    });
    setLoading(false);
    if (!r.ok) return setErr(r.message || "Could not create account");
    if (!r.token) return setErr("Account created. Please log in.");
    await signIn(r.token);
  }

  return (
    <AuthShell title="Register." footer={<Link pre="Already registered? " text="Sign in" onPress={() => nav.navigate("Login")} />}>
      <View style={{ gap: 24 }}>
        <View style={{ flexDirection: "row", gap: 20 }}>
          <View style={{ flex: 1 }}><ULine label="First name" value={f.first} onChangeText={set("first")} placeholder="Your first name" autoComplete="given-name" /></View>
          <View style={{ flex: 1 }}><ULine label="Surname" value={f.last} onChangeText={set("last")} placeholder="Your surname" autoComplete="family-name" /></View>
        </View>
        <ULine value={f.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" autoComplete="email" />
        <ULine value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" placeholder="Phone number" autoComplete="tel" maxLength={16} />
        <ULine label="Transaction PIN to authorize purchases" value={f.pin} onChangeText={(v) => set("pin")(v.replace(/\D/g, "").slice(0, 4))} secure keyboardType="number-pad" placeholder="Transaction PIN (4 digits)" maxLength={4} />
        <ULine label="Password must be at least 8 characters (e.g. Arewa2026)" value={f.password} onChangeText={set("password")} secure placeholder="Login password" autoComplete="new-password" />
        <ULine label="Referral" value={f.referral} onChangeText={(v) => set("referral")(v.toUpperCase())} autoCapitalize="characters" placeholder="Referral code (optional)" />
        <ErrorBox message={err} />
        <Btn variant="auth" title={loading ? "Creating your account…" : "Complete Registration"} onPress={submit} loading={loading} style={{ borderRadius: 12 }} />
        <T style={{ textAlign: "center", fontSize: 11.5, color: C.faint }}>
          By signing up you agree to our <T style={{ fontSize: 11.5, color: C.faint, textDecorationLine: "underline" }} onPress={() => Linking.openURL(`${API_BASE}/terms`)}>Terms</T> and <T style={{ fontSize: 11.5, color: C.faint, textDecorationLine: "underline" }} onPress={() => Linking.openURL(`${API_BASE}/privacy`)}>Privacy Policy</T>.
        </T>
      </View>
    </AuthShell>
  );
}

/** Website /forgot-password (ForgotForm) */
export function ForgotScreen() {
  const nav = useNavigation<any>();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  async function submit() {
    setErr(""); setMsg("");
    if (!email.trim()) return setErr("Enter your account email");
    setLoading(true);
    const r = await api<{ message: string }>("/api/auth/forgot", { body: { email: email.trim() } });
    setLoading(false);
    if (!r.ok) return setErr(r.message);
    setMsg(r.message || "Request received");
  }
  return (
    <AuthShell title="Reset Password." subtitle="Enter your account email and our support team will help you get back in."
      footer={<Link text="Back to Sign In" onPress={() => nav.navigate("Login")} />}>
      <View style={{ gap: 28 }}>
        <ULine label="Identity" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Your account email" />
        <ErrorBox message={err} />
        {msg ? <View style={{ backgroundColor: C.arewa50, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 }}><T style={{ fontSize: 14, color: darkOn() ? C.accent : "#25256a" }}>{msg}</T></View> : null}
        <Btn variant="auth" title="Send Request" onPress={submit} loading={loading} style={{ borderRadius: 12 }} />
        <Btn variant="green" icon="message-circle" title="Contact support on WhatsApp" style={{ height: 48, borderRadius: 12, marginTop: -8 }} textStyle={{ fontSize: 14 }}
          onPress={() => Linking.openURL(`https://wa.me/${WA}?text=${encodeURIComponent("Hello, I need help resetting my password.")}`)} />
      </View>
    </AuthShell>
  );
}
