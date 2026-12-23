import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  // Custom domain: '/'. Project page (user.github.io/repo): BASE_PATH=/repo/
  base: process.env.BASE_PATH || '/',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [{
    name: 'github-pages-404', // GitHub Pages serves 404.html for /app, /j/… and /w/…, so make it the app.
    closeBundle() { copyFileSync('dist/index.html', 'dist/404.html'); },
  }],
});
