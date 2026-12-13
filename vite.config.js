import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import fs from 'node:fs';
import path from 'node:path';
import { WORK, SITE } from './src/config.js';

/**
 * Emit static HTML entry files for every portfolio route so direct navigation
 * and browser refreshes return HTTP 200 on static hosts (including GitHub Pages subpaths).
 */
function emitStaticRoutes() {
  return {
    name: 'emit-static-routes',
    closeBundle() {
      const distDir = resolve(import.meta.dirname, 'dist');
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) return;
      const baseHtml = fs.readFileSync(indexFile, 'utf8');

      const writeRoute = (subPath, title, desc) => {
        const targetDir = path.join(distDir, subPath);
        fs.mkdirSync(targetDir, { recursive: true });
        let html = baseHtml
          .replace(/<link rel="preload" as="image"[^>]*>\s*/g, '')
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
          .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${desc.replace(/"/g, '&quot;')}$2`);
        fs.writeFileSync(path.join(targetDir, 'index.html'), html);
      };

      writeRoute('selected-work', 'Selected work · Jeremy Bareh', 'Four interactive project stories from Jeremy Bareh.');
      writeRoute('work', `All Work · ${SITE.name} Bareh`, 'Websites, online stores, portfolios and apps built for small businesses.');
      writeRoute('contact', `Contact · ${SITE.name} Bareh`, 'Start a project or book a call with Jeremy Bareh.');
      for (const w of WORK) {
        writeRoute(
          path.join('work', w.repo),
          `${w.title} · ${SITE.name} Bareh`,
          w.summary || `${w.title} — ${w.kind}`
        );
      }
      fs.writeFileSync(path.join(distDir, '404.html'), baseHtml);
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
      },
    },
  },
  plugins: [emitStaticRoutes()],
});
