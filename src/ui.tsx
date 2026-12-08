import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Modal, Pressable, ScrollView, StyleProp, Text as RNText, TextInput, TextProps, TextStyle,
  View, ViewStyle, KeyboardAvoidingView, Platform, RefreshControl, Animated,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import { C, F, NETWORKS, TX_TITLES, darkOn, fmtWhen, naira, nairaShort, statusOf } from "./theme";
import type { Tx } from "./api";

export type FeatherName = keyof typeof Feather.glyphMap;
type W = "regular" | "medium" | "semibold" | "bold" | "extrabold";

export function T({ w = "regular", style, ...p }: TextProps & { w?: W }) {
  return <RNText {...p} style={[{ fontFamily: F[w], color: C.ink }, style]} />;
}

// ---------- Toast (top pill, like the website's ToastProvider) ----------
let toastListener: ((m: string) => void) | null = null;
export function toast(msg: string) {
  toastListener?.(msg);
}
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    toastListener = (m) => {
      setMsg(m);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setMsg(null), 2200);
    };
    return () => { toastListener = null; };
  }, []);
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: insets.top + 76, alignItems: "center", zIndex: 999, elevation: 30 }}>
      <View style={{ maxWidth: "90%", backgroundColor: "#0f172a", borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10, ...shadow(10) }}>
        <T w="semibold" style={{ color: "#fff", fontSize: 13, textAlign: "center" }}>{msg}</T>
      </View>
    </View>
  );
}

export async function copy(text: string, label = "Copied") {
  await Clipboard.setStringAsync(text);
  toast(label);
}

export function shadow(level = 4, color = "#0f172a"): ViewStyle {
  return { shadowColor: color, shadowOpacity: 0.08 + level * 0.006, shadowRadius: level * 1.6, shadowOffset: { width: 0, height: Math.ceil(level / 2) }, elevation: level };
}

// ---------- Icons used by the website (lucide) mapped to bundled vector icons ----------
const MCI: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  pins: "ticket-outline", exam: "school-outline", sparkles: "creation", contact: "contacts-outline", whatsapp: "whatsapp", facebook: "facebook", instagram: "instagram",
};
const FEATHER: Record<string, FeatherName> = {
  airtime: "smartphone", data: "wifi", cable: "tv", electricity: "zap", a2c: "repeat", sms: "message-square", datapin: "credit-card", more: "grid",
};
export function Icon({ name, size = 22, color }: { name: string; size?: number; color: string }) {
  if (MCI[name]) return <MaterialCommunityIcons name={MCI[name]} size={size + 1} color={color} />;
  return <Feather name={FEATHER[name] || (name as FeatherName)} size={size} color={color} />;
}

// ---------- Layout ----------
export function Screen({ children, refreshing, onRefresh, contentStyle, scroll = true, gap = 16 }: {
  children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; contentStyle?: StyleProp<ViewStyle>; scroll?: boolean; gap?: number;
}) {
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: C.bg }, contentStyle]}>{children}</View>;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 36, gap }, contentStyle]}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} colors={[C.primary]} /> : undefined}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** Page title block used on Services / Fund ("All Services" + subtitle). */
export function PageTitle({ title, sub, size = 22 }: { title: string; sub?: string; size?: number }) {
  return (
    <View style={{ paddingHorizontal: 4 }}>
      <T w="extrabold" style={{ fontSize: size, letterSpacing: -0.3 }}>{title}</T>
      {sub ? <T style={{ fontSize: 13, color: C.muted }}>{sub}</T> : null}
    </View>
  );
}

/** Deep-blue header card at the top of user pages (website PageCard). */
export function PageCard({ icon, title, sub, right, children }: {
  icon: React.ReactNode; title: string; sub: string; right?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <View style={[{ backgroundColor: C.primary, borderRadius: 26, padding: 16, overflow: "hidden" }, shadow(8, "#1d1d55")]}>
      <View style={{ position: "absolute", right: -40, top: -48, width: 144, height: 144, borderRadius: 72, backgroundColor: "rgba(255,255,255,0.06)" }} />
      <View style={{ position: "absolute", left: 40, bottom: -56, width: 112, height: 112, borderRadius: 56, backgroundColor: "rgba(255,255,255,0.05)" }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.15)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }}>{icon}</View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T w="extrabold" style={{ color: "#fff", fontSize: 18, letterSpacing: -0.2 }}>{title}</T>
          <T style={{ color: "rgba(221,224,246,0.85)", fontSize: 13 }}>{sub}</T>
        </View>
        {right}
      </View>
      {children ? <View style={{ marginTop: 16 }}>{children}</View> : null}
    </View>
  );
}

export function Btn({ title, onPress, loading, disabled, variant = "primary", icon, iconRight, style, textStyle }: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: "primary" | "auth" | "ghost" | "danger" | "light" | "gold" | "green";
  icon?: FeatherName; iconRight?: FeatherName; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>;
}) {
  const bg = { primary: C.primary, auth: darkOn() ? "#3a4096" : "#25256a", ghost: C.soft2, danger: C.redBg, light: C.arewa50, gold: C.gold400, green: C.greenBg }[variant];
  const fg = { primary: "#fff", auth: "#fff", ghost: C.body, danger: C.red, light: C.accent, gold: "#12123a", green: C.greenDeep }[variant];
  const raised = variant === "primary" || variant === "auth";
  return (
    <Pressable onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled || loading ? 0.6 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }, raised && shadow(6, "#1d1d55"), style]}>
      {loading && variant !== "auth" ? <ActivityIndicator color={fg} /> : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Feather name={icon} size={18} color={fg} /> : null}
          <T w={variant === "auth" || variant === "ghost" || variant === "green" ? "bold" : "extrabold"} style={[{ color: fg, fontSize: 15 }, textStyle]}>{title}</T>
          {iconRight ? <Feather name={iconRight} size={18} color={fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}

/** Boxed input (website .input). */
export function Field({ label, icon, secure, right, ...p }: React.ComponentProps<typeof TextInput> & {
  label?: string; icon?: FeatherName; secure?: boolean; right?: React.ReactNode;
}) {
  const [hide, setHide] = useState(!!secure);
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      {label ? <T w="medium" style={{ fontSize: 13, color: C.body }}>{label}</T> : null}
      <View style={[s.inputWrap, focus && { borderColor: C.accent }]}>
        {icon ? <Feather name={icon} size={18} color={C.faint} /> : null}
        <TextInput placeholderTextColor={C.faint} {...p} secureTextEntry={hide}
          onFocus={(e) => { setFocus(true); p.onFocus?.(e); }} onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
          style={[{ flex: 1, height: 48, fontFamily: F.medium, fontSize: 15, color: C.ink }, p.style as StyleProp<TextStyle>]} />
        {secure ? (
          <Pressable onPress={() => setHide((h) => !h)} hitSlop={10}><Feather name={hide ? "eye" : "eye-off"} size={17} color={C.faint} /></Pressable>
        ) : right}
      </View>
    </View>
  );
}

/** Underline input used on the website's Sign In / Register (.uline + .uline-label). */
export function ULine({ label, secure, ...p }: React.ComponentProps<typeof TextInput> & { label?: string; secure?: boolean }) {
  const [hide, setHide] = useState(!!secure);
  const [focus, setFocus] = useState(false);
  return (
    <View>
      {label ? <T w="extrabold" style={{ fontSize: 10.5, letterSpacing: 1.7, color: C.faint, textTransform: "uppercase", lineHeight: 16 }}>{label}</T> : null}
      <View style={{ flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: focus ? C.accent : C.line }}>
        <TextInput placeholderTextColor={C.faint} {...p} secureTextEntry={hide}
          onFocus={(e) => { setFocus(true); p.onFocus?.(e); }} onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
          style={[{ flex: 1, height: 44, fontFamily: F.regular, fontSize: 15, color: C.ink, paddingHorizontal: 0 }, p.style as StyleProp<TextStyle>]} />
        {secure ? <Pressable onPress={() => setHide((h) => !h)} hitSlop={10} style={{ padding: 4 }}><Feather name={hide ? "eye" : "eye-off"} size={17} color={C.faint} /></Pressable> : null}
      </View>
    </View>
  );
}

export function ErrorBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return <View style={s.errBox}><T w="medium" style={{ color: darkOn() ? "#f87171" : "#b91c1c", fontSize: 13.5 }}>{message}</T></View>;
}

export function Loading({ label }: { label?: string }) {
  return (
    <View style={{ padding: 40, alignItems: "center", gap: 12 }}>
      <ActivityIndicator color={C.accent} size="large" />
      {label ? <T style={{ color: C.muted }}>{label}</T> : null}
    </View>
  );
}

export function Retry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card style={{ alignItems: "center", gap: 12, paddingVertical: 28 }}>
      <Feather name="wifi-off" size={28} color={C.faint} />
      <T w="semibold" style={{ color: C.muted, textAlign: "center" }}>{message}</T>
      <Btn title="Try again" onPress={onRetry} variant="light" style={{ alignSelf: "stretch" }} />
    </Card>
  );
}

/** Website SectionHead: small uppercase title + "SEE ALL". */
export function SectionHead({ title, action = "See all", onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 4, marginBottom: -2 }}>
      <T w="extrabold" style={{ fontSize: 13, letterSpacing: 2.1, textTransform: "uppercase" }}>{title}</T>
      {onAction ? <Pressable onPress={onAction} hitSlop={10}><T w="extrabold" style={{ color: C.accent, fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase" }}>{action}</T></Pressable> : null}
    </View>
  );
}

export function NetDot({ id, size = 40 }: { id: number; size?: number }) {
  const n = NETWORKS[id];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: n?.bg || "#cbd5e1", alignItems: "center", justifyContent: "center" }}>
      <T w="extrabold" style={{ color: n?.fg || "#334155", fontSize: size * 0.275 }}>{n?.short || "?"}</T>
    </View>
  );
}

/** Website NetworkPicker: translucent row inside the blue PageCard; opens a "Select network" sheet. */
export function NetworkSelect({ value, options, onChange, sub }: { value: number; options: number[]; onChange: (n: number) => void; sub?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 16, padding: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }, pressed && { opacity: 0.9 }]}>
        <NetDot id={value} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T w="extrabold" style={{ color: "#fff", fontSize: 15 }}>{NETWORKS[value]?.name}</T>
          <T style={{ color: "rgba(221,224,246,0.8)", fontSize: 12 }} numberOfLines={1}>{sub || "Tap to change network"}</T>
        </View>
        <Feather name="chevron-down" size={18} color="rgba(221,224,246,0.8)" />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <T w="extrabold" style={{ fontSize: 19, textTransform: "uppercase", letterSpacing: -0.2 }}>Select network</T>
        <T w="bold" style={{ fontSize: 11, letterSpacing: 1.8, color: C.faint, textTransform: "uppercase", marginTop: 2 }}>Choose carrier for recharge</T>
        <View style={{ marginTop: 20, gap: 10 }}>
          {options.map((n) => {
            const on = n === value;
            return (
              <Pressable key={n} onPress={() => { onChange(n); setOpen(false); }}
                style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, padding: 14, backgroundColor: on ? C.gold50 : C.soft, borderWidth: on ? 2 : 1, borderColor: on ? C.gold400 : C.line2 }}>
                <NetDot id={n} />
                <T w="bold" style={{ flex: 1, fontSize: 15 }}>{NETWORKS[n]?.name}</T>
                {on ? <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" }}><Feather name="check" size={14} color="#fff" /></View> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

/** Bottom sheet modal (website Sheet). */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable style={[StyleFill, { backgroundColor: C.overlay }]} onPress={onClose} />
        <View style={[s.sheet, { paddingBottom: 24 + insets.bottom }]}>
          <View style={s.grabber} />
          {children}
        </View>
      </View>
    </Modal>
  );
}
const StyleFill: ViewStyle = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 };

export function ConfirmSheet({ open, total, rows, onCancel, onPay }: {
  open: boolean; total: string; rows: { label: string; value: string }[]; onCancel: () => void; onPay: () => void;
}) {
  return (
    <Sheet open={open} onClose={onCancel}>
      <View style={{ backgroundColor: C.soft, borderRadius: 24, paddingVertical: 24, paddingHorizontal: 16, alignItems: "center", borderWidth: 1, borderColor: C.line2 }}>
        <T w="extrabold" style={{ fontSize: 11, letterSpacing: 2.4, color: C.faint }}>TOTAL TO PAY</T>
        <T w="extrabold" style={{ fontSize: 38, color: C.accent, marginTop: 4, letterSpacing: -0.5 }}>{total}</T>
      </View>
      <View style={{ marginTop: 16 }}>
        {rows.map((r, i) => (
          <View key={r.label} style={[s.kv, i === rows.length - 1 && { borderBottomWidth: 0 }]}>
            <T w="bold" style={{ fontSize: 12, letterSpacing: 1.4, color: C.faint }}>{r.label.toUpperCase()}</T>
            <T w="extrabold" style={{ fontSize: 14, flexShrink: 1, textAlign: "right" }} numberOfLines={1}>{r.value}</T>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
        <Btn title="Cancel" variant="ghost" onPress={onCancel} style={{ flex: 1, height: 56 }} />
        <Btn title="Pay Now" onPress={onPay} style={{ flex: 1.6, height: 56 }} textStyle={{ fontSize: 16 }} />
      </View>
    </Sheet>
  );
}

/** Full-screen PIN keypad (website PurchaseUI PinPad). */
export function PinPad({ open, amount, loading, error, onCancel, onSubmit }: {
  open: boolean; amount: string; loading: boolean; error?: string; onCancel: () => void; onSubmit: (pin: string) => void;
}) {
  const [pin, setPin] = useState("");
  const insets = useSafeAreaInsets();
  const last = useRef(error);
  useEffect(() => { if (!open) setPin(""); }, [open]);
  useEffect(() => { if (error && error !== last.current) setPin(""); last.current = error; }, [error]);
  const press = (k: string) => { if (!loading) setPin((p) => (p.length < 4 ? p + k : p)); };
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];
  return (
    <Modal visible={open} animationType="fade" onRequestClose={() => { if (!loading) onCancel(); }} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: C.card, paddingHorizontal: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }}>
        <Pressable onPress={() => !loading && onCancel()} style={{ alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6 }} hitSlop={10}>
          <Feather name="arrow-left" size={14} color={C.muted} />
          <T w="extrabold" style={{ fontSize: 11, letterSpacing: 1.8, color: C.muted }}>BACK TO DETAILS</T>
        </Pressable>
        <T w="bold" style={{ marginTop: 20, textAlign: "center", fontSize: 17, color: C.muted }}>Authorize <T w="bold" style={{ fontSize: 17 }}>{amount}</T></T>
        <T style={{ marginTop: 4, textAlign: "center", fontSize: 12, color: C.faint }}>Enter your 4-digit transaction PIN</T>
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 16, marginTop: 24 }}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: i < pin.length ? C.primary : C.card, borderWidth: i < pin.length ? 0 : 2, borderColor: C.line }} />
          ))}
        </View>
        <T w="semibold" style={{ marginTop: 12, minHeight: 20, textAlign: "center", fontSize: 13, color: C.red }}>{error || ""}</T>
        <View style={{ flex: 1, justifyContent: "center" }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {keys.map((k, i) => (
              <View key={i} style={{ width: "33.33%", paddingVertical: 2 }}>
                {k === "" ? <View style={{ height: 64 }} /> : (
                  <Pressable onPress={() => (k === "del" ? setPin((p) => p.slice(0, -1)) : press(k))}
                    style={({ pressed }) => [{ height: 64, borderRadius: 16, alignItems: "center", justifyContent: "center" }, pressed && { backgroundColor: C.soft2 }]}>
                    {k === "del" ? <Feather name="delete" size={26} color={C.faint} /> : <T w="bold" style={{ fontSize: 28 }}>{k}</T>}
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Btn title="Cancel" variant="ghost" onPress={onCancel} disabled={loading} style={{ flex: 1, height: 56 }} />
          <Btn title={loading ? "Processing…" : "Authorize"} onPress={() => onSubmit(pin)} disabled={pin.length !== 4 || loading} style={{ flex: 1.6, height: 56 }} textStyle={{ fontSize: 16 }} />
        </View>
      </View>
    </Modal>
  );
}

/** Website ResultBox */
export function ResultBox({ status, message, onView }: { status: string; message: string; onView?: () => void }) {
  const ok = status === "success", pend = status === "pending";
  const bg = ok ? C.greenBg : pend ? C.gold50 : C.redBg;
  const fg = ok ? (!darkOn() ? "#064e3b" : "#34d399") : pend ? (!darkOn() ? C.gold700 : C.gold400) : (!darkOn() ? "#991b1b" : "#f87171");
  const ring = ok ? "#a7f3d0" : pend ? "#fde68a" : "#fecaca";
  return (
    <View style={{ backgroundColor: bg, borderRadius: 16, padding: 16, flexDirection: "row", gap: 12, borderWidth: 1, borderColor: !darkOn() ? ring : "transparent" }}>
      <Feather name={ok ? "check-circle" : pend ? "clock" : "alert-triangle"} size={20} color={fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <T w="semibold" style={{ color: fg, fontSize: 14 }}>{message}</T>
        {onView ? <Pressable onPress={onView} hitSlop={8}><T w="semibold" style={{ color: fg, fontSize: 14, marginTop: 6, textDecorationLine: "underline" }}>View receipt</T></Pressable> : null}
      </View>
    </View>
  );
}

function txTile(t: { type: string; direction: string }): { icon: FeatherName; fg: string; bg: string } {
  if (t.type === "airtime") return { icon: "phone", fg: C.arewa600, bg: C.arewa50 };
  if (t.type === "data") return { icon: "wifi", fg: C.sky, bg: C.skyBg };
  if (t.type === "funding") return { icon: "home", fg: C.green, bg: C.greenBg };
  if (t.type === "refund") return { icon: "corner-up-left", fg: "#f97316", bg: C.orangeBg };
  if (t.type === "referral" || t.type === "bonus_withdraw") return { icon: "gift", fg: C.green, bg: C.greenBg };
  return t.direction === "credit" ? { icon: "arrow-down-left", fg: C.green, bg: C.greenBg } : { icon: "arrow-up-right", fg: C.body, bg: C.soft2 };
}

/** Website TxList row */
export function TxItem({ t, onPress }: { t: Tx; onPress: () => void }) {
  const credit = t.direction === "credit";
  const tile = txTile(t);
  const st = statusOf(t.status);
  const hasBal = t.balanceBefore != null && t.balanceAfter != null;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.txRow, pressed && { transform: [{ scale: 0.99 }] }]}>
      <View style={[s.txIcon, { backgroundColor: tile.bg }]}><Feather name={tile.icon} size={19} color={tile.fg} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T w="extrabold" style={{ fontSize: 15 }} numberOfLines={1}>{TX_TITLES[t.type] || t.type}</T>
        <T style={{ fontSize: 12.5, color: C.muted }} numberOfLines={1}>{t.description || "—"}</T>
        <T w="medium" style={{ fontSize: 10, color: C.faint, marginTop: 2, letterSpacing: 0.4 }} numberOfLines={1}>REF: {t.reference.toUpperCase()}</T>
        {hasBal ? <T w="medium" style={{ fontSize: 10, color: C.faint }}>{nairaShort(t.balanceBefore)} → {nairaShort(t.balanceAfter)}</T> : null}
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <T w="extrabold" style={{ fontSize: 15, color: credit ? C.green : C.ink }}>{credit ? "+" : "-"}{nairaShort(t.amount)}</T>
        <T w="bold" style={{ fontSize: 11, color: st.color, marginTop: 4 }}>{st.label}</T>
        <T style={{ fontSize: 10.5, color: C.faint, marginTop: 4 }}>{fmtWhen(t.createdAt)}</T>
      </View>
    </Pressable>
  );
}

export function TxEmpty({ text = "No transactions yet." }: { text?: string }) {
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 24, paddingVertical: 48, alignItems: "center", borderWidth: 1, borderColor: C.line2 }}>
      <T style={{ fontSize: 14, color: C.muted }}>{text}</T>
    </View>
  );
}

export function Empty({ icon = "inbox", title, sub }: { icon?: FeatherName; title: string; sub?: string }) {
  return (
    <Card style={{ alignItems: "center", paddingVertical: 36, gap: 8 }}>
      <Feather name={icon} size={30} color={C.faint2} />
      <T w="bold" style={{ color: C.faint }}>{title}</T>
      {sub ? <T style={{ color: C.faint, fontSize: 12.5, textAlign: "center" }}>{sub}</T> : null}
    </Card>
  );
}

/** Website CopyPill */
export function CopyPill({ text, dark = true }: { text: string; dark?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <Pressable onPress={async () => { await Clipboard.setStringAsync(text); setDone(true); setTimeout(() => setDone(false), 1500); }}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 32, borderRadius: 16, paddingHorizontal: 12, backgroundColor: dark ? C.chipOn : C.soft2 }}>
      <Feather name={done ? "check" : "copy"} size={13} color={dark ? "#fff" : C.body} />
      <T w="extrabold" style={{ fontSize: 10.5, letterSpacing: 0.9, color: dark ? "#fff" : C.body }}>{done ? "COPIED" : "COPY"}</T>
    </Pressable>
  );
}

export const Spin = Animated.View;
export { naira };

// Styles are getters so they follow the current (light/dark) palette.
export const s = {
  get card(): ViewStyle { return { backgroundColor: C.card, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line2 }; },
  get btn(): ViewStyle { return { height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 }; },
  get inputWrap(): ViewStyle { return { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: darkOn() ? "#11142a" : "#fff", borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 }; },
  get errBox(): ViewStyle { return { backgroundColor: C.redBg, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12 }; },
  get sheet(): ViewStyle { return { backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 12, maxHeight: "92%" }; },
  get grabber(): ViewStyle { return { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 16 }; },
  get kv(): ViewStyle { return { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.divider, gap: 16 }; },
  get txRow(): ViewStyle { return { flexDirection: "row", gap: 12, backgroundColor: C.card, borderRadius: 22, padding: 14, borderWidth: 1, borderColor: C.line2 }; },
  get txIcon(): ViewStyle { return { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", marginTop: 2 }; },
};
