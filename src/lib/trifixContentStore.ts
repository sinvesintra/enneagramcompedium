import {
  GUT_FIXES,
  GUT_GROUP_META,
  TRIFIX_GLOSSARY,
  TRITYPE_PROFILES,
  type GlossaryCenterGroup,
  type GlossaryTerm,
  type GutFix,
  type GutGroupMeta,
  type TritypeProfile,
} from './tritypes';

export const TRIFIX_CONTENT_STORAGE_KEY = 'enneagram-trifix-content-v1';

export interface TrifixContentState {
  gutMeta: Record<GutFix, GutGroupMeta>;
  profiles: TritypeProfile[];
  glossary: GlossaryCenterGroup[];
}

export interface TrifixExportPayload {
  exportedAt: string;
  taxonomy: 'Virtue/Fixation Matrix v1';
  gutTriads: Record<GutFix, GutGroupMeta>;
  glossary: GlossaryCenterGroup[];
  stems: TritypeProfile[];
}

interface StoredOverrides {
  gutMeta?: Partial<Record<GutFix, Partial<GutGroupMeta>>>;
  stems?: Record<string, Partial<TritypeProfile>>;
  glossaryTerms?: Record<string, string>;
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
      terms: group.terms.map((term) => ({
        ...term,
        definition: safeString(raw.glossaryTerms?.[term.id], term.definition, 500),
      })),
    }));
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

  const defDefs = new Map<string, string>();
  for (const group of TRIFIX_GLOSSARY) {
    for (const t of group.terms) {
      defDefs.set(t.id, t.definition);
    }
  }
  for (const group of state.glossary) {
    for (const t of group.terms) {
      if (t.definition !== defDefs.get(t.id)) {
        overrides.glossaryTerms![t.id] = t.definition;
      }
    }
  }

  const hasAny =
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
    taxonomy: 'Virtue/Fixation Matrix v1',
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
          if (term && typeof term === 'object' && 'id' in term && 'definition' in term) {
            const t = term as Partial<GlossaryTerm>;
            if (typeof t.id === 'string' && typeof t.definition === 'string') {
              overrides.glossaryTerms![t.id] = t.definition;
            }
          }
        }
      }
    }
  }

  return applyOverrides(overrides);
}
