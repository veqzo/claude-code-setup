// Pure routing logic for new agents. No I/O, no SDK imports, so `node --test`
// runs it directly with type stripping.

import type { ProfileLike, Role } from "./roles.ts";

/** Usage of one provider. Percent values are 0-100; null means unknown. */
export interface Usage {
  fiveHourPct: number | null;
  weeklyPct: number | null;
  /** Earliest reset of a window that is over its cap, ISO 8601. */
  resetsAt: string | null;
  fiveHourResetsAt?: string | null;
  weeklyResetsAt?: string | null;
  /** When Paseo or agy reported these numbers, ISO 8601. */
  fetchedAt: string | null;
  /** True when the numbers are old or derived from a limit message, not a fresh report. */
  estimate: boolean;
  /** Set when an agent reported a limit message. Treated as capped until this time. */
  limitUntil: string | null;
  error: string | null;
}

/** Usage of third-party (Claude/GPT) models inside Antigravity. */
export interface ThirdPartyUsage {
  fiveHourPct: number | null;
  weeklyPct: number | null;
}

export interface Caps {
  fiveHourPct: number;
  weeklyPct: number;
}

export interface ClaudeByRole {
  readonly orchestrator?: string;
  readonly implementer?: string;
  readonly explorer?: string;
  readonly reviewer?: string;
}

export interface PolicySettings {
  caps: { gemini: Caps; claude: Caps };
  fallback: {
    enabled: boolean;
    claudeModel: string;
    geminiModel: string;
    claudeByRole?: ClaudeByRole;
  };
  geminiModels: string[];
}

export interface AgentConfig {
  provider: string;
  model?: string;
  modeId?: string;
  thinkingOptionId?: string;
  systemPrompt?: string;
  providerOptions?: unknown;
}

export interface PolicyInput {
  config: AgentConfig;
  role: Role;
  profiles: readonly ProfileLike[];
  settings: PolicySettings;
  gemini: Usage | undefined;
  claude: Usage | undefined;
  geminiSignedOut: boolean;
  now: Date;
}

export type Event =
  | { kind: "model"; from: string | undefined; to: string }
  | { kind: "fallback"; from: string; to: string; reason: string }
  | { kind: "blocked"; provider: string; reason: string };

export interface Decision {
  config: AgentConfig;
  /** Env to add for antigravity agents. Empty for every other provider. */
  env: Record<string, string>;
  event: Event | null;
}

export const GEMINI = "antigravity";
export const CLAUDE = "claude";

export const GEMINI_ENV: Readonly<Record<string, string>> = {
  AGY_CLI_FORCE_FILE_TOKEN_STORAGE: "1",
};

// Mode IDs as reported by `inspect_provider` (Paseo 0.17.5). A fallback never
// raises autonomy: "full-access" and "bypassPermissions" map to a safer mode.
const TO_CLAUDE_MODE: Record<string, string> = {
  default: "default",
  "accept-edits": "acceptEdits",
  auto: "auto",
  plan: "plan",
  "full-access": "acceptEdits",
};
const TO_GEMINI_MODE: Record<string, string> = {
  default: "default",
  acceptEdits: "accept-edits",
  auto: "auto",
  plan: "plan",
  bypassPermissions: "accept-edits",
};

/** Returns the configured fallback Gemini model if allowed, otherwise the first allowed Gemini model. */
export function allowedGeminiModel(settings: PolicySettings): string {
  return settings.geminiModels.includes(settings.fallback.geminiModel)
    ? settings.fallback.geminiModel
    : settings.geminiModels[0];
}

/** Returns why the usage is over its cap, or null. Unknown numbers never count as over. */
export function overCap(usage: Usage | undefined, caps: Caps, now: Date): string | null {
  if (!usage) return null;
  if (usage.limitUntil && Date.parse(usage.limitUntil) > now.getTime()) return "limit message";
  if (usage.fiveHourPct !== null && usage.fiveHourPct >= caps.fiveHourPct)
    return `5h window at ${Math.round(usage.fiveHourPct)}% (cap ${caps.fiveHourPct}%)`;
  if (usage.weeklyPct !== null && usage.weeklyPct >= caps.weeklyPct)
    return `weekly window at ${Math.round(usage.weeklyPct)}% (cap ${caps.weeklyPct}%)`;
  return null;
}

function clampClaudeProfileMode(sourceModeId: string | undefined, profileModeId: string | null | undefined): string {
  if (sourceModeId === "plan") return "plan";
  if (profileModeId === "bypassPermissions" || profileModeId === "full-access") return "acceptEdits";
  return profileModeId ?? (TO_CLAUDE_MODE[sourceModeId ?? "default"] ?? "default");
}

function toClaude(
  config: AgentConfig,
  role: Role,
  profiles: readonly ProfileLike[],
  settings: PolicySettings,
): AgentConfig {
  const roleEntry = role !== "unknown" ? settings.fallback.claudeByRole?.[role] : undefined;
  const value = roleEntry ?? settings.fallback.claudeModel;
  const profile = profiles.find((entry) => entry.provider === CLAUDE && entry.id === value);
  if (profile) {
    const profilePrompt =
      typeof profile.systemPrompt === "string" && profile.systemPrompt.trim().length > 0
        ? profile.systemPrompt
        : config.systemPrompt;
    return {
      ...config,
      provider: CLAUDE,
      model: profile.model ?? settings.fallback.claudeModel,
      modeId: clampClaudeProfileMode(config.modeId, profile.modeId),
      thinkingOptionId: profile.thinkingOptionId ?? undefined,
      ...(profilePrompt !== undefined ? { systemPrompt: profilePrompt } : {}),
      providerOptions: undefined,
    };
  }
  return {
    ...config,
    provider: CLAUDE,
    model: value,
    modeId: TO_CLAUDE_MODE[config.modeId ?? "default"] ?? "default",
    thinkingOptionId: undefined,
    providerOptions: undefined,
  };
}

function toGemini(config: AgentConfig, settings: PolicySettings): AgentConfig {
  return {
    ...config,
    provider: GEMINI,
    model: allowedGeminiModel(settings),
    modeId: TO_GEMINI_MODE[config.modeId ?? "default"] ?? "default",
    thinkingOptionId: undefined,
    providerOptions: undefined,
  };
}

function normalizeGeminiModel(config: AgentConfig, settings: PolicySettings): {
  config: AgentConfig;
  event: Event | null;
} {
  if (config.model && settings.geminiModels.includes(config.model)) {
    return { config, event: null };
  }
  const to = allowedGeminiModel(settings);
  return {
    config: { ...config, model: to },
    event: { kind: "model", from: config.model, to },
  };
}

/** Merges the policy decision back into an `agent.create.before` request config. */
export function mergeAgentConfig<T extends AgentConfig>(original: T, decided: AgentConfig): T {
  if (decided.provider !== original.provider) {
    return {
      ...original,
      provider: decided.provider,
      model: decided.model,
      modeId: decided.modeId,
      thinkingOptionId: decided.thinkingOptionId,
      systemPrompt: decided.systemPrompt,
      providerOptions: undefined,
    };
  }
  if (decided.model !== original.model) {
    return {
      ...original,
      model: decided.model,
      providerOptions: undefined,
    };
  }
  return original;
}

export function decide(input: PolicyInput): Decision {
  const { config, role, profiles, settings, gemini, claude, geminiSignedOut, now } = input;
  const geminiOver = overCap(gemini, settings.caps.gemini, now);
  const claudeOver = overCap(claude, settings.caps.claude, now);
  const geminiIssue = geminiSignedOut ? "sign in required" : geminiOver;

  if (config.provider === GEMINI) {
    const normalized = normalizeGeminiModel(config, settings);
    if (!geminiIssue) {
      return {
        config: normalized.config,
        env: { ...GEMINI_ENV },
        event: normalized.event,
      };
    }
    const reason = `Antigravity: ${geminiIssue}`;
    if (settings.fallback.enabled && !claudeOver) {
      return {
        config: toClaude(config, role, profiles, settings),
        env: {},
        event: { kind: "fallback", from: GEMINI, to: CLAUDE, reason },
      };
    }
    const blocked = claudeOver ? `${reason}; Claude: ${claudeOver}` : `${reason}; fallback is off`;
    return {
      config: normalized.config,
      env: { ...GEMINI_ENV },
      event: { kind: "blocked", provider: GEMINI, reason: blocked },
    };
  }

  if (config.provider === CLAUDE && claudeOver) {
    const reason = `Claude: ${claudeOver}`;
    if (settings.fallback.enabled && !geminiIssue) {
      return {
        config: toGemini(config, settings),
        env: { ...GEMINI_ENV },
        event: { kind: "fallback", from: CLAUDE, to: GEMINI, reason },
      };
    }
    const blocked = geminiIssue ? `${reason}; Antigravity: ${geminiIssue}` : `${reason}; fallback is off`;
    return {
      config,
      env: {},
      event: { kind: "blocked", provider: CLAUDE, reason: blocked },
    };
  }

  return { config, env: {}, event: null };
}
