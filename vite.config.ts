import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'path';

// Vite config tuned for static export + WGSL shader imports.
export default defineConfig({
  plugins: [svelte()],
  resolve: {
    alias: {
      src: path.resolve(__dirname, 'src')
    }
  },
  assetsInclude: ['**/*.wgsl']
});
