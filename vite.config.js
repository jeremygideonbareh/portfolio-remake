import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import fs from 'node:fs';
import path from 'node:path';
import { WORK, SITE } from './src/config.js';
import {
  getRouteSeo,
  renderStaticSemanticBody,
  escapeHtml,
} from './src/seo.js';

function replaceAttr(html, regex, nextVal) {
  return html.replace(regex, (_, open, close) => `${open}${escapeHtml(nextVal)}${close}`);
}

function xmlEscape(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Emit SEO-complete static HTML entry files for every portfolio route so direct navigation,
 * Googlebot first-wave crawling, AI search crawlers, and social scrapers receive HTTP 200
 * with unique titles, descriptions, canonicals, Open Graph/Twitter cards, JSON-LD @graph,
 * and semantic pre-rendered body copy — plus an image-enriched sitemap.xml.
 */
function emitStaticRoutes(basePath) {
  return {
    name: 'emit-static-routes',
    closeBundle() {
      const distDir = resolve(import.meta.dirname, 'dist');
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) return;
      const baseHtml = fs.readFileSync(indexFile, 'utf8');
      const gscToken = (process.env.VITE_GSC_VERIFICATION || SITE.googleSiteVerification || '').trim();
      const today = new Date().toISOString().slice(0, 10);

      const renderHtml = (routeName, params = {}, { stripPreloads = false } = {}) => {
        const seo = getRouteSeo(routeName, params);
        let html = baseHtml;
        if (stripPreloads) {
          html = html.replace(/<link rel="preload" as="image"[^>]*>\s*/g, '');
        }
        html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(seo.title)}</title>`);
        html = replaceAttr(html, /(<meta\s+name="description"\s+content=")[^"]*(")/, seo.description);
        html = replaceAttr(html, /(<meta\s+name="robots"\s+content=")[^"]*(")/, seo.robots);
        html = replaceAttr(html, /(<link\s+rel="canonical"\s+href=")[^"]*(")/, seo.canonical);
        html = replaceAttr(html, /(<meta\s+property="og:type"\s+content=")[^"]*(")/, seo.ogType);
        html = replaceAttr(html, /(<meta\s+property="og:title"\s+content=")[^"]*(")/, seo.title);
        html = replaceAttr(html, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, seo.description);
        html = replaceAttr(html, /(<meta\s+property="og:url"\s+content=")[^"]*(")/, seo.canonical);
        html = replaceAttr(html, /(<meta\s+property="og:image"\s+content=")[^"]*(")/, seo.ogImage);
        html = replaceAttr(html, /(<meta\s+property="og:image:alt"\s+content=")[^"]*(")/, seo.ogImageAlt);
        html = replaceAttr(html, /(<meta\s+name="twitter:title"\s+content=")[^"]*(")/, seo.title);
        html = replaceAttr(html, /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, seo.description);
        html = replaceAttr(html, /(<meta\s+name="twitter:image"\s+content=")[^"]*(")/, seo.ogImage);
        html = replaceAttr(html, /(<meta\s+name="twitter:image:alt"\s+content=")[^"]*(")/, seo.ogImageAlt);

        const gscMeta = gscToken
          ? `<meta name="google-site-verification" content="${escapeHtml(gscToken)}" />\n  `
          : '';
        const jsonLdTag = `<script id="jb-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c')}</script>`;
        html = html.replace('<!-- SEO_HEAD_SLOT -->', () => `${gscMeta}${jsonLdTag}`);

        const bodyHtml = routeName === '404'
          ? ''
          : renderStaticSemanticBody(routeName, params, basePath);
        html = html.replace('<!-- SEO_BODY_SLOT -->', () => bodyHtml);
        return { html, seo };
      };

      const sitemapEntries = [];
      const addSitemap = (seo, priority, changefreq) => {
        sitemapEntries.push({
          loc: seo.canonical,
          lastmod: today,
          changefreq,
          priority,
          image: seo.ogImage,
          imageTitle: seo.ogImageAlt,
        });
      };

      // 1. Home (/)
      const home = renderHtml('home', {}, { stripPreloads: false });
      fs.writeFileSync(indexFile, home.html);
      addSitemap(home.seo, '1.0', 'weekly');

      // 2. Core top-level routes
      const coreRoutes = [
        ['work', 'work', '0.9', 'weekly'],
        ['selected-work', 'highlights', '0.85', 'monthly'],
        ['contact', 'contact', '0.85', 'monthly'],
      ];
      for (const [subPath, routeName, priority, changefreq] of coreRoutes) {
        const targetDir = path.join(distDir, subPath);
        fs.mkdirSync(targetDir, { recursive: true });
        const out = renderHtml(routeName, {}, { stripPreloads: true });
        fs.writeFileSync(path.join(targetDir, 'index.html'), out.html);
        addSitemap(out.seo, priority, changefreq);
      }

      // 3. All 59 individual project showcase pages (/work/<repo>/)
      for (const w of WORK) {
        const targetDir = path.join(distDir, 'work', w.repo);
        fs.mkdirSync(targetDir, { recursive: true });
        const out = renderHtml('project', { slug: w.repo }, { stripPreloads: true });
        fs.writeFileSync(path.join(targetDir, 'index.html'), out.html);
        addSitemap(out.seo, w.featured ? '0.8' : '0.7', 'monthly');
      }

      // 4. 404.html (SPA fallback, marked noindex so missing URLs never pollute search index)
      const notFound = renderHtml('404', {}, { stripPreloads: true });
      fs.writeFileSync(path.join(distDir, '404.html'), notFound.html);

      // 5. Image-enriched XML Sitemap (dist/sitemap.xml)
      const sitemapXml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
        ...sitemapEntries.map((e) => [
          '  <url>',
          `    <loc>${xmlEscape(e.loc)}</loc>`,
          `    <lastmod>${e.lastmod}</lastmod>`,
          `    <changefreq>${e.changefreq}</changefreq>`,
          `    <priority>${e.priority}</priority>`,
          e.image ? `    <image:image><image:loc>${xmlEscape(e.image)}</image:loc><image:title>${xmlEscape(e.imageTitle)}</image:title></image:image>` : '',
          '  </url>',
        ].filter(Boolean).join('\n')),
        '</urlset>',
        '',
      ].join('\n');
      fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml);
    },
  };
}

const basePath = process.env.VITE_BASE || '/';

export default defineConfig({
  base: basePath,
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
      },
    },
  },
  plugins: [emitStaticRoutes(basePath)],
});
