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
  sanitizeTriadPoints,
  stripControlChars,
} from '../lib/validation';
import type {
  CoreType,
  InstinctStacking,
  WingType,
} from '../types/enneagram';

export type CenterId = 'heart' | 'head' | 'gut';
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
  targetEntryId: string;
  timestamps: ToolTimestampComment[];
}

export interface AdminVideoAnalysisState {
  noteId?: string;
  videoUrl: string;
  videoTitle: string;
  videoNotes: string;
  triadSummary?: string;
  targetEntryId: string;
  timestamps: ToolTimestampComment[];
  sessionsByKey: Record<string, VideoSessionEntry>;
}

export type CenterSelectionMap = Partial<Record<CenterId, string>>;

export interface TypingToolState {
  subject: string;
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
    emotion: 'Feelings & identity',
    types: ['2', '3', '4'],
    summary:
      'Focuses on feelings, identity, and connection. Types 2, 3, and 4 often pay close attention to relationships and how they are seen.',
    expressions: [
      { id: '2', label: 'Focus on helping others', type: '2' },
      { id: '3', label: 'Build impressive narrative', type: '3' },
      { id: '4', label: 'Emphasize what is missing', type: '4' },
    ],
  },
  {
    id: 'head',
    label: 'Head',
    emotion: 'Thinking & safety',
    types: ['5', '6', '7'],
    summary:
      'Focuses on questions, planning, and finding a sense of safety. Types 5, 6, and 7 each respond to uncertainty in a different way.',
    expressions: [
      { id: '5', label: 'Withdraw to analyze', type: '5' },
      { id: '6', label: 'Question & scan risks', type: '6' },
      { id: '7', label: 'Reframe into options', type: '7' },
    ],
  },
  {
    id: 'gut',
    label: 'Gut',
    emotion: 'Instinct & action',
    types: ['8', '9', '1'],
    summary:
      'Focuses on instinct, action, and personal boundaries. Types 8, 9, and 1 respond in their own ways when they feel blocked or pushed.',
    expressions: [
      { id: '8', label: 'Push directly outward', type: '8' },
      { id: '9', label: 'Route of least resistance', type: '9' },
      { id: '1', label: 'Hold impulses in control', type: '1' },
    ],
  },
];

export const CENTERS_FURTHER_NOTICE =
  'Everyone uses feelings, thinking, and instinct. These groups help describe which patterns stand out most.';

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
    title: 'How We Relate',
    introSummary:
      'These groups describe how people handle connection, especially when they feel a need is not being met.',
    furtherNotice:
      'Notice whether someone adapts, holds on to an ideal, or prefers to rely on themselves.',
    options: [
      {
        id: 'attachment',
        label: 'Adapt to fit in',
        types: ['3', '6', '9'],
        byCenter: { heart: '3', head: '6', gut: '9' },
        summary:
          'Looks to people, roles, or routines for direction and reassurance.',
      },
      {
        id: 'frustration',
        label: 'Hold on to an ideal',
        types: ['4', '7', '1'],
        byCenter: { heart: '4', head: '7', gut: '1' },
        summary:
          'Compares real life with an ideal and may feel disappointed when things fall short.',
      },
      {
        id: 'rejection',
        label: 'Rely on yourself',
        types: ['2', '5', '8'],
        byCenter: { heart: '2', head: '5', gut: '8' },
        summary:
          'Tries to stay self-reliant and may carefully decide when to depend on others.',
      },
    ],
  },
  {
    id: 'hornevian',
    index: '3',
    title: 'How We Respond',
    furtherNotice:
      'Notice whether someone moves forward, meets expectations, or steps back when facing a challenge.',
    options: [
      {
        id: 'assertive',
        label: 'Move forward',
        types: ['3', '7', '8'],
        byCenter: { heart: '3', head: '7', gut: '8' },
        summary:
          'Acts quickly to pursue goals and make things happen.',
      },
      {
        id: 'compliant',
        label: 'Meet expectations',
        types: ['2', '6', '1'],
        byCenter: { heart: '2', head: '6', gut: '1' },
        summary:
          'Tries to meet responsibilities and do what seems expected or right.',
      },
      {
        id: 'withdrawn',
        label: 'Step back',
        types: ['4', '5', '9'],
        byCenter: { heart: '4', head: '5', gut: '9' },
        summary:
          'Takes time alone to think, imagine, or protect personal space.',
      },
    ],
  },
  {
    id: 'harmonic',
    index: '4',
    title: 'How We Handle Setbacks',
    options: [
      {
        id: 'positive',
        label: 'Look for the bright side',
        types: ['2', '7', '9'],
        byCenter: { heart: '2', head: '7', gut: '9' },
        summary:
          'Looks for hope or a better angle when something goes wrong.',
      },
      {
        id: 'reactive',
        label: 'Show what is wrong',
        types: ['4', '6', '8'],
        byCenter: { heart: '4', head: '6', gut: '8' },
        summary:
          'Faces problems directly and is willing to express frustration.',
      },
      {
        id: 'competency',
        label: 'Stay calm and solve it',
        types: ['3', '5', '1'],
        byCenter: { heart: '3', head: '5', gut: '1' },
        summary:
          'Sets feelings aside for a moment to focus on solving the problem.',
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
  { id: 'dominant', label: 'Main focus' },
  { id: 'secondary', label: 'Second focus' },
  { id: 'blind', label: 'Least used' },
];

export const INSTINCT_ROLE_LABEL: Record<InstinctRole, string> = {
  dominant: 'Main focus',
  secondary: 'Second focus',
  blind: 'Least used',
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
    label: 'One-to-one',
    summary: 'Close bonds, attraction, and the intensity of one-to-one connection.',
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
  targetEntryId: '',
  timestamps: [],
  sessionsByKey: {},
};

export const DEFAULT_STATE: TypingToolState = {
  subject: '',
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
      centersByCenter: parsed.centersByCenter ?? {},
      triadsByCenter: {
        objectRelations: parsed.triadsByCenter?.objectRelations ?? {},
        hornevian: parsed.triadsByCenter?.hornevian ?? {},
        harmonic: parsed.triadsByCenter?.harmonic ?? {},
      },
      instinctRoles: loadedRoles,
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

export function withSyncedVideoSession(
  nextState: AdminVideoAnalysisState,
): AdminVideoAnalysisState {
  const key = getVideoSessionKey(nextState.videoUrl);
  if (!key) return nextState;
  const normalizedUrl = getSafeHref(nextState.videoUrl) ?? nextState.videoUrl.trim();
  return {
    ...nextState,
    sessionsByKey: {
      ...nextState.sessionsByKey,
      [key]: {
        ...(nextState.noteId ? { noteId: nextState.noteId } : {}),
        videoUrl: normalizedUrl,
        videoTitle: nextState.videoTitle ?? '',
        videoNotes: nextState.videoNotes ?? '',
        triadSummary: nextState.triadSummary ?? '',
        targetEntryId: nextState.targetEntryId,
        timestamps: nextState.timestamps,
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
    const targetEntryId =
      typeof parsed.targetEntryId === 'string' ? parsed.targetEntryId.trim().slice(0, 128) : '';
    const timestamps = sanitizeToolTimestamps(parsed.timestamps);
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
          targetEntryId:
            typeof s.targetEntryId === 'string' ? s.targetEntryId.trim().slice(0, 128) : '',
          timestamps: sanitizeToolTimestamps(s.timestamps),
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
      targetEntryId,
      timestamps,
      sessionsByKey,
    });
  } catch {
    return DEFAULT_ADMIN_VIDEO_STATE;
  }
}

export function buildTrifixCode(
  core: CoreType | '',
  gutFix: CoreType,
  heartFix: CoreType,
  headFix: CoreType,
): string {
  if (!core) return `${heartFix}${headFix}${gutFix}`;
  const center = getCenterForType(core);
  if (center === 'Gut') return `${core}${heartFix}${headFix}`;
  if (center === 'Heart') return `${core}${headFix}${gutFix}`;
  return `${core}${heartFix}${gutFix}`;
}

export function buildTrifixDisplay(
  core: CoreType | '',
  gutFix: CoreType,
  gutWing: WingType,
  heartFix: CoreType,
  heartWing: WingType,
  headFix: CoreType,
  headWing: WingType,
): string {
  const hasAnyFixWing = Boolean(gutWing || heartWing || headWing);
  if (!hasAnyFixWing) return buildTrifixCode(core, gutFix, heartFix, headFix);
  const gut = formatCoreWing(gutFix, gutWing);
  const heart = formatCoreWing(heartFix, heartWing);
  const head = formatCoreWing(headFix, headWing);
  if (!core) return `${heart}-${head}-${gut}`;
  const center = getCenterForType(core);
  if (center === 'Gut') return `${gut}-${heart}-${head}`;
  if (center === 'Heart') return `${heart}-${head}-${gut}`;
  return `${head}-${heart}-${gut}`;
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
