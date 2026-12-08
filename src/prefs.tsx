import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";
import { applyPalette } from "./theme";

// Appearance (Light / Dark / System), same as the website's Profile › Appearance (localStorage aw_theme).
export type ThemeMode = "light" | "dark" | "system";
type Prefs = { mode: ThemeMode; dark: boolean; setMode: (m: ThemeMode) => void; loaded: boolean };

const Ctx = createContext<Prefs>({ mode: "light", dark: false, setMode: () => {}, loaded: true });
export const usePrefs = () => useContext(Ctx);

const KEY = "aw_theme";

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("light");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const v = await SecureStore.getItemAsync(KEY);
        if (v === "dark" || v === "system" || v === "light") setModeState(v);
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    SecureStore.setItemAsync(KEY, m).catch(() => {});
  }, []);

  const dark = mode === "dark" || (mode === "system" && sys === "dark");
  applyPalette(dark); // mutate shared palette before children render
  const value = useMemo(() => ({ mode, dark, setMode, loaded }), [mode, dark, setMode, loaded]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
