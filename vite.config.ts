import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { offline } from './tools/offline.ts';

/** What the finished page may load: only its own files. The development server needs more. */
const RULES = [
  "default-src 'self'",
  "img-src 'self' data:",
  "media-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');
const onlyOwnFiles: Plugin = {
  name: 'only-own-files',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: RULES },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig({
  // GitHub Pages serves the site from a folder named after the repository.
  base: '/educational/',
  plugins: [tailwindcss(), onlyOwnFiles, offline('src/core/offline/worker.ts')],
  build: {
    // The oldest browsers Tailwind CSS 4 supports.
    target: ['chrome111', 'safari16.4', 'firefox128'],
  },
  test: {
    environment: 'jsdom',
    include: ['{src,tools}/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
});
