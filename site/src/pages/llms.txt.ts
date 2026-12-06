import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { fileURLToPath } from 'node:url';
import { generateLlmsTxt } from '../lib/llms.mjs';

const skillsDir = fileURLToPath(new URL('../../../plugin/skills', import.meta.url));

export const GET: APIRoute = async ({ site }) => {
  const entries = await getCollection('docs');
  const siteUrl = site ? site.toString().replace(/\/$/, '') : 'https://docs.veqzo.dev';
  const body = generateLlmsTxt(entries, { siteUrl, skillsDir });

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
