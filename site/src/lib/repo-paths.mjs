import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Locate the `site/` package directory and repo root reliably across `astro dev`,
 * bundled Astro SSR build chunks, tests, and container builds.
 */
export function resolveRepoPaths(fromUrl = import.meta.url) {
  const candidates = [dirname(fileURLToPath(fromUrl)), process.cwd(), resolve(process.cwd(), 'site')];

  for (const start of candidates) {
    let dir = resolve(start);
    while (true) {
      if (existsSync(join(dir, 'src', 'content', 'docs', 'skills')) && existsSync(join(dir, 'package.json'))) {
        const siteDir = dir;
        const repoRoot = resolve(siteDir, '..');
        return {
          siteDir,
          repoRoot,
          skillPagesDir: join(siteDir, 'src', 'content', 'docs', 'skills'),
          skillsDir: join(repoRoot, 'plugin', 'skills'),
        };
      }
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }

  throw new Error('Could not locate signalbox site/ and plugin/skills/ directories.');
}
