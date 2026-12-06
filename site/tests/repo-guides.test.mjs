import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseGuideMarkdown } from '../src/loaders/guide-parser.mjs';

describe('parseGuideMarkdown', () => {
  it('extracts title from first H1 heading and strips it from body', () => {
    const raw = '# My Guide\r\n\r\nFirst paragraph.\r\n';
    const { title, body } = parseGuideMarkdown(raw, 'my-guide');

    assert.equal(title, 'My Guide');
    assert.equal(body, 'First paragraph.\n');
  });

  it('falls back to slug when no H1 heading is present', () => {
    const raw = 'Just a paragraph.\n';
    const { title, body } = parseGuideMarkdown(raw, 'fallback-slug');

    assert.equal(title, 'fallback-slug');
    assert.equal(body, 'Just a paragraph.\n');
  });

  it('rewrites relative guide, install, readme, and repo links', () => {
    const raw = [
      '# Workflow',
      '',
      'See [paseo](paseo.md#presets), [install](../INSTALL.md), [readme](../README.md), and [skills](../plugin/skills).',
    ].join('\n');

    const { body } = parseGuideMarkdown(raw, 'workflow');

    assert.match(body, /\[paseo\]\(\/guides\/paseo\/#presets\)/);
    assert.match(body, /\[install\]\(\/install\/\)/);
    assert.match(body, /\[readme\]\(https:\/\/github\.com\/veqzo\/signalbox#readme\)/);
    assert.match(body, /\[skills\]\(https:\/\/github\.com\/veqzo\/signalbox\/tree\/main\/plugin\/skills\)/);
  });

  it('rewrites relative assets/ references in HTML img src and Markdown image syntax', () => {
    const raw = [
      '# Bash Guard',
      '',
      '<img src="assets/guard-demo.svg" alt="demo">',
      '![track](assets/track-panel.svg)',
    ].join('\n');

    const { body } = parseGuideMarkdown(raw, 'bash-guard');

    assert.match(body, /src="\/assets\/guard-demo\.svg"/);
    assert.match(body, /!\[track\]\(\/assets\/track-panel\.svg\)/);
  });
});
