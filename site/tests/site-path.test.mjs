import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, it } from 'node:test';
import { siteRelativePath } from '../src/lib/site-path.mjs';

describe('siteRelativePath', () => {
  const repo = join(tmpdir(), 'signalbox-repo');
  const siteRoot = pathToFileURL(join(repo, 'site') + '/');

  it('returns a guide path relative to the site root, which Astro accepts', () => {
    const result = siteRelativePath(join(repo, 'docs', 'bash-guard.md'), siteRoot);

    assert.equal(result, '../docs/bash-guard.md');
    assert.ok(!result.startsWith('/'), 'Astro rejects a filePath that starts with "/"');
  });

  it('uses forward slashes on every platform', () => {
    const result = siteRelativePath(join(repo, 'site', 'src', 'content', 'docs', 'install.md'), siteRoot);

    assert.equal(result, 'src/content/docs/install.md');
  });
});
