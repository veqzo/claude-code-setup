import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { TAGLINE, TAGLINE_PITCH, TAGLINE_ROLE } from '../src/lib/tagline.mjs';

const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
const homePage = readFileSync(new URL('../src/content/docs/index.mdx', import.meta.url), 'utf8');

describe('tagline', () => {
  it('joins the role and the pitch into one tagline', () => {
    assert.equal(TAGLINE, `${TAGLINE_ROLE} ${TAGLINE_PITCH}`);
  });

  it('is the same in README.md as on the Docs site', () => {
    assert.ok(readme.includes(TAGLINE_ROLE), `README.md must contain the tagline role: ${TAGLINE_ROLE}`);
    assert.ok(readme.includes(TAGLINE_PITCH), `README.md must contain the tagline pitch: ${TAGLINE_PITCH}`);
  });

  it('is the description of the home page', () => {
    assert.ok(homePage.includes(TAGLINE), `index.mdx description must contain the tagline: ${TAGLINE}`);
  });
});
