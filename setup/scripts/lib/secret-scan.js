'use strict'

// Detects secrets in text that is about to be committed. Findings never contain the
// secret value, only file, line and pattern name, so the report itself cannot leak it.

const ALLOW_MARKER = 'secret-scan:allow'

const PATTERNS = [
  { name: 'AWS access key id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'GitHub token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b/ },
  { name: 'Anthropic or OpenAI style API key', re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{24,}\b/ },
  { name: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'Discord bot token', re: /\b[MNO][A-Za-z0-9_-]{23,27}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,}\b/ },
  { name: 'OpenBao token', re: /\b[sbr]\.(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Z])[A-Za-z0-9]{24,}\b/ },
  { name: 'Phase service token (legacy)', re: /\bpss_(?:service|user):v\d+:[A-Za-z0-9+/=:_-]{20,}/ },
  { name: 'private key block', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----/ },
  { name: 'connection string with credentials', re: /\b(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|redis|amqp):\/\/[^\s:@/'"]+:[^\s@/'"]{3,}@/i },
]

const GENERIC = /\b(?:password|passwd|secret|token|api[_-]?key|private[_-]?key)\w*\s*[:=]\s*['"]([^'"\s]{12,})['"]/i
const PLACEHOLDER = /example|changeme|change-me|your[_-]|xxxx|<[^>]+>|\$\{|\{\{|dummy|placeholder|process\.env|os\.environ|getenv/i

const FORBIDDEN_FILE = [
  { name: 'real .env file', re: /(?:^|[\\/])\.env(?:(?:\.(?!example$|sample$|template$)|[_-])[^\\/]+)?$/i },
  { name: 'key or certificate file', re: /\.(?:pem|key|p12|pfx)$/i },
  { name: 'SSH private key', re: /(?:^|[\\/])id_(?:rsa|ed25519|ecdsa)$/ },
]

function scanLine(text) {
  if (text.includes(ALLOW_MARKER)) return null
  const hit = PATTERNS.find((p) => p.re.test(text))
  if (hit) return hit.name
  const generic = GENERIC.exec(text)
  if (generic && !PLACEHOLDER.test(generic[1]) && !PLACEHOLDER.test(text)) return 'hardcoded secret assignment'
  return null
}

/** lines: [{no, text}] -> findings [{file, line, name}] */
function scanLines(file, lines) {
  return lines.flatMap(({ no, text }) => {
    const name = scanLine(text)
    return name ? [{ file, line: no, name }] : []
  })
}

function forbiddenFileFinding(file) {
  const hit = FORBIDDEN_FILE.find((f) => f.re.test(file))
  return hit ? [{ file, line: 0, name: hit.name }] : []
}

function parseDiffGitTarget(line) {
  const quoted = /^diff --git "a\/(.+?)" "b\/(.+?)"$/.exec(line)
  if (quoted) return quoted[2]
  const plain = /^diff --git a\/(.+?) b\/(.+)$/.exec(line)
  return plain ? plain[2] : ''
}

function unquotePath(rawPath) {
  const trimmed = rawPath.trim()
  return trimmed.startsWith('"') && trimmed.endsWith('"') ? trimmed.slice(1, -1) : trimmed
}

/**
 * Stateful unified-diff scanner shared by `scanDiff` and `secret-scan-log`.
 * Tracks hunk line counts so content lines like `+++ b/...` are never read as headers.
 */
function createDiffScanner({ checkForbiddenFiles = false } = {}) {
  const findings = []
  let commit = ''
  let file = ''
  let deleted = false
  let lineNo = 0
  let oldRem = 0
  let newRem = 0
  let inHunk = false
  let added = []

  const emit = (list) => {
    for (const finding of list) {
      findings.push(commit ? { commit, ...finding } : finding)
    }
  }

  const flush = () => {
    if (file && !deleted) {
      if (checkForbiddenFiles) emit(forbiddenFileFinding(file))
      if (added.length > 0) emit(scanLines(file, added))
    }
    added = []
  }

  const resetFile = (nextFile = '') => {
    flush()
    file = nextFile
    deleted = false
    inHunk = false
    oldRem = 0
    newRem = 0
  }

  const setCommit = (nextCommit) => {
    resetFile('')
    commit = nextCommit
  }

  const feedLine = (rawLine) => {
    const raw = rawLine.replace(/\r$/, '')
    if (inHunk) {
      if (raw.startsWith(' ')) {
        oldRem -= 1
        newRem -= 1
        lineNo += 1
        if (oldRem <= 0 && newRem <= 0) inHunk = false
        return
      }
      if (raw.startsWith('-')) {
        oldRem -= 1
        if (oldRem <= 0 && newRem <= 0) inHunk = false
        return
      }
      if (raw.startsWith('+')) {
        newRem -= 1
        added.push({ no: lineNo, text: raw.slice(1) })
        lineNo += 1
        if (oldRem <= 0 && newRem <= 0) inHunk = false
        return
      }
      if (raw.startsWith('\\')) return
      inHunk = false
    }

    if (raw.startsWith('diff --git ')) {
      resetFile(parseDiffGitTarget(raw))
    } else if (raw.startsWith('deleted file mode ')) {
      deleted = true
    } else if (raw.startsWith('rename to ')) {
      file = unquotePath(raw.slice('rename to '.length))
    } else if (raw === '+++ /dev/null') {
      deleted = true
    } else if (raw.startsWith('+++ ')) {
      const next = unquotePath(raw.slice(4)).replace(/^b\//, '')
      if (next !== file) resetFile(next)
    } else if (raw.startsWith('@@')) {
      const m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(raw)
      if (m) {
        oldRem = m[2] === undefined ? 1 : Number(m[2])
        lineNo = Number(m[3])
        newRem = m[4] === undefined ? 1 : Number(m[4])
        inHunk = oldRem > 0 || newRem > 0
      }
    }
  }

  const finish = () => {
    flush()
    return findings
  }

  return { setCommit, feedLine, finish }
}

/** Parse `git diff -U0` output into added lines per file and scan them. */
function scanDiff(diff) {
  const scanner = createDiffScanner({ checkForbiddenFiles: false })
  for (const raw of diff.split('\n')) scanner.feedLine(raw)
  return scanner.finish()
}

module.exports = { scanDiff, scanLines, forbiddenFileFinding, createDiffScanner, ALLOW_MARKER }
