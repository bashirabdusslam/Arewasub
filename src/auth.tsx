import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, loadToken, Me, saveToken, setUnauthorizedHandler } from "./api";
import { unregisterPush } from "./push";

type AuthState = {
  ready: boolean;
  signedIn: boolean;
  me: Me | null;
  meError: string | null;
  refreshMe: () => Promise<Me | null>;
  signIn: (token: string) => Promise<void>;
  signOut: (opts?: { expired?: boolean }) => Promise<void>;
};

const Ctx = createContext<AuthState>(null as unknown as AuthState);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [meError, setMeError] = useState<string | null>(null);

  const signOut = useCallback(async (opts?: { expired?: boolean }) => {
    // Remove this phone from push notifications while the session is still valid.
    if (!opts?.expired) await unregisterPush();
    await saveToken(null);
    setMe(null);
    setSignedIn(false);
  }, []);

  const refreshMe = useCallback(async () => {
    const r = await api<Me>("/api/me");
    if (r.ok) {
      setMe(r);
      setMeError(null);
      return r;
    }
    setMeError(r.message);
    return null;
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut({ expired: true });
    });
    (async () => {
      const t = await loadToken();
      if (t) {
        setSignedIn(true);
        refreshMe();
      }
      setReady(true);
    })();
  }, [refreshMe, signOut]);

  const signIn = useCallback(async (token: string) => {
    await saveToken(token);
    setSignedIn(true);
    await refreshMe();
  }, [refreshMe]);

  const value = useMemo(() => ({ ready, signedIn, me, meError, refreshMe, signIn, signOut }), [ready, signedIn, me, meError, refreshMe, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
