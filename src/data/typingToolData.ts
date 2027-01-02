import {
  CORE_TYPES,
  FIELD_LIMITS,
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  INSTINCTS,
  formatCoreWing,
  getCenterForType,
  getSafeHref,
  getVideoKey,
  parseTimestampToSeconds,
  sanitizeContentVisibility,
  sanitizeTriadPoints,
  stripControlChars,
} from '../lib/validation';
import type {
  ContentVisibility,
  CoreType,
  InstinctStacking,
  WingType,
} from '../types/enneagram';
import {
  FIXATION_STEP_CODES,
  MOVEMENT_LINES,
  type FixationStepCode,
  type FixationStepsByFixMap,
  type WomByFixMap,
  getValidWingsForPoint,
} from '../lib/movementTheory';

export type CenterId = 'heart' | 'head' | 'gut';
export type TrifixCenterOrder = [CenterId, CenterId, CenterId];
export type CenterTriadSystemId = 'objectRelations' | 'hornevian' | 'harmonic';
export type InstinctCode = 'sp' | 'so' | 'sx';
export type InstinctRole = 'dominant' | 'secondary' | 'blind';
export type InstinctRoleMap = Partial<Record<InstinctCode, InstinctRole>>;
export type ToolWorkspaceTab = 'triads' | 'profile' | 'video';
export type ToolRailTab = 'video' | 'summary';

export interface CenterExpression {
  id: string;
  label: string;
  type: CoreType;
}

export interface CenterOption {
  id: CenterId;
  label: string;
  emotion: string;
  types: CoreType[];
  summary: string;
  expressions: CenterExpression[];
}

export interface TriadOption {
  id: string;
  label: string;
  types: CoreType[];
  byCenter: Record<CenterId, CoreType>;
  summary: string;
}

export interface CenterTriadSystem {
  id: CenterTriadSystemId;
  index: string;
  title: string;
  introSummary?: string;
  furtherNotice?: string;
  options: TriadOption[];
}

export interface ToolTimestampComment {
  id: string;
  time: string;
  triadPoints: string[];
  behavior: string;
  comment: string;
}

export interface ObservationTallies {
  instincts: Partial<Record<InstinctCode, number>>;
  instinctStacking: Partial<Record<InstinctStacking, number>>;
  wom: Record<string, number>;
  fixationSteps: Record<string, number>;
}

export interface ObservationTallyItem {
  key: string;
  label: string;
  count: number;
  detail?: string;
}

export interface ObservationTallySummary {
  totalCount: number;
  instincts: ObservationTallyItem[];
  instinctStacking: ObservationTallyItem[];
  wom: ObservationTallyItem[];
  fixationSteps: ObservationTallyItem[];
  topCues: Array<{ section: string; label: string; count: number }>;
}

export interface VideoSessionEntry {
  noteId?: string;
  videoUrl: string;
  videoTitle: string;
  videoNotes: string;
  triadSummary?: string;
  videoVisibility?: ContentVisibility;
  targetEntryId: string;
  timestamps: ToolTimestampComment[];
  manualTallies?: Record<string, number>;
  observationTallies?: ObservationTallies;
}

export interface AdminVideoAnalysisState {
  noteId?: string;
  videoUrl: string;
  videoTitle: string;
  videoNotes: string;
  triadSummary?: string;
  videoVisibility: ContentVisibility;
  targetEntryId: string;
  timestamps: ToolTimestampComment[];
  manualTallies: Record<string, number>;
  observationTallies: ObservationTallies;
  sessionsByKey: Record<string, VideoSessionEntry>;
}

export type CenterSelectionMap = Partial<Record<CenterId, string>>;

export interface TypingToolState {
  subject: string;
  profileVisibility: ContentVisibility;
  centersByCenter: Partial<Record<CenterId, CoreType>>;
  triadsByCenter: Record<CenterTriadSystemId, CenterSelectionMap>;
  core: CoreType | '';
  wing: WingType;
  gutFix: CoreType;
  gutWing: WingType;
  heartFix: CoreType;
  heartWing: WingType;
  headFix: CoreType;
  headWing: WingType;
  includeTrifix?: boolean;
  trifixOrder?: TrifixCenterOrder | null;
  womByFix: WomByFixMap;
  fixationStepsByFix: FixationStepsByFixMap;
  instincts: InstinctStacking | '';
  instinctRoles: InstinctRoleMap;
  coreEvidence: string;
  trifixEvidence: string;
  subtypeNotes: string;
  notes: string;
}

export const CENTER_ORDER: CenterId[] = ['heart', 'head', 'gut'];

export const CENTER_OPTIONS: CenterOption[] = [
  {
    id: 'heart',
    label: 'Heart',
    emotion: 'Shame & image',
    types: ['2', '3', '4'],
    summary:
      'Focused on identity, image, and emotional connection. Types 2, 3, and 4 track how they are perceived and where they stand relationally.',
    expressions: [
      { id: '2', label: 'Type 2', type: '2' },
      { id: '3', label: 'Type 3', type: '3' },
      { id: '4', label: 'Type 4', type: '4' },
    ],
  },
  {
    id: 'head',
    label: 'Head',
    emotion: 'Fear & certainty',
    types: ['5', '6', '7'],
    summary:
      'Focused on uncertainty, analysis, and mental security. Types 5, 6, and 7 each manage fear and orientation through distinct cognitive strategies.',
    expressions: [
      { id: '5', label: 'Type 5', type: '5' },
      { id: '6', label: 'Type 6', type: '6' },
      { id: '7', label: 'Type 7', type: '7' },
    ],
  },
  {
    id: 'gut',
    label: 'Gut',
    emotion: 'Anger & autonomy',
    types: ['8', '9', '1'],
    summary:
      'Focused on autonomy, boundaries, and instinctual resistance. Types 8, 9, and 1 each express or manage anger and control differently.',
    expressions: [
      { id: '8', label: 'Type 8', type: '8' },
      { id: '9', label: 'Type 9', type: '9' },
      { id: '1', label: 'Type 1', type: '1' },
    ],
  },
];

export const CENTERS_FURTHER_NOTICE =
  'Everyone operates across all three centers. These cues describe which center’s fixation and reactive pattern stand out most consistently.';

export const CENTER_LABEL_BY_ID: Record<CenterId, string> = {
  heart: 'Heart',
  head: 'Head',
  gut: 'Gut',
};

export const CENTER_ID_FROM_NAME: Record<'Gut' | 'Heart' | 'Head', CenterId> = {
  Gut: 'gut',
  Heart: 'heart',
  Head: 'head',
};

export const TRIAD_SYSTEMS: CenterTriadSystem[] = [
  {
    id: 'objectRelations',
    index: '2',
    title: 'Object-Relations',
    introSummary:
      'Object-Relations triads describe how each type relates to unmet core needs and handles attachment, disappointment, and reliance on others.',
    furtherNotice:
      'Look for whether someone adapts to maintain connection (Attachment), compares reality against an ideal (Frustration), or expects needs to go unmet and self-relies (Rejection).',
    options: [
      {
        id: 'attachment',
        label: 'Attachment',
        types: ['3', '6', '9'],
        byCenter: { heart: '3', head: '6', gut: '9' },
        summary:
          'Adapts to external objects, roles, or frameworks to preserve connection, alignment, and stability.',
      },
      {
        id: 'frustration',
        label: 'Frustration',
        types: ['4', '7', '1'],
        byCenter: { heart: '4', head: '7', gut: '1' },
        summary:
          'Holds an internal ideal and feels acute frustration or dissatisfaction when reality falls short.',
      },
      {
        id: 'rejection',
        label: 'Rejection',
        types: ['2', '5', '8'],
        byCenter: { heart: '2', head: '5', gut: '8' },
        summary:
          'Expects core needs to be rejected, preemptively limiting vulnerability and relying on self-contained leverage.',
      },
    ],
  },
  {
    id: 'hornevian',
    index: '3',
    title: 'Hornevian',
    furtherNotice:
      'Hornevian triads describe social stance under pressure: moving against others (Assertive), toward duty or rules (Compliant), or away into inner space (Withdrawn).',
    options: [
      {
        id: 'assertive',
        label: 'Assertive',
        types: ['3', '7', '8'],
        byCenter: { heart: '3', head: '7', gut: '8' },
        summary:
          'Moves forward against resistance to claim space, pursue objectives, and shape outcomes directly.',
      },
      {
        id: 'compliant',
        label: 'Compliant',
        types: ['2', '6', '1'],
        byCenter: { heart: '2', head: '6', gut: '1' },
        summary:
          'Moves toward duty, standards, or relational obligations to earn alignment and stability.',
      },
      {
        id: 'withdrawn',
        label: 'Withdrawn',
        types: ['4', '5', '9'],
        byCenter: { heart: '4', head: '5', gut: '9' },
        summary:
          'Steps back from direct engagement into imagination, analysis, or inertia to preserve inner equilibrium.',
      },
    ],
  },
  {
    id: 'harmonic',
    index: '4',
    title: 'Harmonic',
    options: [
      {
        id: 'positive',
        label: 'Positive',
        types: ['2', '7', '9'],
        byCenter: { heart: '2', head: '7', gut: '9' },
        summary:
          'Reframes difficulty toward optimism, reassurance, or comfort to avoid staying stuck in pain.',
      },
      {
        id: 'reactive',
        label: 'Reactive',
        types: ['4', '6', '8'],
        byCenter: { heart: '4', head: '6', gut: '8' },
        summary:
          'Meets conflict with direct emotional response and insists problems be acknowledged honestly.',
      },
      {
        id: 'competency',
        label: 'Competency',
        types: ['3', '5', '1'],
        byCenter: { heart: '3', head: '5', gut: '1' },
        summary:
          'Brackets personal feeling to manage crises through objectivity, structure, and execution.',
      },
    ],
  },
];

export const MATRIX_ROWS: CoreType[][] = [
  ['8', '9', '1'],
  ['2', '3', '4'],
  ['5', '6', '7'],
];

export const INSTINCT_CODES: InstinctCode[] = ['sp', 'so', 'sx'];

export const INSTINCT_ROLES: Array<{ id: InstinctRole; label: string }> = [
  { id: 'dominant', label: 'Dominant' },
  { id: 'secondary', label: 'Secondary' },
  { id: 'blind', label: 'Blind' },
];

export const INSTINCT_ROLE_LABEL: Record<InstinctRole, string> = {
  dominant: 'Dominant',
  secondary: 'Secondary',
  blind: 'Blind',
};

export const INSTINCT_INFO: Array<{ code: InstinctCode; label: string; summary: string }> = [
  {
    code: 'sp',
    label: 'Self-Preservation',
    summary: 'Physical security, comfort, resources, and practical stability.',
  },
  {
    code: 'so',
    label: 'Social',
    summary: 'Group dynamics, belonging, roles, status, and collective awareness.',
  },
  {
    code: 'sx',
    label: 'Sexual',
    summary: 'Attraction, chemistry, intensity, and deep one-to-one bonding.',
  },
];

export const STORAGE_KEY = 'enneagram-typing-tool-v3';
export const ADMIN_VIDEO_STORAGE_PREFIX = 'enneagram-typing-tool-admin-v1:';

export function createEmptyObservationTallies(): ObservationTallies {
  return {
    instincts: {},
    instinctStacking: {},
    wom: {},
    fixationSteps: {},
  };
}

export const DEFAULT_ADMIN_VIDEO_STATE: AdminVideoAnalysisState = {
  noteId: undefined,
  videoUrl: '',
  videoTitle: '',
  videoNotes: '',
  triadSummary: '',
  videoVisibility: 'admin_only',
  targetEntryId: '',
  timestamps: [],
  manualTallies: {},
  observationTallies: createEmptyObservationTallies(),
  sessionsByKey: {},
};

export const DEFAULT_STATE: TypingToolState = {
  subject: '',
  profileVisibility: 'admin_only',
  centersByCenter: {},
  triadsByCenter: {
    objectRelations: {},
    hornevian: {},
    harmonic: {},
  },
  core: '',
  wing: '',
  gutFix: '9',
  gutWing: '',
  heartFix: '4',
  heartWing: '',
  headFix: '7',
  headWing: '',
  includeTrifix: true,
  trifixOrder: null,
  womByFix: {},
  fixationStepsByFix: {},
  instincts: '',
  instinctRoles: {},
  coreEvidence: '',
  trifixEvidence: '',
  subtypeNotes: '',
  notes: '',
};

export function rolesFromStack(stack: InstinctStacking | ''): InstinctRoleMap {
  if (!stack) return {};
  const [dom, sec] = stack.split('/') as [InstinctCode, InstinctCode];
  const comp = INSTINCT_CODES.find((c) => c !== dom && c !== sec);
  const roles: InstinctRoleMap = {
    [dom]: 'dominant',
    [sec]: 'secondary',
  };
  if (comp) roles[comp] = 'blind';
  return roles;
}

export function stackFromRoles(roles: InstinctRoleMap): InstinctStacking | '' {
  const dom = INSTINCT_CODES.find((c) => roles[c] === 'dominant');
  const sec = INSTINCT_CODES.find((c) => roles[c] === 'secondary');
  if (!dom || !sec || dom === sec) return '';
  const candidate = `${dom}/${sec}` as InstinctStacking;
  return INSTINCTS.includes(candidate) ? candidate : '';
}

export function loadInitialState(): TypingToolState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<TypingToolState>;
    const loadedInstincts = parsed.instincts ?? '';
    const loadedRoles =
      parsed.instinctRoles && Object.keys(parsed.instinctRoles).length > 0
        ? parsed.instinctRoles
        : rolesFromStack(loadedInstincts);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      profileVisibility: sanitizeContentVisibility(parsed.profileVisibility, 'admin_only'),
      centersByCenter: parsed.centersByCenter ?? {},
      triadsByCenter: {
        objectRelations: parsed.triadsByCenter?.objectRelations ?? {},
        hornevian: parsed.triadsByCenter?.hornevian ?? {},
        harmonic: parsed.triadsByCenter?.harmonic ?? {},
      },
      instinctRoles: loadedRoles,
      includeTrifix:
        typeof parsed.includeTrifix === 'boolean' ? parsed.includeTrifix : true,
      trifixOrder: sanitizeTrifixOrder(parsed.trifixOrder),
      womByFix:
        parsed.womByFix && typeof parsed.womByFix === 'object' ? parsed.womByFix : {},
      fixationStepsByFix:
        parsed.fixationStepsByFix && typeof parsed.fixationStepsByFix === 'object'
          ? parsed.fixationStepsByFix
          : {},
      coreEvidence: typeof parsed.coreEvidence === 'string' ? parsed.coreEvidence : '',
      trifixEvidence: typeof parsed.trifixEvidence === 'string' ? parsed.trifixEvidence : '',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function getVideoSessionKey(rawUrl: string): string | null {
  return getVideoKey(rawUrl);
}

export function createTimestampId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ts-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function sortToolTimestamps(items: ToolTimestampComment[]): ToolTimestampComment[] {
  return [...items].sort((a, b) => {
    const secA = parseTimestampToSeconds(a.time) ?? Number.MAX_SAFE_INTEGER;
    const secB = parseTimestampToSeconds(b.time) ?? Number.MAX_SAFE_INTEGER;
    return secA - secB;
  });
}

export function sanitizeToolTimestamps(raw: unknown): ToolTimestampComment[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: ToolTimestampComment[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim().slice(0, 64)
        : `ts-${cleaned.length + 1}`;
    const time = stripControlChars(typeof obj.time === 'string' ? obj.time : '')
      .trim()
      .slice(0, FIELD_LIMITS.timestampTimeMax);
    const triadPoints = sanitizeTriadPoints(obj.triadPoints);
    const rawAspect =
      typeof obj.aspect === 'string' && obj.aspect !== 'General' ? `[${obj.aspect}] ` : '';
    const rawBehavior = stripControlChars(typeof obj.behavior === 'string' ? obj.behavior : '')
      .trim()
      .slice(0, FIELD_LIMITS.timestampLabelMax);
    const behavior =
      rawAspect && rawBehavior && !rawBehavior.startsWith(rawAspect)
        ? `${rawAspect}${rawBehavior}`.slice(0, FIELD_LIMITS.timestampLabelMax)
        : rawBehavior;
    const comment = stripControlChars(typeof obj.comment === 'string' ? obj.comment : '', true)
      .trim()
      .slice(0, FIELD_LIMITS.timestampNoteMax);
    if (!time || (!behavior && !comment)) continue;
    cleaned.push({ id, time, triadPoints, behavior, comment });
    if (cleaned.length >= FIELD_LIMITS.videoTimestampsMaxCount) break;
  }
  return sortToolTimestamps(cleaned);
}

export function sanitizeManualTallies(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const cleaned: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const canonical = sanitizeTriadPoints([k])[0];
    if (!canonical) continue;
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : 0;
    if (n > 0 && n <= 999) {
      cleaned[canonical] = n;
    }
  }
  return cleaned;
}

function clampTallyCount(raw: unknown): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : 0;
  return n > 0 ? Math.min(999, n) : 0;
}

export function getWomTallyKey(
  fix: CoreType,
  slot: 'first' | 'second',
  dest: CoreType,
  wing: CoreType,
): string {
  return `${fix}:${slot}:${dest}w${wing}`;
}

export function parseWomTallyKey(key: string): {
  fix: CoreType;
  slot: 'first' | 'second';
  dest: CoreType;
  wing: CoreType;
  label: string;
  shortLabel: string;
} | null {
  const match = /^([1-9]):(first|second):([1-9])w([1-9])$/.exec(key.trim());
  if (!match) return null;
  const fix = match[1] as CoreType;
  const slot = match[2] as 'first' | 'second';
  const dest = match[3] as CoreType;
  const wing = match[4] as CoreType;
  if (!CORE_TYPES.includes(fix) || !CORE_TYPES.includes(dest) || !CORE_TYPES.includes(wing)) {
    return null;
  }
  const expectedDest = MOVEMENT_LINES[fix][slot === 'first' ? 0 : 1];
  if (dest !== expectedDest) return null;
  if (!getValidWingsForPoint(dest).includes(wing)) return null;
  const slotLabel = slot === 'first' ? '1st' : '2nd';
  return {
    fix,
    slot,
    dest,
    wing,
    label: `Fix ${fix} (${slotLabel}): ${dest}w${wing}`,
    shortLabel: `${fix}→${dest}w${wing}`,
  };
}

export function getFixationStepTallyKey(
  fix: CoreType,
  slot: 'start' | 'end',
  code: FixationStepCode,
): string {
  return `${fix}:${slot}:${code}`;
}

export function parseFixationStepTallyKey(key: string): {
  fix: CoreType;
  slot: 'start' | 'end';
  code: FixationStepCode;
  label: string;
  shortLabel: string;
} | null {
  const match = /^([1-9]):(start|end):([xyz])$/.exec(key.trim());
  if (!match) return null;
  const fix = match[1] as CoreType;
  const slot = match[2] as 'start' | 'end';
  const code = match[3] as FixationStepCode;
  if (!CORE_TYPES.includes(fix) || !FIXATION_STEP_CODES.includes(code)) return null;
  const stepLabel = slot === 'start' ? 'Step 1' : 'Step 2';
  return {
    fix,
    slot,
    code,
    label: `Fix ${fix} ${stepLabel}: ${code}`,
    shortLabel: `${fix} ${slot === 'start' ? 'S1' : 'S2'}:${code}`,
  };
}

export function sanitizeObservationTallies(raw: unknown): ObservationTallies {
  const out = createEmptyObservationTallies();
  if (!raw || typeof raw !== 'object') return out;
  const obj = raw as Record<string, unknown>;

  if (obj.instincts && typeof obj.instincts === 'object') {
    for (const code of INSTINCT_CODES) {
      const n = clampTallyCount((obj.instincts as Record<string, unknown>)[code]);
      if (n > 0) out.instincts[code] = n;
    }
  }

  if (obj.instinctStacking && typeof obj.instinctStacking === 'object') {
    for (const stack of INSTINCTS) {
      const n = clampTallyCount((obj.instinctStacking as Record<string, unknown>)[stack]);
      if (n > 0) out.instinctStacking[stack] = n;
    }
  }

  if (obj.wom && typeof obj.wom === 'object') {
    for (const [k, v] of Object.entries(obj.wom as Record<string, unknown>)) {
      if (!parseWomTallyKey(k)) continue;
      const n = clampTallyCount(v);
      if (n > 0) out.wom[k] = n;
    }
  }

  if (obj.fixationSteps && typeof obj.fixationSteps === 'object') {
    for (const [k, v] of Object.entries(obj.fixationSteps as Record<string, unknown>)) {
      if (!parseFixationStepTallyKey(k)) continue;
      const n = clampTallyCount(v);
      if (n > 0) out.fixationSteps[k] = n;
    }
  }

  return out;
}

export function hasAnyObservationTallies(
  tallies: ObservationTallies | undefined,
  section?: keyof ObservationTallies,
): boolean {
  if (!tallies) return false;
  if (section) {
    return Object.values(tallies[section] ?? {}).some((v) => typeof v === 'number' && v > 0);
  }
  return (
    hasAnyObservationTallies(tallies, 'instincts') ||
    hasAnyObservationTallies(tallies, 'instinctStacking') ||
    hasAnyObservationTallies(tallies, 'wom') ||
    hasAnyObservationTallies(tallies, 'fixationSteps')
  );
}

export function countObservationTallies(tallies: ObservationTallies | undefined): number {
  if (!tallies) return 0;
  const sum = (map: Record<string, number | undefined>) =>
    Object.values(map).reduce<number>((acc, v) => acc + clampTallyCount(v), 0);
  return (
    sum(tallies.instincts) +
    sum(tallies.instinctStacking) +
    sum(tallies.wom) +
    sum(tallies.fixationSteps)
  );
}

export function summarizeObservationTallies(
  tallies: ObservationTallies | undefined,
): ObservationTallySummary {
  const safe = sanitizeObservationTallies(tallies);

  const instincts: ObservationTallyItem[] = INSTINCT_CODES.flatMap((code) => {
    const count = clampTallyCount(safe.instincts[code]);
    if (count <= 0) return [];
    const info = INSTINCT_INFO.find((i) => i.code === code);
    return [{ key: code, label: code.toUpperCase(), detail: info?.label, count }];
  }).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const instinctStacking: ObservationTallyItem[] = INSTINCTS.flatMap((stack) => {
    const count = clampTallyCount(safe.instinctStacking[stack]);
    if (count <= 0) return [];
    return [{ key: stack, label: stack.toUpperCase(), count }];
  }).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const wom: ObservationTallyItem[] = Object.entries(safe.wom)
    .flatMap(([key, val]) => {
      const parsed = parseWomTallyKey(key);
      const count = clampTallyCount(val);
      if (!parsed || count <= 0) return [];
      return [
        {
          key,
          label: parsed.label,
          detail: parsed.shortLabel,
          count,
        },
      ];
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const fixationSteps: ObservationTallyItem[] = Object.entries(safe.fixationSteps)
    .flatMap(([key, val]) => {
      const parsed = parseFixationStepTallyKey(key);
      const count = clampTallyCount(val);
      if (!parsed || count <= 0) return [];
      return [
        {
          key,
          label: parsed.label,
          detail: parsed.shortLabel,
          count,
        },
      ];
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const totalCount =
    instincts.reduce((s, i) => s + i.count, 0) +
    instinctStacking.reduce((s, i) => s + i.count, 0) +
    wom.reduce((s, i) => s + i.count, 0) +
    fixationSteps.reduce((s, i) => s + i.count, 0);

  const topCues: Array<{ section: string; label: string; count: number }> = [
    ...instincts.slice(0, 2).map((i) => ({ section: 'Instinct', label: i.label, count: i.count })),
    ...instinctStacking
      .slice(0, 2)
      .map((i) => ({ section: 'Stack', label: i.label, count: i.count })),
    ...wom
      .slice(0, 2)
      .map((i) => ({ section: 'WoM', label: i.detail || i.label, count: i.count })),
    ...fixationSteps
      .slice(0, 2)
      .map((i) => ({ section: 'Step', label: i.detail || i.label, count: i.count })),
  ].sort((a, b) => b.count - a.count);

  return {
    totalCount,
    instincts,
    instinctStacking,
    wom,
    fixationSteps,
    topCues,
  };
}

export interface ParsedObservationTallyEntry {
  label: string;
  count: number;
}

export interface ParsedObservationTallySummary {
  instincts: ParsedObservationTallyEntry[];
  instinctStacking: ParsedObservationTallyEntry[];
  wom: ParsedObservationTallyEntry[];
  fixationSteps: ParsedObservationTallyEntry[];
  totalCount: number;
  hasAny: boolean;
  topBadges: Array<{ section: string; label: string; count: number }>;
  remainingSummary: string;
}

const OBS_TALLY_PREFIX = 'Observation Tallies — ';

export function formatObservationTallySummaryLines(
  summary: ObservationTallySummary,
): string[] {
  const lines: string[] = [];
  if (summary.instincts.length > 0) {
    lines.push(
      `${OBS_TALLY_PREFIX}Instincts: ${summary.instincts.map((i) => `${i.label} x${i.count}`).join(' | ')}`,
    );
  }
  if (summary.instinctStacking.length > 0) {
    lines.push(
      `${OBS_TALLY_PREFIX}Stacking: ${summary.instinctStacking.map((i) => `${i.label} x${i.count}`).join(' | ')}`,
    );
  }
  if (summary.wom.length > 0) {
    lines.push(
      `${OBS_TALLY_PREFIX}WoM: ${summary.wom.map((i) => `${i.detail || i.label} x${i.count}`).join(' | ')}`,
    );
  }
  if (summary.fixationSteps.length > 0) {
    lines.push(
      `${OBS_TALLY_PREFIX}Fixation Steps: ${summary.fixationSteps.map((i) => `${i.detail || i.label} x${i.count}`).join(' | ')}`,
    );
  }
  return lines;
}

function parseTallyPairList(raw: string): ParsedObservationTallyEntry[] {
  const out: ParsedObservationTallyEntry[] = [];
  for (const part of raw.split('|')) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const match = cleaned.match(/^(.+?)\s+[x×](\d+)$/i);
    if (!match) continue;
    const label = match[1].trim();
    const count = Number.parseInt(match[2], 10);
    if (label && Number.isFinite(count) && count > 0) {
      out.push({ label, count });
    }
  }
  return out.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function parseObservationTallySummary(
  triadSummary: string | null | undefined,
): ParsedObservationTallySummary {
  const instincts: ParsedObservationTallyEntry[] = [];
  const instinctStacking: ParsedObservationTallyEntry[] = [];
  const wom: ParsedObservationTallyEntry[] = [];
  const fixationSteps: ParsedObservationTallyEntry[] = [];
  const remainingLines: string[] = [];

  for (const line of (triadSummary ?? '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith(`${OBS_TALLY_PREFIX}Instincts:`)) {
      instincts.push(...parseTallyPairList(trimmed.slice(`${OBS_TALLY_PREFIX}Instincts:`.length)));
    } else if (trimmed.startsWith(`${OBS_TALLY_PREFIX}Stacking:`)) {
      instinctStacking.push(
        ...parseTallyPairList(trimmed.slice(`${OBS_TALLY_PREFIX}Stacking:`.length)),
      );
    } else if (trimmed.startsWith(`${OBS_TALLY_PREFIX}WoM:`)) {
      wom.push(...parseTallyPairList(trimmed.slice(`${OBS_TALLY_PREFIX}WoM:`.length)));
    } else if (trimmed.startsWith(`${OBS_TALLY_PREFIX}Fixation Steps:`)) {
      fixationSteps.push(
        ...parseTallyPairList(trimmed.slice(`${OBS_TALLY_PREFIX}Fixation Steps:`.length)),
      );
    } else if (
      trimmed.startsWith('Final Result:') ||
      trimmed.startsWith('Final WoM:') ||
      trimmed.startsWith('Final Steps:')
    ) {
      // Structured per-report Final Result snapshot lines handled separately
      continue;
    } else {
      remainingLines.push(trimmed);
    }
  }

  const totalCount =
    instincts.reduce((s, i) => s + i.count, 0) +
    instinctStacking.reduce((s, i) => s + i.count, 0) +
    wom.reduce((s, i) => s + i.count, 0) +
    fixationSteps.reduce((s, i) => s + i.count, 0);

  const topBadges = [
    ...instincts.slice(0, 3).map((i) => ({ section: 'Instinct', ...i })),
    ...instinctStacking.slice(0, 2).map((i) => ({ section: 'Stack', ...i })),
    ...wom.slice(0, 2).map((i) => ({ section: 'WoM', ...i })),
    ...fixationSteps.slice(0, 2).map((i) => ({ section: 'Step', ...i })),
  ].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return {
    instincts,
    instinctStacking,
    wom,
    fixationSteps,
    totalCount,
    hasAny: totalCount > 0,
    topBadges,
    remainingSummary: remainingLines.join('\n'),
  };
}

export function parsedToObservationTallySummary(
  parsed: ParsedObservationTallySummary,
): ObservationTallySummary {
  const mapEntries = (entries: ParsedObservationTallyEntry[]): ObservationTallyItem[] =>
    entries.map((entry) => ({
      key: entry.label,
      label: entry.label,
      count: entry.count,
    }));

  return {
    totalCount: parsed.totalCount,
    instincts: mapEntries(parsed.instincts),
    instinctStacking: mapEntries(parsed.instinctStacking),
    wom: mapEntries(parsed.wom),
    fixationSteps: mapEntries(parsed.fixationSteps),
    topCues: parsed.topBadges.map((b) => ({
      section: b.section,
      label: b.label,
      count: b.count,
    })),
  };
}

export function withSyncedVideoSession(
  nextState: AdminVideoAnalysisState,
): AdminVideoAnalysisState {
  const key = getVideoSessionKey(nextState.videoUrl);
  const videoVisibility = sanitizeContentVisibility(nextState.videoVisibility, 'admin_only');
  const observationTallies = sanitizeObservationTallies(nextState.observationTallies);
  if (!key) return { ...nextState, videoVisibility, observationTallies };
  const normalizedUrl = getSafeHref(nextState.videoUrl) ?? nextState.videoUrl.trim();
  const manualTallies = sanitizeManualTallies(nextState.manualTallies);
  return {
    ...nextState,
    videoVisibility,
    observationTallies,
    sessionsByKey: {
      ...nextState.sessionsByKey,
      [key]: {
        ...(nextState.noteId ? { noteId: nextState.noteId } : {}),
        videoUrl: normalizedUrl,
        videoTitle: nextState.videoTitle ?? '',
        videoNotes: nextState.videoNotes ?? '',
        triadSummary: nextState.triadSummary ?? '',
        videoVisibility,
        targetEntryId: nextState.targetEntryId,
        timestamps: nextState.timestamps,
        ...(Object.keys(manualTallies).length > 0 ? { manualTallies } : {}),
        ...(hasAnyObservationTallies(observationTallies) ? { observationTallies } : {}),
      },
    },
  };
}

export function loadAdminVideoState(
  adminUserId: string | null | undefined,
): AdminVideoAnalysisState {
  if (!adminUserId) return DEFAULT_ADMIN_VIDEO_STATE;
  try {
    const raw = window.localStorage.getItem(`${ADMIN_VIDEO_STORAGE_PREFIX}${adminUserId}`);
    if (!raw) return DEFAULT_ADMIN_VIDEO_STATE;
    const parsed = JSON.parse(raw) as Partial<AdminVideoAnalysisState>;
    const videoUrl = stripControlChars(typeof parsed.videoUrl === 'string' ? parsed.videoUrl : '')
      .trim()
      .slice(0, FIELD_LIMITS.urlMax);
    const videoTitle = stripControlChars(
      typeof parsed.videoTitle === 'string' ? parsed.videoTitle : '',
    )
      .trim()
      .slice(0, FIELD_LIMITS.videoNoteTitleMax);
    const videoNotes = stripControlChars(
      typeof parsed.videoNotes === 'string' ? parsed.videoNotes : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.videoNoteBodyMax);
    const triadSummary = stripControlChars(
      typeof parsed.triadSummary === 'string' ? parsed.triadSummary : '',
      true,
    )
      .trim()
      .slice(0, FIELD_LIMITS.videoNoteTriadSummaryMax);
    const noteId =
      typeof parsed.noteId === 'string' && parsed.noteId.trim()
        ? parsed.noteId.trim().slice(0, FIELD_LIMITS.idMax)
        : undefined;
    const videoVisibility = sanitizeContentVisibility(parsed.videoVisibility, 'admin_only');
    const targetEntryId =
      typeof parsed.targetEntryId === 'string' ? parsed.targetEntryId.trim().slice(0, 128) : '';
    const timestamps = sanitizeToolTimestamps(parsed.timestamps);
    const manualTallies = sanitizeManualTallies(parsed.manualTallies);
    const observationTallies = sanitizeObservationTallies(parsed.observationTallies);
    const sessionsByKey: Record<string, VideoSessionEntry> = {};
    if (parsed.sessionsByKey && typeof parsed.sessionsByKey === 'object') {
      for (const [, sessionRaw] of Object.entries(parsed.sessionsByKey)) {
        if (!sessionRaw || typeof sessionRaw !== 'object') continue;
        const s = sessionRaw as Partial<VideoSessionEntry>;
        const sUrl = stripControlChars(typeof s.videoUrl === 'string' ? s.videoUrl : '')
          .trim()
          .slice(0, FIELD_LIMITS.urlMax);
        const sKey = getVideoSessionKey(sUrl);
        if (!sKey) continue;
        const sNoteId =
          typeof s.noteId === 'string' && s.noteId.trim()
            ? s.noteId.trim().slice(0, FIELD_LIMITS.idMax)
            : undefined;
        const sManualTallies = sanitizeManualTallies(s.manualTallies);
        const sObservationTallies = sanitizeObservationTallies(s.observationTallies);
        sessionsByKey[sKey] = {
          ...(sNoteId ? { noteId: sNoteId } : {}),
          videoUrl: getSafeHref(sUrl) ?? sUrl,
          videoTitle: stripControlChars(typeof s.videoTitle === 'string' ? s.videoTitle : '')
            .trim()
            .slice(0, FIELD_LIMITS.videoNoteTitleMax),
          videoNotes: stripControlChars(
            typeof s.videoNotes === 'string' ? s.videoNotes : '',
            true,
          )
            .trim()
            .slice(0, FIELD_LIMITS.videoNoteBodyMax),
          triadSummary: stripControlChars(
            typeof s.triadSummary === 'string' ? s.triadSummary : '',
            true,
          )
            .trim()
            .slice(0, FIELD_LIMITS.videoNoteTriadSummaryMax),
          videoVisibility: sanitizeContentVisibility(s.videoVisibility, 'admin_only'),
          targetEntryId:
            typeof s.targetEntryId === 'string' ? s.targetEntryId.trim().slice(0, 128) : '',
          timestamps: sanitizeToolTimestamps(s.timestamps),
          ...(Object.keys(sManualTallies).length > 0 ? { manualTallies: sManualTallies } : {}),
          ...(hasAnyObservationTallies(sObservationTallies)
            ? { observationTallies: sObservationTallies }
            : {}),
        };
        if (Object.keys(sessionsByKey).length >= 25) break;
      }
    }
    return withSyncedVideoSession({
      noteId,
      videoUrl,
      videoTitle,
      videoNotes,
      triadSummary,
      videoVisibility,
      targetEntryId,
      timestamps,
      manualTallies,
      observationTallies,
      sessionsByKey,
    });
  } catch {
    return DEFAULT_ADMIN_VIDEO_STATE;
  }
}

export const TRIFIX_ORDER_PRESETS: ReadonlyArray<{
  key: string;
  label: string;
  shortLabel: string;
  order: TrifixCenterOrder;
}> = [
  { key: 'heart-head-gut', label: 'Heart · Head · Gut', shortLabel: 'H·Hd·G', order: ['heart', 'head', 'gut'] },
  { key: 'heart-gut-head', label: 'Heart · Gut · Head', shortLabel: 'H·G·Hd', order: ['heart', 'gut', 'head'] },
  { key: 'head-heart-gut', label: 'Head · Heart · Gut', shortLabel: 'Hd·H·G', order: ['head', 'heart', 'gut'] },
  { key: 'head-gut-heart', label: 'Head · Gut · Heart', shortLabel: 'Hd·G·H', order: ['head', 'gut', 'heart'] },
  { key: 'gut-heart-head', label: 'Gut · Heart · Head', shortLabel: 'G·H·Hd', order: ['gut', 'heart', 'head'] },
  { key: 'gut-head-heart', label: 'Gut · Head · Heart', shortLabel: 'G·Hd·H', order: ['gut', 'head', 'heart'] },
];

export function sanitizeTrifixOrder(raw: unknown): TrifixCenterOrder | null {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  const seen = new Set<string>();
  for (const item of raw) {
    if (item !== 'heart' && item !== 'head' && item !== 'gut') return null;
    if (seen.has(item)) return null;
    seen.add(item);
  }
  return [raw[0], raw[1], raw[2]] as TrifixCenterOrder;
}

export function getDefaultTrifixOrder(core: CoreType | ''): TrifixCenterOrder {
  if (!core) return ['heart', 'head', 'gut'];
  const center = getCenterForType(core);
  if (center === 'Gut') return ['gut', 'heart', 'head'];
  if (center === 'Heart') return ['heart', 'head', 'gut'];
  return ['head', 'heart', 'gut'];
}

export function resolveTrifixOrder(
  core: CoreType | '',
  customOrder?: TrifixCenterOrder | null,
): TrifixCenterOrder {
  const safeCustom = sanitizeTrifixOrder(customOrder);
  return safeCustom ?? getDefaultTrifixOrder(core);
}

export function getTrifixOrderKey(order: TrifixCenterOrder): string {
  return `${order[0]}-${order[1]}-${order[2]}`;
}

export function buildTrifixCode(
  core: CoreType | '',
  gutFix: CoreType,
  heartFix: CoreType,
  headFix: CoreType,
  trifixOrder?: TrifixCenterOrder | null,
): string {
  const order = resolveTrifixOrder(core, trifixOrder);
  const byCenter: Record<CenterId, CoreType> = {
    gut: gutFix,
    heart: heartFix,
    head: headFix,
  };
  return order.map((center) => byCenter[center]).join('');
}

export function buildTrifixDisplay(
  core: CoreType | '',
  gutFix: CoreType,
  gutWing: WingType,
  heartFix: CoreType,
  heartWing: WingType,
  headFix: CoreType,
  headWing: WingType,
  trifixOrder?: TrifixCenterOrder | null,
): string {
  const hasAnyFixWing = Boolean(gutWing || heartWing || headWing);
  if (!hasAnyFixWing) return buildTrifixCode(core, gutFix, heartFix, headFix, trifixOrder);
  const order = resolveTrifixOrder(core, trifixOrder);
  const byCenter: Record<CenterId, string> = {
    gut: formatCoreWing(gutFix, gutWing),
    heart: formatCoreWing(heartFix, heartWing),
    head: formatCoreWing(headFix, headWing),
  };
  return order.map((center) => byCenter[center]).join('-');
}

export function getExactTriadLabelsForType(type: CoreType): string[] {
  return TRIAD_SYSTEMS.flatMap((sys) => {
    const opt = sys.options.find((o) => o.types.includes(type));
    return opt ? [opt.label] : [];
  });
}

export function computeCenterMatchStats(
  centersByCenter: TypingToolState['centersByCenter'],
  triadsByCenter: TypingToolState['triadsByCenter'],
) {
  const stats = {} as Record<
    CenterId,
    {
      selectedCount: number;
      bestTypes: CoreType[];
      scores: Record<CoreType, number>;
    }
  >;

  for (const center of CENTER_ORDER) {
    const typesForCenter: readonly CoreType[] =
      center === 'gut' ? GUT_TYPES : center === 'heart' ? HEART_TYPES : HEAD_TYPES;
    let selectedCount = 0;
    const scores: Record<CoreType, number> = {
      '1': 0,
      '2': 0,
      '3': 0,
      '4': 0,
      '5': 0,
      '6': 0,
      '7': 0,
      '8': 0,
      '9': 0,
    };

    const pickedCenterType = centersByCenter[center];
    if (pickedCenterType) {
      selectedCount += 1;
      scores[pickedCenterType] += 1;
    }

    for (const sys of TRIAD_SYSTEMS) {
      const pickedId = triadsByCenter[sys.id][center];
      if (!pickedId) continue;
      const opt = sys.options.find((o) => o.id === pickedId);
      if (!opt) continue;
      selectedCount += 1;
      scores[opt.byCenter[center]] += 1;
    }

    const bestTypes =
      selectedCount > 0 ? typesForCenter.filter((t) => scores[t] === selectedCount) : [];

    stats[center] = { selectedCount, bestTypes, scores };
  }

  return stats;
}

export function computeMatchByType(
  centerMatchStats: ReturnType<typeof computeCenterMatchStats>,
) {
  const map = {} as Record<CoreType, { matched: number; total: number; isExact: boolean }>;

  for (const type of CORE_TYPES) {
    const centerId = CENTER_ID_FROM_NAME[getCenterForType(type)];
    const centerStats = centerMatchStats[centerId];
    const total = centerStats.selectedCount;
    const matched = centerStats.scores[type];

    map[type] = {
      matched,
      total,
      isExact: total > 0 && matched === total,
    };
  }

  return map;
}
