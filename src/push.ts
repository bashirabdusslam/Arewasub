import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { api } from "./api";

// Firebase Cloud Messaging push notifications (native FCM token, sent to our own backend; no Expo push service).
export const CHANNEL_ID = "arewasub";
const TOKEN_KEY = "aw_push_token";

let handlerSet = false;
export function setupNotificationHandler() {
  if (handlerSet || Platform.OS === "web") return;
  handlerSet = true;
  // Show notifications that arrive while the app is open.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "AREWASUB",
    description: "Wallet funding, purchases and announcements",
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: "#2d2d7f",
    vibrationPattern: [0, 250, 150, 250],
    enableVibrate: true,
    showBadge: true,
  });
}

/**
 * After login: create the channel, ask for POST_NOTIFICATIONS (Android 13+), get the native FCM token
 * and register it with the backend. Safe to call on every app start; silent if the user said no.
 */
// Set by the app lock so the system permission dialog does not count as leaving the app (avoids a circular import).
let graceForPrompt: () => void = () => {};
export function setPromptGrace(fn: () => void) { graceForPrompt = fn; }

export async function registerForPush(): Promise<string | null> {
  if (Platform.OS !== "android") return null;
  try {
    await ensureChannel();
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && perm.canAskAgain) { graceForPrompt(); perm = await Notifications.requestPermissionsAsync(); }
    if (!perm.granted) return null;
    const t = await Notifications.getDevicePushTokenAsync();
    const token = typeof t.data === "string" ? t.data : String(t.data);
    if (!token) return null;
    const r = await api("/api/devices", { method: "POST", body: { token, platform: "android" } });
    if (r.ok) await SecureStore.setItemAsync(TOKEN_KEY, token).catch(() => {});
    return token;
  } catch {
    return null;
  }
}

/** On logout (while the session token is still valid): remove this phone from the user's devices. */
export async function unregisterPush() {
  if (Platform.OS !== "android") return;
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) return;
    await api("/api/devices", { method: "DELETE", body: { token }, timeoutMs: 8000 });
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
  } catch {}
}

/** Listens for token rotation and re-registers. Returns an unsubscribe function. */
export function watchTokenChanges(): () => void {
  if (Platform.OS !== "android") return () => {};
  const sub = Notifications.addPushTokenListener((t) => {
    const token = String(t.data || "");
    if (!token) return;
    api("/api/devices", { method: "POST", body: { token, platform: "android" } })
      .then((r) => { if (r.ok) SecureStore.setItemAsync(TOKEN_KEY, token).catch(() => {}); })
      .catch(() => {});
  });
  return () => sub.remove();
}

/** Where a tapped notification should take the user. */
export function targetOf(resp: Notifications.NotificationResponse | null): { screen: "Receipt"; params: { reference: string } } | { screen: "Notifications" } | null {
  if (!resp) return null;
  const c = resp.notification.request.content;
  const d = (c.data || {}) as Record<string, unknown>;
  // FCM "notification" messages tapped from the tray carry their data in the trigger's remoteMessage
  const trig = resp.notification.request.trigger as unknown as { remoteMessage?: { data?: Record<string, string> } } | null;
  const ref = String(d.ref || trig?.remoteMessage?.data?.ref || "");
  return ref ? { screen: "Receipt", params: { reference: ref } } : { screen: "Notifications" };
}
