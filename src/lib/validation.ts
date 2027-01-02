import type {
  ContentVisibility,
  CoreType,
  CustomSectionInput,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryCategory,
  EntrySubmissionInput,
  EntryVerificationStatus,
  EntryVisibility,
  ExpandedInstinctCenterId,
  ExpandedInstinctCode,
  InstinctStacking,
  LayoutMode,
  LineageAuthorInput,
  LineageEraFocus,
  PortraitFocalPoint,
  SectionPostInput,
  SiteSettings,
  SiteSettingsInput,
  SortMode,
  TypingNextInput,
  VideoNoteFileInput,
  VideoTimestampNote,
  WingType,
  AboutTextAlignment,
  BuiltinPageId,
  PageLabels,
} from '../types/enneagram';

export const OWNER_EMAIL = 'charolettegastrell@gmail.com';

// Shared field limits and validation rules for client UI and server API routes
export const FIELD_LIMITS = {
  nameMin: 1,
  nameMax: 120,
  subtitleMax: 160,
  urlMax: 1000,
  trifixWingsMax: 16,
  expandedInstinctsMax: 40,
  wingsOfMovementMax: 120,
  fixationStepsMax: 64,
  subtypeNotesMax: 1000,
  sourceCreditMax: 200,
  notesMax: 2000,
  submitterNoteMax: 300,
  displayNameMax: 120,
  emailMin: 3,
  emailMax: 320,
  idMax: 128,
  sectionTitleMin: 1,
  sectionTitleMax: 40,
  sectionDescriptionMax: 240,
  sectionSlugMax: 50,
  postTitleMin: 1,
  postTitleMax: 200,
  postSubtitleMax: 300,
  postAuthorMax: 120,
  postTagsMax: 200,
  postContentMax: 30000,
  siteTitleMax: 80,
  pageLabelMax: 40,
  editionLabelMax: 60,
  editionBannerMax: 120,
  announcementTextMax: 320,
  evidenceMax: 1500,
  timestampTimeMax: 16,
  timestampLabelMax: 140,
  timestampNoteMax: 4000,
  videoTimestampsMaxCount: 50,
  videoNoteTitleMax: 160,
  videoNoteTriadSummaryMax: 2000,
  videoNoteBodyMax: 5000,
  aboutTitleMax: 120,
  aboutSubtitleMax: 240,
  aboutContentMax: 30000,
  lineagePeriodMax: 60,
  lineageAuthorNameMax: 120,
  lineageRoleTitleMax: 160,
  lineageSummaryMax: 360,
  lineageSourcesMax: 600,
  lineageDimensionMax: 3000,
  lineageMaxAuthors: 80,
} as const;

export const TRIAD_POINT_GROUPS = [
  {
    id: 'centers',
    label: 'Centers',
    points: ['Heart', 'Head', 'Gut'] as const,
  },
  {
    id: 'objectRelations',
    label: 'Object-relations',
    points: ['Attachment', 'Frustration', 'Rejection'] as const,
  },
  {
    id: 'hornevian',
    label: 'Hornevian',
    points: ['Assertive', 'Compliant', 'Withdrawn'] as const,
  },
  {
    id: 'harmonic',
    label: 'Harmonic',
    points: ['Positive', 'Reactive', 'Competency'] as const,
  },
] as const;

export const ALL_TRIAD_POINTS: readonly string[] = TRIAD_POINT_GROUPS.flatMap((group) => [
  ...group.points,
]);

export interface CenterTriadComboMeta {
  tag: string;
  center: 'Heart' | 'Head' | 'Gut';
  triadSystem: 'Object-relations' | 'Hornevian' | 'Harmonic';
  triadLabel: string;
  typeCode: CoreType;
}

export const CENTER_TRIAD_COMBOS: readonly CenterTriadComboMeta[] = [
  // Heart (2, 3, 4)
  { tag: 'Heart · Attachment', center: 'Heart', triadSystem: 'Object-relations', triadLabel: 'Attachment', typeCode: '3' },
  { tag: 'Heart · Frustration', center: 'Heart', triadSystem: 'Object-relations', triadLabel: 'Frustration', typeCode: '4' },
  { tag: 'Heart · Rejection', center: 'Heart', triadSystem: 'Object-relations', triadLabel: 'Rejection', typeCode: '2' },
  { tag: 'Heart · Assertive', center: 'Heart', triadSystem: 'Hornevian', triadLabel: 'Assertive', typeCode: '3' },
  { tag: 'Heart · Compliant', center: 'Heart', triadSystem: 'Hornevian', triadLabel: 'Compliant', typeCode: '2' },
  { tag: 'Heart · Withdrawn', center: 'Heart', triadSystem: 'Hornevian', triadLabel: 'Withdrawn', typeCode: '4' },
  { tag: 'Heart · Positive', center: 'Heart', triadSystem: 'Harmonic', triadLabel: 'Positive', typeCode: '2' },
  { tag: 'Heart · Competency', center: 'Heart', triadSystem: 'Harmonic', triadLabel: 'Competency', typeCode: '3' },
  { tag: 'Heart · Reactive', center: 'Heart', triadSystem: 'Harmonic', triadLabel: 'Reactive', typeCode: '4' },
  // Head (5, 6, 7)
  { tag: 'Head · Attachment', center: 'Head', triadSystem: 'Object-relations', triadLabel: 'Attachment', typeCode: '6' },
  { tag: 'Head · Frustration', center: 'Head', triadSystem: 'Object-relations', triadLabel: 'Frustration', typeCode: '7' },
  { tag: 'Head · Rejection', center: 'Head', triadSystem: 'Object-relations', triadLabel: 'Rejection', typeCode: '5' },
  { tag: 'Head · Assertive', center: 'Head', triadSystem: 'Hornevian', triadLabel: 'Assertive', typeCode: '7' },
  { tag: 'Head · Compliant', center: 'Head', triadSystem: 'Hornevian', triadLabel: 'Compliant', typeCode: '6' },
  { tag: 'Head · Withdrawn', center: 'Head', triadSystem: 'Hornevian', triadLabel: 'Withdrawn', typeCode: '5' },
  { tag: 'Head · Positive', center: 'Head', triadSystem: 'Harmonic', triadLabel: 'Positive', typeCode: '7' },
  { tag: 'Head · Competency', center: 'Head', triadSystem: 'Harmonic', triadLabel: 'Competency', typeCode: '5' },
  { tag: 'Head · Reactive', center: 'Head', triadSystem: 'Harmonic', triadLabel: 'Reactive', typeCode: '6' },
  // Gut (8, 9, 1)
  { tag: 'Gut · Attachment', center: 'Gut', triadSystem: 'Object-relations', triadLabel: 'Attachment', typeCode: '9' },
  { tag: 'Gut · Frustration', center: 'Gut', triadSystem: 'Object-relations', triadLabel: 'Frustration', typeCode: '1' },
  { tag: 'Gut · Rejection', center: 'Gut', triadSystem: 'Object-relations', triadLabel: 'Rejection', typeCode: '8' },
  { tag: 'Gut · Assertive', center: 'Gut', triadSystem: 'Hornevian', triadLabel: 'Assertive', typeCode: '8' },
  { tag: 'Gut · Compliant', center: 'Gut', triadSystem: 'Hornevian', triadLabel: 'Compliant', typeCode: '1' },
  { tag: 'Gut · Withdrawn', center: 'Gut', triadSystem: 'Hornevian', triadLabel: 'Withdrawn', typeCode: '9' },
  { tag: 'Gut · Positive', center: 'Gut', triadSystem: 'Harmonic', triadLabel: 'Positive', typeCode: '9' },
  { tag: 'Gut · Competency', center: 'Gut', triadSystem: 'Harmonic', triadLabel: 'Competency', typeCode: '1' },
  { tag: 'Gut · Reactive', center: 'Gut', triadSystem: 'Harmonic', triadLabel: 'Reactive', typeCode: '8' },
] as const;

export const ALL_CENTER_TRIAD_TAGS: readonly string[] = CENTER_TRIAD_COMBOS.map((c) => c.tag);

export function findCenterTriadCombo(raw: string): CenterTriadComboMeta | null {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/\s*[-·/|:]+\s*/g, ' · ')
    .replace(/\s+/g, ' ');
  return CENTER_TRIAD_COMBOS.find((c) => c.tag.toLowerCase() === normalized) ?? null;
}

export function matchesTriadPointFilter(clipTag: string, filterPoint: string): boolean {
  if (!clipTag || !filterPoint) return false;
  if (clipTag === filterPoint) return true;
  const combo = findCenterTriadCombo(clipTag);
  if (!combo) return false;
  return combo.center === filterPoint || combo.triadLabel === filterPoint;
}

export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const UPLOADED_IMAGE_PATH_REGEX =
  /^\/api\/images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const LOCAL_LINEAGE_ASSET_REGEX =
  /^\/assets\/lineage\/[a-z0-9][a-z0-9\-]*\.(jpg|jpeg|png|webp)$/i;
export const MAX_UPLOAD_IMAGE_BYTES = 4 * 1024 * 1024;
export const ALLOWED_UPLOAD_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
] as const;
export const LINEAGE_ERA_FOCUSES: readonly LineageEraFocus[] = [
  'Process & Cosmology',
  'Fixation & Character',
  'Developmental & Spiritual',
  'Instincts & Subtypes',
];
export const PORTRAIT_FOCAL_POINTS: readonly PortraitFocalPoint[] = ['top', 'center', 'face'];
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const TRIFIX_REGEX =
  /^([234][567][891]|[234][891][567]|[567][234][891]|[567][891][234]|[891][234][567]|[891][567][234])$/;
export const TRIFIX_WINGS_REGEX =
  /^(([234](w[1-9])?-[567](w[1-9])?-[891](w[1-9])?)|([234](w[1-9])?-[891](w[1-9])?-[567](w[1-9])?)|([567](w[1-9])?-[234](w[1-9])?-[891](w[1-9])?)|([567](w[1-9])?-[891](w[1-9])?-[234](w[1-9])?)|([891](w[1-9])?-[234](w[1-9])?-[567](w[1-9])?)|([891](w[1-9])?-[567](w[1-9])?-[234](w[1-9])?))$/;
const SAFE_EXTERNAL_URL_REGEX = /^https?:\/\/[^\s]+$/i;
const CONTROL_CHAR_INLINE_REGEX = /[\u0000-\u001F\u007F]/g;
const CONTROL_CHAR_MULTILINE_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function stripControlChars(raw: string, allowNewlines = false): string {
  return raw.replace(allowNewlines ? CONTROL_CHAR_MULTILINE_REGEX : CONTROL_CHAR_INLINE_REGEX, '');
}

function isDisallowedImageHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '169.254.169.254' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost')
  ) {
    return true;
  }
  return false;
}

export function parseSafeUploadedImagePath(raw: string): string | null {
  const trimmed = stripControlChars(raw).trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.urlMax) return null;
  if (!UPLOADED_IMAGE_PATH_REGEX.test(trimmed)) return null;
  return trimmed;
}

export function parseSafeLineageAssetPath(raw: string): string | null {
  const trimmed = stripControlChars(raw).trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.urlMax) return null;
  if (!LOCAL_LINEAGE_ASSET_REGEX.test(trimmed)) return null;
  return trimmed;
}

export function parseSafeHttpUrl(
  raw: string,
  options?: { blockPrivateImageHosts?: boolean },
): string | null {
  const trimmed = stripControlChars(raw).trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.urlMax) return null;
  if (!SAFE_EXTERNAL_URL_REGEX.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname) return null;
    if (parsed.username || parsed.password) return null;
    if (options?.blockPrivateImageHosts && isDisallowedImageHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export const CORE_TYPES: readonly CoreType[] = ['8', '9', '1', '2', '3', '4', '5', '6', '7'];

export const INSTINCTS: readonly InstinctStacking[] = [
  'sp/so',
  'sp/sx',
  'so/sp',
  'so/sx',
  'sx/sp',
  'sx/so',
];

export const EXPANDED_INSTINCT_CENTERS: ReadonlyArray<{
  id: ExpandedInstinctCenterId;
  label: string;
  options: ReadonlyArray<{ code: ExpandedInstinctCode; label: string }>;
}> = [
  {
    id: 'SUR',
    label: 'Self-Survival',
    options: [
      { code: 'SM', label: 'Self-Management' },
      { code: 'FD', label: 'Fortitude' },
      { code: 'SY', label: 'Security' },
    ],
  },
  {
    id: 'INT',
    label: 'Interpersonal',
    options: [
      { code: 'BG', label: 'Bonding' },
      { code: 'CY', label: 'Community' },
      { code: 'AY', label: 'Alchemy' },
    ],
  },
  {
    id: 'PUR',
    label: 'Purpose',
    options: [
      { code: 'EX', label: 'Existentialism' },
      { code: 'SS', label: 'Self-Significance' },
      { code: 'UN', label: 'Unknown' },
    ],
  },
];

export const EXPANDED_INSTINCT_CODES: readonly ExpandedInstinctCode[] = [
  'SM',
  'FD',
  'SY',
  'BG',
  'CY',
  'AY',
  'EX',
  'SS',
  'UN',
];

export const EXPANDED_INSTINCT_LABELS: Record<ExpandedInstinctCode, string> = {
  SM: 'Self-Management',
  FD: 'Fortitude',
  SY: 'Security',
  BG: 'Bonding',
  CY: 'Community',
  AY: 'Alchemy',
  EX: 'Existentialism',
  SS: 'Self-Significance',
  UN: 'Unknown',
};

const EXPANDED_INSTINCT_CENTER_BY_CODE: Record<ExpandedInstinctCode, ExpandedInstinctCenterId> = {
  SM: 'SUR',
  FD: 'SUR',
  SY: 'SUR',
  BG: 'INT',
  CY: 'INT',
  AY: 'INT',
  EX: 'PUR',
  SS: 'PUR',
  UN: 'PUR',
};

const EXPANDED_CENTER_ORDER: readonly ExpandedInstinctCenterId[] = ['SUR', 'INT', 'PUR'];

export const CATEGORIES: readonly EntryCategory[] = [
  'Public Figure',
  'Fictional Characters',
  'Artist',
  'Filmmaker',
  'Musician',
  'Author',
  'Actor',
  'Entrepreneur',
  'Thinker',
  'Historical',
  'Community',
  'Other',
];

export const VISIBILITIES: readonly EntryVisibility[] = ['published', 'draft', 'archived'];
export const CONTENT_VISIBILITIES: readonly ContentVisibility[] = ['public', 'admin_only'];

export function sanitizeContentVisibility(
  value: unknown,
  fallback: ContentVisibility = 'admin_only',
): ContentVisibility {
  return value === 'public' || value === 'admin_only' ? value : fallback;
}

export function entryVisibilityToContentVisibility(visibility: EntryVisibility): ContentVisibility {
  return visibility === 'published' ? 'public' : 'admin_only';
}

export function contentVisibilityToEntryVisibility(visibility: ContentVisibility): EntryVisibility {
  return visibility === 'public' ? 'published' : 'draft';
}

export const VERIFICATION_STATUSES: readonly EntryVerificationStatus[] = [
  'provisional',
  'verified',
];

export const VERIFICATION_STATUS_META: Record<
  EntryVerificationStatus,
  {
    label: string;
    shortLabel: string;
    sublabel: string;
  }
> = {
  provisional: {
    label: 'Not Confirmed',
    shortLabel: 'Not Confirmed',
    sublabel: 'Based on available information; not yet confirmed',
  },
  verified: {
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    sublabel: 'Reviewed or confirmed by the community',
  },
};

export function isVerificationStatus(raw: unknown): raw is EntryVerificationStatus {
  return raw === 'provisional' || raw === 'verified';
}

export function getDefaultVerificationStatusForCategory(
  category: string | null | undefined,
): EntryVerificationStatus {
  const normalized = (category ?? '').trim();
  if (normalized === 'Community' || normalized === 'Enneagram Community') {
    return 'verified';
  }
  return 'provisional';
}

export function resolveEntryVerificationStatus(entry: {
  category?: string | null;
  verificationStatus?: string | null;
}): EntryVerificationStatus {
  const explicit = (entry.verificationStatus ?? '').trim();
  if (isVerificationStatus(explicit)) {
    return explicit;
  }
  return getDefaultVerificationStatusForCategory(entry.category);
}

export const CORE_META: Record<
  CoreType,
  { name: string; center: 'Gut' | 'Heart' | 'Head'; description: string; wings: [CoreType, CoreType] }
> = {
  '1': {
    name: 'Calibration / Rigorism',
    center: 'Gut',
    description: 'Principled, purposeful, self-controlled, and focused on integrity, correction, and improvement.',
    wings: ['9', '2'],
  },
  '2': {
    name: 'Attunement / Indebtedness',
    center: 'Heart',
    description: 'Relational, generous, deeply attuned to others, and driven by connection and appreciation.',
    wings: ['1', '3'],
  },
  '3': {
    name: 'Efficacy / Artifice',
    center: 'Heart',
    description: 'Adaptable, driven, image-conscious, and oriented toward accomplishment, execution, and recognition.',
    wings: ['2', '4'],
  },
  '4': {
    name: 'Interiority / Estrangement',
    center: 'Heart',
    description: 'Expressive, introspective, authentic, and drawn toward meaning, nuance, and emotional depth.',
    wings: ['3', '5'],
  },
  '5': {
    name: 'Lucidity / Insularity',
    center: 'Head',
    description: 'Perceptive, private, analytical, and focused on understanding, boundaries, and self-sufficiency.',
    wings: ['4', '6'],
  },
  '6': {
    name: 'Verification / Hyper-Vigilance',
    center: 'Head',
    description: 'Vigilant, committed, questioning, and oriented toward trust, preparedness, and structural security.',
    wings: ['5', '7'],
  },
  '7': {
    name: 'Synthesis / Dispersion',
    center: 'Head',
    description: 'Spontaneous, versatile, imaginative, and drawn to possibility, novelty, and generative momentum.',
    wings: ['6', '8'],
  },
  '8': {
    name: 'Sovereignty / Overreach',
    center: 'Gut',
    description: 'Decisive, forceful, protective, and oriented toward autonomy, boundaries, and direct impact.',
    wings: ['7', '9'],
  },
  '9': {
    name: 'Receptivity / Inertia',
    center: 'Gut',
    description: 'Receptive, steady, integrating, and attuned to internal equilibrium, wholeness, and synthesis.',
    wings: ['8', '1'],
  },
};

export const HEART_TYPES: readonly CoreType[] = ['2', '3', '4'];
export const HEAD_TYPES: readonly CoreType[] = ['5', '6', '7'];
export const GUT_TYPES: readonly CoreType[] = ['8', '9', '1'];

export function getCenterForType(type: CoreType): 'Heart' | 'Head' | 'Gut' {
  return CORE_META[type].center;
}

export function getValidWingsForCore(core: CoreType): [CoreType, CoreType] {
  return CORE_META[core].wings;
}

export function formatCoreWing(core: CoreType, wing: string): string {
  return wing ? `${core}w${wing}` : core;
}

export function formatTrifix(trifix: string, trifixWings?: string): string {
  const trimmed = (trifixWings ?? '').trim();
  if (!trifix.trim() && !trimmed) return '';
  return trimmed || trifix.trim();
}

export function formatEntrySummary(entry: {
  core: CoreType;
  wing: string;
  trifix: string;
  trifixWings?: string;
  instincts: string;
}): string {
  return [
    formatCoreWing(entry.core, entry.wing),
    formatTrifix(entry.trifix, entry.trifixWings),
    entry.instincts,
  ]
    .filter(Boolean)
    .join(' · ');
}

export type ParsedTrifixCenterId = 'gut' | 'heart' | 'head';

export type ParsedTrifixCodeResult =
  | {
      ok: true;
      order: [ParsedTrifixCenterId, ParsedTrifixCenterId, ParsedTrifixCenterId];
      gutFix: CoreType;
      heartFix: CoreType;
      headFix: CoreType;
      gutWing: WingType;
      heartWing: WingType;
      headWing: WingType;
      explicitWings: { gut: boolean; heart: boolean; head: boolean };
    }
  | { ok: false; error: string };

export function parseTrifixCode(raw: string): ParsedTrifixCodeResult {
  const cleaned = raw.trim().toLowerCase().replace(/[\s,\-/·]+/g, '');
  if (!cleaned) {
    return { ok: false, error: 'Enter 3 digits, one per center (e.g. 972).' };
  }
  const tokenRegex = /([1-9])(?:w([1-9]))?/g;
  const tokens: Array<{ fix: CoreType; wing: WingType; hasWing: boolean }> = [];
  let consumed = '';
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(cleaned)) !== null) {
    consumed += match[0];
    const fix = match[1] as CoreType;
    const rawWing = match[2] ?? '';
    const hasWing = Boolean(rawWing);
    if (hasWing && !CORE_META[fix].wings.includes(rawWing as CoreType)) {
      const [w1, w2] = CORE_META[fix].wings;
      return {
        ok: false,
        error: `Type ${fix} can only have wing w${w1} or w${w2}.`,
      };
    }
    tokens.push({ fix, wing: (rawWing as WingType) || '', hasWing });
  }
  if (consumed !== cleaned) {
    return {
      ok: false,
      error: 'Use digits 1–9 (optional wing like w8), e.g. 972 or 9w8-7w8-2w3.',
    };
  }
  if (tokens.length !== 3) {
    return {
      ok: false,
      error: 'Need 3 fixes — 1 Gut (8/9/1), 1 Heart (2/3/4), 1 Head (5/6/7).',
    };
  }

  const order: ParsedTrifixCenterId[] = [];
  const seen = new Set<ParsedTrifixCenterId>();
  let gutFix: CoreType | null = null;
  let heartFix: CoreType | null = null;
  let headFix: CoreType | null = null;
  let gutWing: WingType = '';
  let heartWing: WingType = '';
  let headWing: WingType = '';
  const explicitWings = { gut: false, heart: false, head: false };

  for (const tok of tokens) {
    const centerName = CORE_META[tok.fix].center;
    const cid: ParsedTrifixCenterId =
      centerName === 'Gut' ? 'gut' : centerName === 'Heart' ? 'heart' : 'head';
    if (seen.has(cid)) {
      return {
        ok: false,
        error: `Duplicate ${centerName} fix. Pick 1 Gut (8/9/1), 1 Heart (2/3/4), 1 Head (5/6/7).`,
      };
    }
    seen.add(cid);
    order.push(cid);
    if (cid === 'gut') {
      gutFix = tok.fix;
      gutWing = tok.wing;
      explicitWings.gut = tok.hasWing;
    } else if (cid === 'heart') {
      heartFix = tok.fix;
      heartWing = tok.wing;
      explicitWings.heart = tok.hasWing;
    } else {
      headFix = tok.fix;
      headWing = tok.wing;
      explicitWings.head = tok.hasWing;
    }
  }

  return {
    ok: true,
    order: order as [ParsedTrifixCenterId, ParsedTrifixCenterId, ParsedTrifixCenterId],
    gutFix: gutFix!,
    heartFix: heartFix!,
    headFix: headFix!,
    gutWing,
    heartWing,
    headWing,
    explicitWings,
  };
}

/**
 * Returns true while the user is mid-way through typing a valid trifix code
 * (e.g. "9", "97", "9w", "9w8", "9w8-7") so inputs avoid flashing red errors
 * until the entry is invalid, duplicated, or confirmed/blurred while incomplete.
 */
export function isIncompleteTrifixCode(raw: string): boolean {
  const cleaned = raw.trim().toLowerCase().replace(/[\s,\-/·]+/g, '');
  if (!cleaned) return false;
  const partialRegex = /([1-9])(?:w([1-9])?)?/g;
  const seen = new Set<ParsedTrifixCenterId>();
  let consumed = '';
  let tokenCount = 0;
  let match: RegExpExecArray | null;
  while ((match = partialRegex.exec(cleaned)) !== null) {
    consumed += match[0];
    tokenCount += 1;
    const fix = match[1] as CoreType;
    const rawWing = match[2];
    if (rawWing && !CORE_META[fix].wings.includes(rawWing as CoreType)) {
      return false;
    }
    const centerName = CORE_META[fix].center;
    const cid: ParsedTrifixCenterId =
      centerName === 'Gut' ? 'gut' : centerName === 'Heart' ? 'heart' : 'head';
    if (seen.has(cid)) return false;
    seen.add(cid);
  }
  return consumed === cleaned && tokenCount > 0 && tokenCount < 3;
}

export function parseTrifixWings(
  raw: string,
): Record<'Heart' | 'Head' | 'Gut', '' | CoreType> {
  const result: Record<'Heart' | 'Head' | 'Gut', '' | CoreType> = {
    Heart: '',
    Head: '',
    Gut: '',
  };
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return result;
  for (const part of trimmed.split('-')) {
    const match = part.match(/^([1-9])(?:w([1-9]))?$/);
    if (!match) continue;
    const fix = match[1] as CoreType;
    const wing = match[2] as CoreType | undefined;
    if (!wing) continue;
    if (!getValidWingsForCore(fix).includes(wing)) continue;
    result[getCenterForType(fix)] = wing;
  }
  return result;
}

export function buildTrifixWingsString(
  trifix: string,
  wingsByCenter: Record<'Heart' | 'Head' | 'Gut', '' | CoreType>,
): string {
  if (!TRIFIX_REGEX.test(trifix)) return '';
  const digits = trifix.split('') as CoreType[];
  const hasAny = digits.some((d) => {
    const w = wingsByCenter[getCenterForType(d)];
    return Boolean(w && getValidWingsForCore(d).includes(w));
  });
  if (!hasAny) return '';
  return digits
    .map((d) => {
      const w = wingsByCenter[getCenterForType(d)];
      return w && getValidWingsForCore(d).includes(w) ? `${d}w${w}` : d;
    })
    .join('-');
}

export function parseExpandedInstinctTokens(raw: string): ExpandedInstinctCode[] {
  const matches = (raw ?? '').toUpperCase().match(/\b(SM|FD|SY|BG|CY|AY|EX|SS|UN)\b/g);
  if (!matches) return [];
  const seenCenters = new Set<ExpandedInstinctCenterId>();
  const result: ExpandedInstinctCode[] = [];
  for (const token of matches) {
    const code = token as ExpandedInstinctCode;
    const center = EXPANDED_INSTINCT_CENTER_BY_CODE[code];
    if (!seenCenters.has(center)) {
      seenCenters.add(center);
      result.push(code);
    }
  }
  return result;
}

export function parseExpandedInstincts(
  raw: string,
): Record<ExpandedInstinctCenterId, '' | ExpandedInstinctCode> {
  const result: Record<ExpandedInstinctCenterId, '' | ExpandedInstinctCode> = {
    SUR: '',
    INT: '',
    PUR: '',
  };
  for (const code of parseExpandedInstinctTokens(raw)) {
    result[EXPANDED_INSTINCT_CENTER_BY_CODE[code]] = code;
  }
  return result;
}

export function setExpandedInstinctForCenter(
  raw: string,
  center: ExpandedInstinctCenterId,
  value: '' | ExpandedInstinctCode,
): string {
  const tokens = parseExpandedInstinctTokens(raw);
  const existingIdx = tokens.findIndex(
    (code) => EXPANDED_INSTINCT_CENTER_BY_CODE[code] === center,
  );
  if (value === '') {
    if (existingIdx >= 0) tokens.splice(existingIdx, 1);
  } else if (existingIdx >= 0) {
    tokens[existingIdx] = value;
  } else {
    const byCenter: Partial<Record<ExpandedInstinctCenterId, ExpandedInstinctCode>> = {};
    for (const code of tokens) {
      byCenter[EXPANDED_INSTINCT_CENTER_BY_CODE[code]] = code;
    }
    byCenter[center] = value;
    if (tokens.length === 0) {
      tokens.push(value);
    } else if (
      tokens.every((c, idx) =>
        EXPANDED_CENTER_ORDER.indexOf(EXPANDED_INSTINCT_CENTER_BY_CODE[c]) >=
        (idx === 0
          ? 0
          : EXPANDED_CENTER_ORDER.indexOf(EXPANDED_INSTINCT_CENTER_BY_CODE[tokens[idx - 1]])),
      )
    ) {
      return EXPANDED_CENTER_ORDER.map((c) => byCenter[c]).filter(Boolean).join('/');
    } else {
      tokens.push(value);
    }
  }
  return tokens.join('/');
}

export function formatExpandedInstinctDetail(raw: string): string {
  const tokens = parseExpandedInstinctTokens(raw);
  if (tokens.length === 0) return '';
  return tokens.map((code) => `${code} (${EXPANDED_INSTINCT_LABELS[code]})`).join(' · ');
}

export function isValidOptionalUrl(
  raw: string,
  options?: { blockPrivateImageHosts?: boolean; allowUploadedImagePath?: boolean },
): boolean {
  const trimmed = stripControlChars(raw).trim();
  if (trimmed === '') return true;
  if (options?.allowUploadedImagePath && parseSafeUploadedImagePath(trimmed) !== null) {
    return true;
  }
  return parseSafeHttpUrl(trimmed, options) !== null;
}

export function getSafeHref(raw: string): string | null {
  return parseSafeHttpUrl(raw);
}

export function getSafeImageSrc(raw: string): string | null {
  return (
    parseSafeUploadedImagePath(raw) ??
    parseSafeHttpUrl(raw, { blockPrivateImageHosts: true })
  );
}

export function getSafeLineagePortraitSrc(raw: string): string | null {
  return (
    parseSafeLineageAssetPath(raw) ??
    parseSafeUploadedImagePath(raw) ??
    parseSafeHttpUrl(raw, { blockPrivateImageHosts: true })
  );
}

function parseYouTubeTimestampValue(rawValue: string | null): number | null {
  if (!rawValue) return null;
  const trimmed = rawValue.trim().toLowerCase();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    return Number.isFinite(secs) && secs >= 0 && secs <= 86400 ? secs : null;
  }
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(trimmed);
  if (!match) return null;
  const hours = match[1] ? Number(match[1]) : 0;
  const minutes = match[2] ? Number(match[2]) : 0;
  const seconds = match[3] ? Number(match[3]) : 0;
  const total = hours * 3600 + minutes * 60 + seconds;
  return Number.isFinite(total) && total > 0 && total <= 86400 ? total : null;
}

export function extractYouTubeId(raw: string): string | null {
  const safe = parseSafeHttpUrl(raw);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const pathParts = parsed.pathname.split('/').filter(Boolean);
      if (
        (pathParts[0] === 'embed' ||
          pathParts[0] === 'shorts' ||
          pathParts[0] === 'live' ||
          pathParts[0] === 'v' ||
          pathParts[0] === 'watch') &&
        pathParts[1] &&
        /^[a-zA-Z0-9_-]{11}$/.test(pathParts[1])
      ) {
        return pathParts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractYouTubeStartSeconds(raw: string): number | null {
  const safe = parseSafeHttpUrl(raw);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    return (
      parseYouTubeTimestampValue(parsed.searchParams.get('t')) ??
      parseYouTubeTimestampValue(parsed.searchParams.get('start'))
    );
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(
  raw: string,
  startSeconds?: number | null,
  enableJsApi = false,
): string | null {
  const id = extractYouTubeId(raw);
  if (!id) return null;
  const resolvedStart =
    typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0
      ? Math.trunc(startSeconds)
      : extractYouTubeStartSeconds(raw);
  const start =
    typeof resolvedStart === 'number' && resolvedStart > 0
      ? `&start=${resolvedStart}${typeof startSeconds === 'number' ? '&autoplay=1' : ''}`
      : '';
  if (enableJsApi) {
    const originParam =
      typeof window !== 'undefined' && window.location?.origin
        ? `&origin=${encodeURIComponent(window.location.origin)}`
        : '';
    return `https://www.youtube.com/embed/${id}?enablejsapi=1&rel=0&playsinline=1${originParam}${start}`;
  }
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${start}`;
}

export function getYouTubeWatchUrlAtTime(raw: string, startSeconds?: number | null): string | null {
  const id = extractYouTubeId(raw);
  if (!id) return getSafeHref(raw);
  const start =
    typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0
      ? `&t=${Math.trunc(startSeconds)}s`
      : '';
  return `https://www.youtube.com/watch?v=${id}${start}`;
}

export function getVideoKey(rawUrl: string): string | null {
  const safe = parseSafeHttpUrl(rawUrl);
  if (!safe) return null;
  const ytId = extractYouTubeId(safe);
  if (ytId) return `yt:${ytId}`;
  return `url:${safe.toLowerCase()}`;
}

export function getShortVideoLinkLabel(raw: string): string {
  const safe = getSafeHref(raw);
  if (!safe) return '';
  const ytId = extractYouTubeId(safe);
  if (ytId) return `youtu.be/${ytId}`;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, '');
    const path = parsed.pathname === '/' ? '' : parsed.pathname;
    const combined = `${host}${path}`;
    return combined.length > 34 ? `${combined.slice(0, 31)}...` : combined;
  } catch {
    return safe.length > 34 ? `${safe.slice(0, 31)}...` : safe;
  }
}

export type ResolvedVideoSource =
  | {
      kind: 'iframe';
      provider: 'YouTube' | 'Vimeo' | 'Google Drive' | 'Loom';
      id: string;
      embedUrl: string;
      watchUrl: string;
      supportsSeek: boolean;
    }
  | {
      kind: 'video';
      provider: 'Direct Video';
      id: string;
      src: string;
      watchUrl: string;
      supportsSeek: true;
    }
  | {
      kind: 'external';
      provider: 'External Link';
      id: string;
      watchUrl: string;
      supportsSeek: false;
    };

export function resolveVideoSource(
  raw: string,
  startSeconds?: number | null,
  enableJsApi = false,
): ResolvedVideoSource | null {
  const safe = parseSafeHttpUrl(raw);
  if (!safe) return null;

  const youtubeId = extractYouTubeId(safe);
  const youtubeEmbed = youtubeId ? getYouTubeEmbedUrl(safe, startSeconds, enableJsApi) : null;
  if (youtubeId && youtubeEmbed) {
    return {
      kind: 'iframe',
      provider: 'YouTube',
      id: youtubeId,
      embedUrl: youtubeEmbed,
      watchUrl: getYouTubeWatchUrlAtTime(safe, startSeconds) ?? safe,
      supportsSeek: true,
    };
  }

  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    const seekSec =
      typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0
        ? Math.trunc(startSeconds)
        : 0;

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const numericId = [...pathParts].reverse().find((part) => /^\d{5,15}$/.test(part));
      if (numericId) {
        const apiParam = enableJsApi ? '&api=1' : '';
        const suffix = seekSec > 0 ? `#t=${seekSec}s` : '';
        return {
          kind: 'iframe',
          provider: 'Vimeo',
          id: numericId,
          embedUrl: `https://player.vimeo.com/video/${numericId}?dnt=1${apiParam}${suffix}`,
          watchUrl: safe,
          supportsSeek: true,
        };
      }
    }

    if (host === 'drive.google.com') {
      const fileIndex = pathParts.indexOf('d');
      const driveId =
        fileIndex !== -1 && pathParts[fileIndex + 1]
          ? pathParts[fileIndex + 1]
          : parsed.searchParams.get('id');
      if (driveId && /^[a-zA-Z0-9_-]{10,}$/.test(driveId)) {
        return {
          kind: 'iframe',
          provider: 'Google Drive',
          id: driveId,
          embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
          watchUrl: safe,
          supportsSeek: false,
        };
      }
    }

    if (host === 'loom.com') {
      if (
        (pathParts[0] === 'share' || pathParts[0] === 'embed') &&
        pathParts[1] &&
        /^[a-zA-Z0-9]{16,48}$/.test(pathParts[1])
      ) {
        const loomId = pathParts[1];
        const query = seekSec > 0 ? `?t=${seekSec}` : '';
        return {
          kind: 'iframe',
          provider: 'Loom',
          id: loomId,
          embedUrl: `https://www.loom.com/embed/${loomId}${query}`,
          watchUrl: safe,
          supportsSeek: true,
        };
      }
    }

    if (/\.(mp4|webm|ogv|ogg|mov|m4v)$/i.test(parsed.pathname)) {
      return {
        kind: 'video',
        provider: 'Direct Video',
        id: safe,
        src: safe,
        watchUrl: safe,
        supportsSeek: true,
      };
    }
  } catch {
    return {
      kind: 'external',
      provider: 'External Link',
      id: safe,
      watchUrl: safe,
      supportsSeek: false,
    };
  }

  return {
    kind: 'external',
    provider: 'External Link',
    id: safe,
    watchUrl: safe,
    supportsSeek: false,
  };
}

export function formatSecondsToTimestamp(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00';
  const clamped = Math.min(86400, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function parseTimestampToSeconds(rawTime: string): number | null {
  const trimmed = stripControlChars(rawTime).trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    return Number.isFinite(secs) && secs >= 0 && secs <= 86400 ? secs : null;
  }
  const parts = trimmed.split(':');
  if (parts.length < 2 || parts.length > 3) return null;
  if (!parts.every((p, idx) => (idx === 0 ? /^\d{1,3}$/.test(p) : /^\d{1,2}$/.test(p)))) {
    return null;
  }
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) {
    const [m, s] = nums;
    if (s >= 60) return null;
    return m * 60 + s;
  }
  const [h, m, s] = nums;
  if (m >= 60 || s >= 60) return null;
  return h * 3600 + m * 60 + s;
}

export function sanitizeTriadPoints(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const val = stripControlChars(item).trim().slice(0, 48);
    if (!val) continue;
    const baseMatch =
      ALL_TRIAD_POINTS.find((pt) => pt.toLowerCase() === val.toLowerCase()) ?? null;
    const comboMatch = baseMatch ? null : findCenterTriadCombo(val)?.tag ?? null;
    const canonical = baseMatch ?? comboMatch;
    if (!canonical || seen.has(canonical)) continue;
    seen.add(canonical);
    cleaned.push(canonical);
    if (cleaned.length >= 24) break;
  }
  return cleaned;
}

export function sanitizeVideoTimestamps(raw: unknown): VideoTimestampNote[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return [];
    }
  }
  const cleaned: VideoTimestampNote[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const time = stripControlChars(typeof obj.time === 'string' ? obj.time : '')
      .trim()
      .slice(0, FIELD_LIMITS.timestampTimeMax);
    const label = stripControlChars(typeof obj.label === 'string' ? obj.label : '')
      .trim()
      .slice(0, FIELD_LIMITS.timestampLabelMax);
    const note = stripControlChars(typeof obj.note === 'string' ? obj.note : '', true)
      .trim()
      .slice(0, FIELD_LIMITS.timestampNoteMax);
    const triadPoints = sanitizeTriadPoints(obj.triadPoints);
    if (!time && !label) continue;
    const entryNote: VideoTimestampNote = { time, label };
    if (note) entryNote.note = note;
    if (triadPoints.length > 0) entryNote.triadPoints = triadPoints;
    cleaned.push(entryNote);
    if (cleaned.length >= FIELD_LIMITS.videoTimestampsMaxCount) break;
  }
  return cleaned;
}

export function sanitizeVideoNoteFileInput(input: Partial<VideoNoteFileInput>): VideoNoteFileInput {
  return {
    videoUrl: getSafeHref(typeof input.videoUrl === 'string' ? input.videoUrl : '') ?? '',
    title: stripControlChars(typeof input.title === 'string' ? input.title : '')
      .trim()
      .slice(0, FIELD_LIMITS.videoNoteTitleMax),
    triadSummary: stripControlChars(
      typeof input.triadSummary === 'string' ? input.triadSummary : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.videoNoteTriadSummaryMax),
    notes: stripControlChars(typeof input.notes === 'string' ? input.notes : '', true)
      .trim()
      .slice(0, FIELD_LIMITS.videoNoteBodyMax),
    timestamps: sanitizeVideoTimestamps(input.timestamps ?? []),
    visibility: sanitizeContentVisibility(input.visibility, 'admin_only'),
  };
}

export interface VideoNoteValidationErrors {
  videoUrl?: string;
  title?: string;
  triadSummary?: string;
  notes?: string;
  timestamps?: string;
}

export function validateVideoNoteFileInput(input: VideoNoteFileInput): VideoNoteValidationErrors {
  const errors: VideoNoteValidationErrors = {};
  const rawUrl = stripControlChars(typeof input.videoUrl === 'string' ? input.videoUrl : '').trim();
  if (!rawUrl || parseSafeHttpUrl(rawUrl) === null) {
    errors.videoUrl = 'Enter a valid http(s) video URL.';
  }
  if ((input.title ?? '').trim().length > FIELD_LIMITS.videoNoteTitleMax) {
    errors.title = `Max ${FIELD_LIMITS.videoNoteTitleMax} characters.`;
  }
  if ((input.triadSummary ?? '').trim().length > FIELD_LIMITS.videoNoteTriadSummaryMax) {
    errors.triadSummary = `Max ${FIELD_LIMITS.videoNoteTriadSummaryMax} characters.`;
  }
  if ((input.notes ?? '').trim().length > FIELD_LIMITS.videoNoteBodyMax) {
    errors.notes = `Max ${FIELD_LIMITS.videoNoteBodyMax} characters.`;
  }
  if (Array.isArray(input.timestamps)) {
    for (const clip of input.timestamps) {
      const t = (clip.time ?? '').trim();
      const l = (clip.label ?? '').trim();
      if ((t && !l) || (l && !t)) {
        errors.timestamps = 'Each clip note needs both a timestamp (e.g. 02:15) and a label.';
        break;
      }
      if (t && parseTimestampToSeconds(t) === null) {
        errors.timestamps = 'Use MM:SS or HH:MM:SS format for timestamps (e.g. 04:15).';
        break;
      }
    }
  }
  return errors;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sanitizeEntryInput(input: EnneagramEntryInput): EnneagramEntryInput {
  const cleanTrifix = stripControlChars(input.trifix).trim();
  return {
    name: stripControlChars(input.name).trim().slice(0, FIELD_LIMITS.nameMax),
    subtitle: stripControlChars(input.subtitle).trim().slice(0, FIELD_LIMITS.subtitleMax),
    category: CATEGORIES.includes(input.category) ? input.category : 'Other',
    imageUrl: getSafeImageSrc(input.imageUrl) ?? '',
    core: CORE_TYPES.includes(input.core) ? input.core : '9',
    wing: input.wing === '' || CORE_TYPES.includes(input.wing) ? input.wing : '',
    trifix: cleanTrifix,
    trifixWings: cleanTrifix
      ? stripControlChars(input.trifixWings ?? '')
          .trim()
          .slice(0, FIELD_LIMITS.trifixWingsMax)
      : '',
    instincts: INSTINCTS.includes(input.instincts) ? input.instincts : 'sp/so',
    expandedInstincts: stripControlChars(input.expandedInstincts ?? '')
      .trim()
      .slice(0, FIELD_LIMITS.expandedInstinctsMax),
    wingsOfMovement: stripControlChars(input.wingsOfMovement ?? '', true)
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 3)
      .join('\n')
      .slice(0, FIELD_LIMITS.wingsOfMovementMax),
    fixationSteps: stripControlChars(input.fixationSteps ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, FIELD_LIMITS.fixationStepsMax),
    typingVideoUrl: getSafeHref(input.typingVideoUrl) ?? '',
    videoTimestamps: sanitizeVideoTimestamps(input.videoTimestamps ?? []),
    videoVisibility: sanitizeContentVisibility(input.videoVisibility, 'admin_only'),
    coreEvidence: stripControlChars(input.coreEvidence ?? '', true)
      .trim()
      .slice(0, FIELD_LIMITS.evidenceMax),
    trifixEvidence: stripControlChars(input.trifixEvidence ?? '', true)
      .trim()
      .slice(0, FIELD_LIMITS.evidenceMax),
    subtypeNotes: stripControlChars(input.subtypeNotes, true)
      .trim()
      .slice(0, FIELD_LIMITS.subtypeNotesMax),
    sourceCredit: stripControlChars(input.sourceCredit)
      .trim()
      .slice(0, FIELD_LIMITS.sourceCreditMax),
    notes: stripControlChars(input.notes, true).trim().slice(0, FIELD_LIMITS.notesMax),
    visibility: VISIBILITIES.includes(input.visibility) ? input.visibility : 'published',
    verificationStatus: isVerificationStatus(input.verificationStatus)
      ? input.verificationStatus
      : '',
  };
}

export function sanitizeSubmissionInput(input: EntrySubmissionInput): EntrySubmissionInput {
  const cleanTrifix = stripControlChars(input.trifix).trim();
  return {
    name: stripControlChars(input.name).trim().slice(0, FIELD_LIMITS.nameMax),
    subtitle: stripControlChars(input.subtitle).trim().slice(0, FIELD_LIMITS.subtitleMax),
    category: CATEGORIES.includes(input.category) ? input.category : 'Other',
    imageUrl: getSafeImageSrc(input.imageUrl) ?? '',
    core: input.core === '' ? '' : CORE_TYPES.includes(input.core) ? input.core : '',
    wing: input.wing === '' || CORE_TYPES.includes(input.wing) ? input.wing : '',
    trifix: cleanTrifix,
    trifixWings: cleanTrifix
      ? stripControlChars(input.trifixWings ?? '')
          .trim()
          .slice(0, FIELD_LIMITS.trifixWingsMax)
      : '',
    instincts:
      input.instincts === ''
        ? ''
        : INSTINCTS.includes(input.instincts)
          ? input.instincts
          : '',
    expandedInstincts: stripControlChars(input.expandedInstincts ?? '')
      .trim()
      .slice(0, FIELD_LIMITS.expandedInstinctsMax),
    wingsOfMovement: stripControlChars(input.wingsOfMovement ?? '', true)
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 3)
      .join('\n')
      .slice(0, FIELD_LIMITS.wingsOfMovementMax),
    fixationSteps: stripControlChars(input.fixationSteps ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, FIELD_LIMITS.fixationStepsMax),
    typingVideoUrl: getSafeHref(input.typingVideoUrl) ?? '',
    subtypeNotes: stripControlChars(input.subtypeNotes, true)
      .trim()
      .slice(0, FIELD_LIMITS.subtypeNotesMax),
    sourceCredit: stripControlChars(input.sourceCredit)
      .trim()
      .slice(0, FIELD_LIMITS.sourceCreditMax),
    notes: stripControlChars(input.notes, true).trim().slice(0, FIELD_LIMITS.notesMax),
    submitterNote: stripControlChars(input.submitterNote)
      .trim()
      .slice(0, FIELD_LIMITS.submitterNoteMax),
  };
}

export interface EntryValidationErrors {
  name?: string;
  subtitle?: string;
  imageUrl?: string;
  trifix?: string;
  trifixWings?: string;
  expandedInstincts?: string;
  wingsOfMovement?: string;
  fixationSteps?: string;
  typingVideoUrl?: string;
  videoTimestamps?: string;
  coreEvidence?: string;
  trifixEvidence?: string;
  subtypeNotes?: string;
  sourceCredit?: string;
  notes?: string;
  submitterNote?: string;
}

export function validateEntryFields(
  input: Omit<EnneagramEntryInput, 'visibility'> & { submitterNote?: string },
  _options?: { allowUntyped?: boolean },
): EntryValidationErrors {
  const errors: EntryValidationErrors = {};
  const name = input.name.trim();
  if (name.length < FIELD_LIMITS.nameMin) {
    errors.name = 'Name is required.';
  } else if (name.length > FIELD_LIMITS.nameMax) {
    errors.name = `Max ${FIELD_LIMITS.nameMax} characters.`;
  }

  if (input.subtitle.trim().length > FIELD_LIMITS.subtitleMax) {
    errors.subtitle = `Max ${FIELD_LIMITS.subtitleMax} characters.`;
  }

  if (
    !isValidOptionalUrl(input.imageUrl, {
      blockPrivateImageHosts: true,
      allowUploadedImagePath: true,
    })
  ) {
    errors.imageUrl = 'Enter a valid public http(s) URL or upload an image.';
  }

  const trimmedTrifix = input.trifix.trim();
  if (trimmedTrifix !== '' && !TRIFIX_REGEX.test(trimmedTrifix)) {
    errors.trifix =
      'Leave blank for core only, or enter one digit each from Heart (2/3/4), Head (5/6/7), and Gut (8/9/1).';
  }

  const trimmedTrifixWings = (input.trifixWings ?? '').trim();
  if (trimmedTrifix === '' && trimmedTrifixWings !== '') {
    errors.trifixWings = 'Add a three-type pattern before assigning pattern wings.';
  } else if (trimmedTrifixWings !== '' && !TRIFIX_WINGS_REGEX.test(trimmedTrifixWings)) {
    errors.trifixWings = 'Use valid wings for each fix (e.g. 4w5-7w8-9w1).';
  }

  const trimmedExpanded = (input.expandedInstincts ?? '').trim();
  if (trimmedExpanded.length > FIELD_LIMITS.expandedInstinctsMax) {
    errors.expandedInstincts = `Max ${FIELD_LIMITS.expandedInstinctsMax} characters.`;
  }

  if ((input.wingsOfMovement ?? '').trim().length > FIELD_LIMITS.wingsOfMovementMax) {
    errors.wingsOfMovement = `Max ${FIELD_LIMITS.wingsOfMovementMax} characters.`;
  }

  if ((input.fixationSteps ?? '').trim().length > FIELD_LIMITS.fixationStepsMax) {
    errors.fixationSteps = `Max ${FIELD_LIMITS.fixationStepsMax} characters.`;
  }

  if (!isValidOptionalUrl(input.typingVideoUrl)) {
    errors.typingVideoUrl = 'Enter a valid http(s) URL.';
  }

  if ((input.coreEvidence ?? '').trim().length > FIELD_LIMITS.evidenceMax) {
    errors.coreEvidence = `Max ${FIELD_LIMITS.evidenceMax} characters.`;
  }

  if ((input.trifixEvidence ?? '').trim().length > FIELD_LIMITS.evidenceMax) {
    errors.trifixEvidence = `Max ${FIELD_LIMITS.evidenceMax} characters.`;
  }

  if (Array.isArray(input.videoTimestamps)) {
    for (const clip of input.videoTimestamps) {
      const t = (clip.time ?? '').trim();
      const l = (clip.label ?? '').trim();
      if ((t && !l) || (l && !t)) {
        errors.videoTimestamps = 'Each clip note needs both a timestamp (e.g. 02:15) and a label.';
        break;
      }
      if (t && parseTimestampToSeconds(t) === null) {
        errors.videoTimestamps = 'Use MM:SS or HH:MM:SS format for timestamps (e.g. 04:15).';
        break;
      }
    }
  }

  if (input.subtypeNotes.trim().length > FIELD_LIMITS.subtypeNotesMax) {
    errors.subtypeNotes = `Max ${FIELD_LIMITS.subtypeNotesMax} characters.`;
  }

  if (input.sourceCredit.trim().length > FIELD_LIMITS.sourceCreditMax) {
    errors.sourceCredit = `Max ${FIELD_LIMITS.sourceCreditMax} characters.`;
  }

  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    errors.notes = `Max ${FIELD_LIMITS.notesMax} characters.`;
  }

  if (
    input.submitterNote !== undefined &&
    input.submitterNote.trim().length > FIELD_LIMITS.submitterNoteMax
  ) {
    errors.submitterNote = `Max ${FIELD_LIMITS.submitterNoteMax} characters.`;
  }

  return errors;
}

export function validateEntryInput(input: EnneagramEntryInput): EntryValidationErrors {
  return validateEntryFields(input);
}

export function validateSubmissionInput(input: EntrySubmissionInput): EntryValidationErrors {
  return validateEntryFields(
    {
      ...input,
      core: (input.core || '9') as CoreType,
      instincts: (input.instincts || 'sp/so') as InstinctStacking,
    },
    { allowUntyped: true },
  );
}

export function sanitizeTypingNextInput(input: TypingNextInput): TypingNextInput {
  return {
    name: stripControlChars(input.name).trim().slice(0, FIELD_LIMITS.nameMax),
    imageUrl: getSafeImageSrc(input.imageUrl) ?? '',
  };
}

export function validateTypingNextInput(input: TypingNextInput): {
  name?: string;
  imageUrl?: string;
} {
  const errors: { name?: string; imageUrl?: string } = {};
  const name = stripControlChars(input.name).trim();
  if (name.length < FIELD_LIMITS.nameMin) {
    errors.name = 'Name is required.';
  } else if (name.length > FIELD_LIMITS.nameMax) {
    errors.name = `Max ${FIELD_LIMITS.nameMax} characters.`;
  }
  if (
    !isValidOptionalUrl(input.imageUrl, {
      blockPrivateImageHosts: true,
      allowUploadedImagePath: true,
    })
  ) {
    errors.imageUrl = 'Enter a valid public http(s) URL or upload an image.';
  }
  return errors;
}

const RESERVED_SECTION_SLUGS = new Set([
  'catalog',
  'types',
  'library',
  'tritypes',
  'typing',
  'lineage',
  'about',
  'entertainment',
  'compare',
  'desk',
  'drafts',
  'archive',
  'queue',
  'admins',
  'new',
]);

export function slugifySectionTitle(raw: string): string {
  const base = stripControlChars(raw)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, FIELD_LIMITS.sectionSlugMax);
  const candidate = base || 'section';
  return RESERVED_SECTION_SLUGS.has(candidate) ? `${candidate}-page` : candidate;
}

export function sanitizeSectionInput(input: CustomSectionInput): {
  title: string;
  description: string;
  sortOrder: number;
  hidden: boolean;
} {
  const rawOrder = Number.isFinite(input.sortOrder) ? Math.trunc(input.sortOrder!) : 0;
  return {
    title: stripControlChars(input.title).trim().slice(0, FIELD_LIMITS.sectionTitleMax),
    description: stripControlChars(input.description, true)
      .trim()
      .slice(0, FIELD_LIMITS.sectionDescriptionMax),
    sortOrder: Math.max(-999, Math.min(9999, rawOrder)),
    hidden: Boolean(input.hidden),
  };
}

export function validateSectionInput(input: CustomSectionInput): {
  title?: string;
  description?: string;
} {
  const errors: { title?: string; description?: string } = {};
  const title = stripControlChars(input.title).trim();
  if (title.length < FIELD_LIMITS.sectionTitleMin) {
    errors.title = 'Section name is required.';
  } else if (title.length > FIELD_LIMITS.sectionTitleMax) {
    errors.title = `Max ${FIELD_LIMITS.sectionTitleMax} characters.`;
  }
  const description = stripControlChars(input.description, true).trim();
  if (description.length > FIELD_LIMITS.sectionDescriptionMax) {
    errors.description = `Max ${FIELD_LIMITS.sectionDescriptionMax} characters.`;
  }
  return errors;
}

export function sanitizeSectionPostInput(input: SectionPostInput): SectionPostInput {
  return {
    title: stripControlChars(input.title).trim().slice(0, FIELD_LIMITS.postTitleMax),
    subtitle: stripControlChars(input.subtitle).trim().slice(0, FIELD_LIMITS.postSubtitleMax),
    coverImageUrl: getSafeImageSrc(input.coverImageUrl) ?? '',
    content: stripControlChars(input.content, true)
      .replace(/\r\n/g, '\n')
      .trim()
      .slice(0, FIELD_LIMITS.postContentMax),
    authorName: stripControlChars(input.authorName).trim().slice(0, FIELD_LIMITS.postAuthorMax),
    tags: stripControlChars(input.tags).trim().slice(0, FIELD_LIMITS.postTagsMax),
    visibility: VISIBILITIES.includes(input.visibility) ? input.visibility : 'published',
  };
}

export interface SectionPostValidationErrors {
  title?: string;
  subtitle?: string;
  coverImageUrl?: string;
  content?: string;
  authorName?: string;
  tags?: string;
}

export function validateSectionPostInput(input: SectionPostInput): SectionPostValidationErrors {
  const errors: SectionPostValidationErrors = {};
  const title = stripControlChars(input.title).trim();
  if (title.length < FIELD_LIMITS.postTitleMin) {
    errors.title = 'Title is required.';
  } else if (title.length > FIELD_LIMITS.postTitleMax) {
    errors.title = `Max ${FIELD_LIMITS.postTitleMax} characters.`;
  }
  if (stripControlChars(input.subtitle).trim().length > FIELD_LIMITS.postSubtitleMax) {
    errors.subtitle = `Max ${FIELD_LIMITS.postSubtitleMax} characters.`;
  }
  if (
    !isValidOptionalUrl(input.coverImageUrl, {
      blockPrivateImageHosts: true,
      allowUploadedImagePath: true,
    })
  ) {
    errors.coverImageUrl = 'Enter a valid public http(s) URL or upload an image.';
  }
  const content = stripControlChars(input.content, true).trim();
  if (content.length === 0) {
    errors.content = 'Write some content for this post.';
  } else if (content.length > FIELD_LIMITS.postContentMax) {
    errors.content = `Max ${FIELD_LIMITS.postContentMax} characters.`;
  }
  if (stripControlChars(input.authorName).trim().length > FIELD_LIMITS.postAuthorMax) {
    errors.authorName = `Max ${FIELD_LIMITS.postAuthorMax} characters.`;
  }
  if (stripControlChars(input.tags).trim().length > FIELD_LIMITS.postTagsMax) {
    errors.tags = `Max ${FIELD_LIMITS.postTagsMax} characters.`;
  }
  return errors;
}

export const SORT_MODES: readonly SortMode[] = ['type', 'instinct', 'name', 'newest'];
export const LAYOUT_MODES: readonly LayoutMode[] = ['grid', 'table'];
export const ABOUT_TEXT_ALIGNMENTS: readonly AboutTextAlignment[] = [
  'left',
  'center',
  'right',
  'justify',
];

export const DEFAULT_PAGE_LABELS: PageLabels = {
  catalog: 'Catalog',
  library: 'Library',
  typing: 'Tool',
  lineage: 'History',
  about: 'About',
};

export function sanitizePageLabels(raw: unknown): PageLabels {
  const labels = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const sanitize = (id: BuiltinPageId) =>
    stripControlChars(typeof labels[id] === 'string' ? labels[id] : '')
      .trim()
      .slice(0, FIELD_LIMITS.pageLabelMax) || DEFAULT_PAGE_LABELS[id];

  return {
    catalog: sanitize('catalog'),
    library: sanitize('library'),
    typing: sanitize('typing'),
    lineage: sanitize('lineage'),
    about: sanitize('about'),
  };
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteTitle: 'The Enneagram Movement Compendium',
  pageLabels: { ...DEFAULT_PAGE_LABELS },
  editionLabel: 'Vol. I · Archival Edition',
  editionBanner: 'People, Type Patterns & Instincts',
  announcementEnabled: false,
  announcementText: '',
  defaultSort: 'type',
  defaultLayout: 'grid',
  defaultGroupByCore: true,
  defaultVisibility: 'published',
  showFeaturedSpotlight: true,
  featuredEntryId: '',
  showTypingNext: true,
  allowPublicCardDownload: true,
  submissionsOpen: true,
  requireAuthForSubmissions: false,
  allowPublicImageUploads: false,
  aboutAlignment: 'left',
  aboutTitle: 'A Guide to the Enneagram',
  aboutSubtitle:
    'An independent Enneagram project by Charlene (Sinvesintra), with profiles, research, and a guide to exploring personality patterns.',
  aboutContent: [
    'The Enneagram Movement Compendium is an independent project by Charlene (Sinvesintra). It brings together profiles of public figures and community members, using available sources and observations to explore how people may relate to the Enneagram’s nine types. These profiles are interpretations, not definitive answers.',
    '',
    'The Tool helps users explore centers, triads, trifix, and instincts. The site also shares research notes, source material, and a history of how Enneagram ideas have changed over time.',
    '',
    '---',
    '',
    '## Explore the site',
    '',
    '- **Browse profiles:** Explore people by type, wings, and instincts, with notes about the sources used.',
    '- **Tool:** Cross-check centers and triads to build a typing summary and compare profiles side by side.',
    '- **Learn:** Read about the nine types, type groups, and different Enneagram ideas.',
    '- **History:** Follow how Enneagram ideas have developed over time.',
    '- **Community:** Join research exchanges and typological study on [Discord](https://discord.gg/UP9HGaCpDG).',
    '',
    '## About this project',
    '',
    '> Created by Charlene (Sinvesintra), The Enneagram Movement Compendium is a place to explore types, compare ideas, and learn from profiles and sources. Its interpretations are part of an ongoing project and may change as new information becomes available.',
  ].join('\n'),
  hiddenPages: [],
  updatedBy: '',
  updatedAt: null,
};

export function sanitizeSiteSettingsInput(input: Partial<SiteSettingsInput>): SiteSettingsInput {
  const siteTitle =
    stripControlChars(typeof input.siteTitle === 'string' ? input.siteTitle : '')
      .trim()
      .slice(0, FIELD_LIMITS.siteTitleMax) || DEFAULT_SITE_SETTINGS.siteTitle;
  const editionLabel = stripControlChars(
    typeof input.editionLabel === 'string' ? input.editionLabel : '',
  )
    .trim()
    .slice(0, FIELD_LIMITS.editionLabelMax);
  const editionBanner = stripControlChars(
    typeof input.editionBanner === 'string' ? input.editionBanner : '',
  )
    .trim()
    .slice(0, FIELD_LIMITS.editionBannerMax);
  const announcementText = stripControlChars(
    typeof input.announcementText === 'string' ? input.announcementText : '',
  )
    .trim()
    .slice(0, FIELD_LIMITS.announcementTextMax);
  const aboutTitle =
    stripControlChars(typeof input.aboutTitle === 'string' ? input.aboutTitle : '')
      .trim()
      .slice(0, FIELD_LIMITS.aboutTitleMax) || DEFAULT_SITE_SETTINGS.aboutTitle;
  const aboutSubtitle = stripControlChars(
    typeof input.aboutSubtitle === 'string' ? input.aboutSubtitle : '',
  )
    .trim()
    .slice(0, FIELD_LIMITS.aboutSubtitleMax);
  const aboutContent = stripControlChars(
    typeof input.aboutContent === 'string' ? input.aboutContent : '',
    true,
  )
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, FIELD_LIMITS.aboutContentMax);
  const pageLabels = sanitizePageLabels(input.pageLabels);
  const rawFeaturedId = stripControlChars(
    typeof input.featuredEntryId === 'string' ? input.featuredEntryId : '',
  ).trim();
  const featuredEntryId =
    rawFeaturedId && rawFeaturedId.length <= FIELD_LIMITS.idMax && ID_REGEX.test(rawFeaturedId)
      ? rawFeaturedId
      : '';

  const validBuiltinPages = new Set(['catalog', 'library', 'typing', 'lineage', 'about']);
  const hiddenPages = Array.isArray(input.hiddenPages)
    ? Array.from(
        new Set(
          input.hiddenPages
            .map((p) => (typeof p === 'string' ? p.trim() : ''))
            .filter((p) => validBuiltinPages.has(p)),
        ),
      )
    : [];

  return {
    siteTitle,
    pageLabels,
    editionLabel: editionLabel || DEFAULT_SITE_SETTINGS.editionLabel,
    editionBanner,
    announcementEnabled: Boolean(input.announcementEnabled) && announcementText.length > 0,
    announcementText,
    defaultSort: SORT_MODES.includes(input.defaultSort as SortMode)
      ? (input.defaultSort as SortMode)
      : DEFAULT_SITE_SETTINGS.defaultSort,
    defaultLayout: LAYOUT_MODES.includes(input.defaultLayout as LayoutMode)
      ? (input.defaultLayout as LayoutMode)
      : DEFAULT_SITE_SETTINGS.defaultLayout,
    defaultGroupByCore:
      typeof input.defaultGroupByCore === 'boolean'
        ? input.defaultGroupByCore
        : DEFAULT_SITE_SETTINGS.defaultGroupByCore,
    defaultVisibility: VISIBILITIES.includes(input.defaultVisibility as EntryVisibility)
      ? (input.defaultVisibility as EntryVisibility)
      : DEFAULT_SITE_SETTINGS.defaultVisibility,
    showFeaturedSpotlight:
      typeof input.showFeaturedSpotlight === 'boolean'
        ? input.showFeaturedSpotlight
        : DEFAULT_SITE_SETTINGS.showFeaturedSpotlight,
    featuredEntryId,
    showTypingNext:
      typeof input.showTypingNext === 'boolean'
        ? input.showTypingNext
        : DEFAULT_SITE_SETTINGS.showTypingNext,
    allowPublicCardDownload:
      typeof input.allowPublicCardDownload === 'boolean'
        ? input.allowPublicCardDownload
        : DEFAULT_SITE_SETTINGS.allowPublicCardDownload,
    submissionsOpen:
      typeof input.submissionsOpen === 'boolean'
        ? input.submissionsOpen
        : DEFAULT_SITE_SETTINGS.submissionsOpen,
    requireAuthForSubmissions:
      typeof input.requireAuthForSubmissions === 'boolean'
        ? input.requireAuthForSubmissions
        : DEFAULT_SITE_SETTINGS.requireAuthForSubmissions,
    allowPublicImageUploads:
      typeof input.allowPublicImageUploads === 'boolean'
        ? input.allowPublicImageUploads
        : DEFAULT_SITE_SETTINGS.allowPublicImageUploads,
    aboutAlignment: ABOUT_TEXT_ALIGNMENTS.includes(
      input.aboutAlignment as AboutTextAlignment,
    )
      ? (input.aboutAlignment as AboutTextAlignment)
      : DEFAULT_SITE_SETTINGS.aboutAlignment,
    aboutTitle,
    aboutSubtitle,
    aboutContent,
    hiddenPages,
  };
}

export interface SiteSettingsValidationErrors {
  siteTitle?: string;
  pageLabels?: Partial<Record<BuiltinPageId, string>>;
  editionLabel?: string;
  editionBanner?: string;
  announcementText?: string;
  aboutTitle?: string;
  aboutSubtitle?: string;
  aboutContent?: string;
}

export function validateSiteSettingsInput(
  input: Partial<SiteSettingsInput>,
): SiteSettingsValidationErrors {
  const errors: SiteSettingsValidationErrors = {};
  const title = stripControlChars(typeof input.siteTitle === 'string' ? input.siteTitle : '').trim();
  if (title.length === 0) {
    errors.siteTitle = 'Publication title is required.';
  } else if (title.length > FIELD_LIMITS.siteTitleMax) {
    errors.siteTitle = `Max ${FIELD_LIMITS.siteTitleMax} characters.`;
  }

  const editionLabel = stripControlChars(
    typeof input.editionLabel === 'string' ? input.editionLabel : '',
  ).trim();
  if (editionLabel.length > FIELD_LIMITS.editionLabelMax) {
    errors.editionLabel = `Max ${FIELD_LIMITS.editionLabelMax} characters.`;
  }

  const editionBanner = stripControlChars(
    typeof input.editionBanner === 'string' ? input.editionBanner : '',
  ).trim();
  if (editionBanner.length > FIELD_LIMITS.editionBannerMax) {
    errors.editionBanner = `Max ${FIELD_LIMITS.editionBannerMax} characters.`;
  }

  const announcementText = stripControlChars(
    typeof input.announcementText === 'string' ? input.announcementText : '',
  ).trim();
  if (announcementText.length > FIELD_LIMITS.announcementTextMax) {
    errors.announcementText = `Max ${FIELD_LIMITS.announcementTextMax} characters.`;
  }
  if (input.announcementEnabled && announcementText.length === 0) {
    errors.announcementText = 'Enter a front-page notice before enabling the banner.';
  }

  for (const id of ['catalog', 'library', 'typing', 'lineage', 'about'] as const) {
    const label = stripControlChars(input.pageLabels?.[id] ?? DEFAULT_PAGE_LABELS[id]).trim();
    if (label.length === 0) {
      errors.pageLabels ??= {};
      errors.pageLabels[id] = 'Page name is required.';
    } else if (label.length > FIELD_LIMITS.pageLabelMax) {
      errors.pageLabels ??= {};
      errors.pageLabels[id] = `Max ${FIELD_LIMITS.pageLabelMax} characters.`;
    }
  }

  const aboutTitle = stripControlChars(
    typeof input.aboutTitle === 'string' ? input.aboutTitle : '',
  ).trim();
  if (aboutTitle.length > FIELD_LIMITS.aboutTitleMax) {
    errors.aboutTitle = `Max ${FIELD_LIMITS.aboutTitleMax} characters.`;
  }

  const aboutSubtitle = stripControlChars(
    typeof input.aboutSubtitle === 'string' ? input.aboutSubtitle : '',
  ).trim();
  if (aboutSubtitle.length > FIELD_LIMITS.aboutSubtitleMax) {
    errors.aboutSubtitle = `Max ${FIELD_LIMITS.aboutSubtitleMax} characters.`;
  }

  const aboutContent = stripControlChars(
    typeof input.aboutContent === 'string' ? input.aboutContent : '',
    true,
  ).trim();
  if (aboutContent.length > FIELD_LIMITS.aboutContentMax) {
    errors.aboutContent = `Max ${FIELD_LIMITS.aboutContentMax} characters.`;
  }

  return errors;
}

function typeOrderIndex(type: string): number {
  const idx = CORE_TYPES.indexOf(type as CoreType);
  return idx >= 0 ? idx : CORE_TYPES.length;
}

function wingOrderIndex(fix: string, wing: string): number {
  if (!wing) return 99;
  const meta = CORE_META[fix as CoreType];
  if (!meta) return 99;
  const idx = meta.wings.indexOf(wing as CoreType);
  return idx >= 0 ? idx : 99;
}

function compareByTrifix(a: EnneagramEntry, b: EnneagramEntry): number {
  const aDigits = a.trifix.trim();
  const bDigits = b.trifix.trim();
  const maxLen = Math.max(aDigits.length, bDigits.length);
  for (let i = 0; i < maxLen; i += 1) {
    const ai = i < aDigits.length ? typeOrderIndex(aDigits[i]) : CORE_TYPES.length;
    const bi = i < bDigits.length ? typeOrderIndex(bDigits[i]) : CORE_TYPES.length;
    if (ai !== bi) return ai - bi;
  }
  return 0;
}

function compareByTrifixWings(a: EnneagramEntry, b: EnneagramEntry): number {
  const aTrifixWings = parseTrifixWings(a.trifixWings);
  const bTrifixWings = parseTrifixWings(b.trifixWings);
  const aDigits = a.trifix.trim();
  const bDigits = b.trifix.trim();
  const maxLen = Math.min(aDigits.length, bDigits.length);
  for (let i = 0; i < maxLen; i += 1) {
    const fix = aDigits[i] as CoreType;
    if (fix !== (bDigits[i] as CoreType) || !(fix in CORE_META)) continue;
    const center = getCenterForType(fix);
    const diff =
      wingOrderIndex(fix, aTrifixWings[center]) - wingOrderIndex(fix, bTrifixWings[center]);
    if (diff !== 0) return diff;
  }
  return 0;
}

function compareByInstincts(a: EnneagramEntry, b: EnneagramEntry): number {
  const instA = INSTINCTS.indexOf(a.instincts);
  const instB = INSTINCTS.indexOf(b.instincts);
  const safeA = instA >= 0 ? instA : INSTINCTS.length;
  const safeB = instB >= 0 ? instB : INSTINCTS.length;
  if (safeA !== safeB) return safeA - safeB;

  const expA = parseExpandedInstinctTokens(a.expandedInstincts);
  const expB = parseExpandedInstinctTokens(b.expandedInstincts);
  if (expA.length === 0 && expB.length === 0) return 0;
  if (expA.length === 0) return 1;
  if (expB.length === 0) return -1;

  const maxLen = Math.max(expA.length, expB.length);
  for (let i = 0; i < maxLen; i += 1) {
    const ai =
      i < expA.length ? EXPANDED_INSTINCT_CODES.indexOf(expA[i]) : EXPANDED_INSTINCT_CODES.length;
    const bi =
      i < expB.length ? EXPANDED_INSTINCT_CODES.indexOf(expB[i]) : EXPANDED_INSTINCT_CODES.length;
    if (ai !== bi) return ai - bi;
  }
  return 0;
}

export function compareEntriesByTypeOrder(a: EnneagramEntry, b: EnneagramEntry): number {
  const coreDiff = typeOrderIndex(a.core) - typeOrderIndex(b.core);
  if (coreDiff !== 0) return coreDiff;

  const coreWingDiff = wingOrderIndex(a.core, a.wing) - wingOrderIndex(b.core, b.wing);
  if (coreWingDiff !== 0) return coreWingDiff;

  const trifixDiff = compareByTrifix(a, b);
  if (trifixDiff !== 0) return trifixDiff;

  const trifixWingDiff = compareByTrifixWings(a, b);
  if (trifixWingDiff !== 0) return trifixWingDiff;

  const instDiff = compareByInstincts(a, b);
  if (instDiff !== 0) return instDiff;

  return a.name.localeCompare(b.name);
}

export function compareEntriesByInstinctOrder(a: EnneagramEntry, b: EnneagramEntry): number {
  const instDiff = compareByInstincts(a, b);
  if (instDiff !== 0) return instDiff;

  return compareEntriesByTypeOrder(a, b);
}

export function sanitizeLineageAuthorInput(
  input: Partial<LineageAuthorInput>,
): LineageAuthorInput {
  const eraFocus = LINEAGE_ERA_FOCUSES.includes(input.eraFocus as LineageEraFocus)
    ? (input.eraFocus as LineageEraFocus)
    : 'Process & Cosmology';
  const portraitFocal = PORTRAIT_FOCAL_POINTS.includes(
    input.portraitFocal as PortraitFocalPoint,
  )
    ? (input.portraitFocal as PortraitFocalPoint)
    : 'face';
  return {
    period: stripControlChars(typeof input.period === 'string' ? input.period : '')
      .trim()
      .slice(0, FIELD_LIMITS.lineagePeriodMax),
    authorName: stripControlChars(
      typeof input.authorName === 'string' ? input.authorName : '',
    )
      .trim()
      .slice(0, FIELD_LIMITS.lineageAuthorNameMax),
    roleTitle: stripControlChars(
      typeof input.roleTitle === 'string' ? input.roleTitle : '',
    )
      .trim()
      .slice(0, FIELD_LIMITS.lineageRoleTitleMax),
    summary: stripControlChars(typeof input.summary === 'string' ? input.summary : '')
      .trim()
      .slice(0, FIELD_LIMITS.lineageSummaryMax),
    eraFocus,
    isMajorShift: Boolean(input.isMajorShift),
    portraitUrl:
      typeof input.portraitUrl === 'string'
        ? getSafeLineagePortraitSrc(input.portraitUrl) ?? ''
        : '',
    portraitFocal,
    principalSources: stripControlChars(
      typeof input.principalSources === 'string' ? input.principalSources : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.lineageSourcesMax),
    definition: stripControlChars(
      typeof input.definition === 'string' ? input.definition : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.lineageDimensionMax),
    foundationalConcepts: stripControlChars(
      typeof input.foundationalConcepts === 'string' ? input.foundationalConcepts : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.lineageDimensionMax),
    methodology: stripControlChars(
      typeof input.methodology === 'string' ? input.methodology : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.lineageDimensionMax),
    process: stripControlChars(
      typeof input.process === 'string' ? input.process : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.lineageDimensionMax),
    contributionAndLimitations: stripControlChars(
      typeof input.contributionAndLimitations === 'string'
        ? input.contributionAndLimitations
        : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.lineageDimensionMax),
  };
}

export interface LineageValidationErrors {
  period?: string;
  authorName?: string;
  roleTitle?: string;
  summary?: string;
  portraitUrl?: string;
  principalSources?: string;
  definition?: string;
  foundationalConcepts?: string;
  methodology?: string;
  process?: string;
  contributionAndLimitations?: string;
}

export function validateLineageAuthorInput(
  input: Partial<LineageAuthorInput>,
): LineageValidationErrors {
  const errors: LineageValidationErrors = {};
  const period = stripControlChars(typeof input.period === 'string' ? input.period : '').trim();
  const authorName = stripControlChars(
    typeof input.authorName === 'string' ? input.authorName : '',
  ).trim();
  const roleTitle = stripControlChars(
    typeof input.roleTitle === 'string' ? input.roleTitle : '',
  ).trim();
  const summary = stripControlChars(typeof input.summary === 'string' ? input.summary : '').trim();
  const portraitUrl = stripControlChars(
    typeof input.portraitUrl === 'string' ? input.portraitUrl : '',
  ).trim();

  if (!period) errors.period = 'Period is required.';
  else if (period.length > FIELD_LIMITS.lineagePeriodMax) {
    errors.period = `Max ${FIELD_LIMITS.lineagePeriodMax} characters.`;
  }

  if (!authorName) errors.authorName = 'Author name is required.';
  else if (authorName.length > FIELD_LIMITS.lineageAuthorNameMax) {
    errors.authorName = `Max ${FIELD_LIMITS.lineageAuthorNameMax} characters.`;
  }

  if (!roleTitle) errors.roleTitle = 'Role or paradigm title is required.';
  else if (roleTitle.length > FIELD_LIMITS.lineageRoleTitleMax) {
    errors.roleTitle = `Max ${FIELD_LIMITS.lineageRoleTitleMax} characters.`;
  }

  if (summary.length > FIELD_LIMITS.lineageSummaryMax) {
    errors.summary = `Max ${FIELD_LIMITS.lineageSummaryMax} characters.`;
  }

  if (portraitUrl && getSafeLineagePortraitSrc(portraitUrl) === null) {
    errors.portraitUrl = 'Use a valid public http(s) URL, uploaded image, or archival portrait.';
  }

  const dimFields: Array<[keyof LineageValidationErrors, unknown, number]> = [
    ['principalSources', input.principalSources, FIELD_LIMITS.lineageSourcesMax],
    ['definition', input.definition, FIELD_LIMITS.lineageDimensionMax],
    ['foundationalConcepts', input.foundationalConcepts, FIELD_LIMITS.lineageDimensionMax],
    ['methodology', input.methodology, FIELD_LIMITS.lineageDimensionMax],
    ['process', input.process, FIELD_LIMITS.lineageDimensionMax],
    [
      'contributionAndLimitations',
      input.contributionAndLimitations,
      FIELD_LIMITS.lineageDimensionMax,
    ],
  ];
  for (const [key, raw, max] of dimFields) {
    const val = stripControlChars(typeof raw === 'string' ? raw : '', true).trim();
    if (val.length > max) {
      errors[key] = `Max ${max} characters.`;
    }
  }
  return errors;
}

/**
 * Splits a fictional character entry's name/subtitle into a clean display name
 * and secondary franchise/series label without mutating the underlying record.
 * Uses `entry.subtitle` when present; otherwise parses a trailing ` (Series)`.
 */
export function parseCharacterFranchise(entry: {
  name: string;
  subtitle?: string | null;
}): { displayName: string; franchise: string } {
  const rawName = (entry.name ?? '').trim();
  const rawSubtitle = (entry.subtitle ?? '').trim();
  if (rawSubtitle) {
    return { displayName: rawName, franchise: rawSubtitle };
  }
  const match = rawName.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (match) {
    const displayName = match[1].trim();
    const franchise = match[2].trim();
    if (displayName && franchise) {
      return { displayName, franchise };
    }
  }
  return { displayName: rawName, franchise: '' };
}
