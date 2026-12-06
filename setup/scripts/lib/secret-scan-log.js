#!/usr/bin/env node
'use strict'

// Scans `git log -p --all` output with secret-scan.js without ever printing
// secret values. Used by /open-source when gitleaks is not installed.
//
// Usage:
//   git log -p --all -U0 --no-color | node secret-scan-log.js
//   node secret-scan-log.js --repo <dir>

const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const { parseArgs } = require('node:util')
const { createDiffScanner } = require('./secret-scan')

const MAX_LOG_BYTES = 256 * 1024 * 1024

/** Parse `git log -p` output and return [{ commit, file, line, name }]. */
function scanLog(logText) {
  const scanner = createDiffScanner({ checkForbiddenFiles: true })
  for (const rawLine of logText.split('\n')) {
    const commitMatch = /^commit ([0-9a-f]{7,40})\b/.exec(rawLine)
    if (commitMatch) {
      scanner.setCommit(commitMatch[1].slice(0, 7))
      continue
    }
    scanner.feedLine(rawLine)
  }
  return scanner.finish()
}

function readGitLog(repoDir) {
  const count = execFileSync('git', ['-C', repoDir, 'rev-list', '--all', '--count'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
  if (count === '0') return ''
  return execFileSync('git', ['-C', repoDir, 'log', '-p', '-m', '--all', '-U0', '--no-color'], {
    encoding: 'utf8',
    maxBuffer: MAX_LOG_BYTES,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

function formatFinding(f) {
  const prefix = f.commit ? `${f.commit} ` : ''
  const loc = `${f.file}${f.line ? `:${f.line}` : ''}`
  return `  ${prefix}${loc} (${f.name})`
}

function main(argv = process.argv.slice(2)) {
  const { values } = parseArgs({
    args: argv,
    options: { repo: { type: 'string' } },
  })
  const logText = values.repo ? readGitLog(values.repo) : fs.readFileSync(0, 'utf8')
  const findings = scanLog(logText)
  if (findings.length === 0) {
    process.stdout.write('secret-scan: no findings\n')
    return 0
  }
  process.stdout.write(
    `secret-scan: found ${findings.length} potential secret(s) in git history (values are not shown):\n` +
    `${findings.map(formatFinding).join('\n')}\n`,
  )
  return 1
}

module.exports = { scanLog }

if (require.main === module) {
  try {
    process.exitCode = main()
  } catch (err) {
    process.stderr.write(`secret-scan-log: failed (${err.message})\n`)
    process.exitCode = 2
  }
}
