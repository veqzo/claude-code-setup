import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Parse `plugin/skills/upstream.json` and `plugin/skills/THIRD_PARTY_NOTICES.md`
 * to build a map from skill name to `{ repo, commit, patched, patch }`.
 */
export function loadUpstreamMap(skillsDir) {
  const map = new Map();

  const upstreamJsonPath = join(skillsDir, 'upstream.json');
  if (existsSync(upstreamJsonPath)) {
    const manifest = JSON.parse(readFileSync(upstreamJsonPath, 'utf8'));
    const repoUrl = manifest.repo ? `https://github.com/${manifest.repo}` : null;
    for (const skill of manifest.skills ?? []) {
      map.set(skill.name, {
        repo: manifest.repo,
        repoUrl,
        upstreamPath: skill.path ?? null,
        commit: manifest.commit ?? null,
        patched: Boolean(skill.patch),
        patch: skill.patch ?? null,
        changes: null,
        license: null,
      });
    }
  }

  const noticesPath = join(skillsDir, 'THIRD_PARTY_NOTICES.md');
  if (existsSync(noticesPath)) {
    const notices = readFileSync(noticesPath, 'utf8');
    const commitByRepo = new Map();
    for (const match of notices.matchAll(/^\|\s*([^|\s]+)\s*\|\s*`([0-9a-f]{40})`\s*\|$/gm)) {
      commitByRepo.set(match[1], match[2]);
    }

    for (const match of notices.matchAll(
      /^\|\s*`([^`]+)`[^|]*\|\s*\[([^\]]+)\]\(([^)]+)\)(?:\s*`([^`]+)`)?[^|]*\|\s*([^|]+)\|\s*([^|]+)\s*\|$/gm,
    )) {
      const name = match[1].trim();
      const repo = match[2].trim();
      const repoUrl = match[3].trim();
      const upstreamPath = match[4]?.trim() ?? null;
      const license = match[5].trim();
      const changes = match[6].trim();
      const patched = changes.length > 0 && changes !== '-';
      map.set(name, {
        repo,
        repoUrl,
        upstreamPath,
        commit: commitByRepo.get(repo) ?? null,
        patched,
        patch: null,
        changes: patched ? changes : null,
        license,
      });
    }
  }

  return map;
}

/**
 * Map an upstream map entry and `upstream` flag to Source and patch section data.
 * Returns `null` for signalbox-owned skills (`isUpstream === false`).
 * Throws when an Upstream skill has no entry, so the build fails instead of hiding the section.
 */
export function getSkillSourceSection(upstreamMap, skillName, isUpstream) {
  if (!isUpstream) {
    return null;
  }
  const entry = upstreamMap.get(skillName);
  if (!entry) {
    throw new Error(
      `Skill page "${skillName}" has upstream: true, but there is no entry for it in ` +
        'plugin/skills/upstream.json or plugin/skills/THIRD_PARTY_NOTICES.md.',
    );
  }

  let patchLabel = 'Unpatched (matches upstream)';
  if (entry.patch) {
    patchLabel = `Local patch: ${entry.patch}`;
  } else if (entry.patched) {
    patchLabel = 'Local changes (see THIRD_PARTY_NOTICES.md)';
  }

  return {
    repo: entry.repo,
    repoUrl: entry.repoUrl,
    upstreamPath: entry.upstreamPath,
    commit: entry.commit,
    shortCommit: entry.commit ? entry.commit.slice(0, 7) : null,
    patched: entry.patched,
    patch: entry.patch,
    patchLabel,
    changes: entry.changes,
  };
}

/**
 * Collect every third-party source credited across `THIRD_PARTY_NOTICES.md`,
 * `plugin/skills/THIRD_PARTY_NOTICES.md`, and `plugin/skills/upstream.json`.
 */
export function loadThirdPartyCredits(repoRoot) {
  const byRepo = new Map();
  const addCredit = (repo, info) => {
    if (!repo) return;
    const existing = byRepo.get(repo);
    byRepo.set(repo, {
      repo,
      label: info.label ?? existing?.label ?? repo,
      url: info.url ?? existing?.url ?? `https://github.com/${repo}`,
      license: info.license ?? existing?.license ?? null,
    });
  };

  const skillsDir = join(repoRoot, 'plugin', 'skills');
  for (const entry of loadUpstreamMap(skillsDir).values()) {
    addCredit(entry.repo, { url: entry.repoUrl, license: entry.license });
  }

  const skillsNoticesPath = join(skillsDir, 'THIRD_PARTY_NOTICES.md');
  if (existsSync(skillsNoticesPath)) {
    const text = readFileSync(skillsNoticesPath, 'utf8');
    for (const match of text.matchAll(/^##\s+([^\s(]+)\s+\(([^)]+)\)/gm)) {
      addCredit(match[1].trim(), { license: match[2].trim() });
    }
    for (const match of text.matchAll(/\[([^\]]+)\]\((https:\/\/github\.com\/([^)\s]+))\)\s*\(([^)]+)\)/g)) {
      addCredit(match[3].trim(), { label: match[1].trim(), url: match[2].trim(), license: match[4].trim() });
    }
  }

  const rootNoticesPath = join(repoRoot, 'THIRD_PARTY_NOTICES.md');
  if (existsSync(rootNoticesPath)) {
    const text = readFileSync(rootNoticesPath, 'utf8');
    const sections = text.split(/^##\s+/m).slice(1);
    for (const section of sections) {
      const heading = section.split(/\r?\n/, 1)[0].trim();
      const urlMatch = section.match(/-\s*Upstream:\s*(https:\/\/github\.com\/([^\s)]+))/);
      if (!urlMatch) continue;
      const licenseMatch = section.match(/-\s*License:\s*([^\r\n]+)/);
      addCredit(urlMatch[2].trim(), {
        label: heading,
        url: urlMatch[1].trim(),
        license: licenseMatch ? licenseMatch[1].trim() : null,
      });
    }
  }

  return Array.from(byRepo.values());
}
