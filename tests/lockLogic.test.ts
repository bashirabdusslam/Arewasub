// Run: node --test tests/   (Node 22+ strips the TypeScript types)
import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyVerify, lockUsable, parseTimeout, shouldLockOnResume, timeoutLabel, waitText } from "../src/lockLogic.ts";

test("parseTimeout keeps only allowed values, default 1 minute", () => {
  assert.equal(parseTimeout("0"), 0);
  assert.equal(parseTimeout("300"), 300);
  assert.equal(parseTimeout("900"), 900);
  assert.equal(parseTimeout(null), 60);
  assert.equal(parseTimeout(""), 60);
  assert.equal(parseTimeout("42"), 60);
  assert.equal(parseTimeout("abc"), 60);
});

test("labels are Hausa + English", () => {
  assert.deepEqual(timeoutLabel(0), { ha: "Nan take", en: "Immediately" });
  assert.deepEqual(timeoutLabel(300), { ha: "Minti 5", en: "5 min" });
});

test("shouldLockOnResume", () => {
  const t0 = 1_000_000;
  assert.equal(shouldLockOnResume({ backgroundAt: null, now: t0, timeoutSec: 60 }), false);
  assert.equal(shouldLockOnResume({ backgroundAt: t0, now: t0 + 59_999, timeoutSec: 60 }), false);
  assert.equal(shouldLockOnResume({ backgroundAt: t0, now: t0 + 60_000, timeoutSec: 60 }), true);
  assert.equal(shouldLockOnResume({ backgroundAt: t0, now: t0 + 1, timeoutSec: 0 }), true, "Immediately");
  assert.equal(shouldLockOnResume({ backgroundAt: t0, now: t0 + 299_000, timeoutSec: 300 }), false);
  assert.equal(shouldLockOnResume({ backgroundAt: t0, now: t0 + 16 * 60_000, timeoutSec: 900 }), true);
  assert.equal(shouldLockOnResume({ backgroundAt: t0, now: t0 - 5, timeoutSec: 900 }), true, "clock moved back");
  // coming back from the contacts picker inside the grace window does not lock, even on Immediately
  assert.equal(shouldLockOnResume({ backgroundAt: t0, now: t0 + 30_000, timeoutSec: 0, graceUntil: t0 + 120_000 }), false);
  assert.equal(shouldLockOnResume({ backgroundAt: t0, now: t0 + 130_000, timeoutSec: 60, graceUntil: t0 + 120_000 }), true);
});

test("lockUsable", () => {
  assert.equal(lockUsable({ hasPin: true, bioEnabled: false, bioReady: false }), true);
  assert.equal(lockUsable({ hasPin: null, bioEnabled: false, bioReady: false }), true, "unknown = assume PIN");
  assert.equal(lockUsable({ hasPin: false, bioEnabled: false, bioReady: true }), false);
  assert.equal(lockUsable({ hasPin: false, bioEnabled: true, bioReady: true }), true, "fingerprint only");
  assert.equal(lockUsable({ hasPin: false, bioEnabled: true, bioReady: false }), false);
});

test("classifyVerify matches the server responses", () => {
  assert.deepEqual(classifyVerify({ ok: true }), { kind: "ok" });
  assert.equal(classifyVerify({ ok: false, message: "Network error" }).kind, "offline");
  assert.equal(classifyVerify({ ok: false, status: 401, message: "Please log in again" }).kind, "expired");
  assert.deepEqual(classifyVerify({ ok: false, status: 403, message: "Wrong transaction PIN (4 tries left)", data: { locked: false, triesLeft: 4 } }),
    { kind: "wrong", message: "Wrong transaction PIN (4 tries left)", triesLeft: 4 });
  assert.deepEqual(classifyVerify({ ok: false, status: 423, message: "Too many", data: { locked: true, retryInMinutes: 60 } }),
    { kind: "locked", message: "Too many", retryInMinutes: 60 });
  assert.equal(classifyVerify({ ok: false, status: 429, message: "Too many attempts", data: { locked: true, retryInMinutes: 10 } }).kind, "locked");
  assert.equal(classifyVerify({ ok: false, status: 409, message: "no pin", data: { noPin: true } }).kind, "nopin");
  assert.equal(classifyVerify({ ok: false, status: 500, message: "Server error" }).kind, "error");
});

test("waitText", () => {
  assert.equal(waitText(15), "15 minutes");
  assert.equal(waitText(60), "1 hour");
  assert.equal(waitText(1440), "24 hours");
  assert.equal(waitText(null), "");
});
