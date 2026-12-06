import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE_TAGLINE =
  'Run Claude Code and agy as one team. Specs and tickets in GitHub Issues, parallel workers in Paseo, guards in every agent.';

/**
 * Normalize text into a clean single-line summary.
 */
function toOneLine(text) {
  return String(text ?? '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Unquote a simple YAML scalar value if wrapped in matching single or double quotes.
 */
function unquoteYaml(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return trimmed;
}

/**
 * Read the `description` field from a skill's `SKILL.md` YAML frontmatter.
 */
export function readSkillDescription(skillsDir, skillSlug) {
  if (!skillsDir) return '';
  const skillFile = join(skillsDir, skillSlug, 'SKILL.md');
  if (!existsSync(skillFile)) return '';

  const raw = readFileSync(skillFile, 'utf8');
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) return '';

  const descMatch = fmMatch[1].match(/^description:\s*(.+)$/m);
  if (!descMatch) return '';

  return toOneLine(unquoteYaml(descMatch[1]));
}

/**
 * Extract a one-line summary from the first prose paragraph of a Markdown body.
 */
export function extractBodySummary(body) {
  if (!body) return '';

  const lines = body.replace(/\r\n/g, '\n').split('\n');
  let inCodeFence = false;
  const paragraphLines = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    if (!line) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    if (
      line.startsWith('#') ||
      line.startsWith('>') ||
      line.startsWith(':::') ||
      line.startsWith('import ') ||
      line.startsWith('<') ||
      line === '---'
    ) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    paragraphLines.push(line);
  }

  const plain = paragraphLines
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1');

  return toOneLine(plain);
}

function normalizeEntryId(id) {
  return String(id ?? '')
    .replace(/\.(md|mdx)$/i, '')
    .replace(/^\/+|\/+$/g, '');
}

function entryPath(id) {
  const clean = normalizeEntryId(id);
  if (!clean || clean === 'index') return '/';
  return `/${clean}/`;
}

function resolveSummary(entry, skillsDir) {
  const direct = toOneLine(entry.data?.description);
  if (direct) return direct;

  const cleanId = normalizeEntryId(entry.id);
  if (cleanId.startsWith('skills/')) {
    const skillSlug = cleanId.slice('skills/'.length);
    const skillDesc = readSkillDescription(skillsDir, skillSlug);
    if (skillDesc) return skillDesc;
  }

  const bodySummary = extractBodySummary(entry.body);
  if (bodySummary) return bodySummary;

  return toOneLine(entry.data?.title || cleanId || 'Documentation page');
}

function formatEntryLine(entry, siteUrl, skillsDir) {
  const base = siteUrl.replace(/\/$/, '');
  const path = entryPath(entry.id);
  const title = toOneLine(entry.data?.title || normalizeEntryId(entry.id) || 'signalbox');
  const summary = resolveSummary(entry, skillsDir);
  return `- [${title}](${base}${path}): ${summary}`;
}

/**
 * Generate `llms.txt` content from the Astro `docs` collection entries.
 */
export function generateLlmsTxt(entries, { siteUrl = 'https://docs.veqzo.dev', skillsDir } = {}) {
  const docs = [];
  const guides = [];
  const skills = [];

  for (const entry of entries) {
    const cleanId = normalizeEntryId(entry.id);
    if (cleanId.startsWith('guides/')) {
      guides.push(entry);
    } else if (cleanId.startsWith('skills/')) {
      skills.push(entry);
    } else {
      docs.push(entry);
    }
  }

  const byId = (a, b) => normalizeEntryId(a.id).localeCompare(normalizeEntryId(b.id));

  docs.sort((a, b) => {
    const pathA = entryPath(a.id);
    const pathB = entryPath(b.id);
    if (pathA === '/') return -1;
    if (pathB === '/') return 1;
    return pathA.localeCompare(pathB);
  });
  guides.sort(byId);
  skills.sort(byId);

  const sections = [
    '# signalbox',
    '',
    `> ${SITE_TAGLINE}`,
  ];

  const appendSection = (heading, items) => {
    if (items.length === 0) return;
    sections.push('', `## ${heading}`, '');
    for (const item of items) {
      sections.push(formatEntryLine(item, siteUrl, skillsDir));
    }
  };

  appendSection('Docs', docs);
  appendSection('Guides', guides);
  appendSection('Skills', skills);

  return `${sections.join('\n')}\n`;
}
