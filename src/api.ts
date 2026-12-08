import * as SecureStore from "expo-secure-store";

export const API_BASE = "https://arewasub.vercel.app";
const TOKEN_KEY = "arewasub_session";

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export async function loadToken(): Promise<string | null> {
  try {
    token = await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    token = null;
  }
  return token;
}

export async function saveToken(t: string | null) {
  token = t;
  try {
    if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {}
}

export type ApiResult<T = Record<string, unknown>> = ({ ok: true } & T) | { ok: false; message: string; status?: number; data?: any };

export async function api<T = Record<string, any>>(path: string, opts: { method?: string; body?: unknown; timeoutMs?: number } = {}): Promise<ApiResult<T>> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 30000);
  try {
    const headers: Record<string, string> = { Accept: "application/json", "X-Client": "arewasub-android" };
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(API_BASE + path, {
      method: opts.method || (opts.body !== undefined ? "POST" : "GET"),
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: ctrl.signal,
    });
    let json: any = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }
    if (res.status === 401 && token && !path.startsWith("/api/auth/")) {
      onUnauthorized?.();
    }
    if (!json || typeof json !== "object") return { ok: false, message: `Server error (${res.status}). Please try again.`, status: res.status };
    if (!res.ok || json.ok === false) return { ok: false, message: json.message || `Request failed (${res.status})`, status: res.status, data: json };
    return json as ApiResult<T>;
  } catch (e: any) {
    if (e?.name === "AbortError") return { ok: false, message: "The request took too long. Check your connection and try again." };
    return { ok: false, message: "Network error. Check your internet connection." };
  } finally {
    clearTimeout(timer);
  }
}

// ---- Shapes returned by the backend ----
export type Me = {
  user: { id: number; fullName: string; email: string; phone: string; role: string; balance: number; referralBonus: number; referralCode: string; createdAt: string; hasPin?: boolean };
  settings: { announcement: string; airtimeDiscount: Record<string, number>; airtimeMin: number; airtimeMax: number; referralBonusAmount: number };
  contact: { phone: string; whatsapp: string; email: string; address: string; facebook?: string; instagram?: string };
  referral: { invited: number; funded: number; link: string };
};
export type Plan = { id: number; network_id: number; name: string; validity: string | null; selling_price: number };
export type Tx = {
  reference: string; type: string; direction: string; amount: number; status: string; description: string | null; phone: string | null;
  createdAt: string; balanceBefore: number | null; balanceAfter: number | null;
};
export type TxDetail = {
  reference: string; type: string; direction: string; amount: number; fee: number; faceValue: number | null; status: string; description: string | null;
  phone: string | null; networkId: number | null; balanceBefore: number | null; balanceAfter: number | null; createdAt: string; updatedAt: string;
  planName: string | null; validity: string | null;
};
export type VirtualAccount = { bank_name: string; account_number: string; account_name: string; bank_id: string | null };
export type AppVersion = { latestVersionCode: number; versionName: string; apkUrl: string; sha256: string; size?: number; notes: string; force: boolean };
