import type { ActiveNav, CoreType, DeskTab } from '../types/enneagram';
import type { InstinctId, LibraryTabId } from './libraryStore';

export const DEFAULT_CANONICAL_ORIGIN = 'https://enneagramcompendium.com';

const CORE_TYPE_SET = new Set<string>(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
const INSTINCT_SET = new Set<string>(['sp', 'so', 'sx']);
const DESK_TAB_SET = new Set<string>(['queue', 'submissions', 'drafts', 'archive', 'all']);

export interface ParsedAppRoute {
  activeView: ActiveNav;
  libraryTab: LibraryTabId | null;
  typeCode: CoreType | null;
  instinctId: InstinctId | null;
  authorSlug: string | null;
  trifixCode: string | null;
  trifixStack: string | null;
  entryId: string | null;
  compareLeftId: string | null;
  compareRightId: string | null;
  deskTab: DeskTab;
  hasCatalogFilterParams: boolean;
  isPrivateRoute: boolean;
}

export function normalizeCanonicalOrigin(raw: string | undefined | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed.startsWith('MY_')) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (isAiStudioOrLocalHostname(parsed.hostname)) return null;
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function isAiStudioOrLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost')
  ) {
    return true;
  }
  if (
    host.startsWith('ais-dev-') ||
    host.startsWith('ais-pre-') ||
    host.endsWith('.run.app') ||
    host.endsWith('.aistudio.google.com')
  ) {
    return true;
  }
  return false;
}

export function isPreviewOrStagingHostname(hostname: string, canonicalOrigin: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (isAiStudioOrLocalHostname(host)) return true;
  try {
    const canonicalHost = new URL(canonicalOrigin).hostname.toLowerCase();
    const stripWww = (h: string) => (h.startsWith('www.') ? h.slice(4) : h);
    if (host === canonicalHost || stripWww(host) === stripWww(canonicalHost)) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

export function resolveCanonicalOrigin(candidates?: {
  canonicalOrigin?: string | null;
  productionUrl?: string | null;
  appUrl?: string | null;
}): string {
  const viteCanonical =
    typeof import.meta !== 'undefined' &&
    typeof (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_CANONICAL_ORIGIN === 'string'
      ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_CANONICAL_ORIGIN
      : undefined;

  const list = [
    candidates?.canonicalOrigin,
    viteCanonical,
    candidates?.productionUrl,
    candidates?.appUrl,
  ];
  for (const item of list) {
    const normalized = normalizeCanonicalOrigin(item);
    if (normalized) return normalized;
  }
  return DEFAULT_CANONICAL_ORIGIN;
}

export function safeDecodeSegment(raw: string): string {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export function parseAppRoute(pathname: string, search: string): ParsedAppRoute {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const segments = cleanPath === '/' ? [] : cleanPath.slice(1).split('/').map(safeDecodeSegment);
  const params = new URLSearchParams(search || '');

  const viewParam = (params.get('view') || '').trim().toLowerCase();
  const tabParam = (params.get('tab') || '').trim().toLowerCase();
  const typeParam = (params.get('type') || '').trim();
  const instinctParam = (params.get('instinct') || '').trim().toLowerCase();
  const authorParam = (params.get('author') || '').trim() || null;
  const entryParam = (params.get('entry') || '').trim() || null;
  const leftParam = (params.get('left') || '').trim() || null;
  const rightParam = (params.get('right') || '').trim() || null;
  const trifixParam = (params.get('trifix') || params.get('tritype') || '').trim() || null;
  const stackParam = (params.get('stack') || '').trim() || null;
  const sectionParam = (params.get('section') || '').trim() || null;

  const hasCatalogFilterParams = Boolean(
    params.get('q') ||
      params.get('core') ||
      params.get('expanded') ||
      params.get('cat') ||
      params.get('triad') ||
      params.get('video'),
  );

  let activeView: ActiveNav = cleanPath === '/' ? 'library' : 'lineage';
  let libraryTab: LibraryTabId | null = cleanPath === '/' ? 'house' : null;
  let typeCode: CoreType | null = CORE_TYPE_SET.has(typeParam) ? (typeParam as CoreType) : null;
  let instinctId: InstinctId | null = INSTINCT_SET.has(instinctParam)
    ? (instinctParam as InstinctId)
    : null;
  let authorSlug: string | null = authorParam;
  let trifixCode: string | null = trifixParam;
  const trifixStack: string | null = stackParam;
  let entryId: string | null = entryParam;
  const compareLeftId: string | null = leftParam;
  const compareRightId: string | null = rightParam;
  let deskTab: DeskTab = DESK_TAB_SET.has(tabParam) ? (tabParam as DeskTab) : 'queue';

  // Path-based clean routes take priority when matched
  const head = (segments[0] || '').toLowerCase();
  const sub = segments[1] || '';

  if (head === 'entry' && sub) {
    entryId = sub;
    activeView = 'catalog';
  } else if (head === 'types') {
    if (CORE_TYPE_SET.has(sub)) {
      activeView = 'library';
      libraryTab = 'core-types';
      typeCode = sub as CoreType;
    } else {
      activeView = 'types';
    }
  } else if (head === 'instincts') {
    activeView = 'library';
    libraryTab = 'instincts';
    if (INSTINCT_SET.has(sub.toLowerCase())) {
      instinctId = sub.toLowerCase() as InstinctId;
    }
  } else if (head === 'trifix' || head === 'tritypes') {
    activeView = 'library';
    libraryTab = 'tritypes';
    if (sub && /^\d{3}$/.test(sub)) {
      trifixCode = sub;
    }
  } else if (head === 'triads') {
    activeView = 'library';
    libraryTab = 'triads';
  } else if (head === 'wings') {
    activeView = 'library';
    libraryTab = 'wings';
  } else if (head === 'ideas') {
    activeView = 'library';
    libraryTab = 'house';
  } else if (head === 'perspectives' || head === 'authors') {
    activeView = 'library';
    libraryTab = 'perspectives';
    if (sub) authorSlug = sub;
  } else if (head === 'library') {
    activeView = 'library';
    const subLower = sub.toLowerCase();
    if (subLower === 'core-types') {
      libraryTab = 'core-types';
    } else if (subLower === 'triads') {
      libraryTab = 'triads';
    } else if (subLower === 'tritypes' || subLower === 'trifix') {
      libraryTab = 'tritypes';
    } else if (subLower === 'wings') {
      libraryTab = 'wings';
    } else if (subLower === 'movement' || subLower === 'wom') {
      libraryTab = 'movement';
    } else if (subLower === 'instincts') {
      libraryTab = 'instincts';
    } else if (subLower === 'ideas' || subLower === 'house') {
      libraryTab = 'house';
    } else if (subLower === 'perspectives' || subLower === 'authors') {
      libraryTab = 'perspectives';
    }
  } else if (head === 'tool' || head === 'typing') {
    activeView = 'typing';
  } else if (head === 'catalog') {
    activeView = 'catalog';
  } else if (head === 'lineage' || head === 'history') {
    activeView = 'lineage';
  } else if (head === 'about') {
    activeView = 'about';
  } else if (head === 'get-featured' || head === 'featured' || head === 'submit-writing') {
    activeView = 'featured';
  } else if (head === 'entertainment' || head === 'for-entertainment') {
    activeView = 'entertainment';
  } else if (head === 'compare') {
    activeView = 'compare';
  } else if (head === 'section' && sub) {
    activeView = `section:${sub}`;
  } else if (
    head === 'desk' ||
    head === 'queue' ||
    head === 'submissions' ||
    head === 'drafts' ||
    head === 'archive'
  ) {
    activeView = 'desk';
    if (head === 'desk') {
      const subLower = sub.toLowerCase();
      if (DESK_TAB_SET.has(subLower)) {
        deskTab = subLower as DeskTab;
      }
    } else if (DESK_TAB_SET.has(head)) {
      deskTab = head as DeskTab;
    }
  } else if (head === 'studio') {
    activeView = 'studio';
  } else if (head === 'typing-manager' || head === 'profiles-manager') {
    activeView = 'typing-manager';
  } else if (head === 'admins' || head === 'settings') {
    activeView = 'admins';
  } else {
    // Query-param routing fallback (?view=..., ?section=..., ?entry=..., etc.)
    if (sectionParam) {
      activeView = `section:${sectionParam}`;
    } else if (viewParam === 'library' || viewParam === 'trifix' || viewParam === 'tritypes' || trifixParam) {
      activeView = 'library';
      if (viewParam === 'trifix' || viewParam === 'tritypes' || trifixParam) {
        libraryTab = 'tritypes';
      } else if (tabParam === 'authors' || tabParam === 'perspectives') {
        libraryTab = 'perspectives';
      } else if (
        tabParam === 'core-types' ||
        tabParam === 'triads' ||
        tabParam === 'wings' ||
        tabParam === 'movement' ||
        tabParam === 'instincts' ||
        tabParam === 'house'
      ) {
        libraryTab = tabParam;
      } else if (tabParam === 'wom') {
        libraryTab = 'movement';
      } else if (typeCode) {
        libraryTab = 'core-types';
      } else if (instinctId) {
        libraryTab = 'instincts';
      }
    } else if (viewParam === 'types') {
      if (typeCode) {
        activeView = 'library';
        libraryTab = 'core-types';
      } else {
        activeView = 'types';
      }
    } else if (viewParam === 'typing' || viewParam === 'tool') {
      activeView = 'typing';
    } else if (viewParam === 'catalog') {
      activeView = 'catalog';
    } else if (viewParam === 'lineage' || viewParam === 'history') {
      activeView = 'lineage';
    } else if (viewParam === 'about') {
      activeView = 'about';
    } else if (viewParam === 'get-featured' || viewParam === 'featured' || viewParam === 'submit-writing') {
      activeView = 'featured';
    } else if (viewParam === 'entertainment' || viewParam === 'for-entertainment') {
      activeView = 'entertainment';
    } else if (viewParam === 'compare' || Boolean(leftParam && rightParam)) {
      activeView = 'compare';
    } else if (
      viewParam === 'desk' ||
      viewParam === 'queue' ||
      viewParam === 'submissions' ||
      viewParam === 'drafts' ||
      viewParam === 'archive'
    ) {
      activeView = 'desk';
      if (viewParam !== 'desk' && DESK_TAB_SET.has(viewParam)) {
        deskTab = viewParam as DeskTab;
      }
    } else if (viewParam === 'studio') {
      activeView = 'studio';
    } else if (viewParam === 'typing-manager' || viewParam === 'profiles-manager') {
      activeView = 'typing-manager';
    } else if (viewParam === 'admins') {
      activeView = 'admins';
    } else if (hasCatalogFilterParams || entryParam) {
      activeView = 'catalog';
    }
  }

  const isPrivateRoute =
    activeView === 'typing' ||
    activeView === 'desk' ||
    activeView === 'studio' ||
    activeView === 'typing-manager' ||
    activeView === 'admins';

  return {
    activeView,
    libraryTab,
    typeCode,
    instinctId,
    authorSlug,
    trifixCode,
    trifixStack,
    entryId,
    compareLeftId,
    compareRightId,
    deskTab,
    hasCatalogFilterParams,
    isPrivateRoute,
  };
}

export function buildCanonicalPath(opts: {
  activeView: ActiveNav;
  libraryTab?: LibraryTabId | null;
  typeCode?: CoreType | null;
  instinctId?: InstinctId | null;
  authorSlug?: string | null;
  trifixCode?: string | null;
  entryId?: string | null;
}): string {
  if (opts.entryId) {
    return `/entry/${encodeURIComponent(opts.entryId)}`;
  }

  const view = opts.activeView;
  if (view.startsWith('section:')) {
    const slug = view.slice('section:'.length);
    return slug ? `/section/${encodeURIComponent(slug)}` : '/';
  }

  if (view === 'types') return '/types';
  if (view === 'typing') return '/tool';
  if (view === 'catalog') return '/catalog';
  if (view === 'lineage') return '/';
  if (view === 'about') return '/about';
  if (view === 'featured') return '/get-featured';
  if (view === 'entertainment') return '/entertainment';
  if (view === 'compare') return '/compare';
  if (view === 'desk') return '/desk';
  if (view === 'studio') return '/studio';
  if (view === 'typing-manager') return '/typing-manager';
  if (view === 'admins') return '/admins';

  if (view === 'library') {
    if (opts.libraryTab === 'core-types' && opts.typeCode) {
      return `/types/${opts.typeCode}`;
    }
    if (opts.libraryTab === 'instincts' && opts.instinctId) {
      return `/instincts/${opts.instinctId}`;
    }
    if (opts.libraryTab === 'perspectives') {
      return opts.authorSlug
        ? `/perspectives/${encodeURIComponent(opts.authorSlug)}`
        : '/perspectives';
    }
    if (opts.libraryTab === 'tritypes') {
      return opts.trifixCode ? `/trifix/${encodeURIComponent(opts.trifixCode)}` : '/trifix';
    }
    if (opts.libraryTab === 'triads') return '/triads';
    if (opts.libraryTab === 'wings') return '/wings';
    if (opts.libraryTab === 'house') return '/ideas';
    if (opts.libraryTab === 'core-types') return '/library/core-types';
    if (opts.libraryTab === 'instincts') return '/instincts';
    return '/library';
  }

  return '/';
}
