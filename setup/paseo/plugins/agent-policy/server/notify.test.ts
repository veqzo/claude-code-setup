import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import { createNotifier, ntfyAllowed, tokenFor } from "./notify.ts";

const NTFY_OFF = { enabled: false, url: "https://ntfy.sh", topic: "" };

function makeTestServer() {
  const pushed: Array<{ title: string; body: string; key?: string; open?: { type: string; agentId: string } }> = [];
  const server = {
    notifications: {
      async send(input: { title: string; body: string; key?: string; open?: { type: string; agentId: string } }) {
        pushed.push(input);
        return { status: "sent" };
      },
    },
  } as unknown as PluginServerContext;
  return { server, pushed };
}

test("allows only the public ntfy server and the daemon's HTTPS origin", () => {
  assert.ok(ntfyAllowed("https://ntfy.sh", ""));
  assert.ok(ntfyAllowed("https://ntfy.example.com/subpath", "https://ntfy.example.com"));
  assert.equal(ntfyAllowed("https://unapproved.example.com", ""), false);
  assert.equal(ntfyAllowed("http://ntfy.example.com", "http://ntfy.example.com"), false);
  assert.equal(ntfyAllowed("https://user@ntfy.sh", ""), false);
});

test("sends the ntfy token only to the origin in NTFY_URL", () => {
  const env = { NTFY_TOKEN: "tk_test", NTFY_URL: "https://ntfy.example.com" };
  assert.equal(tokenFor("https://ntfy.example.com/", env), "tk_test");
  assert.equal(tokenFor("https://ntfy.example.com:443", env), "tk_test");
  assert.equal(tokenFor("https://evil.example.net", env), null);
  assert.equal(tokenFor("http://ntfy.example.com", env), null);
  assert.equal(tokenFor("https://ntfy.example.com", { NTFY_TOKEN: "tk_test" }), null);
  assert.equal(tokenFor("not a url", env), null);
});

test("sends one cap alert per provider per capped period across sources and no 30-min repeats or recovery push", async () => {
  let clock = Date.parse("2026-12-04T12:00:00Z");
  const { server, pushed } = makeTestServer();
  const notifier = createNotifier(server, () => clock);

  const reset1 = Date.parse("2026-12-04T14:00:00Z");

  // 1. First cap alert (e.g. from limit message with 1h guess) fires.
  const first = await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "limit message",
      resetsAtMs: clock + 3600_000,
      agentId: "agent-1",
    },
    NTFY_OFF,
  );
  assert.equal(first.push, "sent");
  assert.equal(pushed.length, 1);
  // Active cap suppresses fallback for antigravity, but not claude.
  const suppressedFallback = await notifier.fallback(
    {
      fromProvider: "antigravity",
      title: "Fallback",
      body: "suppressed",
      key: "fb-1",
    },
    NTFY_OFF,
  );
  assert.equal(suppressedFallback.push, "suppressed");

  // 2. Poll arrives with real reset time (14:00) -> extends period, sends NO second alert.
  clock += 5 * 60_000;
  const fromPoll = await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "5h window at 95% (cap 90%)",
      resetsAtMs: reset1,
    },
    NTFY_OFF,
  );
  assert.equal(fromPoll.push, "cooldown");
  assert.equal(pushed.length, 1);

  // 3. Even 45 minutes later (> old 30-min cooldown), still inside the same capped period -> no repeat.
  clock += 45 * 60_000;
  const repeat = await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "5h window at 96% (cap 90%)",
      resetsAtMs: reset1 + 1000, // slight API drift
    },
    NTFY_OFF,
  );
  assert.equal(repeat.push, "cooldown");
  assert.equal(pushed.length, 1);

  // 4. Independent provider gets its own cap alert.
  const claudeFirst = await notifier.cap(
    {
      provider: "claude",
      title: "Claude is over its cap",
      body: "5h window at 90% (cap 85%)",
      resetsAtMs: reset1,
    },
    NTFY_OFF,
  );
  assert.equal(claudeFirst.push, "sent");
  assert.equal(pushed.length, 2);

  // 5. Stale/errored non-capped check does NOT clear an active capped period before reset.
  notifier.syncCap("antigravity", false);
  const stillSuppressed = await notifier.fallback(
    { fromProvider: "antigravity", title: "Fallback", body: "still capped", key: "fb-2" },
    NTFY_OFF,
  );
  assert.equal(stillSuppressed.push, "suppressed");

  // 6. After reset1 + 1000 passes without a fresh non-capped reading, still capped in reset2 extends period with NO alert.
  clock = reset1 + 1000;
  assert.equal(pushed.length, 2);

  const reset2 = Date.parse("2026-12-04T19:00:00Z");
  const stillCapped = await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "5h window at 92% (cap 90%)",
      resetsAtMs: reset2,
    },
    NTFY_OFF,
  );
  assert.equal(stillCapped.push, "cooldown");
  assert.equal(pushed.length, 2);

  // Fresh non-capped reading BEFORE reset2 does not end the period.
  notifier.syncCap("antigravity", true);
  const stillBlockedBeforeReset2 = await notifier.fallback(
    { fromProvider: "antigravity", title: "Fallback", body: "still capped", key: "fb-3" },
    NTFY_OFF,
  );
  assert.equal(stillBlockedBeforeReset2.push, "suppressed");

  // 7. After reset2 passes AND a fresh non-capped reading arrives, period ends (no recovery push) and next cap sends a new alert.
  clock = reset2;
  notifier.syncCap("antigravity", true);
  assert.equal(pushed.length, 2);

  const reset3 = Date.parse("2026-12-05T00:00:00Z");
  const nextPeriod = await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "5h window at 91% (cap 90%)",
      resetsAtMs: reset3,
    },
    NTFY_OFF,
  );
  assert.equal(nextPeriod.push, "sent");
  assert.equal(pushed.length, 3);
  assert.notEqual(pushed[2]?.key, pushed[0]?.key);
});

test("suppresses fallback push while provider is announced as capped and sends it otherwise", async () => {
  let clock = Date.parse("2026-12-04T12:00:00Z");
  const { server, pushed } = makeTestServer();
  const notifier = createNotifier(server, () => clock);
  const reset1 = Date.parse("2026-12-04T14:00:00Z");

  // 1. No cap alert sent for antigravity -> fallback push IS sent.
  const withoutCap = await notifier.fallback(
    {
      fromProvider: "antigravity",
      title: "Fallback: Antigravity > Claude",
      body: "New agent runs on Claude. Antigravity: sign in required",
      key: "fallback:agent-1",
      agentId: "agent-1",
    },
    NTFY_OFF,
  );
  assert.equal(withoutCap.push, "sent");
  assert.equal(pushed.length, 1);

  // 2. Cap alert sent for antigravity -> fallback push for antigravity IS suppressed.
  await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "5h window at 95% (cap 90%)",
      resetsAtMs: reset1,
    },
    NTFY_OFF,
  );
  assert.equal(pushed.length, 2);

  const whileCapped = await notifier.fallback(
    {
      fromProvider: "antigravity",
      title: "Fallback: Antigravity > Claude",
      body: "New agent runs on Claude.",
      key: "fallback:agent-2",
      agentId: "agent-2",
    },
    NTFY_OFF,
  );
  assert.equal(whileCapped.push, "suppressed");
  assert.equal(pushed.length, 2);

  // 3. Another provider without an announced cap still sends fallback push.
  const otherProvider = await notifier.fallback(
    {
      fromProvider: "claude",
      title: "Fallback: Claude > Antigravity",
      body: "New agent runs on Antigravity.",
      key: "fallback:agent-3",
      agentId: "agent-3",
    },
    NTFY_OFF,
  );
  assert.equal(otherProvider.push, "sent");
  assert.equal(pushed.length, 3);

  // 4. At reset1 without a fresh non-capped reading, fallback push stays suppressed; after syncCap(true), it sends again.
  clock = reset1;
  const beforeFresh = await notifier.fallback(
    {
      fromProvider: "antigravity",
      title: "Fallback: Antigravity > Claude",
      body: "New agent runs on Claude. Antigravity: sign in required",
      key: "fallback:agent-4-suppressed",
      agentId: "agent-4",
    },
    NTFY_OFF,
  );
  assert.equal(beforeFresh.push, "suppressed");
  assert.equal(pushed.length, 3);

  notifier.syncCap("antigravity", true);
  const afterReset = await notifier.fallback(
    {
      fromProvider: "antigravity",
      title: "Fallback: Antigravity > Claude",
      body: "New agent runs on Claude. Antigravity: sign in required",
      key: "fallback:agent-4",
      agentId: "agent-4",
    },
    NTFY_OFF,
  );
  assert.equal(afterReset.push, "sent");
  assert.equal(pushed.length, 4);
});

test("retries cap alert in the same period when delivery fails", async () => {
  const clock = Date.parse("2026-12-04T12:00:00Z");
  let failNext = true;
  const pushed: Array<{ title: string; key?: string }> = [];
  const server = {
    notifications: {
      async send(input: { title: string; key?: string }) {
        if (failNext) throw new Error("network down");
        pushed.push(input);
        return { status: "sent" };
      },
    },
  } as unknown as PluginServerContext;

  const notifier = createNotifier(server, () => clock);
  const reset1 = Date.parse("2026-12-04T14:00:00Z");

  // 1. First delivery fails -> not marked announced; fallback is not suppressed.
  const failed = await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "5h window at 95% (cap 90%)",
      resetsAtMs: reset1,
    },
    NTFY_OFF,
  );
  assert.match(failed.push, /^failed:/);
  assert.equal(pushed.length, 0);

  // 2. Next poll in the same period succeeds -> alert is delivered and period is now announced.
  failNext = false;
  const retried = await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "5h window at 95% (cap 90%)",
      resetsAtMs: reset1,
    },
    NTFY_OFF,
  );
  assert.equal(retried.push, "sent");
  assert.equal(pushed.length, 1);

  // 3. Subsequent poll in the same period is deduplicated.
  const deduped = await notifier.cap(
    {
      provider: "antigravity",
      title: "Antigravity is over its cap",
      body: "5h window at 96% (cap 90%)",
      resetsAtMs: reset1,
    },
    NTFY_OFF,
  );
  assert.equal(deduped.push, "cooldown");
  assert.equal(pushed.length, 1);
});

test("partial delivery failure (push succeeds, ntfy fails) still deduplicates the period", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response("err", { status: 500 })) as typeof fetch;

  try {
    const clock = Date.parse("2026-12-04T12:00:00Z");
    const { server, pushed } = makeTestServer();
    const notifier = createNotifier(server, () => clock);
    const ntfyOn = { enabled: true, url: "https://ntfy.sh", topic: "alerts" };
    const reset1 = Date.parse("2026-12-04T14:00:00Z");

    const first = await notifier.cap(
      {
        provider: "claude",
        title: "Claude is over its cap",
        body: "5h window at 90% (cap 85%)",
        resetsAtMs: reset1,
      },
      ntfyOn,
    );
    assert.equal(first.push, "sent");
    assert.equal(first.ntfy, "failed: HTTP 500");
    assert.equal(pushed.length, 1);

    const second = await notifier.cap(
      {
        provider: "claude",
        title: "Claude is over its cap",
        body: "5h window at 91% (cap 85%)",
        resetsAtMs: reset1,
      },
      ntfyOn,
    );
    assert.equal(second.push, "cooldown");
    assert.equal(pushed.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ignores non-object JSON and invalid persisted cap entries while keeping valid ones", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "paseo-notify-state-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const stateFile = path.join(dir, "cap-state.json");
  const clock = Date.parse("2026-12-04T12:00:00Z");
  const reset = Date.parse("2026-12-04T14:00:00Z");

  // Non-object top-level JSON and arrays start clean without throwing.
  for (const raw of ["null", "[]", '"text"', JSON.stringify({ activeCaps: ["bad"], periods: [99] })]) {
    fs.writeFileSync(stateFile, raw, "utf8");
    const { server, pushed } = makeTestServer();
    const notifier = createNotifier(server, () => clock, { stateFile });
    const res = await notifier.cap(
      { provider: "0", title: "Cap", body: "over", resetsAtMs: reset },
      NTFY_OFF,
    );
    assert.equal(res.push, "sent", raw);
    assert.equal(pushed.length, 1, raw);
    assert.equal(pushed[0]?.key, "cap:0:1", raw);
  }

  // Mixed valid and invalid entries: invalid entries dropped, valid kept.
  fs.writeFileSync(
    stateFile,
    JSON.stringify({
      activeCaps: {
        claude: { resetsAtMs: reset, startedAtMs: clock - 60_000 },
        badPrimitive: "nope",
        badArray: [1, 2],
        missingStart: { resetsAtMs: reset },
        nonFiniteStart: { resetsAtMs: reset, startedAtMs: "123" },
        badReset: { resetsAtMs: "soon", startedAtMs: clock },
      },
      periods: {
        claude: 4,
        antigravity: 2,
        negative: -1,
        float: 1.5,
        text: "3",
      },
    }),
    "utf8",
  );

  const { server, pushed } = makeTestServer();
  const notifier = createNotifier(server, () => clock, { stateFile });

  // claude stayed active -> deduped; bad entries were not treated as active caps.
  const claudeDup = await notifier.cap(
    { provider: "claude", title: "Claude cap", body: "over", resetsAtMs: reset },
    NTFY_OFF,
  );
  assert.equal(claudeDup.push, "cooldown");
  const badCap = await notifier.cap(
    { provider: "badPrimitive", title: "Bad cap", body: "over", resetsAtMs: reset },
    NTFY_OFF,
  );
  assert.equal(badCap.push, "sent");
  assert.equal(badCap.push === "sent" && pushed.at(-1)?.key, "cap:badPrimitive:1");

  // antigravity kept period=2 so its next cap uses period 3.
  const agyCap = await notifier.cap(
    { provider: "antigravity", title: "Agy cap", body: "over", resetsAtMs: reset },
    NTFY_OFF,
  );
  assert.equal(agyCap.push, "sent");
  assert.equal(pushed.at(-1)?.key, "cap:antigravity:3");
});

test("logs non-ENOENT state read errors, skips ENOENT warning, and writes state atomically via temp file + rename", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "paseo-notify-io-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const clock = Date.parse("2026-12-04T12:00:00Z");
  const reset = Date.parse("2026-12-04T14:00:00Z");

  const warnings: unknown[][] = [];
  t.mock.method(console, "warn", (...args: unknown[]) => {
    warnings.push(args);
  });

  // 1. Missing state file (ENOENT) starts fresh without warning.
  const missingFile = path.join(dir, "missing-cap-state.json");
  const { server: s1 } = makeTestServer();
  createNotifier(s1, () => clock, { stateFile: missingFile });
  assert.equal(warnings.length, 0);

  // 2. Corrupt JSON logs a [agent-policy] warning and starts fresh.
  const corruptFile = path.join(dir, "corrupt-cap-state.json");
  fs.writeFileSync(corruptFile, "{bad json", "utf8");
  const { server: s2 } = makeTestServer();
  createNotifier(s2, () => clock, { stateFile: corruptFile });
  assert.equal(warnings.length, 1);
  assert.match(String(warnings[0]?.[0] ?? ""), /^\[agent-policy\]/);

  // 3. Non-ENOENT filesystem error (directory instead of file -> EISDIR) logs a warning.
  const dirAsFile = path.join(dir, "as-dir");
  fs.mkdirSync(dirAsFile);
  warnings.length = 0;
  const { server: s3 } = makeTestServer();
  createNotifier(s3, () => clock, { stateFile: dirAsFile });
  assert.equal(warnings.length, 1);
  assert.match(String(warnings[0]?.[0] ?? ""), /^\[agent-policy\]/);

  // 4. saveState writes to a temp file in the same directory and renames it, leaving no temp files behind.
  const saveDir = path.join(dir, "atomic");
  const stateFile = path.join(saveDir, "cap-state.json");
  const renameSpy = t.mock.method(fs, "renameSync");
  const { server: s4 } = makeTestServer();
  const notifier = createNotifier(s4, () => clock, { stateFile });
  await notifier.cap({ provider: "claude", title: "Claude cap", body: "over", resetsAtMs: reset }, NTFY_OFF);
  await notifier.cap({ provider: "claude", title: "Claude cap", body: "over", resetsAtMs: reset + 3600_000 }, NTFY_OFF);

  assert.equal(renameSpy.mock.callCount(), 2);
  assert.deepEqual(fs.readdirSync(saveDir), ["cap-state.json"]);
  const persisted: unknown = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  assert.partialDeepStrictEqual(persisted, {
    activeCaps: { claude: { resetsAtMs: reset + 3600_000 } },
    periods: { claude: 1 },
  });
});

test("ends a capped period after 1h without usage data once its reset has passed", async () => {
  let clock = Date.parse("2026-12-04T12:00:00Z");
  const { server, pushed } = makeTestServer();
  const notifier = createNotifier(server, () => clock);
  const reset = clock + 3600_000;
  const capInput = { provider: "claude", title: "Claude is over its cap", body: "limit message", resetsAtMs: reset };
  const fallbackInput = { fromProvider: "claude", title: "Fallback", body: "x", key: "fb" };

  assert.equal((await notifier.cap(capInput, NTFY_OFF)).push, "sent");

  // Usage errors after the reset: a short outage does not end the period.
  clock = reset + 30 * 60_000;
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback(fallbackInput, NTFY_OFF)).push, "suppressed");

  // Just under 1h of unavailable usage: still suppressed.
  clock = reset + 30 * 60_000 + 3600_000 - 1;
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback(fallbackInput, NTFY_OFF)).push, "suppressed");

  // 1h of unavailable usage: the period ends, so alerts are no longer stuck.
  clock += 1;
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback({ ...fallbackInput, key: "fb-2" }, NTFY_OFF)).push, "sent");
  assert.equal((await notifier.cap({ ...capInput, resetsAtMs: clock + 3600_000 }, NTFY_OFF)).push, "sent");
  assert.equal(pushed.length, 3);
});

test("ends a null-reset capped period no earlier than 1h after start, and only after 1h without usage data", async () => {
  let clock = Date.parse("2026-12-04T12:00:00Z");
  const { server } = makeTestServer();
  const notifier = createNotifier(server, () => clock);
  const startedAt = clock;
  const fallbackInput = { fromProvider: "claude", title: "Fallback", body: "x", key: "fb" };

  await notifier.cap({ provider: "claude", title: "Claude is over its cap", body: "x", resetsAtMs: null }, NTFY_OFF);

  // Usage unavailable from the start: the 1h outage and the 1h nominal end coincide.
  notifier.syncCap("claude", false);
  clock = startedAt + 3600_000 - 1;
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback(fallbackInput, NTFY_OFF)).push, "suppressed");

  clock = startedAt + 3600_000;
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback({ ...fallbackInput, key: "fb-2" }, NTFY_OFF)).push, "sent");
});

test("a short usage outage does not end a long null-reset capped period that is still capped", async () => {
  let clock = Date.parse("2026-12-04T12:00:00Z");
  const { server, pushed } = makeTestServer();
  const notifier = createNotifier(server, () => clock);
  const capInput = { provider: "claude", title: "Claude is over its cap", body: "weekly", resetsAtMs: null };
  const fallbackInput = { fromProvider: "claude", title: "Fallback", body: "x", key: "fb" };

  await notifier.cap(capInput, NTFY_OFF);
  // Capped readings without a reset time keep arriving for 3h.
  clock += 3 * 3600_000;
  assert.equal((await notifier.cap(capInput, NTFY_OFF)).push, "cooldown");

  // Usage goes stale: the first unavailable reading must not end the period.
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback(fallbackInput, NTFY_OFF)).push, "suppressed");

  // Usage returns, still capped: no second alert for the same period.
  clock += 30 * 60_000;
  assert.equal((await notifier.cap(capInput, NTFY_OFF)).push, "cooldown");
  assert.equal(pushed.length, 1);

  // A sustained outage of 1h after the last capped reading ends the period.
  clock += 60_000;
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback(fallbackInput, NTFY_OFF)).push, "suppressed");
  clock += 3600_000;
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback({ ...fallbackInput, key: "fb-2" }, NTFY_OFF)).push, "sent");
});

test("a restored capped period without outage data waits 1h after its first unavailable reading", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "paseo-notify-restore-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const stateFile = path.join(dir, "cap-state.json");
  const startedAtMs = Date.parse("2026-12-04T08:00:00Z");
  // State written by the previous version: no outage field.
  fs.writeFileSync(stateFile, JSON.stringify({ activeCaps: { claude: { resetsAtMs: null, startedAtMs } }, periods: { claude: 1 } }));
  let clock = startedAtMs + 5 * 3600_000;
  const { server } = makeTestServer();
  const notifier = createNotifier(server, () => clock, { stateFile });
  const fallbackInput = { fromProvider: "claude", title: "Fallback", body: "x", key: "fb" };

  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback(fallbackInput, NTFY_OFF)).push, "suppressed");

  clock += 3600_000;
  notifier.syncCap("claude", false);
  assert.equal((await notifier.fallback({ ...fallbackInput, key: "fb-2" }, NTFY_OFF)).push, "sent");
});
