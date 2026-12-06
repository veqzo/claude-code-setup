import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AUTH_ERROR_MESSAGE,
  collectSwitchHints,
  detectThirdPartyIncrease,
  isAuthFailureText,
  parseAgyReport,
} from "./usage.ts";
import type { Usage } from "./policy.ts";

const SAMPLE_USAGE = JSON.stringify({
  status: "SUCCESS",
  command: {
    name: "usage",
    data: {
      groups: [
        {
          name: "Gemini Models",
          buckets: [
            { id: "gemini-weekly", window: "weekly", remaining_fraction: 0.93, reset_time: "2026-12-08T13:28:05Z" },
            { id: "gemini-5h", window: "5h", remaining_fraction: 0.999, reset_time: "2026-12-02T22:57:52Z" },
          ],
        },
        {
          name: "Claude and GPT models",
          buckets: [
            { id: "3p-weekly", window: "weekly", remaining_fraction: 0.5, reset_time: "2026-12-04T17:24:57Z" },
            { id: "3p-5h", window: "5h", remaining_fraction: 1, reset_time: "1970-01-01T00:00:00Z" },
          ],
        },
      ],
    },
  },
});

test("parses agy usage sample into gemini and thirdParty", () => {
  const report = parseAgyReport(SAMPLE_USAGE, "2026-12-02T19:00:00Z");
  assert.equal(report.authError, false);
  assert.equal(report.gemini.weeklyPct, 7);
  assert.equal(report.gemini.fiveHourPct, 0.1);
  assert.equal(report.gemini.weeklyResetsAt, "2026-12-08T13:28:05Z");
  assert.equal(report.gemini.fiveHourResetsAt, "2026-12-02T22:57:52Z");
  assert.deepEqual(report.thirdParty, { fiveHourPct: 0, weeklyPct: 50 });
});

test("never treats SUCCESS with usage groups as auth failure, but checks response/error without groups", () => {
  const withGroups = JSON.stringify({
    status: "SUCCESS",
    response: "login",
    command: {
      name: "usage",
      data: {
        groups: [
          {
            name: "Gemini Models",
            buckets: [{ id: "gemini-5h", window: "5h", remaining_fraction: 0.5, reset_time: "2026-12-02T22:57:52Z" }],
          },
        ],
      },
    },
  });
  const okReport = parseAgyReport(withGroups, "2026-12-02T19:00:00Z");
  assert.equal(okReport.authError, false);
  assert.equal(okReport.gemini.fiveHourPct, 50);

  const noGroupsAuth = parseAgyReport('{"status":"SUCCESS","response":"Please sign in first"}', "2026-12-02T19:00:00Z");
  assert.equal(noGroupsAuth.authError, true);
  assert.equal(noGroupsAuth.gemini.error, AUTH_ERROR_MESSAGE);
});

test("flags non-SUCCESS and auth failure text with sign-in message", () => {
  const nonSuccess = parseAgyReport('{"status":"FAILED","error":"token expired"}', "2026-12-02T19:00:00Z");
  assert.equal(nonSuccess.authError, true);
  assert.equal(nonSuccess.gemini.error, AUTH_ERROR_MESSAGE);
  assert.equal(nonSuccess.thirdParty, null);

  const network = parseAgyReport('{"status":"FAILED","error":"network unreachable"}', "2026-12-02T19:00:00Z");
  assert.equal(network.authError, false);
  assert.match(network.gemini.error ?? "", /network unreachable/);

  for (const text of [
    "User is not logged in",
    "Please sign in to continue",
    "Run /login first",
    "Account is not eligible",
    "Authentication required",
    "Open https://accounts.google.com/o/oauth2/auth",
  ]) {
    assert.ok(isAuthFailureText(text), text);
    const parsed = parseAgyReport(text, "2026-12-02T19:00:00Z");
    assert.equal(parsed.authError, true);
    assert.equal(parsed.gemini.error, AUTH_ERROR_MESSAGE);
  }
});

test("switch hint fires once per reset window, skips resetsAt fallback, and clears when below threshold", () => {
  const sent = new Set<string>();
  const base: Usage = {
    fiveHourPct: 86,
    weeklyPct: 20,
    resetsAt: "2026-12-08T13:28:05Z",
    fiveHourResetsAt: null,
    weeklyResetsAt: "2026-12-08T13:28:05Z",
    fetchedAt: "2026-12-02T19:00:00Z",
    estimate: false,
    limitUntil: null,
    error: null,
  };

  // Without fiveHourResetsAt, key must use "unknown" rather than falling back to usage.resetsAt.
  const first = collectSwitchHints(base, 85, sent);
  assert.equal(first.length, 1);
  assert.equal(first[0].kind, "5h");
  assert.equal(first[0].resetsAt, null);
  assert.equal(first[0].key, "switch-hint:5h:unknown");

  const repeat = collectSwitchHints({ ...base, fiveHourPct: 92 }, 85, sent);
  assert.equal(repeat.length, 0);

  // Dropping below threshold deletes the sent key so rising again fires a hint.
  const below = collectSwitchHints({ ...base, fiveHourPct: 80 }, 85, sent);
  assert.equal(below.length, 0);
  assert.equal(sent.has("switch-hint:5h:unknown"), false);

  const risenAgain = collectSwitchHints({ ...base, fiveHourPct: 87 }, 85, sent);
  assert.equal(risenAgain.length, 1);

  const nextWindow = collectSwitchHints(
    { ...base, fiveHourResetsAt: "2026-12-03T03:57:52Z" },
    85,
    sent,
  );
  assert.equal(nextWindow.length, 1);
  assert.match(nextWindow[0].key, /2026-12-03T03:57:52Z/);

  const errored = collectSwitchHints({ ...base, weeklyPct: 90, error: AUTH_ERROR_MESSAGE }, 85, sent);
  assert.equal(errored.length, 0);
});

test("3p alarm fires only on increase after a previous poll", () => {
  assert.equal(detectThirdPartyIncrease(null, { fiveHourPct: 0, weeklyPct: 50 }), null);
  assert.equal(detectThirdPartyIncrease({ fiveHourPct: 0, weeklyPct: 50 }, { fiveHourPct: 0, weeklyPct: 50 }), null);
  assert.equal(detectThirdPartyIncrease({ fiveHourPct: 10, weeklyPct: 50 }, { fiveHourPct: 0, weeklyPct: 50 }), null);

  const weeklyUp = detectThirdPartyIncrease({ fiveHourPct: 0, weeklyPct: 50 }, { fiveHourPct: 0, weeklyPct: 55 });
  assert.match(weeklyUp ?? "", /weekly 50% -> 55%/);

  const fiveHourUp = detectThirdPartyIncrease({ fiveHourPct: 0, weeklyPct: 50 }, { fiveHourPct: 5, weeklyPct: 50 });
  assert.match(fiveHourUp ?? "", /5h 0% -> 5%/);
});
