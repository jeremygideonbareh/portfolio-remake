// Centralized Technical SEO, Open Graph, JSON-LD (@graph) & Static Pre-Render Engine.
// Shared by vite.config.js (build-time static HTML + sitemap) and src/router.js (SPA runtime).
import { SITE, FAQS, CATEGORIES, PAGES_HOST, WORK } from './config.js';

export const SITE_ORIGIN = (SITE.url || 'https://jeremybareh.me').replace(/\/$/, '');
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/images/share.jpg`;

const CATEGORY_MAP = Object.fromEntries(CATEGORIES);
const FEATURED_HIGHLIGHTS = ['pariat-decors', 'the-chicken-wagon', 'novark-ink-tide', 'cuppy-cakes-bakery'];

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateText(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\s-]+$/, '')}…`;
}

function projectImageUrl(p) {
  const alternateViews = new Set(['the-ark-music-shillong', 'ri-and-last', 'robert-junior-patisserie']);
  if (alternateViews.has(p.shot)) return `${SITE_ORIGIN}/images/edition/${p.shot}.webp`;
  return `${SITE_ORIGIN}/images/work/${p.shot}.webp`;
}

function baseGraphNodes() {
  const personId = `${SITE_ORIGIN}/#person`;
  const serviceId = `${SITE_ORIGIN}/#service`;
  const websiteId = `${SITE_ORIGIN}/#website`;

  const person = {
    '@type': 'Person',
    '@id': personId,
    name: SITE.fullName,
    alternateName: 'Jeremy Gideon Bareh',
    url: `${SITE_ORIGIN}/`,
    image: `${SITE_ORIGIN}/images/jeremy-bareh.webp`,
    email: `mailto:${SITE.email}`,
    jobTitle: 'Web Developer & Founder of Novark',
    description:
      'Freelance web developer, creative technologist, and founder of Novark in Shillong, Meghalaya, India. Designs and builds custom websites, online stores, 3D interactive experiences, and web applications for clients across India and worldwide.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Shillong',
      addressRegion: 'Meghalaya',
      postalCode: '793001',
      addressCountry: 'IN',
    },
    worksFor: { '@id': serviceId },
    sameAs: SITE.socials.map(([, href]) => href),
    knowsAbout: [
      'Web Development',
      'Custom Website Design',
      'Frontend Engineering',
      'JavaScript',
      'HTML5',
      'CSS3',
      'Vite',
      'GSAP Animation',
      'Three.js 3D Web Development',
      'E-commerce Development',
      'Shopify Storefronts',
      'Web Applications',
      'Technical SEO',
      'UI/UX Design',
    ],
  };

  const service = {
    '@type': 'ProfessionalService',
    '@id': serviceId,
    name: 'Novark — Web Development by Jeremy Bareh',
    url: `${SITE_ORIGIN}/`,
    sameAs: ['https://novarkstudio.in/'],
    image: DEFAULT_OG_IMAGE,
    email: `mailto:${SITE.email}`,
    founder: { '@id': personId },
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Shillong',
      addressRegion: 'Meghalaya',
      postalCode: '793001',
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 25.57,
      longitude: 91.884,
    },
    areaServed: [
      { '@type': 'City', name: 'Shillong' },
      { '@type': 'AdministrativeArea', name: 'Meghalaya' },
      { '@type': 'Country', name: 'India' },
      { '@type': 'Place', name: 'Worldwide' },
    ],
    serviceType: [
      'Custom Web Development',
      'Small Business Website Design',
      'E-commerce & Online Store Development',
      'Interactive 3D & Motion Websites',
      'Custom Web Application Development',
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Web Development Services',
      itemListElement: [
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Custom Business & Brand Websites',
            description: 'Fast, mobile-first, SEO-ready websites tailored to local businesses, studios, and founders.',
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Online Stores & E-commerce',
            description: 'Custom storefronts, Shopify builds, and WhatsApp/UPI ordering experiences.',
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Interactive 3D & Motion Web Experiences',
            description: 'Three.js, WebGL, and GSAP motion-led websites built for strong Core Web Vitals.',
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Custom Web Applications & Tools',
            description: 'Interactive web apps, dashboards, booking tools, and serverless workflows.',
          },
        },
      ],
    },
  };

  const website = {
    '@type': 'WebSite',
    '@id': websiteId,
    name: 'Jeremy Bareh — Web Developer',
    alternateName: 'jeremybareh.me',
    url: `${SITE_ORIGIN}/`,
    description:
      'Portfolio of web developer Jeremy Bareh, founder of Novark in Shillong, India. Showcasing custom websites, online stores, web apps, and independent business website concepts.',
    inLanguage: 'en',
    publisher: { '@id': personId },
  };

  return { personId, serviceId, websiteId, person, service, website };
}

function breadcrumbNode(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: url,
    })),
  };
}

export function getRouteSeo(routeName, params = {}) {
  const { personId, serviceId, websiteId, person, service, website } = baseGraphNodes();

  if (routeName === '404') {
    return {
      title: 'Page Not Found · Jeremy Bareh',
      description: 'The requested page could not be found on Jeremy Bareh’s web development portfolio.',
      canonical: `${SITE_ORIGIN}/`,
      robots: 'noindex, follow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: 'Jeremy Bareh — Web Developer & Founder of Novark',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [website, person],
      },
    };
  }

  if (routeName === 'work') {
    const canonical = `${SITE_ORIGIN}/work/`;
    const title = `Web Development Portfolio (${WORK.length} Builds) · Jeremy Bareh`;
    const description =
      `Browse ${WORK.length} websites, stores & web apps by web developer Jeremy Bareh — mostly independent concepts inspired by real businesses, plus select live builds.`;
    return {
      title,
      description,
      canonical,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: 'Jeremy Bareh Web Development Portfolio Index',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          website,
          person,
          {
            '@type': 'CollectionPage',
            '@id': `${canonical}#webpage`,
            url: canonical,
            name: title,
            description,
            isPartOf: { '@id': websiteId },
            about: { '@id': personId },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: WORK.length,
              itemListElement: WORK.map((w, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: `${SITE_ORIGIN}/work/${w.repo}/`,
                name: w.title,
                description: w.concept
                  ? `Independent website concept inspired by a real business — ${w.summary || w.line}`
                  : (w.summary || w.line),
                image: projectImageUrl(w),
              })),
            },
          },
          breadcrumbNode([
            ['Home', `${SITE_ORIGIN}/`],
            ['Project Index', canonical],
          ]),
        ],
      },
    };
  }

  if (routeName === 'highlights' || routeName === 'selected-work') {
    const canonical = `${SITE_ORIGIN}/selected-work/`;
    const title = 'Selected Web Design & 3D Case Studies · Jeremy Bareh';
    const description =
      'Four interactive web design and 3D motion case studies by web developer Jeremy Bareh — combining independent business concepts and Novark studio builds.';
    const picks = FEATURED_HIGHLIGHTS.map((id) => WORK.find((w) => w.shot === id)).filter(Boolean);
    return {
      title,
      description,
      canonical,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: 'Selected Web Design & 3D Case Studies by Jeremy Bareh',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          website,
          person,
          {
            '@type': 'CollectionPage',
            '@id': `${canonical}#webpage`,
            url: canonical,
            name: title,
            description,
            isPartOf: { '@id': websiteId },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: picks.length,
              itemListElement: picks.map((w, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: `${SITE_ORIGIN}/work/${w.repo}/`,
                name: w.title,
                image: projectImageUrl(w),
              })),
            },
          },
          breadcrumbNode([
            ['Home', `${SITE_ORIGIN}/`],
            ['Selected Work', canonical],
          ]),
        ],
      },
    };
  }

  if (routeName === 'contact') {
    const canonical = `${SITE_ORIGIN}/contact/`;
    const title = 'Hire a Web Developer · Contact Jeremy Bareh';
    const description =
      'Book a call or send a project brief to Jeremy Bareh, web developer and founder of Novark in Shillong, India. Custom websites, stores & apps worldwide.';
    return {
      title,
      description,
      canonical,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: 'Contact Web Developer Jeremy Bareh',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          website,
          person,
          service,
          {
            '@type': 'ContactPage',
            '@id': `${canonical}#webpage`,
            url: canonical,
            name: title,
            description,
            isPartOf: { '@id': websiteId },
            mainEntity: { '@id': serviceId },
          },
          breadcrumbNode([
            ['Home', `${SITE_ORIGIN}/`],
            ['Contact', canonical],
          ]),
        ],
      },
    };
  }

  if (routeName === 'project') {
    const p = WORK.find((w) => w.repo === params.slug);
    if (!p) {
      return getRouteSeo('404');
    }
    const canonical = `${SITE_ORIGIN}/work/${p.repo}/`;
    const catName = CATEGORY_MAP[p.cat] || p.kind;
    const roleTag = p.concept ? 'Website Concept' : p.kind;
    const title = truncateText(`${p.title} — ${roleTag} · Jeremy Bareh`, 66);
    const descPrefix = p.concept
      ? `${p.title} is an independent ${p.kind.toLowerCase()} concept inspired by a real business, engineered by web developer Jeremy Bareh.`
      : `${p.title} (${p.kind}) by web developer Jeremy Bareh.`;
    const description = truncateText(`${descPrefix} ${p.summary || p.line}`, 158);
    const img = projectImageUrl(p);
    const workSchemaType = p.cat === 'app' ? 'WebApplication' : 'CreativeWork';

    return {
      title,
      description,
      canonical,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'article',
      ogImage: img,
      ogImageAlt: `${p.title} — ${p.kind} ${p.concept ? 'website concept' : 'web build'} by Jeremy Bareh`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          website,
          person,
          {
            '@type': workSchemaType,
            '@id': `${canonical}#work`,
            name: p.title,
            headline: `${p.title} — ${roleTag}`,
            description: p.summary || p.line,
            disambiguatingDescription: p.concept
              ? 'Independent design and development concept inspired by a real business. Not commissioned by or affiliated with the business depicted.'
              : 'Published web build in Jeremy Bareh’s portfolio archive.',
            url: canonical,
            mainEntityOfPage: canonical,
            sameAs: p.url,
            image: img,
            datePublished: `${p.year || '2026'}-01-01`,
            inLanguage: 'en',
            genre: catName,
            keywords: [p.kind, catName, p.concept ? 'website concept' : 'custom website', 'web developer', 'Jeremy Bareh', 'Novark'].join(', '),
            author: { '@id': personId },
            creator: { '@id': personId },
            ...(workSchemaType === 'WebApplication' ? { applicationCategory: 'WebApplication', operatingSystem: 'Any' } : {}),
          },
          breadcrumbNode([
            ['Home', `${SITE_ORIGIN}/`],
            ['Project Index', `${SITE_ORIGIN}/work/`],
            [p.title, canonical],
          ]),
        ],
      },
    };
  }

  // Default: Home (/)
  const canonical = `${SITE_ORIGIN}/`;
  const title = 'Jeremy Bareh — Freelance Web Developer & Founder of Novark';
  const description =
    'Hire Jeremy Bareh, freelance web developer & founder of Novark in Shillong, India. Custom websites, online stores, 3D web apps & interactive concept studies.';
  const featured = WORK.filter((w) => w.featured).slice(0, 12);

  return {
    title,
    description,
    canonical,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: 'Jeremy Bareh — Freelance Web Developer & Founder of Novark',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        website,
        person,
        service,
        {
          '@type': 'ProfilePage',
          '@id': `${canonical}#webpage`,
          url: canonical,
          name: title,
          description,
          isPartOf: { '@id': websiteId },
          mainEntity: { '@id': personId },
          inLanguage: 'en',
        },
        {
          '@type': 'ItemList',
          '@id': `${canonical}#featured-work`,
          name: 'Featured Web Development Showcase & Concept Studies',
          description: 'Mostly independent website concepts inspired by real businesses, alongside select live launches and studio builds.',
          numberOfItems: featured.length,
          itemListElement: featured.map((w, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `${SITE_ORIGIN}/work/${w.repo}/`,
            name: w.title,
            image: projectImageUrl(w),
          })),
        },
        {
          '@type': 'FAQPage',
          '@id': `${canonical}#faq`,
          mainEntity: FAQS.map(([question, answer]) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: answer,
            },
          })),
        },
      ],
    },
  };
}

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applySeoToDocument(routeName, params = {}) {
  if (typeof document === 'undefined') return;
  const seo = getRouteSeo(routeName, params);
  document.title = seo.title;
  upsertMeta('name', 'description', seo.description);
  upsertMeta('name', 'robots', seo.robots);
  upsertLink('canonical', seo.canonical);
  upsertMeta('property', 'og:type', seo.ogType);
  upsertMeta('property', 'og:site_name', 'Jeremy Bareh — Web Developer');
  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', seo.description);
  upsertMeta('property', 'og:url', seo.canonical);
  upsertMeta('property', 'og:image', seo.ogImage);
  upsertMeta('property', 'og:image:alt', seo.ogImageAlt);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', seo.title);
  upsertMeta('name', 'twitter:description', seo.description);
  upsertMeta('name', 'twitter:image', seo.ogImage);
  upsertMeta('name', 'twitter:image:alt', seo.ogImageAlt);

  let script = document.getElementById('jb-jsonld');
  if (!script) {
    script = document.createElement('script');
    script.id = 'jb-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(seo.jsonLd);
}

/**
 * Generates clean, crawlable initial semantic HTML for build-time static prerendering
 * inside <main id="main">. Replaced immediately by the interactive SPA once JS boots,
 * while giving Googlebot, AI search crawlers, and no-JS browsers full HTTP 200 content.
 */
export function renderStaticSemanticBody(routeName, params = {}, base = '/') {
  const href = (rel = '') => `${base}${String(rel).replace(/^\.?\//, '')}`;
  const navLinks = `<nav aria-label="Site sections"><a href="${href('')}">Home</a> · <a href="${href('work/')}">Project Index (${WORK.length})</a> · <a href="${href('selected-work/')}">Selected Work</a> · <a href="${href('contact/')}">Contact &amp; Hire</a></nav>`;

  if (routeName === 'work') {
    const items = WORK.map(
      (w) =>
        `<li><a href="${href(`work/${w.repo}/`)}"><strong>${escapeHtml(w.title)}</strong></a> — ${escapeHtml(w.kind)} (${w.concept ? 'Concept study' : 'Live build'}, ${escapeHtml(w.year)}): ${escapeHtml(w.summary || w.line)}</li>`
    ).join('');
    return `<article class="seo-prerender" style="padding:8vw;font:18px/1.6 system-ui,sans-serif;max-width:78ch;margin:0 auto">
      ${navLinks}
      <h1>Web Development Portfolio &amp; Project Index — Jeremy Bareh</h1>
      <p>Browse ${WORK.length} custom websites, online stores, portfolios, and web applications engineered by web developer Jeremy Bareh (founder of Novark, Shillong, India). <strong>Portfolio note:</strong> Most websites in this archive are independent design and development concepts modeled around real businesses — not commissioned client websites or official endorsements. Select live launches and studio tools are clearly marked.</p>
      <ul>${items}</ul>
    </article>`;
  }

  if (routeName === 'highlights' || routeName === 'selected-work') {
    const picks = FEATURED_HIGHLIGHTS.map((id) => WORK.find((w) => w.shot === id)).filter(Boolean);
    return `<article class="seo-prerender" style="padding:8vw;font:18px/1.6 system-ui,sans-serif;max-width:78ch;margin:0 auto">
      ${navLinks}
      <h1>Selected Web Design &amp; 3D Case Studies — Jeremy Bareh</h1>
      <p>Four interactive website stories by freelance web developer Jeremy Bareh, showcasing motion design, 3D scroll choreography, and independent business concepts alongside Novark studio work.</p>
      <ul>${picks.map((w) => `<li><a href="${href(`work/${w.repo}/`)}"><strong>${escapeHtml(w.title)}</strong></a> (${w.concept ? 'Concept study' : 'Studio / Live build'}): ${escapeHtml(w.summary || w.line)}</li>`).join('')}</ul>
    </article>`;
  }

  if (routeName === 'contact') {
    return `<article class="seo-prerender" style="padding:8vw;font:18px/1.6 system-ui,sans-serif;max-width:78ch;margin:0 auto">
      ${navLinks}
      <h1>Hire a Web Developer — Contact Jeremy Bareh</h1>
      <p>Start a project or book a discovery call with Jeremy Bareh, freelance web developer and founder of Novark in Shillong, Meghalaya, India. Available for custom business websites, e-commerce online stores, 3D interactive sites, and web apps for clients across India and worldwide.</p>
      <p>Email directly: <a href="mailto:${escapeHtml(SITE.email)}">${escapeHtml(SITE.email)}</a> · Replies within two working days with timeline and fixed quote.</p>
    </article>`;
  }

  if (routeName === 'project') {
    const p = WORK.find((w) => w.repo === params.slug);
    if (!p) {
      return `<article class="seo-prerender" style="padding:8vw;font:18px/1.6 system-ui,sans-serif;max-width:78ch;margin:0 auto">${navLinks}<h1>Project not found</h1><p><a href="${href('work/')}">Return to all ${WORK.length} projects</a></p></article>`;
    }
    const catName = CATEGORY_MAP[p.cat] || p.kind;
    const provenance = p.concept
      ? 'Independent concept study — designed and engineered by Jeremy Bareh around a real business scenario. Not commissioned by, endorsed by, or affiliated with the business shown.'
      : (!p.url.startsWith(PAGES_HOST)
        ? 'Live published website engineered by Jeremy Bareh.'
        : 'Published showcase build by Jeremy Bareh — part of an archive featuring mostly independent concepts inspired by real businesses alongside select live launches and studio tools.');
    const related = WORK.filter((w) => w.cat === p.cat && w.repo !== p.repo).slice(0, 4);
    return `<article class="seo-prerender" style="padding:8vw;font:18px/1.6 system-ui,sans-serif;max-width:78ch;margin:0 auto">
      ${navLinks}
      <h1>${escapeHtml(p.title)} — ${escapeHtml(p.concept ? 'Website Concept' : p.kind)}</h1>
      <p><strong>Category:</strong> ${escapeHtml(catName)} · <strong>Status:</strong> ${p.concept ? 'Concept study' : 'Live build'} · <strong>Year:</strong> ${escapeHtml(p.year)}</p>
      <p>${escapeHtml(p.summary || p.line)}</p>
      <p><em>${escapeHtml(provenance)}</em></p>
      <p><a href="${escapeHtml(p.url)}" rel="noopener">${p.concept ? 'Open concept demo' : 'Open website'}</a> · <a href="${href('contact/')}">Start a similar project with Jeremy Bareh</a></p>
      ${related.length ? `<h2>More ${escapeHtml(catName)} projects</h2><ul>${related.map((r) => `<li><a href="${href(`work/${r.repo}/`)}">${escapeHtml(r.title)}</a> — ${escapeHtml(r.line || r.kind)}</li>`).join('')}</ul>` : ''}
    </article>`;
  }

  // Home (/)
  const featured = WORK.filter((w) => w.featured).slice(0, 12);
  return `<article class="seo-prerender" style="padding:8vw;font:18px/1.6 system-ui,sans-serif;max-width:78ch;margin:0 auto">
    ${navLinks}
    <h1>Jeremy Bareh — Freelance Web Developer &amp; Founder of Novark</h1>
    <p>I’m Jeremy Bareh, a web developer and designer based in Shillong, Meghalaya, India, and founder of <a href="https://novarkstudio.in/">Novark</a>. I design and build fast custom websites, online stores, interactive 3D experiences, and web applications for clients across India and worldwide.</p>
    <section>
      <h2>Web Development Showcase (${WORK.length} Projects)</h2>
      <p><strong>Portfolio note:</strong> Most websites in this showcase are independent design and development concepts inspired by real businesses — not commissioned client websites or official endorsements. Select live client launches and studio tools are clearly marked.</p>
      <ul>${featured.map((w) => `<li><a href="${href(`work/${w.repo}/`)}"><strong>${escapeHtml(w.title)}</strong></a> (${w.concept ? 'Concept study' : 'Live build'} · ${escapeHtml(w.kind)}): ${escapeHtml(w.summary || w.line)}</li>`).join('')}</ul>
      <p><a href="${href('work/')}">Explore all ${WORK.length} websites &amp; concepts</a> · <a href="${href('selected-work/')}">View 4 interactive case studies</a></p>
    </section>
    <section>
      <h2>Web Development Services</h2>
      <p>Custom business websites, Shopify and WhatsApp-ready online stores, GSAP &amp; Three.js interactive sites, technical SEO optimization, and bespoke web apps. Try the interactive Mini Figma website builder on this page or <a href="${href('contact/')}">book a call</a>.</p>
    </section>
    <section>
      <h2>Frequently Asked Questions</h2>
      ${FAQS.map(([q, a]) => `<details open><summary>${escapeHtml(q)}</summary><p>${escapeHtml(a)}</p></details>`).join('')}
    </section>
  </article>`;
}
