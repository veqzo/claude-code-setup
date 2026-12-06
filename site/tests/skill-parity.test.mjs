import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { assertSkillParity, checkSkillParity } from '../src/lib/skill-parity.mjs';

const tempDirs = [];

function createFixture({ skills = [], nonSkillDirs = [], files = [], pages = [] }) {
  const root = mkdtempSync(join(tmpdir(), 'signalbox-parity-'));
  tempDirs.push(root);

  const skillsDir = join(root, 'skills');
  const skillPagesDir = join(root, 'pages');
  mkdirSync(skillsDir, { recursive: true });
  mkdirSync(skillPagesDir, { recursive: true });

  for (const skill of skills) {
    const dir = join(skillsDir, skill);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), `---\nname: ${skill}\n---\n`, 'utf8');
  }

  for (const dirName of nonSkillDirs) {
    const dir = join(skillsDir, dirName);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'example.patch'), 'diff', 'utf8');
  }

  for (const fileName of files) {
    writeFileSync(join(skillsDir, fileName), '{}', 'utf8');
  }

  for (const page of pages) {
    writeFileSync(join(skillPagesDir, `${page}.md`), `---\ntitle: ${page}\n---\n`, 'utf8');
  }

  return { skillsDir, skillPagesDir };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('skill parity check', () => {
  it('passes when all shipped skills have pages and non-skill folders are ignored', () => {
    const fixture = createFixture({
      skills: ['tdd', 'ship'],
      nonSkillDirs: ['_patches'],
      files: ['upstream.json', 'THIRD_PARTY_NOTICES.md'],
      pages: ['tdd', 'ship'],
    });

    const result = checkSkillParity(fixture);
    assert.equal(result.ok, true);
    assert.deepEqual(result.missingPages, []);
    assert.deepEqual(result.orphanPages, []);
    assert.doesNotThrow(() => assertSkillParity(fixture));
  });

  it('fails and names the skill when a shipped skill has no page', () => {
    const fixture = createFixture({
      skills: ['tdd', 'ship'],
      pages: ['tdd'],
    });

    const result = checkSkillParity(fixture);
    assert.equal(result.ok, false);
    assert.deepEqual(result.missingPages, ['ship']);
    assert.deepEqual(result.orphanPages, []);
    assert.throws(() => assertSkillParity(fixture), /ship/);
  });

  it('fails and names the page when a page has no shipped skill', () => {
    const fixture = createFixture({
      skills: ['tdd'],
      pages: ['tdd', 'ghost-skill'],
    });

    const result = checkSkillParity(fixture);
    assert.equal(result.ok, false);
    assert.deepEqual(result.missingPages, []);
    assert.deepEqual(result.orphanPages, ['ghost-skill']);
    assert.throws(() => assertSkillParity(fixture), /ghost-skill/);
  });
});
