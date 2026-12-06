import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const siteDir = resolve(testsDir, '..');
const distDir = join(siteDir, 'dist');

describe('Docs site build output', () => {
  it('builds static home page with draft tagline and install steps before other content', () => {
    const indexPath = join(distDir, 'index.html');
    assert.equal(existsSync(indexPath), true, 'Expected site/dist/index.html to exist');

    const html = readFileSync(indexPath, 'utf8');
    const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
    assert.ok(mainMatch, 'Expected <main> element in index.html');
    const mainHtml = mainMatch[0];

    const taglineIndex = mainHtml.indexOf('run Claude Code and agy as one team');
    const installIndex = mainHtml.indexOf('INSTALL.md');
    assert.ok(taglineIndex !== -1, 'Expected draft tagline on home page');
    assert.ok(installIndex !== -1, 'Expected install steps on home page');
    assert.ok(
      taglineIndex < installIndex,
      'Expected tagline to appear before install steps on home page',
    );
  });

  it('includes Install link in the top navigation on every built page', () => {
    const pages = [
      'index.html',
      join('install', 'index.html'),
      join('guides', 'workflow', 'index.html'),
      join('guides', 'paseo', 'index.html'),
      join('guides', 'bash-guard', 'index.html'),
      join('guides', 'reference', 'index.html'),
    ];

    for (const relPath of pages) {
      const fullPath = join(distDir, relPath);
      assert.equal(existsSync(fullPath), true, `Expected ${relPath} to exist`);
      const html = readFileSync(fullPath, 'utf8');
      const headerMatch = html.match(/<header[\s\S]*?<\/header>/i);
      assert.ok(headerMatch, `Expected <header> in ${relPath}`);
      assert.match(
        headerMatch[0],
        /<a\b[^>]*href="\/install\/"[^>]*>\s*Install\s*<\/a>/i,
        `Expected Install link in header of ${relPath}`,
      );
    }
  });

  it('renders hand-written guides from docs/ in the sidebar without copying them into site/', () => {
    const guides = [
      { slug: 'workflow', title: 'The GitHub Issues workflow' },
      { slug: 'paseo', title: 'Paseo with Claude Code and the Antigravity CLI' },
      { slug: 'bash-guard', title: 'bash-guard.js' },
      { slug: 'reference', title: 'Reference' },
    ];

    const indexHtml = readFileSync(join(distDir, 'index.html'), 'utf8');

    for (const guide of guides) {
      const copiedInSite = join(siteDir, 'src', 'content', 'docs', 'guides', `${guide.slug}.md`);
      assert.equal(
        existsSync(copiedInSite),
        false,
        `Guide ${guide.slug}.md must not be copied into site/`,
      );

      const builtPath = join(distDir, 'guides', guide.slug, 'index.html');
      assert.equal(existsSync(builtPath), true, `Expected ${builtPath} to be built`);
      const builtHtml = readFileSync(builtPath, 'utf8');
      assert.ok(
        builtHtml.includes(guide.title),
        `Expected built guide ${guide.slug} to contain title "${guide.title}"`,
      );
      assert.match(
        indexHtml,
        new RegExp(`href="/guides/${guide.slug}/"`, 'i'),
        `Expected sidebar link to /guides/${guide.slug}/`,
      );
    }
  });
});
