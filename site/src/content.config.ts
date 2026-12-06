import { fileURLToPath } from 'node:url';
import { defineCollection } from 'astro:content';
import { docsSchema } from '@astrojs/starlight/schema';
import { signalboxDocsLoader } from './loaders/repo-guides.mjs';

const docsDir = fileURLToPath(new URL('../../docs', import.meta.url));

export const collections = {
  docs: defineCollection({
    loader: signalboxDocsLoader({ docsDir }),
    schema: docsSchema(),
  }),
};
