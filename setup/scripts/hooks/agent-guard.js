#!/usr/bin/env node
'use strict'

// PreToolUse hook for the Claude Agent/Task tool. Enforces the subagent rule in CLAUDE.md:
// Explore runs on haiku, security-reviewer runs on opus, web-fetch passes unchanged, and
// every other type is denied with a hint pointing to Paseo profiles. Never throws and never
// blocks on bad input.

const { readInput } = require('../lib/hook-io')

const MODEL_FOR = { Explore: 'haiku', 'security-reviewer': 'opus' }
const PASS = new Set(['web-fetch'])
const RULE = 'CLAUDE.md allows the Agent tool only for Explore (haiku, when Paseo is down), security-reviewer (opus) and web-fetch. Use a Paseo profile instead: explorer for reading, research or design alternatives; implementer in its own worktree for building; planner for planning.'

function decide(toolInput) {
  const input = toolInput && typeof toolInput === 'object' ? toolInput : {}
  const type = typeof input.subagent_type === 'string' && input.subagent_type.trim() ? input.subagent_type : 'general-purpose'
  if (PASS.has(type)) return null
  const model = Object.hasOwn(MODEL_FOR, type) ? MODEL_FOR[type] : null
  if (model) {
    if (input.model === model) return null
    return {
      permissionDecision: 'allow',
      permissionDecisionReason: `agent-guard: ${type} runs on ${model}.`,
      updatedInput: { ...input, model },
    }
  }
  return { permissionDecision: 'deny', permissionDecisionReason: `agent-guard: subagent type "${type}". ${RULE}` }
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
