import type {
  ActiveNav,
  CoreType,
  CustomSection,
  EnneagramEntry,
  SiteSettings,
} from '../types/enneagram';
import type { CoreTypeProfile, InstinctDriveProfile, InstinctId, LibraryTabId } from './libraryStore';
import { INSTINCT_HUB_FAQS, TRIFIX_HUB_FAQS, TYPE_HUB_FAQS, type SeoFaqItem } from './seoContent';
import {
  buildCanonicalPath,
  isPreviewOrStagingHostname,
  resolveCanonicalOrigin,
} from './seoRoutes';
import { CORE_META, formatCoreWing, formatTrifix } from './validation';

export const BRAND_NAME = 'The Enneagram Movement Compendium';
export const BRAND_ALTERNATES = ['Enneagram Movement Compendium', 'The Enneagram Compendium'];
export const HOME_TITLE = 'The Enneagram Movement Compendium — Typology Archive & Dossiers';
export const HOME_DESCRIPTION =
  'An archival Enneagram index covering core types, instincts, trifix structures, historical lineages, and comparative studies in one reference.';
export const OG_IMAGE_PATH = '/og-card.jpg';
export const DEFAULT_OG_IMAGE_ALT =
  'The Enneagram Movement Compendium — An archival Enneagram index covering core types, instincts, trifix structures, historical lineages, and comparative studies in one reference';

export interface PageSeoPayload {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article' | 'profile';
  ogImage: string;
  ogImageAlt: string;
  robots: string;
  jsonLd: Record<string, unknown>;
}

export interface BuildSeoContext {
  canonicalOrigin?: string;
  requestHostname?: string | null;
  activeView: ActiveNav;
  libraryTab?: LibraryTabId | null;
  typeCode?: CoreType | null;
  coreProfile?: CoreTypeProfile | null;
  instinctId?: InstinctId | null;
  instinctProfile?: InstinctDriveProfile | null;
  authorSlug?: string | null;
  authorName?: string | null;
  trifixCode?: string | null;
  entry?: EnneagramEntry | null;
  customSection?: CustomSection | null;
  siteSettings?: Partial<SiteSettings> | null;
  hasCatalogFilterParams?: boolean;
  isPrivateRoute?: boolean;
  showVisibleFaqSchema?: boolean;
  extraSameAs?: string[];
}

function clampDescription(raw: string, maxLen = 158): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 100 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}…`;
}

export function getOfficialSameAsLinks(extraSameAs: string[] = []): string[] {
  const envVite =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: Record<string, string | undefined> }).env
      : undefined;

  const candidates = [
    'https://www.youtube.com/@enneagramcompendium',
    'https://www.instagram.com/enneagramcompendium/',
    'https://discord.gg/UP9HGaCpDG',
    envVite?.VITE_SOCIAL_DISCORD_URL,
    envVite?.VITE_SOCIAL_GITHUB_URL,
    envVite?.VITE_SOCIAL_DISPATCH_URL,
    ...extraSameAs,
  ];

  const valid: string[] = [];
  const seen = new Set<string>();
  for (const raw of candidates) {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) continue;
    try {
      const url = new URL(trimmed);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
      const href = url.toString();
      if (!seen.has(href)) {
        seen.add(href);
        valid.push(href);
      }
    } catch {
      // Ignore invalid optional social link
    }
  }
  return valid;
}

function resolveAbsoluteAssetUrl(canonicalOrigin: string, rawPath: string): string {
  const trimmed = (rawPath || '').trim();
  if (!trimmed) return `${canonicalOrigin}${OG_IMAGE_PATH}`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${canonicalOrigin}${trimmed}`;
  return `${canonicalOrigin}/${trimmed}`;
}

function buildFaqSchema(faqs: SeoFaqItem[], pageUrl: string): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    '@id': `${pageUrl}#faq`,
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildPageSeo(ctx: BuildSeoContext): PageSeoPayload {
  const canonicalOrigin = resolveCanonicalOrigin({ canonicalOrigin: ctx.canonicalOrigin });
  const canonicalPath = buildCanonicalPath({
    activeView: ctx.activeView,
    libraryTab: ctx.libraryTab,
    typeCode: ctx.typeCode,
    instinctId: ctx.instinctId,
    authorSlug: ctx.authorSlug,
    trifixCode: ctx.trifixCode,
    entryId: ctx.entry?.id ?? null,
  });
  const canonicalUrl = canonicalPath === '/' ? `${canonicalOrigin}/` : `${canonicalOrigin}${canonicalPath}`;
  const fallbackOgImage = `${canonicalOrigin}${OG_IMAGE_PATH}`;
  const sameAs = getOfficialSameAsLinks(ctx.extraSameAs);

  const isPreviewHost = ctx.requestHostname
    ? isPreviewOrStagingHostname(ctx.requestHostname, canonicalOrigin)
    : false;

  const isPrivate =
    Boolean(ctx.isPrivateRoute) ||
    ctx.activeView === 'typing' ||
    ctx.activeView === 'desk' ||
    ctx.activeView === 'studio' ||
    ctx.activeView === 'typing-manager' ||
    ctx.activeView === 'admins' ||
    ctx.entry?.visibility === 'draft' ||
    ctx.entry?.visibility === 'archived';

  let robots = 'index, follow, max-image-preview:large';
  if (isPrivate || isPreviewHost) {
    robots = 'noindex, nofollow';
  } else if (ctx.hasCatalogFilterParams) {
    robots = 'noindex, follow';
  }

  let title = HOME_TITLE;
  let description = HOME_DESCRIPTION;
  let ogType: 'website' | 'article' | 'profile' = 'website';
  let ogImage = fallbackOgImage;
  let ogImageAlt = DEFAULT_OG_IMAGE_ALT;
  const breadcrumbs: Array<{ name: string; item: string }> = [
    { name: BRAND_NAME, item: `${canonicalOrigin}/` },
  ];
  const extraEntities: Record<string, unknown>[] = [];

  if (ctx.entry) {
    const e = ctx.entry;
    const coreWing = formatCoreWing(e.core, e.wing);
    const trifix = formatTrifix(e.trifix, e.trifixWings);
    const coreTitle = e.core ? CORE_META[e.core]?.name ?? `Type ${e.core}` : '';
    const typeTag = trifix ? `${coreWing} ${trifix}` : coreWing;
    title = `${e.name} — ${typeTag}${e.instincts ? ` (${e.instincts})` : ''} | ${BRAND_NAME}`;
    const excerptSource =
      e.subtitle.trim() ||
      e.coreEvidence.trim() ||
      e.notes.trim() ||
      `${e.category} case dossier`;
    description = clampDescription(
      `${e.name} Enneagram dossier: ${coreWing}${coreTitle ? ` (${coreTitle})` : ''}${trifix ? `, Trifix ${trifix}` : ''}${e.instincts ? `, ${e.instincts} instinctual stacking` : ''}. ${excerptSource}`,
    );
    ogType = 'profile';
    if (e.visibility === 'published') {
      if (e.imageUrl && /^https?:\/\//i.test(e.imageUrl)) {
        ogImage = e.imageUrl;
      } else {
        ogImage = `${canonicalOrigin}/api/entries/${encodeURIComponent(e.id)}/portrait`;
      }
    }
    ogImageAlt = `${e.name} — ${coreWing}${trifix ? `, Trifix ${trifix}` : ''}, ${e.instincts}`;
    breadcrumbs.push({ name: e.name, item: canonicalUrl });
    extraEntities.push({
      '@type': 'ProfilePage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: title,
      description,
      inLanguage: 'en',
      isPartOf: { '@id': `${canonicalOrigin}/#website` },
      mainEntity: {
        '@type': 'Thing',
        name: e.name,
        description,
        image: ogImage,
      },
    });
  } else if (ctx.activeView === 'library') {
    breadcrumbs.push({ name: 'The Library', item: `${canonicalOrigin}/library` });

    if (ctx.libraryTab === 'core-types' && ctx.typeCode) {
      const prof = ctx.coreProfile;
      const center = prof?.center ?? 'Enneagram';
      const epithet = prof?.epithet ?? CORE_META[ctx.typeCode]?.name ?? '';
      title = `Enneagram Type ${ctx.typeCode}: ${epithet} | ${BRAND_NAME}`;
      description = clampDescription(
        prof
          ? `Enneagram Type ${ctx.typeCode} (${center} Center): ${prof.virtue} vs. ${prof.coreFixation}, passion of ${prof.passion}, wings, and arrows to ${prof.arrowGrowth}/${prof.arrowStress}.`
          : `Structural reference profile for Enneagram Type ${ctx.typeCode} in ${BRAND_NAME}.`,
      );
      breadcrumbs.push({ name: `Type ${ctx.typeCode}`, item: canonicalUrl });
      extraEntities.push({
        '@type': 'DefinedTerm',
        '@id': `${canonicalUrl}#term`,
        name: `Enneagram Type ${ctx.typeCode}${epithet ? ` — ${epithet}` : ''}`,
        description,
        inDefinedTermSet: `${canonicalOrigin}/library/core-types`,
      });
      if (ctx.showVisibleFaqSchema !== false) {
        extraEntities.push(buildFaqSchema(TYPE_HUB_FAQS[ctx.typeCode], canonicalUrl));
      }
    } else if (ctx.libraryTab === 'instincts' && ctx.instinctId) {
      const drive = ctx.instinctProfile;
      const codeUpper = ctx.instinctId.toUpperCase();
      const driveName =
        drive?.name ??
        (ctx.instinctId === 'sp'
          ? 'Self-Preservation'
          : ctx.instinctId === 'so'
            ? 'Social'
            : 'Sexual');
      title = `${driveName} (${codeUpper}) Instinct — Stacking & Blind Spot | ${BRAND_NAME}`;
      description = clampDescription(
        drive
          ? `${drive.name} (${drive.code}) instinctual drive: ${drive.primaryArena}. Explore stacking mechanics and blind-spot tension.`
          : `Reference notes on the ${driveName} (${codeUpper}) Enneagram instinctual drive.`,
      );
      breadcrumbs.push({ name: 'Instincts', item: `${canonicalOrigin}/instincts` });
      breadcrumbs.push({ name: `${driveName} (${codeUpper})`, item: canonicalUrl });
      extraEntities.push({
        '@type': 'DefinedTerm',
        '@id': `${canonicalUrl}#term`,
        name: `${driveName} (${codeUpper}) Instinct`,
        description,
        inDefinedTermSet: `${canonicalOrigin}/instincts`,
      });
      if (ctx.showVisibleFaqSchema !== false) {
        extraEntities.push(buildFaqSchema(INSTINCT_HUB_FAQS[ctx.instinctId], canonicalUrl));
      }
    } else if (ctx.libraryTab === 'tritypes') {
      title = ctx.trifixCode
        ? `Tritype ${ctx.trifixCode} — Enneagram Trifix Archetype | ${BRAND_NAME}`
        : `Enneagram Tritypes (27 Trifix Stems) | ${BRAND_NAME}`;
      description = clampDescription(
        ctx.trifixCode
          ? `Explore Enneagram Tritype ${ctx.trifixCode} combinations, triad intersections, wing tilts, instinct stackings, and catalog dossiers in ${BRAND_NAME}.`
          : `Complete reference for the 27 Enneagram Trifix stems combining Heart, Head, and Gut centers, wing modifiers, and archived dossiers.`,
      );
      breadcrumbs.push({ name: 'Tritypes & Trifixes', item: canonicalUrl });
      if (ctx.showVisibleFaqSchema) {
        extraEntities.push(buildFaqSchema(TRIFIX_HUB_FAQS, canonicalUrl));
      }
    } else if (ctx.libraryTab === 'triads') {
      title = `Enneagram Triads & Groups | ${BRAND_NAME}`;
      description = clampDescription(
        `Compare Centers of Intelligence, Harmonic conflict responses, Hornevian stances, and Object Relations triads across Enneagram types 1–9.`,
      );
      breadcrumbs.push({ name: 'Triads & Groups', item: canonicalUrl });
    } else if (ctx.libraryTab === 'wings') {
      title = `Enneagram Wings (18 Wing Pairs) | ${BRAND_NAME}`;
      description = clampDescription(
        `Detailed wing reference across all 18 Enneagram pairings (1w9 through 9w1): pacing, tone, expression shift, and unaltered core fixation.`,
      );
      breadcrumbs.push({ name: 'Wings', item: canonicalUrl });
    } else if (ctx.libraryTab === 'house') {
      title = `Enneagram of Ideas | ${BRAND_NAME}`;
      description = clampDescription(
        `Primary structural framework of ${BRAND_NAME}: paired virtues and fixations, evidence-over-stereotype methodology, and 3D diagram study.`,
      );
      breadcrumbs.push({ name: 'Enneagram of Ideas', item: canonicalUrl });
    } else if (ctx.libraryTab === 'perspectives') {
      title = ctx.authorName
        ? `${ctx.authorName} — Enneagram School | ${BRAND_NAME}`
        : `Author Perspectives — Enneagram Schools | ${BRAND_NAME}`;
      description = clampDescription(
        ctx.authorName
          ? `Comparative notes on ${ctx.authorName} across centers, passions, fixations, and structural tensions with ${BRAND_NAME}.`
          : `Secondary reference comparisons across Oscar Ichazo, Claudio Naranjo, A. H. Almaas, Helen Palmer, Riso & Hudson, Sandra Maitri, John Luckovich, and Beatrice Chestnut.`,
      );
      breadcrumbs.push({ name: 'Author Perspectives', item: canonicalUrl });
    } else if (ctx.libraryTab === 'core-types') {
      title = `Enneagram Core Types (1–9) | ${BRAND_NAME}`;
      description = clampDescription(
        `Examine Enneagram Types 1 through 9: Gut, Heart, and Head centers, virtues, fixations, passions, defense mechanisms, and arrow lines.`,
      );
      breadcrumbs.push({ name: 'Core Types', item: canonicalUrl });
      extraEntities.push({
        '@type': 'DefinedTermSet',
        '@id': `${canonicalUrl}#termset`,
        name: 'Enneagram Core Types (1–9)',
        description,
        url: canonicalUrl,
      });
    } else {
      title = `The Library — Enneagram Reference | ${BRAND_NAME}`;
      description = clampDescription(
        `The primary reference library of ${BRAND_NAME}: Enneagram types 1–9, 27 trifix stems, 18 wings, triad groups, instinctual drives, and schools.`,
      );
      extraEntities.push({
        '@type': 'DefinedTermSet',
        '@id': `${canonicalUrl}#termset`,
        name: `${BRAND_NAME} Reference Library`,
        description,
        url: canonicalUrl,
      });
    }
  } else if (ctx.activeView === 'types') {
    title = `Core Enneagram Types (1–9) by Center | ${BRAND_NAME}`;
    description = clampDescription(
      `Browse published dossiers in ${BRAND_NAME} organized across Gut (8, 9, 1), Heart (2, 3, 4), and Head (5, 6, 7) centers.`,
    );
    breadcrumbs.push({ name: 'Core Types', item: canonicalUrl });
  } else if (ctx.activeView === 'typing') {
    title = `Enneagram Typing Tool — Triads & Instinct Workbench | ${BRAND_NAME}`;
    description = clampDescription(
      `Interactive Enneagram Typing Tool mapping Centers of Intelligence, Object Relations, Hornevian, and Harmonic triads with trifix and instinct discovery.`,
    );
    breadcrumbs.push({ name: 'Typing Tool', item: canonicalUrl });
    extraEntities.push({
      '@type': 'WebApplication',
      '@id': `${canonicalUrl}#app`,
      name: `${BRAND_NAME} Typing Tool`,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'All',
      url: canonicalUrl,
      description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    });
  } else if (ctx.activeView === 'lineage') {
    title = `History of the Enneagram (1910s–Present) | ${BRAND_NAME}`;
    description = clampDescription(
      `Chronological archive tracing the Enneagram from Gurdjieff and Ichazo through Naranjo, Almaas, Palmer, Riso-Hudson, and modern instinct theory.`,
    );
    breadcrumbs.push({ name: 'Historical Lineage', item: canonicalUrl });
  } else if (ctx.activeView === 'about') {
    title = `About ${BRAND_NAME} — Methodology & Diamond Hourglass`;
    description = clampDescription(
      ctx.siteSettings?.aboutSubtitle?.trim() ||
        `Created by Charlene (Sinvesintra), ${BRAND_NAME} pairs comparative case dossiers with original diamond hourglass Enneagram modeling.`,
    );
    breadcrumbs.push({ name: 'About', item: canonicalUrl });
    extraEntities.push({
      '@type': 'AboutPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: title,
      description,
      inLanguage: 'en',
      isPartOf: { '@id': `${canonicalOrigin}/#website` },
    });
  } else if (ctx.activeView === 'featured') {
    title = `Get Featured: Academic & Poetic Submissions | ${BRAND_NAME}`;
    description = clampDescription(
      `Submit an essay, theoretical breakdown, or poem to ${BRAND_NAME}. Selected contributors receive full credit, community access, and print anthology inclusion.`,
    );
    breadcrumbs.push({ name: 'Get Featured', item: canonicalUrl });
    extraEntities.push({
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: title,
      description,
      inLanguage: 'en',
      isPartOf: { '@id': `${canonicalOrigin}/#website` },
    });
  } else if (ctx.activeView === 'entertainment') {
    title = `For Entertainment — Fictional Characters | ${BRAND_NAME}`;
    description = clampDescription(
      `Fictional characters typed for fun and analysis. Completely separate from the real-world archive and Library dossiers in ${BRAND_NAME}.`,
    );
    breadcrumbs.push({ name: 'For Entertainment', item: canonicalUrl });
  } else if (ctx.activeView === 'compare') {
    title = `Compare Enneagram Dossiers Side by Side | ${BRAND_NAME}`;
    description = clampDescription(
      `Side-by-side ledger comparing core Enneagram types, wings, trifixes, instinctual stackings, and evidence across catalog dossiers.`,
    );
    breadcrumbs.push({ name: 'Compare', item: canonicalUrl });
  } else if (ctx.activeView === 'typing-manager') {
    title = `Type Analysis | ${BRAND_NAME}`;
    description = clampDescription(
      `Admin workspace for Type Analysis reviews, saved drafts, timestamped notes, and Typing Tool handoffs in ${BRAND_NAME}.`,
    );
    breadcrumbs.push({ name: 'Type Analysis', item: canonicalUrl });
  } else if (ctx.activeView === 'desk') {
    title = `Editorial Desk | ${BRAND_NAME}`;
    description = clampDescription(
      `Editorial queue, drafts, and submissions workspace in ${BRAND_NAME}.`,
    );
    breadcrumbs.push({ name: 'Editorial Desk', item: canonicalUrl });
  } else if (ctx.activeView === 'studio') {
    title = `Card Design Studio | ${BRAND_NAME}`;
    description = clampDescription(
      `Customize typography, broadsheet borders, and portrait framing across ${BRAND_NAME}.`,
    );
    breadcrumbs.push({ name: 'Card Design Studio', item: canonicalUrl });
  } else if (ctx.activeView === 'admins') {
    title = `Admin Management | ${BRAND_NAME}`;
    description = clampDescription(
      `Manage editors, directory settings, and access roles in ${BRAND_NAME}.`,
    );
    breadcrumbs.push({ name: 'Admin Management', item: canonicalUrl });
  } else if (ctx.activeView.startsWith('section:') && ctx.customSection) {
    title = `${ctx.customSection.title} | ${BRAND_NAME}`;
    description = clampDescription(
      ctx.customSection.description.trim() ||
        `Editorial dispatches and essays from ${ctx.customSection.title} in ${BRAND_NAME}.`,
    );
    ogType = 'article';
    breadcrumbs.push({ name: ctx.customSection.title, item: canonicalUrl });
  } else {
    // Catalog / Home
    extraEntities.push({
      '@type': 'CollectionPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: HOME_TITLE,
      description: HOME_DESCRIPTION,
      inLanguage: 'en',
      isPartOf: { '@id': `${canonicalOrigin}/#website` },
      about: { '@id': `${canonicalOrigin}/#organization` },
    });
  }

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${canonicalOrigin}/#organization`,
      name: BRAND_NAME,
      alternateName: BRAND_ALTERNATES,
      url: `${canonicalOrigin}/`,
      logo: {
        '@type': 'ImageObject',
        url: resolveAbsoluteAssetUrl(canonicalOrigin, '/logo.png'),
      },
      image: fallbackOgImage,
      founder: {
        '@type': 'Person',
        name: 'Charlene',
        alternateName: 'Sinvesintra',
      },
      sameAs,
    },
    {
      '@type': 'WebSite',
      '@id': `${canonicalOrigin}/#website`,
      name: BRAND_NAME,
      alternateName: BRAND_ALTERNATES,
      url: `${canonicalOrigin}/`,
      inLanguage: 'en',
      publisher: { '@id': `${canonicalOrigin}/#organization` },
      sameAs,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${canonicalOrigin}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumbs`,
      itemListElement: breadcrumbs.map((b, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: b.name,
        item: b.item,
      })),
    },
    ...extraEntities,
  ];

  return {
    title,
    description,
    canonicalUrl,
    ogType,
    ogImage,
    ogImageAlt,
    robots,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': graph,
    },
  };
}

function upsertMetaTag(
  attr: 'name' | 'property',
  key: string,
  content: string,
): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyDocumentSeo(payload: PageSeoPayload): void {
  if (typeof document === 'undefined') return;
  document.title = payload.title;
  upsertCanonicalLink(payload.canonicalUrl);
  upsertMetaTag('name', 'description', payload.description);
  upsertMetaTag('name', 'robots', payload.robots);

  upsertMetaTag('property', 'og:locale', 'en_US');
  upsertMetaTag('property', 'og:site_name', BRAND_NAME);
  upsertMetaTag('property', 'og:type', payload.ogType);
  upsertMetaTag('property', 'og:title', payload.title);
  upsertMetaTag('property', 'og:description', payload.description);
  upsertMetaTag('property', 'og:url', payload.canonicalUrl);
  upsertMetaTag('property', 'og:image', payload.ogImage);
  upsertMetaTag('property', 'og:image:alt', payload.ogImageAlt);

  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', payload.title);
  upsertMetaTag('name', 'twitter:description', payload.description);
  upsertMetaTag('name', 'twitter:image', payload.ogImage);
  upsertMetaTag('name', 'twitter:image:alt', payload.ogImageAlt);

  let script = document.getElementById('compendium-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'compendium-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload.jsonLd);
}
