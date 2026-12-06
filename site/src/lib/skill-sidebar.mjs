import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listSkillPages } from './skill-parity.mjs';

export const SIDEBAR_GROUPS = ['Shape', 'Plan', 'Build', 'Review and ship', 'Toolbox'];

function readFrontmatter(filePath) {
  const raw = readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  const match = raw.match(/^---\n([\s\S]*?)\n---/);
  return match ? match[1] : '';
}

function readSkillPage(skillPagesDir, slug) {
  const frontmatter = readFrontmatter(join(skillPagesDir, `${slug}.md`));
  const group = frontmatter.match(/^group:\s*(.+?)\s*$/m)?.[1].replace(/^['"]|['"]$/g, '');
  const order = frontmatter.match(/^sidebar:\s*\n(?:\s+.*\n)*?\s+order:\s*(\d+)/m)?.[1];
  return { slug, group, order: order === undefined ? Number.POSITIVE_INFINITY : Number(order) };
}

/**
 * Build the Starlight sidebar groups for the Skill pages from their frontmatter.
 * Groups follow SIDEBAR_GROUPS. Inside a group, pages sort by `sidebar.order`, then by name.
 * The content schema rejects an unknown group, so this function does not validate it.
 */
export function buildSkillSidebar(skillPagesDir) {
  const pages = listSkillPages(skillPagesDir).map((slug) => readSkillPage(skillPagesDir, slug));

  return SIDEBAR_GROUPS.map((label) => ({
    label,
    items: pages
      .filter((page) => page.group === label)
      .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug))
      .map((page) => ({ label: page.slug, slug: `skills/${page.slug}` })),
  }));
}
