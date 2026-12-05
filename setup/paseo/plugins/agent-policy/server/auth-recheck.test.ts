import assert from "node:assert/strict";
import { test } from "node:test";
import contribute from "../index.server.ts";
import { createPluginHarness, fakeAgy, flush, makeSettings, makeTempPaseoHome } from "./test-harness.ts";

test("auth failure then agy SUCCESS runs the next Gemini agent start on Gemini without manual refresh", async (t) => {
  const nowMs = Date.parse("2026-12-05T12:00:00Z");
  const agy = fakeAgy();

  const harness = createPluginHarness({
    settings: makeSettings({ pollSeconds: 600, switchHintPct: 100 }),
    now: () => nowMs,
  });
  const cleanup = contribute(harness.server, {
    exec: agy.exec,
    now: () => nowMs,
    paseoHome: makeTempPaseoHome(t),
  });
  try {
    // Initial poll hits auth failure.
    await flush();

    const createBefore = harness.hooks.get("agent.create.before");
    assert.ok(createBefore);

    // User signs in to agy without clicking manual refresh.
    agy.signIn();

    const result = (await createBefore(
      {
        request: {
          config: { provider: "antigravity", model: "gemini-4-hydrogen", cwd: "/repo" },
          metadata: {},
          workspaceId: null,
        },
      },
      { paseo: harness.paseo },
    )) as { config: { provider: string; model?: string }; metadata: Record<string, unknown> };

    assert.equal(result.config.provider, "antigravity");
    assert.equal(result.metadata["agent-policy.fallbackFrom"], undefined);
  } finally {
    if (typeof cleanup === "function") cleanup();
  }
});

test("repeated sign-in failures do not spam agy or notifications", async (t) => {
  const baseMs = Date.parse("2026-12-05T12:00:00Z");
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: baseMs });

  const agy = fakeAgy();

  const harness = createPluginHarness({
    settings: makeSettings({ pollSeconds: 60, switchHintPct: 100 }),
    now: () => Date.now(),
  });
  const cleanup = contribute(harness.server, {
    exec: agy.exec,
    now: () => Date.now(),
    paseoHome: makeTempPaseoHome(t),
  });
  try {
    // Initial poll fails with auth error (1 call).
    await flush();
    assert.equal(agy.calls(), 1);

    const createBefore = harness.hooks.get("agent.create.before");
    assert.ok(createBefore);

    // First Gemini start re-checks once (2 calls), fails, and falls back.
    // Subsequent starts within cooldown must not call agy again.
    for (let i = 0; i < 4; i++) {
      const result = (await createBefore(
        {
          request: {
            config: { provider: "antigravity", model: "gemini-4-hydrogen", cwd: "/repo" },
            metadata: {},
            workspaceId: null,
          },
        },
        { paseo: harness.paseo },
      )) as { config: { provider: string } };
      assert.equal(result.config.provider, "claude");
    }
    assert.equal(agy.calls(), 2);

    // Poll ticks before the slow auth-recheck interval (5 min) must not spam agy.
    t.mock.timers.tick(60_000);
    await flush();
    t.mock.timers.tick(60_000);
    await flush();
    assert.equal(agy.calls(), 2);

    // Repeated auth errors must not send notifications.
    assert.equal(harness.pushed.length, 0);
  } finally {
    if (typeof cleanup === "function") cleanup();
  }
});

test("Claude start in antigravity-only mode re-checks Gemini sign-in and respects cooldown", async (t) => {
  const nowMs = Date.parse("2026-12-05T12:00:00Z");

  // 1. After sign-in, a Claude start in antigravity-only mode re-checks agy and routes to Gemini.
  const agy1 = fakeAgy();
  const h1 = createPluginHarness({
    settings: makeSettings({ providerMode: "antigravity-only", pollSeconds: 600, switchHintPct: 100 }),
    now: () => nowMs,
  });
  const c1 = contribute(h1.server, { exec: agy1.exec, now: () => nowMs, paseoHome: makeTempPaseoHome(t) });
  try {
    await flush();
    const createBefore = h1.hooks.get("agent.create.before");
    assert.ok(createBefore);
    agy1.signIn();

    const result = (await createBefore(
      {
        request: {
          config: { provider: "claude", model: "claude-sonnet-5-5", cwd: "/repo" },
          metadata: {},
          workspaceId: null,
        },
      },
      { paseo: h1.paseo },
    )) as { config: { provider: string; model?: string } };
    assert.equal(result.config.provider, "antigravity");
  } finally {
    if (typeof c1 === "function") c1();
  }

  // 2. Repeated failures respect cooldown on subsequent Claude starts in antigravity-only mode.
  const agy2 = fakeAgy();
  const h2 = createPluginHarness({
    settings: makeSettings({ providerMode: "antigravity-only", pollSeconds: 600, switchHintPct: 100 }),
    now: () => nowMs,
  });
  const c2 = contribute(h2.server, { exec: agy2.exec, now: () => nowMs, paseoHome: makeTempPaseoHome(t) });
  try {
    await flush();
    assert.equal(agy2.calls(), 1);
    const createBefore = h2.hooks.get("agent.create.before");
    assert.ok(createBefore);

    await assert.rejects(
      createBefore(
        {
          request: {
            config: { provider: "claude", model: "claude-sonnet-5-5", cwd: "/repo" },
            metadata: {},
            workspaceId: null,
          },
        },
        { paseo: h2.paseo },
      ),
      /provider mode is antigravity-only/,
    );
    assert.equal(agy2.calls(), 2);

    await assert.rejects(
      createBefore(
        {
          request: {
            config: { provider: "claude", model: "claude-sonnet-5-5", cwd: "/repo" },
            metadata: {},
            workspaceId: null,
          },
        },
        { paseo: h2.paseo },
      ),
      /provider mode is antigravity-only/,
    );
    assert.equal(agy2.calls(), 2);
  } finally {
    if (typeof c2 === "function") c2();
  }
});

test("Claude start re-checks Gemini sign-in when Claude is over cap with fallback on, and skips otherwise", async (t) => {
  const nowMs = Date.parse("2026-12-05T12:00:00Z");
  const base = makeSettings();

  // 1. auto mode + fallback on + Claude over cap (92%) -> re-checks Gemini and falls back to antigravity.
  const agy1 = fakeAgy();
  const h1 = createPluginHarness({
    settings: makeSettings({ providerMode: "auto", pollSeconds: 600, switchHintPct: 100 }),
    claudeUsage: () => ({
      fiveHourPct: 92,
      weeklyPct: 10,
      fiveResetsAt: "2026-12-05T17:00:00Z",
      weeklyResetsAt: "2026-12-10T12:00:00Z",
    }),
    now: () => nowMs,
  });
  const c1 = contribute(h1.server, { exec: agy1.exec, now: () => nowMs, paseoHome: makeTempPaseoHome(t) });
  try {
    await flush();
    assert.equal(agy1.calls(), 1);
    const createBefore = h1.hooks.get("agent.create.before");
    assert.ok(createBefore);
    agy1.signIn();

    const result = (await createBefore(
      {
        request: {
          config: { provider: "claude", model: "claude-sonnet-5-5", cwd: "/repo" },
          metadata: {},
          workspaceId: null,
        },
      },
      { paseo: h1.paseo },
    )) as { config: { provider: string } };
    assert.equal(agy1.calls(), 2);
    assert.equal(result.config.provider, "antigravity");
  } finally {
    if (typeof c1 === "function") c1();
  }

  // 2. Same setup while signed out: re-checks once and respects cooldown on immediate repeat.
  const agy2 = fakeAgy();
  const h2 = createPluginHarness({
    settings: makeSettings({ providerMode: "auto", pollSeconds: 600, switchHintPct: 100 }),
    claudeUsage: () => ({
      fiveHourPct: 92,
      weeklyPct: 10,
      fiveResetsAt: "2026-12-05T17:00:00Z",
      weeklyResetsAt: "2026-12-10T12:00:00Z",
    }),
    now: () => nowMs,
  });
  const c2 = contribute(h2.server, { exec: agy2.exec, now: () => nowMs, paseoHome: makeTempPaseoHome(t) });
  try {
    await flush();
    assert.equal(agy2.calls(), 1);
    const createBefore = h2.hooks.get("agent.create.before");
    assert.ok(createBefore);

    await assert.rejects(
      createBefore(
        {
          request: {
            config: { provider: "claude", model: "claude-sonnet-5-5", cwd: "/repo" },
            metadata: {},
            workspaceId: null,
          },
        },
        { paseo: h2.paseo },
      ),
      /Antigravity: sign in required/,
    );
    assert.equal(agy2.calls(), 2);

    await assert.rejects(
      createBefore(
        {
          request: {
            config: { provider: "claude", model: "claude-sonnet-5-5", cwd: "/repo" },
            metadata: {},
            workspaceId: null,
          },
        },
        { paseo: h2.paseo },
      ),
      /Antigravity: sign in required/,
    );
    assert.equal(agy2.calls(), 2);
  } finally {
    if (typeof c2 === "function") c2();
  }

  // 3. Claude below cap, 4. fallback disabled, 5. claude-only -> must NOT call agy on Claude start.
  for (const scenario of [
    {
      label: "below-cap",
      settings: makeSettings({ providerMode: "auto", pollSeconds: 600, switchHintPct: 100 }),
      fiveHourPct: 20,
      expectProvider: "claude",
    },
    {
      label: "fallback-off",
      settings: makeSettings({
        providerMode: "auto",
        pollSeconds: 600,
        switchHintPct: 100,
        fallback: { ...base.fallback, enabled: false },
      }),
      fiveHourPct: 92,
      expectError: /Antigravity: sign in required/,
    },
    {
      label: "claude-only",
      settings: makeSettings({ providerMode: "claude-only", pollSeconds: 600, switchHintPct: 100 }),
      fiveHourPct: 92,
      expectError: /provider mode is claude-only/,
    },
  ]) {
    const agy = fakeAgy();
    const harness = createPluginHarness({
      settings: scenario.settings,
      claudeUsage: () => ({
        fiveHourPct: scenario.fiveHourPct,
        weeklyPct: 10,
        fiveResetsAt: "2026-12-05T17:00:00Z",
        weeklyResetsAt: "2026-12-10T12:00:00Z",
      }),
      now: () => nowMs,
    });
    const expectedAgyCalls = scenario.label === "claude-only" ? 0 : 1;
    const cleanup = contribute(harness.server, { exec: agy.exec, now: () => nowMs, paseoHome: makeTempPaseoHome(t) });
    try {
      await flush();
      assert.equal(agy.calls(), expectedAgyCalls, scenario.label);
      const createBefore = harness.hooks.get("agent.create.before");
      assert.ok(createBefore);
      agy.signIn();

      const req = {
        request: {
          config: { provider: "claude", model: "claude-sonnet-5-5", cwd: "/repo" },
          metadata: {},
          workspaceId: null,
        },
      };
      if (scenario.expectError) {
        await assert.rejects(createBefore(req, { paseo: harness.paseo }), scenario.expectError);
      } else {
        const res = (await createBefore(req, { paseo: harness.paseo })) as { config: { provider: string } };
        assert.equal(res.config.provider, scenario.expectProvider, scenario.label);
      }
      assert.equal(agy.calls(), expectedAgyCalls, scenario.label);
    } finally {
      if (typeof cleanup === "function") cleanup();
    }
  }
});

test("poll timer re-checks Gemini sign-in on the exact pollSeconds tick without skipping", async (t) => {
  const baseMs = Date.parse("2026-12-05T12:00:00Z");
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: baseMs });

  const agy = fakeAgy();

  const harness = createPluginHarness({
    settings: makeSettings({ pollSeconds: 600, switchHintPct: 100 }),
    now: () => Date.now(),
  });
  const cleanup = contribute(harness.server, { exec: agy.exec, now: () => Date.now(), paseoHome: makeTempPaseoHome(t) });
  try {
    await flush();
    assert.equal(agy.calls(), 1);

    const readStatus = harness.handlers.get("agent-policy.status");
    assert.ok(readStatus);

    agy.signIn();
    t.mock.timers.tick(600_000);
    await flush();

    assert.equal(agy.calls(), 2);
    const status = (await readStatus({}, { paseo: harness.paseo })) as {
      gemini: { usage: { error: string | null; fiveHourPct: number | null } | null };
    };
    assert.equal(status.gemini.usage?.error, null);
    assert.equal(status.gemini.usage?.fiveHourPct, 10);
  } finally {
    if (typeof cleanup === "function") cleanup();
  }
});

test("poll timer re-checks Gemini sign-in on the 5th tick when pollSeconds is 60", async (t) => {
  const baseMs = Date.parse("2026-12-05T12:00:00Z");
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: baseMs });

  const agy = fakeAgy({ fiveRemaining: 0.85 });

  const harness = createPluginHarness({
    settings: makeSettings({ pollSeconds: 60, switchHintPct: 100 }),
    now: () => Date.now(),
  });
  const cleanup = contribute(harness.server, { exec: agy.exec, now: () => Date.now(), paseoHome: makeTempPaseoHome(t) });
  try {
    await flush();
    assert.equal(agy.calls(), 1);

    // First 4 ticks (4 min < 5 min floor) must not re-poll agy.
    for (let i = 0; i < 4; i++) {
      t.mock.timers.tick(60_000);
      await flush();
    }
    assert.equal(agy.calls(), 1);

    // User signs in before the 5th tick (5 min total): 5th tick re-checks and recovers.
    agy.signIn();
    t.mock.timers.tick(60_000);
    await flush();
    assert.equal(agy.calls(), 2);

    const readStatus = harness.handlers.get("agent-policy.status");
    assert.ok(readStatus);
    const status = (await readStatus({}, { paseo: harness.paseo })) as {
      gemini: { usage: { error: string | null; fiveHourPct: number | null } | null };
    };
    assert.equal(status.gemini.usage?.error, null);
    assert.equal(status.gemini.usage?.fiveHourPct, 15);
  } finally {
    if (typeof cleanup === "function") cleanup();
  }
});

test("single-provider modes never poll the disabled provider across startup, timers, hooks, refresh, or usage source", async (t) => {
  const baseMs = Date.parse("2026-12-05T12:00:00Z");
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: baseMs });

  // 1. claude-only: agy must never be invoked and Antigravity usage source must stay disabled.
  const agyMissing = fakeAgy();
  const claudeHarness = createPluginHarness({
    settings: makeSettings({ providerMode: "claude-only", pollSeconds: 60, switchHintPct: 100 }),
    now: () => Date.now(),
  });
  const claudeCleanup = contribute(claudeHarness.server, {
    exec: agyMissing.exec,
    now: () => Date.now(),
    paseoHome: makeTempPaseoHome(t),
  });
  try {
    await flush();
    const createBefore = claudeHarness.hooks.get("agent.create.before");
    const refreshStatus = claudeHarness.handlers.get("agent-policy.refresh");
    const antigravitySource = claudeHarness.usageSources[0];
    assert.ok(createBefore);
    assert.ok(refreshStatus);
    assert.ok(antigravitySource);

    await createBefore(
      { request: { config: { provider: "claude", model: "claude-sonnet-5-5", cwd: "/repo" }, metadata: {}, workspaceId: null } },
      { paseo: claudeHarness.paseo },
    );
    t.mock.timers.tick(60_000);
    await flush();
    await refreshStatus({}, { paseo: claudeHarness.paseo });

    assert.deepEqual(await antigravitySource.discover({ kind: "global" }), []);
    const report = await antigravitySource.fetch({});
    assert.equal(report.status, "error");
    if (report.status === "error") assert.match(report.error, /claude-only/);
    assert.equal(agyMissing.calls(), 0);
  } finally {
    if (typeof claudeCleanup === "function") claudeCleanup();
  }

  // 2. antigravity-only: Claude listUsage must never be invoked.
  const agyOk = fakeAgy();
  agyOk.signIn();
  const agyHarness = createPluginHarness({
    settings: makeSettings({ providerMode: "antigravity-only", pollSeconds: 60, switchHintPct: 100 }),
    now: () => Date.now(),
  });
  const agyCleanup = contribute(agyHarness.server, {
    exec: agyOk.exec,
    now: () => Date.now(),
    paseoHome: makeTempPaseoHome(t),
  });
  try {
    await flush();
    const createBefore = agyHarness.hooks.get("agent.create.before");
    const refreshStatus = agyHarness.handlers.get("agent-policy.refresh");
    assert.ok(createBefore);
    assert.ok(refreshStatus);

    await createBefore(
      { request: { config: { provider: "antigravity", model: "gemini-4-hydrogen", cwd: "/repo" }, metadata: {}, workspaceId: null } },
      { paseo: agyHarness.paseo },
    );
    t.mock.timers.tick(60_000);
    await flush();
    await refreshStatus({}, { paseo: agyHarness.paseo });

    assert.equal(agyHarness.getClaudeCalls(), 0);
  } finally {
    if (typeof agyCleanup === "function") agyCleanup();
  }
});
