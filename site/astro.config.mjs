import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { cpSync, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSkillSidebar } from './src/lib/skill-sidebar.mjs';

const skillPagesDir = fileURLToPath(new URL('./src/content/docs/skills', import.meta.url));
const docsAssetsDir = fileURLToPath(new URL('../docs/assets', import.meta.url));

const ASSET_MIME_TYPES = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

function docsAssetsIntegration() {
  return {
    name: 'docs-assets',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use('/assets', (req, res, next) => {
          const relPath = (req.url ?? '').split('?')[0].replace(/^\/+/, '');
          const filePath = resolve(docsAssetsDir, relPath);
          if (!filePath.startsWith(docsAssetsDir) || !existsSync(filePath) || !statSync(filePath).isFile()) {
            return next();
          }
          const mime = ASSET_MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
          res.setHeader('Content-Type', mime);
          res.end(readFileSync(filePath));
        });
      },
      'astro:build:done': ({ dir }) => {
        if (existsSync(docsAssetsDir)) {
          cpSync(docsAssetsDir, join(fileURLToPath(dir), 'assets'), { recursive: true });
        }
      },
    },
  };
}

export default defineConfig({
  site: 'https://docs.veqzo.dev',
  integrations: [
    docsAssetsIntegration(),
    starlight({
      title: 'signalbox',
      description:
        'Run Claude Code and agy as one team. Specs and tickets in GitHub Issues, parallel workers in Paseo, guards in every agent.',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/veqzo/signalbox',
        },
      ],
      components: {
        Header: './src/components/Header.astro',
        MarkdownContent: './src/components/MarkdownContent.astro',
      },
      sidebar: [
        { label: 'Install', link: '/install/' },
        ...buildSkillSidebar(skillPagesDir),
        {
          label: 'Guides',
          items: [
            { label: 'Workflow', slug: 'guides/workflow' },
            { label: 'Paseo', slug: 'guides/paseo' },
            { label: 'Bash Guard', slug: 'guides/bash-guard' },
            { label: 'Reference', slug: 'guides/reference' },
          ],
        },
      ],
    }),
  ],
});
