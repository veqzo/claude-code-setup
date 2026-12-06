import { cpSync, existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ASSET_MIME_TYPES = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

/**
 * Map a request URL below `/assets` to a file path inside `baseDir`.
 * Returns null when the path is malformed or leaves `baseDir`.
 */
export function resolveDocsAsset(baseDir, url) {
  let relPath;
  try {
    relPath = decodeURIComponent(String(url ?? '').split('?')[0]).replace(/^\/+/, '');
  } catch {
    return null;
  }
  const filePath = resolve(baseDir, relPath);
  const fromBase = relative(baseDir, filePath);
  if (!fromBase || fromBase === '..' || fromBase.startsWith(`..${sep}`) || isAbsolute(fromBase)) return null;
  return filePath;
}

/**
 * Serve the repo's `docs/assets/` folder at `/assets/` in `astro dev`,
 * and copy it into the build output, so guide images work in both.
 */
export function docsAssetsIntegration({ docsAssetsDir }) {
  return {
    name: 'docs-assets',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use('/assets', async (req, res, next) => {
          const filePath = resolveDocsAsset(docsAssetsDir, req.url);
          if (!filePath) return next();
          try {
            if (!(await stat(filePath)).isFile()) return next();
            const body = await readFile(filePath);
            res.setHeader('Content-Type', ASSET_MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream');
            res.end(body);
          } catch (error) {
            if (error.code === 'ENOENT') return next();
            next(error);
          }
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
