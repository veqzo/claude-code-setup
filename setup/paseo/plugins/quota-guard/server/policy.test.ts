import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { DEFAULT_CLAUDE_BY_ROLE, DEFAULT_GEMINI_MODELS } from "../shared/settings.ts";
import {
  allowedGeminiModel,
  decide,
  mergeAgentConfig,
  overCap,
  type AgentConfig,
  type PolicyInput,
  type PolicySettings,
  type Usage,
} from "./policy.ts";
import { READ_ONLY_META, withReadOnlyFlag } from "./readonly.ts";
import type { ProfileLike } from "./roles.ts";
import { isLimitMessage, markLimited, parseAgyUsage, parseClaudeUsage, withAge } from "./usage.ts";

const require = createRequire(import.meta.url);
const { parseJsonc } = require("../../../../scripts/paseo/build-config.js") as {
  parseJsonc(text: string, label?: string): {
    daemon?: { agentProfiles?: Array<{ provider?: string; model?: string; name?: string }> };
  };
};

const now = new Date("2026-11-26T12:00:00Z");
const settings: PolicySettings = {
  caps: { gemini: { fiveHourPct: 90, weeklyPct: 90 }, claude: { fiveHourPct: 85, weeklyPct: 80 } },
  fallback: {
    enabled: true,
    claudeModel: "claude-sonnet-5-5",
    geminiModel: "gemini-4-hydrogen",
    claudeByRole: { ...DEFAULT_CLAUDE_BY_ROLE },
  },
  geminiModels: ["gemini-4-hydrogen", "gemini-4-neon", "gemini-pro-orchestrator-neon"],
};

function usage(fiveHourPct: number | null, weeklyPct: number | null, extra: Partial<Usage> = {}): Usage {
  return { fiveHourPct, weeklyPct, resetsAt: null, fetchedAt: now.toISOString(), estimate: false, limitUntil: null, error: null, ...extra };
}

function input(overrides: Partial<PolicyInput>): PolicyInput {
  return {
    config: { provider: "antigravity", model: "gemini-4-hydrogen", modeId: "auto", thinkingOptionId: "high" },
    role: "unknown",
    profiles: [],
    settings,
    gemini: usage(10, 20),
    claude: usage(10, 10),
    geminiSignedOut: false,
    now,
    ...overrides,
  };
}

test("every antigravity profile model in config.base.jsonc is in DEFAULT_GEMINI_MODELS", () => {
  const basePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../config.base.jsonc");
  const base = parseJsonc(fs.readFileSync(basePath, "utf8"), "config.base.jsonc");
  const profiles = base.daemon?.agentProfiles ?? [];
  const allowed = new Set<string>(DEFAULT_GEMINI_MODELS);
  for (const profile of profiles) {
    if (profile.provider === "antigravity") {
      assert.ok(profile.model && allowed.has(profile.model), `${profile.name}: ${profile.model}`);
    }
  }
});

test("injects AGY_CLI_FORCE_FILE_TOKEN_STORAGE only and keeps allowed Gemini models", () => {
  const hydrogen = decide(input({}));
  assert.equal(hydrogen.event, null);
  assert.equal(hydrogen.config.model, "gemini-4-hydrogen");
  assert.deepEqual(hydrogen.env, { AGY_CLI_FORCE_FILE_TOKEN_STORAGE: "1" });

  const neon = decide(input({ config: { provider: "antigravity", model: "gemini-4-neon", modeId: "auto" } }));
  assert.equal(neon.event, null);
  assert.equal(neon.config.model, "gemini-4-neon");
  assert.deepEqual(neon.env, { AGY_CLI_FORCE_FILE_TOKEN_STORAGE: "1" });
});

test("replaces non-Gemini or missing model on antigravity agents and uses allowedGeminiModel", () => {
  const claudeModel = decide(input({ config: { provider: "antigravity", model: "claude-sonnet-5-5", modeId: "auto" } }));
  assert.equal(claudeModel.config.provider, "antigravity");
  assert.equal(claudeModel.config.model, "gemini-4-hydrogen");
  assert.deepEqual(claudeModel.env, { AGY_CLI_FORCE_FILE_TOKEN_STORAGE: "1" });
  assert.deepEqual(claudeModel.event, {
    kind: "model",
    from: "claude-sonnet-5-5",
    to: "gemini-4-hydrogen",
  });

  const missingModel = decide(input({ config: { provider: "antigravity", modeId: "auto" } }));
  assert.equal(missingModel.config.model, "gemini-4-hydrogen");
  assert.deepEqual(missingModel.event, {
    kind: "model",
    from: undefined,
    to: "gemini-4-hydrogen",
  });

  const customSettings: PolicySettings = {
    ...settings,
    fallback: { ...settings.fallback, geminiModel: "disallowed-model" },
    geminiModels: ["gemini-4-neon", "gemini-4-hydrogen"],
  };
  assert.equal(allowedGeminiModel(customSettings), "gemini-4-neon");
  const replaced = decide(input({ settings: customSettings, config: { provider: "antigravity", model: "bad" } }));
  assert.equal(replaced.config.model, "gemini-4-neon");
  const fromClaude = decide(input({ settings: customSettings, config: { provider: "claude" }, claude: usage(95, 0) }));
  assert.equal(fromClaude.config.model, "gemini-4-neon");
});

test("mergeAgentConfig handles provider switch, model-only change, and no-op", () => {
  const original: AgentConfig & { cwd: string } = {
    provider: "antigravity",
    model: "claude-sonnet-5-5",
    modeId: "auto",
    thinkingOptionId: "high",
    providerOptions: { custom: true },
    cwd: "/repo",
  };

  const modelOnly = mergeAgentConfig(original, { ...original, model: "gemini-4-hydrogen" });
  assert.equal(modelOnly.model, "gemini-4-hydrogen");
  assert.equal(modelOnly.thinkingOptionId, "high");
  assert.equal(modelOnly.providerOptions, undefined);
  assert.equal(modelOnly.cwd, "/repo");

  const switched = mergeAgentConfig(original, {
    provider: "claude",
    model: "claude-sonnet-5-5",
    modeId: "acceptEdits",
  });
  assert.equal(switched.provider, "claude");
  assert.equal(switched.modeId, "acceptEdits");
  assert.equal(switched.thinkingOptionId, undefined);
  assert.equal(switched.providerOptions, undefined);

  const switchedProfile = mergeAgentConfig(original, {
    provider: "claude",
    model: "claude-sonnet-5-5",
    modeId: "plan",
    thinkingOptionId: "medium",
    systemPrompt: "Read-only review.",
  });
  assert.equal(switchedProfile.thinkingOptionId, "medium");
  assert.equal(switchedProfile.systemPrompt, "Read-only review.");
  assert.equal(switchedProfile.providerOptions, undefined);

  assert.equal(mergeAgentConfig(original, original), original);
});

test("blocks Claude -> agy fallback and falls back or blocks agy when geminiSignedOut is true", () => {
  const claudeBlocked = decide(
    input({
      config: { provider: "claude", model: "claude-sonnet-5-5" },
      claude: usage(95, 10),
      geminiSignedOut: true,
    }),
  );
  assert.equal(claudeBlocked.event?.kind, "blocked");
  assert.match(claudeBlocked.event?.kind === "blocked" ? claudeBlocked.event.reason : "", /Antigravity: sign in required/);

  const agyToClaude = decide(input({ geminiSignedOut: true }));
  assert.deepEqual(agyToClaude.event, {
    kind: "fallback",
    from: "antigravity",
    to: "claude",
    reason: "Antigravity: sign in required",
  });
  assert.equal(agyToClaude.config.provider, "claude");

  const agyBlocked = decide(input({ geminiSignedOut: true, claude: usage(95, 10) }));
  assert.equal(agyBlocked.event?.kind, "blocked");
  assert.match(agyBlocked.event?.kind === "blocked" ? agyBlocked.event.reason : "", /Antigravity: sign in required/);
});

test("falls back to Claude when Gemini is over its cap", () => {
  const decision = decide(input({ gemini: usage(95, 20) }));
  assert.deepEqual(decision.config, {
    provider: "claude",
    model: "claude-sonnet-5-5",
    modeId: "auto",
    thinkingOptionId: undefined,
    providerOptions: undefined,
  });
  assert.deepEqual(decision.env, {});
  assert.deepEqual(decision.event, {
    kind: "fallback",
    from: "antigravity",
    to: "claude",
    reason: "Antigravity: 5h window at 95% (cap 90%)",
  });
});

test("maps Gemini -> Claude fallback by role and applies matching Claude profile fields safely", () => {
  const profiles: ProfileLike[] = [
    {
      id: "reviewer-claude",
      provider: "claude",
      model: "claude-sonnet-5-5",
      modeId: "plan",
      thinkingOptionId: "medium",
      systemPrompt: "Read-only review. Check carefully.",
    },
    {
      id: "unrestricted-claude",
      provider: "claude",
      model: "claude-opus-5-5",
      modeId: "bypassPermissions",
      thinkingOptionId: "high",
      systemPrompt: "Full access helper.",
    },
  ];

  const implementer = decide(
    input({
      role: "implementer",
      profiles,
      config: { provider: "antigravity", model: "gemini-4-hydrogen", modeId: "auto", thinkingOptionId: "high" },
      gemini: usage(95, 0),
    }),
  );
  assert.equal(implementer.config.provider, "claude");
  assert.equal(implementer.config.model, "claude-sonnet-5-5");
  assert.equal(implementer.config.modeId, "auto");
  assert.equal(implementer.config.thinkingOptionId, undefined);

  const explorer = decide(
    input({
      role: "explorer",
      profiles,
      config: { provider: "antigravity", model: "gemini-4-hydrogen", modeId: "plan", thinkingOptionId: "low" },
      gemini: usage(95, 0),
    }),
  );
  assert.equal(explorer.config.provider, "claude");
  assert.equal(explorer.config.model, "claude-haiku-5-5");
  assert.equal(explorer.config.modeId, "plan");

  const orchestrator = decide(
    input({
      role: "orchestrator",
      profiles,
      config: { provider: "antigravity", model: "gemini-pro-orchestrator-neon", modeId: "default" },
      gemini: usage(95, 0),
    }),
  );
  assert.equal(orchestrator.config.provider, "claude");
  assert.equal(orchestrator.config.model, "claude-opus-5-5");
  assert.equal(orchestrator.config.modeId, "default");

  const reviewerOriginal: AgentConfig = {
    provider: "antigravity",
    model: "gemini-4-neon",
    modeId: "plan",
    thinkingOptionId: "high",
    providerOptions: { keep: false },
  };
  const reviewer = decide(
    input({
      role: "reviewer",
      profiles,
      config: reviewerOriginal,
      gemini: usage(95, 0),
    }),
  );
  assert.equal(reviewer.config.provider, "claude");
  assert.equal(reviewer.config.model, "claude-sonnet-5-5");
  assert.equal(reviewer.config.modeId, "plan");
  assert.equal(reviewer.config.thinkingOptionId, "medium");
  assert.equal(reviewer.config.systemPrompt, "Read-only review. Check carefully.");
  const mergedReviewer = mergeAgentConfig(reviewerOriginal, reviewer.config);
  assert.equal(mergedReviewer.thinkingOptionId, "medium");
  assert.equal(mergedReviewer.systemPrompt, "Read-only review. Check carefully.");
  assert.equal(mergedReviewer.providerOptions, undefined);
  assert.equal(withReadOnlyFlag({}, mergedReviewer)[READ_ONLY_META], true);

  // Unknown role uses fallback.claudeModel even when claudeByRole has entries.
  const customFallback: PolicySettings = {
    ...settings,
    fallback: { ...settings.fallback, claudeModel: "claude-custom-unknown" },
  };
  const unknown = decide(input({ role: "unknown", profiles, settings: customFallback, gemini: usage(95, 0) }));
  assert.equal(unknown.config.model, "claude-custom-unknown");

  // Role entry naming a missing profile is treated as a model id with mode mapping.
  const missingProfileSettings: PolicySettings = {
    ...settings,
    fallback: {
      ...settings.fallback,
      claudeByRole: { ...settings.fallback.claudeByRole, reviewer: "nonexistent-claude-profile" },
    },
  };
  const missingProfile = decide(
    input({
      role: "reviewer",
      profiles,
      settings: missingProfileSettings,
      config: { provider: "antigravity", model: "gemini-4-neon", modeId: "plan", thinkingOptionId: "high" },
      gemini: usage(95, 0),
    }),
  );
  assert.equal(missingProfile.config.model, "nonexistent-claude-profile");
  assert.equal(missingProfile.config.modeId, "plan");
  assert.equal(missingProfile.config.thinkingOptionId, undefined);

  // Profile with bypassPermissions clamps to acceptEdits, while source plan stays plan.
  const bypassSettings: PolicySettings = {
    ...settings,
    fallback: {
      ...settings.fallback,
      claudeByRole: { ...settings.fallback.claudeByRole, implementer: "unrestricted-claude" },
    },
  };
  const clamped = decide(
    input({
      role: "implementer",
      profiles,
      settings: bypassSettings,
      config: { provider: "antigravity", modeId: "auto" },
      gemini: usage(95, 0),
    }),
  );
  assert.equal(clamped.config.model, "claude-opus-5-5");
  assert.equal(clamped.config.modeId, "acceptEdits");
  assert.equal(clamped.config.thinkingOptionId, "high");

  const planKept = decide(
    input({
      role: "implementer",
      profiles,
      settings: bypassSettings,
      config: { provider: "antigravity", modeId: "plan" },
      gemini: usage(95, 0),
    }),
  );
  assert.equal(planKept.config.modeId, "plan");
});

test("never raises autonomy on a fallback", () => {
  const toClaude = decide(input({ config: { provider: "antigravity", modeId: "full-access" }, gemini: usage(95, 0) }));
  assert.equal(toClaude.config.modeId, "acceptEdits");
  const toGemini = decide(input({ config: { provider: "claude", modeId: "bypassPermissions" }, claude: usage(90, 0) }));
  assert.equal(toGemini.config.modeId, "accept-edits");
  assert.equal(toGemini.config.provider, "antigravity");
  assert.equal(toGemini.config.model, "gemini-4-hydrogen");
  assert.deepEqual(toGemini.env, { AGY_CLI_FORCE_FILE_TOKEN_STORAGE: "1" });
});

test("falls back to Gemini when Claude hit a limit message", () => {
  const claude = markLimited(usage(50, 50), now);
  const decision = decide(input({ config: { provider: "claude", modeId: "plan" }, claude }));
  assert.equal(decision.config.provider, "antigravity");
  assert.equal(decision.config.model, "gemini-4-hydrogen");
  assert.equal(decision.config.modeId, "plan");
  assert.equal(decision.event?.kind, "fallback");
  assert.match(decision.event?.reason ?? "", /limit message/);
});

test("blocks without spareAccount when both providers are over", () => {
  const decision = decide(input({ gemini: usage(10, 95), claude: usage(90, 10) }));
  assert.equal(decision.config.provider, "antigravity");
  assert.deepEqual(decision.event, {
    kind: "blocked",
    provider: "antigravity",
    reason: "Antigravity: weekly window at 95% (cap 90%); Claude: 5h window at 90% (cap 85%)",
  });

  const claudeDecision = decide(
    input({ config: { provider: "claude", model: "claude-sonnet-5-5" }, gemini: usage(10, 95), claude: usage(90, 10) }),
  );
  assert.deepEqual(claudeDecision.event, {
    kind: "blocked",
    provider: "claude",
    reason: "Claude: 5h window at 90% (cap 85%); Antigravity: weekly window at 95% (cap 90%)",
  });
});

test("respects a disabled fallback and unknown usage", () => {
  const off = { ...settings, fallback: { ...settings.fallback, enabled: false } };
  const decision = decide(input({ settings: off, gemini: usage(99, 99) }));
  assert.equal(decision.config.provider, "antigravity");
  assert.match(decision.event?.kind === "blocked" ? decision.event.reason : "", /fallback is off/);
  assert.equal(overCap(usage(null, null), settings.caps.gemini, now), null);
  assert.equal(decide(input({ gemini: undefined })).event, null);
  assert.deepEqual(decide(input({ config: { provider: "codex" } })).env, {});
  assert.deepEqual(decide(input({ config: { provider: "claude" } })).env, {});
});

test("parses agy usage with the worst bucket per window", () => {
  const stdout = JSON.stringify({
    status: "SUCCESS",
    command: {
      name: "usage",
      data: {
        groups: [
          {
            name: "Gemini models",
            buckets: [
              { id: "g5", name: "5h Remaining", window: "5h", remaining_fraction: 0.4, reset_time: "2026-11-26T14:00:00Z" },
              { id: "gw", name: "Weekly Remaining", window: "weekly", remaining_fraction: 0.75 },
            ],
          },
          {
            name: "Claude models",
            buckets: [
              { id: "c5", name: "5h Remaining", window: "5h", remaining_fraction: 0.1, reset_time: "2026-11-26T13:00:00Z" },
              { id: "off", name: "Weekly Remaining", window: "weekly", remaining_fraction: 0, disabled: true },
            ],
          },
        ],
      },
    },
  });
  const parsed = parseAgyUsage(stdout, now.toISOString());
  assert.equal(parsed.fiveHourPct, 60);
  assert.equal(parsed.weeklyPct, 25);
  assert.equal(parsed.resetsAt, "2026-11-26T14:00:00Z");
  assert.equal(parsed.estimate, false);
  const all = parseAgyUsage(stdout, now.toISOString(), "no such group");
  assert.equal(Math.round(all.fiveHourPct ?? -1), 90);
  assert.equal(all.resetsAt, "2026-11-26T13:00:00Z");
  assert.match(parseAgyUsage("not json", "x").error ?? "", /no JSON/);
  assert.match(parseAgyUsage('{"status":"SUCCESS","response":"/usage"}', "x").error ?? "", /no usage groups/);
  assert.match(parseAgyUsage('{"status":"ERROR","error":"not signed in"}', "x").error ?? "", /Sign in required/);
});

test("parses the Claude entry of the Paseo usage list", () => {
  const payload = {
    requestId: "r",
    fetchedAt: now.toISOString(),
    providers: [
      { providerId: "codex", status: "available", windows: [{ id: "x", label: "5h", usedPct: 99 }] },
      {
        providerId: "claude",
        status: "available",
        fetchedAt: "2026-11-26T11:59:00Z",
        windows: [
          { id: "five_hour", label: "Session", usedPct: 42, durationSeconds: 18000, resetsAt: "2026-11-26T15:00:00Z" },
          { id: "seven_day", label: "Weekly", remainingPct: 30, durationSeconds: 604800 },
          { id: "seven_day_opus", label: "Weekly Opus", usedPct: 12 },
        ],
      },
    ],
  };
  const parsed = parseClaudeUsage(payload, now.toISOString());
  assert.equal(parsed.fiveHourPct, 42);
  assert.equal(parsed.weeklyPct, 70);
  assert.equal(parsed.fetchedAt, "2026-11-26T11:59:00Z");
  assert.match(parseClaudeUsage({ providers: [] }, "x").error ?? "", /no Claude usage/);
});

test("detects limit messages and estimates the reset", () => {
  assert.ok(isLimitMessage("claude", "Claude AI usage limit reached|1764165600"));
  assert.ok(isLimitMessage("claude", "You've hit your session limit · resets 3pm"));
  assert.ok(!isLimitMessage("claude", "API Error: 429 rate_limit_error, retrying"));
  assert.ok(isLimitMessage("antigravity", "429 RESOURCE_EXHAUSTED: quota exceeded"));
  assert.ok(!isLimitMessage("codex", "usage limit reached"));

  const guessed = markLimited(undefined, now);
  assert.equal(guessed.limitUntil, "2026-11-26T13:00:00.000Z");
  assert.equal(guessed.estimate, true);
  const reported = markLimited(usage(80, 10, { resetsAt: "2026-11-26T16:00:00Z" }), now);
  assert.equal(reported.limitUntil, "2026-11-26T16:00:00Z");

  const old = usage(1, 1, { fetchedAt: "2026-11-26T11:00:00Z" });
  assert.equal(withAge(old, now, 15 * 60_000).estimate, true);
  assert.equal(withAge(usage(1, 1), now, 15 * 60_000).estimate, false);
});
