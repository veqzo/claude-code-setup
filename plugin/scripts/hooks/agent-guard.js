#!/usr/bin/env node
'use strict'

// PreToolUse hook for the Claude Agent/Task tool. Enforces the subagent rule in CLAUDE.md.
// The policy comes from agent-guard.json (or AGENT_GUARD_CONFIG): "models" pins a model per
// subagent type, "pass" lets types through unchanged, optional "rule" is the deny hint. Every
// other type is denied. A missing or invalid file gives the strict built-in policy. Never
// throws and never blocks on bad input.

const fs = require('node:fs')
const path = require('node:path')
const { readInput } = require('../lib/hook-io')

const DEFAULT_CONFIG_PATH = path.join(__dirname, 'agent-guard.json')
const RULE = 'CLAUDE.md allows the Agent tool only for Explore (haiku, when Paseo is down), security-reviewer (opus) and web-fetch. Use a Paseo profile instead: explorer for reading, research or design alternatives; implementer in its own worktree for building; planner for planning.'
const DEFAULT_POLICY = {
  models: { Explore: 'haiku', 'security-reviewer': 'opus' },
  pass: ['web-fetch'],
  rule: RULE,
}

const isName = (v) => typeof v === 'string' && v.trim() !== ''

function loadConfig(configPath = process.env.AGENT_GUARD_CONFIG || DEFAULT_CONFIG_PATH) {
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'))
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return DEFAULT_POLICY
    if (!raw.models || typeof raw.models !== 'object' || Array.isArray(raw.models)) return DEFAULT_POLICY
    if (!Object.values(raw.models).every(isName)) return DEFAULT_POLICY
    if (!Array.isArray(raw.pass) || !raw.pass.every(isName)) return DEFAULT_POLICY
    if (raw.rule !== undefined && !isName(raw.rule)) return DEFAULT_POLICY
    return { models: raw.models, pass: raw.pass, rule: raw.rule || RULE }
  } catch {
    return DEFAULT_POLICY
  }
}

function decide(toolInput, config = loadConfig()) {
  const input = toolInput && typeof toolInput === 'object' ? toolInput : {}
  const type = typeof input.subagent_type === 'string' && input.subagent_type.trim() ? input.subagent_type : 'general-purpose'
  const pass = new Set(config.pass)
  if (pass.has(type)) return null
  const model = Object.hasOwn(config.models, type) ? config.models[type] : null
  if (model) {
    if (input.model === model) return null
    return {
      permissionDecision: 'allow',
      permissionDecisionReason: `agent-guard: ${type} runs on ${model}.`,
      updatedInput: { ...input, model },
    }
  }
  return { permissionDecision: 'deny', permissionDecisionReason: `agent-guard: subagent type "${type}". ${config.rule || RULE}` }
}

function main() {
  const { tool_name, tool_input } = readInput()
  if (tool_name !== 'Agent' && tool_name !== 'Task') return
  const decision = decide(tool_input)
  if (decision) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', ...decision } }))
}

if (require.main === module) {
  try {
    main()
  } catch (error) {
    process.stderr.write(`agent-guard: internal error, call passes (${error.message})\n`)
  }
}

module.exports = { decide }
