import type { Request } from 'express';
import {
  getEntryById,
  getLibraryContent,
  listCustomSections,
  listEntries,
} from '../db/repository.js';
import { getDefaultLibraryV2, type LibraryV2State } from '../lib/libraryStore.js';
import { BRAND_NAME, buildPageSeo, type PageSeoPayload } from '../lib/seo.js';
import { INSTINCT_HUB_FAQS, TRIFIX_HUB_FAQS, TYPE_HUB_FAQS } from '../lib/seoContent.js';
import {
  isPreviewOrStagingHostname,
  parseAppRoute,
  resolveCanonicalOrigin,
} from '../lib/seoRoutes.js';
import { CORE_META, CORE_TYPES, formatCoreWing, formatTrifix } from '../lib/validation.js';
import type { CoreType, CustomSection, EnneagramEntry } from '../types/enneagram.js';

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonLdStringify(obj: Record<string, unknown>): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function getServerCanonicalOrigin(): string {
  return resolveCanonicalOrigin({
    canonicalOrigin: process.env.CANONICAL_ORIGIN,
    productionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    appUrl: process.env.APP_URL,
  });
}

export function getServerExtraSameAs(): string[] {
  return [
    process.env.SOCIAL_GITHUB_URL ?? process.env.VITE_SOCIAL_GITHUB_URL ?? '',
    process.env.SOCIAL_DISPATCH_URL ?? process.env.VITE_SOCIAL_DISPATCH_URL ?? '',
  ].filter(Boolean);
}

export function extractRequestHost(req: Request): string {
  const raw = req.headers['x-forwarded-host'] || req.headers.host || '';
  const first = Array.isArray(raw) ? raw[0] : raw;
  return first.split(',')[0].trim();
}

export function extractRequestHostname(req: Request): string {
  const host = extractRequestHost(req);
  if (!host) return '';
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    return end > 0 ? host.slice(1, end).toLowerCase() : host.toLowerCase();
  }
  return host.split(':')[0].toLowerCase();
}

export function extractRequestProtocol(req: Request): string {
  const raw = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const first = Array.isArray(raw) ? raw[0] : String(raw);
  return first.split(',')[0].trim().toLowerCase();
}

export function buildRobotsTxt(canonicalOrigin: string): string {
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Allow: /library',
    'Allow: /types',
    'Allow: /instincts',
    'Allow: /trifix',
    'Allow: /triads',
    'Allow: /wings',
    'Allow: /ideas',
    'Allow: /perspectives',
    'Allow: /lineage',
    'Allow: /compare',
    'Allow: /about',
    'Allow: /get-featured',
    'Allow: /entry/',
    'Allow: /section/',
    'Disallow: /api/',
    'Disallow: /tool',
    'Disallow: /typing',
    'Disallow: /desk',
    'Disallow: /studio',
    'Disallow: /typing-manager',
    'Disallow: /admins',
    'Disallow: /*?*view=tool',
    'Disallow: /*?*view=typing',
    'Disallow: /*?*view=desk',
    'Disallow: /*?*view=studio',
    'Disallow: /*?*view=typing-manager',
    'Disallow: /*?*view=admins',
    'Disallow: /*?*view=queue',
    'Disallow: /*?*view=drafts',
    'Disallow: /*?*view=archive',
    'Disallow: /*?*q=',
    'Disallow: /*?*core=',
    'Disallow: /*?*trifix=',
    'Disallow: /*?*instinct=',
    'Disallow: /*?*expanded=',
    'Disallow: /*?*cat=',
    'Disallow: /*?*triad=',
    'Disallow: /*?*video=',
    '',
    `Sitemap: ${canonicalOrigin}/sitemap.xml`,
    '',
  ];
  return lines.join('\n');
}

interface SitemapUrlEntry {
  loc: string;
  lastmod?: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

function toIsoDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

export async function buildDynamicSitemapXml(canonicalOrigin: string): Promise<string> {
  const urls: SitemapUrlEntry[] = [
    { loc: `${canonicalOrigin}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${canonicalOrigin}/library`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${canonicalOrigin}/types`, changefreq: 'weekly', priority: '0.8' },
    ...(['1', '2', '3', '4', '5', '6', '7', '8', '9'] as CoreType[]).map((t) => ({
      loc: `${canonicalOrigin}/types/${t}`,
      changefreq: 'weekly' as const,
      priority: '0.8',
    })),
    { loc: `${canonicalOrigin}/instincts`, changefreq: 'weekly', priority: '0.8' },
    ...(['sp', 'so', 'sx'] as const).map((inst) => ({
      loc: `${canonicalOrigin}/instincts/${inst}`,
      changefreq: 'weekly' as const,
      priority: '0.8',
    })),
    { loc: `${canonicalOrigin}/trifix`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${canonicalOrigin}/triads`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${canonicalOrigin}/wings`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${canonicalOrigin}/ideas`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${canonicalOrigin}/perspectives`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${canonicalOrigin}/lineage`, changefreq: 'monthly', priority: '0.8' },
    { loc: `${canonicalOrigin}/compare`, changefreq: 'weekly', priority: '0.6' },
    { loc: `${canonicalOrigin}/about`, changefreq: 'monthly', priority: '0.8' },
    { loc: `${canonicalOrigin}/get-featured`, changefreq: 'monthly', priority: '0.8' },
  ];

  let library: LibraryV2State = getDefaultLibraryV2();
  try {
    const dbLib = await getLibraryContent();
    if (dbLib) library = dbLib;
  } catch {
    // Fall back to default library data if DB unavailable
  }

  for (const perspective of library.perspectives) {
    const slug = (perspective.slug || perspective.id || '').trim();
    if (slug) {
      urls.push({
        loc: `${canonicalOrigin}/perspectives/${encodeURIComponent(slug)}`,
        changefreq: 'monthly',
        priority: '0.6',
      });
    }
  }

  try {
    const sections = await listCustomSections(false);
    for (const sec of sections) {
      if (!sec.hidden && sec.slug) {
        urls.push({
          loc: `${canonicalOrigin}/section/${encodeURIComponent(sec.slug)}`,
          lastmod: toIsoDate(sec.createdAt),
          changefreq: 'weekly',
          priority: '0.7',
        });
      }
    }
  } catch {
    // Non-fatal fallback
  }

  try {
    const publishedEntries = await listEntries(false);
    for (const entry of publishedEntries) {
      if (entry.category === 'Fictional Characters') continue;
      urls.push({
        loc: `${canonicalOrigin}/entry/${encodeURIComponent(entry.id)}`,
        lastmod: toIsoDate(entry.updatedAt || entry.createdAt),
        changefreq: 'weekly',
        priority: '0.7',
      });
    }
  } catch {
    // Non-fatal fallback
  }

  const seen = new Set<string>();
  const body = urls
    .filter((item) => {
      if (seen.has(item.loc)) return false;
      seen.add(item.loc);
      return true;
    })
    .map((item) => {
      const lastmodTag = item.lastmod ? `\n    <lastmod>${escapeHtml(item.lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeHtml(item.loc)}</loc>${lastmodTag}\n    <changefreq>${item.changefreq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function buildCrawlerRootHtml(opts: {
  canonicalOrigin: string;
  seo: PageSeoPayload;
  route: ReturnType<typeof parseAppRoute>;
  entry: EnneagramEntry | null;
  library: LibraryV2State;
  customSection: CustomSection | null;
  sampleEntries: EnneagramEntry[];
}): string {
  const { seo, route, entry, library, customSection, sampleEntries } = opts;
  const h1Text =
    entry
      ? `${entry.name} (${formatCoreWing(entry.core, entry.wing)})`
      : route.activeView === 'lineage'
        ? BRAND_NAME
        : seo.title.split('|')[0].trim();

  let detailHtml = '';

  if (entry) {
    const coreWing = formatCoreWing(entry.core, entry.wing);
    const trifix = formatTrifix(entry.trifix, entry.trifixWings);
    const summaryLine = [coreWing, trifix, entry.instincts].filter(Boolean).join(' · ');
    detailHtml = `
      <article>
        <p>${escapeHtml(summaryLine)}</p>
        ${entry.subtitle ? `<p>${escapeHtml(entry.subtitle)}</p>` : ''}
        ${entry.coreEvidence ? `<section><h2>Core Type (${escapeHtml(coreWing)})</h2><p>${escapeHtml(entry.coreEvidence)}</p></section>` : ''}
        ${entry.trifixEvidence ? `<section><h2>${trifix ? `Trifix (${escapeHtml(trifix)})` : 'Trifix'}</h2><p>${escapeHtml(entry.trifixEvidence)}</p></section>` : ''}
        ${entry.subtypeNotes ? `<section><h2>Subtype Notes (${escapeHtml(entry.instincts)})</h2><p>${escapeHtml(entry.subtypeNotes)}</p></section>` : ''}
      </article>
    `;
  } else if (route.activeView === 'library' && route.libraryTab === 'core-types' && route.typeCode) {
    const prof = library.coreTypes.find((c) => c.type === route.typeCode);
    const faqs = TYPE_HUB_FAQS[route.typeCode] ?? [];
    detailHtml = prof
      ? `
        <section>
          <h2>${escapeHtml(prof.label)} · ${escapeHtml(prof.epithet)} (${escapeHtml(prof.center)} Center)</h2>
          <p>${escapeHtml(prof.houseSummary)}</p>
          <p>Virtue: ${escapeHtml(prof.virtue)} · Fixation: ${escapeHtml(prof.coreFixation)} · Passion: ${escapeHtml(prof.passion)} · Defense: ${escapeHtml(prof.defenseMechanism)}</p>
          <h3>Frequently Asked Questions</h3>
          <dl>
            ${faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}
          </dl>
        </section>
      `
      : '';
  } else if (route.activeView === 'library' && route.libraryTab === 'instincts' && route.instinctId) {
    const drive = library.instincts.find((i) => i.id === route.instinctId);
    const faqs = INSTINCT_HUB_FAQS[route.instinctId] ?? [];
    detailHtml = drive
      ? `
        <section>
          <h2>${escapeHtml(drive.name)} (${escapeHtml(drive.code)})</h2>
          <p>${escapeHtml(drive.houseThesis)}</p>
          <p>${escapeHtml(drive.stackingMechanics)}</p>
          <h3>Frequently Asked Questions</h3>
          <dl>
            ${faqs.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}
          </dl>
        </section>
      `
      : '';
  } else if (route.activeView === 'library' && route.libraryTab === 'tritypes') {
    detailHtml = `
      <section>
        <h2>27 Enneagram Trifix Stems</h2>
        <p>${escapeHtml(seo.description)}</p>
        <dl>
          ${TRIFIX_HUB_FAQS.map((f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`).join('')}
        </dl>
      </section>
    `;
  } else if (customSection) {
    detailHtml = `<section><p>${escapeHtml(customSection.description)}</p></section>`;
  } else if (sampleEntries.length > 0) {
    detailHtml = `
      <section>
        <h2>Archival Typology Catalog</h2>
        <ul>
          ${sampleEntries
            .slice(0, 24)
            .map((item) => {
              const itemSummary = [
                formatCoreWing(item.core, item.wing),
                formatTrifix(item.trifix, item.trifixWings),
                item.instincts,
              ]
                .filter(Boolean)
                .join(' · ');
              return `<li><a href="/entry/${encodeURIComponent(item.id)}">${escapeHtml(item.name)} — ${escapeHtml(itemSummary)}</a></li>`;
            })
            .join('')}
        </ul>
      </section>
    `;
  }

  return `
    <div class="compendium-ssr-shell" style="max-width:64rem;margin:0 auto;padding:2rem 1.25rem;font-family:Georgia,serif;">
      <header>
        <h1>${escapeHtml(h1Text)}</h1>
        <p>${escapeHtml(seo.description)}</p>
        <nav aria-label="Primary">
          <a href="/">History</a> ·
          <a href="/library">The Library</a> ·
          <a href="/types">Core Types (1–9)</a> ·
          <a href="/instincts">Instincts (SP/SO/SX)</a> ·
          <a href="/trifix">Tritypes</a> ·
          <a href="/catalog">Catalog</a> ·
          <a href="/compare">Compare</a> ·
          <a href="/about">About</a>
        </nav>
      </header>
      <main>
        ${detailHtml}
        <nav aria-label="Enneagram Types Index">
          ${CORE_TYPES.map((t) => `<a href="/types/${t}">Type ${t} (${escapeHtml(CORE_META[t].name)})</a>`).join(' · ')}
        </nav>
      </main>
    </div>
  `.trim();
}

function replaceOrInsertHeadTag(
  html: string,
  pattern: RegExp,
  replacement: string,
): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

export async function renderSeoHtmlDocument(
  templateHtml: string,
  req: Request,
): Promise<{ html: string; status: number }> {
  const canonicalOrigin = getServerCanonicalOrigin();
  const requestHostname = extractRequestHostname(req);
  const route = parseAppRoute(req.path || '/', req.originalUrl.split('?')[1] || '');

  let library = getDefaultLibraryV2();
  try {
    const dbLib = await getLibraryContent();
    if (dbLib) library = dbLib;
  } catch {
    // Fallback cleanly
  }

  let entry: EnneagramEntry | null = null;
  if (route.entryId) {
    try {
      const found = await getEntryById(route.entryId);
      if (found && found.visibility === 'published') {
        entry = found;
      }
    } catch {
      // Ignore DB error
    }
  }

  let customSection: CustomSection | null = null;
  if (route.activeView.startsWith('section:')) {
    const slug = route.activeView.slice('section:'.length);
    try {
      const sections = await listCustomSections(false);
      customSection = sections.find((s) => s.slug === slug && !s.hidden) ?? null;
    } catch {
      // Ignore DB error
    }
  }

  let sampleEntries: EnneagramEntry[] = [];
  if (!entry && (route.activeView === 'catalog' || route.activeView === 'lineage')) {
    try {
      const fetched = await listEntries(false);
      sampleEntries = fetched.filter((item) => item.category !== 'Fictional Characters');
    } catch {
      // Ignore DB error
    }
  }

  const coreProfile = route.typeCode
    ? library.coreTypes.find((c) => c.type === route.typeCode) ?? null
    : null;
  const instinctProfile = route.instinctId
    ? library.instincts.find((i) => i.id === route.instinctId) ?? null
    : null;
  const authorObj = route.authorSlug
    ? library.perspectives.find(
        (p) => (p.slug || p.id) === route.authorSlug || p.id === route.authorSlug,
      ) ?? null
    : null;

  const isPreviewHost = requestHostname
    ? isPreviewOrStagingHostname(requestHostname, canonicalOrigin)
    : false;

  const seo = buildPageSeo({
    canonicalOrigin,
    requestHostname: isPreviewHost ? requestHostname : null,
    activeView: route.activeView,
    libraryTab: route.libraryTab,
    typeCode: route.typeCode,
    coreProfile,
    instinctId: route.instinctId,
    instinctProfile,
    authorSlug: route.authorSlug,
    authorName: authorObj?.author ?? null,
    trifixCode: route.trifixCode,
    entry,
    customSection,
    hasCatalogFilterParams: route.hasCatalogFilterParams,
    isPrivateRoute: route.isPrivateRoute,
    showVisibleFaqSchema:
      (route.activeView === 'library' &&
        route.libraryTab === 'core-types' &&
        Boolean(route.typeCode)) ||
      (route.activeView === 'library' &&
        route.libraryTab === 'instincts' &&
        Boolean(route.instinctId)) ||
      (route.activeView === 'library' && route.libraryTab === 'tritypes'),
    extraSameAs: getServerExtraSameAs(),
  });

  let html = templateHtml;
  html = replaceOrInsertHeadTag(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(seo.title)}</title>`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="robots"[\s\S]*?\/>/i,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<link\s+rel="canonical"[\s\S]*?\/>/i,
    `<link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:type"[\s\S]*?\/>/i,
    `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:image"[\s\S]*?\/>/i,
    `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:image:alt"[\s\S]*?\/>/i,
    `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:locale"[\s\S]*?\/>/i,
    `<meta property="og:locale" content="en_US" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:site_name"[\s\S]*?\/>/i,
    `<meta property="og:site_name" content="${escapeHtml(BRAND_NAME)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:card"[\s\S]*?\/>/i,
    `<meta name="twitter:card" content="summary_large_image" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
    `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:image:alt"[\s\S]*?\/>/i,
    `<meta name="twitter:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`,
  );
  html = replaceOrInsertHeadTag(
    html,
    /<script\s+id="compendium-jsonld"[\s\S]*?<\/script>/i,
    `<script id="compendium-jsonld" type="application/ld+json">${safeJsonLdStringify(seo.jsonLd)}</script>`,
  );

  const crawlerHtml = buildCrawlerRootHtml({
    canonicalOrigin,
    seo,
    route,
    entry,
    library,
    customSection,
    sampleEntries,
  });

  html = html.replace(
    /<div\s+id="root"\s*>[\s\S]*?<\/div>(\s*<script\s+type="module")/i,
    `<div id="root">${crawlerHtml}</div>$1`,
  );

  return { html, status: 200 };
}
