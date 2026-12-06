import { relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Path of `filePath` relative to the Astro site root, with forward slashes.
 * Astro's content store rejects absolute entry paths. On Windows an absolute
 * path starts with a drive letter, so that check only fails on Linux and macOS.
 */
export function siteRelativePath(filePath, siteRoot) {
  return relative(fileURLToPath(siteRoot), filePath).split(sep).join('/');
}
