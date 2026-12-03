import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// `base` is relative so the build works on GitHub Pages and on planetcolonizer.com alike.
export default defineConfig({
  base: './',
  plugins: [svelte()],
  // three.js is most of the bundle (~180 kB gzipped in total), which is fine for a game.
  build: { chunkSizeWarningLimit: 800 },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Some tests run minutes of game time; slow laptops and CI runners went past the 5 s default (02.12).
    testTimeout: 30_000,
  },
});
