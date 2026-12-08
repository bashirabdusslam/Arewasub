// Pure app-lock rules (no React / native imports) so they can be unit-tested with plain Node.

/** "Lock after" choices in seconds: Immediately, 1 min, 5 min, 15 min. */
export const LOCK_TIMEOUTS = [0, 60, 300, 900] as const;
export type LockTimeout = (typeof LOCK_TIMEOUTS)[number];
export const DEFAULT_LOCK_TIMEOUT: LockTimeout = 60;

export function parseTimeout(v: string | null | undefined): LockTimeout {
  const n = Number(v);
  return v != null && v !== "" && (LOCK_TIMEOUTS as readonly number[]).includes(n) ? (n as LockTimeout) : DEFAULT_LOCK_TIMEOUT;
}

export function timeoutLabel(t: LockTimeout): { ha: string; en: string } {
  if (t === 0) return { ha: "Nan take", en: "Immediately" };
  const m = t / 60;
  return { ha: `Minti ${m}`, en: `${m} min` };
}

/**
 * Should the app lock when it comes back to the foreground?
 * - backgroundAt: when the app went to the background (ms), null if it never did
 * - graceUntil: set just before the app itself opens another screen (contacts picker, share sheet,
 *   permission dialog, APK installer) so coming straight back from it does not lock
 */
export function shouldLockOnResume(o: { backgroundAt: number | null; now: number; timeoutSec: number; graceUntil?: number | null }): boolean {
  if (o.backgroundAt == null) return false;
  if (o.graceUntil && o.now <= o.graceUntil) return false;
  const away = o.now - o.backgroundAt;
  if (away < 0) return true; // clock moved backwards: be safe
  if (o.timeoutSec <= 0) return true;
  return away >= o.timeoutSec * 1000;
}

/**
 * The lock can only work if there is a way to open it again: a transaction PIN (hasPin unknown counts as yes,
 * e.g. on a cold start before /api/me loads) or an enabled, working fingerprint / face unlock.
 */
export function lockUsable(o: { hasPin: boolean | null; bioEnabled: boolean; bioReady: boolean }): boolean {
  return o.hasPin !== false || (o.bioEnabled && o.bioReady);
}

export type VerifyOutcome =
  | { kind: "ok" }
  | { kind: "wrong"; message: string; triesLeft: number | null }
  | { kind: "locked"; message: string; retryInMinutes: number | null }
  | { kind: "offline"; message: string }
  | { kind: "nopin"; message: string }
  | { kind: "expired" }
  | { kind: "error"; message: string };

/** Maps the POST /api/me/pin/verify result (as returned by api()) to what the lock screen shows. */
export function classifyVerify(r: { ok: boolean; status?: number; message?: string; data?: any }): VerifyOutcome {
  if (r.ok) return { kind: "ok" };
  const d = r.data || {};
  const msg = r.message || "Could not check your PIN.";
  if (r.status == null) return { kind: "offline", message: msg };
  if (r.status === 401) return { kind: "expired" };
  if (r.status === 409 || d.noPin) return { kind: "nopin", message: msg };
  if (r.status === 423 || r.status === 429 || d.locked) {
    return { kind: "locked", message: msg, retryInMinutes: typeof d.retryInMinutes === "number" ? d.retryInMinutes : null };
  }
  if (r.status === 403) return { kind: "wrong", message: msg, triesLeft: typeof d.triesLeft === "number" ? d.triesLeft : null };
  return { kind: "error", message: msg };
}

/** "15 minutes" / "1 hour" / "24 hours" style text for a server lockout. */
export function waitText(mins: number | null): string {
  if (!mins || mins <= 0) return "";
  if (mins >= 60 * 24) return "24 hours";
  if (mins >= 60) return mins >= 120 ? `${Math.ceil(mins / 60)} hours` : "1 hour";
  return mins === 1 ? "1 minute" : `${mins} minutes`;
}
