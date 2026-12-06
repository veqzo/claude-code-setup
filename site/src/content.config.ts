import { fileURLToPath } from 'node:url';
import { defineCollection } from 'astro:content';
import { docsSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';
import { optionalSkillFields } from './lib/skill-schema.mjs';
import { signalboxDocsLoader } from './loaders/repo-guides.mjs';

const docsDir = fileURLToPath(new URL('../../docs', import.meta.url));
const skillsDir = fileURLToPath(new URL('../../plugin/skills', import.meta.url));
const skillPagesDir = fileURLToPath(new URL('./content/docs/skills', import.meta.url));

export const collections = {
  docs: defineCollection({
    loader: signalboxDocsLoader({ docsDir, skillsDir, skillPagesDir }),
    schema: docsSchema({
      extend: z.object(optionalSkillFields),
    }),
  }),
};
