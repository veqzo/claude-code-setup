import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://docs.veqzo.dev',
  integrations: [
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
        {
          label: 'Shape',
          items: [
            { label: 'grill-with-docs', slug: 'skills/grill-with-docs' },
            { label: 'grilling', slug: 'skills/grilling' },
          ],
        },
        {
          label: 'Plan',
          items: [
            { label: 'to-spec', slug: 'skills/to-spec' },
            { label: 'to-tickets', slug: 'skills/to-tickets' },
          ],
        },
        {
          label: 'Build',
          items: [
            { label: 'implement-spec', slug: 'skills/implement-spec' },
            { label: 'implement', slug: 'skills/implement' },
            { label: 'tdd', slug: 'skills/tdd' },
          ],
        },
        {
          label: 'Review and ship',
          items: [
            { label: 'review', slug: 'skills/review' },
            { label: 'pr', slug: 'skills/pr' },
            { label: 'ship', slug: 'skills/ship' },
            { label: 'release', slug: 'skills/release' },
            { label: 'retro', slug: 'skills/retro' },
          ],
        },
        {
          label: 'Toolbox',
          items: [
            { label: 'apple-design', slug: 'skills/apple-design' },
            { label: 'codebase-design', slug: 'skills/codebase-design' },
            { label: 'diagnosing-bugs', slug: 'skills/diagnosing-bugs' },
            { label: 'domain-modeling', slug: 'skills/domain-modeling' },
            { label: 'handoff', slug: 'skills/handoff' },
            { label: 'impeccable', slug: 'skills/impeccable' },
            { label: 'improve-codebase-architecture', slug: 'skills/improve-codebase-architecture' },
            { label: 'open-source', slug: 'skills/open-source' },
            { label: 'prototype', slug: 'skills/prototype' },
            { label: 'research', slug: 'skills/research' },
            { label: 'setup-matt-pocock-skills', slug: 'skills/setup-matt-pocock-skills' },
            { label: 'triage', slug: 'skills/triage' },
            { label: 'worktree-setup', slug: 'skills/worktree-setup' },
            { label: 'writing-for-agents', slug: 'skills/writing-for-agents' },
          ],
        },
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
