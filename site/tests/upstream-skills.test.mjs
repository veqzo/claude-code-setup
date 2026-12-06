import assert from 'node:assert/strict';
import { dirname, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadUpstreamMap } from '../src/lib/upstream-skills.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const skillsDir = join(repoRoot, 'plugin', 'skills');

describe('upstream skills metadata', () => {
  it('loads repo, commit, and patch status from plugin/skills/upstream.json', () => {
    const map = loadUpstreamMap(skillsDir);

    const tdd = map.get('tdd');
    assert.ok(tdd, 'Expected tdd in upstream map');
    assert.equal(tdd.repo, 'mattpocock/skills');
    assert.match(tdd.commit, /^[0-9a-f]{40}$/);
    assert.equal(tdd.patched, false);

    const implement = map.get('implement');
    assert.ok(implement, 'Expected implement in upstream map');
    assert.equal(implement.repo, 'mattpocock/skills');
    assert.equal(implement.patched, true);
  });

  it('includes non-manifest upstream skills from THIRD_PARTY_NOTICES.md', () => {
    const map = loadUpstreamMap(skillsDir);

    const apple = map.get('apple-design');
    assert.ok(apple, 'Expected apple-design in upstream map');
    assert.equal(apple.repo, 'emilkowalski/skills');
    assert.equal(apple.patched, true);

    const impeccable = map.get('impeccable');
    assert.ok(impeccable, 'Expected impeccable in upstream map');
    assert.equal(impeccable.repo, 'pbakaus/impeccable');
    assert.equal(impeccable.patched, true);
  });
});
