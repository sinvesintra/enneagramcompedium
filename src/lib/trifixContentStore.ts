import type { CoreType } from '../types/enneagram';
import {
  CENTER_OVERVIEW,
  GUT_FIXES,
  GUT_GROUP_META,
  POINT_GIFT_ISSUE_LIST,
  SCHOOL_DIVERGENCE_NOTE,
  TRIFIX_GLOSSARY,
  type GlossaryCenterGroup,
  type GlossaryTerm,
  type GutFix,
  type GutGroupMeta,
  type PointGiftIssue,
  type TritypeProfile,
  TRITYPE_PROFILES,
} from './tritypes';

export const TRIFIX_CONTENT_STORAGE_KEY = 'enneagram-trifix-content-v1';

export interface GutTriadsRationale {
  title: string;
  paragraphs: string[];
}

export interface TrifixHeaderMeta {
  embeddedKicker: string;
  kicker: string;
  title: string;
  embeddedDescription: string;
  description: string;
  referenceTableTitle: string;
  referenceTableSubtitle: string;
  glossarySectionTitle: string;
  glossarySectionSubtitle: string;
}

export interface TrifixCenterOverviewItem {
  id: 'Gut' | 'Heart' | 'Head';
  title: string;
  types: string;
  drive: string;
  description: string;
}

export const DEFAULT_GUT_TRIADS_RATIONALE: GutTriadsRationale = {
  title: 'Why Gut Triads',
  paragraphs: [
    'The Gut center (points 8, 9, and 1) governs autonomy, personal boundaries, anger, and how energy enters action. It sets the baseline somatic stance before Heart (2, 3, 4) or Head (5, 6, 7) shape image, feeling, or analysis.',
    'Grouping the 27 trifix stems into three Gut triads (Gut 1, Gut 8, and Gut 9) makes scanning faster and keeps stems that share the same instinctual friction response side by side.',
    'Secondary note: Heart-led or Head-led groupings remain useful comparative lenses for tracking emotional posture or cognitive defense, without altering the underlying 27-stem data model.',
  ],
};

export const DEFAULT_TRIFIX_HEADER_META: TrifixHeaderMeta = {
  embeddedKicker: '27 Trifix Stems & Gut Triads',
  kicker: 'Section II · 27 Trifix Stems',
  title: 'The 27 Trifix',
  embeddedDescription:
    'One point from each center (Gut, Heart, and Head), organized across three Gut triads with Virtue and Fixation terminology, lead-order nuances, and stress vs. integration notes.',
  description:
    'One point from each center (Gut, Heart, and Head), encoded by functional virtue and structural fixation across 27 stems and 162 lead-order vectors.',
  referenceTableTitle: 'Point 1 to 9 Virtue / Fixation Reference Table & Center Mechanics',
  referenceTableSubtitle: '3 centers × 3 points = 27 stems · ordered lead vectors & cross-ideator notes',
  glossarySectionTitle: 'Glossary · Virtues & Fixations (18 Terms)',
  glossarySectionSubtitle: 'Core definitions grouped by Gut, Heart, and Head centers',
};

export interface TrifixContentState {
  headerMeta: TrifixHeaderMeta;
  gutTriadsRationale: GutTriadsRationale;
  centerOverview: TrifixCenterOverviewItem[];
  pointReference: PointGiftIssue[];
  schoolDivergenceNote: string;
  gutMeta: Record<GutFix, GutGroupMeta>;
  profiles: TritypeProfile[];
  glossary: GlossaryCenterGroup[];
}

export interface TrifixExportPayload {
  exportedAt: string;
  taxonomy: 'Virtue/Fixation Table v1' | 'Virtue/Fixation Matrix v1';
  headerMeta?: TrifixHeaderMeta;
  whyGutTriads?: GutTriadsRationale;
  centerOverview?: TrifixCenterOverviewItem[];
  pointReference?: PointGiftIssue[];
  schoolDivergenceNote?: string;
  gutTriads: Record<GutFix, GutGroupMeta>;
  glossary: GlossaryCenterGroup[];
  stems: TritypeProfile[];
}

interface StoredOverrides {
  headerMeta?: Partial<TrifixHeaderMeta>;
  gutTriadsRationale?: Partial<GutTriadsRationale>;
  centerOverview?: TrifixCenterOverviewItem[];
  pointReference?: Partial<PointGiftIssue>[];
  schoolDivergenceNote?: string;
  gutMeta?: Partial<Record<GutFix, Partial<GutGroupMeta>>>;
  stems?: Record<string, Partial<TritypeProfile>>;
  glossaryTerms?: Record<string, { term?: string; definition?: string } | string>;
}

function cloneHeaderMeta(): TrifixHeaderMeta {
  return { ...DEFAULT_TRIFIX_HEADER_META };
}

function cloneGutTriadsRationale(): GutTriadsRationale {
  return {
    title: DEFAULT_GUT_TRIADS_RATIONALE.title,
    paragraphs: [...DEFAULT_GUT_TRIADS_RATIONALE.paragraphs],
  };
}

function cloneCenterOverview(): TrifixCenterOverviewItem[] {
  return CENTER_OVERVIEW.map((c) => ({ ...c }));
}

function clonePointReference(): PointGiftIssue[] {
  return POINT_GIFT_ISSUE_LIST.map((item) => ({ ...item }));
}

function cloneGlossary(groups: readonly GlossaryCenterGroup[]): GlossaryCenterGroup[] {
  return groups.map((group) => ({
    ...group,
    terms: group.terms.map((t) => ({ ...t })),
  }));
}

function cloneGutMeta(): Record<GutFix, GutGroupMeta> {
  return {
    '1': { ...GUT_GROUP_META['1'] },
    '8': { ...GUT_GROUP_META['8'] },
    '9': { ...GUT_GROUP_META['9'] },
  };
}

function cloneProfiles(): TritypeProfile[] {
  return TRITYPE_PROFILES.map((p) => ({
    ...p,
    leadOrderNuance: { ...p.leadOrderNuance },
    stressIntegration: { ...p.stressIntegration },
    legacyAliases: [...p.legacyAliases],
    strengths: [...p.strengths] as [string, string, string],
    blindSpots: [...p.blindSpots] as [string, string, string],
  }));
}

export function getDefaultTrifixContent(): TrifixContentState {
  return {
    headerMeta: cloneHeaderMeta(),
    gutTriadsRationale: cloneGutTriadsRationale(),
    centerOverview: cloneCenterOverview(),
    pointReference: clonePointReference(),
    schoolDivergenceNote: SCHOOL_DIVERGENCE_NOTE,
    gutMeta: cloneGutMeta(),
    profiles: cloneProfiles(),
    glossary: cloneGlossary(TRIFIX_GLOSSARY),
  };
}

function safeString(val: unknown, fallback: string, maxLen = 1200): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

export function sanitizeTrifixHeaderMeta(raw: unknown): TrifixHeaderMeta {
  const base = cloneHeaderMeta();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  return {
    embeddedKicker: safeString(obj.embeddedKicker, base.embeddedKicker, 120),
    kicker: safeString(obj.kicker, base.kicker, 120),
    title: safeString(obj.title, base.title, 120),
    embeddedDescription: safeString(obj.embeddedDescription, base.embeddedDescription, 600),
    description: safeString(obj.description, base.description, 600),
    referenceTableTitle: safeString(obj.referenceTableTitle, base.referenceTableTitle, 160),
    referenceTableSubtitle: safeString(obj.referenceTableSubtitle, base.referenceTableSubtitle, 200),
    glossarySectionTitle: safeString(obj.glossarySectionTitle, base.glossarySectionTitle, 160),
    glossarySectionSubtitle: safeString(
      obj.glossarySectionSubtitle,
      base.glossarySectionSubtitle,
      200,
    ),
  };
}

export function sanitizeGutTriadsRationale(raw: unknown): GutTriadsRationale {
  const base = cloneGutTriadsRationale();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  const title = safeString(obj.title, base.title, 120);
  let paragraphs = base.paragraphs;
  if (Array.isArray(obj.paragraphs)) {
    const cleaned = obj.paragraphs
      .filter((p): p is string => typeof p === 'string')
      .map((p) => p.trim().slice(0, 800))
      .filter(Boolean)
      .slice(0, 5);
    if (cleaned.length > 0) paragraphs = cleaned;
  } else if (typeof obj.body === 'string' && obj.body.trim()) {
    const cleaned = obj.body
      .split(/\n\s*\n/)
      .map((p) => p.trim().slice(0, 800))
      .filter(Boolean)
      .slice(0, 5);
    if (cleaned.length > 0) paragraphs = cleaned;
  }
  return { title, paragraphs };
}

function mergeCenterOverview(
  baseList: TrifixCenterOverviewItem[],
  raw: unknown,
): TrifixCenterOverviewItem[] {
  if (!Array.isArray(raw)) return baseList;
  const byId = new Map<string, Record<string, unknown>>();
  for (const item of raw) {
    if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
      byId.set((item as { id: string }).id, item as Record<string, unknown>);
    }
  }
  return baseList.map((base) => {
    const p = byId.get(base.id);
    if (!p) return base;
    return {
      ...base,
      title: safeString(p.title, base.title, 80),
      types: safeString(p.types, base.types, 40),
      drive: safeString(p.drive, base.drive, 120),
      description: safeString(p.description, base.description, 500),
    };
  });
}

function mergePointReference(baseList: PointGiftIssue[], raw: unknown): PointGiftIssue[] {
  if (!Array.isArray(raw)) return baseList;
  const byCore = new Map<CoreType, Record<string, unknown>>();
  for (const item of raw) {
    if (item && typeof item === 'object' && typeof (item as { core?: unknown }).core === 'string') {
      byCore.set((item as { core: CoreType }).core, item as Record<string, unknown>);
    }
  }
  return baseList.map((base) => {
    const p = byCore.get(base.core);
    if (!p) return base;
    return {
      ...base,
      gift: safeString(p.gift, base.gift, 60),
      issue: safeString(p.issue, base.issue, 60),
      pairLabel: safeString(p.pairLabel, base.pairLabel, 120),
      giftLens: safeString(p.giftLens, base.giftLens, 400),
      issueLens: safeString(p.issueLens, base.issueLens, 400),
      schoolBasis: safeString(p.schoolBasis, base.schoolBasis, 500),
    };
  });
}

function mergeGutMeta(
  base: GutGroupMeta,
  patch: Partial<GutGroupMeta> | undefined,
): GutGroupMeta {
  if (!patch || typeof patch !== 'object') return base;
  return {
    title: safeString(patch.title, base.title, 120),
    subtitle: safeString(patch.subtitle, base.subtitle, 160),
    coreTension: safeString(patch.coreTension, base.coreTension, 500),
    relationalPosture: safeString(patch.relationalPosture, base.relationalPosture, 500),
    signatureBlindSpot: safeString(patch.signatureBlindSpot, base.signatureBlindSpot, 500),
  };
}

function mergeProfile(
  base: TritypeProfile,
  patch: Partial<TritypeProfile> | undefined,
): TritypeProfile {
  if (!patch || typeof patch !== 'object') return base;
  const nuancePatch =
    patch.leadOrderNuance && typeof patch.leadOrderNuance === 'object'
      ? patch.leadOrderNuance
      : undefined;
  const siPatch =
    patch.stressIntegration && typeof patch.stressIntegration === 'object'
      ? patch.stressIntegration
      : undefined;
  const aliasPatch = Array.isArray(patch.legacyAliases)
    ? patch.legacyAliases
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 12)
    : undefined;
  const strengthsPatch =
    Array.isArray(patch.strengths) && patch.strengths.length === 3
      ? ([
          safeString(patch.strengths[0], base.strengths[0], 240),
          safeString(patch.strengths[1], base.strengths[1], 240),
          safeString(patch.strengths[2], base.strengths[2], 240),
        ] as [string, string, string])
      : base.strengths;
  const blindSpotsPatch =
    Array.isArray(patch.blindSpots) && patch.blindSpots.length === 3
      ? ([
          safeString(patch.blindSpots[0], base.blindSpots[0], 240),
          safeString(patch.blindSpots[1], base.blindSpots[1], 240),
          safeString(patch.blindSpots[2], base.blindSpots[2], 240),
        ] as [string, string, string])
      : base.blindSpots;

  return {
    ...base,
    title: safeString(patch.title, base.title, 160),
    giftIssueFormula: safeString(patch.giftIssueFormula, base.giftIssueFormula, 200),
    giftSummary: safeString(patch.giftSummary, base.giftSummary, 600),
    issueSummary: safeString(patch.issueSummary, base.issueSummary, 600),
    frictionLoop: safeString(patch.frictionLoop, base.frictionLoop, 240),
    operationalDistinction: safeString(
      patch.operationalDistinction,
      base.operationalDistinction,
      600,
    ),
    coreFriction: safeString(patch.coreFriction, base.coreFriction, 600),
    leadOrderNuance: {
      gut: safeString(nuancePatch?.gut, base.leadOrderNuance.gut, 500),
      heart: safeString(nuancePatch?.heart, base.leadOrderNuance.heart, 500),
      head: safeString(nuancePatch?.head, base.leadOrderNuance.head, 500),
    },
    stressIntegration: {
      stress: safeString(siPatch?.stress, base.stressIntegration.stress, 500),
      integration: safeString(siPatch?.integration, base.stressIntegration.integration, 500),
    },
    legacyAliases: aliasPatch && aliasPatch.length > 0 ? aliasPatch : base.legacyAliases,
    tagline: safeString(patch.tagline, base.tagline, 300),
    summary: safeString(patch.summary, base.summary, 1200),
    strengths: strengthsPatch,
    blindSpots: blindSpotsPatch,
    stressPattern: safeString(patch.stressPattern, base.stressPattern, 500),
    growthFocus: safeString(patch.growthFocus, base.growthFocus, 500),
  };
}

function applyOverrides(raw: StoredOverrides | null): TrifixContentState {
  const defaults = getDefaultTrifixContent();
  if (!raw || typeof raw !== 'object') return defaults;

  if (raw.headerMeta && typeof raw.headerMeta === 'object') {
    defaults.headerMeta = sanitizeTrifixHeaderMeta(raw.headerMeta);
  }

  if (raw.gutTriadsRationale && typeof raw.gutTriadsRationale === 'object') {
    defaults.gutTriadsRationale = sanitizeGutTriadsRationale(raw.gutTriadsRationale);
  }

  if (Array.isArray(raw.centerOverview)) {
    defaults.centerOverview = mergeCenterOverview(defaults.centerOverview, raw.centerOverview);
  }

  if (Array.isArray(raw.pointReference)) {
    defaults.pointReference = mergePointReference(defaults.pointReference, raw.pointReference);
  }

  if (typeof raw.schoolDivergenceNote === 'string') {
    defaults.schoolDivergenceNote = safeString(
      raw.schoolDivergenceNote,
      defaults.schoolDivergenceNote,
      1200,
    );
  }

  if (raw.gutMeta && typeof raw.gutMeta === 'object') {
    for (const gut of GUT_FIXES) {
      defaults.gutMeta[gut] = mergeGutMeta(defaults.gutMeta[gut], raw.gutMeta[gut]);
    }
  }

  if (raw.stems && typeof raw.stems === 'object') {
    defaults.profiles = defaults.profiles.map((profile) =>
      mergeProfile(profile, raw.stems?.[profile.code]),
    );
  }

  if (raw.glossaryTerms && typeof raw.glossaryTerms === 'object') {
    defaults.glossary = defaults.glossary.map((group) => ({
      ...group,
      terms: group.terms.map((term) => {
        const entry = raw.glossaryTerms?.[term.id];
        if (typeof entry === 'string') {
          return { ...term, definition: safeString(entry, term.definition, 500) };
        }
        if (entry && typeof entry === 'object') {
          return {
            ...term,
            term: safeString(entry.term, term.term, 80),
            definition: safeString(entry.definition, term.definition, 500),
          };
        }
        return term;
      }),
    }));
  }

  return defaults;
}

export function sanitizeTrifixContentState(raw: unknown): TrifixContentState {
  const defaults = getDefaultTrifixContent();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  if (obj.headerMeta && typeof obj.headerMeta === 'object') {
    defaults.headerMeta = sanitizeTrifixHeaderMeta(obj.headerMeta);
  }

  if (obj.gutTriadsRationale && typeof obj.gutTriadsRationale === 'object') {
    defaults.gutTriadsRationale = sanitizeGutTriadsRationale(obj.gutTriadsRationale);
  } else if (obj.whyGutTriads && typeof obj.whyGutTriads === 'object') {
    defaults.gutTriadsRationale = sanitizeGutTriadsRationale(obj.whyGutTriads);
  }

  if (Array.isArray(obj.centerOverview)) {
    defaults.centerOverview = mergeCenterOverview(defaults.centerOverview, obj.centerOverview);
  }

  if (Array.isArray(obj.pointReference)) {
    defaults.pointReference = mergePointReference(defaults.pointReference, obj.pointReference);
  }

  if (typeof obj.schoolDivergenceNote === 'string') {
    defaults.schoolDivergenceNote = safeString(
      obj.schoolDivergenceNote,
      defaults.schoolDivergenceNote,
      1200,
    );
  }

  if (obj.gutMeta && typeof obj.gutMeta === 'object') {
    const gm = obj.gutMeta as Record<string, unknown>;
    for (const gut of GUT_FIXES) {
      if (gm[gut] && typeof gm[gut] === 'object') {
        defaults.gutMeta[gut] = mergeGutMeta(
          defaults.gutMeta[gut],
          gm[gut] as Partial<GutGroupMeta>,
        );
      }
    }
  } else if (obj.gutTriads && typeof obj.gutTriads === 'object') {
    const gt = obj.gutTriads as Record<string, unknown>;
    for (const gut of GUT_FIXES) {
      if (gt[gut] && typeof gt[gut] === 'object') {
        defaults.gutMeta[gut] = mergeGutMeta(
          defaults.gutMeta[gut],
          gt[gut] as Partial<GutGroupMeta>,
        );
      }
    }
  }

  const rawProfiles = Array.isArray(obj.profiles)
    ? obj.profiles
    : Array.isArray(obj.stems)
      ? obj.stems
      : null;
  if (rawProfiles) {
    const patchByCode = new Map<string, Partial<TritypeProfile>>();
    for (const item of rawProfiles) {
      if (item && typeof item === 'object' && 'code' in item) {
        const code = String((item as { code?: unknown }).code ?? '').trim();
        if (code) patchByCode.set(code, item as Partial<TritypeProfile>);
      }
    }
    defaults.profiles = defaults.profiles.map((profile) =>
      mergeProfile(profile, patchByCode.get(profile.code)),
    );
  }

  if (Array.isArray(obj.glossary)) {
    const patchMap = new Map<string, { term?: string; definition?: string }>();
    for (const group of obj.glossary) {
      if (group && typeof group === 'object' && Array.isArray((group as { terms?: unknown }).terms)) {
        for (const term of (group as { terms: unknown[] }).terms) {
          if (term && typeof term === 'object' && 'id' in term) {
            const t = term as Partial<GlossaryTerm>;
            if (typeof t.id === 'string') {
              patchMap.set(t.id, {
                term: typeof t.term === 'string' ? t.term : undefined,
                definition: typeof t.definition === 'string' ? t.definition : undefined,
              });
            }
          }
        }
      }
    }
    if (patchMap.size > 0) {
      defaults.glossary = defaults.glossary.map((group) => ({
        ...group,
        terms: group.terms.map((term) => {
          const patch = patchMap.get(term.id);
          if (!patch) return term;
          return {
            ...term,
            term: safeString(patch.term, term.term, 80),
            definition: safeString(patch.definition, term.definition, 500),
          };
        }),
      }));
    }
  }

  return defaults;
}

export function loadTrifixContentState(): {
  content: TrifixContentState;
  hasOverrides: boolean;
} {
  try {
    const raw = window.localStorage.getItem(TRIFIX_CONTENT_STORAGE_KEY);
    if (!raw) {
      return { content: getDefaultTrifixContent(), hasOverrides: false };
    }
    const parsed = JSON.parse(raw) as StoredOverrides;
    return { content: applyOverrides(parsed), hasOverrides: true };
  } catch {
    return { content: getDefaultTrifixContent(), hasOverrides: false };
  }
}

export function saveTrifixContentState(state: TrifixContentState): void {
  const overrides: StoredOverrides = {
    gutMeta: {},
    stems: {},
    glossaryTerms: {},
  };

  if (JSON.stringify(state.headerMeta) !== JSON.stringify(DEFAULT_TRIFIX_HEADER_META)) {
    overrides.headerMeta = state.headerMeta;
  }

  if (
    JSON.stringify(state.gutTriadsRationale) !== JSON.stringify(DEFAULT_GUT_TRIADS_RATIONALE)
  ) {
    overrides.gutTriadsRationale = state.gutTriadsRationale;
  }

  if (JSON.stringify(state.centerOverview) !== JSON.stringify(CENTER_OVERVIEW)) {
    overrides.centerOverview = state.centerOverview;
  }

  if (JSON.stringify(state.pointReference) !== JSON.stringify(POINT_GIFT_ISSUE_LIST)) {
    overrides.pointReference = state.pointReference;
  }

  if (state.schoolDivergenceNote !== SCHOOL_DIVERGENCE_NOTE) {
    overrides.schoolDivergenceNote = state.schoolDivergenceNote;
  }

  for (const gut of GUT_FIXES) {
    const cur = state.gutMeta[gut];
    const def = GUT_GROUP_META[gut];
    if (
      cur.title !== def.title ||
      cur.subtitle !== def.subtitle ||
      cur.coreTension !== def.coreTension ||
      cur.relationalPosture !== def.relationalPosture ||
      cur.signatureBlindSpot !== def.signatureBlindSpot
    ) {
      overrides.gutMeta![gut] = cur;
    }
  }

  const defByCode = new Map(TRITYPE_PROFILES.map((p) => [p.code, p]));
  for (const cur of state.profiles) {
    const def = defByCode.get(cur.code);
    if (!def) continue;
    if (JSON.stringify(cur) !== JSON.stringify(def)) {
      overrides.stems![cur.code] = cur;
    }
  }

  const defTerms = new Map<string, GlossaryTerm>();
  for (const group of TRIFIX_GLOSSARY) {
    for (const t of group.terms) {
      defTerms.set(t.id, t);
    }
  }
  for (const group of state.glossary) {
    for (const t of group.terms) {
      const def = defTerms.get(t.id);
      if (def && (t.definition !== def.definition || t.term !== def.term)) {
        overrides.glossaryTerms![t.id] = { term: t.term, definition: t.definition };
      }
    }
  }

  const hasAny =
    Boolean(overrides.headerMeta) ||
    Boolean(overrides.gutTriadsRationale) ||
    Boolean(overrides.centerOverview) ||
    Boolean(overrides.pointReference) ||
    Boolean(overrides.schoolDivergenceNote) ||
    Object.keys(overrides.gutMeta ?? {}).length > 0 ||
    Object.keys(overrides.stems ?? {}).length > 0 ||
    Object.keys(overrides.glossaryTerms ?? {}).length > 0;

  try {
    if (!hasAny) {
      window.localStorage.removeItem(TRIFIX_CONTENT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(TRIFIX_CONTENT_STORAGE_KEY, JSON.stringify(overrides));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearTrifixContentOverrides(): TrifixContentState {
  try {
    window.localStorage.removeItem(TRIFIX_CONTENT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return getDefaultTrifixContent();
}

export function buildTrifixExportPayload(state: TrifixContentState): TrifixExportPayload {
  return {
    exportedAt: new Date().toISOString(),
    taxonomy: 'Virtue/Fixation Table v1',
    headerMeta: state.headerMeta,
    whyGutTriads: state.gutTriadsRationale,
    centerOverview: state.centerOverview,
    pointReference: state.pointReference,
    schoolDivergenceNote: state.schoolDivergenceNote,
    gutTriads: state.gutMeta,
    glossary: state.glossary,
    stems: state.profiles,
  };
}

export function parseTrifixImportPayload(rawText: string): TrifixContentState {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure.');
  }

  const overrides: StoredOverrides = {
    gutMeta: {},
    stems: {},
    glossaryTerms: {},
  };

  if (parsed.headerMeta && typeof parsed.headerMeta === 'object') {
    overrides.headerMeta = sanitizeTrifixHeaderMeta(parsed.headerMeta);
  }

  if (parsed.whyGutTriads && typeof parsed.whyGutTriads === 'object') {
    overrides.gutTriadsRationale = sanitizeGutTriadsRationale(parsed.whyGutTriads);
  } else if (parsed.gutTriadsRationale && typeof parsed.gutTriadsRationale === 'object') {
    overrides.gutTriadsRationale = sanitizeGutTriadsRationale(parsed.gutTriadsRationale);
  }

  if (Array.isArray(parsed.centerOverview)) {
    overrides.centerOverview = parsed.centerOverview as TrifixCenterOverviewItem[];
  }

  if (Array.isArray(parsed.pointReference)) {
    overrides.pointReference = parsed.pointReference as Partial<PointGiftIssue>[];
  }

  if (typeof parsed.schoolDivergenceNote === 'string') {
    overrides.schoolDivergenceNote = parsed.schoolDivergenceNote;
  }

  if (parsed.gutTriads && typeof parsed.gutTriads === 'object') {
    const gt = parsed.gutTriads as Record<string, unknown>;
    for (const gut of GUT_FIXES) {
      if (gt[gut] && typeof gt[gut] === 'object') {
        overrides.gutMeta![gut] = gt[gut] as Partial<GutGroupMeta>;
      }
    }
  }

  if (Array.isArray(parsed.stems)) {
    for (const item of parsed.stems) {
      if (item && typeof item === 'object' && 'code' in item) {
        const code = String((item as { code?: unknown }).code ?? '').trim();
        if (code) {
          overrides.stems![code] = item as Partial<TritypeProfile>;
        }
      }
    }
  }

  if (Array.isArray(parsed.glossary)) {
    for (const group of parsed.glossary) {
      if (group && typeof group === 'object' && Array.isArray((group as { terms?: unknown }).terms)) {
        for (const term of (group as { terms: unknown[] }).terms) {
          if (term && typeof term === 'object' && 'id' in term) {
            const t = term as Partial<GlossaryTerm>;
            if (typeof t.id === 'string') {
              overrides.glossaryTerms![t.id] = {
                term: typeof t.term === 'string' ? t.term : undefined,
                definition: typeof t.definition === 'string' ? t.definition : undefined,
              };
            }
          }
        }
      }
    }
  }

  return applyOverrides(overrides);
}
