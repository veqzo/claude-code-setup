import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { buildSkillSidebar } from '../src/lib/skill-sidebar.mjs';

const tempDirs = [];

function createPages(pages) {
  const dir = mkdtempSync(join(tmpdir(), 'signalbox-sidebar-'));
  tempDirs.push(dir);
  for (const { slug, group, order } of pages) {
    const sidebar = order === undefined ? '' : `sidebar:\n  order: ${order}\n`;
    writeFileSync(join(dir, `${slug}.md`), `---\r\ntitle: ${slug}\r\ngroup: ${group}\r\n${sidebar}---\r\n`, 'utf8');
  }
  return dir;
}

function slugsOf(sidebar, label) {
  return sidebar.find((group) => group.label === label).items.map((item) => item.slug);
}

afterEach(() => {
  while (tempDirs.length > 0) rmSync(tempDirs.pop(), { recursive: true, force: true });
});

describe('skill sidebar', () => {
  it('returns the five groups in workflow order, also when a group is empty', () => {
    const sidebar = buildSkillSidebar(createPages([{ slug: 'tdd', group: 'Build' }]));

    assert.deepEqual(
      sidebar.map((group) => group.label),
      ['Shape', 'Plan', 'Build', 'Review and ship', 'Toolbox'],
    );
    assert.deepEqual(slugsOf(sidebar, 'Build'), ['skills/tdd']);
    assert.deepEqual(slugsOf(sidebar, 'Shape'), []);
  });

  it('places a new page in its group without a config change', () => {
    const sidebar = buildSkillSidebar(
      createPages([
        { slug: 'review', group: 'Review and ship' },
        { slug: 'new-skill', group: 'Review and ship' },
      ]),
    );

    assert.deepEqual(slugsOf(sidebar, 'Review and ship'), ['skills/new-skill', 'skills/review']);
  });

  it('sorts by sidebar.order first, then by name', () => {
    const sidebar = buildSkillSidebar(
      createPages([
        { slug: 'tdd', group: 'Build', order: 3 },
        { slug: 'implement', group: 'Build', order: 2 },
        { slug: 'implement-spec', group: 'Build', order: 1 },
        { slug: 'zzz', group: 'Build' },
      ]),
    );

    assert.deepEqual(slugsOf(sidebar, 'Build'), [
      'skills/implement-spec',
      'skills/implement',
      'skills/tdd',
      'skills/zzz',
    ]);
  });
});
