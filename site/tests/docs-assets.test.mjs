import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { resolveDocsAsset } from '../src/integrations/docs-assets.mjs';

const baseDir = resolve('fixture-root', 'docs', 'assets');

describe('resolveDocsAsset', () => {
  it('resolves a file inside the assets folder', () => {
    assert.equal(resolveDocsAsset(baseDir, '/guard-demo.svg?v=1'), join(baseDir, 'guard-demo.svg'));
  });

  it('decodes URL-encoded names', () => {
    assert.equal(resolveDocsAsset(baseDir, '/my%20image.png'), join(baseDir, 'my image.png'));
  });

  it('rejects a sibling folder that shares the name prefix', () => {
    assert.equal(resolveDocsAsset(baseDir, '/../assets-private/secret.svg'), null);
  });

  it('rejects paths that leave the assets folder', () => {
    assert.equal(resolveDocsAsset(baseDir, '/../../package.json'), null);
    assert.equal(resolveDocsAsset(baseDir, '/%2e%2e/%2e%2e/package.json'), null);
  });

  it('rejects the folder itself and malformed encoding', () => {
    assert.equal(resolveDocsAsset(baseDir, '/'), null);
    assert.equal(resolveDocsAsset(baseDir, '/%E0%A4%A'), null);
  });
});
