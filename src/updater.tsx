import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Image, Modal, Platform, Pressable, ScrollView, View } from "react-native";
import Constants from "expo-constants";
import * as FileSystem from "expo-file-system/legacy";
import { File } from "expo-file-system";
import * as Crypto from "expo-crypto";
import * as IntentLauncher from "expo-intent-launcher";
import { expectExternal } from "./applock";
import * as SecureStore from "expo-secure-store";
import { API_BASE, AppVersion } from "./api";
import { C } from "./theme";
import { Btn, T, shadow } from "./ui";

// In-app updates without Expo/EAS: the server says which versionCode is current; if it is newer than this build,
// we download the APK and hand it to the Android package installer.
export const APP_VERSION_CODE = Number(
  Constants.expoConfig?.android?.versionCode || (Constants.expoConfig?.extra as any)?.versionCode || 0,
);
const CHECK_EVERY_MS = 3 * 60 * 60 * 1000; // on resume, at most every 3 hours
const LATER_KEY = "aw_update_later";
const FLAG_GRANT_READ_URI_PERMISSION = 1;
const FLAG_ACTIVITY_NEW_TASK = 0x10000000;

// Updates are only ever downloaded from our own site, and only installed if the file's SHA-256 matches the server's.
const APK_HOSTS = ["arewasub.vercel.app", "arewasub.com.ng", "www.arewasub.com.ng"];

export function isAllowedApkUrl(u: string): boolean {
  const m = /^https:\/\/([^/:@?#]+)(?::443)?(\/[^?#]*)?(?:[?#].*)?$/i.exec(String(u || ""));
  return !!m && APK_HOSTS.includes(m[1].toLowerCase()) && /\.apk$/i.test(m[2] || "");
}

async function sha256OfFile(uri: string): Promise<string> {
  const buf = await new File(uri).arrayBuffer();
  const d = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, new Uint8Array(buf));
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function fetchVersion(): Promise<AppVersion | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 15000);
    const r = await fetch(`${API_BASE}/api/app/version`, { headers: { Accept: "application/json", "X-Client": "arewasub-android" }, signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || typeof j.latestVersionCode !== "number" || !j.apkUrl) return null;
    // Ignore any update that is not on our own host or has no valid SHA-256.
    if (!isAllowedApkUrl(j.apkUrl) || typeof j.sha256 !== "string" || !/^[0-9a-f]{64}$/i.test(j.sha256)) return null;
    return j as AppVersion;
  } catch {
    return null;
  }
}

export function UpdateGate() {
  const [info, setInfo] = useState<AppVersion | null>(null);
  const [phase, setPhase] = useState<"idle" | "downloading" | "verifying" | "installing" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState("");
  const lastCheck = useRef(0);
  const busy = useRef(false);

  const check = useCallback(async (manual = false) => {
    if (Platform.OS !== "android" || busy.current) return;
    if (!manual && Date.now() - lastCheck.current < CHECK_EVERY_MS && lastCheck.current) return;
    lastCheck.current = Date.now();
    const v = await fetchVersion();
    if (!v || !(v.latestVersionCode > APP_VERSION_CODE)) return;
    if (!v.force) {
      // "Later" hides an optional update for this versionCode for 24h
      try {
        const later = await SecureStore.getItemAsync(LATER_KEY);
        if (later) {
          const [code, at] = later.split(":").map(Number);
          if (code === v.latestVersionCode && Date.now() - at < 24 * 3600 * 1000) return;
        }
      } catch {}
    }
    setInfo(v);
  }, []);

  useEffect(() => {
    check(true);
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") check(false); });
    return () => sub.remove();
  }, [check]);

  async function install() {
    if (!info) return;
    busy.current = true;
    setErr(""); setPhase("downloading"); setProgress(0);
    try {
      const target = `${FileSystem.cacheDirectory}arewasub-${info.latestVersionCode}.apk`;
      await FileSystem.deleteAsync(target, { idempotent: true }).catch(() => {});
      const dl = FileSystem.createDownloadResumable(info.apkUrl, target, {}, (p) => {
        if (p.totalBytesExpectedToWrite > 0) setProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
      });
      const res = await dl.downloadAsync();
      if (!res || res.status < 200 || res.status >= 300) throw new Error(`Download failed (${res?.status ?? "no response"})`);
      setPhase("verifying");
      const hash = await sha256OfFile(res.uri);
      if (hash !== info.sha256.toLowerCase()) {
        await FileSystem.deleteAsync(res.uri, { idempotent: true }).catch(() => {});
        throw new Error("The downloaded file failed the security check and was deleted.");
      }
      setPhase("installing");
      const uri = await FileSystem.getContentUriAsync(res.uri);
      expectExternal(10 * 60_000);
      await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
        data: uri,
        type: "application/vnd.android.package-archive",
        flags: FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK,
      });
      setPhase("idle");
    } catch (e: any) {
      setErr(e?.message ? String(e.message) : "Could not download the update.");
      setPhase("error");
    } finally {
      busy.current = false;
    }
  }

  async function later() {
    if (!info || info.force) return;
    try { await SecureStore.setItemAsync(LATER_KEY, `${info.latestVersionCode}:${Date.now()}`); } catch {}
    setInfo(null); setPhase("idle");
  }

  if (!info) return null;
  const pct = Math.round(progress * 100);
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => { if (!info.force) later(); }}>
      <View style={{ flex: 1, backgroundColor: C.overlay, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <View style={[{ width: "100%", maxWidth: 400, backgroundColor: C.card, borderRadius: 28, overflow: "hidden" }, shadow(16)]}>
          <View style={{ backgroundColor: C.primary, padding: 22, alignItems: "center", overflow: "hidden" }}>
            <View style={{ position: "absolute", right: -40, top: -48, width: 144, height: 144, borderRadius: 72, backgroundColor: "rgba(255,255,255,0.06)" }} />
            <View style={{ position: "absolute", left: -30, bottom: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(251,191,36,0.10)" }} />
            <Image source={require("../assets/icon.png")} style={{ width: 60, height: 60, borderRadius: 16 }} />
            <T w="extrabold" style={{ color: "#fff", fontSize: 20, marginTop: 12 }}>Update available</T>
            <T w="bold" style={{ color: C.gold300, fontSize: 13, marginTop: 2 }}>Sabon update · v{info.versionName}</T>
          </View>
          <View style={{ padding: 20, gap: 14 }}>
            {info.notes ? (
              <ScrollView style={{ maxHeight: 180 }}>
                <T style={{ fontSize: 14, color: C.body, lineHeight: 21 }}>{info.notes}</T>
              </ScrollView>
            ) : <T style={{ fontSize: 14, color: C.body }}>A new version of AREWASUB is ready. Update to get the latest features and fixes.</T>}
            {phase === "downloading" ? (
              <View style={{ gap: 8 }}>
                <View style={{ height: 10, borderRadius: 5, backgroundColor: C.soft2, overflow: "hidden" }}>
                  <View style={{ height: 10, width: `${Math.max(3, pct)}%`, backgroundColor: C.primary, borderRadius: 5 }} />
                </View>
                <T w="semibold" style={{ fontSize: 12.5, color: C.muted, textAlign: "center" }}>Downloading… {pct}%</T>
              </View>
            ) : null}
            {phase === "verifying" ? (
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" }}>
                <ActivityIndicator color={C.accent} />
                <T w="semibold" style={{ fontSize: 12.5, color: C.muted }}>Checking the file…</T>
              </View>
            ) : null}
            {phase === "installing" ? (
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" }}>
                <ActivityIndicator color={C.accent} />
                <T w="semibold" style={{ fontSize: 12.5, color: C.muted }}>Opening installer… tap Install</T>
              </View>
            ) : null}
            {phase === "error" ? <T w="semibold" style={{ fontSize: 13, color: C.red, textAlign: "center" }}>{err} Please try again.</T> : null}
            <Btn title={phase === "downloading" ? "Downloading…" : phase === "error" ? "Try again" : phase === "installing" ? "Install again" : "Update now"}
              icon="download" onPress={install} disabled={phase === "downloading" || phase === "verifying"} />
            {!info.force ? (
              <Pressable onPress={later} disabled={phase === "downloading"} style={{ alignItems: "center", paddingVertical: 6 }}>
                <T w="bold" style={{ color: C.muted, fontSize: 14 }}>Later</T>
              </Pressable>
            ) : <T style={{ fontSize: 11.5, color: C.faint, textAlign: "center" }}>This update is required to keep using AREWASUB.</T>}
          </View>
        </View>
      </View>
    </Modal>
  );
}
