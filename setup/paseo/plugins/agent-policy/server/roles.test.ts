import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ROLE_META,
  WORKER_ROLES,
  isWorkerRole,
  matchProfile,
  roleOfProfileId,
  workerBlockReason,
  type ProfileLike,
  type Role,
} from "./roles.ts";

const PROFILES: ProfileLike[] = [
  {
    id: "implementer",
    provider: "antigravity",
    model: "gemini-4-hydrogen",
    modeId: "auto",
    thinkingOptionId: "high",
    systemPrompt: "You are a worker.",
  },
  {
    id: "implementer-fast",
    provider: "antigravity",
    model: "gemini-4-hydrogen",
    modeId: "auto",
    thinkingOptionId: "low",
    systemPrompt: "You are a worker.",
  },
  {
    id: "orchestrator",
    provider: "antigravity",
    model: "gemini-pro-orchestrator-neon",
    modeId: "default",
  },
  {
    id: "explorer",
    provider: "antigravity",
    model: "gemini-4-hydrogen",
    modeId: "plan",
    thinkingOptionId: "low",
    systemPrompt: "Read-only explore.",
  },
  {
    id: "reviewer",
    provider: "antigravity",
    model: "gemini-4-neon",
    modeId: "plan",
    thinkingOptionId: "medium",
    systemPrompt: "Read-only review.",
  },
  {
    id: "reviewer-claude",
    provider: "claude",
    model: "claude-sonnet-5-5",
    modeId: "plan",
    thinkingOptionId: "medium",
    systemPrompt: "Read-only review.",
  },
];

test("roleOfProfileId maps known prefixes and ids and defaults to unknown", () => {
  assert.equal(roleOfProfileId("explorer"), "explorer");
  assert.equal(roleOfProfileId("orchestrator"), "orchestrator");
  assert.equal(roleOfProfileId("implementer"), "implementer");
  assert.equal(roleOfProfileId("implementer-fast"), "implementer");
  assert.equal(roleOfProfileId("implementer-claude"), "implementer");
  assert.equal(roleOfProfileId("reviewer"), "reviewer");
  assert.equal(roleOfProfileId("reviewer-claude"), "reviewer");
  assert.equal(roleOfProfileId("planner"), "unknown");
  assert.equal(roleOfProfileId("explorer-custom"), "unknown");
  assert.equal(roleOfProfileId(""), "unknown");
});

test("matchProfile performs exact match and breaks ties by modeId and thinkingOptionId", () => {
  const exact = matchProfile(
    {
      provider: "antigravity",
      model: "gemini-4-hydrogen",
      modeId: "auto",
      thinkingOptionId: "low",
      systemPrompt: "  You are a worker. \n",
    },
    PROFILES,
  );
  assert.equal(exact?.id, "implementer-fast");

  // Same role tie (implementer vs implementer-fast when thinkingOptionId differs from both) still picks the role.
  const sameRoleTie = matchProfile(
    {
      provider: "antigravity",
      model: "gemini-4-hydrogen",
      modeId: "auto",
      thinkingOptionId: "medium",
      systemPrompt: "You are a worker.",
    },
    PROFILES,
  );
  assert.equal(sameRoleTie?.id, "implementer");

  // Tie-break by modeId when thinkingOptionId is absent.
  const tieByMode = matchProfile(
    {
      provider: "antigravity",
      model: "gemini-4-hydrogen",
      modeId: "plan",
      systemPrompt: "Shared prompt",
    },
    [
      { id: "implementer", provider: "antigravity", model: "gemini-4-hydrogen", modeId: "auto", thinkingOptionId: "high", systemPrompt: "Shared prompt" },
      { id: "explorer", provider: "antigravity", model: "gemini-4-hydrogen", modeId: "plan", thinkingOptionId: "low", systemPrompt: "Shared prompt" },
    ],
  );
  assert.equal(tieByMode?.id, "explorer");
});

test("matchProfile returns null on ambiguous cross-role tie and wrong model, and treats undefined/null/empty systemPrompt as equal", () => {
  const ambiguous = matchProfile(
    {
      provider: "antigravity",
      model: "gemini-4-hydrogen",
      modeId: "auto",
      systemPrompt: "Shared",
    },
    [
      { id: "implementer", provider: "antigravity", model: "gemini-4-hydrogen", modeId: "auto", thinkingOptionId: "high", systemPrompt: "Shared" },
      { id: "reviewer", provider: "antigravity", model: "gemini-4-hydrogen", modeId: "auto", thinkingOptionId: "low", systemPrompt: "Shared" },
    ],
  );
  assert.equal(ambiguous, null);

  // systemPrompt undefined vs null vs "" are equal.
  assert.equal(
    matchProfile(
      {
        provider: "antigravity",
        model: "gemini-pro-orchestrator-neon",
        modeId: "default",
        systemPrompt: "",
      },
      PROFILES,
    )?.id,
    "orchestrator",
  );
  assert.equal(
    matchProfile(
      {
        provider: "antigravity",
        model: "gemini-pro-orchestrator-neon",
        modeId: "default",
        systemPrompt: null,
      },
      PROFILES,
    )?.id,
    "orchestrator",
  );
  assert.equal(
    matchProfile(
      {
        provider: "antigravity",
        model: "gemini-pro-orchestrator-neon",
        modeId: "default",
      },
      [{ id: "orchestrator", provider: "antigravity", model: "gemini-pro-orchestrator-neon", modeId: "default", systemPrompt: "   " }],
    )?.id,
    "orchestrator",
  );

  // Wrong model returns null.
  assert.equal(
    matchProfile(
      {
        provider: "antigravity",
        model: "gemini-4-neon",
        modeId: "auto",
        thinkingOptionId: "high",
        systemPrompt: "You are a worker.",
      },
      PROFILES,
    ),
    null,
  );
});

test("workerBlockReason blocks worker roles for create_agent and create_workspace and allows others", () => {
  assert.equal(ROLE_META, "agent-policy.role");
  assert.deepEqual(WORKER_ROLES, ["implementer", "explorer", "reviewer"]);

  const roles: Role[] = ["orchestrator", "implementer", "explorer", "reviewer", "unknown"];
  for (const role of roles) {
    if (role === "orchestrator" || role === "unknown") {
      assert.equal(isWorkerRole(role), false);
      assert.equal(workerBlockReason(role, "create_agent"), null);
      assert.equal(workerBlockReason(role, "create_workspace"), null);
    } else {
      assert.equal(isWorkerRole(role), true);
      assert.equal(workerBlockReason(role, "create_agent"), `agent-policy: ${role} agents may not start other agents.`);
      assert.equal(workerBlockReason(role, "create_workspace"), `agent-policy: ${role} agents may not create workspaces.`);
    }
  }

  assert.equal(workerBlockReason(undefined, "create_agent"), null);
  assert.equal(workerBlockReason("admin", "create_workspace"), null);
});
