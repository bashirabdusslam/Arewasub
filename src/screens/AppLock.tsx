import React from "react";
import { Pressable, Switch, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAppLock, bioName, expectExternal, promptBiometric } from "../applock";
import { LOCK_TIMEOUTS, timeoutLabel } from "../lockLogic";
import { C } from "../theme";
import { Btn, PageTitle, Screen, T, toast } from "../ui";

function Toggle({ icon, mci, title, sub, value, onChange, disabled }: {
  icon?: React.ComponentProps<typeof Feather>["name"]; mci?: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  title: string; sub: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14, opacity: disabled ? 0.55 : 1 }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: C.soft, borderWidth: 1, borderColor: C.line2 }}>
        {mci ? <MaterialCommunityIcons name={mci} size={19} color={C.muted} /> : <Feather name={icon!} size={17} color={C.muted} />}
      </View>
      <View style={{ flex: 1 }}>
        <T w="bold" style={{ fontSize: 14.5 }}>{title}</T>
        <T style={{ fontSize: 12, color: C.muted, marginTop: 1 }}>{sub}</T>
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled}
        trackColor={{ false: C.line, true: C.arewa600 }} thumbColor={value ? "#fff" : "#f4f4f5"} />
    </View>
  );
}

/** Profile › App lock: "Lock after" and fingerprint / face unlock. */
export function AppLockScreen() {
  const nav = useNavigation<any>();
  const { timeout, setTimeoutPref, bioEnabled, setBioEnabled, bio, refreshBio, hideRecents, setHideRecents, hasPin, lockNow } = useAppLock();
  const nm = bioName(bio);

  async function toggleBio(v: boolean) {
    if (!v) { setBioEnabled(false); return; }
    const b = await refreshBio();
    if (!b.hasHardware) { toast("Wayar nan ba ta da na'urar yatsa · No fingerprint sensor on this phone"); return; }
    if (!b.enrolled) { toast("Saka yatsa a Settings na waya tukuna · Add a fingerprint in phone Settings first"); return; }
    expectExternal(60_000);
    const r = await promptBiometric("Tabbatar da yatsa · Confirm fingerprint");
    if (r.ok) { setBioEnabled(true); toast(`${nm.en} unlock on`); }
  }

  return (
    <Screen>
      <PageTitle title="App lock · Kulle app" sub="Kulle app idan ka bar shi · Lock the app when you leave it." />

      {hasPin === false ? (
        <View style={{ backgroundColor: C.gold50, borderRadius: 20, padding: 16, gap: 10, borderWidth: 1, borderColor: C.gold400 }}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <Feather name="alert-triangle" size={18} color={C.gold700} />
            <T w="extrabold" style={{ flex: 1, fontSize: 14 }}>Kirkiri PIN tukuna · Create a transaction PIN first</T>
          </View>
          <T style={{ fontSize: 13, color: C.body }}>The lock opens with your 4-digit transaction PIN. Without one, only fingerprint can unlock the app.</T>
          <Btn title="Create PIN · Kirkiri PIN" variant="gold" onPress={() => nav.navigate("ChangePin")} style={{ height: 46 }} />
        </View>
      ) : null}

      <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line2 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Feather name="clock" size={18} color={C.muted} />
          <T w="extrabold" style={{ fontSize: 15 }}>Kulle bayan · Lock after</T>
        </View>
        <T style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>How long the app can stay in the background before it asks for your PIN.</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
          {LOCK_TIMEOUTS.map((t) => {
            const on = timeout === t;
            const l = timeoutLabel(t);
            return (
              <Pressable key={t} onPress={() => setTimeoutPref(t)} accessibilityState={{ selected: on }}
                style={{ width: "47.5%", alignItems: "center", borderRadius: 16, paddingVertical: 12, backgroundColor: on ? C.arewa50 : C.card, borderWidth: on ? 2 : 1, borderColor: on ? C.arewa600 : C.line }}>
                <T w="extrabold" style={{ fontSize: 14, color: on ? C.accent : C.ink }}>{l.en}</T>
                <T w="semibold" style={{ fontSize: 11.5, color: on ? C.accent : C.muted }}>{l.ha}</T>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ backgroundColor: C.card, borderRadius: 24, borderWidth: 1, borderColor: C.line2, overflow: "hidden" }}>
        <Toggle mci={bio.face && !bio.finger ? "face-recognition" : "fingerprint"} title={`Bude da ${nm.ha.toLowerCase()} · ${nm.en}`}
          sub={!bio.hasHardware ? "Not available on this phone" : !bio.enrolled ? "Add a fingerprint in your phone Settings first" : "Unlock without typing your PIN"}
          value={bioEnabled && bio.ready} onChange={toggleBio} disabled={!bio.hasHardware} />
        <View style={{ height: 1, backgroundColor: C.divider }} />
        <Toggle icon="eye-off" title="Boye a Recent apps · Hide in recent apps" sub="Blank preview in the app switcher. Also blocks screenshots (receipts still allowed)."
          value={hideRecents} onChange={setHideRecents} />
      </View>

      <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: 4 }}>
        <Feather name="info" size={15} color={C.faint} style={{ marginTop: 2 }} />
        <T style={{ flex: 1, fontSize: 12.5, color: C.muted, lineHeight: 19 }}>
          The app also locks every time it is opened fresh. Wrong PINs count towards the same limit as purchases: after 5 wrong tries the PIN is locked for 15 minutes, then 1 hour, then 24 hours.
        </T>
      </View>

      <Btn title="Kulle yanzu · Lock now" variant="light" icon="lock" onPress={() => { if (!lockNow()) toast("Kirkiri PIN ko kunna yatsa tukuna · Create a PIN or turn on fingerprint first"); }} />
    </Screen>
  );
}
