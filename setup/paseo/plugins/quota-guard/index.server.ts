import type { PluginHookContext, PluginServerContext } from "@getpaseo/plugin/server";
import { windowFromUsedPct } from "@getpaseo/plugin/server/usage";
import { z } from "zod";
import { guardSettings } from "./shared/settings.ts";
import {
  readHandoffOptions,
  readStatus,
  refreshStatus,
  sendTest,
  type HandoffModelOption,
  type HandoffProfileOption,
} from "./shared/rpc.ts";
import { Guard, policySettings, withTimeout, type Settings } from "./server/guard.ts";
import { HANDOFF_META, HandoffManager } from "./server/handoff.ts";
import { createNotifier, type Alert } from "./server/notify.ts";
import { READ_ONLY_META, readOnlyApproval, withReadOnlyFlag } from "./server/readonly.ts";
import { CLAUDE, GEMINI, decide, mergeAgentConfig, overCap } from "./server/policy.ts";
import {
  ROLE_META,
  matchProfile,
  roleOfProfileId,
  workerBlockReason,
  type ProfileLike,
  type ProfileMatchConfig,
  type Role,
  type WorkerAction,
} from "./server/roles.ts";
import {
  collectSwitchHints,
  detectThirdPartyIncrease,
  isLimitMessage,
  markLimited,
} from "./server/usage.ts";

const COOLDOWN_MS = 30 * 60_000;
const META = {
  model: "quota-guard.model",
  fallbackFrom: "quota-guard.fallbackFrom",
  reason: "quota-guard.reason",
} as const;
const NAMES: Record<string, string> = { [GEMINI]: "Antigravity", [CLAUDE]: "Claude" };

/** Limit messages are the whole reply. Long text only quotes one, e.g. while editing this plugin. */
const MAX_LIMIT_TEXT = 400;

const MODEL_LIST_TIMEOUT_MS = 5_000;

function resolveCreationRole(
  config: ProfileMatchConfig,
  metadata: Readonly<Record<string, unknown>> | undefined,
  profiles: readonly ProfileLike[],
  handoff: HandoffManager,
): Role {
  const matched = matchProfile(config, profiles);
  if (matched) return roleOfProfileId(matched.id);

  const fromAgentId = metadata?.[HANDOFF_META.fromAgentId];
  const handoffProfile = metadata?.[HANDOFF_META.profile];
  if (
    typeof fromAgentId === "string" &&
    handoff.isPendingFrom(fromAgentId) &&
    typeof handoffProfile === "string" &&
    (profiles.length === 0 || profiles.some((profile) => profile.id === handoffProfile))
  ) {
    return roleOfProfileId(handoffProfile);
  }
  return "unknown";
}

async function checkWorkerBlock(
  agentId: string,
  action: WorkerAction,
  paseo: PluginHookContext["paseo"],
): Promise<string | null> {
  try {
    const refreshed = await paseo.agents.ref(agentId).refresh();
    if (!refreshed) return null;
    return workerBlockReason(refreshed.agent.metadata?.[ROLE_META], action);
  } catch (error) {
    console.warn(
      `[quota-guard] worker guard failed for ${agentId}:`,
      error instanceof Error ? error.message : String(error),
    );
    return null;
  }
}

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(guardSettings);
  const guard = new Guard();
  const handoff = new HandoffManager();
  const send = createNotifier(server);
  let current: Settings | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let disposed = false;

  const notify = (alert: Alert) => {
    if (!current || disposed) return;
    void send(alert, current.ntfy);
  };

  const stopTimer = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
  };

  const startTimer = (values: Settings) => {
    if (disposed || guard.authBlocked) return;
    stopTimer();
    timer = setInterval(() => {
      if (current && !guard.authBlocked && !disposed) void pollGemini(current);
    }, values.pollSeconds * 1000);
    timer.unref?.();
  };

  /** Sends one "cap reached" alert per provider inside the cooldown. */
  const announceCaps = (values: Settings) => {
    const now = new Date();
    const policy = policySettings(values);
    const { gemini, claude } = guard.snapshot(values, now);
    const geminiOver = overCap(gemini, policy.caps.gemini, now);
    if (geminiOver) {
      notify({
        title: "Antigravity is over its cap",
        body: `${geminiOver}. New Antigravity agents fall back to Claude.`,
        key: "cap:gemini",
        cooldownMs: COOLDOWN_MS,
        priority: 4,
        tags: ["warning"],
      });
    }
    const claudeOver = overCap(claude, policy.caps.claude, now);
    if (claudeOver) {
      notify({
        title: "Claude is over its cap",
        body: `${claudeOver}. New Claude agents fall back to Antigravity.`,
        key: "cap:claude",
        cooldownMs: COOLDOWN_MS,
        priority: 4,
        tags: ["warning"],
      });
    }
  };

  const pollGemini = async (values: Settings, options?: { manual?: boolean }) => {
    const report = await guard.pollGemini(values, options);
    if (report.authError) {
      stopTimer();
      return report;
    }
    if (report.gemini.error === null) {
      for (const hint of collectSwitchHints(guard.gemini, values.switchHintPct, guard.sentSwitchHints)) {
        notify({
          title: "Google account near limit",
          body: "Consider switching: run /logout and /login in agy.",
          key: hint.key,
          cooldownMs: 0,
          priority: 3,
          tags: ["warning"],
        });
      }
      const increase = detectThirdPartyIncrease(guard.lastSuccessfulThirdParty, report.thirdParty);
      if (increase) {
        notify({
          title: "Antigravity used Claude/GPT quota",
          body: `Third-party quota increased (${increase}).`,
          key: `third-party:${report.gemini.fetchedAt ?? Date.now()}`,
          cooldownMs: 0,
          priority: 4,
          tags: ["rotating_light"],
        });
      }
      guard.lastSuccessfulThirdParty = report.thirdParty;
    }
    announceCaps(values);
    return report;
  };

  const apply = (values: Settings) => {
    if (disposed) return;
    const previous = current;
    current = values;
    if (!guard.authBlocked && (!previous || previous.pollSeconds !== values.pollSeconds || !timer)) {
      startTimer(values);
    }
    if (!guard.authBlocked && (!previous || previous.geminiUsageGroups !== values.geminiUsageGroups)) {
      void pollGemini(values);
    }
  };

  const unsubscribe = settings.subscribe((state) => {
    if (state.status === "ready") apply(state.values);
    else console.warn("[quota-guard] settings are invalid; the guard keeps its last valid settings");
  });
  void settings.read().then((state) => {
    if (state.status === "ready" && !current && !disposed) apply(state.values);
  });

  const values = async (): Promise<Settings> => {
    if (current) return current;
    const state = await settings.read();
    if (state.status !== "ready") throw new Error("Quota guard settings are invalid. Fix them in Settings.");
    apply(state.values);
    return state.values;
  };

  server.registerUsageSource({
    id: "quota-guard.antigravity",
    label: "Antigravity",
    providers: [GEMINI],
    input: z.object({}),
    async discover(scope) {
      if (scope.kind === "session" && scope.provider !== GEMINI) return [];
      return [{ key: "active", label: "Antigravity", provider: GEMINI, input: {} }];
    },
    async fetch() {
      const settingsNow = await values();
      if (!guard.authBlocked && guard.geminiStale(settingsNow, new Date())) {
        await pollGemini(settingsNow);
      }
      const usage = guard.gemini;
      if (!usage) {
        return { status: "error", error: "No Antigravity usage data yet" };
      }
      if (usage.error && usage.fiveHourPct === null && usage.weeklyPct === null) {
        return { status: "error", error: usage.error };
      }
      return {
        status: "available",
        ...(usage.fetchedAt ? { observedAt: usage.fetchedAt } : {}),
        windows: [
          windowFromUsedPct({
            id: "five_hour",
            label: "5-hour",
            shortLabel: "5h",
            summary: true,
            utilizationPct: usage.fiveHourPct,
            durationSeconds: 5 * 3600,
            resetsAt: usage.fiveHourResetsAt ?? null,
          }),
          windowFromUsedPct({
            id: "weekly",
            label: "Weekly",
            shortLabel: "wk",
            summary: true,
            utilizationPct: usage.weeklyPct,
            durationSeconds: 7 * 86400,
            resetsAt: usage.weeklyResetsAt ?? null,
          }),
        ],
      };
    },
  });

  server.addHook("agent.create.before", async ({ request }, { paseo }) => {
    // Internal helpers (commit messages, titles) stay as configured.
    if (request.config.internal) return { ...request, metadata: withReadOnlyFlag(request.metadata, {}) };

    const daemonConfig = await paseo.config.get().catch(() => null);
    const profiles = daemonConfig?.config.agentProfiles ?? [];
    const role = resolveCreationRole(request.config, request.metadata, profiles, handoff);
    // Always overwrite any role the caller sent.
    const baseMetadata: NonNullable<typeof request.metadata> = { ...request.metadata, [ROLE_META]: role };

    const provider = request.config.provider;
    if (provider !== GEMINI && provider !== CLAUDE) {
      return { ...request, metadata: withReadOnlyFlag(baseMetadata, request.config) };
    }
    const settingsNow = await values();
    const checkedAt = new Date();
    await Promise.all([
      guard.claudeStale(settingsNow, checkedAt) ? guard.pollClaude(paseo) : undefined,
      guard.gemini || guard.authBlocked ? undefined : pollGemini(settingsNow),
    ]);
    const now = new Date();
    const decision = decide({
      config: request.config,
      role,
      profiles,
      settings: policySettings(settingsNow),
      ...guard.snapshot(settingsNow, now),
      geminiSignedOut: guard.authBlocked,
      now,
    });
    const finalConfig = mergeAgentConfig(request.config, decision.config);
    // Reviewer profiles (plan mode, read-only system prompt) get the read-only flag on the final
    // config, so a reviewer falling back to reviewer-claude keeps it. Caller flags are dropped.
    const metadata: NonNullable<typeof request.metadata> = withReadOnlyFlag(baseMetadata, finalConfig);
    if (decision.config.model) metadata[META.model] = decision.config.model;
    const event = decision.event;
    if (event?.kind === "fallback") {
      metadata[META.fallbackFrom] = event.from;
      metadata[META.reason] = event.reason;
    }
    if (event?.kind === "model") {
      notify({
        title: "Antigravity model replaced",
        body: event.from ? `Replaced ${event.from} with ${event.to}.` : `Set model to ${event.to}.`,
        key: `model:${event.from ?? "none"}:${event.to}`,
        cooldownMs: 0,
        priority: 3,
        tags: ["warning"],
      });
    }
    if (event?.kind === "blocked") {
      notify({
        title: `${NAMES[event.provider]} agent reached its cap`,
        body: event.reason,
        key: `blocked:${event.provider}`,
        cooldownMs: COOLDOWN_MS,
        priority: 4,
        tags: ["no_entry"],
      });
      throw new Error(event.reason);
    }
    return {
      ...request,
      config: finalConfig,
      env: { ...request.env, ...decision.env },
      metadata,
    };
  });

  server.addHook("agent.open.before", async ({ request }, { paseo }) => {
    if (request.reason !== "create") return undefined;
    const parentId = request.labels["paseo.parent-agent-id"];
    if (!parentId) return undefined;
    const reason = await checkWorkerBlock(parentId, "create_agent", paseo);
    if (!reason) return undefined;
    if (!current) await values().catch(() => null);
    notify({
      title: "Blocked worker agent creation",
      body: reason,
      key: `worker-guard:create-agent:${parentId}`,
      cooldownMs: 0,
      priority: 4,
      tags: ["no_entry"],
      agentId: parentId,
    });
    throw new Error(reason);
  });

  server.addHook("workspace.create.before", async ({ request }, { paseo }) => {
    const callerId = request.callerAgentId;
    if (!callerId) return request;
    const reason = await checkWorkerBlock(callerId, "create_workspace", paseo);
    if (!reason) return request;
    if (!current) await values().catch(() => null);
    notify({
      title: "Blocked worker workspace creation",
      body: reason,
      key: `worker-guard:create-workspace:${callerId}`,
      cooldownMs: 0,
      priority: 4,
      tags: ["no_entry"],
      agentId: callerId,
    });
    throw new Error(reason);
  });

  // Read-only agents: answer read-only shell prompts at once. Anything else waits for a human.
  server.addHook("agent.permission.before", async ({ agent, request }, { paseo }) => {
    if (agent.metadata[READ_ONLY_META] !== true) return;
    const response = readOnlyApproval(request);
    if (!response) return;
    try {
      await paseo.agents.ref(agent.id).respondToPermission({ requestId: request.id, response });
    } catch (error) {
      console.warn("[quota-guard] auto-approval failed:", error instanceof Error ? error.message : String(error));
    }
  });

  // The agent ID exists only after creation, so the fallback alert opens the agent from here.
  server.addHook("agent.create.after", async ({ agent }) => {
    const from = agent.metadata[META.fallbackFrom];
    if (typeof from !== "string") return;
    const reason = agent.metadata[META.reason];
    notify({
      title: `Fallback: ${NAMES[from] ?? from} > ${NAMES[agent.provider] ?? agent.provider}`,
      body: `${agent.title ?? "New agent"} runs on ${NAMES[agent.provider] ?? agent.provider}. ${typeof reason === "string" ? reason : ""}`.trim(),
      key: `fallback:${agent.id}`,
      cooldownMs: 0,
      priority: 3,
      tags: ["twisted_rightwards_arrows"],
      agentId: agent.id,
    });
  });

  server.addHook("agent.turn.after", async ({ agent, turnId, outcome }, { paseo }) => {
    if (outcome.kind === "canceled" || !current) return;
    const provider = agent.provider;
    if (provider !== GEMINI && provider !== CLAUDE) return;
    if (provider === CLAUDE && guard.claudeStale(current, new Date())) {
      await guard.pollClaude(paseo);
      announceCaps(current);
    }

    let text = outcome.kind === "failed" ? outcome.error.message : "";
    if (!isLimitMessage(provider, text) && turnId) {
      const page = await paseo.agents
        .ref(agent.id)
        .timeline.refetch({ direction: "tail", limit: 1, wholeTurns: true })
        .catch(() => null);
      const last = page?.entries.filter((entry) => entry.turnId === turnId).at(-1)?.item;
      text = last && "text" in last && typeof last.text === "string" ? last.text : "";
    }
    if (text.length > MAX_LIMIT_TEXT || !isLimitMessage(provider, text)) return;

    const now = new Date();
    if (provider === CLAUDE) {
      guard.claude = markLimited(guard.claude, now);
      notify({
        title: "Claude usage limit reached",
        body: `Claude is capped until about ${guard.claude.limitUntil}. New Claude agents fall back to Antigravity.`,
        key: "limit:claude",
        cooldownMs: COOLDOWN_MS,
        priority: 4,
        tags: ["rotating_light"],
        agentId: agent.id,
      });
    } else {
      guard.gemini = markLimited(guard.gemini, now);
      notify({
        title: "Antigravity quota exhausted",
        body: `Capped until about ${guard.gemini.limitUntil}. New Antigravity agents fall back to Claude.`,
        key: "limit:gemini",
        cooldownMs: COOLDOWN_MS,
        priority: 4,
        tags: ["rotating_light"],
        agentId: agent.id,
      });
    }

    const settingsNow = current;
    await handoff
      .handleLimit({
        agent,
        settings: settingsNow,
        paseo,
        refreshTargetUsage: async (targetProvider) => {
          const checkAt = new Date();
          if (targetProvider === CLAUDE && guard.claudeStale(settingsNow, checkAt)) {
            await guard.pollClaude(paseo);
          } else if (targetProvider === GEMINI && !guard.authBlocked && guard.geminiStale(settingsNow, checkAt)) {
            await pollGemini(settingsNow);
          }
          return {
            ...guard.snapshot(settingsNow, new Date()),
            geminiSignedOut: guard.authBlocked,
          };
        },
        notify,
      })
      .catch((error) => {
        console.warn("[quota-guard] handoff failed:", error instanceof Error ? error.message : String(error));
      });
  });

  server.handle(readHandoffOptions, async (_input, { paseo }) => {
    const settingsNow = await values();
    const [daemonConfig, claudeModelsRes, geminiModelsRes] = await Promise.all([
      paseo.config.get().catch(() => null),
      withTimeout(paseo.providers.listModels(CLAUDE), MODEL_LIST_TIMEOUT_MS, "Claude models").catch(() => null),
      withTimeout(paseo.providers.listModels(GEMINI), MODEL_LIST_TIMEOUT_MS, "Antigravity models").catch(() => null),
    ]);

    const rawProfiles = daemonConfig?.config.agentProfiles ?? [];
    const toProfileOption = (profile: (typeof rawProfiles)[number]): HandoffProfileOption => ({
      id: profile.id,
      name: profile.name,
      provider: profile.provider,
      model: profile.model ?? null,
      modeId: profile.modeId ?? null,
      thinkingOptionId: profile.thinkingOptionId ?? null,
    });

    const claudeModelList: HandoffModelOption[] = [];
    const seenClaudeModels = new Set<string>();
    for (const model of claudeModelsRes?.models ?? []) {
      if (model.isSelectable === false || seenClaudeModels.has(model.id)) continue;
      seenClaudeModels.add(model.id);
      claudeModelList.push({ id: model.id, label: model.label || model.id });
    }
    if (!seenClaudeModels.has(settingsNow.fallback.claudeModel)) {
      claudeModelList.push({ id: settingsNow.fallback.claudeModel, label: settingsNow.fallback.claudeModel });
    }

    const geminiLabelMap = new Map(
      (geminiModelsRes?.models ?? []).map((entry) => [entry.id, entry.label || entry.id]),
    );
    const geminiModelList: HandoffModelOption[] = [...new Set(settingsNow.geminiModels)].map((id) => ({
      id,
      label: geminiLabelMap.get(id) ?? id,
    }));

    return {
      profiles: {
        claude: rawProfiles.filter((profile) => profile.provider === CLAUDE).map(toProfileOption),
        gemini: rawProfiles.filter((profile) => profile.provider === GEMINI).map(toProfileOption),
      },
      models: {
        claude: claudeModelList,
        gemini: geminiModelList,
      },
    };
  });

  server.handle(readStatus, async () => guard.status(await values()));

  server.handle(refreshStatus, async (_input, { paseo }) => {
    const settingsNow = await values();
    const [report] = await Promise.all([pollGemini(settingsNow, { manual: true }), guard.pollClaude(paseo)]);
    if (!guard.authBlocked && !report.gemini.error && !timer) {
      startTimer(settingsNow);
    }
    return guard.status(settingsNow);
  });

  server.handle(sendTest, async () => {
    const settingsNow = await values();
    return send(
      {
        title: "Quota guard test",
        body: "Notifications from the quota guard reach this device.",
        key: `test:${Date.now()}`,
        cooldownMs: 0,
        priority: 3,
        tags: ["white_check_mark"],
      },
      settingsNow.ntfy,
    );
  });

  return () => {
    disposed = true;
    unsubscribe();
    stopTimer();
  };
}
