import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Repository root (this file lives in shared/test). */
export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

export function readJson(relativePath: string): unknown {
  return JSON.parse(readFileSync(join(ROOT, relativePath), 'utf8'));
}

export function readText(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), 'utf8');
}

/** All files under a directory (relative paths, forward slashes). Empty when the directory is missing. */
export function listFiles(relativeDir: string): string[] {
  const base = join(ROOT, relativeDir);
  if (!existsSync(base)) return [];
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else
        out.push(
          full
            .slice(base.length + 1)
            .split('\\')
            .join('/'),
        );
    }
  };
  walk(base);
  return out;
}
