import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const astroBin = join(siteDir, 'node_modules', 'astro', 'astro.js');

rmSync(join(siteDir, 'dist'), { recursive: true, force: true });

execFileSync(process.execPath, [astroBin, 'build'], {
  cwd: siteDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    ASTRO_TELEMETRY_DISABLED: '1',
  },
});
