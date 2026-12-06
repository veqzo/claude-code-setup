import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { docsLoader } from '@astrojs/starlight/loaders';
import { parseGuideMarkdown } from './guide-parser.mjs';

export { parseGuideMarkdown };

/**
 * Astro content loader that loads Starlight's local docs (`site/src/content/docs`)
 * plus the hand-written guides from the repository's `docs/*.md` folder.
 */
export function signalboxDocsLoader({ docsDir }) {
  const baseLoader = docsLoader();

  return {
    name: 'signalbox-docs-loader',
    async load(context) {
      await baseLoader.load(context);

      const resolvedDocsDir = resolve(docsDir);
      const entries = readdirSync(resolvedDocsDir, { withFileTypes: true });
      const processor = await createMarkdownProcessor(context.config.markdown);

      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.md')) continue;

        const slug = basename(entry.name, '.md');
        const id = `guides/${slug}`;
        const filePath = join(resolvedDocsDir, entry.name);
        const raw = readFileSync(filePath, 'utf8');
        const { title, body } = parseGuideMarkdown(raw, slug);

        const data = await context.parseData({
          id,
          data: { title },
          filePath,
        });
        const { code, metadata } = await processor.render(body, {
          fileURL: pathToFileURL(filePath),
        });

        context.store.set({
          id,
          data,
          body,
          rendered: { html: code, metadata },
          filePath,
        });
      }
    },
  };
}
