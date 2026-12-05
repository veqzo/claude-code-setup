'use strict'

// Run with: node --test scripts/lib/secret-scan-log.test.js
// Test strings are built at runtime so this file itself never contains a secret value.

const test = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const cli = path.join(__dirname, 'secret-scan-log.js')
const { scanLog } = require('./secret-scan-log')
const { forbiddenFileFinding } = require('./secret-scan')

function runCli(args, input) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    input,
    encoding: 'utf8',
    timeout: 10_000,
  })
  assert.ifError(result.error)
  return result
}

test('detects a secret in git log -p text without printing the secret value', () => {
  const token = ['ghp', 'A'.repeat(36)].join('_')
  const log = [
    'commit 1111111111111111111111111111111111111111',
    'Author: Test <test@example.invalid>',
    '',
    '    add config',
    '',
    'diff --git a/src/config.js b/src/config.js',
    'new file mode 100644',
    'index 0000000..1234567',
    '--- /dev/null',
    '+++ b/src/config.js',
    '@@ -0,0 +1,2 @@',
    '+const ok = true',
    `+const token = "${token}"`,
  ].join('\n')

  const findings = scanLog(log)
  assert.deepEqual(findings, [
    { commit: '1111111', file: 'src/config.js', line: 2, name: 'GitHub token' },
  ])

  const res = runCli([], log)
  assert.equal(res.status, 1)
  const output = `${res.stdout}\n${res.stderr}`
  assert.match(output, /1111111/)
  assert.match(output, /src\/config\.js:2/)
  assert.match(output, /GitHub token/)
  assert.ok(!output.includes(token), 'output must never contain the secret value')
})

test('tracks line numbers across context lines and ignores deleted lines and allow marker', () => {
  const key = ['sk', 'ant', 'B'.repeat(28)].join('-')
  const log = [
    'commit 2222222222222222222222222222222222222222',
    'diff --git a/app.py b/app.py',
    '--- a/app.py',
    '+++ b/app.py',
    '@@ -10,5 +10,6 @@ def load():',
    ' first = 1',
    ' second = 2',
    `-old = "${key}"`,
    `+allowed = "${key}"  # secret-scan:allow`,
    ' third = 3',
    `+leaked = "${key}"`,
  ].join('\n')

  assert.deepEqual(scanLog(log), [
    { commit: '2222222', file: 'app.py', line: 14, name: 'Anthropic or OpenAI style API key' },
  ])
})

test('detects forbidden files when added or updated, not when deleted', () => {
  const log = [
    'commit 3333333333333333333333333333333333333333',
    'diff --git a/.env b/.env',
    'new file mode 100644',
    '--- /dev/null',
    '+++ b/.env',
    '@@ -0,0 +1 @@',
    '+PORT=3000',
    'commit 4444444444444444444444444444444444444444',
    'diff --git a/.env b/.env',
    'deleted file mode 100644',
    '--- a/.env',
    '+++ /dev/null',
    '@@ -1 +0,0 @@',
    '-PORT=3000',
  ].join('\n')

  assert.deepEqual(scanLog(log), [
    { commit: '3333333', file: '.env', line: 0, name: 'real .env file' },
  ])
})

test('returns no findings and exits 0 for a clean git log', () => {
  const log = [
    'commit 5555555555555555555555555555555555555555',
    'diff --git a/.env.example b/.env.example',
    '--- /dev/null',
    '+++ b/.env.example',
    '@@ -0,0 +1,2 @@',
    '+API_KEY=your_api_key_here',
    '+PORT=8080',
  ].join('\n')

  assert.deepEqual(scanLog(log), [])
  const res = runCli([], log)
  assert.equal(res.status, 0)
  assert.match(res.stdout, /no findings/i)
})

test('--repo scans full git history including secrets removed in later commits', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-scan-log-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const git = (...args) => {
    const out = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8' })
    assert.ifError(out.error)
    assert.equal(out.status, 0, out.stderr)
    return out.stdout
  }
  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgsign', 'false')

  const secret = ['AKIA', '0123456789ABCDEF'].join('')
  fs.writeFileSync(path.join(dir, 'creds.txt'), `key=${secret}\n`)
  git('add', 'creds.txt')
  git('commit', '--quiet', '-m', 'oops')

  fs.writeFileSync(path.join(dir, 'creds.txt'), 'key=placeholder\n')
  git('add', 'creds.txt')
  git('commit', '--quiet', '-m', 'remove key')

  const res = runCli(['--repo', dir])
  assert.equal(res.status, 1)
  assert.match(res.stdout, /creds\.txt:1/)
  assert.match(res.stdout, /AWS access key id/)
  assert.ok(!res.stdout.includes(secret), 'CLI output must never contain the secret value')
})

test('detects forbidden files from diff --git (empty/binary) and rename to without false positives on hunk content', () => {
  const log = [
    'commit 6666666666666666666666666666666666666666',
    'diff --git a/.env b/.env',
    'new file mode 100644',
    'index 0000000..e69de29',
    'diff --git a/cert.p12 b/cert.p12',
    'new file mode 100644',
    'Binary files /dev/null and b/cert.p12 differ',
    'diff --git a/notes.txt b/id_ed25519',
    'similarity index 100%',
    'rename from notes.txt',
    'rename to id_ed25519',
    'diff --git a/README.md b/README.md',
    '--- a/README.md',
    '+++ b/README.md',
    '@@ -1,0 +2,2 @@',
    '+++ b/.env',
    '+normal line',
  ].join('\n')

  assert.deepEqual(scanLog(log), [
    { commit: '6666666', file: '.env', line: 0, name: 'real .env file' },
    { commit: '6666666', file: 'cert.p12', line: 0, name: 'key or certificate file' },
    { commit: '6666666', file: 'id_ed25519', line: 0, name: 'SSH private key' },
  ])
})

test('scans merge commit resolutions with --repo', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-scan-merge-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const git = (...args) => {
    const out = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8' })
    assert.ifError(out.error)
    assert.equal(out.status, 0, out.stderr)
    return out.stdout
  }
  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgsign', 'false')

  fs.writeFileSync(path.join(dir, 'config.txt'), 'line=1\n')
  git('add', 'config.txt')
  git('commit', '--quiet', '-m', 'base')

  git('checkout', '--quiet', '-b', 'feat')
  fs.writeFileSync(path.join(dir, 'config.txt'), 'line=feat\n')
  git('add', 'config.txt')
  git('commit', '--quiet', '-m', 'feat change')

  git('checkout', '--quiet', 'main')
  fs.writeFileSync(path.join(dir, 'config.txt'), 'line=main\n')
  git('add', 'config.txt')
  git('commit', '--quiet', '-m', 'main change')

  const mergeOut = spawnSync('git', ['-C', dir, 'merge', '--no-commit', '--no-ff', 'feat'], { encoding: 'utf8' })
  assert.notEqual(mergeOut.status, 0)
  const secret = ['ghp', 'C'.repeat(36)].join('_')
  fs.writeFileSync(path.join(dir, 'config.txt'), `token=${secret}\n`)
  git('add', 'config.txt')
  git('commit', '--quiet', '--no-edit')

  const res = runCli(['--repo', dir])
  assert.equal(res.status, 1)
  assert.match(res.stdout, /config\.txt:1/)
  assert.match(res.stdout, /GitHub token/)
  assert.ok(!res.stdout.includes(secret))
})

test('forbiddenFileFinding aligns with readonly .env rules', () => {
  for (const unsafe of ['.env', '.env.local', '.env.production.local', '.env.example.local', '.env.dist']) {
    assert.equal(forbiddenFileFinding(unsafe).length, 1, unsafe)
  }
  for (const safe of ['.env.example', '.env.sample', '.env.template']) {
    assert.deepEqual(forbiddenFileFinding(safe), [], safe)
  }
})
