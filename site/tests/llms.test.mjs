import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { generateLlmsTxt } from '../src/lib/llms.mjs';

describe('generateLlmsTxt', () => {
  it('lists every collection entry dynamically and resolves summaries from frontmatter, SKILL.md, or body', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'signalbox-llms-'));
    try {
      const skillsDir = join(tempRoot, 'skills');
      mkdirSync(join(skillsDir, 'custom-skill'), { recursive: true });
      writeFileSync(
        join(skillsDir, 'custom-skill', 'SKILL.md'),
        '---\nname: custom-skill\ndescription: "From SKILL.md frontmatter."\n---\n\nBody text.\n',
      );

      const entries = [
        {
          id: 'index',
          data: { title: 'signalbox', description: 'Home summary.' },
          body: '',
        },
        {
          id: 'guides/custom-guide',
          data: { title: 'Custom Guide' },
          body: '> [!NOTE]\n> Ignored callout.\n\nFirst [guide](other.md) paragraph\nacross two lines.\n\nSecond paragraph.',
        },
        {
          id: 'skills/custom-skill',
          data: { title: 'custom-skill' },
          body: '## What it does\n\nStub.',
        },
      ];

      const output = generateLlmsTxt(entries, {
        siteUrl: 'https://docs.veqzo.dev/',
        skillsDir,
      });

      assert.match(output, /^- \[signalbox\]\(https:\/\/docs\.veqzo\.dev\/\): Home summary\.$/m);
      assert.match(
        output,
        /^- \[Custom Guide\]\(https:\/\/docs\.veqzo\.dev\/guides\/custom-guide\/\): First guide paragraph across two lines\.$/m,
      );
      assert.match(
        output,
        /^- \[custom-skill\]\(https:\/\/docs\.veqzo\.dev\/skills\/custom-skill\/\): From SKILL\.md frontmatter\.$/m,
      );
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
