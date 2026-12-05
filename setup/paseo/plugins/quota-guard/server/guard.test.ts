import assert from "node:assert/strict";
import { test } from "node:test";
import { guardSettings } from "../shared/settings.ts";
import { Guard, type ExecFn, type Settings } from "./guard.ts";
import { AUTH_ERROR_MESSAGE, markLimited } from "./usage.ts";

const settings: Settings = guardSettings.schema.parse({});

function usageJson(fiveRemaining = 0.8, weekRemaining = 0.9, tpWeekRemaining = 0.5): string {
  return JSON.stringify({
    status: "SUCCESS",
    command: {
      name: "usage",
      data: {
        groups: [
          {
            name: "Gemini Models",
            buckets: [
              { id: "gemini-5h", window: "5h", remaining_fraction: fiveRemaining, reset_time: "2026-12-02T23:00:00Z" },
              { id: "gemini-weekly", window: "weekly", remaining_fraction: weekRemaining, reset_time: "2026-12-08T13:00:00Z" },
            ],
          },
          {
            name: "Claude and GPT models",
            buckets: [
              { id: "3p-weekly", window: "weekly", remaining_fraction: tpWeekRemaining },
              { id: "3p-5h", window: "5h", remaining_fraction: 1 },
            ],
          },
        ],
      },
    },
  });
}

test("auth error blocks polling, resets hints/3p, and only clears after an error-free poll", async () => {
  const responses: Array<() => Promise<{ stdout: string; stderr: string }>> = [
    async () => ({ stdout: usageJson(0.8, 0.9, 0.5), stderr: "" }),
    async () => {
      const error = Object.assign(new Error("Command failed"), {
        stdout: '{"status":"SUCCESS"}',
        stderr: "Visit https://accounts.google.com to sign in",
      });
      throw error;
    },
    async () => {
      throw new Error("ETIMEDOUT");
    },
    async () => ({ stdout: usageJson(0.95, 0.95, 1), stderr: "" }),
  ];
  const exec: ExecFn = async () => {
    const next = responses.shift();
    assert.ok(next);
    return next();
  };

  const guard = new Guard(exec);
  await guard.pollGemini(settings);
  guard.lastSuccessfulThirdParty = { fiveHourPct: 0, weeklyPct: 50 };
  guard.sentSwitchHints.add("switch-hint:5h:2026-12-02T23:00:00Z");
  assert.equal(guard.authBlocked, false);

  // Failed run with auth text in stderr stops polling and clears hint/3p state.
  const authReport = await guard.pollGemini(settings);
  assert.equal(authReport.authError, true);
  assert.equal(guard.authBlocked, true);
  assert.equal(guard.gemini?.error, AUTH_ERROR_MESSAGE);
  assert.equal(guard.thirdParty, null);
  assert.equal(guard.lastSuccessfulThirdParty, null);
  assert.equal(guard.sentSwitchHints.size, 0);

  // A subsequent manual poll that fails with a network timeout must NOT clear authBlocked.
  const timeoutReport = await guard.pollGemini(settings, { manual: true });
  assert.equal(timeoutReport.authError, false);
  assert.equal(guard.authBlocked, true);

  // Set limitUntil, then verify manual recovery drops limitUntil and clears authBlocked.
  guard.gemini = markLimited(guard.gemini, new Date("2026-12-02T19:00:00Z"));
  assert.ok(guard.gemini.limitUntil);

  const recovered = await guard.pollGemini(settings, { manual: true });
  assert.equal(recovered.authError, false);
  assert.equal(recovered.gemini.error, null);
  assert.equal(guard.authBlocked, false);
  assert.equal(guard.gemini?.limitUntil, null);
  assert.equal(guard.gemini?.fiveHourPct, 5);
});

test("shares in-flight poll across concurrent callers", async () => {
  let calls = 0;
  let release: (() => void) | undefined;
  const exec: ExecFn = () => {
    calls++;
    return new Promise((resolve) => {
      release = () => resolve({ stdout: usageJson(), stderr: "" });
    });
  };
  const guard = new Guard(exec);
  const first = guard.pollGemini(settings);
  const second = guard.pollGemini(settings);
  assert.equal(calls, 1);
  release?.();
  const [a, b] = await Promise.all([first, second]);
  assert.equal(a, b);
  assert.equal(calls, 1);
});

test("non-auth poll error keeps previous good numbers as estimate and leaves authBlocked false", async () => {
  let step = 0;
  const exec: ExecFn = async () => {
    step++;
    if (step === 1) return { stdout: usageJson(0.7, 0.8, 0.5), stderr: "" };
    if (step === 2) return { stdout: '{"status":"FAILED","error":"network unreachable"}', stderr: "" };
    throw new Error("socket hang up");
  };

  const guard = new Guard(exec);
  await guard.pollGemini(settings);
  assert.equal(guard.gemini?.fiveHourPct, 30);
  assert.equal(guard.gemini?.weeklyPct, 20);
  assert.equal(guard.gemini?.estimate, false);

  const second = await guard.pollGemini(settings);
  assert.equal(second.authError, false);
  assert.equal(guard.authBlocked, false);
  assert.equal(guard.gemini?.fiveHourPct, 30);
  assert.equal(guard.gemini?.weeklyPct, 20);
  assert.equal(guard.gemini?.estimate, true);
  assert.match(guard.gemini?.error ?? "", /network unreachable/);

  const third = await guard.pollGemini(settings);
  assert.equal(third.authError, false);
  assert.equal(guard.authBlocked, false);
  assert.equal(guard.gemini?.fiveHourPct, 30);
  assert.equal(guard.gemini?.weeklyPct, 20);
  assert.equal(guard.gemini?.estimate, true);
  assert.match(guard.gemini?.error ?? "", /failed or timed out/);
});
