import React, { useState } from "react";
import { Image, Linking, Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { api } from "../api";
import { useAuth } from "../auth";
import { C } from "../theme";
import { Btn, Card, ErrorBox, Field, Screen, T } from "../ui";

const WA = "2348155429652"; // siteConfig.contact.whatsapp

function Brand({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={{ alignItems: "center", marginTop: 24, marginBottom: 8 }}>
      <Image source={require("../../assets/icon.png")} style={{ width: 76, height: 76, borderRadius: 20 }} />
      <T w="extrabold" style={{ fontSize: 22, marginTop: 14 }}>AREWA<T w="extrabold" style={{ color: C.gold, fontSize: 22 }}>SUB</T></T>
      <T w="extrabold" style={{ fontSize: 24, marginTop: 14 }}>{title}</T>
      <T style={{ color: C.muted, marginTop: 4, textAlign: "center" }}>{sub}</T>
    </View>
  );
}

export function LoginScreen() {
  const nav = useNavigation<any>();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function submit() {
    setErr("");
    if (!email.trim()) return setErr("Enter your email or phone");
    if (!password) return setErr("Enter your password");
    setLoading(true);
    const r = await api<{ token?: string }>("/api/auth/login", { body: { email: email.trim(), password } });
    setLoading(false);
    if (!r.ok) return setErr(r.message);
    if (!r.token) return setErr("Login worked but the server did not return a session. Please update the app.");
    await signIn(r.token);
  }

  return (
    <Screen contentStyle={{ paddingTop: 30 }}>
      <Brand title="Welcome back" sub="Log in to buy data and airtime · Barka da dawowa" />
      <Card style={{ gap: 14 }}>
        <Field label="Email or phone" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com or 080…" autoComplete="username" />
        <Field label="Password" icon="lock" value={password} onChangeText={setPassword} secure placeholder="Your password" autoComplete="password" onSubmitEditing={submit} />
        <ErrorBox message={err} />
        <Btn title="Log in" onPress={submit} loading={loading} />
        <Pressable onPress={() => nav.navigate("Forgot")} style={{ alignSelf: "center", padding: 6 }}>
          <T w="bold" style={{ color: C.primary }}>Forgot password?</T>
        </Pressable>
      </Card>
      <Pressable onPress={() => nav.navigate("Register")} style={{ alignSelf: "center", padding: 8 }}>
        <T style={{ color: C.muted }}>New to AREWASUB? <T w="extrabold" style={{ color: C.primary }}>Create account</T></T>
      </Pressable>
    </Screen>
  );
}

export function RegisterScreen() {
  const nav = useNavigation<any>();
  const { signIn } = useAuth();
  const [f, setF] = useState({ fullName: "", email: "", phone: "", password: "", pin: "", referral: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  async function submit() {
    setErr("");
    if (f.fullName.trim().split(/\s+/).length < 2) return setErr("Enter first and last name");
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setErr("Enter a valid email");
    if (f.password.length < 8) return setErr("Password must be at least 8 characters");
    if (!/^\d{4}$/.test(f.pin)) return setErr("PIN must be exactly 4 digits");
    setLoading(true);
    const r = await api<{ token?: string }>("/api/auth/register", { body: { ...f, fullName: f.fullName.trim(), email: f.email.trim() }, timeoutMs: 45000 });
    setLoading(false);
    if (!r.ok) return setErr(r.message);
    if (!r.token) return setErr("Account created. Please log in.");
    await signIn(r.token);
  }

  return (
    <Screen>
      <Brand title="Create your account" sub="Join AREWASUB and start buying cheap data in minutes." />
      <Card style={{ gap: 14 }}>
        <Field label="Full name" icon="user" value={f.fullName} onChangeText={set("fullName")} placeholder="First and last name" autoComplete="name" />
        <Field label="Email" icon="mail" value={f.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
        <Field label="Phone number" icon="phone" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" placeholder="08012345678" maxLength={14} />
        <Field label="Password" icon="lock" value={f.password} onChangeText={set("password")} secure placeholder="At least 8 characters" />
        <Field label="Transaction PIN (4 digits)" icon="shield" value={f.pin} onChangeText={(v) => set("pin")(v.replace(/\D/g, "").slice(0, 4))} secure keyboardType="number-pad" placeholder="••••" maxLength={4} />
        <Field label="Referral code (optional)" icon="gift" value={f.referral} onChangeText={set("referral")} autoCapitalize="characters" placeholder="e.g. ABCD123" />
        <ErrorBox message={err} />
        <Btn title="Create account" onPress={submit} loading={loading} />
      </Card>
      <Pressable onPress={() => nav.navigate("Login")} style={{ alignSelf: "center", padding: 8 }}>
        <T style={{ color: C.muted }}>Already have an account? <T w="extrabold" style={{ color: C.primary }}>Log in</T></T>
      </Pressable>
    </Screen>
  );
}

export function ForgotScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  async function submit() {
    setErr(""); setMsg("");
    if (!email.trim()) return setErr("Enter your email");
    setLoading(true);
    const r = await api<{ message: string }>("/api/auth/forgot", { body: { email: email.trim() } });
    setLoading(false);
    if (!r.ok) return setErr(r.message);
    setMsg(r.message);
  }
  return (
    <Screen>
      <Brand title="Reset password" sub="Enter the email on your account." />
      <Card style={{ gap: 14 }}>
        <Field label="Email" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
        <ErrorBox message={err} />
        {msg ? <View style={{ backgroundColor: C.greenBg, borderRadius: 16, padding: 14 }}><T w="medium" style={{ color: "#065f46" }}>{msg}</T></View> : null}
        <Btn title="Continue" onPress={submit} loading={loading} />
        <Btn title="Chat on WhatsApp" variant="light" icon="message-circle" onPress={() => Linking.openURL(`https://wa.me/${WA}`)} />
      </Card>
    </Screen>
  );
}
