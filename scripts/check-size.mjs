// Fails when the repository payload (excluding node_modules, .git, dist) grows past the limit.
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIMIT_BYTES = 8 * 1024 * 1024; // hackathon limit is 10 MB; keep headroom
const SKIP = new Set(['node_modules', '.git', 'dist', 'coverage', '.vite']);
const root = fileURLToPath(new URL('..', import.meta.url));

function walk(dir) {
  let total = 0;
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    total += st.isDirectory() ? walk(full) : st.size;
  }
  return total;
}

const total = walk(root);
const mb = (total / 1024 / 1024).toFixed(2);
console.log(
  `Repo payload: ${mb} MB (limit ${(LIMIT_BYTES / 1024 / 1024).toFixed(0)} MB) at ${relative(process.cwd(), root) || '.'}`,
);
if (total > LIMIT_BYTES) {
  console.error('Repository is too large. Remove big assets or generated files.');
  process.exit(1);
}
