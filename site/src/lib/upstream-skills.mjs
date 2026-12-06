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
    for (const skill of manifest.skills ?? []) {
      map.set(skill.name, {
        repo: manifest.repo,
        commit: manifest.commit,
        patched: Boolean(skill.patch),
        patch: skill.patch ?? null,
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
      /^\|\s*`([^`]+)`[^|]*\|\s*\[([^\]]+)\]\([^)]+\)[^|]*\|[^|]*\|\s*([^|]+)\s*\|$/gm,
    )) {
      const name = match[1].trim();
      const repo = match[2].trim();
      const changes = match[3].trim();
      map.set(name, {
        repo,
        commit: commitByRepo.get(repo) ?? null,
        patched: changes.length > 0 && changes !== '-',
        patch: null,
      });
    }
  }

  return map;
}
