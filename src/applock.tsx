import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, AppStateStatus, Image, Modal, Platform, Pressable, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import * as ScreenCapture from "expo-screen-capture";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { api } from "./api";
import { setPromptGrace } from "./push";
import { useAuth } from "./auth";
import { C, darkOn } from "./theme";
import { T } from "./ui";
import { DEFAULT_LOCK_TIMEOUT, LockTimeout, classifyVerify, lockUsable, parseTimeout, shouldLockOnResume, waitText } from "./lockLogic";

// ------------------------------------------------------------------------------------------------
// App lock (v1.4): after the app has been in the background longer than "Lock after", or on a cold
// start with a saved session, a full-screen lock asks for the 4-digit transaction PIN (checked by the
// server: POST /api/me/pin/verify, same lockout as purchases) or fingerprint / face unlock.
// ------------------------------------------------------------------------------------------------

const K_TIMEOUT = "aw_lock_timeout";
const K_BIO = "aw_lock_bio";
const K_HIDE = "aw_hide_recents";
const K_HASPIN = "aw_has_pin";

// ---- Grace window: the app itself is opening another screen (contacts, share, permission, installer) ----
let graceUntil = 0;
setPromptGrace(() => expectExternal(60_000));
/** Call right before opening the contacts picker, share sheet, a permission dialog or the APK installer. */
export function expectExternal(ms = 120_000) {
  graceUntil = Date.now() + ms;
}

// ---- FLAG_SECURE (blank preview in Recent apps, no screenshots) ----
const priv = { hide: true, locked: false, allowHere: 0, applied: null as boolean | null };
function applySecure(force = false) {
  if (Platform.OS !== "android") return;
  const want = priv.locked || (priv.hide && priv.allowHere === 0);
  if (!force && priv.applied === want) return;
  priv.applied = want;
  (want ? ScreenCapture.preventScreenCaptureAsync("aw") : ScreenCapture.allowScreenCaptureAsync("aw")).catch(() => { priv.applied = null; });
}
/** Lets the user screenshot this screen (receipts) even when "Hide in recent apps" is on. */
export function useAllowScreenshotsHere() {
  useFocusEffect(useCallback(() => {
    priv.allowHere += 1; applySecure();
    return () => { priv.allowHere = Math.max(0, priv.allowHere - 1); applySecure(); };
  }, []));
}

export type BioInfo = { ready: boolean; hasHardware: boolean; enrolled: boolean; face: boolean; finger: boolean };
async function readBio(): Promise<BioInfo> {
  try {
    const [hasHardware, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync(), LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const face = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    const finger = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
    return { ready: hasHardware && enrolled, hasHardware, enrolled, face, finger };
  } catch {
    return { ready: false, hasHardware: false, enrolled: false, face: false, finger: false };
  }
}
export function bioName(b: BioInfo) {
  if (b.face && !b.finger) return { ha: "Fuska", en: "Face unlock" };
  return { ha: "Yatsa", en: b.face ? "Fingerprint / Face" : "Fingerprint" };
}

/** Shows the system fingerprint / face prompt. */
export async function promptBiometric(title = "Bude AREWASUB · Unlock AREWASUB"): Promise<{ ok: boolean; error?: string }> {
  try {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: title,
      cancelLabel: "Yi amfani da PIN · Use PIN",
      disableDeviceFallback: true,
    });
    return r.success ? { ok: true } : { ok: false, error: (r as any).error };
  } catch {
    return { ok: false, error: "unknown" };
  }
}

type LockCtx = {
  locked: boolean;
  /** false until saved settings are read and the cold-start lock decision is made (keeps the splash up). */
  lockReady: boolean;
  timeout: LockTimeout;
  setTimeoutPref: (t: LockTimeout) => void;
  bioEnabled: boolean;
  setBioEnabled: (v: boolean) => void;
  hideRecents: boolean;
  setHideRecents: (v: boolean) => void;
  bio: BioInfo;
  refreshBio: () => Promise<BioInfo>;
  hasPin: boolean | null;
  unlock: () => void;
  lockNow: () => boolean;
};
const Ctx = createContext<LockCtx>(null as unknown as LockCtx);
export const useAppLock = () => useContext(Ctx);

export function AppLockProvider({ children }: { children: React.ReactNode }) {
  const { ready, signedIn, me } = useAuth();
  const [loaded, setLoaded] = useState(false);
  const [locked, setLocked] = useState(false);
  const [timeout, setTimeoutState] = useState<LockTimeout>(DEFAULT_LOCK_TIMEOUT);
  const [bioEnabled, setBioState] = useState(false);
  const [hideRecents, setHideState] = useState(true);
  const [cachedHasPin, setCachedHasPin] = useState<boolean | null>(null);
  const [bio, setBio] = useState<BioInfo>({ ready: false, hasHardware: false, enrolled: false, face: false, finger: false });
  const [appState, setAppState] = useState<AppStateStatus>((AppState.currentState as AppStateStatus) || "active");
  const bgAt = useRef<number | null>(null);
  const coldChecked = useRef(false);
  const [lockReady, setLockReady] = useState(false);

  const hasPin: boolean | null = typeof me?.user.hasPin === "boolean" ? me.user.hasPin : cachedHasPin;
  const st = useRef({ signedIn, timeout, bioEnabled, hasPin, bioReady: bio.ready });
  st.current = { signedIn, timeout, bioEnabled, hasPin, bioReady: bio.ready };

  const refreshBio = useCallback(async () => { const b = await readBio(); setBio(b); return b; }, []);

  // Load saved settings
  useEffect(() => {
    (async () => {
      try {
        const [t, b, h, p] = await Promise.all([K_TIMEOUT, K_BIO, K_HIDE, K_HASPIN].map((k) => SecureStore.getItemAsync(k)));
        setTimeoutState(parseTimeout(t));
        setBioState(b === "1");
        setHideState(h !== "0");
        priv.hide = h !== "0";
        setCachedHasPin(p === "1" ? true : p === "0" ? false : null);
      } catch {}
      await refreshBio();
      setLoaded(true);
    })();
  }, [refreshBio]);

  // Remember whether the user has a PIN (for cold starts before /api/me loads, e.g. offline)
  useEffect(() => {
    if (typeof me?.user.hasPin === "boolean") {
      setCachedHasPin(me.user.hasPin);
      SecureStore.setItemAsync(K_HASPIN, me.user.hasPin ? "1" : "0").catch(() => {});
    }
  }, [me?.user.hasPin]);

  // Cold start with a saved session -> locked
  useEffect(() => {
    if (!ready || !loaded || coldChecked.current) return;
    coldChecked.current = true;
    if (signedIn && lockUsable({ hasPin, bioEnabled, bioReady: bio.ready })) setLocked(true);
    setLockReady(true);
  }, [ready, loaded, signedIn, hasPin, bioEnabled, bio.ready]);

  // Signed out -> never locked; forget the per-account PIN flag
  useEffect(() => {
    if (ready && !signedIn) {
      setLocked(false);
      bgAt.current = null;
      // the next account on this phone starts clean: no cached PIN flag, fingerprint off until turned on again
      if (coldChecked.current) {
        setCachedHasPin(null);
        setBioState(false);
        SecureStore.deleteItemAsync(K_HASPIN).catch(() => {});
        SecureStore.setItemAsync(K_BIO, "0").catch(() => {});
      }
    }
  }, [ready, signedIn]);

  // Background / foreground
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      setAppState(next);
      if (next === "background") {
        if (bgAt.current == null) bgAt.current = Date.now();
      } else if (next === "active") {
        const s = st.current;
        const lock = s.signedIn && shouldLockOnResume({ backgroundAt: bgAt.current, now: Date.now(), timeoutSec: s.timeout, graceUntil })
          && lockUsable({ hasPin: s.hasPin, bioEnabled: s.bioEnabled, bioReady: s.bioReady });
        bgAt.current = null;
        graceUntil = 0;
        if (lock) setLocked(true);
        applySecure(true); // the activity may have been recreated
        readBio().then(setBio);
      }
    });
    return () => sub.remove();
  }, []);

  // FLAG_SECURE follows the setting and the lock
  useEffect(() => {
    priv.hide = hideRecents && signedIn;
    priv.locked = locked;
    applySecure();
  }, [hideRecents, signedIn, locked]);

  const setTimeoutPref = useCallback((t: LockTimeout) => { setTimeoutState(t); SecureStore.setItemAsync(K_TIMEOUT, String(t)).catch(() => {}); }, []);
  const setBioEnabled = useCallback((v: boolean) => { setBioState(v); SecureStore.setItemAsync(K_BIO, v ? "1" : "0").catch(() => {}); }, []);
  const setHideRecents = useCallback((v: boolean) => { setHideState(v); SecureStore.setItemAsync(K_HIDE, v ? "1" : "0").catch(() => {}); }, []);
  const unlock = useCallback(() => setLocked(false), []);
  const lockNow = useCallback(() => {
    const s = st.current;
    if (!s.signedIn || !lockUsable({ hasPin: s.hasPin, bioEnabled: s.bioEnabled, bioReady: s.bioReady })) return false;
    setLocked(true);
    return true;
  }, []);

  const value = useMemo(() => ({
    locked, lockReady, timeout, setTimeoutPref, bioEnabled, setBioEnabled, hideRecents, setHideRecents, bio, refreshBio, hasPin, unlock, lockNow,
  }), [locked, lockReady, timeout, setTimeoutPref, bioEnabled, setBioEnabled, hideRecents, setHideRecents, bio, refreshBio, hasPin, unlock, lockNow]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {/* Blank cover while in the background and under the lock screen (FLAG_SECURE also blanks the Recent apps preview). */}
      {signedIn && (appState === "background" || locked) ? <PrivacyCover /> : null}
    </Ctx.Provider>
  );
}

function PrivacyCover() {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: C.primary, alignItems: "center", justifyContent: "center", zIndex: 9999, elevation: 50 }}>
      <Image source={require("../assets/icon.png")} style={{ width: 72, height: 72, borderRadius: 20 }} />
    </View>
  );
}

// ------------------------------------------------------------------------------------------------
// Lock screen
// ------------------------------------------------------------------------------------------------
type Notice = { tone: "error" | "warn" | "info"; text: string } | null;

export function LockScreen() {
  const { locked, unlock, bio, bioEnabled, hasPin, refreshBio } = useAppLock();
  const { me, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [offline, setOffline] = useState(false);
  const [now, setNow] = useState(Date.now());
  const prompted = useRef(false);
  const bioOn = bioEnabled && bio.ready;
  const noPin = hasPin === false;
  const serverLocked = lockedUntil != null && lockedUntil > now;
  const padDisabled = busy || serverLocked || noPin;

  // reset each time the lock appears
  useEffect(() => {
    if (locked) { setPin(""); setNotice(null); setOffline(false); prompted.current = false; refreshBio(); }
  }, [locked, refreshBio]);

  // tick while a server lockout is running
  useEffect(() => {
    if (!locked || !lockedUntil) return;
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, [locked, lockedUntil]);

  const tryBio = useCallback(async () => {
    const r = await promptBiometric();
    if (r.ok) { unlock(); return; }
    if (r.error === "lockout") setNotice({ tone: "warn", text: "Yatsa ya kulle na dan lokaci · Too many fingerprint tries. Use your PIN." });
  }, [unlock]);

  // auto-prompt fingerprint / face when the lock appears
  useEffect(() => {
    if (!locked || !bioOn || prompted.current) return;
    prompted.current = true;
    const id = setTimeout(() => { if (AppState.currentState === "active") tryBio(); }, 350);
    return () => clearTimeout(id);
  }, [locked, bioOn, tryBio]);

  async function submit(code: string) {
    setBusy(true);
    setNotice(null);
    const r = await api("/api/me/pin/verify", { body: { pin: code }, timeoutMs: 20000 });
    setBusy(false);
    const o = classifyVerify(r as any);
    setPin("");
    switch (o.kind) {
      case "ok": setOffline(false); setLockedUntil(null); unlock(); return;
      case "expired": return; // api() already signed out
      case "wrong": setOffline(false); setNotice({ tone: "error", text: o.message }); return;
      case "locked":
        setOffline(false);
        setNow(Date.now());
        setLockedUntil(Date.now() + (o.retryInMinutes || 15) * 60_000);
        setNotice({ tone: "error", text: o.message });
        return;
      case "nopin": setNotice({ tone: "warn", text: "Ba ka da PIN tukuna · You have no transaction PIN yet." }); return;
      case "offline":
        setOffline(true);
        setNotice({ tone: "warn", text: bioOn
          ? "Babu intanet. Yi amfani da yatsa · You're offline. Unlock with your fingerprint."
          : "Babu intanet. Ana bukatar intanet don duba PIN · You're offline. Connect to the internet to check your PIN." });
        return;
      default: setNotice({ tone: "error", text: o.message });
    }
  }

  const pinRef = useRef("");
  pinRef.current = pin;
  const press = (k: string) => {
    if (padDisabled || pinRef.current.length >= 4) return;
    const n = pinRef.current + k;
    pinRef.current = n;
    setPin(n);
    if (n.length === 4) setTimeout(() => submit(n), 80);
  };

  function askSignOut() {
    Alert.alert("Fita · Sign out", "Za ka bukaci email da password don shiga kuma.\nYou'll need your email and password to sign in again. You can set a new PIN after signing in.", [
      { text: "A'a · Cancel", style: "cancel" },
      { text: "Fita · Sign out", style: "destructive", onPress: () => { signOut({ expired: offline }); } },
    ]);
  }

  const first = (me?.user.fullName || "").trim().split(/\s+/)[0];
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "bio", "0", "del"];
  const nm = bioName(bio);
  const noticeColor = notice?.tone === "error" ? C.red : notice?.tone === "warn" ? (darkOn() ? C.gold400 : C.gold700) : C.muted;

  return (
    <Modal visible={locked} animationType="none" statusBarTranslucent onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: C.card }}>
        {/* Deep-blue AREWASUB header */}
        <View style={{ backgroundColor: C.primary, paddingTop: insets.top + 28, paddingBottom: 30, paddingHorizontal: 24, alignItems: "center", borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: "hidden" }}>
          <View style={{ position: "absolute", right: -40, top: -48, width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(255,255,255,0.06)" }} />
          <View style={{ position: "absolute", left: 30, bottom: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.05)" }} />
          <Image source={require("../assets/icon.png")} style={{ width: 60, height: 60, borderRadius: 18 }} />
          <T w="extrabold" style={{ color: "#fff", fontSize: 20, marginTop: 12, letterSpacing: -0.3 }}>AREWA<T w="extrabold" style={{ color: C.gold400, fontSize: 20 }}>SUB</T></T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
            <Feather name="lock" size={13} color={C.gold300} />
            <T w="extrabold" style={{ color: "#fff", fontSize: 11, letterSpacing: 1.4 }}>AN KULLE APP · APP LOCKED</T>
          </View>
        </View>

        <View style={{ flex: 1, paddingHorizontal: 24, paddingBottom: insets.bottom + 12 }}>
          <T w="extrabold" style={{ marginTop: 22, textAlign: "center", fontSize: 18 }}>{first ? `Barka da dawowa, ${first}` : "Barka da dawowa"}</T>
          <T style={{ marginTop: 4, textAlign: "center", fontSize: 13, color: C.muted }}>
            {noPin ? (bioOn ? `Bude da ${nm.ha.toLowerCase()} · Unlock with ${nm.en.toLowerCase()}` : "Ba ka da PIN · No transaction PIN yet")
              : "Shigar da PIN dinka · Enter your 4-digit transaction PIN"}
          </T>

          <View style={{ flexDirection: "row", justifyContent: "center", gap: 18, marginTop: 20 }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: i < pin.length ? C.primary : C.card, borderWidth: i < pin.length ? 0 : 2, borderColor: serverLocked ? "#fca5a5" : C.line }} />
            ))}
          </View>
          <View style={{ minHeight: 40, marginTop: 10, justifyContent: "center" }}>
            {busy ? <T w="semibold" style={{ textAlign: "center", fontSize: 13, color: C.muted }}>Ana dubawa… · Checking…</T>
              : notice ? <T w="semibold" style={{ textAlign: "center", fontSize: 13, color: noticeColor }}>{notice.text}</T> : null}
            {serverLocked && !busy ? (
              <T style={{ textAlign: "center", fontSize: 12, color: C.faint, marginTop: 2 }}>
                {`PIN ya kulle na ${waitText(Math.max(1, Math.ceil(((lockedUntil || 0) - now) / 60000)))}`}{bioOn ? " · Use fingerprint or sign out" : " · Sign out to continue"}
              </T>
            ) : null}
          </View>

          <View style={{ flex: 1, justifyContent: "center", opacity: noPin ? 0.35 : 1 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {keys.map((k) => (
                <View key={k} style={{ width: "33.33%", paddingVertical: 2 }}>
                  {k === "bio" ? (
                    bioOn ? (
                      <Pressable onPress={tryBio} accessibilityLabel="Unlock with fingerprint"
                        style={({ pressed }) => [{ height: 62, borderRadius: 16, alignItems: "center", justifyContent: "center" }, pressed && { backgroundColor: C.soft2 }]}>
                        <MaterialCommunityIcons name={bio.face && !bio.finger ? "face-recognition" : "fingerprint"} size={32} color={C.accent} />
                      </Pressable>
                    ) : <View style={{ height: 62 }} />
                  ) : (
                    <Pressable disabled={padDisabled && k !== "del"} onPress={() => (k === "del" ? setPin((p) => p.slice(0, -1)) : press(k))}
                      style={({ pressed }) => [{ height: 62, borderRadius: 16, alignItems: "center", justifyContent: "center" }, pressed && { backgroundColor: C.soft2 }]}>
                      {k === "del" ? <Feather name="delete" size={25} color={C.faint} /> : <T w="bold" style={{ fontSize: 27, color: padDisabled ? C.faint : C.ink }}>{k}</T>}
                    </Pressable>
                  )}
                </View>
              ))}
            </View>
          </View>

          {serverLocked || (noPin && !bioOn) ? (
            <Pressable onPress={askSignOut} style={{ height: 52, borderRadius: 16, backgroundColor: C.redBg, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 6 }}>
              <Feather name="log-out" size={17} color={C.red} />
              <T w="extrabold" style={{ fontSize: 14.5, color: C.red }}>Fita · Sign out</T>
            </Pressable>
          ) : bioOn ? (
            <Pressable onPress={tryBio} style={{ height: 50, borderRadius: 16, backgroundColor: C.arewa50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 6 }}>
              <MaterialCommunityIcons name={bio.face && !bio.finger ? "face-recognition" : "fingerprint"} size={20} color={C.accent} />
              <T w="extrabold" style={{ fontSize: 14, color: C.accent }}>{`Yi amfani da ${nm.ha.toLowerCase()} · Use ${nm.en.toLowerCase()}`}</T>
            </Pressable>
          ) : null}
          <Pressable onPress={askSignOut} hitSlop={8} style={{ alignSelf: "center", paddingVertical: 10 }}>
            <T w="bold" style={{ fontSize: 13, color: C.accent }}>Ka manta PIN? Fita · Forgot PIN / Sign out</T>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
