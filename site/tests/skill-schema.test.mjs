import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateSkillEntry } from '../src/lib/skill-schema.mjs';

const validSkill = {
  title: 'tdd',
  group: 'Build',
  runner: 'Paseo worker',
  provider: 'both',
  trigger: 'model too',
  upstream: true,
};

describe('skill frontmatter schema', () => {
  it('accepts valid skill frontmatter', () => {
    assert.doesNotThrow(() => validateSkillEntry('skills/tdd', validSkill));
  });

  it('ignores non-skill entries', () => {
    assert.doesNotThrow(() => validateSkillEntry('guides/workflow', { title: 'Workflow' }));
    assert.doesNotThrow(() => validateSkillEntry('install', { title: 'Install' }));
  });

  it('fails with a clear message when a required skill field is missing', () => {
    const { runner: _omitted, ...missingRunner } = validSkill;
    assert.throws(
      () => validateSkillEntry('skills/tdd', missingRunner),
      (err) => err instanceof Error && /skills\/tdd/.test(err.message) && /runner/.test(err.message),
    );
  });

  it('fails with a clear message when a skill field has an invalid value', () => {
    assert.throws(
      () => validateSkillEntry('skills/tdd', { ...validSkill, group: 'Unknown' }),
      (err) => err instanceof Error && /skills\/tdd/.test(err.message) && /group/.test(err.message),
    );
  });
});
