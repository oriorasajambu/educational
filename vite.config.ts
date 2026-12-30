import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages serves the site from a folder named after the repository.
  base: '/educational/',
  plugins: [tailwindcss()],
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
