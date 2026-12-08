// AREWASUB colours. Light values match the website (Tailwind arewa/gold + slate); dark values match the
// website's html.dark overrides in globals.css. `C` is mutated in place by applyPalette() and the navigation
// tree is re-rendered, so every component reads the current palette at render time.

const LIGHT = {
  primary: "#2d2d7f", // arewa-700 (header, balance card, buttons)
  primaryDark: "#1d1d55",
  accent: "#2d2d7f", // text-arewa-700 (links, active tab)
  ink: "#12123a", // arewa-950 headings
  arewa50: "#eef0fb",
  arewa100: "#dde0f6",
  arewa200: "#bcc1ec",
  arewa600: "#3a4096",
  arewa800: "#25256a",
  gold: "#f59e0b",
  gold50: "#fffbeb",
  gold300: "#fcd34d",
  gold400: "#fbbf24",
  gold100: "#fef3c7",
  gold700: "#b45309",
  bg: "#f8fafc",
  card: "#ffffff",
  soft: "#f8fafc", // slate-50 surfaces
  soft2: "#f1f5f9", // slate-100 chips / ghost buttons
  line: "#e2e8f0",
  line2: "#e8edf3", // ring-slate-200/60
  divider: "#f1f5f9",
  body: "#475569", // slate-600
  muted: "#64748b", // slate-500
  faint: "#94a3b8", // slate-400
  faint2: "#cbd5e1", // slate-300
  green: "#059669",
  greenDeep: "#047857",
  greenBg: "#ecfdf5",
  red: "#dc2626",
  redBg: "#fef2f2",
  amber: "#d97706",
  amberBg: "#fffbeb",
  orange: "#ea580c",
  orangeBg: "#fff7ed",
  sky: "#0284c7",
  skyBg: "#f0f9ff",
  violetBg: "#f5f3ff",
  pinkBg: "#fdf2f8",
  tealBg: "#f0fdfa",
  blueBg: "#eff6ff",
  chipOn: "#0f172a", // slate-900 history chips / copy pill
  overlay: "rgba(15,23,42,0.45)",
};

export type Palette = typeof LIGHT;

const DARK: Palette = {
  ...LIGHT,
  accent: "#a5abf0",
  ink: "#f1f5f9",
  arewa50: "rgba(107,114,204,0.16)",
  arewa100: "rgba(107,114,204,0.28)",
  arewa200: "rgba(107,114,204,0.45)",
  arewa600: "#a5abf0",
  arewa800: "#3a4096",
  gold50: "rgba(245,158,11,0.14)",
  gold100: "rgba(245,158,11,0.18)",
  bg: "#0b0d1a",
  card: "#151830",
  soft: "#0b0d1a",
  soft2: "#1f2342",
  line: "rgba(148,163,184,0.22)",
  line2: "rgba(148,163,184,0.14)",
  divider: "rgba(148,163,184,0.16)",
  body: "#cbd5e1",
  muted: "#94a3b8",
  faint: "#7c879c",
  faint2: "#5b6478",
  greenDeep: "#34d399",
  greenBg: "rgba(16,185,129,0.14)",
  redBg: "rgba(239,68,68,0.14)",
  amberBg: "rgba(245,158,11,0.14)",
  orangeBg: "rgba(249,115,22,0.16)",
  skyBg: "rgba(14,165,233,0.14)",
  violetBg: "rgba(139,92,246,0.16)",
  pinkBg: "rgba(244,63,94,0.16)",
  tealBg: "rgba(20,184,166,0.16)",
  blueBg: "rgba(59,130,246,0.14)",
  chipOn: "#3a4096",
  overlay: "rgba(0,0,0,0.6)",
};

export const C: Palette = { ...LIGHT };
export let isDark = false;
export const darkOn = () => isDark;
export function applyPalette(dark: boolean) {
  if (dark === isDark) return;
  Object.assign(C, dark ? DARK : LIGHT);
  isDark = dark;
}

export const F = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
};

// Website NET_STYLE (PurchaseUI.tsx): short codes and colours
export const NETWORKS: Record<number, { name: string; short: string; bg: string; fg: string; prefix: string[] }> = {
  1: { name: "MTN", short: "MTN", bg: "#facc15", fg: "#000000", prefix: ["0803","0806","0703","0706","0813","0816","0810","0814","0903","0906","0913","0916","0704","0707"] },
  2: { name: "Airtel", short: "AT", bg: "#dc2626", fg: "#ffffff", prefix: ["0802","0808","0708","0812","0701","0902","0901","0904","0907","0912","0911"] },
  3: { name: "9mobile", short: "9M", bg: "#065f46", fg: "#ffffff", prefix: ["0809","0818","0817","0909","0908"] },
  4: { name: "Glo", short: "GLO", bg: "#16a34a", fg: "#ffffff", prefix: ["0805","0807","0705","0815","0811","0905","0915"] },
};
export const NETWORK_ORDER = [1, 2, 4, 3];

export function guessNetwork(phone: string): number | null {
  const p = phone.replace(/\D/g, "").replace(/^234/, "0").slice(0, 4);
  for (const [id, n] of Object.entries(NETWORKS)) if (n.prefix.includes(p)) return Number(id);
  return null;
}

export const naira = (n: number | string | null | undefined, dp = 2) =>
  "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: dp, maximumFractionDigits: 2 });
export const nairaShort = (n: number | string | null | undefined) => "₦" + Number(n || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 });

export function fmtDate(d: string) {
  try {
    return new Date(d).toLocaleString("en-GB", { timeZone: "Africa/Lagos", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return d;
  }
}
export function fmtWhen(d: string) {
  try {
    const x = new Date(d);
    const day = x.toLocaleString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short" });
    const t = x.toLocaleString("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit", hour12: false });
    return `${day}, ${t}`;
  } catch {
    return d;
  }
}

export const TX_TITLES: Record<string, string> = {
  airtime: "Airtime", data: "Data", funding: "Wallet Funding", refund: "Refund", admin_credit: "Wallet Credit",
  admin_debit: "Wallet Debit", referral: "Referral Bonus", bonus_withdraw: "Bonus",
};
export const TX_LABEL: Record<string, string> = {
  data: "Data purchase", airtime: "Airtime purchase", funding: "Wallet funding", refund: "Refund",
  admin_credit: "Wallet credit", admin_debit: "Wallet debit", referral: "Referral bonus", bonus_withdraw: "Bonus to wallet",
};

type St = { label: string; color: string; bg: string; ring: string; title: string };
// Getter so it follows the current palette.
export function statusOf(s: string): St {
  const m: Record<string, St> = {
    success: { label: "Completed", color: C.green, bg: C.greenBg, ring: isDark ? C.greenBg : "#d1fae5", title: "Transaction Successful" },
    pending: { label: "Pending", color: C.amber, bg: C.amberBg, ring: isDark ? C.amberBg : "#fef3c7", title: "Processing" },
    failed: { label: "Failed", color: C.red, bg: C.redBg, ring: isDark ? C.redBg : "#fee2e2", title: "Transaction Failed" },
    refunded: { label: "Refunded", color: C.orange, bg: C.orangeBg, ring: isDark ? C.orangeBg : "#ffedd5", title: "Failed — Refunded" },
  };
  return m[s] || { label: s, color: C.muted, bg: C.soft2, ring: C.soft2, title: s };
}
