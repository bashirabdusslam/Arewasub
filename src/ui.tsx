import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text as RNText, TextInput, TextProps, TextStyle,
  TouchableOpacity, View, ViewStyle, KeyboardAvoidingView, Platform, ToastAndroid, Alert, RefreshControl,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import { C, F, NETWORKS, STATUS, TX_TITLES, fmtWhen, naira } from "./theme";
import type { Tx } from "./api";

type W = "regular" | "medium" | "semibold" | "bold" | "extrabold";
export function T({ w = "regular", style, ...p }: TextProps & { w?: W }) {
  return <RNText {...p} style={[{ fontFamily: F[w], color: C.ink }, style]} />;
}

export function toast(msg: string) {
  if (Platform.OS === "android") ToastAndroid.show(msg, ToastAndroid.SHORT);
  else Alert.alert(msg);
}

export async function copy(text: string, label = "Copied") {
  await Clipboard.setStringAsync(text);
  toast(label);
}

export function Screen({ children, refreshing, onRefresh, contentStyle, scroll = true }: {
  children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; contentStyle?: StyleProp<ViewStyle>; scroll?: boolean;
}) {
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: C.bg }, contentStyle]}>{children}</View>;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ padding: 16, paddingBottom: 40, gap: 16 }, contentStyle]}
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

export function Btn({ title, onPress, loading, disabled, variant = "primary", icon, style }: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: "primary" | "ghost" | "danger" | "light" | "gold";
  icon?: keyof typeof Feather.glyphMap; style?: StyleProp<ViewStyle>;
}) {
  const bg = { primary: C.primary, ghost: "#f1f5f9", danger: C.redBg, light: C.arewa50, gold: C.gold400 }[variant];
  const fg = { primary: "#fff", ghost: "#475569", danger: C.red, light: C.primary, gold: C.ink }[variant];
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} disabled={disabled || loading}
      style={[s.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : 1 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {icon ? <Feather name={icon} size={18} color={fg} /> : null}
          <T w="extrabold" style={{ color: fg, fontSize: 15.5 }}>{title}</T>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function Field({ label, icon, secure, right, ...p }: React.ComponentProps<typeof TextInput> & {
  label?: string; icon?: keyof typeof Feather.glyphMap; secure?: boolean; right?: React.ReactNode;
}) {
  const [hide, setHide] = useState(!!secure);
  return (
    <View style={{ gap: 6 }}>
      {label ? <T w="bold" style={s.label}>{label}</T> : null}
      <View style={s.inputWrap}>
        {icon ? <Feather name={icon} size={18} color={C.faint} /> : null}
        <TextInput placeholderTextColor={C.faint} {...p} secureTextEntry={hide}
          style={[{ flex: 1, height: 52, fontFamily: F.semibold, fontSize: 15.5, color: C.ink }, p.style as StyleProp<TextStyle>]} />
        {secure ? (
          <Pressable onPress={() => setHide((h) => !h)} hitSlop={10}><Feather name={hide ? "eye" : "eye-off"} size={18} color={C.faint} /></Pressable>
        ) : right}
      </View>
    </View>
  );
}

export function ErrorBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return <View style={s.errBox}><T w="medium" style={{ color: "#b91c1c", fontSize: 13.5 }}>{message}</T></View>;
}

export function Loading({ label }: { label?: string }) {
  return (
    <View style={{ padding: 40, alignItems: "center", gap: 12 }}>
      <ActivityIndicator color={C.primary} size="large" />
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

export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 4 }}>
      <T w="extrabold" style={{ fontSize: 17 }}>{title}</T>
      {action ? <Pressable onPress={onAction} hitSlop={8}><T w="bold" style={{ color: C.primary, fontSize: 13 }}>{action}</T></Pressable> : null}
    </View>
  );
}

export function NetBadge({ id, size = 40 }: { id: number; size?: number }) {
  const n = NETWORKS[id];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: n?.bg || "#cbd5e1", alignItems: "center", justifyContent: "center" }}>
      <T w="extrabold" style={{ color: n?.fg || "#334155", fontSize: size * 0.27 }}>{n ? (n.name === "9mobile" ? "9MOB" : n.name.toUpperCase()) : "?"}</T>
    </View>
  );
}

export function NetworkPicker({ value, options, onChange }: { value: number; options: number[]; onChange: (n: number) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 10 }}>
      {options.map((id) => {
        const on = id === value;
        return (
          <Pressable key={id} onPress={() => onChange(id)}
            style={[s.netOpt, on && { borderColor: C.primary, backgroundColor: C.arewa50 }]}>
            <NetBadge id={id} size={42} />
            <T w={on ? "extrabold" : "semibold"} style={{ fontSize: 12, marginTop: 6, color: on ? C.primary : C.muted }}>{NETWORKS[id].name}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Bottom sheet modal */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={s.backdrop} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: 20 + insets.bottom }]}>
        <View style={s.grabber} />
        {children}
      </View>
    </Modal>
  );
}

export function ConfirmSheet({ open, total, rows, onCancel, onPay }: {
  open: boolean; total: string; rows: { label: string; value: string }[]; onCancel: () => void; onPay: () => void;
}) {
  return (
    <Sheet open={open} onClose={onCancel}>
      <View style={{ backgroundColor: "#f8fafc", borderRadius: 24, paddingVertical: 22, alignItems: "center", borderWidth: 1, borderColor: C.line }}>
        <T w="extrabold" style={{ fontSize: 11, letterSpacing: 2.5, color: C.faint }}>TOTAL TO PAY</T>
        <T w="extrabold" style={{ fontSize: 36, color: C.primary, marginTop: 4 }}>{total}</T>
      </View>
      <View style={{ marginTop: 10 }}>
        {rows.map((r) => (
          <View key={r.label} style={s.kv}>
            <T w="bold" style={{ fontSize: 12, letterSpacing: 1.2, color: C.faint }}>{r.label.toUpperCase()}</T>
            <T w="extrabold" style={{ fontSize: 14, flexShrink: 1, textAlign: "right" }} numberOfLines={2}>{r.value}</T>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 12, marginTop: 18 }}>
        <Btn title="Cancel" variant="ghost" onPress={onCancel} style={{ flex: 1 }} />
        <Btn title="Pay Now" onPress={onPay} style={{ flex: 1.6 }} />
      </View>
    </Sheet>
  );
}

export function PinPad({ open, amount, loading, error, onCancel, onSubmit }: {
  open: boolean; amount: string; loading: boolean; error?: string; onCancel: () => void; onSubmit: (pin: string) => void;
}) {
  const [pin, setPin] = useState("");
  const last = useRef(error);
  useEffect(() => { if (!open) setPin(""); }, [open]);
  useEffect(() => { if (error && error !== last.current) setPin(""); last.current = error; }, [error]);
  const press = (k: string) => {
    if (loading) return;
    if (k === "del") return setPin((p) => p.slice(0, -1));
    setPin((p) => {
      const n = (p + k).slice(0, 4);
      if (n.length === 4) setTimeout(() => onSubmit(n), 120);
      return n;
    });
  };
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];
  return (
    <Sheet open={open} onClose={() => !loading && onCancel()}>
      <View style={{ alignItems: "center" }}>
        <T w="extrabold" style={{ fontSize: 18 }}>Enter Transaction PIN</T>
        <T style={{ color: C.muted, marginTop: 4, fontSize: 13 }}>Paying <T w="extrabold">{amount}</T></T>
        <View style={{ flexDirection: "row", gap: 16, marginVertical: 20 }}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: i < pin.length ? C.primary : "#e2e8f0" }} />
          ))}
        </View>
        {loading ? <View style={{ flexDirection: "row", gap: 8, alignItems: "center", marginBottom: 8 }}><ActivityIndicator color={C.primary} /><T w="semibold" style={{ color: C.muted }}>Processing…</T></View> : null}
        {error ? <T w="semibold" style={{ color: C.red, marginBottom: 8, textAlign: "center" }}>{error}</T> : null}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {keys.map((k, i) => (
          <View key={i} style={{ width: "33.33%", padding: 6 }}>
            {k === "" ? <View style={{ height: 58 }} /> : (
              <Pressable onPress={() => press(k)} style={({ pressed }) => [s.key, pressed && { backgroundColor: C.arewa100 }]}>
                {k === "del" ? <Feather name="delete" size={22} color={C.ink} /> : <T w="extrabold" style={{ fontSize: 24 }}>{k}</T>}
              </Pressable>
            )}
          </View>
        ))}
      </View>
      <Btn title="Cancel" variant="ghost" onPress={onCancel} disabled={loading} style={{ marginTop: 8 }} />
    </Sheet>
  );
}

export function ResultBox({ status, message, onView }: { status: string; message: string; onView?: () => void }) {
  const st = STATUS[status] || STATUS.pending;
  const icon = status === "success" ? "check-circle" : status === "pending" ? "clock" : "x-circle";
  return (
    <View style={{ backgroundColor: st.bg, borderRadius: 20, padding: 16, gap: 10 }}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
        <Feather name={icon as any} size={22} color={st.color} />
        <View style={{ flex: 1 }}>
          <T w="extrabold" style={{ color: st.color }}>{st.title}</T>
          <T style={{ color: "#334155", fontSize: 13.5, marginTop: 2 }}>{message}</T>
        </View>
      </View>
      {onView ? <Btn title="View receipt" variant="light" onPress={onView} /> : null}
    </View>
  );
}

function txTile(t: { type: string; direction: string }): { icon: keyof typeof Feather.glyphMap; fg: string; bg: string } {
  if (t.type === "airtime") return { icon: "phone", fg: C.arewa600, bg: C.arewa50 };
  if (t.type === "data") return { icon: "wifi", fg: C.sky, bg: C.skyBg };
  if (t.type === "funding") return { icon: "home", fg: C.green, bg: C.greenBg };
  if (t.type === "refund") return { icon: "corner-up-left", fg: C.orange, bg: C.orangeBg };
  if (t.type === "referral" || t.type === "bonus_withdraw") return { icon: "gift", fg: C.green, bg: C.greenBg };
  return t.direction === "credit" ? { icon: "arrow-down-left", fg: C.green, bg: C.greenBg } : { icon: "arrow-up-right", fg: "#475569", bg: "#f1f5f9" };
}

export function TxItem({ t, onPress }: { t: Tx; onPress: () => void }) {
  const credit = t.direction === "credit";
  const tile = txTile(t);
  const st = STATUS[t.status] || { label: t.status, color: C.muted };
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.txRow, pressed && { opacity: 0.85 }]}>
      <View style={[s.txIcon, { backgroundColor: tile.bg }]}><Feather name={tile.icon} size={19} color={tile.fg} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T w="extrabold" style={{ fontSize: 15 }} numberOfLines={1}>{TX_TITLES[t.type] || t.type}</T>
        <T style={{ fontSize: 12.5, color: C.muted }} numberOfLines={1}>{t.description || "—"}</T>
        <T w="medium" style={{ fontSize: 10, color: C.faint, marginTop: 2 }} numberOfLines={1}>REF: {t.reference}</T>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <T w="extrabold" style={{ fontSize: 15, color: credit ? C.green : C.ink }}>{credit ? "+" : "-"}{naira(t.amount)}</T>
        <T w="bold" style={{ fontSize: 11, color: st.color, marginTop: 3 }}>{st.label}</T>
        <T style={{ fontSize: 10.5, color: C.faint, marginTop: 3 }}>{fmtWhen(t.createdAt)}</T>
      </View>
    </Pressable>
  );
}

export function Empty({ icon = "inbox", title, sub }: { icon?: keyof typeof Feather.glyphMap; title: string; sub?: string }) {
  return (
    <Card style={{ alignItems: "center", paddingVertical: 36, gap: 8 }}>
      <Feather name={icon} size={30} color="#cbd5e1" />
      <T w="bold" style={{ color: C.faint }}>{title}</T>
      {sub ? <T style={{ color: C.faint, fontSize: 12.5, textAlign: "center" }}>{sub}</T> : null}
    </Card>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: "#e8edf3" },
  btn: { height: 54, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  label: { fontSize: 11, letterSpacing: 1.4, color: C.faint, textTransform: "uppercase", paddingHorizontal: 2 },
  inputWrap: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  errBox: { backgroundColor: C.redBg, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
  netOpt: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 18, borderWidth: 1.5, borderColor: "transparent", backgroundColor: "#fff" },
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)" },
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 },
  grabber: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "#e2e8f0", marginBottom: 16 },
  kv: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: "#f1f5f9", gap: 16 },
  key: { height: 58, borderRadius: 18, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" },
  txRow: { flexDirection: "row", gap: 12, backgroundColor: "#fff", borderRadius: 22, padding: 14, borderWidth: 1, borderColor: "#e8edf3" },
  txIcon: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", marginTop: 2 },
});
