import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { listShippedSkills } from '../src/lib/skill-parity.mjs';
import { buildSkillSidebar } from '../src/lib/skill-sidebar.mjs';
import { loadThirdPartyCredits, loadUpstreamMap } from '../src/lib/upstream-skills.mjs';

const testsDir = dirname(fileURLToPath(import.meta.url));
const siteDir = resolve(testsDir, '..');
const repoRoot = resolve(siteDir, '..');
const distDir = join(siteDir, 'dist');
const skillsDir = join(repoRoot, 'plugin', 'skills');
const skillPagesDir = join(siteDir, 'src', 'content', 'docs', 'skills');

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

  it('builds a Skill page with fact box and stub sections for every shipped skill', () => {
    const shippedSkills = listShippedSkills(skillsDir);
    assert.equal(shippedSkills.length, 26, 'Expected 26 shipped skills in plugin/skills/');

    for (const skill of shippedSkills) {
      const builtPath = join(distDir, 'skills', skill, 'index.html');
      assert.equal(existsSync(builtPath), true, `Expected built skill page at ${builtPath}`);

      const html = readFileSync(builtPath, 'utf8');
      assert.match(html, /class="skill-fact-box[^"]*"/, `Expected fact box on ${skill}`);
      for (const heading of ['What it does', 'When to use it', 'Where it fits', 'Why it is in my setup']) {
        assert.ok(html.includes(heading), `Expected "${heading}" section on ${skill}`);
      }
    }
  });

  it('renders Source and patch section only on upstream skill pages', () => {
    const shippedSkills = listShippedSkills(skillsDir);
    const upstreamMap = loadUpstreamMap(skillsDir);
    const ownSkills = new Set(['ship', 'release', 'worktree-setup', 'open-source']);

    for (const skill of shippedSkills) {
      const builtPath = join(distDir, 'skills', skill, 'index.html');
      const html = readFileSync(builtPath, 'utf8');

      if (ownSkills.has(skill)) {
        assert.doesNotMatch(
          html,
          /Source and patch/,
          `Expected no Source and patch section on own skill ${skill}`,
        );
      } else {
        const info = upstreamMap.get(skill);
        assert.ok(info, `Expected ${skill} in upstream map`);
        assert.match(
          html,
          /<h2[^>]*>Source and patch<\/h2>/,
          `Expected Source and patch heading on upstream skill ${skill}`,
        );
        assert.ok(html.includes(info.repo), `Expected repo ${info.repo} on ${skill}`);
        assert.ok(
          html.includes(info.commit.slice(0, 7)),
          `Expected commit ${info.commit.slice(0, 7)} on ${skill}`,
        );
        assert.match(
          html,
          /Unpatched|Local patch:|Local changes/,
          `Expected patch status on ${skill}`,
        );
      }
    }
  });

  it('renders Credits block at the end of the home page listing every third-party source', () => {
    const html = readFileSync(join(distDir, 'index.html'), 'utf8');
    const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
    assert.ok(mainMatch, 'Expected <main> element in index.html');
    const mainHtml = mainMatch[0];

    const guidesIdx = mainHtml.indexOf('Guides');
    const creditsIdx = mainHtml.indexOf('Credits');
    assert.ok(creditsIdx !== -1, 'Expected Credits section on home page');
    assert.ok(creditsIdx > guidesIdx, 'Expected Credits section after existing content');

    const credits = loadThirdPartyCredits(repoRoot);
    assert.ok(credits.length >= 5, 'Expected at least 5 credited sources');
    for (const credit of credits) {
      assert.ok(mainHtml.includes(credit.url), `Expected link ${credit.url} in home page credits`);
    }
  });

  it('orders sidebar groups as Shape, Plan, Build, Review and ship, Toolbox, then Guides', () => {
    const indexHtml = readFileSync(join(distDir, 'index.html'), 'utf8');
    const sidebarMatch = indexHtml.match(/<nav\b[^>]*aria-label="Main"[\s\S]*?<\/nav>/i);
    assert.ok(sidebarMatch, 'Expected Main sidebar <nav> in index.html');
    const sidebarHtml = sidebarMatch[0];

    const groups = ['Shape', 'Plan', 'Build', 'Review and ship', 'Toolbox', 'Guides'];
    let lastIndex = -1;
    for (const label of groups) {
      const idx = sidebarHtml.indexOf(label);
      assert.ok(idx !== -1, `Expected sidebar group "${label}"`);
      assert.ok(idx > lastIndex, `Expected sidebar group "${label}" to appear after previous group`);
      lastIndex = idx;
    }
  });

  it('generates dist/llms.txt listing every page and skill with a one-line summary', () => {
    const llmsPath = join(distDir, 'llms.txt');
    assert.equal(existsSync(llmsPath), true, 'Expected site/dist/llms.txt to exist');

    const content = readFileSync(llmsPath, 'utf8');
    assert.match(content, /^# signalbox\b/m, 'Expected # signalbox heading in llms.txt');

    const shippedSkills = listShippedSkills(skillsDir);
    const expectedPaths = [
      '/',
      '/install/',
      '/guides/workflow/',
      '/guides/paseo/',
      '/guides/bash-guard/',
      '/guides/reference/',
      ...shippedSkills.map((skill) => `/skills/${skill}/`),
    ];

    const lines = content.split(/\r?\n/);
    for (const pagePath of expectedPaths) {
      const escaped = pagePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const linePattern = new RegExp(`^- \\[[^\\]]+\\]\\(https://docs\\.veqzo\\.dev${escaped}\\): \\S.+`);
      const matchingLine = lines.find((line) => linePattern.test(line));
      assert.ok(
        matchingLine,
        `Expected llms.txt to contain a "- [Title](https://docs.veqzo.dev${pagePath}): <summary>" line`,
      );
    }
  });

  it('renders workflow diagram after install with ordered phase links to each group first page and a text alternative', () => {
    const html = readFileSync(join(distDir, 'index.html'), 'utf8');
    const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
    assert.ok(mainMatch, 'Expected <main> element in index.html');
    const mainHtml = mainMatch[0];

    const diagramMatch = mainHtml.match(
      /<section\b[^>]*class="[^"]*workflow-diagram[^"]*"[^>]*>[\s\S]*?<\/section>/i,
    );
    assert.ok(diagramMatch, 'Expected workflow-diagram section on home page');
    const diagramHtml = diagramMatch[0];

    assert.match(
      diagramHtml,
      /\baria-label="[^"]+"/i,
      'Expected workflow diagram to have a text alternative via aria-label',
    );

    const installEndIdx = mainHtml.indexOf('See the full');
    const diagramIdx = mainHtml.indexOf(diagramHtml);
    const guidesIdx = mainHtml.indexOf('Guides');
    assert.ok(installEndIdx !== -1, 'Expected install section on home page');
    assert.ok(diagramIdx > installEndIdx, 'Expected workflow diagram after install steps');
    assert.ok(diagramIdx < guidesIdx, 'Expected workflow diagram before Guides');

    const olMatch = diagramHtml.match(/<ol\b[^>]*>[\s\S]*?<\/ol>/i);
    assert.ok(olMatch, 'Expected semantic <ol> inside workflow diagram');

    const sidebar = buildSkillSidebar(skillPagesDir);
    const phaseLabels = ['Shape', 'Plan', 'Build', 'Review and ship'];
    const links = [...olMatch[0].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
    assert.equal(links.length, 4, 'Expected 4 phase links in workflow diagram');

    phaseLabels.forEach((label, index) => {
      const group = sidebar.find((entry) => entry.label === label);
      assert.ok(group && group.items.length > 0, `Expected sidebar group "${label}" to have at least one page`);
      const expectedHref = `/${group.items[0].slug}/`;
      assert.equal(links[index][1], expectedHref, `Expected ${label} phase to link to ${expectedHref}`);
      assert.equal(links[index][2].trim(), label, `Expected phase ${index + 1} label to be "${label}"`);
    });
  });

  it('includes every local image referenced by a built guide page in dist', () => {
    const guideSlugs = ['workflow', 'paseo', 'bash-guard', 'reference'];
    let checkedImages = 0;

    for (const slug of guideSlugs) {
      const guideHtmlPath = join(distDir, 'guides', slug, 'index.html');
      const html = readFileSync(guideHtmlPath, 'utf8');
      const imgSrcMatches = [...html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)];

      for (const match of imgSrcMatches) {
        const src = match[1];
        if (/^(https?:|data:|\/\/)/i.test(src)) continue;

        checkedImages += 1;
        const resolved = src.startsWith('/')
          ? join(distDir, src.slice(1))
          : resolve(dirname(guideHtmlPath), src);
        assert.equal(
          existsSync(resolved),
          true,
          `Expected image "${src}" referenced in /guides/${slug}/ to exist at ${resolved}`,
        );
      }
    }

    assert.ok(checkedImages > 0, 'Expected at least one local image in built guide pages');
  });

  it('links patch files on GitHub and lists changed file counts on patched skill pages', () => {
    const patchedSkills = [
      'codebase-design',
      'implement',
      'implement-spec',
      'review',
      'setup-matt-pocock-skills',
    ];

    for (const skill of patchedSkills) {
      const html = readFileSync(join(distDir, 'skills', skill, 'index.html'), 'utf8');
      const expectedHref = `https://github.com/veqzo/signalbox/blob/main/plugin/skills/_patches/${skill}.patch`;
      assert.ok(html.includes(expectedHref), `Expected ${skill} page to link ${expectedHref}`);
      assert.match(html, /\+\d+\/-\d+/, `Expected ${skill} page to show +added/-removed counts`);
    }
  });
});
