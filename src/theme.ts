export const C = {
  primary: "#2d2d7f",
  primaryDark: "#1d1d55",
  ink: "#12123a",
  arewa50: "#eef0fb",
  arewa100: "#dde0f6",
  arewa200: "#bcc1ec",
  arewa600: "#3a4096",
  gold: "#f59e0b",
  gold300: "#fcd34d",
  gold400: "#fbbf24",
  gold100: "#fef3c7",
  gold700: "#b45309",
  bg: "#f8fafc",
  card: "#ffffff",
  line: "#e2e8f0",
  muted: "#64748b",
  faint: "#94a3b8",
  green: "#059669",
  greenBg: "#ecfdf5",
  red: "#dc2626",
  redBg: "#fef2f2",
  amber: "#d97706",
  amberBg: "#fffbeb",
  orange: "#ea580c",
  orangeBg: "#fff7ed",
  sky: "#0284c7",
  skyBg: "#f0f9ff",
};

export const F = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
};

export const NETWORKS: Record<number, { name: string; bg: string; fg: string; prefix: string[] }> = {
  1: { name: "MTN", bg: "#facc15", fg: "#000000", prefix: ["0803","0806","0703","0706","0813","0816","0810","0814","0903","0906","0913","0916","0704","0707"] },
  2: { name: "Airtel", bg: "#dc2626", fg: "#ffffff", prefix: ["0802","0808","0708","0812","0701","0902","0901","0904","0907","0912","0911"] },
  3: { name: "9mobile", bg: "#047857", fg: "#ffffff", prefix: ["0809","0818","0817","0909","0908"] },
  4: { name: "Glo", bg: "#16a34a", fg: "#ffffff", prefix: ["0805","0807","0705","0815","0811","0905","0915"] },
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
export const STATUS: Record<string, { label: string; color: string; bg: string; title: string }> = {
  success: { label: "Completed", color: C.green, bg: C.greenBg, title: "Transaction Successful" },
  pending: { label: "Pending", color: C.amber, bg: C.amberBg, title: "Processing" },
  failed: { label: "Failed", color: C.red, bg: C.redBg, title: "Transaction Failed" },
  refunded: { label: "Refunded", color: C.orange, bg: C.orangeBg, title: "Failed — Refunded" },
};
