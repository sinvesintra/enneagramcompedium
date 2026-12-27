import { useSyncExternalStore } from 'react';
import {
  CENTER_OPTIONS,
  CENTERS_FURTHER_NOTICE,
  INSTINCT_INFO,
  TRIAD_SYSTEMS,
  type CenterId,
  type CenterOption,
  type CenterTriadSystem,
  type CenterTriadSystemId,
  type InstinctCode,
} from '../data/typingToolData';

export const EDITORIAL_SITE_STORAGE_KEY = 'enneagram-editorial-site-config-v1';

export type BuiltinReaderNavId = 'catalog' | 'library' | 'typing' | 'lineage' | 'about';

export interface NavItemEditorialConfig {
  label: string;
  mastheadBadge: string;
  hidden: boolean;
}

export interface CatalogEditorialConfig {
  kicker: string;
  title: string;
  description: string;
  typingNextTitle: string;
  leadSpotlightBadge: string;
  tabs: {
    all: string;
    popular: string;
    fictional: string;
    community: string;
    compare: string;
  };
}

export interface TypesGuideEditorialConfig {
  kicker: string;
  title: string;
  description: string;
  centers: {
    gut: { label: string; subtitle: string };
    heart: { label: string; subtitle: string };
    head: { label: string; subtitle: string };
  };
}

export interface CompareEditorialConfig {
  kicker: string;
  title: string;
  description: string;
  entryALabel: string;
  entryBLabel: string;
}

export interface LineageEditorialConfig {
  kicker: string;
  title: string;
  subtitle: string;
}

export interface ToolEditorialConfig {
  kicker: string;
  title: string;
  tabTriads: string;
  tabProfile: string;
  tabVideo: string;
  centersRowTitle: string;
  centersRowSubtitle: string;
  centersFurtherNotice: string;
  centers: CenterOption[];
  triadSystems: CenterTriadSystem[];
  instinctCards: Array<{ code: InstinctCode; label: string; summary: string }>;
}

export interface EditorialSiteConfig {
  nav: Record<BuiltinReaderNavId, NavItemEditorialConfig>;
  catalog: CatalogEditorialConfig;
  typesGuide: TypesGuideEditorialConfig;
  compare: CompareEditorialConfig;
  lineage: LineageEditorialConfig;
  tool: ToolEditorialConfig;
}

function cloneDefaultCenters(): CenterOption[] {
  return CENTER_OPTIONS.map((c) => ({
    ...c,
    types: [...c.types],
    expressions: c.expressions.map((e) => ({ ...e })),
  }));
}

function cloneDefaultTriadSystems(): CenterTriadSystem[] {
  return TRIAD_SYSTEMS.map((s) => ({
    ...s,
    options: s.options.map((o) => ({
      ...o,
      types: [...o.types],
      byCenter: { ...o.byCenter },
    })),
  }));
}

function cloneDefaultInstinctCards(): Array<{ code: InstinctCode; label: string; summary: string }> {
  return INSTINCT_INFO.map((item) => ({ ...item }));
}

export function getDefaultEditorialSiteConfig(): EditorialSiteConfig {
  return {
    nav: {
      catalog: {
        label: 'Catalog',
        mastheadBadge: 'Catalog · 9 Types',
        hidden: false,
      },
      library: {
        label: 'Library',
        mastheadBadge: 'Library · Enneagram Guide',
        hidden: false,
      },
      typing: {
        label: 'Typing Guide',
        mastheadBadge: 'Typing Guide',
        hidden: false,
      },
      lineage: {
        label: 'History',
        mastheadBadge: 'Enneagram History',
        hidden: false,
      },
      about: {
        label: 'About',
        mastheadBadge: 'Colophon · About',
        hidden: false,
      },
    },
    catalog: {
      kicker: 'Browse Enneagram Profiles',
      title: 'Browse Profiles',
      description: 'Explore people and characters by Enneagram type.',
      typingNextTitle: 'Profiles Coming Soon',
      leadSpotlightBadge: 'Featured Profile',
      tabs: {
        all: 'All Profiles',
        popular: 'Public Figures',
        community: 'Community',
        fictional: 'Fictional Characters',
        compare: 'Compare',
      },
    },
    typesGuide: {
      kicker: 'A Guide to the 9 Types',
      title: 'The 9 Types',
      description: 'Explore each type and the three groups they belong to.',
      centers: {
        gut: { label: 'Gut Types', subtitle: 'Action, instinct, and personal boundaries' },
        heart: { label: 'Heart Types', subtitle: 'Feelings, identity, and connection' },
        head: { label: 'Head Types', subtitle: 'Thinking, safety, and understanding' },
      },
    },
    compare: {
      kicker: 'Compare Two Profiles',
      title: 'Compare',
      description:
        'Choose two profiles to see how their types, three-type patterns, and instincts differ.',
      entryALabel: 'First profile',
      entryBLabel: 'Second profile',
    },
    lineage: {
      kicker: 'Enneagram History · 1910s to Today',
      title: 'History of the Enneagram',
      subtitle: 'How the Enneagram has changed from its early roots to the present day',
    },
    tool: {
      kicker: 'A Step-by-Step Enneagram Typing Guide',
      title: 'Typing Guide',
      tabTriads: '1. Type Groups',
      tabProfile: '2. Type & Instincts',
      tabVideo: '3. Video Notes',
      centersRowTitle: 'Three Ways of Seeing',
      centersRowSubtitle: 'Heart (feeling), Head (thinking), Gut (instinct)',
      centersFurtherNotice: CENTERS_FURTHER_NOTICE.replace(/—/g, ':'),
      centers: cloneDefaultCenters(),
      triadSystems: cloneDefaultTriadSystems().map((sys) => ({
        ...sys,
        furtherNotice: sys.furtherNotice ? sys.furtherNotice.replace(/—/g, ':') : sys.furtherNotice,
      })),
      instinctCards: cloneDefaultInstinctCards(),
    },
  };
}

function safeStr(val: unknown, fallback: string, maxLen = 600): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function safeOptionalStr(val: unknown, fallback: string, maxLen = 600): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

export function sanitizeEditorialSiteConfig(raw: unknown): EditorialSiteConfig {
  const def = getDefaultEditorialSiteConfig();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;

  if (obj.nav && typeof obj.nav === 'object') {
    const n = obj.nav as Record<string, unknown>;
    (['catalog', 'library', 'typing', 'lineage', 'about'] as const).forEach((id) => {
      const item = n[id];
      if (item && typeof item === 'object') {
        const r = item as Record<string, unknown>;
        def.nav[id] = {
          label: safeStr(r.label, def.nav[id].label, 48),
          mastheadBadge: safeStr(r.mastheadBadge, def.nav[id].mastheadBadge, 64),
          hidden: typeof r.hidden === 'boolean' ? r.hidden : def.nav[id].hidden,
        };
      }
    });
  }

  if (obj.catalog && typeof obj.catalog === 'object') {
    const c = obj.catalog as Record<string, unknown>;
    const tabsRaw =
      c.tabs && typeof c.tabs === 'object' ? (c.tabs as Record<string, unknown>) : {};
    def.catalog = {
      kicker: safeStr(c.kicker, def.catalog.kicker, 120),
      title: safeStr(c.title, def.catalog.title, 100),
      description: safeOptionalStr(c.description, def.catalog.description, 400),
      typingNextTitle: safeStr(c.typingNextTitle, def.catalog.typingNextTitle, 80),
      leadSpotlightBadge: safeStr(c.leadSpotlightBadge, def.catalog.leadSpotlightBadge, 60),
      tabs: {
        all: safeStr(tabsRaw.all, def.catalog.tabs.all, 48),
        popular: safeStr(tabsRaw.popular, def.catalog.tabs.popular, 48),
        fictional: safeStr(tabsRaw.fictional, def.catalog.tabs.fictional, 48),
        community: safeStr(tabsRaw.community, def.catalog.tabs.community, 48),
        compare: safeStr(tabsRaw.compare, def.catalog.tabs.compare, 48),
      },
    };
  }

  if (obj.typesGuide && typeof obj.typesGuide === 'object') {
    const tg = obj.typesGuide as Record<string, unknown>;
    const centersRaw =
      tg.centers && typeof tg.centers === 'object'
        ? (tg.centers as Record<string, unknown>)
        : {};
    const gutRaw =
      centersRaw.gut && typeof centersRaw.gut === 'object'
        ? (centersRaw.gut as Record<string, unknown>)
        : {};
    const heartRaw =
      centersRaw.heart && typeof centersRaw.heart === 'object'
        ? (centersRaw.heart as Record<string, unknown>)
        : {};
    const headRaw =
      centersRaw.head && typeof centersRaw.head === 'object'
        ? (centersRaw.head as Record<string, unknown>)
        : {};
    def.typesGuide = {
      kicker: safeStr(tg.kicker, def.typesGuide.kicker, 120),
      title: safeStr(tg.title, def.typesGuide.title, 100),
      description: safeOptionalStr(tg.description, def.typesGuide.description, 400),
      centers: {
        gut: {
          label: safeStr(gutRaw.label, def.typesGuide.centers.gut.label, 80),
          subtitle: safeStr(gutRaw.subtitle, def.typesGuide.centers.gut.subtitle, 160),
        },
        heart: {
          label: safeStr(heartRaw.label, def.typesGuide.centers.heart.label, 80),
          subtitle: safeStr(heartRaw.subtitle, def.typesGuide.centers.heart.subtitle, 160),
        },
        head: {
          label: safeStr(headRaw.label, def.typesGuide.centers.head.label, 80),
          subtitle: safeStr(headRaw.subtitle, def.typesGuide.centers.head.subtitle, 160),
        },
      },
    };
  }

  if (obj.compare && typeof obj.compare === 'object') {
    const cmp = obj.compare as Record<string, unknown>;
    def.compare = {
      kicker: safeStr(cmp.kicker, def.compare.kicker, 120),
      title: safeStr(cmp.title, def.compare.title, 100),
      description: safeStr(cmp.description, def.compare.description, 400),
      entryALabel: safeStr(cmp.entryALabel, def.compare.entryALabel, 48),
      entryBLabel: safeStr(cmp.entryBLabel, def.compare.entryBLabel, 48),
    };
  }

  if (obj.lineage && typeof obj.lineage === 'object') {
    const ln = obj.lineage as Record<string, unknown>;
    def.lineage = {
      kicker: safeStr(ln.kicker, def.lineage.kicker, 120),
      title: safeStr(ln.title, def.lineage.title, 120),
      subtitle: safeStr(ln.subtitle, def.lineage.subtitle, 300),
    };
  }

  if (obj.tool && typeof obj.tool === 'object') {
    const t = obj.tool as Record<string, unknown>;
    let centers = def.tool.centers;
    if (Array.isArray(t.centers)) {
      const map = new Map<CenterId, Record<string, unknown>>();
      for (const c of t.centers) {
        if (c && typeof c === 'object' && typeof (c as { id?: unknown }).id === 'string') {
          map.set((c as { id: CenterId }).id, c as Record<string, unknown>);
        }
      }
      centers = def.tool.centers.map((base) => {
        const patch = map.get(base.id);
        if (!patch) return base;
        const exprPatchMap = new Map<string, string>();
        if (Array.isArray(patch.expressions)) {
          for (const expr of patch.expressions) {
            if (
              expr &&
              typeof expr === 'object' &&
              typeof (expr as { id?: unknown }).id === 'string' &&
              typeof (expr as { label?: unknown }).label === 'string'
            ) {
              exprPatchMap.set((expr as { id: string }).id, (expr as { label: string }).label);
            }
          }
        }
        return {
          ...base,
          label: safeStr(patch.label, base.label, 60),
          emotion: safeStr(patch.emotion, base.emotion, 80),
          summary: safeStr(patch.summary, base.summary, 600),
          expressions: base.expressions.map((expr) => ({
            ...expr,
            label: safeStr(exprPatchMap.get(expr.id), expr.label, 120),
          })),
        };
      });
    }

    let triadSystems = def.tool.triadSystems;
    if (Array.isArray(t.triadSystems)) {
      const sysMap = new Map<CenterTriadSystemId, Record<string, unknown>>();
      for (const sys of t.triadSystems) {
        if (sys && typeof sys === 'object' && typeof (sys as { id?: unknown }).id === 'string') {
          sysMap.set((sys as { id: CenterTriadSystemId }).id, sys as Record<string, unknown>);
        }
      }
      triadSystems = def.tool.triadSystems.map((base) => {
        const patch = sysMap.get(base.id);
        if (!patch) return base;
        const optMap = new Map<string, Record<string, unknown>>();
        if (Array.isArray(patch.options)) {
          for (const opt of patch.options) {
            if (opt && typeof opt === 'object' && typeof (opt as { id?: unknown }).id === 'string') {
              optMap.set((opt as { id: string }).id, opt as Record<string, unknown>);
            }
          }
        }
        return {
          ...base,
          title: safeStr(patch.title, base.title, 80),
          introSummary: safeOptionalStr(patch.introSummary, base.introSummary ?? '', 600),
          furtherNotice: safeOptionalStr(patch.furtherNotice, base.furtherNotice ?? '', 600),
          options: base.options.map((opt) => {
            const oPatch = optMap.get(opt.id);
            if (!oPatch) return opt;
            return {
              ...opt,
              label: safeStr(oPatch.label, opt.label, 60),
              summary: safeStr(oPatch.summary, opt.summary, 600),
            };
          }),
        };
      });
    }

    let instinctCards = def.tool.instinctCards;
    if (Array.isArray(t.instinctCards)) {
      const cardMap = new Map<InstinctCode, Record<string, unknown>>();
      for (const item of t.instinctCards) {
        if (
          item &&
          typeof item === 'object' &&
          typeof (item as { code?: unknown }).code === 'string'
        ) {
          cardMap.set((item as { code: InstinctCode }).code, item as Record<string, unknown>);
        }
      }
      instinctCards = def.tool.instinctCards.map((base) => {
        const patch = cardMap.get(base.code);
        if (!patch) return base;
        return {
          ...base,
          label: safeStr(patch.label, base.label, 60),
          summary: safeStr(patch.summary, base.summary, 300),
        };
      });
    }

    def.tool = {
      kicker: safeStr(t.kicker, def.tool.kicker, 120),
      title: safeStr(t.title, def.tool.title, 80),
      tabTriads: safeStr(t.tabTriads, def.tool.tabTriads, 80),
      tabProfile: safeStr(t.tabProfile, def.tool.tabProfile, 80),
      tabVideo: safeStr(t.tabVideo, def.tool.tabVideo, 80),
      centersRowTitle: safeStr(t.centersRowTitle, def.tool.centersRowTitle, 100),
      centersRowSubtitle: safeStr(t.centersRowSubtitle, def.tool.centersRowSubtitle, 160),
      centersFurtherNotice: safeStr(t.centersFurtherNotice, def.tool.centersFurtherNotice, 600),
      centers,
      triadSystems,
      instinctCards,
    };
  }

  return def;
}

let cachedConfig: EditorialSiteConfig | null = null;
const listeners = new Set<() => void>();

export function loadEditorialSiteConfig(): EditorialSiteConfig {
  if (cachedConfig) return cachedConfig;
  try {
    const raw = window.localStorage.getItem(EDITORIAL_SITE_STORAGE_KEY);
    if (!raw) {
      cachedConfig = getDefaultEditorialSiteConfig();
      return cachedConfig;
    }
    cachedConfig = sanitizeEditorialSiteConfig(JSON.parse(raw));
    return cachedConfig;
  } catch {
    cachedConfig = getDefaultEditorialSiteConfig();
    return cachedConfig;
  }
}

export function saveEditorialSiteConfig(next: EditorialSiteConfig): EditorialSiteConfig {
  const sanitized = sanitizeEditorialSiteConfig(next);
  cachedConfig = sanitized;
  try {
    window.localStorage.setItem(EDITORIAL_SITE_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((l) => l());
  return sanitized;
}

export function updateEditorialSiteConfig(
  updater: (prev: EditorialSiteConfig) => EditorialSiteConfig,
): EditorialSiteConfig {
  const prev = loadEditorialSiteConfig();
  return saveEditorialSiteConfig(updater(prev));
}

export function resetEditorialSiteConfig(): EditorialSiteConfig {
  const def = getDefaultEditorialSiteConfig();
  cachedConfig = def;
  try {
    window.localStorage.removeItem(EDITORIAL_SITE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  listeners.forEach((l) => l());
  return def;
}

export function buildEditorialSiteExportPayload(config: EditorialSiteConfig) {
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: 'editorial-site-config-v1',
    data: config,
  };
}

export function parseEditorialSiteImportPayload(rawText: string): EditorialSiteConfig {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure.');
  }
  const source =
    parsed.schemaVersion === 'editorial-site-config-v1' &&
    parsed.data &&
    typeof parsed.data === 'object'
      ? parsed.data
      : parsed;
  return saveEditorialSiteConfig(sanitizeEditorialSiteConfig(source));
}

function subscribeEditorialSiteConfig(listener: () => void): () => void {
  listeners.add(listener);
  function handleStorage(e: StorageEvent) {
    if (e.key === EDITORIAL_SITE_STORAGE_KEY) {
      cachedConfig = null;
      listener();
    }
  }
  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function useEditorialSiteConfig(): EditorialSiteConfig {
  return useSyncExternalStore(
    subscribeEditorialSiteConfig,
    loadEditorialSiteConfig,
    getDefaultEditorialSiteConfig,
  );
}
