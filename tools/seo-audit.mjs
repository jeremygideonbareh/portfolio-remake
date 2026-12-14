// Automated Technical SEO & Concept-Transparency Audit for dist/
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WORK, FAQS } from '../src/config.js';
import { SITE_ORIGIN } from '../src/seo.js';

const distDir = path.resolve(import.meta.dirname, '..', 'dist');

const routes = [
  { file: 'index.html', url: `${SITE_ORIGIN}/`, kind: 'home' },
  { file: 'work/index.html', url: `${SITE_ORIGIN}/work/`, kind: 'work' },
  { file: 'selected-work/index.html', url: `${SITE_ORIGIN}/selected-work/`, kind: 'highlights' },
  { file: 'contact/index.html', url: `${SITE_ORIGIN}/contact/`, kind: 'contact' },
  ...WORK.map((w) => ({
    file: path.join('work', w.repo, 'index.html'),
    url: `${SITE_ORIGIN}/work/${w.repo}/`,
    kind: 'project',
    work: w,
  })),
];

const seenTitles = new Set();
const seenDescs = new Set();

for (const r of routes) {
  const fullPath = path.join(distDir, r.file);
  assert.ok(fs.existsSync(fullPath), `Missing static HTML for ${r.file}`);
  const html = fs.readFileSync(fullPath, 'utf8');

  // Must not leave placeholder comments behind
  assert.ok(!html.includes('SEO_HEAD_SLOT'), `${r.file} still contains SEO_HEAD_SLOT`);
  assert.ok(!html.includes('SEO_BODY_SLOT'), `${r.file} still contains SEO_BODY_SLOT`);

  // No broken relative ./ links on nested routes
  assert.ok(!html.includes('href="./'), `${r.file} contains unsafe relative href="./`);

  // Unique Title & Description
  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  assert.ok(titleMatch, `${r.file} missing <title>`);
  const title = titleMatch[1];
  assert.ok(title.length >= 20 && title.length <= 75, `${r.file} title length ${title.length}: ${title}`);
  assert.ok(!seenTitles.has(title), `Duplicate title "${title}" on ${r.file}`);
  seenTitles.add(title);

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/);
  assert.ok(descMatch, `${r.file} missing meta description`);
  const desc = descMatch[1];
  assert.ok(desc.length >= 70 && desc.length <= 170, `${r.file} description length ${desc.length}: ${desc}`);
  assert.ok(!seenDescs.has(desc), `Duplicate description on ${r.file}`);
  seenDescs.add(desc);

  // Canonical matches exact route URL
  const canonMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/);
  assert.ok(canonMatch && canonMatch[1] === r.url, `${r.file} canonical mismatch: got ${canonMatch?.[1]}, expected ${r.url}`);

  // Robots indexable
  assert.ok(html.includes('name="robots" content="index, follow'), `${r.file} missing indexable robots meta`);

  // Open Graph + Twitter completeness
  for (const tag of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
    assert.ok(html.includes(tag), `${r.file} missing ${tag}`);
  }

  // Single H1 inside static pre-rendered <main>
  const h1s = html.match(/<h1[\s>]/g) || [];
  assert.equal(h1s.length, 1, `${r.file} expected exactly 1 static <h1>, got ${h1s.length}`);

  // Valid JSON-LD @graph
  const ldMatch = html.match(/<script id="jb-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, `${r.file} missing JSON-LD script`);
  const ld = JSON.parse(ldMatch[1]);
  assert.equal(ld['@context'], 'https://schema.org');
  assert.ok(Array.isArray(ld['@graph']) && ld['@graph'].length >= 3, `${r.file} JSON-LD @graph too small`);
  const types = new Set(ld['@graph'].map((n) => n['@type']));

  if (r.kind === 'home') {
    for (const req of ['Person', 'ProfessionalService', 'WebSite', 'ProfilePage', 'FAQPage', 'ItemList']) {
      assert.ok(types.has(req), `Home JSON-LD missing ${req}`);
    }
    const faq = ld['@graph'].find((n) => n['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, FAQS.length, 'FAQPage schema count mismatch');
    assert.ok(html.toLowerCase().includes('independent design and development concepts inspired by real businesses'), 'Home static HTML missing concept transparency note');
  } else if (r.kind === 'work') {
    assert.ok(types.has('CollectionPage') && types.has('BreadcrumbList'), 'Work JSON-LD missing CollectionPage/BreadcrumbList');
    assert.ok(html.toLowerCase().includes('independent design and development concepts'), 'Work static HTML missing concept transparency note');
  } else if (r.kind === 'project') {
    assert.ok((types.has('CreativeWork') || types.has('WebApplication')) && types.has('BreadcrumbList'), `${r.file} JSON-LD missing CreativeWork/WebApplication or BreadcrumbList`);
    if (r.work.concept) {
      assert.ok(html.toLowerCase().includes('independent concept study'), `${r.file} missing concept disclaimer`);
    }
  }
}

// 404 must be noindex
const html404 = fs.readFileSync(path.join(distDir, '404.html'), 'utf8');
assert.ok(html404.includes('content="noindex, follow"'), '404.html must be noindex, follow');

// robots.txt
const robots = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
assert.ok(robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`), 'robots.txt missing sitemap URL');

// sitemap.xml
const sitemap = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
for (const r of routes) {
  assert.ok(sitemap.includes(`<loc>${r.url}</loc>`), `sitemap.xml missing ${r.url}`);
}
const urlCount = (sitemap.match(/<url>/g) || []).length;
assert.equal(urlCount, routes.length, `sitemap.xml URL count ${urlCount} != ${routes.length}`);

// webmanifest, llms.txt & PNG icons
assert.ok(fs.existsSync(path.join(distDir, 'site.webmanifest')), 'Missing dist/site.webmanifest');
assert.ok(fs.existsSync(path.join(distDir, 'llms.txt')), 'Missing dist/llms.txt');
assert.ok(fs.existsSync(path.join(distDir, 'images/apple-touch-icon.png')), 'Missing apple-touch-icon.png');
assert.ok(fs.existsSync(path.join(distDir, 'images/icon-192.png')), 'Missing icon-192.png');
assert.ok(fs.existsSync(path.join(distDir, 'images/icon-512.png')), 'Missing icon-512.png');

console.log(`SEO audit passed: ${routes.length} routes, ${urlCount} sitemap URLs, ${seenTitles.size} unique titles/descriptions, JSON-LD @graph & concept transparency verified.`);
