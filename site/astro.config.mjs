import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { fileURLToPath } from 'node:url';
import { docsAssetsIntegration } from './src/integrations/docs-assets.mjs';
import { buildSkillSidebar } from './src/lib/skill-sidebar.mjs';

const skillPagesDir = fileURLToPath(new URL('./src/content/docs/skills', import.meta.url));
const docsAssetsDir = fileURLToPath(new URL('../docs/assets', import.meta.url));

export default defineConfig({
  site: 'https://docs.veqzo.dev',
  integrations: [
    docsAssetsIntegration({ docsAssetsDir }),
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
