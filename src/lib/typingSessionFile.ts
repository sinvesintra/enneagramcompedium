import {
  type AdminVideoAnalysisState,
  CENTER_ORDER,
  DEFAULT_ADMIN_VIDEO_STATE,
  DEFAULT_STATE,
  type InstinctCode,
  type InstinctRole,
  type InstinctRoleMap,
  type ObservationTallies,
  type ObservationTallySummary,
  type ToolTimestampComment,
  type TrifixCenterOrder,
  type TypingToolState,
  type VideoSessionEntry,
  countObservationTallies,
  sanitizeObservationTallies,
  sanitizeTrifixOrder,
  summarizeObservationTallies,
} from '../data/typingToolData';
import {
  FIXATION_STEP_CODES,
  type FixationStepCode,
  type FixationStepsByFixMap,
  type WomByFixMap,
  buildFixationStepsString,
  buildWingsOfMovementString,
  formatWingsOfMovementLines,
  getValidWingsForPoint,
  parseFixationSteps,
  parseWingsOfMovement,
} from './movementTheory';
import {
  CORE_TYPES,
  FIELD_LIMITS,
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  INSTINCTS,
  getSafeHref,
  getVideoKey,
  sanitizeContentVisibility,
  sanitizeTriadPoints,
  stripControlChars,
} from './validation';
import type { ContentVisibility, CoreType, InstinctStacking, WingType } from '../types/enneagram';

export const TYPING_SESSION_FORMAT_VERSION = 1;

export interface TypingSessionExportFile {
  format: 'enneagram-typing-session';
  version: number;
  exportedAt: string;
  subject: string;
  visibility?: ContentVisibility;
  profileVisibility?: ContentVisibility;
  summary: {
    core: string;
    wing: string;
    coreLabel: string;
    instincts: string;
    trifix: string;
    wingsOfMovement: string;
    wingsOfMovementLines: string[];
    fixationSteps: string;
    keyClipCounts: Array<{ tag: string; totalCount: number; typeCode?: string }>;
    observationTallies?: ObservationTallySummary;
  };
  state: TypingToolState;
  video: {
    targetEntryId: string;
    noteId?: string;
    videoUrl: string;
    videoTitle: string;
    videoNotes: string;
    triadSummary?: string;
    videoVisibility?: ContentVisibility;
    videoRestricted?: boolean;
    timestamps: ToolTimestampComment[];
    manualTallies: Record<string, number>;
    observationTallies: ObservationTallies;
    sessionsByKey: Record<string, VideoSessionEntry>;
  };
}

export interface ParsedTypingSession {
  exportedAt: string;
  visibility: ContentVisibility;
  videoRestricted: boolean;
  state: TypingToolState;
  adminVideo: AdminVideoAnalysisState;
  clipCount: number;
  tallyCount: number;
  hasWom: boolean;
  hasFixationSteps: boolean;
}

const VALID_CORES = new Set<string>(CORE_TYPES);
const VALID_INSTINCTS = new Set<string>(INSTINCTS);
const VALID_INSTINCT_CODES = new Set<InstinctCode>(['sp', 'so', 'sx']);
const VALID_INSTINCT_ROLES = new Set<InstinctRole>(['dominant', 'secondary', 'blind']);
const VALID_STEP_CODES = new Set<FixationStepCode>(FIXATION_STEP_CODES);

function sanitizeFilenameSlug(input: string): string {
  return (
    input
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'typing-session'
  );
}

function sanitizeManualTallies(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const cleanTag = sanitizeTriadPoints([k])[0];
    if (!cleanTag) continue;
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const count = Math.max(0, Math.min(999, Math.round(v)));
    if (count > 0) result[cleanTag] = count;
  }
  return result;
}

function sanitizeTimestampList(raw: unknown): ToolTimestampComment[] {
  if (!Array.isArray(raw)) return [];
  const items: ToolTimestampComment[] = [];
  for (let i = 0; i < raw.length && items.length < FIELD_LIMITS.videoTimestampsMaxCount; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const time =
      typeof obj.time === 'string'
        ? stripControlChars(obj.time).trim().slice(0, FIELD_LIMITS.timestampTimeMax)
        : '';
    if (!time) continue;
    const behavior =
      typeof obj.behavior === 'string'
        ? stripControlChars(obj.behavior).trim().slice(0, FIELD_LIMITS.timestampLabelMax)
        : '';
    const comment =
      typeof obj.comment === 'string'
        ? stripControlChars(obj.comment, true).trim().slice(0, FIELD_LIMITS.timestampNoteMax)
        : '';
    const triadPoints = Array.isArray(obj.triadPoints)
      ? sanitizeTriadPoints(obj.triadPoints.filter((p): p is string => typeof p === 'string'))
      : [];
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim().slice(0, 64)
        : `ts-import-${Date.now()}-${i}`;
    items.push({
      id,
      time,
      triadPoints,
      behavior: behavior || comment.slice(0, 60) || `Clip at ${time}`,
      comment,
    });
  }
  return items;
}

function sanitizeWomMap(raw: unknown, fallbackStr?: unknown): WomByFixMap {
  if (raw && typeof raw === 'object') {
    const out: WomByFixMap = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!VALID_CORES.has(k) || !v || typeof v !== 'object') continue;
      const sel = v as Record<string, unknown>;
      const firstWing =
        typeof sel.firstWing === 'string' && VALID_CORES.has(sel.firstWing)
          ? (sel.firstWing as WingType)
          : '';
      const secondWing =
        typeof sel.secondWing === 'string' && VALID_CORES.has(sel.secondWing)
          ? (sel.secondWing as WingType)
          : '';
      if (firstWing || secondWing) {
        out[k as CoreType] = { firstWing, secondWing };
      }
    }
    if (Object.keys(out).length > 0) return out;
  }
  if (typeof fallbackStr === 'string' && fallbackStr.trim()) {
    return parseWingsOfMovement(fallbackStr);
  }
  return {};
}

function sanitizeFixationStepsMap(raw: unknown, fallbackStr?: unknown): FixationStepsByFixMap {
  if (raw && typeof raw === 'object') {
    const out: FixationStepsByFixMap = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!VALID_CORES.has(k) || !v || typeof v !== 'object') continue;
      const sel = v as Record<string, unknown>;
      const start =
        typeof sel.start === 'string' && VALID_STEP_CODES.has(sel.start as FixationStepCode)
          ? (sel.start as FixationStepCode)
          : '';
      const end =
        typeof sel.end === 'string' && VALID_STEP_CODES.has(sel.end as FixationStepCode)
          ? (sel.end as FixationStepCode)
          : '';
      if (start || end) {
        out[k as CoreType] = { start, end };
      }
    }
    if (Object.keys(out).length > 0) return out;
  }
  if (typeof fallbackStr === 'string' && fallbackStr.trim()) {
    return parseFixationSteps(fallbackStr);
  }
  return {};
}

function sanitizeInstinctRoles(raw: unknown): InstinctRoleMap {
  if (!raw || typeof raw !== 'object') return {};
  const out: InstinctRoleMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (
      VALID_INSTINCT_CODES.has(k as InstinctCode) &&
      VALID_INSTINCT_ROLES.has(v as InstinctRole)
    ) {
      out[k as InstinctCode] = v as InstinctRole;
    }
  }
  return out;
}

function sanitizeWingForFix(fix: CoreType, rawWing: unknown): WingType {
  if (typeof rawWing !== 'string' || !VALID_CORES.has(rawWing)) return '';
  return getValidWingsForPoint(fix).includes(rawWing as CoreType) ? (rawWing as WingType) : '';
}

export function buildTypingSessionExport(args: {
  state: TypingToolState;
  adminVideo: AdminVideoAnalysisState;
  coreLabel: string;
  trifixDisplay: string;
  wingsOfMovementDisplay: string;
  fixationStepsDisplay: string;
  tallies: Array<{ tag: string; totalCount: number; comboMeta?: { typeCode?: string } | null }>;
}): TypingSessionExportFile {
  const {
    state,
    adminVideo,
    coreLabel,
    trifixDisplay,
    wingsOfMovementDisplay,
    fixationStepsDisplay,
    tallies,
  } = args;

  const womStr =
    wingsOfMovementDisplay ||
    buildWingsOfMovementString(
      [
        { fix: state.gutFix, wing: state.gutWing },
        { fix: state.heartFix, wing: state.heartWing },
        { fix: state.headFix, wing: state.headWing },
      ],
      state.womByFix,
    );
  const womLines = formatWingsOfMovementLines(womStr);
  const stepsStr =
    fixationStepsDisplay ||
    buildFixationStepsString(
      [
        { fix: state.gutFix, wing: state.gutWing },
        { fix: state.heartFix, wing: state.heartWing },
        { fix: state.headFix, wing: state.headWing },
      ],
      state.fixationStepsByFix,
    );

  const profileVisibility = sanitizeContentVisibility(state.profileVisibility, 'admin_only');
  const videoVisibility = sanitizeContentVisibility(adminVideo.videoVisibility, 'admin_only');
  const cleanObsTallies = sanitizeObservationTallies(adminVideo.observationTallies);
  const obsSummary = summarizeObservationTallies(cleanObsTallies);

  return {
    format: 'enneagram-typing-session',
    version: TYPING_SESSION_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    subject: state.subject.trim(),
    visibility: profileVisibility,
    profileVisibility,
    summary: {
      core: state.core,
      wing: state.wing,
      coreLabel,
      instincts: state.instincts ? state.instincts.toUpperCase() : '',
      trifix: trifixDisplay,
      wingsOfMovement: womStr,
      wingsOfMovementLines: womLines,
      fixationSteps: stepsStr,
      keyClipCounts: tallies.map((t) => ({
        tag: t.tag,
        totalCount: t.totalCount,
        typeCode: t.comboMeta?.typeCode,
      })),
      observationTallies: obsSummary,
    },
    state: {
      ...state,
      includeTrifix: state.includeTrifix !== false,
      profileVisibility,
      subject: stripControlChars(state.subject).slice(0, FIELD_LIMITS.nameMax),
    },
    video: {
      targetEntryId: adminVideo.targetEntryId,
      noteId: adminVideo.noteId,
      videoUrl: adminVideo.videoUrl,
      videoTitle: adminVideo.videoTitle,
      videoNotes: adminVideo.videoNotes,
      triadSummary: adminVideo.triadSummary,
      videoVisibility,
      timestamps: adminVideo.timestamps,
      manualTallies: adminVideo.manualTallies ?? {},
      observationTallies: cleanObsTallies,
      sessionsByKey: adminVideo.sessionsByKey ?? {},
    },
  };
}

export function downloadTypingSessionJson(payload: TypingSessionExportFile): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const slug = sanitizeFilenameSlug(payload.subject || payload.video.videoTitle || 'typing-session');
  const filename = `${slug}-${dateStamp}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}

export function parseTypingSessionJson(rawText: string): ParsedTypingSession {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Session file must contain a JSON object.');
  }

  const root = parsed as Record<string, unknown>;
  const rawState =
    root.state && typeof root.state === 'object'
      ? (root.state as Record<string, unknown>)
      : root;
  const rawSummary =
    root.summary && typeof root.summary === 'object'
      ? (root.summary as Record<string, unknown>)
      : {};
  const rawVideo =
    root.video && typeof root.video === 'object'
      ? (root.video as Record<string, unknown>)
      : {};

  const coreRaw = typeof rawState.core === 'string' && VALID_CORES.has(rawState.core)
    ? (rawState.core as CoreType)
    : '';
  const wingRaw = coreRaw ? sanitizeWingForFix(coreRaw, rawState.wing) : '';

  const gutFix =
    typeof rawState.gutFix === 'string' && GUT_TYPES.includes(rawState.gutFix as CoreType)
      ? (rawState.gutFix as CoreType)
      : DEFAULT_STATE.gutFix;
  const heartFix =
    typeof rawState.heartFix === 'string' && HEART_TYPES.includes(rawState.heartFix as CoreType)
      ? (rawState.heartFix as CoreType)
      : DEFAULT_STATE.heartFix;
  const headFix =
    typeof rawState.headFix === 'string' && HEAD_TYPES.includes(rawState.headFix as CoreType)
      ? (rawState.headFix as CoreType)
      : DEFAULT_STATE.headFix;

  const centersByCenter: TypingToolState['centersByCenter'] = {};
  if (rawState.centersByCenter && typeof rawState.centersByCenter === 'object') {
    const rawCenters = rawState.centersByCenter as Record<string, unknown>;
    for (const c of CENTER_ORDER) {
      const val = rawCenters[c];
      if (typeof val === 'string' && VALID_CORES.has(val)) {
        centersByCenter[c] = val as CoreType;
      }
    }
  }

  const sanitizeSystem = (sys: unknown): Partial<Record<'heart' | 'head' | 'gut', string>> => {
    if (!sys || typeof sys !== 'object') return {};
    const out: Partial<Record<'heart' | 'head' | 'gut', string>> = {};
    for (const c of CENTER_ORDER) {
      const val = (sys as Record<string, unknown>)[c];
      if (typeof val === 'string' && val.trim()) {
        out[c] = stripControlChars(val).trim().slice(0, 48);
      }
    }
    return out;
  };

  const rawTriads =
    rawState.triadsByCenter && typeof rawState.triadsByCenter === 'object'
      ? (rawState.triadsByCenter as Record<string, unknown>)
      : {};

  const trifixOrder: TrifixCenterOrder | null = Array.isArray(rawState.trifixOrder)
    ? sanitizeTrifixOrder(rawState.trifixOrder.filter((x): x is string => typeof x === 'string'))
    : null;

  const normalizedInstinct =
    typeof rawState.instincts === 'string' ? rawState.instincts.trim().toLowerCase() : '';
  const instincts: InstinctStacking | '' = VALID_INSTINCTS.has(normalizedInstinct)
    ? (normalizedInstinct as InstinctStacking)
    : '';

  const womByFix = sanitizeWomMap(rawState.womByFix, rawSummary.wingsOfMovement);
  const fixationStepsByFix = sanitizeFixationStepsMap(
    rawState.fixationStepsByFix,
    rawSummary.fixationSteps,
  );

  const parsedProfileVisibility = sanitizeContentVisibility(
    rawState.profileVisibility ?? root.profileVisibility ?? root.visibility,
    'admin_only',
  );
  const parsedVideoVisibility = sanitizeContentVisibility(rawVideo.videoVisibility, 'admin_only');
  const videoRestricted = Boolean(rawVideo.videoRestricted);

  const nextState: TypingToolState = {
    subject:
      typeof rawState.subject === 'string'
        ? stripControlChars(rawState.subject).trim().slice(0, FIELD_LIMITS.nameMax)
        : typeof root.subject === 'string'
          ? stripControlChars(root.subject).trim().slice(0, FIELD_LIMITS.nameMax)
          : '',
    profileVisibility: parsedProfileVisibility,
    centersByCenter,
    triadsByCenter: {
      objectRelations: sanitizeSystem(rawTriads.objectRelations),
      hornevian: sanitizeSystem(rawTriads.hornevian),
      harmonic: sanitizeSystem(rawTriads.harmonic),
    },
    core: coreRaw,
    wing: wingRaw,
    gutFix,
    gutWing: sanitizeWingForFix(gutFix, rawState.gutWing),
    heartFix,
    heartWing: sanitizeWingForFix(heartFix, rawState.heartWing),
    headFix,
    headWing: sanitizeWingForFix(headFix, rawState.headWing),
    includeTrifix:
      typeof rawState.includeTrifix === 'boolean'
        ? rawState.includeTrifix
        : typeof rawSummary.trifix === 'string' && rawSummary.trifix.trim() === ''
          ? false
          : true,
    trifixOrder,
    womByFix,
    fixationStepsByFix,
    instincts,
    instinctRoles: sanitizeInstinctRoles(rawState.instinctRoles),
    coreEvidence:
      typeof rawState.coreEvidence === 'string'
        ? stripControlChars(rawState.coreEvidence, true).slice(0, FIELD_LIMITS.evidenceMax)
        : '',
    trifixEvidence:
      typeof rawState.trifixEvidence === 'string'
        ? stripControlChars(rawState.trifixEvidence, true).slice(0, FIELD_LIMITS.evidenceMax)
        : '',
    subtypeNotes:
      typeof rawState.subtypeNotes === 'string'
        ? stripControlChars(rawState.subtypeNotes, true).slice(0, FIELD_LIMITS.subtypeNotesMax)
        : '',
    notes:
      typeof rawState.notes === 'string'
        ? stripControlChars(rawState.notes, true).slice(0, FIELD_LIMITS.notesMax)
        : '',
  };

  const rawVideoUrl = typeof rawVideo.videoUrl === 'string' ? rawVideo.videoUrl.trim() : '';
  const safeUrl = rawVideoUrl ? getSafeHref(rawVideoUrl) ?? '' : '';
  const timestamps = sanitizeTimestampList(rawVideo.timestamps);
  const manualTallies = sanitizeManualTallies(rawVideo.manualTallies);
  const observationTallies = sanitizeObservationTallies(rawVideo.observationTallies);
  const sessionsByKey: Record<string, VideoSessionEntry> = {};

  if (rawVideo.sessionsByKey && typeof rawVideo.sessionsByKey === 'object') {
    for (const [k, v] of Object.entries(rawVideo.sessionsByKey as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const sess = v as Record<string, unknown>;
      const sUrlRaw = typeof sess.videoUrl === 'string' ? sess.videoUrl.trim() : '';
      const sSafeUrl = sUrlRaw ? getSafeHref(sUrlRaw) ?? '' : '';
      const key = getVideoKey(sSafeUrl) || stripControlChars(k).trim().slice(0, 120);
      if (!key) continue;
      sessionsByKey[key] = {
        noteId: typeof sess.noteId === 'string' ? sess.noteId : undefined,
        videoUrl: sSafeUrl,
        videoTitle:
          typeof sess.videoTitle === 'string'
            ? stripControlChars(sess.videoTitle).trim().slice(0, 180)
            : '',
        videoNotes:
          typeof sess.videoNotes === 'string'
            ? stripControlChars(sess.videoNotes, true).slice(0, FIELD_LIMITS.notesMax)
            : '',
        triadSummary:
          typeof sess.triadSummary === 'string'
            ? stripControlChars(sess.triadSummary, true).slice(0, FIELD_LIMITS.notesMax)
            : undefined,
        videoVisibility: sanitizeContentVisibility(sess.videoVisibility, 'admin_only'),
        targetEntryId: typeof sess.targetEntryId === 'string' ? sess.targetEntryId : '',
        timestamps: sanitizeTimestampList(sess.timestamps),
        manualTallies: sanitizeManualTallies(sess.manualTallies),
        observationTallies: sanitizeObservationTallies(sess.observationTallies),
      };
    }
  }

  const nextVideo: AdminVideoAnalysisState = {
    ...DEFAULT_ADMIN_VIDEO_STATE,
    targetEntryId: typeof rawVideo.targetEntryId === 'string' ? rawVideo.targetEntryId : '',
    noteId: typeof rawVideo.noteId === 'string' ? rawVideo.noteId : undefined,
    videoUrl: safeUrl,
    videoTitle:
      typeof rawVideo.videoTitle === 'string'
        ? stripControlChars(rawVideo.videoTitle).trim().slice(0, 180)
        : '',
    videoNotes:
      typeof rawVideo.videoNotes === 'string'
        ? stripControlChars(rawVideo.videoNotes, true).slice(0, FIELD_LIMITS.notesMax)
        : '',
    triadSummary:
      typeof rawVideo.triadSummary === 'string'
        ? stripControlChars(rawVideo.triadSummary, true).slice(0, FIELD_LIMITS.notesMax)
        : '',
    videoVisibility: parsedVideoVisibility,
    timestamps,
    manualTallies,
    observationTallies,
    sessionsByKey,
  };

  return {
    exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : new Date().toISOString(),
    visibility: parsedProfileVisibility,
    videoRestricted,
    state: nextState,
    adminVideo: nextVideo,
    clipCount: timestamps.length,
    tallyCount:
      Object.values(manualTallies).reduce((acc, n) => acc + n, 0) +
      countObservationTallies(observationTallies),
    hasWom: Object.keys(womByFix).length > 0,
    hasFixationSteps: Object.keys(fixationStepsByFix).length > 0,
  };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted iframe contexts
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
