import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root,
  resolve: {
    // Game data lives in /content and is bundled at build time (college-info.json is never exposed).
    alias: { '@content': resolve(root, '../content') },
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true, // GitHub Codespaces serves the dev server on a forwarded *.app.github.dev host
    fs: { allow: [resolve(root, '..')] },
    proxy: {
      '/api': 'http://localhost:3000',
      '/health': 'http://localhost:3000',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        preview: resolve(root, 'assets.html'),
      },
    },
  },
});
