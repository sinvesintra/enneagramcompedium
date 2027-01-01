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
import type { FixationStepsByFixMap, WomByFixMap } from '../lib/movementTheory';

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

export function withSyncedVideoSession(
  nextState: AdminVideoAnalysisState,
): AdminVideoAnalysisState {
  const key = getVideoSessionKey(nextState.videoUrl);
  const videoVisibility = sanitizeContentVisibility(nextState.videoVisibility, 'admin_only');
  if (!key) return { ...nextState, videoVisibility };
  const normalizedUrl = getSafeHref(nextState.videoUrl) ?? nextState.videoUrl.trim();
  const manualTallies = sanitizeManualTallies(nextState.manualTallies);
  return {
    ...nextState,
    videoVisibility,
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
