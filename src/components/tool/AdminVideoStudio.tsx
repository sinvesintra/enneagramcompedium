import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Image as ImageIcon,
  Link2,
  Maximize2,
  Minus,
  PanelRight,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { type FormEvent, type MutableRefObject, useEffect, useMemo, useState } from 'react';
import {
  CORE_META,
  CORE_TYPES,
  CENTER_TRIAD_COMBOS,
  FIELD_LIMITS,
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  INSTINCTS,
  TRIAD_POINT_GROUPS,
  findCenterTriadCombo,
  formatCoreWing,
  formatSecondsToTimestamp,
  getShortVideoLinkLabel,
  getYouTubeWatchUrlAtTime,
  parseTimestampToSeconds,
  resolveVideoSource,
} from '../../lib/validation';
import {
  type CenterId,
  INSTINCT_CODES,
  INSTINCT_ROLES,
  INSTINCT_ROLE_LABEL,
  type InstinctCode,
  type InstinctRole,
  type InstinctRoleMap,
  TRIFIX_ORDER_PRESETS,
  type ToolTimestampComment,
  type TrifixCenterOrder,
  type VideoSessionEntry,
  getTrifixOrderKey,
} from '../../data/typingToolData';
import {
  FIXATION_STEP_CODES,
  FIXATION_STEP_META,
  MOVEMENT_LINES,
  type FixationStepCode,
  type FixationStepsByFixMap,
  type WomByFixMap,
  getValidWingsForPoint,
} from '../../lib/movementTheory';
import type { TriadTallyEntry } from '../../hooks/useTypingToolState';
import type { CoreType, InstinctStacking, WingType } from '../../types/enneagram';
import { VideoTranscriptPanel } from '../VideoTranscriptPanel';

type TagPickerTab = 'Heart' | 'Head' | 'Gut' | 'Base';

const TAG_PICKER_TABS: ReadonlyArray<{ id: TagPickerTab; label: string; shortLabel: string }> = [
  { id: 'Heart', label: 'Heart (2·3·4)', shortLabel: 'Heart' },
  { id: 'Head', label: 'Head (5·6·7)', shortLabel: 'Head' },
  { id: 'Gut', label: 'Gut (8·9·1)', shortLabel: 'Gut' },
  { id: 'Base', label: 'Base Cues', shortLabel: 'Base' },
];

const COMBO_SYSTEM_ORDER: ReadonlyArray<'Object-relations' | 'Hornevian' | 'Harmonic'> = [
  'Object-relations',
  'Hornevian',
  'Harmonic',
];

interface AdminVideoStudioProps {
  compact: boolean;
  hidePlayer?: boolean;
  videoUrl: string;
  videoTitle: string;
  videoNotes: string;
  isSavedVideoNote?: boolean;
  hasTargetEntry?: boolean;
  targetEntryName?: string | null;
  canEdit?: boolean;
  savingToCard?: boolean;
  cardSaveStatus?: { type: 'success' | 'error'; text: string } | null;
  trimmedVideoUrl: string;
  safeVideoHref: string | null;
  videoUrlError: string | null;
  videoSource: ReturnType<typeof resolveVideoSource> | null;
  canWatchInline: boolean;
  canSeekInline: boolean;
  showPlayer: boolean;
  isDesktop: boolean;
  dockPlayer: boolean;
  activeClip: ToolTimestampComment | null;
  activeClipId: string | null;
  activeStartSeconds: number | null;
  playerJumpNonce: number;
  trackedVideoSeconds: number | null;
  videoPlaybackState: 'idle' | 'playing' | 'paused';
  htmlVideoRef: MutableRefObject<HTMLVideoElement | null>;
  iframeRef: MutableRefObject<HTMLIFrameElement | null>;
  behaviorInputRef: MutableRefObject<HTMLInputElement | null>;
  pendingSeekSecondsRef: MutableRefObject<number | null>;
  timestamps: ToolTimestampComment[];
  savedVideoSessions: Array<{ key: string } & VideoSessionEntry>;
  triadTallies: TriadTallyEntry[];
  hasManualTallies: boolean;
  exportingDocx: boolean;
  draftTime: string;
  draftTriadPoints: string[];
  draftBehavior: string;
  draftComment: string;
  editingTimestampId: string | null;
  timestampFormError: string | null;
  manualCore: CoreType | '';
  manualWing: WingType;
  validWings: CoreType[];
  gutFix: CoreType;
  gutWing: WingType;
  heartFix: CoreType;
  heartWing: WingType;
  headFix: CoreType;
  headWing: WingType;
  trifixOrder: TrifixCenterOrder;
  isCustomTrifixOrder: boolean;
  trifixDisplay: string;
  womByFix?: WomByFixMap;
  fixationStepsByFix?: FixationStepsByFixMap;
  wingsOfMovementDisplay?: string;
  wingsOfMovementLines?: string[];
  fixationStepsDisplay?: string;
  instincts: InstinctStacking | '';
  instinctRoles: InstinctRoleMap;
  compartmentalizedInstinct: InstinctCode | null;
  onVideoUrlChange: (url: string) => void;
  onVideoTitleChange: (title: string) => void;
  onVideoNotesChange: (notes: string) => void;
  onDeleteVideoNoteFile?: () => void;
  onSwitchSavedVideoSession: (key: string) => void;
  onToggleShowPlayer: () => void;
  onToggleDockPlayer: () => void;
  onClearVideoSession: () => void;
  onIframeLoad: () => void;
  onHtmlVideoTimeUpdate: () => void;
  onHtmlVideoPlay: () => void;
  onHtmlVideoPause: () => void;
  onMarkCurrentTimestamp: () => void;
  onQuickMarkTimestamp: () => void;
  onCaptureVideoTime: () => void;
  onDraftTimeChange: (value: string) => void;
  onDraftBehaviorChange: (value: string) => void;
  onDraftCommentChange: (value: string) => void;
  onToggleDraftTriadPoint: (point: string) => void;
  onPullToolTriadPoints: () => void;
  onClearDraftTriadPoints: () => void;
  onAdjustManualTally: (tag: string, delta: 1 | -1) => void;
  onResetManualTallies: () => void;
  onSetManualCore: (core: CoreType | '') => void;
  onSetCoreWing: (wing: WingType) => void;
  onSetCenterFix: (center: 'Gut' | 'Heart' | 'Head', value: CoreType) => void;
  onSetCenterFixWing: (center: 'Gut' | 'Heart' | 'Head', wing: WingType) => void;
  onSetTrifixOrder: (order: TrifixCenterOrder | null) => void;
  onSetWomWing?: (fix: CoreType, slot: 'first' | 'second', wing: WingType) => void;
  onClearWom?: () => void;
  onSetFixationStep?: (fix: CoreType, slot: 'start' | 'end', step: FixationStepCode | '') => void;
  onClearFixationSteps?: () => void;
  onToggleInstinctRole: (code: InstinctCode, role: InstinctRole) => void;
  onSetManualInstinctStack: (stack: InstinctStacking | '') => void;
  onClearInstincts: () => void;
  onClearManualFinal: () => void;
  onExportDocx: () => void;
  onExportPdf: () => void;
  onDownloadPng: () => void;
  onSaveTimestamp: (e: FormEvent) => void;
  onCancelEditTimestamp: () => void;
  onJumpToTimestamp: (clip: ToolTimestampComment) => void;
  onJumpToSeconds?: (seconds: number) => void;
  onInsertTranscriptQuote?: (time: string, quoteText: string) => void;
  onStartEditTimestamp: (clip: ToolTimestampComment) => void;
  onDeleteTimestamp: (id: string) => void;
  onSaveToCard?: (mode: 'video' | 'full') => void;
  onSendToEntry?: () => void;
}

export function AdminVideoPlayerBox({
  videoSource,
  showPlayer,
  isDesktop,
  dockPlayer,
  activeClip,
  activeStartSeconds,
  playerJumpNonce,
  trackedVideoSeconds,
  videoPlaybackState,
  htmlVideoRef,
  iframeRef,
  pendingSeekSecondsRef,
  onToggleShowPlayer,
  onToggleDockPlayer,
  onIframeLoad,
  onHtmlVideoTimeUpdate,
  onHtmlVideoPlay,
  onHtmlVideoPause,
  onMarkCurrentTimestamp,
  onQuickMarkTimestamp,
}: Pick<
  AdminVideoStudioProps,
  | 'videoSource'
  | 'showPlayer'
  | 'isDesktop'
  | 'dockPlayer'
  | 'activeClip'
  | 'activeStartSeconds'
  | 'playerJumpNonce'
  | 'trackedVideoSeconds'
  | 'videoPlaybackState'
  | 'htmlVideoRef'
  | 'iframeRef'
  | 'pendingSeekSecondsRef'
  | 'onToggleShowPlayer'
  | 'onToggleDockPlayer'
  | 'onIframeLoad'
  | 'onHtmlVideoTimeUpdate'
  | 'onHtmlVideoPlay'
  | 'onHtmlVideoPause'
  | 'onMarkCurrentTimestamp'
  | 'onQuickMarkTimestamp'
>) {
  if (!videoSource || videoSource.kind === 'external' || !showPlayer) return null;

  const formattedTrackedTime =
    trackedVideoSeconds !== null ? formatSecondsToTimestamp(trackedVideoSeconds) : null;
  const supportsPauseTracking =
    videoSource.kind === 'video' ||
    videoSource.provider === 'YouTube' ||
    videoSource.provider === 'Vimeo';

  return (
    <div className="border-b border-[var(--border-line)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="px-3 py-1.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Play className="w-3 h-3 text-[var(--accent-text)] shrink-0" />
          <span className="font-medium text-[var(--text-primary)] truncate">
            {videoSource.provider}
          </span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {isDesktop && (
            <button
              type="button"
              onClick={onToggleDockPlayer}
              className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
            >
              {dockPlayer ? (
                <>
                  <Maximize2 className="w-3 h-3" />
                  Expand
                </>
              ) : (
                <>
                  <PanelRight className="w-3 h-3" />
                  Dock in rail
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleShowPlayer}
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
          >
            <EyeOff className="w-3 h-3" />
            Hide
          </button>
        </div>
      </div>

      <div className="aspect-video w-full bg-black overflow-hidden">
        {videoSource.kind === 'iframe' ? (
          <iframe
            ref={iframeRef}
            key={`${videoSource.provider}-${videoSource.id}-${activeStartSeconds ?? 'init'}-${playerJumpNonce}`}
            src={videoSource.embedUrl}
            onLoad={onIframeLoad}
            title="Typing analysis video"
            className="w-full h-full border-0"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            ref={htmlVideoRef}
            key={videoSource.src}
            src={videoSource.src}
            controls
            playsInline
            preload="metadata"
            onTimeUpdate={onHtmlVideoTimeUpdate}
            onPlay={onHtmlVideoPlay}
            onPause={onHtmlVideoPause}
            onLoadedMetadata={() => {
              if (pendingSeekSecondsRef.current !== null && htmlVideoRef.current) {
                htmlVideoRef.current.currentTime = pendingSeekSecondsRef.current;
                pendingSeekSecondsRef.current = null;
                void htmlVideoRef.current.play().catch(() => {
                  // Ignore autoplay restrictions
                });
              }
            }}
            className="w-full h-full object-contain"
          />
        )}
      </div>

      {supportsPauseTracking && (
        <div className="px-3 py-2 border-t border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
            {formattedTrackedTime ? (
              <>
                {videoPlaybackState === 'paused' ? 'Paused · ' : ''}
                <span className="text-[var(--accent-text)] font-medium">
                  {formattedTrackedTime}
                </span>
              </>
            ) : (
              'Play or pause video to track time'
            )}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onMarkCurrentTimestamp}
              disabled={!formattedTrackedTime}
              title="Set timestamp into note composer"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-3 h-3" />
              {formattedTrackedTime ? `Mark ${formattedTrackedTime}` : 'Mark'}
            </button>
            <button
              type="button"
              onClick={onQuickMarkTimestamp}
              disabled={!formattedTrackedTime}
              title="Save this timestamp directly to clips"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookmarkPlus className="w-3 h-3" />
              {formattedTrackedTime ? `Save ${formattedTrackedTime}` : 'Save'}
            </button>
          </div>
        </div>
      )}

      {activeClip && (
        <div className="px-3 py-2 border-t border-[var(--border-line)] bg-[var(--bg-section)] text-xs space-y-0.5">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums shrink-0">
              {activeClip.time}
            </span>
            <span className="text-[var(--text-primary)] break-words">{activeClip.behavior}</span>
          </div>
          {activeClip.triadPoints.length > 0 && (
            <p className="font-mono text-[10px] text-[var(--accent-text)] break-words">
              {activeClip.triadPoints.join(' · ')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminVideoStudio({
  compact,
  hidePlayer = false,
  videoUrl,
  videoTitle,
  videoNotes,
  isSavedVideoNote = false,
  hasTargetEntry = false,
  targetEntryName = null,
  canEdit = false,
  savingToCard = false,
  cardSaveStatus = null,
  trimmedVideoUrl,
  safeVideoHref,
  videoUrlError,
  videoSource,
  canWatchInline,
  canSeekInline,
  showPlayer,
  isDesktop,
  dockPlayer,
  activeClip,
  activeClipId,
  activeStartSeconds,
  playerJumpNonce,
  trackedVideoSeconds,
  videoPlaybackState,
  htmlVideoRef,
  iframeRef,
  behaviorInputRef,
  pendingSeekSecondsRef,
  timestamps,
  savedVideoSessions,
  triadTallies,
  hasManualTallies,
  exportingDocx,
  draftTime,
  draftTriadPoints,
  draftBehavior,
  draftComment,
  editingTimestampId,
  timestampFormError,
  manualCore,
  manualWing,
  validWings,
  gutFix,
  gutWing,
  heartFix,
  heartWing,
  headFix,
  headWing,
  trifixOrder,
  isCustomTrifixOrder,
  trifixDisplay,
  womByFix = {},
  fixationStepsByFix = {},
  wingsOfMovementDisplay = '',
  wingsOfMovementLines = [],
  fixationStepsDisplay = '',
  instincts,
  instinctRoles,
  compartmentalizedInstinct,
  onVideoUrlChange,
  onVideoTitleChange,
  onVideoNotesChange,
  onDeleteVideoNoteFile,
  onSwitchSavedVideoSession,
  onToggleShowPlayer,
  onToggleDockPlayer,
  onClearVideoSession,
  onIframeLoad,
  onHtmlVideoTimeUpdate,
  onHtmlVideoPlay,
  onHtmlVideoPause,
  onMarkCurrentTimestamp,
  onQuickMarkTimestamp,
  onCaptureVideoTime,
  onDraftTimeChange,
  onDraftBehaviorChange,
  onDraftCommentChange,
  onToggleDraftTriadPoint,
  onPullToolTriadPoints,
  onClearDraftTriadPoints,
  onAdjustManualTally,
  onResetManualTallies,
  onSetManualCore,
  onSetCoreWing,
  onSetCenterFix,
  onSetCenterFixWing,
  onSetTrifixOrder,
  onSetWomWing,
  onClearWom,
  onSetFixationStep,
  onClearFixationSteps,
  onToggleInstinctRole,
  onSetManualInstinctStack,
  onClearInstincts,
  onClearManualFinal,
  onExportDocx,
  onExportPdf,
  onDownloadPng,
  onSaveTimestamp,
  onCancelEditTimestamp,
  onJumpToTimestamp,
  onJumpToSeconds,
  onInsertTranscriptQuote,
  onStartEditTimestamp,
  onDeleteTimestamp,
  onSaveToCard,
  onSendToEntry,
}: AdminVideoStudioProps) {
  const [isSourceOpen, setIsSourceOpen] = useState(() => !trimmedVideoUrl);
  const [isTriadsOpen, setIsTriadsOpen] = useState(false);
  const [isInstinctsOpen, setIsInstinctsOpen] = useState(false);
  const [confirmDeleteFile, setConfirmDeleteFile] = useState(false);
  const [tagPickerTab, setTagPickerTab] = useState<TagPickerTab>('Heart');
  const [expandedClipIds, setExpandedClipIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setConfirmDeleteFile(false);
  }, [trimmedVideoUrl, isSavedVideoNote]);

  const tallyCountByTag = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of triadTallies) {
      map[item.tag] = item.totalCount;
    }
    return map;
  }, [triadTallies]);

  const totalTallyHits = useMemo(
    () => triadTallies.reduce((acc, item) => acc + item.totalCount, 0),
    [triadTallies],
  );

  const tabSelectionCounts = useMemo<Record<TagPickerTab, number>>(() => {
    const counts: Record<TagPickerTab, number> = { Heart: 0, Head: 0, Gut: 0, Base: 0 };
    for (const point of draftTriadPoints) {
      const combo = findCenterTriadCombo(point);
      if (combo) {
        counts[combo.center] += 1;
      } else {
        counts.Base += 1;
      }
    }
    return counts;
  }, [draftTriadPoints]);

  function toggleExpandClip(id: string) {
    setExpandedClipIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const formattedTrackedTime =
    trackedVideoSeconds !== null ? formatSecondsToTimestamp(trackedVideoSeconds) : null;
  const hasActiveContent = Boolean(
    trimmedVideoUrl ||
      videoTitle.trim() ||
      videoNotes.trim() ||
      timestamps.length > 0 ||
      triadTallies.length > 0,
  );
  const hasAnyManualFinal = Boolean(
    manualCore ||
      instincts ||
      gutWing ||
      heartWing ||
      headWing ||
      isCustomTrifixOrder ||
      (wingsOfMovementLines && wingsOfMovementLines.length > 0) ||
      Boolean(fixationStepsDisplay),
  );

  const orderedFixSlots = useMemo(() => {
    return trifixOrder.map((centerId) => {
      if (centerId === 'heart') return { center: 'Heart' as const, fix: heartFix, wing: heartWing };
      if (centerId === 'head') return { center: 'Head' as const, fix: headFix, wing: headWing };
      return { center: 'Gut' as const, fix: gutFix, wing: gutWing };
    });
  }, [trifixOrder, heartFix, heartWing, headFix, headWing, gutFix, gutWing]);
  const sourceDisplayLabel = safeVideoHref
    ? videoTitle.trim() || getShortVideoLinkLabel(safeVideoHref)
    : 'Add YouTube / video link';

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* 1. YouTube + Mark / Save & Collapsible Source */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-hidden">
        {!hidePlayer && videoSource && videoSource.kind !== 'external' && showPlayer && (
          <AdminVideoPlayerBox
            videoSource={videoSource}
            showPlayer={showPlayer}
            isDesktop={isDesktop}
            dockPlayer={dockPlayer}
            activeClip={activeClip}
            activeStartSeconds={activeStartSeconds}
            playerJumpNonce={playerJumpNonce}
            trackedVideoSeconds={trackedVideoSeconds}
            videoPlaybackState={videoPlaybackState}
            htmlVideoRef={htmlVideoRef}
            iframeRef={iframeRef}
            pendingSeekSecondsRef={pendingSeekSecondsRef}
            onToggleShowPlayer={onToggleShowPlayer}
            onToggleDockPlayer={onToggleDockPlayer}
            onIframeLoad={onIframeLoad}
            onHtmlVideoTimeUpdate={onHtmlVideoTimeUpdate}
            onHtmlVideoPlay={onHtmlVideoPlay}
            onHtmlVideoPause={onHtmlVideoPause}
            onMarkCurrentTimestamp={onMarkCurrentTimestamp}
            onQuickMarkTimestamp={onQuickMarkTimestamp}
          />
        )}

        {/* Quick Mark / Save bar when player is docked in rail */}
        {hidePlayer && canWatchInline && showPlayer && (
          <div className="px-3 py-2 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
              {formattedTrackedTime ? (
                <>
                  {videoPlaybackState === 'paused' ? 'Paused · ' : ''}
                  <span className="text-[var(--accent-text)] font-medium">
                    {formattedTrackedTime}
                  </span>
                </>
              ) : (
                'Player docked'
              )}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onMarkCurrentTimestamp}
                disabled={!formattedTrackedTime}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Clock className="w-3 h-3" />
                {formattedTrackedTime ? `Mark ${formattedTrackedTime}` : 'Mark'}
              </button>
              <button
                type="button"
                onClick={onQuickMarkTimestamp}
                disabled={!formattedTrackedTime}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookmarkPlus className="w-3 h-3" />
                {formattedTrackedTime ? `Save ${formattedTrackedTime}` : 'Save'}
              </button>
            </div>
          </div>
        )}

        {/* Minimal Source Toggle Row */}
        <div className="px-3 py-2 bg-[var(--bg-section)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsSourceOpen((prev) => !prev)}
            aria-expanded={isSourceOpen}
            className="min-w-0 flex-1 flex items-center gap-2 text-left text-xs text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
            <span className="font-medium shrink-0">Source</span>
            <span className="font-mono text-[11px] text-[var(--text-muted)] truncate">
              · {sourceDisplayLabel}
              {savedVideoSessions.length > 0 ? ` · ${savedVideoSessions.length} my files` : ''}
            </span>
            <span className="ml-auto text-[var(--text-muted)] shrink-0">
              {isSourceOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {canWatchInline && (
              <button
                type="button"
                onClick={onToggleShowPlayer}
                title={showPlayer ? 'Hide player' : 'Show player'}
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {showPlayer ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            )}
            {safeVideoHref && (
              <a
                href={safeVideoHref}
                target="_blank"
                rel="noopener noreferrer"
                title="Open video externally"
                className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Hidden Secondary Source / File-Picker Drawer */}
        {isSourceOpen && (
          <div className="p-3.5 border-t border-[var(--border-line)] bg-[var(--bg-surface)] space-y-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={compact ? 'tool-video-url-rail' : 'tool-video-url-main'}
                  className="text-[11px] font-medium text-[var(--text-muted)]"
                >
                  YouTube / Video URL
                </label>
                <div className="flex items-center gap-2.5">
                  {savedVideoSessions.length > 0 && (
                    <select
                      aria-label="Switch saved video note file"
                      value=""
                      onChange={(e) => {
                        if (e.target.value) onSwitchSavedVideoSession(e.target.value);
                      }}
                      className="max-w-[180px] px-2 py-0.5 text-[11px] bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                    >
                      <option value="">My files ({savedVideoSessions.length})...</option>
                      {savedVideoSessions.map((session) => {
                        const label =
                          session.videoTitle?.trim() ||
                          getShortVideoLinkLabel(session.videoUrl) ||
                          'Untitled';
                        return (
                          <option key={session.key} value={session.key}>
                            {label} ({session.timestamps.length})
                          </option>
                        );
                      })}
                    </select>
                  )}
                  {hasActiveContent && (
                    <button
                      type="button"
                      onClick={onClearVideoSession}
                      className="text-[11px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      New video
                    </button>
                  )}
                </div>
              </div>

              <input
                id={compact ? 'tool-video-url-rail' : 'tool-video-url-main'}
                type="url"
                maxLength={FIELD_LIMITS.urlMax}
                value={videoUrl}
                onChange={(e) => onVideoUrlChange(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              {videoUrlError && <p className="text-xs text-[var(--danger-text)]">{videoUrlError}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor={compact ? 'tool-video-title-rail' : 'tool-video-title-main'}
                    className="text-[11px] text-[var(--text-muted)]"
                  >
                    File title
                  </label>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {videoTitle.length}/{FIELD_LIMITS.videoNoteTitleMax}
                  </span>
                </div>
                <input
                  id={compact ? 'tool-video-title-rail' : 'tool-video-title-main'}
                  type="text"
                  maxLength={FIELD_LIMITS.videoNoteTitleMax}
                  value={videoTitle}
                  onChange={(e) => onVideoTitleChange(e.target.value)}
                  placeholder="e.g. Fresh Air interview (2024)"
                  className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor={compact ? 'tool-video-notes-rail' : 'tool-video-notes-main'}
                    className="text-[11px] text-[var(--text-muted)]"
                  >
                    File overview (optional)
                  </label>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {videoNotes.length}/{FIELD_LIMITS.videoNoteBodyMax}
                  </span>
                </div>
                <input
                  id={compact ? 'tool-video-notes-rail' : 'tool-video-notes-main'}
                  type="text"
                  maxLength={FIELD_LIMITS.videoNoteBodyMax}
                  value={videoNotes}
                  onChange={(e) => onVideoNotesChange(e.target.value)}
                  placeholder="Brief video context..."
                  className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            {isSavedVideoNote && onDeleteVideoNoteFile && hasTargetEntry && (
              <div className="pt-2 border-t border-[var(--border-line)] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--accent-text)]">
                  <Check className="w-3 h-3" />
                  Saved on card
                </span>
                <div className="flex items-center gap-1.5">
                  {confirmDeleteFile ? (
                    <>
                      <button
                        type="button"
                        disabled={savingToCard}
                        onClick={() => {
                          setConfirmDeleteFile(false);
                          onDeleteVideoNoteFile();
                        }}
                        className="px-2 py-0.5 font-mono text-[10px] border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteFile(false)}
                        className="px-2 py-0.5 font-mono text-[10px] border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={savingToCard}
                      onClick={() => setConfirmDeleteFile(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--danger-text)] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete file
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Collapsible Triads & Instincts */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] divide-y divide-[var(--border-line)]">
        {/* Collapsible Triad Tags */}
        <div>
          <button
            type="button"
            onClick={() => setIsTriadsOpen((prev) => !prev)}
            aria-expanded={isTriadsOpen}
            className="w-full px-3.5 py-2.5 bg-[var(--bg-section)] flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-bar)] transition-colors cursor-pointer"
          >
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-xs font-medium text-[var(--text-primary)]">Triad Tags</span>
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums truncate">
                {draftTriadPoints.length > 0
                  ? `${draftTriadPoints.length} selected`
                  : 'Optional'}
                {totalTallyHits > 0 ? ` · ${totalTallyHits} tallied` : ''}
              </span>
            </div>
            <span className="text-[var(--text-muted)] shrink-0">
              {isTriadsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {isTriadsOpen && (
            <div className="p-3.5 space-y-2.5 border-t border-[var(--border-line)]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-[var(--text-muted)]">
                  Select multiple triads for this clip
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onPullToolTriadPoints}
                    className="text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Pull from tool
                  </button>
                  {draftTriadPoints.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearDraftTriadPoints}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Clear ({draftTriadPoints.length})
                    </button>
                  )}
                </div>
              </div>

              {draftTriadPoints.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {draftTriadPoints.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onToggleDraftTriadPoint(tag)}
                      title={`Remove ${tag}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                    >
                      <span>{tag}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}

              <div className="border border-[var(--border-line)] bg-[var(--bg-section)]">
                <div
                  role="tablist"
                  aria-label="Triad tag groups"
                  className="grid grid-cols-4 border-b border-[var(--border-line)] bg-[var(--bg-surface)]"
                >
                  {TAG_PICKER_TABS.map((tab) => {
                    const isActive = tagPickerTab === tab.id;
                    const selCount = tabSelectionCounts[tab.id];
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setTagPickerTab(tab.id)}
                        className={`min-h-[36px] sm:min-h-0 px-1.5 py-1.5 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap truncate cursor-pointer ${
                          isActive
                            ? 'border-[var(--accent)] text-[var(--accent-text)] bg-[var(--bg-section)]'
                            : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span>{compact ? tab.shortLabel : tab.label}</span>
                        {selCount > 0 && (
                          <span className="ml-1 font-mono text-[10px] text-[var(--accent-text)] tabular-nums">
                            ({selCount})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="p-2 space-y-2">
                  {tagPickerTab === 'Base' ? (
                    TRIAD_POINT_GROUPS.map((group) => (
                      <div key={group.id} className="space-y-1">
                        <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                          {group.label}
                        </p>
                        <div className="grid grid-cols-3 gap-1">
                          {group.points.map((point) => {
                            const selected = draftTriadPoints.includes(point);
                            const count = tallyCountByTag[point] ?? 0;
                            return (
                              <button
                                key={point}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => onToggleDraftTriadPoint(point)}
                                className={`min-h-[38px] sm:min-h-0 px-1.5 py-1.5 sm:py-1 text-[11px] border flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                    : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                <span className="truncate">{point}</span>
                                {count > 0 && (
                                  <span
                                    className={`font-mono text-[10px] tabular-nums shrink-0 ${
                                      selected
                                        ? 'text-[var(--accent-fg)]/85'
                                        : 'text-[var(--accent-text)]'
                                    }`}
                                  >
                                    ×{count}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  ) : (
                    COMBO_SYSTEM_ORDER.map((sysName) => {
                      const combos = CENTER_TRIAD_COMBOS.filter(
                        (c) => c.center === tagPickerTab && c.triadSystem === sysName,
                      );
                      return (
                        <div key={sysName} className="space-y-1">
                          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                            {sysName}
                          </p>
                          <div className="grid grid-cols-3 gap-1">
                            {combos.map((combo) => {
                              const selected = draftTriadPoints.includes(combo.tag);
                              const count = tallyCountByTag[combo.tag] ?? 0;
                              return (
                                <button
                                  key={combo.tag}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() => onToggleDraftTriadPoint(combo.tag)}
                                  title={`${combo.tag} (Type ${combo.typeCode})`}
                                  className={`min-h-[38px] sm:min-h-0 px-1.5 py-1.5 sm:py-1 text-[11px] border flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                                    selected
                                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                      : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  <span className="truncate">
                                    {compact ? combo.triadLabel : combo.tag}
                                  </span>
                                  <span
                                    className={`font-mono text-[10px] tabular-nums shrink-0 ${
                                      selected
                                        ? 'text-[var(--accent-fg)]/85'
                                        : 'text-[var(--text-muted)]'
                                    }`}
                                  >
                                    {count > 0 ? `×${count}` : combo.typeCode}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {triadTallies.length > 0 && (
                <div className="pt-2 border-t border-[var(--border-line)] space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-[var(--text-muted)]">
                      Session tally ({totalTallyHits})
                    </span>
                    {hasManualTallies && (
                      <button
                        type="button"
                        onClick={onResetManualTallies}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset nudges
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px]">
                    {triadTallies.map((item) => (
                      <span key={item.tag} className="inline-flex items-center gap-1">
                        <span className="text-[var(--text-secondary)]">{item.tag}</span>
                        <span className="font-mono text-[var(--accent-text)] tabular-nums">
                          ×{item.totalCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustManualTally(item.tag, -1)}
                          disabled={item.manualDelta <= 0}
                          aria-label={`Decrement manual tally for ${item.tag}`}
                          className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustManualTally(item.tag, 1)}
                          aria-label={`Increment manual tally for ${item.tag}`}
                          className="p-0.5 text-[var(--accent-text)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Collapsible Instincts & Instinct Stacking */}
        <div>
          <button
            type="button"
            onClick={() => setIsInstinctsOpen((prev) => !prev)}
            aria-expanded={isInstinctsOpen}
            className="w-full px-3.5 py-2.5 bg-[var(--bg-section)] flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-bar)] transition-colors cursor-pointer"
          >
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Instincts &amp; Stacking
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                {instincts || 'Optional'}
                {compartmentalizedInstinct ? ` (${compartmentalizedInstinct} blind)` : ''}
              </span>
            </div>
            <span className="text-[var(--text-muted)] shrink-0">
              {isInstinctsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {isInstinctsOpen && (
            <div className="p-3.5 space-y-3 border-t border-[var(--border-line)]">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[var(--text-muted)]">
                  Assign instinct roles or pick a stacking
                </span>
                {(instincts || Object.keys(instinctRoles).length > 0) && (
                  <button
                    type="button"
                    onClick={onClearInstincts}
                    className="text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {INSTINCT_CODES.map((code) => {
                  const assigned = instinctRoles[code];
                  return (
                    <div
                      key={code}
                      className="border border-[var(--border-line)] bg-[var(--bg-section)] p-2 space-y-1.5"
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="font-mono text-xs font-medium text-[var(--accent-text)]">
                          {code.toUpperCase()}
                        </span>
                        {assigned && (
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {INSTINCT_ROLE_LABEL[assigned]}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        {INSTINCT_ROLES.map((role) => {
                          const selected = assigned === role.id;
                          return (
                            <button
                              key={role.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => onToggleInstinctRole(code, role.id)}
                              className={`w-full px-2 py-1 text-[11px] border text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                  : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {role.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Instinct Stacking
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {INSTINCTS.map((stack) => {
                    const selected = instincts === stack;
                    return (
                      <button
                        key={stack}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onSetManualInstinctStack(selected ? '' : stack)}
                        className={`min-h-[36px] sm:min-h-0 py-1.5 px-2 font-mono text-xs border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {stack}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Automatic Video / YouTube Transcript & Subtitle Search */}
      {trimmedVideoUrl && !videoUrlError && (
        <VideoTranscriptPanel
          videoUrl={trimmedVideoUrl}
          videoTitle={videoTitle}
          canEdit={canEdit}
          compact={compact}
          onJumpToTime={onJumpToSeconds}
          onInsertTranscriptQuote={onInsertTranscriptQuote}
        />
      )}

      {/* 3. Single Note Section (+ Expandable Saved Clips Below) */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="px-3.5 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-[var(--text-primary)]">
            {editingTimestampId ? 'Edit Clip Note' : 'Note & Timestamped Clips'}
          </h3>
          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {timestamps.length}/{FIELD_LIMITS.videoTimestampsMaxCount}
          </span>
        </div>

        <form onSubmit={onSaveTimestamp} className="p-3.5 space-y-2.5">
          <div className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-4 sm:col-span-3">
              <div className="flex items-center justify-between gap-1 mb-1">
                <label htmlFor="tool-ts-time" className="text-[11px] text-[var(--text-muted)]">
                  Time
                </label>
                {formattedTrackedTime && (
                  <button
                    type="button"
                    onClick={onCaptureVideoTime}
                    className="text-[10px] font-mono text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer tabular-nums"
                  >
                    {formattedTrackedTime}
                  </button>
                )}
              </div>
              <input
                id="tool-ts-time"
                type="text"
                maxLength={FIELD_LIMITS.timestampTimeMax}
                value={draftTime}
                onChange={(e) => onDraftTimeChange(e.target.value)}
                placeholder="04:15"
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none tabular-nums"
              />
            </div>

            <div className="col-span-8 sm:col-span-9">
              <label
                htmlFor="tool-ts-behavior"
                className="block text-[11px] text-[var(--text-muted)] mb-1"
              >
                Cue / headline (optional)
              </label>
              <input
                ref={behaviorInputRef}
                id="tool-ts-behavior"
                type="text"
                maxLength={FIELD_LIMITS.timestampLabelMax}
                value={draftBehavior}
                onChange={(e) => onDraftBehaviorChange(e.target.value)}
                placeholder="Short summary (auto-filled from note if blank)"
                className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor="tool-ts-comment" className="text-[11px] text-[var(--text-muted)]">
                Observation &amp; reasoning
              </label>
              <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {draftComment.length}/{FIELD_LIMITS.timestampNoteMax}
              </span>
            </div>
            <textarea
              id="tool-ts-comment"
              rows={compact ? 4 : 5}
              maxLength={FIELD_LIMITS.timestampNoteMax}
              value={draftComment}
              onChange={(e) => onDraftCommentChange(e.target.value)}
              placeholder="Write timestamped observations and why the clip fits your selected triads or instincts..."
              className="w-full px-2.5 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none resize-y leading-relaxed"
            />
          </div>

          {timestampFormError && (
            <p className="text-xs text-[var(--danger-text)]">{timestampFormError}</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-mono text-[10px] text-[var(--text-muted)] truncate">
              {draftTriadPoints.length > 0
                ? `${draftTriadPoints.length} triad${draftTriadPoints.length === 1 ? '' : 's'} attached`
                : 'Attach triads above if needed'}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {editingTimestampId && (
                <button
                  type="button"
                  onClick={onCancelEditTimestamp}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingTimestampId ? 'Save clip' : 'Add clip'}
              </button>
            </div>
          </div>
        </form>

        {timestamps.length > 0 && (
          <ul
            className={`divide-y divide-[var(--border-line)] border-t border-[var(--border-line)] ${
              compact ? 'max-h-72 overflow-y-auto' : ''
            }`}
          >
            {timestamps.map((clip) => {
              const seconds = parseTimestampToSeconds(clip.time);
              const isActive = activeClipId === clip.id;
              const jumpHref =
                safeVideoHref && seconds !== null
                  ? getYouTubeWatchUrlAtTime(videoUrl, seconds)
                  : safeVideoHref;
              const showSeparateNote =
                Boolean(clip.comment) && clip.comment.trim() !== clip.behavior.trim();
              const isLongComment =
                showSeparateNote &&
                (clip.comment.length > 180 || clip.comment.split('\n').length > 3);
              const isExpanded = Boolean(expandedClipIds[clip.id]);

              return (
                <li
                  key={clip.id}
                  className={`px-3.5 py-3 flex items-start justify-between gap-2.5 transition-colors ${
                    isActive ? 'bg-[var(--accent-soft)]' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-baseline gap-2">
                      {canSeekInline && seconds !== null ? (
                        <button
                          type="button"
                          onClick={() => onJumpToTimestamp(clip)}
                          title={`Jump video to ${clip.time}`}
                          className={`shrink-0 px-2 py-0.5 font-mono text-[11px] tabular-nums border transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                              : 'bg-[var(--bg-input)] text-[var(--accent-text)] border-[var(--accent-border)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]'
                          }`}
                        >
                          {clip.time}
                        </button>
                      ) : (
                        <span className="shrink-0 px-2 py-0.5 font-mono text-[11px] tabular-nums border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--accent-text)]">
                          {clip.time}
                        </span>
                      )}
                      <p className="text-xs font-medium text-[var(--text-primary)] leading-snug break-words">
                        {clip.behavior}
                      </p>
                    </div>

                    {clip.triadPoints.length > 0 && (
                      <p className="font-mono text-[11px] text-[var(--accent-text)] break-words">
                        {clip.triadPoints.join(' · ')}
                      </p>
                    )}

                    {showSeparateNote && (
                      <div className="space-y-1">
                        <p
                          className={`text-[11px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap break-words ${
                            isLongComment && !isExpanded ? 'line-clamp-3' : ''
                          }`}
                        >
                          {clip.comment}
                        </p>
                        {isLongComment && (
                          <button
                            type="button"
                            onClick={() => toggleExpandClip(clip.id)}
                            className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--accent-text)] hover:underline cursor-pointer"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-3 h-3" />
                                Collapse
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3 h-3" />
                                Show note
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    {jumpHref && (
                      <a
                        href={jumpHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Open video at ${clip.time}`}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onStartEditTimestamp(clip)}
                      aria-label={`Edit timestamp ${clip.time}`}
                      title="Edit clip"
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTimestamp(clip.id)}
                      aria-label={`Remove timestamp ${clip.time}`}
                      title="Remove clip"
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* 4. Compact Export Bar */}
      <div className="px-3.5 py-2.5 border border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
          Export
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onExportDocx}
            disabled={exportingDocx}
            className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            {exportingDocx ? 'Building...' : 'Word (.docx)'}
          </button>
          <button
            type="button"
            onClick={onExportPdf}
            className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={onDownloadPng}
            className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            PNG
          </button>
        </div>
      </div>

      {/* 5. Small Manual Final Result */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="px-3.5 py-2 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-primary)]">
            Final Result (Manual)
          </span>
          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <span className="block font-mono text-[11px] text-[var(--accent-text)] tabular-nums">
                {manualCore ? formatCoreWing(manualCore, manualWing) : 'Unset'} · {trifixDisplay}
                {instincts ? ` · ${instincts}` : ''}
              </span>
              {(wingsOfMovementDisplay || fixationStepsDisplay) && (
                <span
                  className="block font-mono text-[10px] text-[var(--text-muted)] tabular-nums truncate max-w-[260px] sm:max-w-[420px]"
                  title={`${wingsOfMovementDisplay ? `WoM: ${wingsOfMovementDisplay}` : ''}${wingsOfMovementDisplay && fixationStepsDisplay ? ' · ' : ''}${fixationStepsDisplay ? `Steps: ${fixationStepsDisplay}` : ''}`}
                >
                  {wingsOfMovementDisplay ? `WoM: ${wingsOfMovementDisplay}` : ''}
                  {wingsOfMovementDisplay && fixationStepsDisplay ? ' · ' : ''}
                  {fixationStepsDisplay ? `Steps: ${fixationStepsDisplay}` : ''}
                </span>
              )}
            </div>
            {hasAnyManualFinal && (
              <button
                type="button"
                onClick={onClearManualFinal}
                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="p-3 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div>
              <label
                htmlFor={compact ? 'final-core-rail' : 'final-core-main'}
                className="block font-mono text-[10px] text-[var(--text-muted)] mb-1"
              >
                Core
              </label>
              <select
                id={compact ? 'final-core-rail' : 'final-core-main'}
                value={manualCore}
                onChange={(e) => onSetManualCore(e.target.value as CoreType | '')}
                className="w-full min-h-[38px] sm:min-h-[34px] px-2 py-1 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="">—</option>
                {CORE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    Type {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={compact ? 'final-wing-rail' : 'final-wing-main'}
                className="block font-mono text-[10px] text-[var(--text-muted)] mb-1"
              >
                Wing
              </label>
              <select
                id={compact ? 'final-wing-rail' : 'final-wing-main'}
                value={manualWing}
                disabled={!manualCore}
                onChange={(e) => onSetCoreWing(e.target.value as WingType)}
                className="w-full min-h-[38px] sm:min-h-[34px] px-2 py-1 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-45 cursor-pointer"
              >
                <option value="">None</option>
                {validWings.map((w) => (
                  <option key={w} value={w}>
                    {manualCore}w{w}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label
                htmlFor={compact ? 'final-instinct-rail' : 'final-instinct-main'}
                className="block font-mono text-[10px] text-[var(--text-muted)] mb-1"
              >
                Instinct Stacking
              </label>
              <select
                id={compact ? 'final-instinct-rail' : 'final-instinct-main'}
                value={instincts}
                onChange={(e) => onSetManualInstinctStack(e.target.value as InstinctStacking | '')}
                className="w-full min-h-[38px] sm:min-h-[34px] px-2 py-1 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="">—</option>
                {INSTINCTS.map((stack) => (
                  <option key={stack} value={stack}>
                    {stack}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={compact ? 'final-trifix-stack-rail' : 'final-trifix-stack-main'}
                className="font-mono text-[10px] text-[var(--text-muted)]"
              >
                Trifix &amp; Stacking Order
              </label>
              <div className="flex items-center gap-1.5 min-w-0">
                <select
                  id={compact ? 'final-trifix-stack-rail' : 'final-trifix-stack-main'}
                  aria-label="Trifix center stacking order"
                  value={isCustomTrifixOrder ? getTrifixOrderKey(trifixOrder) : 'auto'}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === 'auto') {
                      onSetTrifixOrder(null);
                      return;
                    }
                    const preset = TRIFIX_ORDER_PRESETS.find((p) => p.key === value);
                    if (preset) onSetTrifixOrder([...preset.order] as TrifixCenterOrder);
                  }}
                  className="min-h-[32px] sm:min-h-[26px] px-1.5 py-0.5 text-[11px] font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="auto">
                    Auto ({TRIFIX_ORDER_PRESETS.find((p) => p.key === getTrifixOrderKey(trifixOrder))?.shortLabel ?? 'H·Hd·G'})
                  </option>
                  {TRIFIX_ORDER_PRESETS.map((preset) => (
                    <option key={preset.key} value={preset.key}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {trifixOrder.map((centerId: CenterId, index: number) => {
                const slot =
                  centerId === 'heart'
                    ? {
                        label: 'Heart',
                        fixLabel: 'Heart fix',
                        wingLabel: 'Heart wing',
                        center: 'Heart' as const,
                        value: heartFix,
                        wing: heartWing,
                        options: HEART_TYPES,
                      }
                    : centerId === 'head'
                      ? {
                          label: 'Head',
                          fixLabel: 'Head fix',
                          wingLabel: 'Head wing',
                          center: 'Head' as const,
                          value: headFix,
                          wing: headWing,
                          options: HEAD_TYPES,
                        }
                      : {
                          label: 'Gut',
                          fixLabel: 'Gut fix',
                          wingLabel: 'Gut wing',
                          center: 'Gut' as const,
                          value: gutFix,
                          wing: gutWing,
                          options: GUT_TYPES,
                        };
                const wingOptions = CORE_META[slot.value].wings;
                const moveSlot = (delta: -1 | 1) => {
                  const target = index + delta;
                  if (target < 0 || target > 2) return;
                  const next = [...trifixOrder] as TrifixCenterOrder;
                  const temp = next[index];
                  next[index] = next[target];
                  next[target] = temp;
                  onSetTrifixOrder(next);
                };
                return (
                  <div
                    key={centerId}
                    className="border border-[var(--border-line)] bg-[var(--bg-section)] p-1.5 space-y-1 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-0.5">
                      <span className="font-mono text-[10px] text-[var(--text-secondary)] truncate">
                        {index + 1}. {slot.label}
                      </span>
                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          onClick={() => moveSlot(-1)}
                          disabled={index === 0}
                          aria-label={`Move ${slot.label} earlier in trifix stacking`}
                          title={`Move ${slot.label} left`}
                          className="p-0.5 text-[var(--text-muted)] hover:text-[var(--accent-text)] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlot(1)}
                          disabled={index === 2}
                          aria-label={`Move ${slot.label} later in trifix stacking`}
                          title={`Move ${slot.label} right`}
                          className="p-0.5 text-[var(--text-muted)] hover:text-[var(--accent-text)] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <select
                        aria-label={slot.fixLabel}
                        value={slot.value}
                        onChange={(e) => onSetCenterFix(slot.center, e.target.value as CoreType)}
                        className="w-full min-h-[34px] sm:min-h-[30px] px-1 py-0.5 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                      >
                        {slot.options.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={slot.wingLabel}
                        value={slot.wing}
                        onChange={(e) =>
                          onSetCenterFixWing(slot.center, e.target.value as WingType)
                        }
                        className="w-full min-h-[34px] sm:min-h-[30px] px-1 py-0.5 text-[11px] font-mono bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                      >
                        <option value="">No wing</option>
                        {wingOptions.map((w) => (
                          <option key={w} value={w}>
                            w{w}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Wings of Movement (WoM) */}
          <div className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Wings of Movement (WoM)
                </span>
                <span className="hidden sm:inline font-mono text-[9.5px] text-[var(--text-muted)]/70 ml-2">
                  Destination wings for each fix in stacking order
                </span>
              </div>
              {Boolean(wingsOfMovementDisplay) && onClearWom && (
                <button
                  type="button"
                  onClick={onClearWom}
                  className="text-[10px] text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Clear WoM
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {orderedFixSlots.map((slot) => {
                const [firstDest, secondDest] = MOVEMENT_LINES[slot.fix];
                const firstOptions = getValidWingsForPoint(firstDest);
                const secondOptions = getValidWingsForPoint(secondDest);
                const sel = womByFix[slot.fix];
                const firstWing = sel?.firstWing ?? '';
                const secondWing = sel?.secondWing ?? '';

                return (
                  <div
                    key={`final-wom-${slot.fix}`}
                    className="border border-[var(--border-line)] bg-[var(--bg-section)] p-1.5 flex flex-wrap items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)] tabular-nums min-w-[34px]">
                        {formatCoreWing(slot.fix, slot.wing)}
                      </span>
                      <span className="text-[var(--text-muted)] text-[10px]" aria-hidden="true">
                        &gt;
                      </span>
                      <div
                        className="inline-flex items-center gap-1"
                        role="group"
                        aria-label={`Line ${slot.fix} to ${firstDest} wing`}
                      >
                        {firstOptions.map((w) => {
                          const active = firstWing === w;
                          return (
                            <button
                              key={`${slot.fix}-1-${w}`}
                              type="button"
                              onClick={() => onSetWomWing?.(slot.fix, 'first', active ? '' : w)}
                              aria-pressed={active}
                              className={`px-1.5 py-0.5 text-[10px] font-mono border transition-colors cursor-pointer tabular-nums ${
                                active
                                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {firstDest}w{w}
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-[var(--text-muted)] text-[10px]" aria-hidden="true">
                        &gt;
                      </span>
                      <div
                        className="inline-flex items-center gap-1"
                        role="group"
                        aria-label={`Line ${slot.fix} to ${secondDest} wing`}
                      >
                        {secondOptions.map((w) => {
                          const active = secondWing === w;
                          return (
                            <button
                              key={`${slot.fix}-2-${w}`}
                              type="button"
                              onClick={() => onSetWomWing?.(slot.fix, 'second', active ? '' : w)}
                              aria-pressed={active}
                              className={`px-1.5 py-0.5 text-[10px] font-mono border transition-colors cursor-pointer tabular-nums ${
                                active
                                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                                  : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {secondDest}w{w}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {(firstWing || secondWing) && (
                      <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums truncate">
                        {formatCoreWing(slot.fix, slot.wing)} &gt;{' '}
                        {formatCoreWing(firstDest, firstWing)} &gt;{' '}
                        {formatCoreWing(secondDest, secondWing)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {wingsOfMovementLines.length > 0 && (
              <div className="px-2.5 py-1.5 bg-[var(--bg-section)] border border-[var(--border-line)] font-mono text-[11px] text-[var(--text-primary)] whitespace-pre-line tabular-nums leading-relaxed">
                {wingsOfMovementLines.join('\n')}
              </div>
            )}
          </div>

          {/* Fixation Steps */}
          <div className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Fixation Steps (x = 9 · y = 3 · z = 6)
                </span>
                <span className="hidden sm:inline font-mono text-[9.5px] text-[var(--text-muted)]/70 ml-2">
                  Attaching (x) → Asserting (y) → Reacting (z)
                </span>
              </div>
              {Boolean(fixationStepsDisplay) && onClearFixationSteps && (
                <button
                  type="button"
                  onClick={onClearFixationSteps}
                  className="text-[10px] text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Clear Steps
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {orderedFixSlots.map(({ fix }) => {
                const sel = fixationStepsByFix[fix];
                const start = sel?.start ?? '';
                const end = sel?.end ?? '';
                const display = start && end ? `${start}-${end}` : start || end || '—';
                return (
                  <div
                    key={`final-fix-step-${fix}`}
                    className="border border-[var(--border-line)] bg-[var(--bg-section)] p-1.5 space-y-1 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        Fix {fix}
                      </span>
                      <span className="font-mono text-[10px] font-medium text-[var(--accent-text)]">
                        {display}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div>
                        <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                          Step 1
                        </span>
                        <div className="grid grid-cols-3 gap-0.5 mt-0.5">
                          {FIXATION_STEP_CODES.map((code) => {
                            const active = start === code;
                            return (
                              <button
                                key={`${fix}-step1-${code}`}
                                type="button"
                                onClick={() =>
                                  onSetFixationStep?.(fix, 'start', active ? '' : code)
                                }
                                aria-pressed={active}
                                title={FIXATION_STEP_META[code].summary}
                                className={`py-0.5 text-[10px] font-mono border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                                    : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {code}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                          Step 2
                        </span>
                        <div className="grid grid-cols-3 gap-0.5 mt-0.5">
                          {FIXATION_STEP_CODES.map((code) => {
                            const active = end === code;
                            return (
                              <button
                                key={`${fix}-step2-${code}`}
                                type="button"
                                onClick={() =>
                                  onSetFixationStep?.(fix, 'end', active ? '' : code)
                                }
                                aria-pressed={active}
                                title={FIXATION_STEP_META[code].summary}
                                className={`py-0.5 text-[10px] font-mono border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                                    : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {code}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {fixationStepsDisplay && (
              <div className="px-2 py-1 bg-[var(--bg-section)] border border-[var(--border-line)] font-mono text-[10.5px] text-[var(--accent-text)] tabular-nums flex items-center justify-between">
                <span>Fixation steps: {fixationStepsDisplay}</span>
              </div>
            )}
          </div>

          {(onSaveToCard || onSendToEntry || cardSaveStatus) && (
            <div className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {canEdit && targetEntryName && onSaveToCard ? (
                  <div className="flex flex-wrap items-center gap-2 w-full">
                    <button
                      type="button"
                      onClick={() => onSaveToCard('full')}
                      disabled={savingToCard}
                      className="min-h-[36px] sm:min-h-[32px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingToCard
                        ? 'Saving...'
                        : safeVideoHref
                          ? `Save result + video to ${targetEntryName}`
                          : `Save result to ${targetEntryName}`}
                    </button>
                    {safeVideoHref && (
                      <button
                        type="button"
                        onClick={() => onSaveToCard('video')}
                        disabled={savingToCard}
                        title="Save only the video link, title, notes, and timestamps without changing the profile's core, trifix, or wings"
                        className="min-h-[36px] sm:min-h-[32px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save video note only
                      </button>
                    )}
                  </div>
                ) : onSendToEntry ? (
                  <button
                    type="button"
                    onClick={onSendToEntry}
                    className="min-h-[36px] sm:min-h-[32px] w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {canEdit ? <Plus className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                    {canEdit ? 'Publish new card' : 'Submit typing request'}
                  </button>
                ) : null}
              </div>

              {cardSaveStatus && (
                <p
                  role="status"
                  className={`text-xs leading-snug ${
                    cardSaveStatus.type === 'success'
                      ? 'text-[var(--accent-text)]'
                      : 'text-[var(--danger-text)]'
                  }`}
                >
                  {cardSaveStatus.text}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
