import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { docsLoader } from '@astrojs/starlight/loaders';
import { siteRelativePath } from '../lib/site-path.mjs';
import { assertSkillParity } from '../lib/skill-parity.mjs';
import { validateSkillEntry } from '../lib/skill-schema.mjs';
import { parseGuideMarkdown } from './guide-parser.mjs';

export { parseGuideMarkdown };

/**
 * Astro content loader that loads Starlight's local docs (`site/src/content/docs`),
 * validates Skill page parity and frontmatter, and loads the hand-written guides
 * from the repository's `docs/*.md` folder.
 */
export function signalboxDocsLoader({ docsDir, skillsDir, skillPagesDir }) {
  const baseLoader = docsLoader();

  return {
    name: 'signalbox-docs-loader',
    async load(context) {
      if (skillsDir && skillPagesDir) {
        assertSkillParity({ skillsDir, skillPagesDir });
      }

      await baseLoader.load(context);

      for (const [id, entry] of context.store.entries()) {
        validateSkillEntry(id, entry.data);
      }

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
          filePath: siteRelativePath(filePath, context.config.root),
        });
      }
    },
  };
}
