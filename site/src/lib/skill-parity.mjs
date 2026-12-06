import { existsSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

/**
 * List shipped skill folder names (directories containing a `SKILL.md` file).
 */
export function listShippedSkills(skillsDir) {
  if (!existsSync(skillsDir)) return [];

  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(skillsDir, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .sort();
}

/**
 * List Skill page slugs from the site's skills content folder.
 */
export function listSkillPages(skillPagesDir) {
  if (!existsSync(skillPagesDir)) return [];

  return readdirSync(skillPagesDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(md|mdx)$/i.test(entry.name))
    .map((entry) => basename(entry.name, entry.name.endsWith('.mdx') ? '.mdx' : '.md'))
    .sort();
}

/**
 * Compare shipped skill folders against Skill pages and report missing or orphan pages.
 */
export function checkSkillParity({ skillsDir, skillPagesDir }) {
  const shipped = listShippedSkills(skillsDir);
  const pages = listSkillPages(skillPagesDir);

  const pageSet = new Set(pages);
  const shippedSet = new Set(shipped);

  const missingPages = shipped.filter((skill) => !pageSet.has(skill));
  const orphanPages = pages.filter((page) => !shippedSet.has(page));

  return {
    ok: missingPages.length === 0 && orphanPages.length === 0,
    shipped,
    pages,
    missingPages,
    orphanPages,
  };
}

/**
 * Throw a descriptive error when any shipped skill lacks a page or any page lacks a shipped skill.
 */
export function assertSkillParity({ skillsDir, skillPagesDir }) {
  const result = checkSkillParity({ skillsDir, skillPagesDir });
  if (result.ok) return result;

  const problems = [];
  if (result.missingPages.length > 0) {
    problems.push(`Missing Skill page(s) for shipped skill(s): ${result.missingPages.join(', ')}`);
  }
  if (result.orphanPages.length > 0) {
    problems.push(`Orphan Skill page(s) with no shipped skill: ${result.orphanPages.join(', ')}`);
  }

  throw new Error(`Skill parity check failed:\n- ${problems.join('\n- ')}`);
}
