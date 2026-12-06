import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { getSkillSourceSection, loadThirdPartyCredits, loadUpstreamMap } from '../src/lib/upstream-skills.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const skillsDir = join(repoRoot, 'plugin', 'skills');

describe('upstream skills metadata', () => {
  it('loads repo, commit, and patch status from plugin/skills/upstream.json', () => {
    const map = loadUpstreamMap(skillsDir);

    const tdd = map.get('tdd');
    assert.ok(tdd, 'Expected tdd in upstream map');
    assert.equal(tdd.repo, 'mattpocock/skills');
    assert.equal(tdd.repoUrl, 'https://github.com/mattpocock/skills');
    assert.equal(tdd.upstreamPath, 'skills/engineering/tdd');
    assert.match(tdd.commit, /^[0-9a-f]{40}$/);
    assert.equal(tdd.patched, false);
    assert.equal(tdd.patch, null);

    const implement = map.get('implement');
    assert.ok(implement, 'Expected implement in upstream map');
    assert.equal(implement.repo, 'mattpocock/skills');
    assert.equal(implement.repoUrl, 'https://github.com/mattpocock/skills');
    assert.equal(implement.upstreamPath, 'skills/engineering/implement');
    assert.equal(implement.patched, true);
    assert.equal(implement.patch, '_patches/implement.patch');
  });

  it('includes non-manifest upstream skills from THIRD_PARTY_NOTICES.md', () => {
    const map = loadUpstreamMap(skillsDir);

    const apple = map.get('apple-design');
    assert.ok(apple, 'Expected apple-design in upstream map');
    assert.equal(apple.repo, 'emilkowalski/skills');
    assert.equal(apple.repoUrl, 'https://github.com/emilkowalski/skills');
    assert.equal(apple.upstreamPath, 'skills/apple-design');
    assert.equal(apple.license, 'MIT');
    assert.match(apple.commit, /^[0-9a-f]{40}$/);
    assert.equal(apple.patched, true);

    const impeccable = map.get('impeccable');
    assert.ok(impeccable, 'Expected impeccable in upstream map');
    assert.equal(impeccable.repo, 'pbakaus/impeccable');
    assert.equal(impeccable.repoUrl, 'https://github.com/pbakaus/impeccable');
    assert.equal(impeccable.upstreamPath, '.claude/skills/impeccable');
    assert.equal(impeccable.license, 'Apache-2.0');
    assert.match(impeccable.commit, /^[0-9a-f]{40}$/);
    assert.equal(impeccable.patched, true);
  });

  it('maps manifest and notices entries to Source and patch section data', () => {
    const map = loadUpstreamMap(skillsDir);

    assert.equal(getSkillSourceSection(map, 'ship', false), null);

    const tdd = getSkillSourceSection(map, 'tdd', true);
    assert.ok(tdd);
    assert.equal(tdd.repo, 'mattpocock/skills');
    assert.equal(tdd.repoUrl, 'https://github.com/mattpocock/skills');
    assert.equal(tdd.shortCommit, tdd.commit.slice(0, 7));
    assert.equal(tdd.patched, false);
    assert.equal(tdd.patch, null);
    assert.equal(tdd.patchLabel, 'Unpatched (matches upstream)');

    const implement = getSkillSourceSection(map, 'implement', true);
    assert.ok(implement);
    assert.equal(implement.patched, true);
    assert.equal(implement.patch, '_patches/implement.patch');
    assert.equal(implement.patchLabel, 'Local patch: _patches/implement.patch');

    const apple = getSkillSourceSection(map, 'apple-design', true);
    assert.ok(apple);
    assert.equal(apple.patched, true);
    assert.equal(apple.patch, null);
    assert.match(apple.patchLabel, /Local changes/);
  });

  it('fails and names the skill when an Upstream skill has no source entry', () => {
    assert.throws(
      () => getSkillSourceSection(new Map(), 'ghost-skill', true),
      /ghost-skill.*upstream: true.*no entry/,
    );
  });

  it('reflects manifest updates without editing skill pages', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'signalbox-upstream-'));
    try {
      writeFileSync(
        join(tempDir, 'upstream.json'),
        JSON.stringify({
          repo: 'example/skills',
          commit: '1234567890abcdef1234567890abcdef12345678',
          skills: [{ name: 'demo', path: 'skills/demo', patch: '_patches/demo.patch' }],
        }),
      );
      const section = getSkillSourceSection(loadUpstreamMap(tempDir), 'demo', true);
      assert.ok(section);
      assert.equal(section.repo, 'example/skills');
      assert.equal(section.shortCommit, '1234567');
      assert.equal(section.patchLabel, 'Local patch: _patches/demo.patch');
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('lists every third-party source credited in THIRD_PARTY_NOTICES files', () => {
    const credits = loadThirdPartyCredits(repoRoot);
    const repos = credits.map((c) => c.repo);

    for (const expectedRepo of [
      'mattpocock/skills',
      'affaan-m/ECC',
      'emilkowalski/skills',
      'pbakaus/impeccable',
      'ehmo/platform-design-skills',
    ]) {
      assert.ok(repos.includes(expectedRepo), `Expected ${expectedRepo} in credits`);
    }

    const ecc = credits.find((c) => c.repo === 'affaan-m/ECC');
    assert.equal(ecc.url, 'https://github.com/affaan-m/ECC');
    assert.equal(ecc.license, 'MIT');
    assert.match(ecc.label, /ECC/);

    const impeccable = credits.find((c) => c.repo === 'pbakaus/impeccable');
    assert.equal(impeccable.license, 'Apache-2.0');
  });
});
