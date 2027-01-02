import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  CORE_TYPES,
  type CenterTriadComboMeta,
  FIELD_LIMITS,
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  INSTINCTS,
  TRIFIX_REGEX,
  TRIFIX_WINGS_REGEX,
  findCenterTriadCombo,
  formatCoreWing,
  formatSecondsToTimestamp,
  getCenterForType,
  getSafeHref,
  getShortVideoLinkLabel,
  getValidWingsForCore,
  isValidOptionalUrl,
  parseTimestampToSeconds,
  parseTrifixCode,
  resolveVideoSource,
  sanitizeContentVisibility,
  sanitizeTriadPoints,
  stripControlChars,
  contentVisibilityToEntryVisibility,
  entryVisibilityToContentVisibility,
} from '../lib/validation';
import {
  type ToolPngVideoSummary,
  buildPlainLanguageReadout,
  downloadToolSummaryPng,
  resolveActivePaperTheme,
} from '../lib/toolReadout';
import { fetchSharedSessionById } from '../lib/sharedSessionsApi';
import {
  exportVideoReportDocx,
  exportVideoReportPdf,
} from '../lib/videoReportExport';
import type {
  ContentVisibility,
  CoreType,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryVisibility,
  InstinctStacking,
  VideoNoteFile,
  VideoNoteFileInput,
  VideoTimestampNote,
  WingType,
} from '../types/enneagram';
import {
  type FixationStepCode,
  type OrderedFixSpec,
  buildFixationStepsString,
  buildWingsOfMovementString,
  formatWingsOfMovementLines,
  parseFixationSteps,
  parseWingsOfMovement,
} from '../lib/movementTheory';
import {
  type ParsedTypingSession,
  buildTypingSessionExport,
  copyTextToClipboard,
  downloadTypingSessionJson,
  parseTypingSessionJson,
} from '../lib/typingSessionFile';
import {
  type AdminVideoAnalysisState,
  CENTER_LABEL_BY_ID,
  CENTER_OPTIONS,
  CENTER_ORDER,
  type CenterId,
  type CenterTriadSystemId,
  DEFAULT_ADMIN_VIDEO_STATE,
  DEFAULT_STATE,
  INSTINCT_CODES,
  INSTINCT_ROLE_LABEL,
  type InstinctCode,
  type InstinctRole,
  type InstinctRoleMap,
  type ObservationTallies,
  TRIAD_SYSTEMS,
  type ToolRailTab,
  type ToolTimestampComment,
  type ToolWorkspaceTab,
  type TrifixCenterOrder,
  type TypingToolState,
  type VideoSessionEntry,
  buildTrifixCode,
  buildTrifixDisplay,
  computeCenterMatchStats,
  computeMatchByType,
  createEmptyObservationTallies,
  createTimestampId,
  getVideoSessionKey,
  hasAnyObservationTallies,
  loadAdminVideoState,
  loadInitialState,
  parseFixationStepTallyKey,
  parseWomTallyKey,
  resolveTrifixOrder,
  rolesFromStack,
  sanitizeObservationTallies,
  sanitizeTrifixOrder,
  sortToolTimestamps,
  stackFromRoles,
  formatObservationTallySummaryLines,
  summarizeObservationTallies,
  withSyncedVideoSession,
} from '../data/typingToolData';

export interface TriadTallyEntry {
  tag: string;
  clipCount: number;
  manualDelta: number;
  totalCount: number;
  comboMeta: CenterTriadComboMeta | null;
}

export interface TallyCandidateType {
  type: CoreType;
  score: number;
  tags: string[];
}

export interface SaveToolToRecordPayload {
  typingVideoUrl?: string;
  videoTimestamps?: VideoTimestampNote[];
  videoVisibility?: ContentVisibility;
  visibility?: EntryVisibility;
  core?: CoreType;
  wing?: WingType;
  trifix?: string;
  trifixWings?: string;
  instincts?: InstinctStacking;
  wingsOfMovement?: string;
  fixationSteps?: string;
  coreEvidence?: string;
  trifixEvidence?: string;
  subtypeNotes?: string;
  notes?: string;
}

interface UseTypingToolStateArgs {
  canEdit: boolean;
  adminUserId?: string | null;
  adminUserName?: string | null;
  entries: EnneagramEntry[];
  initialEntryId?: string | null;
  initialNoteId?: string | null;
  initialPrefill?: Partial<EnneagramEntryInput> | null;
  onUseForEntry: (prefill: EnneagramEntryInput) => void;
  onSaveToRecord?: (entryId: string, payload: SaveToolToRecordPayload) => Promise<void>;
  onSaveVideoNote?: (entryId: string, input: VideoNoteFileInput) => Promise<VideoNoteFile>;
  onDeleteVideoNote?: (entryId: string, noteId: string) => Promise<void>;
  onSetEntryVisibility?: (entryId: string, visibility: EntryVisibility) => Promise<void>;
  onSetEntryVideoVisibility?: (entryId: string, videoVisibility: ContentVisibility) => Promise<void>;
  onSetVideoNoteVisibility?: (
    entryId: string,
    noteId: string,
    visibility: ContentVisibility,
  ) => Promise<VideoNoteFile>;
}

export function useTypingToolState({
  canEdit,
  adminUserId = null,
  adminUserName = null,
  entries,
  initialEntryId = null,
  initialNoteId = null,
  initialPrefill = null,
  onUseForEntry,
  onSaveToRecord,
  onSaveVideoNote,
  onDeleteVideoNote,
  onSetEntryVisibility,
  onSetEntryVideoVisibility,
  onSetVideoNoteVisibility,
}: UseTypingToolStateArgs) {
  const [state, setState] = useState<TypingToolState>(loadInitialState);
  const videoStorageKey = adminUserId || 'public';
  const [adminVideo, setAdminVideo] = useState<AdminVideoAnalysisState>(() => {
    const loaded = loadAdminVideoState(videoStorageKey);
    return initialEntryId ? loaded : { ...loaded, targetEntryId: '' };
  });
  const [adminVideoLoadedKey, setAdminVideoLoadedKey] = useState<string | null>(
    () => videoStorageKey,
  );

  const [workbenchMode, setWorkbenchModeState] = useState<'guided' | 'editor'>(() => {
    if (initialEntryId) return 'editor';
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('enneagram-tool-mode-v1');
      if (saved === 'editor' || saved === 'guided') return saved;
    }
    return 'editor';
  });
  const isEditorMode = workbenchMode === 'editor';

  function setWorkbenchMode(next: 'guided' | 'editor') {
    setWorkbenchModeState(next);
    try {
      window.localStorage.setItem('enneagram-tool-mode-v1', next);
    } catch {
      // Ignore storage errors
    }
    if (next === 'guided') {
      setRailTab('summary');
      if (workspaceTab === 'video') setWorkspaceTab('triads');
    } else {
      setWorkspaceTab('video');
      setRailTab('video');
    }
  }

  const [profileSaveMode, setProfileSaveMode] = useState<'new' | 'update'>(() =>
    initialEntryId ? 'update' : 'new',
  );

  interface ToolHistorySnapshot {
    centersByCenter: TypingToolState['centersByCenter'];
    triadsByCenter: TypingToolState['triadsByCenter'];
    core: TypingToolState['core'];
    wing: TypingToolState['wing'];
    gutFix: CoreType;
    gutWing: WingType;
    heartFix: CoreType;
    heartWing: WingType;
    headFix: CoreType;
    headWing: WingType;
    includeTrifix: boolean;
    trifixOrder: TrifixCenterOrder | null;
    womByFix: TypingToolState['womByFix'];
    fixationStepsByFix: TypingToolState['fixationStepsByFix'];
    manualTallies: Record<string, number>;
    observationTallies: ObservationTallies;
    timestamps: ToolTimestampComment[];
  }

  const [historyPast, setHistoryPast] = useState<ToolHistorySnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<ToolHistorySnapshot[]>([]);
  const stateRef = useRef<TypingToolState>(state);
  stateRef.current = state;
  const adminVideoRef = useRef<AdminVideoAnalysisState>(adminVideo);
  adminVideoRef.current = adminVideo;
  // Incremented on every profile load/switch/clear so stale async updates cannot overwrite active video state
  const profileLoadSeqRef = useRef(0);

  const [workspaceTab, setWorkspaceTab] = useState<ToolWorkspaceTab>(() =>
    workbenchMode === 'editor' ? 'video' : 'triads',
  );
  const [railTab, setRailTab] = useState<ToolRailTab>(() =>
    workbenchMode === 'editor' ? 'video' : 'summary',
  );
  const [showPlayer, setShowPlayer] = useState(true);
  const [dockPlayer, setDockPlayer] = useState(true);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );

  const [activeClipId, setActiveClipId] = useState<string | null>(null);
  const [activeStartSeconds, setActiveStartSeconds] = useState<number | null>(null);
  const [playerJumpNonce, setPlayerJumpNonce] = useState(0);
  const [trackedVideoSeconds, setTrackedVideoSeconds] = useState<number | null>(null);
  const [videoPlaybackState, setVideoPlaybackState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1 | 1.25 | 1.5 | 2>(1);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const behaviorInputRef = useRef<HTMLInputElement | null>(null);
  const pendingSeekSecondsRef = useRef<number | null>(null);
  const latestVideoSecondsRef = useRef<number | null>(null);
  const hasTelemetryRef = useRef(false);
  const telemetryPollTimerRef = useRef<number | null>(null);

  const [draftTime, setDraftTime] = useState('');
  const [draftTriadPoints, setDraftTriadPoints] = useState<string[]>([]);
  const [draftBehavior, setDraftBehavior] = useState('');
  const [draftComment, setDraftComment] = useState('');
  const [editingTimestampId, setEditingTimestampId] = useState<string | null>(null);
  const [timestampFormError, setTimestampFormError] = useState<string | null>(null);

  const [savingToCard, setSavingToCard] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [sharedVideoRestricted, setSharedVideoRestricted] = useState(false);
  const [togglingVisibility, setTogglingVisibility] = useState<'profile' | 'video' | null>(null);
  const [cardSaveStatus, setCardSaveStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [lastAutosavedAt, setLastAutosavedAt] = useState<number | null>(null);
  const [sessionStatus, setSessionStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  type PendingUnsavedAction =
    | { kind: 'load-entry'; entry: EnneagramEntry }
    | { kind: 'select-entry'; entryId: string }
    | { kind: 'clear-video' }
    | { kind: 'import-session'; data: ParsedTypingSession }
    | { kind: 'reset' };

  const [pendingUnsavedAction, setPendingUnsavedAction] = useState<PendingUnsavedAction | null>(null);

  function computeFingerprint(s: TypingToolState, v: AdminVideoAnalysisState): string {
    return JSON.stringify({
      subject: s.subject.trim(),
      profileVisibility: s.profileVisibility ?? 'admin_only',
      core: s.core,
      wing: s.wing,
      gutFix: s.gutFix,
      gutWing: s.gutWing,
      heartFix: s.heartFix,
      heartWing: s.heartWing,
      headFix: s.headFix,
      headWing: s.headWing,
      includeTrifix: s.includeTrifix !== false,
      trifixOrder: s.trifixOrder ?? null,
      womByFix: s.womByFix ?? {},
      fixationStepsByFix: s.fixationStepsByFix ?? {},
      instincts: s.instincts,
      instinctRoles: s.instinctRoles,
      centersByCenter: s.centersByCenter,
      triadsByCenter: s.triadsByCenter,
      coreEvidence: s.coreEvidence.trim(),
      trifixEvidence: s.trifixEvidence.trim(),
      subtypeNotes: s.subtypeNotes.trim(),
      notes: s.notes.trim(),
      videoUrl: v.videoUrl.trim(),
      videoTitle: v.videoTitle.trim(),
      videoNotes: v.videoNotes.trim(),
      videoVisibility: v.videoVisibility ?? 'admin_only',
      timestamps: v.timestamps,
      manualTallies: v.manualTallies ?? {},
      observationTallies: v.observationTallies ?? createEmptyObservationTallies(),
    });
  }

  const currentFingerprint = useMemo(
    () => computeFingerprint(state, adminVideo),
    [state, adminVideo],
  );
  const [savedBaselineFingerprint, setSavedBaselineFingerprint] = useState<string>(() =>
    computeFingerprint(state, adminVideo),
  );
  const isDirty = currentFingerprint !== savedBaselineFingerprint;
  const markBaseline = (nextState: TypingToolState, nextVideo: AdminVideoAnalysisState) => {
    setSavedBaselineFingerprint(computeFingerprint(nextState, nextVideo));
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('enneagram-typing-tool-v3', JSON.stringify(state));
      setLastAutosavedAt(Date.now());
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (adminVideoLoadedKey !== videoStorageKey) {
      const nextLoaded = loadAdminVideoState(videoStorageKey);
      setAdminVideo(initialEntryId ? nextLoaded : { ...nextLoaded, targetEntryId: '' });
      setAdminVideoLoadedKey(videoStorageKey);
      setActiveClipId(null);
      setActiveStartSeconds(null);
      setCardSaveStatus(null);
    }
  }, [videoStorageKey, adminVideoLoadedKey, initialEntryId]);

  useEffect(() => {
    if (adminVideoLoadedKey !== videoStorageKey) return;
    try {
      window.localStorage.setItem(
        `enneagram-typing-tool-admin-v1:${videoStorageKey}`,
        JSON.stringify(adminVideo),
      );
      setLastAutosavedAt(Date.now());
    } catch {
      // Ignore storage quota errors
    }
  }, [videoStorageKey, adminVideoLoadedKey, adminVideo]);

  const totalSelectionsCount = useMemo(() => {
    let count = 0;
    for (const c of CENTER_ORDER) {
      if (state.centersByCenter[c]) count += 1;
    }
    for (const sys of TRIAD_SYSTEMS) {
      for (const c of CENTER_ORDER) {
        if (state.triadsByCenter[sys.id][c]) count += 1;
      }
    }
    return count;
  }, [state.centersByCenter, state.triadsByCenter]);

  const centerMatchStats = useMemo(
    () => computeCenterMatchStats(state.centersByCenter, state.triadsByCenter),
    [state.centersByCenter, state.triadsByCenter],
  );

  const matchByType = useMemo(
    () => computeMatchByType(centerMatchStats),
    [centerMatchStats],
  );

  const exactCoreMatches = useMemo(
    () => CORE_TYPES.filter((t) => matchByType[t].isExact),
    [matchByType],
  );

  const includeTrifix = state.includeTrifix !== false;
  const hasAnyFixWing = includeTrifix && Boolean(state.gutWing || state.heartWing || state.headWing);
  const activeTrifixOrder = resolveTrifixOrder(state.core, state.trifixOrder);
  const trifixDisplay = includeTrifix
    ? buildTrifixDisplay(
        state.core,
        state.gutFix,
        state.gutWing,
        state.heartFix,
        state.heartWing,
        state.headFix,
        state.headWing,
        state.trifixOrder,
      )
    : '';

  const orderedFixes = useMemo<OrderedFixSpec[]>(() => {
    if (!includeTrifix) {
      const coreForWom: CoreType | null = state.core || null;
      return coreForWom ? [{ fix: coreForWom, wing: state.wing }] : [];
    }
    const byCenter: Record<CenterId, OrderedFixSpec> = {
      gut: { fix: state.gutFix, wing: state.gutWing },
      heart: { fix: state.heartFix, wing: state.heartWing },
      head: { fix: state.headFix, wing: state.headWing },
    };
    return activeTrifixOrder.map((centerId) => byCenter[centerId]);
  }, [
    includeTrifix,
    state.core,
    state.wing,
    exactCoreMatches,
    activeTrifixOrder,
    state.gutFix,
    state.gutWing,
    state.heartFix,
    state.heartWing,
    state.headFix,
    state.headWing,
  ]);

  const wingsOfMovementDisplay = useMemo(
    () => buildWingsOfMovementString(orderedFixes, state.womByFix ?? {}),
    [orderedFixes, state.womByFix],
  );
  const wingsOfMovementLines = useMemo(
    () => formatWingsOfMovementLines(wingsOfMovementDisplay),
    [wingsOfMovementDisplay],
  );
  const fixationStepsDisplay = useMemo(
    () => buildFixationStepsString(orderedFixes, state.fixationStepsByFix ?? {}),
    [orderedFixes, state.fixationStepsByFix],
  );

  const activeCoreForSummary: CoreType = state.core || exactCoreMatches[0] || '4';
  const validWings = state.core ? getValidWingsForCore(state.core) : [];
  const headlineCore = state.core
    ? formatCoreWing(state.core, state.wing)
    : 'Unset';

  const hasAnyInstinctSelection =
    Boolean(state.instincts) || Object.keys(state.instinctRoles).length > 0;

  const compartmentalizedInstinct =
    INSTINCT_CODES.find((code) => state.instinctRoles[code] === 'blind') ?? null;

  const trimmedVideoUrl = adminVideo.videoUrl.trim();
  const safeVideoHref = getSafeHref(trimmedVideoUrl);
  const videoUrlError =
    trimmedVideoUrl !== '' && !isValidOptionalUrl(trimmedVideoUrl)
      ? 'Enter a valid http(s) video URL.'
      : null;
  const videoSource = resolveVideoSource(trimmedVideoUrl, activeStartSeconds, true);
  const canWatchInline = Boolean(
    videoSource && (videoSource.kind === 'iframe' || videoSource.kind === 'video'),
  );
  const canSeekInline = Boolean(videoSource?.supportsSeek);
  const isDockedVideoActive = Boolean(isDesktop && dockPlayer);
  const syncedClipId = useMemo(() => {
    if (trackedVideoSeconds === null || adminVideo.timestamps.length === 0) return null;
    let bestId: string | null = null;
    let bestSec = -1;
    for (const clip of adminVideo.timestamps) {
      const sec = parseTimestampToSeconds(clip.time);
      if (sec !== null && sec <= trackedVideoSeconds + 1 && sec >= bestSec) {
        bestSec = sec;
        bestId = clip.id;
      }
    }
    return bestId;
  }, [trackedVideoSeconds, adminVideo.timestamps]);

  const effectiveActiveClipId = syncedClipId ?? activeClipId;
  const activeClip = effectiveActiveClipId
    ? (adminVideo.timestamps.find((item) => item.id === effectiveActiveClipId) ?? null)
    : null;

  const triadTallies = useMemo<TriadTallyEntry[]>(() => {
    const clipMap = new Map<string, number>();
    for (const clip of adminVideo.timestamps) {
      for (const point of clip.triadPoints) {
        clipMap.set(point, (clipMap.get(point) ?? 0) + 1);
      }
    }
    const allTags = new Set<string>([
      ...clipMap.keys(),
      ...Object.keys(adminVideo.manualTallies ?? {}),
    ]);
    const list: TriadTallyEntry[] = [];
    for (const tag of allTags) {
      const clipCount = clipMap.get(tag) ?? 0;
      const manualDelta = adminVideo.manualTallies?.[tag] ?? 0;
      const totalCount = clipCount + manualDelta;
      if (totalCount <= 0) continue;
      list.push({
        tag,
        clipCount,
        manualDelta,
        totalCount,
        comboMeta: findCenterTriadCombo(tag),
      });
    }
    return list.sort((a, b) => {
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
      if (b.clipCount !== a.clipCount) return b.clipCount - a.clipCount;
      return a.tag.localeCompare(b.tag);
    });
  }, [adminVideo.timestamps, adminVideo.manualTallies]);

  const hasManualTallies = useMemo(
    () => Object.values(adminVideo.manualTallies ?? {}).some((v) => v > 0),
    [adminVideo.manualTallies],
  );

  const observationTallies = useMemo<ObservationTallies>(
    () => sanitizeObservationTallies(adminVideo.observationTallies),
    [adminVideo.observationTallies],
  );

  const observationTallySummary = useMemo(
    () => summarizeObservationTallies(observationTallies),
    [observationTallies],
  );

  const hasObservationTallies = useMemo(
    () => hasAnyObservationTallies(observationTallies),
    [observationTallies],
  );

  const tallyCandidateTypes = useMemo<TallyCandidateType[]>(() => {
    const byType = new Map<CoreType, { score: number; tags: string[] }>();
    for (const item of triadTallies) {
      if (!item.comboMeta) continue;
      const prev = byType.get(item.comboMeta.typeCode) ?? { score: 0, tags: [] };
      prev.score += item.totalCount;
      prev.tags.push(item.tag);
      byType.set(item.comboMeta.typeCode, prev);
    }
    return [...byType.entries()]
      .map(([type, data]) => ({ type, score: data.score, tags: data.tags }))
      .sort((a, b) => b.score - a.score || Number(a.type) - Number(b.type));
  }, [triadTallies]);

  const timestampTriadCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of triadTallies) {
      counts[entry.tag] = (counts[entry.tag] ?? 0) + entry.totalCount;
      if (entry.comboMeta) {
        counts[entry.comboMeta.center] = (counts[entry.comboMeta.center] ?? 0) + entry.totalCount;
        counts[entry.comboMeta.triadLabel] =
          (counts[entry.comboMeta.triadLabel] ?? 0) + entry.totalCount;
      }
    }
    return counts;
  }, [triadTallies]);

  const sortedTargetEntries = useMemo(() => {
    const realWorld = entries.filter((e) => e.category !== 'Fictional Characters');
    const available = canEdit ? realWorld : realWorld.filter((e) => e.visibility === 'published');
    return [...available].sort((a, b) => a.name.localeCompare(b.name));
  }, [canEdit, entries]);
  const selectedTargetEntry = useMemo(
    () =>
      adminVideo.targetEntryId
        ? (sortedTargetEntries.find((entry) => entry.id === adminVideo.targetEntryId) ?? null)
        : null,
    [adminVideo.targetEntryId, sortedTargetEntries],
  );
  const savedVideoSessions = useMemo(
    () =>
      Object.entries(adminVideo.sessionsByKey)
        .filter(([, session]) =>
          adminVideo.targetEntryId
            ? !session.targetEntryId || session.targetEntryId === adminVideo.targetEntryId
            : !session.targetEntryId,
        )
        .map(([key, session]) => ({
          key,
          ...session,
        })),
    [adminVideo.sessionsByKey, adminVideo.targetEntryId],
  );
  const activeSavedVideoKey = useMemo(
    () => getVideoSessionKey(adminVideo.videoUrl),
    [adminVideo.videoUrl],
  );
  const activeSavedVideoNote = useMemo(() => {
    if (!selectedTargetEntry || !activeSavedVideoKey) return null;
    return (
      (selectedTargetEntry.videoNotes ?? []).find(
        (item) =>
          item.videoKey === activeSavedVideoKey &&
          (!adminUserId || item.createdBy === adminUserId),
      ) ?? null
    );
  }, [selectedTargetEntry, activeSavedVideoKey, adminUserId]);

  const hasAnySelection =
    Boolean(state.subject.trim()) ||
    totalSelectionsCount > 0 ||
    Boolean(state.core) ||
    hasAnyFixWing ||
    hasAnyInstinctSelection ||
    Boolean(wingsOfMovementDisplay) ||
    Boolean(fixationStepsDisplay) ||
    Boolean(state.subtypeNotes.trim()) ||
    Boolean(state.notes.trim()) ||
    Boolean(trimmedVideoUrl) ||
    adminVideo.timestamps.length > 0 ||
    hasManualTallies;

  const editingTimestampIdRef = useRef<string | null>(editingTimestampId);
  editingTimestampIdRef.current = editingTimestampId;

  function applyPauseTracking(rawSeconds: number | null) {
    if (rawSeconds === null || !Number.isFinite(rawSeconds) || rawSeconds < 0) return;
    const rounded = Math.floor(rawSeconds);
    latestVideoSecondsRef.current = rounded;
    setTrackedVideoSeconds(rounded);
    setVideoPlaybackState('paused');
    if (!editingTimestampIdRef.current) {
      setDraftTime(formatSecondsToTimestamp(rounded));
      setTimestampFormError(null);
    }
  }

  function registerIframeTelemetry() {
    const win = iframeRef.current?.contentWindow;
    if (!win || !videoSource || videoSource.kind !== 'iframe') return;
    if (videoSource.provider === 'YouTube') {
      win.postMessage(
        JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
        '*',
      );
      win.postMessage(
        JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }),
        '*',
      );
      if (playbackRate !== 1) {
        win.postMessage(
          JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [playbackRate] }),
          '*',
        );
      }
    } else if (videoSource.provider === 'Vimeo') {
      for (const evt of ['ready', 'timeupdate', 'pause', 'play', 'seeked']) {
        win.postMessage(JSON.stringify({ method: 'addEventListener', value: evt }), '*');
      }
      if (playbackRate !== 1) {
        win.postMessage(JSON.stringify({ method: 'setPlaybackRate', value: playbackRate }), '*');
      }
    }
  }

  function handleIframeLoad() {
    hasTelemetryRef.current = false;
    if (telemetryPollTimerRef.current !== null) {
      window.clearInterval(telemetryPollTimerRef.current);
      telemetryPollTimerRef.current = null;
    }
    registerIframeTelemetry();
    let attempts = 0;
    telemetryPollTimerRef.current = window.setInterval(() => {
      attempts += 1;
      if (hasTelemetryRef.current || attempts >= 15) {
        if (telemetryPollTimerRef.current !== null) {
          window.clearInterval(telemetryPollTimerRef.current);
          telemetryPollTimerRef.current = null;
        }
        return;
      }
      registerIframeTelemetry();
    }, 600);
  }

  useEffect(() => {
    return () => {
      if (telemetryPollTimerRef.current !== null) {
        window.clearInterval(telemetryPollTimerRef.current);
        telemetryPollTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!videoSource || videoSource.kind !== 'iframe') return;

    function handleMessage(event: MessageEvent) {
      if (
        event.origin !== 'https://www.youtube.com' &&
        event.origin !== 'https://www.youtube-nocookie.com' &&
        event.origin !== 'https://player.vimeo.com'
      ) {
        return;
      }
      if (typeof event.data !== 'string') return;
      let parsed: Record<string, unknown>;
      try {
        const raw = JSON.parse(event.data) as unknown;
        if (!raw || typeof raw !== 'object') return;
        parsed = raw as Record<string, unknown>;
      } catch {
        return;
      }

      if (
        event.origin === 'https://www.youtube.com' ||
        event.origin === 'https://www.youtube-nocookie.com'
      ) {
        hasTelemetryRef.current = true;
        const evtName = parsed.event;

        if (evtName === 'infoDelivery' && parsed.info && typeof parsed.info === 'object') {
          const info = parsed.info as Record<string, unknown>;
          if (typeof info.currentTime === 'number' && Number.isFinite(info.currentTime)) {
            const sec = Math.max(0, Math.floor(info.currentTime));
            latestVideoSecondsRef.current = sec;
            setTrackedVideoSeconds(sec);
          }
          if (info.playerState === 1) {
            setVideoPlaybackState('playing');
          } else if (info.playerState === 2 || info.playerState === 0) {
            const sec =
              typeof info.currentTime === 'number' && Number.isFinite(info.currentTime)
                ? info.currentTime
                : latestVideoSecondsRef.current;
            applyPauseTracking(sec);
          }
        } else if (evtName === 'onStateChange') {
          if (parsed.info === 1) {
            setVideoPlaybackState('playing');
          } else if (parsed.info === 2 || parsed.info === 0) {
            iframeRef.current?.contentWindow?.postMessage(
              JSON.stringify({ event: 'command', func: 'getCurrentTime', args: [] }),
              '*',
            );
            applyPauseTracking(latestVideoSecondsRef.current);
          }
        } else if (evtName === 'initialDelivery' && parsed.info && typeof parsed.info === 'object') {
          const info = parsed.info as Record<string, unknown>;
          if (typeof info.currentTime === 'number' && Number.isFinite(info.currentTime)) {
            const sec = Math.max(0, Math.floor(info.currentTime));
            latestVideoSecondsRef.current = sec;
            setTrackedVideoSeconds(sec);
          }
        }
      } else if (event.origin === 'https://player.vimeo.com') {
        hasTelemetryRef.current = true;
        const vimeoEvent = parsed.event;
        const data =
          parsed.data && typeof parsed.data === 'object'
            ? (parsed.data as Record<string, unknown>)
            : null;
        if (vimeoEvent === 'ready') {
          registerIframeTelemetry();
        } else if (vimeoEvent === 'timeupdate' || vimeoEvent === 'seeked') {
          if (data && typeof data.seconds === 'number' && Number.isFinite(data.seconds)) {
            const sec = Math.max(0, Math.floor(data.seconds));
            latestVideoSecondsRef.current = sec;
            setTrackedVideoSeconds(sec);
          }
        } else if (vimeoEvent === 'play') {
          setVideoPlaybackState('playing');
        } else if (vimeoEvent === 'pause') {
          const sec =
            data && typeof data.seconds === 'number' && Number.isFinite(data.seconds)
              ? data.seconds
              : latestVideoSecondsRef.current;
          applyPauseTracking(sec);
        }
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [videoSource?.kind, videoSource?.provider, videoSource?.id]);

  function syncCenterFix(
    center: CenterId,
    nextCentersByCenter: Partial<Record<CenterId, CoreType>>,
    nextTriadsByCenter: TypingToolState['triadsByCenter'],
    prev: TypingToolState,
  ) {
    let nextGutFix = prev.gutFix;
    let nextGutWing = prev.gutWing;
    let nextHeartFix = prev.heartFix;
    let nextHeartWing = prev.heartWing;
    let nextHeadFix = prev.headFix;
    let nextHeadWing = prev.headWing;
    const typesForCenter: readonly CoreType[] =
      center === 'gut' ? GUT_TYPES : center === 'heart' ? HEART_TYPES : HEAD_TYPES;
    let pickedCount = 0;
    const tally: Partial<Record<CoreType, number>> = {};

    if (nextCentersByCenter[center]) {
      pickedCount += 1;
      tally[nextCentersByCenter[center]!] = 1;
    }
    for (const sys of TRIAD_SYSTEMS) {
      const picked = nextTriadsByCenter[sys.id][center];
      if (!picked) continue;
      const opt = sys.options.find((o) => o.id === picked);
      if (!opt) continue;
      pickedCount += 1;
      const matchedType = opt.byCenter[center];
      tally[matchedType] = (tally[matchedType] ?? 0) + 1;
    }

    if (pickedCount > 0) {
      const exact = typesForCenter.filter((t) => tally[t] === pickedCount);
      if (exact.length === 1) {
        const nextType = exact[0];
        if (center === 'gut') {
          nextGutFix = nextType;
          if (nextGutWing && !getValidWingsForCore(nextType).includes(nextGutWing as CoreType)) {
            nextGutWing = '';
          }
        }
        if (center === 'heart') {
          nextHeartFix = nextType;
          if (
            nextHeartWing &&
            !getValidWingsForCore(nextType).includes(nextHeartWing as CoreType)
          ) {
            nextHeartWing = '';
          }
        }
        if (center === 'head') {
          nextHeadFix = nextType;
          if (nextHeadWing && !getValidWingsForCore(nextType).includes(nextHeadWing as CoreType)) {
            nextHeadWing = '';
          }
        }
      }
    }

    return {
      gutFix: nextGutFix,
      gutWing: nextGutWing,
      heartFix: nextHeartFix,
      heartWing: nextHeartWing,
      headFix: nextHeadFix,
      headWing: nextHeadWing,
    };
  }

  function captureHistorySnapshot(
    s: TypingToolState = stateRef.current,
    v: AdminVideoAnalysisState = adminVideoRef.current,
  ): ToolHistorySnapshot {
    return {
      centersByCenter: { ...s.centersByCenter },
      triadsByCenter: {
        objectRelations: { ...s.triadsByCenter.objectRelations },
        hornevian: { ...s.triadsByCenter.hornevian },
        harmonic: { ...s.triadsByCenter.harmonic },
      },
      core: s.core,
      wing: s.wing,
      gutFix: s.gutFix,
      gutWing: s.gutWing,
      heartFix: s.heartFix,
      heartWing: s.heartWing,
      headFix: s.headFix,
      headWing: s.headWing,
      includeTrifix: s.includeTrifix !== false,
      trifixOrder: s.trifixOrder ? ([...s.trifixOrder] as TrifixCenterOrder) : null,
      womByFix: JSON.parse(JSON.stringify(s.womByFix ?? {})) as TypingToolState['womByFix'],
      fixationStepsByFix: JSON.parse(
        JSON.stringify(s.fixationStepsByFix ?? {}),
      ) as TypingToolState['fixationStepsByFix'],
      manualTallies: { ...(v.manualTallies ?? {}) },
      observationTallies: sanitizeObservationTallies(v.observationTallies),
      timestamps: v.timestamps.map((clip) => ({
        ...clip,
        triadPoints: [...(clip.triadPoints ?? [])],
      })),
    };
  }

  function pushHistorySnapshot(s?: TypingToolState, v?: AdminVideoAnalysisState) {
    const snap = captureHistorySnapshot(s, v);
    setHistoryPast((past) => [...past.slice(-39), snap]);
    setHistoryFuture([]);
  }

  function pushTriadSnapshot(prev: TypingToolState) {
    pushHistorySnapshot(prev, adminVideoRef.current);
  }

  function applyHistorySnapshot(snap: ToolHistorySnapshot) {
    setState((prev) => ({
      ...prev,
      centersByCenter: { ...snap.centersByCenter },
      triadsByCenter: {
        objectRelations: { ...snap.triadsByCenter.objectRelations },
        hornevian: { ...snap.triadsByCenter.hornevian },
        harmonic: { ...snap.triadsByCenter.harmonic },
      },
      core: snap.core,
      wing: snap.wing,
      gutFix: snap.gutFix,
      gutWing: snap.gutWing,
      heartFix: snap.heartFix,
      heartWing: snap.heartWing,
      headFix: snap.headFix,
      headWing: snap.headWing,
      includeTrifix: snap.includeTrifix !== false,
      trifixOrder: snap.trifixOrder ? ([...snap.trifixOrder] as TrifixCenterOrder) : null,
      womByFix: JSON.parse(JSON.stringify(snap.womByFix ?? {})) as TypingToolState['womByFix'],
      fixationStepsByFix: JSON.parse(
        JSON.stringify(snap.fixationStepsByFix ?? {}),
      ) as TypingToolState['fixationStepsByFix'],
    }));
    setAdminVideo((prev) =>
      withSyncedVideoSession({
        ...prev,
        manualTallies: { ...(snap.manualTallies ?? {}) },
        observationTallies: sanitizeObservationTallies(snap.observationTallies),
        timestamps: snap.timestamps.map((clip) => ({
          ...clip,
          triadPoints: [...(clip.triadPoints ?? [])],
        })),
      }),
    );
  }

  function handleUndo() {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const target = past[past.length - 1];
      const currentSnap = captureHistorySnapshot();
      setHistoryFuture((future) => [...future.slice(-39), currentSnap]);
      applyHistorySnapshot(target);
      return past.slice(0, -1);
    });
  }

  function handleRedo() {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const target = future[future.length - 1];
      const currentSnap = captureHistorySnapshot();
      setHistoryPast((past) => [...past.slice(-39), currentSnap]);
      applyHistorySnapshot(target);
      return future.slice(0, -1);
    });
  }

  function handleUndoTriad() {
    handleUndo();
  }

  function toggleCenterExpression(center: CenterId, type: CoreType) {
    setState((prev) => {
      pushTriadSnapshot(prev);
      const nextCentersByCenter = {
        ...prev.centersByCenter,
        [center]: prev.centersByCenter[center] === type ? undefined : type,
      };
      const fixes = syncCenterFix(center, nextCentersByCenter, prev.triadsByCenter, prev);
      return {
        ...prev,
        centersByCenter: nextCentersByCenter,
        ...fixes,
      };
    });
  }

  function toggleCenterTriad(
    systemId: CenterTriadSystemId,
    center: CenterId,
    optionId: string,
  ) {
    setState((prev) => {
      pushTriadSnapshot(prev);
      const nextTriadsByCenter = {
        ...prev.triadsByCenter,
        [systemId]: {
          ...prev.triadsByCenter[systemId],
          [center]: prev.triadsByCenter[systemId][center] === optionId ? undefined : optionId,
        },
      };
      const fixes = syncCenterFix(center, prev.centersByCenter, nextTriadsByCenter, prev);
      return {
        ...prev,
        triadsByCenter: nextTriadsByCenter,
        ...fixes,
      };
    });
  }

  function clearSystemSelections(systemId: CenterTriadSystemId) {
    setState((prev) => {
      pushTriadSnapshot(prev);
      return {
        ...prev,
        triadsByCenter: {
          ...prev.triadsByCenter,
          [systemId]: {},
        },
      };
    });
  }

  function clearCentersSelections() {
    setState((prev) => {
      pushTriadSnapshot(prev);
      return { ...prev, centersByCenter: {} };
    });
  }

  function handleAdjustManualTally(tag: string, delta: 1 | -1) {
    const canonical = sanitizeTriadPoints([tag])[0];
    if (!canonical) return;
    setCardSaveStatus(null);
    setAdminVideo((prev) => {
      pushHistorySnapshot(stateRef.current, prev);
      const current = prev.manualTallies?.[canonical] ?? 0;
      const nextVal = Math.max(0, Math.min(999, current + delta));
      const nextManual = { ...(prev.manualTallies ?? {}) };
      if (nextVal === 0) {
        delete nextManual[canonical];
      } else {
        nextManual[canonical] = nextVal;
      }
      return withSyncedVideoSession({
        ...prev,
        manualTallies: nextManual,
      });
    });
  }

  function handleResetManualTallies() {
    setCardSaveStatus(null);
    setAdminVideo((prev) => {
      pushHistorySnapshot(stateRef.current, prev);
      return withSyncedVideoSession({
        ...prev,
        manualTallies: {},
      });
    });
  }

  function handleAdjustObservationTally(
    section: keyof ObservationTallies,
    key: string,
    delta: 1 | -1,
  ) {
    if (!key) return;
    setCardSaveStatus(null);
    setAdminVideo((prev) => {
      pushHistorySnapshot(stateRef.current, prev);
      const currentTallies = sanitizeObservationTallies(prev.observationTallies);
      const nextSection = { ...(currentTallies[section] as Record<string, number>) };
      const current = nextSection[key] ?? 0;
      const nextVal = Math.max(0, Math.min(999, current + delta));
      if (nextVal === 0) {
        delete nextSection[key];
      } else {
        nextSection[key] = nextVal;
      }
      const nextTallies: ObservationTallies = {
        ...currentTallies,
        [section]: nextSection,
      };
      return withSyncedVideoSession({
        ...prev,
        observationTallies: nextTallies,
      });
    });
  }

  function handleResetObservationTallies(section?: keyof ObservationTallies) {
    setCardSaveStatus(null);
    setAdminVideo((prev) => {
      pushHistorySnapshot(stateRef.current, prev);
      const currentTallies = sanitizeObservationTallies(prev.observationTallies);
      const nextTallies: ObservationTallies = section
        ? { ...currentTallies, [section]: {} }
        : createEmptyObservationTallies();
      return withSyncedVideoSession({
        ...prev,
        observationTallies: nextTallies,
      });
    });
  }

  function handleResetAllTallies() {
    setCardSaveStatus(null);
    setAdminVideo((prev) => {
      pushHistorySnapshot(stateRef.current, prev);
      return withSyncedVideoSession({
        ...prev,
        manualTallies: {},
        observationTallies: createEmptyObservationTallies(),
      });
    });
  }

  function handleLockTopObservationTallies(section: 'instinctStacking' | 'wom' | 'fixationSteps') {
    const summary = summarizeObservationTallies(adminVideoRef.current.observationTallies);
    if (section === 'instinctStacking') {
      const top = summary.instinctStacking[0];
      if (!top) return;
      const stack = top.key as InstinctStacking;
      setManualInstinctStack(stack);
      return;
    }
    if (section === 'wom') {
      if (summary.wom.length === 0) return;
      const seenSlots = new Set<string>();
      setState((prev) => {
        pushTriadSnapshot(prev);
        const nextWom = { ...(prev.womByFix ?? {}) };
        for (const item of summary.wom) {
          const parsed = parseWomTallyKey(item.key);
          if (!parsed) continue;
          const slotId = `${parsed.fix}:${parsed.slot}`;
          if (seenSlots.has(slotId)) continue;
          seenSlots.add(slotId);
          const cur = nextWom[parsed.fix] ?? { firstWing: '', secondWing: '' };
          nextWom[parsed.fix] =
            parsed.slot === 'first'
              ? { ...cur, firstWing: parsed.wing }
              : { ...cur, secondWing: parsed.wing };
        }
        return { ...prev, womByFix: nextWom };
      });
      return;
    }
    if (section === 'fixationSteps') {
      if (summary.fixationSteps.length === 0) return;
      const seenSlots = new Set<string>();
      setState((prev) => {
        pushTriadSnapshot(prev);
        const nextSteps = { ...(prev.fixationStepsByFix ?? {}) };
        for (const item of summary.fixationSteps) {
          const parsed = parseFixationStepTallyKey(item.key);
          if (!parsed) continue;
          const slotId = `${parsed.fix}:${parsed.slot}`;
          if (seenSlots.has(slotId)) continue;
          seenSlots.add(slotId);
          const cur = nextSteps[parsed.fix] ?? { start: '', end: '' };
          nextSteps[parsed.fix] =
            parsed.slot === 'start'
              ? { ...cur, start: parsed.code }
              : { ...cur, end: parsed.code };
        }
        return { ...prev, fixationStepsByFix: nextSteps };
      });
    }
  }

  function applyVideoEvidenceToTriads() {
    if (triadTallies.length === 0) return;

    const systemIdByName: Record<'Object-relations' | 'Hornevian' | 'Harmonic', CenterTriadSystemId> = {
      'Object-relations': 'objectRelations',
      Hornevian: 'hornevian',
      Harmonic: 'harmonic',
    };
    const centerIdByName: Record<'Heart' | 'Head' | 'Gut', CenterId> = {
      Heart: 'heart',
      Head: 'head',
      Gut: 'gut',
    };

    const comboTallies = triadTallies.filter((item) => Boolean(item.comboMeta));

    const dominantCenterPoints = (['Heart', 'Head', 'Gut'] as const)
      .map((point) => ({ point, count: timestampTriadCounts[point] ?? 0 }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);

    const dominantCenterId: CenterId | null = dominantCenterPoints[0]
      ? dominantCenterPoints[0].point === 'Heart'
        ? 'heart'
        : dominantCenterPoints[0].point === 'Head'
          ? 'head'
          : 'gut'
      : null;

    setState((prev) => {
      const nextTriads = {
        objectRelations: { ...prev.triadsByCenter.objectRelations },
        hornevian: { ...prev.triadsByCenter.hornevian },
        harmonic: { ...prev.triadsByCenter.harmonic },
      };

      const targetCenters = new Set<CenterId>();

      // Apply exact cross-center combo tallies directly to their center + triad system
      if (comboTallies.length > 0) {
        for (const sys of TRIAD_SYSTEMS) {
          for (const center of CENTER_ORDER) {
            const ranked = sys.options
              .map((opt) => {
                const comboTag = `${CENTER_LABEL_BY_ID[center]} · ${opt.label}`;
                const match = comboTallies.find((t) => t.tag === comboTag);
                return { id: opt.id, count: match?.totalCount ?? 0 };
              })
              .filter((item) => item.count > 0)
              .sort((a, b) => b.count - a.count);
            if (ranked.length > 0 && (ranked.length === 1 || ranked[0].count > ranked[1].count)) {
              nextTriads[sys.id][center] = ranked[0].id;
              targetCenters.add(center);
            }
          }
        }
      }

      // Fallback / supplement from legacy single-word triad tags if center+system wasn't set by combo tallies
      const fallbackCenters: CenterId[] = dominantCenterId ? [dominantCenterId] : CENTER_ORDER;
      for (const sys of TRIAD_SYSTEMS) {
        const ranked = sys.options
          .map((opt) => ({
            id: opt.id,
            count: timestampTriadCounts[opt.label] ?? 0,
          }))
          .filter((item) => item.count > 0)
          .sort((a, b) => b.count - a.count);

        if (ranked.length > 0 && (ranked.length === 1 || ranked[0].count > ranked[1].count)) {
          for (const center of fallbackCenters) {
            if (!nextTriads[sys.id][center]) {
              nextTriads[sys.id][center] = ranked[0].id;
            }
            targetCenters.add(center);
          }
        }
      }

      // Apply dominant combo for each touched center if available cleanly via systemIdByName
      for (const item of comboTallies) {
        if (!item.comboMeta) continue;
        targetCenters.add(centerIdByName[item.comboMeta.center]);
        void systemIdByName[item.comboMeta.triadSystem];
      }

      let mergedFixes = {
        gutFix: prev.gutFix,
        gutWing: prev.gutWing,
        heartFix: prev.heartFix,
        heartWing: prev.heartWing,
        headFix: prev.headFix,
        headWing: prev.headWing,
      };
      for (const center of targetCenters) {
        mergedFixes = syncCenterFix(center, prev.centersByCenter, nextTriads, {
          ...prev,
          ...mergedFixes,
        });
      }

      return {
        ...prev,
        triadsByCenter: nextTriads,
        ...mergedFixes,
      };
    });
  }

  function setManualCore(nextCore: CoreType | '') {
    if (!nextCore) {
      setState((prev) => ({ ...prev, core: '', wing: '' }));
      return;
    }
    setState((prev) => {
      const allowedWings = getValidWingsForCore(nextCore);
      const center = getCenterForType(nextCore);
      const existingCenterWing =
        center === 'Gut'
          ? prev.gutFix === nextCore
            ? prev.gutWing
            : ''
          : center === 'Heart'
            ? prev.heartFix === nextCore
              ? prev.heartWing
              : ''
            : prev.headFix === nextCore
              ? prev.headWing
              : '';
      const nextWing: WingType =
        prev.wing && allowedWings.includes(prev.wing as CoreType)
          ? prev.wing
          : existingCenterWing && allowedWings.includes(existingCenterWing as CoreType)
            ? existingCenterWing
            : '';
      return {
        ...prev,
        core: nextCore,
        wing: nextWing,
        gutFix: center === 'Gut' ? nextCore : prev.gutFix,
        gutWing: center === 'Gut' ? nextWing : prev.gutWing,
        heartFix: center === 'Heart' ? nextCore : prev.heartFix,
        heartWing: center === 'Heart' ? nextWing : prev.heartWing,
        headFix: center === 'Head' ? nextCore : prev.headFix,
        headWing: center === 'Head' ? nextWing : prev.headWing,
      };
    });
  }

  function selectCore(nextCore: CoreType) {
    setState((prev) => {
      if (prev.core === nextCore) {
        return { ...prev, core: '', wing: '' };
      }
      const allowedWings = getValidWingsForCore(nextCore);
      const center = getCenterForType(nextCore);
      const existingCenterWing =
        center === 'Gut'
          ? prev.gutFix === nextCore
            ? prev.gutWing
            : ''
          : center === 'Heart'
            ? prev.heartFix === nextCore
              ? prev.heartWing
              : ''
            : prev.headFix === nextCore
              ? prev.headWing
              : '';
      const nextWing: WingType =
        prev.wing && allowedWings.includes(prev.wing as CoreType)
          ? prev.wing
          : existingCenterWing && allowedWings.includes(existingCenterWing as CoreType)
            ? existingCenterWing
            : '';
      return {
        ...prev,
        core: nextCore,
        wing: nextWing,
        gutFix: center === 'Gut' ? nextCore : prev.gutFix,
        gutWing: center === 'Gut' ? nextWing : prev.gutWing,
        heartFix: center === 'Heart' ? nextCore : prev.heartFix,
        heartWing: center === 'Heart' ? nextWing : prev.heartWing,
        headFix: center === 'Head' ? nextCore : prev.headFix,
        headWing: center === 'Head' ? nextWing : prev.headWing,
      };
    });
  }

  function setCoreWing(nextWing: WingType) {
    setState((prev) => {
      if (!prev.core) return { ...prev, wing: nextWing };
      const center = getCenterForType(prev.core);
      return {
        ...prev,
        wing: nextWing,
        gutWing: center === 'Gut' ? nextWing : prev.gutWing,
        heartWing: center === 'Heart' ? nextWing : prev.heartWing,
        headWing: center === 'Head' ? nextWing : prev.headWing,
      };
    });
  }

  function setCenterFix(center: 'Gut' | 'Heart' | 'Head', value: CoreType) {
    setState((prev) => {
      const allowedWings = getValidWingsForCore(value);
      const currentFixWing =
        center === 'Gut'
          ? prev.gutWing
          : center === 'Heart'
            ? prev.heartWing
            : prev.headWing;
      const nextFixWing: WingType =
        currentFixWing && allowedWings.includes(currentFixWing as CoreType)
          ? currentFixWing
          : '';
      const isCoreCenter = Boolean(prev.core && getCenterForType(prev.core) === center);
      const nextCore = isCoreCenter ? value : prev.core;
      const nextWing: WingType = isCoreCenter ? nextFixWing : prev.wing;
      return {
        ...prev,
        core: nextCore,
        wing: nextWing,
        includeTrifix: true,
        gutFix: center === 'Gut' ? value : prev.gutFix,
        gutWing: center === 'Gut' ? nextFixWing : prev.gutWing,
        heartFix: center === 'Heart' ? value : prev.heartFix,
        heartWing: center === 'Heart' ? nextFixWing : prev.heartWing,
        headFix: center === 'Head' ? value : prev.headFix,
        headWing: center === 'Head' ? nextFixWing : prev.headWing,
      };
    });
  }

  function setCenterFixWing(center: 'Gut' | 'Heart' | 'Head', wing: WingType) {
    setState((prev) => {
      const isCoreCenter = Boolean(prev.core && getCenterForType(prev.core) === center);
      return {
        ...prev,
        wing: isCoreCenter ? wing : prev.wing,
        includeTrifix: true,
        gutWing: center === 'Gut' ? wing : prev.gutWing,
        heartWing: center === 'Heart' ? wing : prev.heartWing,
        headWing: center === 'Head' ? wing : prev.headWing,
      };
    });
  }

  function setIncludeTrifix(nextInclude: boolean) {
    setState((prev) => {
      pushHistorySnapshot(prev, adminVideoRef.current);
      return {
        ...prev,
        includeTrifix: nextInclude,
      };
    });
  }

  function setTrifixOrder(order: TrifixCenterOrder | null) {
    setState((prev) => {
      pushHistorySnapshot(prev, adminVideoRef.current);
      return {
        ...prev,
        includeTrifix: true,
        trifixOrder: order ? sanitizeTrifixOrder(order) : null,
      };
    });
  }

  function applyTrifixCode(rawCode: string): { ok: true } | { ok: false; error: string } {
    const parsed = parseTrifixCode(rawCode);
    if (!parsed.ok) return parsed;
    setState((prev) => {
      pushHistorySnapshot(prev, adminVideoRef.current);
      const nextGutWing: WingType = parsed.explicitWings.gut
        ? parsed.gutWing
        : prev.gutFix === parsed.gutFix
          ? prev.gutWing
          : '';
      const nextHeartWing: WingType = parsed.explicitWings.heart
        ? parsed.heartWing
        : prev.heartFix === parsed.heartFix
          ? prev.heartWing
          : '';
      const nextHeadWing: WingType = parsed.explicitWings.head
        ? parsed.headWing
        : prev.headFix === parsed.headFix
          ? prev.headWing
          : '';

      const leadingCenter = parsed.order[0];
      const nextCore: CoreType =
        leadingCenter === 'gut'
          ? parsed.gutFix
          : leadingCenter === 'heart'
            ? parsed.heartFix
            : parsed.headFix;
      const nextWing: WingType =
        leadingCenter === 'gut'
          ? nextGutWing
          : leadingCenter === 'heart'
            ? nextHeartWing
            : nextHeadWing;

      return {
        ...prev,
        core: nextCore,
        wing: nextWing,
        includeTrifix: true,
        gutFix: parsed.gutFix,
        gutWing: nextGutWing,
        heartFix: parsed.heartFix,
        heartWing: nextHeartWing,
        headFix: parsed.headFix,
        headWing: nextHeadWing,
        trifixOrder: parsed.order,
      };
    });
    return { ok: true };
  }

  function setWomWing(fix: CoreType, slot: 'first' | 'second', wing: WingType) {
    setState((prev) => {
      pushHistorySnapshot(prev, adminVideoRef.current);
      const current = prev.womByFix?.[fix] ?? { firstWing: '', secondWing: '' };
      const next =
        slot === 'first'
          ? { ...current, firstWing: current.firstWing === wing ? '' : wing }
          : { ...current, secondWing: current.secondWing === wing ? '' : wing };
      const nextMap = { ...(prev.womByFix ?? {}) };
      if (!next.firstWing && !next.secondWing) {
        delete nextMap[fix];
      } else {
        nextMap[fix] = next;
      }
      return { ...prev, womByFix: nextMap };
    });
  }

  function clearWom() {
    setState((prev) => {
      pushHistorySnapshot(prev, adminVideoRef.current);
      return { ...prev, womByFix: {} };
    });
  }

  function setFixationStep(
    fix: CoreType,
    slot: 'start' | 'end',
    step: FixationStepCode | '',
  ) {
    setState((prev) => {
      pushHistorySnapshot(prev, adminVideoRef.current);
      const current = prev.fixationStepsByFix?.[fix] ?? { start: '', end: '' };
      const next =
        slot === 'start'
          ? { ...current, start: current.start === step ? '' : step }
          : { ...current, end: current.end === step ? '' : step };
      const nextMap = { ...(prev.fixationStepsByFix ?? {}) };
      if (!next.start && !next.end) {
        delete nextMap[fix];
      } else {
        nextMap[fix] = next;
      }
      return { ...prev, fixationStepsByFix: nextMap };
    });
  }

  function clearFixationSteps() {
    setState((prev) => {
      pushHistorySnapshot(prev, adminVideoRef.current);
      return { ...prev, fixationStepsByFix: {} };
    });
  }

  function toggleInstinctRole(code: InstinctCode, role: InstinctRole) {
    setState((prev) => {
      const currentRole = prev.instinctRoles[code];
      const nextRoles: InstinctRoleMap = { ...prev.instinctRoles };

      if (currentRole === role) {
        delete nextRoles[code];
        return {
          ...prev,
          instinctRoles: nextRoles,
          instincts: stackFromRoles(nextRoles),
        };
      }

      const previousHolder = INSTINCT_CODES.find(
        (c) => c !== code && nextRoles[c] === role,
      );
      if (previousHolder) {
        if (currentRole) {
          nextRoles[previousHolder] = currentRole;
        } else {
          delete nextRoles[previousHolder];
        }
      }

      nextRoles[code] = role;

      const assignedCodes = INSTINCT_CODES.filter((c) => Boolean(nextRoles[c]));
      if (assignedCodes.length === 2) {
        const missingCode = INSTINCT_CODES.find((c) => !nextRoles[c]);
        const missingRole = (['dominant', 'secondary', 'blind'] as InstinctRole[]).find(
          (r) => !Object.values(nextRoles).includes(r),
        );
        if (missingCode && missingRole) {
          nextRoles[missingCode] = missingRole;
        }
      }

      return {
        ...prev,
        instinctRoles: nextRoles,
        instincts: stackFromRoles(nextRoles),
      };
    });
  }

  function setManualInstinctStack(stack: InstinctStacking | '') {
    if (!stack) {
      setState((prev) => ({ ...prev, instincts: '', instinctRoles: {} }));
      return;
    }
    setState((prev) => ({
      ...prev,
      instincts: stack,
      instinctRoles: rolesFromStack(stack),
    }));
  }

  function toggleInstinctStack(stack: InstinctStacking) {
    setState((prev) => {
      if (prev.instincts === stack) {
        return { ...prev, instincts: '', instinctRoles: {} };
      }
      return {
        ...prev,
        instincts: stack,
        instinctRoles: rolesFromStack(stack),
      };
    });
  }

  function getSelectedToolTriadPoints(): string[] {
    const selected: string[] = [];
    for (const center of CENTER_ORDER) {
      const picked = state.centersByCenter[center];
      if (!picked) continue;
      const opt = CENTER_OPTIONS.find((item) => item.id === center);
      if (opt && !selected.includes(opt.label)) selected.push(opt.label);
    }
    for (const sys of TRIAD_SYSTEMS) {
      for (const center of CENTER_ORDER) {
        const pickedId = state.triadsByCenter[sys.id][center];
        if (!pickedId) continue;
        const opt = sys.options.find((item) => item.id === pickedId);
        if (!opt) continue;
        const comboTag = `${CENTER_LABEL_BY_ID[center]} · ${opt.label}`;
        if (!selected.includes(comboTag)) selected.push(comboTag);
      }
    }
    return sanitizeTriadPoints(selected);
  }

  function toggleDraftTriadPoint(point: string) {
    setDraftTriadPoints((prev) =>
      prev.includes(point) ? prev.filter((item) => item !== point) : [...prev, point],
    );
  }

  function buildEmptyAdminVideoState(
    targetEntryId: string,
    videoVisibility: ContentVisibility = 'admin_only',
  ): AdminVideoAnalysisState {
    return {
      noteId: undefined,
      videoUrl: '',
      videoTitle: '',
      videoNotes: '',
      triadSummary: '',
      videoVisibility,
      targetEntryId,
      timestamps: [],
      manualTallies: {},
      observationTallies: createEmptyObservationTallies(),
      sessionsByKey: {},
    };
  }

  function resetTransientVideoRuntimeState() {
    setActiveClipId(null);
    setActiveStartSeconds(null);
    setTrackedVideoSeconds(null);
    setVideoPlaybackState('idle');
    setPlayerJumpNonce((prev) => prev + 1);
    latestVideoSecondsRef.current = null;
    pendingSeekSecondsRef.current = null;
    hasTelemetryRef.current = false;
    setDraftTime('');
    setDraftBehavior('');
    setDraftComment('');
    setDraftTriadPoints([]);
    setEditingTimestampId(null);
    setTimestampFormError(null);
  }

  function buildEntryVideoSessions(
    entry: EnneagramEntry,
    preferredNoteId?: string | null,
  ): {
    sessions: Record<string, VideoSessionEntry>;
    primary: VideoSessionEntry | null;
    matchedNoteTitle: string | null;
  } {
    const sessions: Record<string, VideoSessionEntry> = {};
    let primary: VideoSessionEntry | null = null;
    let matchedNoteTitle: string | null = null;

    const getNoteTimestampMs = (noteFile: VideoNoteFile) => {
      const raw = noteFile.updatedAt || noteFile.createdAt || '';
      const parsed = Date.parse(raw);
      return Number.isFinite(parsed) ? parsed : 0;
    };

    const allNoteFiles = [...(entry.videoNotes ?? [])].sort(
      (a, b) => getNoteTimestampMs(b) - getNoteTimestampMs(a),
    );
    const ownNoteFiles = adminUserId
      ? allNoteFiles.filter((noteFile) => noteFile.createdBy === adminUserId)
      : allNoteFiles;
    const candidateNoteFiles = ownNoteFiles.length > 0 ? ownNoteFiles : allNoteFiles;

    const toSession = (noteFile: VideoNoteFile): VideoSessionEntry => {
      const cleanUrl = stripControlChars(noteFile.videoUrl)
        .trim()
        .slice(0, FIELD_LIMITS.urlMax);
      const importedTimestamps: ToolTimestampComment[] = sortToolTimestamps(
        (noteFile.timestamps ?? [])
          .slice(0, FIELD_LIMITS.videoTimestampsMaxCount)
          .map((clip, idx) => ({
            id: createTimestampId() || `ts-${idx + 1}`,
            time: clip.time,
            triadPoints: sanitizeTriadPoints(clip.triadPoints ?? []),
            behavior: clip.label,
            comment: clip.note ?? '',
          })),
      );
      const isOwnNote = !adminUserId || noteFile.createdBy === adminUserId;
      return {
        noteId: isOwnNote ? noteFile.id : undefined,
        videoUrl: cleanUrl,
        videoTitle: noteFile.title ?? '',
        videoNotes: noteFile.notes ?? '',
        triadSummary: noteFile.triadSummary ?? '',
        videoVisibility: sanitizeContentVisibility(noteFile.visibility, 'public'),
        targetEntryId: entry.id,
        timestamps: importedTimestamps,
      };
    };

    for (const noteFile of candidateNoteFiles) {
      const session = toSession(noteFile);
      const key = getVideoSessionKey(session.videoUrl);
      if (!key) continue;
      sessions[key] = session;
      if (!primary) primary = session;
    }

    const legacySessionBuilder = (): VideoSessionEntry | null => {
      const legacyUrl = stripControlChars(entry.typingVideoUrl)
        .trim()
        .slice(0, FIELD_LIMITS.urlMax);
      const importedTimestamps: ToolTimestampComment[] = sortToolTimestamps(
        (entry.videoTimestamps ?? [])
          .slice(0, FIELD_LIMITS.videoTimestampsMaxCount)
          .map((clip, idx) => ({
            id: createTimestampId() || `ts-${idx + 1}`,
            time: clip.time,
            triadPoints: sanitizeTriadPoints(clip.triadPoints ?? []),
            behavior: clip.label,
            comment: clip.note ?? '',
          })),
      );
      if (!legacyUrl && importedTimestamps.length === 0) return null;
      return {
        videoUrl: legacyUrl,
        videoTitle: legacyUrl ? getShortVideoLinkLabel(legacyUrl) : 'Direct timestamp clips',
        videoNotes: '',
        triadSummary: '',
        videoVisibility: sanitizeContentVisibility(entry.videoVisibility, 'public'),
        targetEntryId: entry.id,
        timestamps: importedTimestamps,
      };
    };

    // When a specific report file was requested (e.g. from Report Inspector or Review Card),
    // honor that exact file and its video URL — clearing the player if that file has no URL.
    if (preferredNoteId) {
      if (preferredNoteId === `draft-${entry.id}`) {
        const directSession = legacySessionBuilder();
        if (directSession) {
          const directKey = getVideoSessionKey(directSession.videoUrl);
          if (directKey) sessions[directKey] = directSession;
          primary = directSession;
          matchedNoteTitle = directSession.videoTitle || 'Direct timestamp clips';
        } else {
          primary = null;
        }
        return { sessions, primary, matchedNoteTitle };
      }

      const exactNote = allNoteFiles.find((n) => n.id === preferredNoteId);
      if (exactNote) {
        const exactSession = toSession(exactNote);
        const exactKey = getVideoSessionKey(exactSession.videoUrl);
        if (exactKey) sessions[exactKey] = exactSession;
        primary = exactSession;
        matchedNoteTitle =
          exactSession.videoTitle.trim() ||
          getShortVideoLinkLabel(exactSession.videoUrl) ||
          'Report file';
        return { sessions, primary, matchedNoteTitle };
      }
    }

    if (!primary && entry.typingVideoUrl.trim()) {
      const legacySession = legacySessionBuilder();
      if (legacySession) {
        const legacyKey = getVideoSessionKey(legacySession.videoUrl);
        if (legacyKey && !sessions[legacyKey]) {
          sessions[legacyKey] = legacySession;
          primary = legacySession;
        }
      }
    }

    return { sessions, primary, matchedNoteTitle };
  }

  function setProfileVisibility(nextVisibility: ContentVisibility) {
    setCardSaveStatus(null);
    setState((prev) => ({
      ...prev,
      profileVisibility: nextVisibility,
    }));
  }

  function setVideoVisibility(nextVisibility: ContentVisibility) {
    setCardSaveStatus(null);
    setSharedVideoRestricted(false);
    setAdminVideo((prev) =>
      withSyncedVideoSession({
        ...prev,
        videoVisibility: nextVisibility,
      }),
    );
  }

  async function handleToggleActiveEntryVisibility() {
    if (!canEdit || !selectedTargetEntry || !onSetEntryVisibility || togglingVisibility) return;
    const currentIsPublic = selectedTargetEntry.visibility === 'published';
    const nextEntryVisibility: EntryVisibility = currentIsPublic ? 'draft' : 'published';
    const nextContentVisibility: ContentVisibility = currentIsPublic ? 'admin_only' : 'public';
    setTogglingVisibility('profile');
    setCardSaveStatus(null);
    try {
      await onSetEntryVisibility(selectedTargetEntry.id, nextEntryVisibility);
      setState((prev) => ({
        ...prev,
        profileVisibility: nextContentVisibility,
      }));
      setCardSaveStatus({
        type: 'success',
        text: `${selectedTargetEntry.name}'s profile is now ${
          nextContentVisibility === 'public' ? 'PUBLIC' : 'ADMIN ONLY'
        } (unsaved edits preserved).`,
      });
    } catch {
      setCardSaveStatus({
        type: 'error',
        text: `Could not update profile visibility for ${selectedTargetEntry.name}.`,
      });
    } finally {
      setTogglingVisibility(null);
    }
  }

  async function handleToggleActiveVideoVisibility() {
    if (!canEdit || togglingVisibility) return;
    const currentVis = sanitizeContentVisibility(adminVideo.videoVisibility, 'admin_only');
    const nextVis: ContentVisibility = currentVis === 'public' ? 'admin_only' : 'public';
    setVideoVisibility(nextVis);

    if (!selectedTargetEntry) return;
    const matchedNote = activeSavedVideoNote;
    const primaryMatches =
      Boolean(activeSavedVideoKey) &&
      getVideoSessionKey(selectedTargetEntry.typingVideoUrl) === activeSavedVideoKey;

    if (!matchedNote && !primaryMatches) return;

    const loadSeq = profileLoadSeqRef.current;
    const targetEntryId = selectedTargetEntry.id;
    setTogglingVisibility('video');
    try {
      if (matchedNote && onSetVideoNoteVisibility) {
        await onSetVideoNoteVisibility(targetEntryId, matchedNote.id, nextVis);
      }
      if (profileLoadSeqRef.current !== loadSeq) return;
      if (primaryMatches && onSetEntryVideoVisibility) {
        await onSetEntryVideoVisibility(targetEntryId, nextVis);
      }
      if (profileLoadSeqRef.current !== loadSeq) return;
      setCardSaveStatus({
        type: 'success',
        text: `Typing video link visibility set to ${nextVis === 'public' ? 'PUBLIC' : 'ADMIN ONLY'} (unsaved edits preserved).`,
      });
    } catch {
      if (profileLoadSeqRef.current !== loadSeq) return;
      setCardSaveStatus({
        type: 'error',
        text: 'Could not update saved video visibility.',
      });
    } finally {
      if (profileLoadSeqRef.current === loadSeq) {
        setTogglingVisibility(null);
      }
    }
  }

  function handleVideoTitleChange(nextTitle: string) {
    const cleaned = stripControlChars(nextTitle).slice(0, FIELD_LIMITS.videoNoteTitleMax);
    setCardSaveStatus(null);
    setAdminVideo((prev) =>
      withSyncedVideoSession({
        ...prev,
        videoTitle: cleaned,
      }),
    );
  }

  function handleVideoNotesChange(nextNotes: string) {
    const cleaned = stripControlChars(nextNotes, true).slice(0, FIELD_LIMITS.videoNoteBodyMax);
    setCardSaveStatus(null);
    setAdminVideo((prev) =>
      withSyncedVideoSession({
        ...prev,
        videoNotes: cleaned,
      }),
    );
  }

  function handleVideoUrlChange(nextUrl: string) {
    const cleanedUrl = stripControlChars(nextUrl).slice(0, FIELD_LIMITS.urlMax);
    setCardSaveStatus(null);
    setSharedVideoRestricted(false);
    setAdminVideo((prev) => {
      const prevKey = getVideoSessionKey(prev.videoUrl);
      const nextKey = getVideoSessionKey(cleanedUrl);
      const syncedPrev = withSyncedVideoSession(prev);
      if (nextKey && prevKey !== nextKey) {
        const existingSession = syncedPrev.sessionsByKey[nextKey];
        if (existingSession) {
          return withSyncedVideoSession({
            ...syncedPrev,
            noteId: existingSession.noteId,
            videoUrl: cleanedUrl,
            videoTitle: existingSession.videoTitle ?? '',
            videoNotes: existingSession.videoNotes ?? '',
            triadSummary: existingSession.triadSummary ?? '',
            videoVisibility: sanitizeContentVisibility(
              existingSession.videoVisibility,
              'admin_only',
            ),
            targetEntryId: existingSession.targetEntryId || syncedPrev.targetEntryId,
            timestamps: existingSession.timestamps,
            manualTallies: existingSession.manualTallies ?? {},
            observationTallies: sanitizeObservationTallies(existingSession.observationTallies),
          });
        }
        if (prevKey) {
          return withSyncedVideoSession({
            ...syncedPrev,
            noteId: undefined,
            videoUrl: cleanedUrl,
            videoTitle: '',
            videoNotes: '',
            triadSummary: '',
            videoVisibility: 'admin_only',
            timestamps: [],
            manualTallies: {},
            observationTallies: createEmptyObservationTallies(),
          });
        }
      }
      if (!nextKey && prev.noteId) {
        return {
          ...syncedPrev,
          noteId: undefined,
          videoUrl: cleanedUrl,
        };
      }
      return withSyncedVideoSession({
        ...syncedPrev,
        videoUrl: cleanedUrl,
      });
    });
    setActiveClipId(null);
    setActiveStartSeconds(null);
    setTrackedVideoSeconds(null);
    setVideoPlaybackState('idle');
    latestVideoSecondsRef.current = null;
    pendingSeekSecondsRef.current = null;
    setShowPlayer(true);
  }

  function handleSwitchSavedVideoSession(sessionKey: string) {
    if (!sessionKey) return;
    const target = adminVideo.sessionsByKey[sessionKey];
    if (!target) return;
    setCardSaveStatus(null);
    setSharedVideoRestricted(false);
    setAdminVideo((prev) =>
      withSyncedVideoSession({
        ...withSyncedVideoSession(prev),
        noteId: target.noteId,
        videoUrl: target.videoUrl,
        videoTitle: target.videoTitle ?? '',
        videoNotes: target.videoNotes ?? '',
        triadSummary: target.triadSummary ?? '',
        videoVisibility: sanitizeContentVisibility(target.videoVisibility, 'admin_only'),
        targetEntryId: target.targetEntryId || prev.targetEntryId,
        timestamps: target.timestamps,
        manualTallies: target.manualTallies ?? {},
        observationTallies: sanitizeObservationTallies(target.observationTallies),
      }),
    );
    setActiveClipId(null);
    setActiveStartSeconds(null);
    setTrackedVideoSeconds(null);
    setVideoPlaybackState('idle');
    latestVideoSecondsRef.current = null;
    pendingSeekSecondsRef.current = null;
    setShowPlayer(true);
  }

  function handleSetProfileSaveMode(mode: 'new' | 'update') {
    setProfileSaveMode(mode);
    setCardSaveStatus(null);
    if (mode === 'new' && adminVideo.targetEntryId) {
      setAdminVideo((prev) =>
        withSyncedVideoSession({
          ...prev,
          targetEntryId: '',
        }),
      );
    }
  }

  function handleSelectTargetEntry(entryId: string, _skipDirtyGuard = false) {
    setCardSaveStatus(null);
    if (!entryId) {
      profileLoadSeqRef.current += 1;
      resetTransientVideoRuntimeState();
      setAdminVideo(buildEmptyAdminVideoState('', 'admin_only'));
      setSharedVideoRestricted(false);
      setProfileSaveMode('new');
      return;
    }
    const matched = sortedTargetEntries.find((item) => item.id === entryId);
    if (!matched) return;
    loadEntryIntoTool(matched);
  }

  function loadEntryIntoTool(entry: EnneagramEntry, preferredNoteId?: string | null) {
    setCardSaveStatus(null);
    setSharedVideoRestricted(false);

    let nextGutFix = state.gutFix;
    let nextGutWing: WingType = '';
    let nextHeartFix = state.heartFix;
    let nextHeartWing: WingType = '';
    let nextHeadFix = state.headFix;
    let nextHeadWing: WingType = '';

    let nextTrifixOrder: TrifixCenterOrder | null = null;

    if (TRIFIX_REGEX.test(entry.trifix)) {
      const parsedOrder: CenterId[] = [];
      for (const digit of entry.trifix.split('') as CoreType[]) {
        const c = getCenterForType(digit);
        if (c === 'Gut') {
          nextGutFix = digit;
          parsedOrder.push('gut');
        }
        if (c === 'Heart') {
          nextHeartFix = digit;
          parsedOrder.push('heart');
        }
        if (c === 'Head') {
          nextHeadFix = digit;
          parsedOrder.push('head');
        }
      }
      nextTrifixOrder = sanitizeTrifixOrder(parsedOrder);
    }

    if (entry.trifixWings && TRIFIX_WINGS_REGEX.test(entry.trifixWings)) {
      const parsedOrder: CenterId[] = [];
      for (const part of entry.trifixWings.split('-')) {
        const fixDigit = part[0] as CoreType;
        const wingDigit = (part.includes('w') ? part.split('w')[1] : '') as WingType;
        const c = getCenterForType(fixDigit);
        if (c === 'Gut') {
          nextGutFix = fixDigit;
          nextGutWing = wingDigit;
          parsedOrder.push('gut');
        }
        if (c === 'Heart') {
          nextHeartFix = fixDigit;
          nextHeartWing = wingDigit;
          parsedOrder.push('heart');
        }
        if (c === 'Head') {
          nextHeadFix = fixDigit;
          nextHeadWing = wingDigit;
          parsedOrder.push('head');
        }
      }
      nextTrifixOrder = sanitizeTrifixOrder(parsedOrder) ?? nextTrifixOrder;
    }

    const hasEntryTrifix = TRIFIX_REGEX.test(entry.trifix.trim());
    const nextLoadedState: TypingToolState = {
      ...stateRef.current,
      subject: entry.name,
      profileVisibility: entryVisibilityToContentVisibility(entry.visibility),
      core: entry.core,
      wing: entry.wing,
      includeTrifix: hasEntryTrifix,
      gutFix: nextGutFix,
      gutWing: nextGutWing,
      heartFix: nextHeartFix,
      heartWing: nextHeartWing,
      headFix: nextHeadFix,
      headWing: nextHeadWing,
      trifixOrder: hasEntryTrifix ? nextTrifixOrder : null,
      womByFix: parseWingsOfMovement(entry.wingsOfMovement),
      fixationStepsByFix: parseFixationSteps(entry.fixationSteps),
      instincts: entry.instincts,
      instinctRoles: rolesFromStack(entry.instincts),
      coreEvidence: entry.coreEvidence || '',
      trifixEvidence: entry.trifixEvidence || '',
      subtypeNotes: entry.subtypeNotes,
      notes: entry.notes,
    };

    setState(nextLoadedState);
    setProfileSaveMode('update');
    setHistoryPast([]);
    setHistoryFuture([]);

    // Immediately invalidate any in-flight video/file operations and wipe previous player/draft state
    profileLoadSeqRef.current += 1;
    resetTransientVideoRuntimeState();

    const { sessions, primary, matchedNoteTitle } = buildEntryVideoSessions(
      entry,
      preferredNoteId,
    );
    const totalFiles = Object.keys(sessions).length;
    const nextLoadedVideo: AdminVideoAnalysisState = primary
      ? withSyncedVideoSession({
          noteId: primary.noteId,
          videoUrl: primary.videoUrl,
          videoTitle: primary.videoTitle,
          videoNotes: primary.videoNotes,
          triadSummary: primary.triadSummary ?? '',
          videoVisibility: sanitizeContentVisibility(
            primary.videoVisibility ?? entry.videoVisibility,
            'public',
          ),
          targetEntryId: entry.id,
          timestamps: primary.timestamps,
          manualTallies: {},
          observationTallies: createEmptyObservationTallies(),
          sessionsByKey: { ...sessions },
        })
      : buildEmptyAdminVideoState(
          entry.id,
          sanitizeContentVisibility(entry.videoVisibility, 'admin_only'),
        );

    setAdminVideo(nextLoadedVideo);
    markBaseline(nextLoadedState, nextLoadedVideo);

    setCardSaveStatus({
      type: 'success',
      text: matchedNoteTitle
        ? primary?.videoUrl
          ? `Loaded ${entry.name} — "${matchedNoteTitle}".`
          : `Loaded ${entry.name} — "${matchedNoteTitle}" (no video attached).`
        : totalFiles > 0
          ? `Loaded ${entry.name}'s profile & ${totalFiles} video ${
              totalFiles === 1 ? 'note file' : 'note files'
            }.`
          : `Loaded ${entry.name}'s profile (no video attached).`,
    });
  }

  function requestLoadEntry(entry: EnneagramEntry) {
    loadEntryIntoTool(entry);
  }

  const lastInitialLoadedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!initialEntryId) {
      if (initialNoteId && initialNoteId.startsWith('local-session::')) {
        const localKey = initialNoteId.slice('local-session::'.length);
        const targetKey = `local::${localKey}`;
        if (lastInitialLoadedRef.current === targetKey) return;
        lastInitialLoadedRef.current = targetKey;
        if (localKey && localKey !== '__active__' && adminVideoRef.current.sessionsByKey[localKey]) {
          handleSwitchSavedVideoSession(localKey);
        }
      }
      return;
    }
    const targetKey = `${initialEntryId}::${initialNoteId ?? ''}`;
    if (lastInitialLoadedRef.current === targetKey) return;
    const match = entries.find((e) => e.id === initialEntryId);
    if (!match) return;
    lastInitialLoadedRef.current = targetKey;
    loadEntryIntoTool(match, initialNoteId);
  }, [initialEntryId, initialNoteId, entries]);

  const lastPrefillLoadedRef = useRef<Partial<EnneagramEntryInput> | null>(null);
  useEffect(() => {
    if (!initialPrefill) return;
    if (lastPrefillLoadedRef.current === initialPrefill) return;
    lastPrefillLoadedRef.current = initialPrefill;

    let nextGutFix: CoreType | '' = '';
    let nextGutWing: WingType = '';
    let nextHeartFix: CoreType | '' = '';
    let nextHeartWing: WingType = '';
    let nextHeadFix: CoreType | '' = '';
    let nextHeadWing: WingType = '';
    let nextTrifixOrder: TrifixCenterOrder | null = null;

    if (initialPrefill.trifix && TRIFIX_REGEX.test(initialPrefill.trifix)) {
      const parsedOrder: CenterId[] = [];
      for (const digit of initialPrefill.trifix.split('') as CoreType[]) {
        const c = getCenterForType(digit);
        if (c === 'Gut') {
          nextGutFix = digit;
          parsedOrder.push('gut');
        }
        if (c === 'Heart') {
          nextHeartFix = digit;
          parsedOrder.push('heart');
        }
        if (c === 'Head') {
          nextHeadFix = digit;
          parsedOrder.push('head');
        }
      }
      nextTrifixOrder = sanitizeTrifixOrder(parsedOrder);
    }

    if (initialPrefill.trifixWings && TRIFIX_WINGS_REGEX.test(initialPrefill.trifixWings)) {
      const parsedOrder: CenterId[] = [];
      for (const part of initialPrefill.trifixWings.split('-')) {
        const fixDigit = part[0] as CoreType;
        const wingDigit = (part.includes('w') ? part.split('w')[1] : '') as WingType;
        const c = getCenterForType(fixDigit);
        if (c === 'Gut') {
          nextGutFix = fixDigit;
          nextGutWing = wingDigit;
          parsedOrder.push('gut');
        }
        if (c === 'Heart') {
          nextHeartFix = fixDigit;
          nextHeartWing = wingDigit;
          parsedOrder.push('heart');
        }
        if (c === 'Head') {
          nextHeadFix = fixDigit;
          nextHeadWing = wingDigit;
          parsedOrder.push('head');
        }
      }
      nextTrifixOrder = sanitizeTrifixOrder(parsedOrder) ?? nextTrifixOrder;
    }

    const hasPrefillTrifix =
      initialPrefill.trifix !== undefined
        ? TRIFIX_REGEX.test(initialPrefill.trifix.trim())
        : true;
    setState((prev) => ({
      ...prev,
      subject: initialPrefill.name ?? prev.subject,
      core: initialPrefill.core ?? prev.core,
      wing: initialPrefill.wing !== undefined ? initialPrefill.wing : prev.wing,
      includeTrifix: hasPrefillTrifix,
      gutFix: nextGutFix || prev.gutFix,
      gutWing: nextGutFix ? nextGutWing : '',
      heartFix: nextHeartFix || prev.heartFix,
      heartWing: nextHeartFix ? nextHeartWing : '',
      headFix: nextHeadFix || prev.headFix,
      headWing: nextHeadFix ? nextHeadWing : '',
      trifixOrder: hasPrefillTrifix ? nextTrifixOrder : null,
      womByFix: initialPrefill.wingsOfMovement
        ? parseWingsOfMovement(initialPrefill.wingsOfMovement)
        : prev.womByFix,
      fixationStepsByFix: initialPrefill.fixationSteps
        ? parseFixationSteps(initialPrefill.fixationSteps)
        : prev.fixationStepsByFix,
      instincts: initialPrefill.instincts ?? prev.instincts,
      instinctRoles: initialPrefill.instincts
        ? rolesFromStack(initialPrefill.instincts)
        : prev.instinctRoles,
      coreEvidence: initialPrefill.coreEvidence ?? '',
      trifixEvidence: initialPrefill.trifixEvidence ?? '',
      subtypeNotes: initialPrefill.subtypeNotes ?? '',
      notes: initialPrefill.notes ?? '',
    }));

    if (initialPrefill.typingVideoUrl) {
      setAdminVideo((prev) =>
        withSyncedVideoSession({
          ...prev,
          noteId: undefined,
          targetEntryId: '',
          videoUrl: initialPrefill.typingVideoUrl ?? '',
          videoTitle: initialPrefill.name ? `${initialPrefill.name} — Queue submission` : '',
          videoNotes: '',
          triadSummary: '',
          timestamps: [],
        }),
      );
    }

    setCardSaveStatus({
      type: 'success',
      text: initialPrefill.name
        ? `Loaded queue submission for ${initialPrefill.name}.`
        : 'Loaded queue submission into the tool.',
    });
  }, [initialPrefill]);

  function handleLoadRecordIntoTool() {
    if (!selectedTargetEntry) return;
    loadEntryIntoTool(selectedTargetEntry);
  }

  function buildExportableVideoTimestamps(): VideoTimestampNote[] {
    return adminVideo.timestamps.slice(0, FIELD_LIMITS.videoTimestampsMaxCount).map((clip) => {
      const label = clip.behavior.slice(0, FIELD_LIMITS.timestampLabelMax);
      const note = clip.comment.slice(0, FIELD_LIMITS.timestampNoteMax);
      const triadPoints = sanitizeTriadPoints(clip.triadPoints);
      const result: VideoTimestampNote = { time: clip.time, label };
      if (note) result.note = note;
      if (triadPoints.length > 0) result.triadPoints = triadPoints;
      return result;
    });
  }

  function buildTriadSummaryLines(): string[] {
    const lines: string[] = [];
    const finalCorePart = state.core
      ? formatCoreWing(state.core, state.wing)
      : 'Unset';
    const finalTrifixPart = includeTrifix
      ? trifixDisplay ||
        buildTrifixDisplay(
          state.core || activeCoreForSummary,
          state.gutFix,
          state.gutWing,
          state.heartFix,
          state.heartWing,
          state.headFix,
          state.headWing,
          state.trifixOrder,
        ) ||
        'Unset'
      : 'Core only';
    const finalInstinctPart = state.instincts ? state.instincts.toUpperCase() : 'Unset';
    if (
      state.core ||
      (includeTrifix && finalTrifixPart !== 'Unset') ||
      !includeTrifix ||
      state.instincts
    ) {
      lines.push(
        `Final Result: Core: ${finalCorePart} | Trifix: ${finalTrifixPart} | Instincts: ${finalInstinctPart}`,
      );
    }
    if (wingsOfMovementDisplay) {
      lines.push(`Final WoM: ${wingsOfMovementDisplay}`);
    }
    if (fixationStepsDisplay) {
      lines.push(`Final Steps: ${fixationStepsDisplay}`);
    }
    const centerPicked = CENTER_ORDER.flatMap((center) => {
      const pickedType = state.centersByCenter[center];
      if (!pickedType) return [];
      return [`${CENTER_LABEL_BY_ID[center]}: Type ${pickedType}`];
    });
    if (centerPicked.length > 0) {
      lines.push(`1. Centers of Intelligences: ${centerPicked.join(' | ')}`);
    }
    for (const sys of TRIAD_SYSTEMS) {
      const pickedEntries = CENTER_ORDER.flatMap((center) => {
        const pickedId = state.triadsByCenter[sys.id][center];
        if (!pickedId) return [];
        const opt = sys.options.find((o) => o.id === pickedId);
        return opt
          ? [`${CENTER_LABEL_BY_ID[center]}: ${opt.label} (${opt.byCenter[center]})`]
          : [];
      });
      if (pickedEntries.length > 0) {
        lines.push(`${sys.index}. ${sys.title}: ${pickedEntries.join(' | ')}`);
      }
    }
    const obsLines = formatObservationTallySummaryLines(observationTallySummary);
    if (obsLines.length > 0) {
      lines.push(...obsLines);
    }
    return lines;
  }

  async function handleSaveToCard(mode: 'video' | 'full') {
    if (!canEdit || !selectedTargetEntry || savingToCard) {
      return;
    }
    if (mode === 'video' && (!safeVideoHref || !onSaveVideoNote)) return;
    if (mode === 'full' && !onSaveToRecord) return;

    setSavingToCard(true);
    setCardSaveStatus(null);
    try {
      const videoTitle =
        adminVideo.videoTitle.trim() ||
        (safeVideoHref ? getShortVideoLinkLabel(safeVideoHref) : '');
      const triadSummaryText = buildTriadSummaryLines().join('\n') || adminVideo.triadSummary || '';
      const activeVideoVisibility = sanitizeContentVisibility(
        adminVideo.videoVisibility,
        'admin_only',
      );
      const nextEntryVisibility: EntryVisibility =
        state.profileVisibility === 'public'
          ? 'published'
          : selectedTargetEntry.visibility === 'archived'
            ? 'archived'
            : 'draft';

      if (mode === 'video' && safeVideoHref && onSaveVideoNote) {
        const wasExistingReport = Boolean(activeSavedVideoNote);
        const savedNote = await onSaveVideoNote(selectedTargetEntry.id, {
          videoUrl: safeVideoHref,
          title: videoTitle,
          triadSummary: triadSummaryText,
          notes: adminVideo.videoNotes.trim(),
          timestamps: buildExportableVideoTimestamps(),
          visibility: activeVideoVisibility,
        });
        setAdminVideo((prev) =>
          withSyncedVideoSession({
            ...prev,
            noteId: savedNote.id,
            videoTitle: savedNote.title,
            videoNotes: savedNote.notes,
            triadSummary: savedNote.triadSummary,
            videoVisibility: sanitizeContentVisibility(savedNote.visibility, activeVideoVisibility),
          }),
        );
        setCardSaveStatus({
          type: 'success',
          text: `${wasExistingReport ? 'Updated' : 'Saved new'} ${
            activeVideoVisibility === 'public' ? 'PUBLIC' : 'ADMIN ONLY'
          } report file "${savedNote.title || getShortVideoLinkLabel(safeVideoHref)}" (${
            adminVideo.timestamps.length
          } ${adminVideo.timestamps.length === 1 ? 'clip' : 'clips'}) on ${
            selectedTargetEntry.name
          } without changing other video reports.`,
        });
        return;
      }

      const effectiveCore: CoreType =
        state.core || (exactCoreMatches.length === 1 ? exactCoreMatches[0] : selectedTargetEntry.core);
      const rawEffectiveWing: WingType = state.core
        ? state.wing
        : exactCoreMatches.length === 1
          ? ''
          : selectedTargetEntry.wing;
      const effectiveWing: WingType =
        rawEffectiveWing && getValidWingsForCore(effectiveCore).includes(rawEffectiveWing as CoreType)
          ? rawEffectiveWing
          : '';

      const payload: SaveToolToRecordPayload = {
        core: effectiveCore,
        wing: effectiveWing,
        trifix: includeTrifix
          ? buildTrifixCode(
              effectiveCore,
              state.gutFix,
              state.heartFix,
              state.headFix,
              state.trifixOrder,
            )
          : '',
        trifixWings:
          includeTrifix && hasAnyFixWing
            ? buildTrifixDisplay(
                effectiveCore,
                state.gutFix,
                state.gutWing,
                state.heartFix,
                state.heartWing,
                state.headFix,
                state.headWing,
                state.trifixOrder,
              )
            : '',
        instincts: state.instincts || selectedTargetEntry.instincts,
        wingsOfMovement: wingsOfMovementDisplay || selectedTargetEntry.wingsOfMovement || '',
        fixationSteps: fixationStepsDisplay || selectedTargetEntry.fixationSteps || '',
        coreEvidence: state.coreEvidence.trim() || selectedTargetEntry.coreEvidence,
        trifixEvidence: state.trifixEvidence.trim() || selectedTargetEntry.trifixEvidence,
        subtypeNotes: state.subtypeNotes.trim() || selectedTargetEntry.subtypeNotes,
        notes: state.notes.trim() || selectedTargetEntry.notes,
        visibility: nextEntryVisibility,
        videoVisibility: activeVideoVisibility,
      };

      if (safeVideoHref && onSaveVideoNote) {
        const savedNote = await onSaveVideoNote(selectedTargetEntry.id, {
          videoUrl: safeVideoHref,
          title: videoTitle,
          triadSummary: triadSummaryText,
          notes: adminVideo.videoNotes.trim(),
          timestamps: buildExportableVideoTimestamps(),
          visibility: activeVideoVisibility,
        });
        setAdminVideo((prev) =>
          withSyncedVideoSession({
            ...prev,
            noteId: savedNote.id,
            videoTitle: savedNote.title,
            videoNotes: savedNote.notes,
            triadSummary: savedNote.triadSummary,
            videoVisibility: sanitizeContentVisibility(savedNote.visibility, activeVideoVisibility),
          }),
        );
      } else if (safeVideoHref) {
        payload.typingVideoUrl = safeVideoHref;
        payload.videoTimestamps = buildExportableVideoTimestamps();
      }

      await onSaveToRecord!(selectedTargetEntry.id, payload);
      markBaseline(stateRef.current, adminVideoRef.current);
      setCardSaveStatus({
        type: 'success',
        text: safeVideoHref
          ? `Updated ${selectedTargetEntry.name}'s profile (${
              nextEntryVisibility === 'published' ? 'PUBLIC' : 'ADMIN ONLY'
            }) and saved "${videoTitle || getShortVideoLinkLabel(safeVideoHref)}" as a separate video note file.`
          : `Updated ${selectedTargetEntry.name}'s profile (${
              nextEntryVisibility === 'published' ? 'PUBLIC' : 'ADMIN ONLY'
            }).`,
      });
    } catch (err) {
      const detail = err instanceof Error && err.message.trim() ? ` (${err.message.trim()})` : '';
      setCardSaveStatus({
        type: 'error',
        text: `Could not update ${selectedTargetEntry.name}'s card.${detail}`,
      });
    } finally {
      setSavingToCard(false);
    }
  }

  async function handleDeleteActiveVideoNoteFile() {
    if (!canEdit || !onDeleteVideoNote || !selectedTargetEntry || !activeSavedVideoNote) {
      return;
    }
    setSavingToCard(true);
    setCardSaveStatus(null);
    try {
      await onDeleteVideoNote(selectedTargetEntry.id, activeSavedVideoNote.id);
      const removedKey = activeSavedVideoNote.videoKey;
      setAdminVideo((prev) => {
        const nextSessions = { ...prev.sessionsByKey };
        delete nextSessions[removedKey];
        return {
          ...DEFAULT_ADMIN_VIDEO_STATE,
          targetEntryId: prev.targetEntryId,
          sessionsByKey: nextSessions,
        };
      });
      resetTimestampComposer();
      setActiveClipId(null);
      setActiveStartSeconds(null);
      setCardSaveStatus({
        type: 'success',
        text: `Removed video note file "${
          activeSavedVideoNote.title || getShortVideoLinkLabel(activeSavedVideoNote.videoUrl)
        }".`,
      });
    } catch {
      setCardSaveStatus({
        type: 'error',
        text: 'Could not delete video note file.',
      });
    } finally {
      setSavingToCard(false);
    }
  }

  function handleHtmlVideoTimeUpdate() {
    if (!htmlVideoRef.current) return;
    const sec = Math.max(0, Math.floor(htmlVideoRef.current.currentTime));
    latestVideoSecondsRef.current = sec;
    setTrackedVideoSeconds(sec);
  }

  function handleHtmlVideoPlay() {
    if (htmlVideoRef.current) {
      htmlVideoRef.current.playbackRate = playbackRate;
    }
    setVideoPlaybackState('playing');
  }

  function handleHtmlVideoPause() {
    if (!htmlVideoRef.current) return;
    applyPauseTracking(htmlVideoRef.current.currentTime);
  }

  function getLivePlaybackSeconds(): number | null {
    if (videoSource?.kind === 'video' && htmlVideoRef.current) {
      return Math.max(0, Math.floor(htmlVideoRef.current.currentTime));
    }
    return trackedVideoSeconds ?? latestVideoSecondsRef.current;
  }

  function handleMarkCurrentTimestamp() {
    const liveSec = getLivePlaybackSeconds();
    if (liveSec === null) return;
    const formatted = formatSecondsToTimestamp(liveSec);
    setDraftTime(formatted);
    setTimestampFormError(null);
    if (workspaceTab !== 'video' && isDesktop && dockPlayer) {
      setRailTab('video');
    } else {
      setWorkspaceTab('video');
    }
    window.setTimeout(() => {
      behaviorInputRef.current?.focus();
    }, 30);
  }

  function handleQuickMarkTimestamp() {
    const liveSec = getLivePlaybackSeconds();
    const formatted =
      liveSec !== null
        ? formatSecondsToTimestamp(liveSec)
        : stripControlChars(draftTime).trim().slice(0, FIELD_LIMITS.timestampTimeMax);
    if (!formatted || parseTimestampToSeconds(formatted) === null) {
      setTimestampFormError('Play or pause the video first to mark a timestamp.');
      return;
    }
    if (adminVideo.timestamps.length >= FIELD_LIMITS.videoTimestampsMaxCount) {
      setTimestampFormError(`Max ${FIELD_LIMITS.videoTimestampsMaxCount} timestamps per session.`);
      return;
    }

    const behavior =
      stripControlChars(draftBehavior).trim().slice(0, FIELD_LIMITS.timestampLabelMax) ||
      `Clip at ${formatted}`;
    const comment = stripControlChars(draftComment, true)
      .trim()
      .slice(0, FIELD_LIMITS.timestampNoteMax);
    const triadPoints = sanitizeTriadPoints(draftTriadPoints);
    const newId = createTimestampId();

    setCardSaveStatus(null);
    setAdminVideo((prev) => {
      pushHistorySnapshot(stateRef.current, prev);
      return withSyncedVideoSession({
        ...prev,
        timestamps: sortToolTimestamps([
          ...prev.timestamps,
          {
            id: newId,
            time: formatted,
            triadPoints,
            behavior,
            comment,
          },
        ]),
      });
    });
    setActiveClipId(newId);
    setDraftBehavior('');
    setDraftComment('');
    setDraftTriadPoints([]);
    setEditingTimestampId(null);
    setTimestampFormError(null);
  }

  function handleCaptureVideoTime() {
    handleMarkCurrentTimestamp();
  }

  function seekInlineVideoToSeconds(seconds: number) {
    setShowPlayer(true);
    latestVideoSecondsRef.current = seconds;
    setTrackedVideoSeconds(seconds);
    setVideoPlaybackState('playing');

    if (videoSource?.kind === 'video') {
      if (htmlVideoRef.current && showPlayer) {
        htmlVideoRef.current.currentTime = seconds;
        void htmlVideoRef.current.play().catch(() => {
          // Ignore autoplay restrictions
        });
      } else {
        pendingSeekSecondsRef.current = seconds;
      }
    } else if (
      videoSource?.kind === 'iframe' &&
      iframeRef.current?.contentWindow &&
      showPlayer
    ) {
      if (videoSource.provider === 'YouTube') {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'seekTo', args: [seconds, true] }),
          '*',
        );
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          '*',
        );
      } else if (videoSource.provider === 'Vimeo') {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ method: 'setCurrentTime', value: seconds }),
          '*',
        );
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ method: 'play' }),
          '*',
        );
      } else {
        setActiveStartSeconds(seconds);
        setPlayerJumpNonce((prev) => prev + 1);
      }
    } else {
      setActiveStartSeconds(seconds);
      setPlayerJumpNonce((prev) => prev + 1);
    }

    if (workspaceTab !== 'video' && isDesktop && dockPlayer) {
      setRailTab('video');
    } else {
      setWorkspaceTab('video');
    }
  }

  function togglePlayPauseInlineVideo() {
    if (!videoSource || videoSource.kind === 'external' || !showPlayer) return;
    if (videoSource.kind === 'video' && htmlVideoRef.current) {
      if (htmlVideoRef.current.paused) {
        void htmlVideoRef.current.play().catch(() => {
          // Ignore autoplay restrictions
        });
        setVideoPlaybackState('playing');
      } else {
        htmlVideoRef.current.pause();
        setVideoPlaybackState('paused');
      }
      return;
    }
    if (videoSource.kind === 'iframe' && iframeRef.current?.contentWindow) {
      const shouldPlay = videoPlaybackState !== 'playing';
      if (videoSource.provider === 'YouTube') {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func: shouldPlay ? 'playVideo' : 'pauseVideo',
            args: [],
          }),
          '*',
        );
        setVideoPlaybackState(shouldPlay ? 'playing' : 'paused');
      } else if (videoSource.provider === 'Vimeo') {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ method: shouldPlay ? 'play' : 'pause' }),
          '*',
        );
        setVideoPlaybackState(shouldPlay ? 'playing' : 'paused');
      }
    }
  }

  function seekRelativeSeconds(delta: number) {
    if (!videoSource || videoSource.kind === 'external' || !showPlayer) return;
    const base =
      videoSource.kind === 'video' && htmlVideoRef.current
        ? htmlVideoRef.current.currentTime
        : (getLivePlaybackSeconds() ?? trackedVideoSeconds ?? activeStartSeconds ?? 0);
    const maxDur =
      videoSource.kind === 'video' &&
      htmlVideoRef.current &&
      Number.isFinite(htmlVideoRef.current.duration)
        ? htmlVideoRef.current.duration
        : Number.POSITIVE_INFINITY;
    const target = Math.max(0, Math.min(maxDur, Math.floor(base + delta)));
    latestVideoSecondsRef.current = target;
    setTrackedVideoSeconds(target);

    if (videoSource.kind === 'video' && htmlVideoRef.current) {
      htmlVideoRef.current.currentTime = target;
      return;
    }
    if (videoSource.kind === 'iframe' && iframeRef.current?.contentWindow) {
      if (videoSource.provider === 'YouTube') {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'seekTo', args: [target, true] }),
          '*',
        );
        return;
      }
      if (videoSource.provider === 'Vimeo') {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ method: 'setCurrentTime', value: target }),
          '*',
        );
        return;
      }
    }
    setActiveStartSeconds(target);
    setPlayerJumpNonce((prev) => prev + 1);
  }

  function setInlinePlaybackRate(rate: 0.75 | 1 | 1.25 | 1.5 | 2) {
    setPlaybackRate(rate);
    if (videoSource?.kind === 'video' && htmlVideoRef.current) {
      htmlVideoRef.current.playbackRate = rate;
      return;
    }
    if (videoSource?.kind === 'iframe' && iframeRef.current?.contentWindow) {
      if (videoSource.provider === 'YouTube') {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [rate] }),
          '*',
        );
      } else if (videoSource.provider === 'Vimeo') {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ method: 'setPlaybackRate', value: rate }),
          '*',
        );
      }
    }
  }

  function handleStepClip(direction: -1 | 1) {
    const ordered = sortToolTimestamps(adminVideo.timestamps);
    if (ordered.length === 0) return;
    let currentIdx = effectiveActiveClipId
      ? ordered.findIndex((item) => item.id === effectiveActiveClipId)
      : -1;
    if (currentIdx === -1 && trackedVideoSeconds !== null) {
      if (direction > 0) {
        currentIdx = ordered.findIndex((item) => {
          const sec = parseTimestampToSeconds(item.time);
          return sec !== null && sec > trackedVideoSeconds + 1;
        });
        if (currentIdx !== -1) {
          handleJumpToTimestamp(ordered[currentIdx]);
          return;
        }
        handleJumpToTimestamp(ordered[0]);
        return;
      }
      for (let i = ordered.length - 1; i >= 0; i -= 1) {
        const sec = parseTimestampToSeconds(ordered[i].time);
        if (sec !== null && sec < trackedVideoSeconds - 1) {
          handleJumpToTimestamp(ordered[i]);
          return;
        }
      }
      handleJumpToTimestamp(ordered[ordered.length - 1]);
      return;
    }
    const targetIdx =
      currentIdx === -1
        ? direction > 0
          ? 0
          : ordered.length - 1
        : Math.max(0, Math.min(ordered.length - 1, currentIdx + direction));
    handleJumpToTimestamp(ordered[targetIdx]);
  }

  function handleJumpToTimestamp(clip: ToolTimestampComment) {
    const seconds = parseTimestampToSeconds(clip.time);
    if (seconds === null) return;
    setActiveClipId(clip.id);
    seekInlineVideoToSeconds(seconds);
  }

  function handleJumpToSeconds(seconds: number) {
    if (!Number.isFinite(seconds) || seconds < 0) return;
    seekInlineVideoToSeconds(Math.floor(seconds));
  }

  function handleInsertTranscriptQuote(time: string, quoteText: string) {
    const cleanTime = stripControlChars(time).trim().slice(0, FIELD_LIMITS.timestampTimeMax);
    const cleanQuote = stripControlChars(quoteText, true).trim();
    if (!cleanQuote) return;

    if (cleanTime) {
      setDraftTime(cleanTime);
    }
    setTimestampFormError(null);
    setDraftComment((prev) => {
      const quoted = `"${cleanQuote}"`;
      const trimmedPrev = prev.trim();
      const next = trimmedPrev ? `${trimmedPrev}\n${quoted}` : quoted;
      return next.slice(0, FIELD_LIMITS.timestampNoteMax);
    });
    if (!draftBehavior.trim()) {
      setDraftBehavior(cleanQuote.slice(0, FIELD_LIMITS.timestampLabelMax));
    }

    if (workspaceTab !== 'video' && isDesktop && dockPlayer) {
      setRailTab('video');
    } else {
      setWorkspaceTab('video');
    }
  }

  function resetTimestampComposer() {
    setDraftTime('');
    setDraftTriadPoints([]);
    setDraftBehavior('');
    setDraftComment('');
    setEditingTimestampId(null);
    setTimestampFormError(null);
  }

  function handleSaveTimestamp(e: FormEvent) {
    e.preventDefault();
    const time = stripControlChars(draftTime).trim().slice(0, FIELD_LIMITS.timestampTimeMax);
    const comment = stripControlChars(draftComment, true)
      .trim()
      .slice(0, FIELD_LIMITS.timestampNoteMax);
    const rawBehavior = stripControlChars(draftBehavior)
      .trim()
      .slice(0, FIELD_LIMITS.timestampLabelMax);
    const behavior =
      rawBehavior ||
      (comment
        ? comment.split(/\r?\n/)[0].trim().slice(0, FIELD_LIMITS.timestampLabelMax)
        : '');
    const triadPoints = sanitizeTriadPoints(draftTriadPoints);

    if (!time) {
      setTimestampFormError('Enter a timestamp (e.g. 02:15 or 1:04:30).');
      return;
    }
    if (parseTimestampToSeconds(time) === null) {
      setTimestampFormError('Use MM:SS or HH:MM:SS format (e.g. 04:15).');
      return;
    }
    if (!behavior && !comment) {
      setTimestampFormError('Write an observation or reasoning note for this clip.');
      return;
    }
    if (
      !editingTimestampId &&
      adminVideo.timestamps.length >= FIELD_LIMITS.videoTimestampsMaxCount
    ) {
      setTimestampFormError(`Max ${FIELD_LIMITS.videoTimestampsMaxCount} timestamps per session.`);
      return;
    }

    setCardSaveStatus(null);
    setAdminVideo((prev) => {
      pushHistorySnapshot(stateRef.current, prev);
      const nextTimestamps = editingTimestampId
        ? sortToolTimestamps(
            prev.timestamps.map((item) =>
              item.id === editingTimestampId
                ? { ...item, time, triadPoints, behavior, comment }
                : item,
            ),
          )
        : sortToolTimestamps([
            ...prev.timestamps,
            {
              id: createTimestampId(),
              time,
              triadPoints,
              behavior,
              comment,
            },
          ]);
      return withSyncedVideoSession({
        ...prev,
        timestamps: nextTimestamps,
      });
    });
    resetTimestampComposer();
  }

  function handleStartEditTimestamp(clip: ToolTimestampComment) {
    setEditingTimestampId(clip.id);
    setDraftTime(clip.time);
    setDraftTriadPoints(clip.triadPoints ?? []);
    setDraftBehavior(clip.behavior);
    setDraftComment(clip.comment);
    setTimestampFormError(null);
    if (workspaceTab !== 'video' && isDesktop && dockPlayer) {
      setRailTab('video');
    } else {
      setWorkspaceTab('video');
    }
  }

  function handleDeleteTimestamp(id: string) {
    setCardSaveStatus(null);
    setAdminVideo((prev) => {
      pushHistorySnapshot(stateRef.current, prev);
      return withSyncedVideoSession({
        ...prev,
        timestamps: prev.timestamps.filter((item) => item.id !== id),
      });
    });
    if (editingTimestampId === id) {
      resetTimestampComposer();
    }
    if (activeClipId === id) {
      setActiveClipId(null);
    }
  }

  function requestClearVideoSession() {
    // Sync the current video session first so starting a new video link never loses prior edits.
    handleClearVideoSession();
  }

  function handleClearVideoSession() {
    setAdminVideo((prev) => {
      const syncedPrev = withSyncedVideoSession(prev);
      return {
        ...DEFAULT_ADMIN_VIDEO_STATE,
        targetEntryId: syncedPrev.targetEntryId,
        sessionsByKey: syncedPrev.sessionsByKey,
      };
    });
    resetTimestampComposer();
    setActiveClipId(null);
    setActiveStartSeconds(null);
    setTrackedVideoSeconds(null);
    setVideoPlaybackState('idle');
    latestVideoSecondsRef.current = null;
    pendingSeekSecondsRef.current = null;
    setSharedVideoRestricted(false);
    setCardSaveStatus(null);
  }

  function buildSummaryText(): string {
    const lines: string[] = [];
    const subjectText = state.subject.trim() || selectedTargetEntry?.name || '';
    if (subjectText) lines.push(`Subject: ${subjectText}`);
    if (adminUserName?.trim()) lines.push(`Editor: ${adminUserName.trim()}`);
    lines.push(`Status: ${state.profileVisibility === 'public' ? 'Public' : 'Admin Only'}`);
    if (adminVideo.videoTitle.trim()) lines.push(`Video File: ${adminVideo.videoTitle.trim()}`);
    if (safeVideoHref) lines.push(`Video: ${safeVideoHref}`);

    lines.push('');
    lines.push('Final Result:');
    lines.push(
      `Core: ${plainReadout.finalCoreLabel}${
        plainReadout.finalCoreSubtitle ? ` (${plainReadout.finalCoreSubtitle})` : ''
      }`,
    );
    if (plainReadout.trifixStemLabel !== 'Unset' || plainReadout.trifixBreakdown) {
      const trifixText = plainReadout.trifixBreakdown || plainReadout.trifixStemLabel;
      lines.push(`Trifix: ${trifixText}`);
    }
    if (plainReadout.instinctSummary !== 'Unset') {
      lines.push(`Instincts: ${plainReadout.instinctSummary}`);
    }

    if (wingsOfMovementLines.length > 0) {
      lines.push('');
      lines.push('Wings of Movement (WoM):');
      for (const womLine of wingsOfMovementLines) {
        lines.push(womLine);
      }
    }
    if (fixationStepsDisplay) {
      lines.push('');
      lines.push(`Fixation Steps:\n${fixationStepsDisplay}`);
    }

    if (observationTallySummary.totalCount > 0) {
      lines.push('');
      lines.push(`Observation Tallies (${observationTallySummary.totalCount} total):`);
      if (observationTallySummary.instincts.length > 0) {
        lines.push(
          `- Instincts: ${observationTallySummary.instincts.map((i) => `${i.label} ×${i.count}`).join(' · ')}`,
        );
      }
      if (observationTallySummary.instinctStacking.length > 0) {
        lines.push(
          `- Instinct Stacking: ${observationTallySummary.instinctStacking.map((i) => `${i.label} ×${i.count}`).join(' · ')}`,
        );
      }
      if (observationTallySummary.wom.length > 0) {
        lines.push(
          `- Wings of Movement (WoM): ${observationTallySummary.wom.map((i) => `${i.label} ×${i.count}`).join(' · ')}`,
        );
      }
      if (observationTallySummary.fixationSteps.length > 0) {
        lines.push(
          `- Fixation Steps: ${observationTallySummary.fixationSteps.map((i) => `${i.label} ×${i.count}`).join(' · ')}`,
        );
      }
    }

    if (triadTallies.length > 0) {
      lines.push('');
      lines.push('Triad Tallies:');
      for (const item of triadTallies) {
        const typeSuffix = item.comboMeta ? ` (Type ${item.comboMeta.typeCode})` : '';
        lines.push(`- ${item.tag}: ${item.totalCount}${typeSuffix}`);
      }
    }

    if (adminVideo.timestamps.length > 0) {
      lines.push('');
      lines.push(`Timestamped Clips (${adminVideo.timestamps.length}):`);
      for (const clip of adminVideo.timestamps) {
        const triadTag =
          clip.triadPoints.length > 0 ? ` [${clip.triadPoints.join(', ')}]` : '';
        const commentPart = clip.comment.trim() ? `\n  Note: ${clip.comment.trim()}` : '';
        lines.push(`- [${clip.time}]${triadTag} ${clip.behavior}${commentPart}`);
      }
    }

    return lines.join('\n').replace(/\u2014/g, '-');
  }

  async function handleCopySummary() {
    const ok = await copyTextToClipboard(buildSummaryText());
    if (ok) {
      setCopied(true);
      setSessionStatus({ type: 'success', text: 'Copied formatted summary to clipboard.' });
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      setSessionStatus({ type: 'error', text: 'Clipboard unavailable in this browser context.' });
    }
  }

  function buildCurrentSessionExport() {
    return buildTypingSessionExport({
      state,
      adminVideo,
      coreLabel: plainReadout.finalCoreLabel,
      trifixDisplay,
      wingsOfMovementDisplay,
      fixationStepsDisplay,
      tallies: triadTallies,
    });
  }

  function handleExportSessionJson() {
    try {
      const payload = buildCurrentSessionExport();
      const filename = downloadTypingSessionJson(payload);
      markBaseline(state, adminVideo);
      setSessionStatus({ type: 'success', text: `Exported session draft (${filename}).` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not export session.';
      setSessionStatus({ type: 'error', text: msg });
    }
  }

  function applyImportedSession(data: ParsedTypingSession, bannerPrefix?: string) {
    setState(data.state);
    setAdminVideo(data.adminVideo);
    setSharedVideoRestricted(data.videoRestricted);
    setHistoryPast([]);
    setHistoryFuture([]);
    setActiveClipId(null);
    setActiveStartSeconds(null);
    setTrackedVideoSeconds(null);
    setProfileSaveMode(data.adminVideo.targetEntryId ? 'update' : 'new');
    markBaseline(data.state, data.adminVideo);
    setCardSaveStatus(null);
    const details = [
      data.clipCount > 0 ? `${data.clipCount} clips` : '',
      data.hasWom ? 'WoM' : '',
      data.hasFixationSteps ? 'Steps' : '',
      data.videoRestricted ? 'Admin-only video hidden' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    setSessionStatus({
      type: 'success',
      text: `${bannerPrefix ?? 'Imported session draft'}${details ? ` (${details})` : ''}.`,
    });
  }

  function handleImportSessionJson(rawText: string) {
    try {
      const parsed = parseTypingSessionJson(rawText);
      if (isDirty) {
        setPendingUnsavedAction({ kind: 'import-session', data: parsed });
        return;
      }
      applyImportedSession(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not parse session JSON file.';
      setSessionStatus({ type: 'error', text: msg });
    }
  }

  function handleLoadSharedSessionJson(
    rawJson: string,
    meta: { title: string; createdByName: string },
  ) {
    try {
      const parsed = parseTypingSessionJson(rawJson);
      if (isDirty) {
        setPendingUnsavedAction({ kind: 'import-session', data: parsed });
        return;
      }
      const prefix = `Loaded shared session "${meta.title}" from ${meta.createdByName}`;
      applyImportedSession(parsed, prefix);
      if (parsed.adminVideo.videoUrl || parsed.adminVideo.timestamps.length > 0) {
        setWorkbenchMode('editor');
        setWorkspaceTab('video');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not load shared session.';
      setSessionStatus({ type: 'error', text: msg });
    }
  }

  const loadedShareIdRef = useRef<string | null>(null);
  useEffect(() => {
    let shareId = '';
    try {
      const params = new URLSearchParams(window.location.search);
      shareId = (params.get('toolShare') || '').trim();
    } catch {
      return;
    }
    if (!shareId || !/^[A-Za-z0-9_-]{12,48}$/.test(shareId)) return;
    if (loadedShareIdRef.current === shareId) return;
    loadedShareIdRef.current = shareId;

    const loadSeqAtStart = profileLoadSeqRef.current;
    let cancelled = false;
    fetchSharedSessionById(shareId)
      .then((record) => {
        if (cancelled || profileLoadSeqRef.current !== loadSeqAtStart) return;
        handleLoadSharedSessionJson(record.sessionJson, {
          title: record.title,
          createdByName: record.createdByName,
        });
      })
      .catch((err) => {
        if (cancelled || profileLoadSeqRef.current !== loadSeqAtStart) return;
        setSessionStatus({
          type: 'error',
          text: err instanceof Error ? err.message : 'Shared session link could not be loaded.',
        });
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function confirmPendingUnsavedAction() {
    const action = pendingUnsavedAction;
    setPendingUnsavedAction(null);
    if (!action) return;
    if (action.kind === 'load-entry') {
      loadEntryIntoTool(action.entry);
    } else if (action.kind === 'select-entry') {
      handleSelectTargetEntry(action.entryId, true);
    } else if (action.kind === 'clear-video') {
      handleClearVideoSession();
    } else if (action.kind === 'import-session') {
      applyImportedSession(action.data);
    } else if (action.kind === 'reset') {
      handleResetConfirmed();
    }
  }

  function cancelPendingUnsavedAction() {
    setPendingUnsavedAction(null);
  }

  function handleSendToEntry() {
    const publicRequestNotes =
      !canEdit && (hasAnySelection || adminVideo.timestamps.length > 0)
        ? buildSummaryText().slice(0, FIELD_LIMITS.notesMax)
        : state.notes.trim();

    onUseForEntry({
      name: selectedTargetEntry?.name ?? state.subject.trim(),
      subtitle: selectedTargetEntry?.subtitle ?? '',
      category: selectedTargetEntry?.category ?? 'Public Figure',
      imageUrl: selectedTargetEntry?.imageUrl ?? '',
      core: activeCoreForSummary,
      wing: state.core ? state.wing : '',
      trifix: includeTrifix
        ? buildTrifixCode(
            activeCoreForSummary,
            state.gutFix,
            state.heartFix,
            state.headFix,
            state.trifixOrder,
          )
        : '',
      trifixWings:
        includeTrifix && hasAnyFixWing
          ? buildTrifixDisplay(
              activeCoreForSummary,
              state.gutFix,
              state.gutWing,
              state.heartFix,
              state.heartWing,
              state.headFix,
              state.headWing,
              state.trifixOrder,
            )
          : '',
      instincts: state.instincts || 'sp/so',
      expandedInstincts: '',
      wingsOfMovement: wingsOfMovementDisplay,
      fixationSteps: fixationStepsDisplay,
      typingVideoUrl: safeVideoHref ?? '',
      videoTimestamps: buildExportableVideoTimestamps(),
      videoVisibility: sanitizeContentVisibility(adminVideo.videoVisibility, 'admin_only'),
      coreEvidence: state.coreEvidence.trim(),
      trifixEvidence: state.trifixEvidence.trim(),
      subtypeNotes: state.subtypeNotes.trim(),
      sourceCredit: '',
      notes: publicRequestNotes,
      visibility: contentVisibilityToEntryVisibility(
        sanitizeContentVisibility(state.profileVisibility, 'admin_only'),
      ),
      verificationStatus: selectedTargetEntry?.verificationStatus ?? '',
    });
  }

  const plainReadout = useMemo(
    () =>
      buildPlainLanguageReadout({
        state,
        matchByType,
        exactCoreMatches,
        totalSelectionsCount,
        trifixDisplay,
        hasAnyFixWing,
        hasAnyInstinctSelection,
        compartmentalizedInstinct: compartmentalizedInstinct || null,
        wingsOfMovementLines,
        fixationSteps: fixationStepsDisplay,
      }),
    [
      state,
      matchByType,
      exactCoreMatches,
      totalSelectionsCount,
      trifixDisplay,
      hasAnyFixWing,
      hasAnyInstinctSelection,
      compartmentalizedInstinct,
      wingsOfMovementLines,
      fixationStepsDisplay,
    ],
  );

  function buildVideoReportInput() {
    return {
      subject: state.subject.trim() || selectedTargetEntry?.name || 'Untitled Typing Study',
      videoTitle: adminVideo.videoTitle.trim(),
      videoUrl: safeVideoHref ?? adminVideo.videoUrl.trim(),
      videoNotes: adminVideo.videoNotes.trim(),
      readout: plainReadout,
      tallies: triadTallies.map((item) => ({
        tag: item.tag,
        clipCount: item.clipCount,
        manualDelta: item.manualDelta,
        totalCount: item.totalCount,
        centerHint: item.comboMeta?.center,
        typeHint: item.comboMeta?.typeCode,
      })),
      clips: adminVideo.timestamps.map((clip) => ({
        time: clip.time,
        behavior: clip.behavior,
        triadPoints: clip.triadPoints,
        comment: clip.comment,
      })),
      generalNotes: state.notes.trim(),
      authorName: adminUserName?.trim() || undefined,
      visibilityLabel: state.profileVisibility === 'public' ? 'Public' : 'Admin Only',
      observationTallies: observationTallySummary,
    };
  }

  const pngVideoReport: ToolPngVideoSummary | undefined = useMemo(() => {
    const hasMeta =
      Boolean(adminUserName?.trim()) ||
      Boolean(adminVideo.videoTitle.trim()) ||
      Boolean(safeVideoHref ?? adminVideo.videoUrl.trim());
    if (
      !hasMeta &&
      triadTallies.length === 0 &&
      adminVideo.timestamps.length === 0 &&
      observationTallySummary.totalCount === 0
    ) {
      return undefined;
    }
    return {
      authorName: adminUserName?.trim() || undefined,
      visibilityLabel: state.profileVisibility === 'public' ? 'Public' : 'Admin Only',
      videoTitle: adminVideo.videoTitle.trim(),
      videoUrl: safeVideoHref ?? adminVideo.videoUrl.trim(),
      tallies: triadTallies.map((item) => ({
        tag: item.tag,
        totalCount: item.totalCount,
        typeCode: item.comboMeta?.typeCode,
      })),
      observationTallies: observationTallySummary,
      clips: adminVideo.timestamps.map((clip) => ({
        time: clip.time,
        behavior: clip.behavior,
        triadPoints: clip.triadPoints,
        comment: clip.comment,
      })),
    };
  }, [
    adminUserName,
    state.profileVisibility,
    triadTallies,
    observationTallySummary,
    adminVideo.timestamps,
    adminVideo.videoTitle,
    adminVideo.videoUrl,
    safeVideoHref,
  ]);

  function handleDownloadPng() {
    const theme = resolveActivePaperTheme();
    downloadToolSummaryPng(state.subject, plainReadout, {
      theme,
      videoReport: pngVideoReport,
    });
  }

  async function handleExportDocx() {
    if (exportingDocx) return;
    setExportingDocx(true);
    try {
      await exportVideoReportDocx(buildVideoReportInput());
    } finally {
      setExportingDocx(false);
    }
  }

  function handleExportPdf() {
    exportVideoReportPdf(buildVideoReportInput());
  }

  function handleResetConfirmed() {
    setState(DEFAULT_STATE);
    setHistoryPast([]);
    setHistoryFuture([]);
    setAdminVideo(DEFAULT_ADMIN_VIDEO_STATE);
    setSharedVideoRestricted(false);
    setProfileSaveMode('new');
    markBaseline(DEFAULT_STATE, DEFAULT_ADMIN_VIDEO_STATE);
    resetTimestampComposer();
    setCardSaveStatus(null);
    setSessionStatus(null);
    setActiveClipId(null);
    setActiveStartSeconds(null);
    setConfirmReset(false);
  }

  return {
    state,
    setState,
    adminVideo,
    workbenchMode,
    setWorkbenchMode,
    isEditorMode,
    profileSaveMode,
    setProfileSaveMode: handleSetProfileSaveMode,
    canUndo: historyPast.length > 0,
    canRedo: historyFuture.length > 0,
    undoCount: historyPast.length,
    redoCount: historyFuture.length,
    canUndoTriad: historyPast.length > 0,
    handleUndo,
    handleRedo,
    handleUndoTriad,
    isDirty,
    lastAutosavedAt,
    sessionStatus,
    setSessionStatus,
    pendingUnsavedAction,
    confirmPendingUnsavedAction,
    cancelPendingUnsavedAction,
    plainReadout,
    handleDownloadPng,
    handleExportDocx,
    handleExportPdf,
    exportingDocx,
    workspaceTab,
    setWorkspaceTab,
    railTab,
    setRailTab,
    showPlayer,
    setShowPlayer,
    dockPlayer,
    setDockPlayer,
    isDesktop,
    isDockedVideoActive,
    activeClipId: effectiveActiveClipId,
    syncedClipId,
    activeStartSeconds,
    playerJumpNonce,
    trackedVideoSeconds,
    videoPlaybackState,
    playbackRate,
    htmlVideoRef,
    iframeRef,
    behaviorInputRef,
    pendingSeekSecondsRef,
    activeClip,
    draftTime,
    setDraftTime,
    draftTriadPoints,
    setDraftTriadPoints,
    draftBehavior,
    setDraftBehavior,
    draftComment,
    setDraftComment,
    editingTimestampId,
    timestampFormError,
    setTimestampFormError,
    savingToCard,
    cardSaveStatus,
    togglingVisibility,
    sharedVideoRestricted,
    profileVisibility: state.profileVisibility ?? 'admin_only',
    setProfileVisibility,
    videoVisibility: adminVideo.videoVisibility ?? 'admin_only',
    setVideoVisibility,
    handleToggleActiveEntryVisibility,
    handleToggleActiveVideoVisibility,
    copied,
    confirmReset,
    setConfirmReset,
    totalSelectionsCount,
    matchByType,
    exactCoreMatches,
    hasAnyFixWing,
    activeTrifixOrder,
    orderedFixes,
    trifixDisplay,
    wingsOfMovementDisplay,
    wingsOfMovementLines,
    fixationStepsDisplay,
    validWings,
    headlineCore,
    hasAnyInstinctSelection,
    compartmentalizedInstinct,
    trimmedVideoUrl,
    safeVideoHref,
    videoUrlError,
    videoSource,
    canWatchInline,
    canSeekInline,
    timestampTriadCounts,
    triadTallies,
    hasManualTallies,
    observationTallies,
    observationTallySummary,
    hasObservationTallies,
    tallyCandidateTypes,
    sortedTargetEntries,
    selectedTargetEntry,
    activeSavedVideoNote,
    activeSavedVideoKey,
    savedVideoSessions,
    hasAnySelection,
    toggleCenterExpression,
    toggleCenterTriad,
    clearCentersSelections,
    clearSystemSelections,
    applyVideoEvidenceToTriads,
    handleAdjustManualTally,
    handleResetManualTallies,
    handleAdjustObservationTally,
    handleResetObservationTallies,
    handleResetAllTallies,
    handleLockTopObservationTallies,
    selectCore,
    setManualCore,
    setCoreWing,
    setCenterFix,
    setCenterFixWing,
    includeTrifix,
    setIncludeTrifix,
    setTrifixOrder,
    applyTrifixCode,
    setWomWing,
    clearWom,
    setFixationStep,
    clearFixationSteps,
    toggleInstinctRole,
    toggleInstinctStack,
    setManualInstinctStack,
    getSelectedToolTriadPoints,
    toggleDraftTriadPoint,
    handleVideoUrlChange,
    handleVideoTitleChange,
    handleVideoNotesChange,
    handleSwitchSavedVideoSession,
    handleSelectTargetEntry,
    handleLoadRecordIntoTool,
    loadEntryIntoTool,
    requestLoadEntry,
    handleSaveToCard,
    handleDeleteActiveVideoNoteFile,
    handleIframeLoad,
    handleHtmlVideoTimeUpdate,
    handleHtmlVideoPlay,
    handleHtmlVideoPause,
    togglePlayPauseInlineVideo,
    seekRelativeSeconds,
    setInlinePlaybackRate,
    handleStepClip,
    handleMarkCurrentTimestamp,
    handleQuickMarkTimestamp,
    handleCaptureVideoTime,
    handleJumpToTimestamp,
    handleJumpToSeconds,
    handleInsertTranscriptQuote,
    resetTimestampComposer,
    handleSaveTimestamp,
    handleStartEditTimestamp,
    handleDeleteTimestamp,
    handleClearVideoSession,
    requestClearVideoSession,
    pngVideoReport,
    buildCurrentSessionExport,
    handleCopySummary,
    handleExportSessionJson,
    handleImportSessionJson,
    handleLoadSharedSessionJson,
    handleSendToEntry,
    handleResetConfirmed,
  };
}
