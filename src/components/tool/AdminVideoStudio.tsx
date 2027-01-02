import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Link2,
  Lock,
  Maximize2,
  Minus,
  PanelRight,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { type FormEvent, type MutableRefObject, useEffect, useMemo, useState } from 'react';
import {
  CORE_META,
  CORE_TYPES,
  CENTER_TRIAD_COMBOS,
  FIELD_LIMITS,
  INSTINCTS,
  TRIAD_POINT_GROUPS,
  findCenterTriadCombo,
  formatCoreWing,
  formatSecondsToTimestamp,
  getShortVideoLinkLabel,
  getYouTubeWatchUrlAtTime,
  isIncompleteTrifixCode,
  parseTimestampToSeconds,
  parseTrifixCode,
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
  type ObservationTallies,
  type ToolTimestampComment,
  type TrifixCenterOrder,
  type VideoSessionEntry,
  createEmptyObservationTallies,
  getFixationStepTallyKey,
  getWomTallyKey,
  hasAnyObservationTallies,
  summarizeObservationTallies,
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
import type {
  ContentVisibility,
  CoreType,
  InstinctStacking,
  WingType,
} from '../../types/enneagram';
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
  layoutSection?: 'full' | 'player-notes' | 'controls';
  videoUrl: string;
  videoTitle: string;
  videoNotes: string;
  isSavedVideoNote?: boolean;
  activeVideoSessionKey?: string | null;
  hasTargetEntry?: boolean;
  canEdit?: boolean;
  savingToCard?: boolean;
  onSaveVideoReport?: () => void;
  videoVisibility?: ContentVisibility;
  sharedVideoRestricted?: boolean;
  togglingVideoVisibility?: boolean;
  onVideoVisibilityChange?: (visibility: ContentVisibility) => void;
  onToggleSavedVideoVisibility?: () => void;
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
  onToggleDockPlayer?: () => void;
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
  observationTallies?: ObservationTallies;
  onAdjustObservationTally?: (
    section: keyof ObservationTallies,
    key: string,
    delta: 1 | -1,
  ) => void;
  onResetObservationTallies?: (section?: keyof ObservationTallies) => void;
  onResetAllTallies?: () => void;
  onLockTopObservationTallies?: (section: 'instinctStacking' | 'wom' | 'fixationSteps') => void;
  onSetManualCore: (core: CoreType | '') => void;
  onSetCoreWing: (wing: WingType) => void;
  includeTrifix?: boolean;
  onToggleIncludeTrifix?: (nextInclude: boolean) => void;
  onSetCenterFix: (center: 'Gut' | 'Heart' | 'Head', value: CoreType) => void;
  onSetCenterFixWing: (center: 'Gut' | 'Heart' | 'Head', wing: WingType) => void;
  onSetTrifixOrder: (order: TrifixCenterOrder | null) => void;
  onApplyTrifixCode?: (rawCode: string) => { ok: true } | { ok: false; error: string };
  onSetWomWing?: (fix: CoreType, slot: 'first' | 'second', wing: WingType) => void;
  onClearWom?: () => void;
  onSetFixationStep?: (fix: CoreType, slot: 'start' | 'end', step: FixationStepCode | '') => void;
  onClearFixationSteps?: () => void;
  onToggleInstinctRole: (code: InstinctCode, role: InstinctRole) => void;
  onSetManualInstinctStack: (stack: InstinctStacking | '') => void;
  onClearInstincts: () => void;
  onClearManualFinal: () => void;
  onSaveTimestamp: (e: FormEvent) => void;
  onCancelEditTimestamp: () => void;
  onJumpToTimestamp: (clip: ToolTimestampComment) => void;
  onJumpToSeconds?: (seconds: number) => void;
  onInsertTranscriptQuote?: (time: string, quoteText: string) => void;
  onStartEditTimestamp: (clip: ToolTimestampComment) => void;
  onDeleteTimestamp: (id: string) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onTogglePlayPause?: () => void;
  onSeekRelative?: (delta: number) => void;
  playbackRate?: 0.75 | 1 | 1.25 | 1.5 | 2;
  onSetPlaybackRate?: (rate: 0.75 | 1 | 1.25 | 1.5 | 2) => void;
  onStepClip?: (direction: -1 | 1) => void;
  clipCount?: number;
  syncedClipId?: string | null;
  forceOpenSourceNonce?: number;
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
  onTogglePlayPause,
  onSeekRelative,
  playbackRate = 1,
  onSetPlaybackRate,
  onStepClip,
  clipCount = 0,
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
  | 'onTogglePlayPause'
  | 'onSeekRelative'
  | 'playbackRate'
  | 'onSetPlaybackRate'
  | 'onStepClip'
  | 'clipCount'
>) {
  const [showShortcuts, setShowShortcuts] = useState(false);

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
          {isDesktop && onToggleDockPlayer && (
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
              if (htmlVideoRef.current) {
                htmlVideoRef.current.playbackRate = playbackRate;
              }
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
        <div className="border-t border-[var(--border-line)] bg-[var(--bg-section)] divide-y divide-[var(--border-line)]">
          <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              {onSeekRelative && (
                <button
                  type="button"
                  onClick={() => onSeekRelative(-5)}
                  title="Seek back 5 seconds (←)"
                  className="px-1.5 py-0.5 font-mono text-[10px] border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer tabular-nums"
                >
                  -5s
                </button>
              )}
              {onTogglePlayPause && (
                <button
                  type="button"
                  onClick={onTogglePlayPause}
                  title="Play / Pause video (Space)"
                  className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] cursor-pointer"
                >
                  {videoPlaybackState === 'playing' ? (
                    <>
                      <Pause className="w-3 h-3" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      Play
                    </>
                  )}
                </button>
              )}
              {onSeekRelative && (
                <button
                  type="button"
                  onClick={() => onSeekRelative(5)}
                  title="Seek forward 5 seconds (→ or L)"
                  className="px-1.5 py-0.5 font-mono text-[10px] border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer tabular-nums"
                >
                  +5s
                </button>
              )}
              {onStepClip && clipCount > 0 && (
                <div className="inline-flex items-center border border-[var(--border-line)] bg-[var(--bg-input)]">
                  <button
                    type="button"
                    onClick={() => onStepClip(-1)}
                    title="Jump to previous clip ([)"
                    className="px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-r border-[var(--border-line)] cursor-pointer"
                  >
                    &lt;Clip
                  </button>
                  <button
                    type="button"
                    onClick={() => onStepClip(1)}
                    title="Jump to next clip (])"
                    className="px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Clip&gt;
                  </button>
                </div>
              )}
              {onSetPlaybackRate && (
                <div
                  role="group"
                  aria-label="Playback speed"
                  className="inline-flex items-center border border-[var(--border-line)] bg-[var(--bg-input)]"
                >
                  {([0.75, 1, 1.25, 1.5, 2] as const).map((rate) => {
                    const active = playbackRate === rate;
                    return (
                      <button
                        key={rate}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSetPlaybackRate(rate)}
                        className={`px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {rate}x
                      </button>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowShortcuts((prev) => !prev)}
                aria-expanded={showShortcuts}
                aria-label="Toggle keyboard shortcuts"
                title="Keyboard shortcuts"
                className={`p-1 border transition-colors cursor-pointer ${
                  showShortcuts
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <HelpCircle className="w-3 h-3" />
              </button>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)] ml-0.5">
                {formattedTrackedTime ? (
                  <>
                    {videoPlaybackState === 'paused' ? 'Paused · ' : ''}
                    <span className="text-[var(--accent-text)] font-medium">
                      {formattedTrackedTime}
                    </span>
                  </>
                ) : (
                  'Play to track time'
                )}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onMarkCurrentTimestamp}
                disabled={!formattedTrackedTime}
                title="Set timestamp into note composer (M)"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Clock className="w-3 h-3" />
                {formattedTrackedTime ? `Mark ${formattedTrackedTime}` : 'Mark'}
              </button>
              <button
                type="button"
                onClick={onQuickMarkTimestamp}
                disabled={!formattedTrackedTime}
                title="Save this timestamp directly to clips (T)"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookmarkPlus className="w-3 h-3" />
                {formattedTrackedTime ? `Save ${formattedTrackedTime}` : 'Save'}
              </button>
            </div>
          </div>
          {showShortcuts && (
            <div className="px-3 py-1.5 bg-[var(--bg-bar)] flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[var(--text-muted)]">
              <span><kbd className="text-[var(--text-primary)]">Space / K</kbd> play/pause</span>
              <span><kbd className="text-[var(--text-primary)]">←/→ / J/L</kbd> seek ±5s</span>
              <span><kbd className="text-[var(--text-primary)]">[ / ]</kbd> prev/next clip</span>
              <span><kbd className="text-[var(--text-primary)]">M</kbd> mark timestamp</span>
              <span><kbd className="text-[var(--text-primary)]">T</kbd> quick-save clip</span>
              <span><kbd className="text-[var(--text-primary)]">⌘/Ctrl+Enter</kbd> save note</span>
              <span><kbd className="text-[var(--text-primary)]">⌘Z</kbd> undo</span>
              <span><kbd className="text-[var(--text-primary)]">⌘⇧Z</kbd> redo</span>
            </div>
          )}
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
  layoutSection = 'full',
  videoUrl,
  videoTitle,
  videoNotes,
  isSavedVideoNote = false,
  activeVideoSessionKey = null,
  hasTargetEntry = false,
  canEdit = false,
  savingToCard = false,
  onSaveVideoReport,
  videoVisibility = 'admin_only',
  sharedVideoRestricted = false,
  togglingVideoVisibility = false,
  onVideoVisibilityChange,
  onToggleSavedVideoVisibility,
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
  observationTallies,
  onAdjustObservationTally,
  onResetObservationTallies,
  onResetAllTallies,
  onLockTopObservationTallies,
  onSetManualCore,
  onSetCoreWing,
  includeTrifix = true,
  onToggleIncludeTrifix,
  onSetCenterFix,
  onSetCenterFixWing,
  onSetTrifixOrder,
  onApplyTrifixCode,
  onSetWomWing,
  onClearWom,
  onSetFixationStep,
  onClearFixationSteps,
  onToggleInstinctRole,
  onSetManualInstinctStack,
  onClearInstincts,
  onClearManualFinal,
  onSaveTimestamp,
  onCancelEditTimestamp,
  onJumpToTimestamp,
  onJumpToSeconds,
  onInsertTranscriptQuote,
  onStartEditTimestamp,
  onDeleteTimestamp,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onTogglePlayPause,
  onSeekRelative,
  playbackRate = 1,
  onSetPlaybackRate,
  onStepClip,
  syncedClipId = null,
  forceOpenSourceNonce = 0,
}: AdminVideoStudioProps) {
  const [isSourceOpen, setIsSourceOpen] = useState(() => !trimmedVideoUrl);
  useEffect(() => {
    if (forceOpenSourceNonce > 0) {
      setIsSourceOpen(true);
    }
  }, [forceOpenSourceNonce]);
  const [isTriadsOpen, setIsTriadsOpen] = useState(false);
  const [isInstinctsOpen, setIsInstinctsOpen] = useState(false);
  const [isWomOpen, setIsWomOpen] = useState(false);
  const [isFixationStepsOpen, setIsFixationStepsOpen] = useState(false);
  const [isFinalResultOpen, setIsFinalResultOpen] = useState(true);
  const [confirmDeleteFile, setConfirmDeleteFile] = useState(false);
  const showPlayerAndNotes = layoutSection !== 'controls';
  const showControls = layoutSection !== 'player-notes';
  const [tagPickerTab, setTagPickerTab] = useState<TagPickerTab>('Heart');
  const [expandedClipIds, setExpandedClipIds] = useState<Record<string, boolean>>({});
  const [clipFilter, setClipFilter] = useState('');
  const [trifixCodeFocused, setTrifixCodeFocused] = useState(false);
  const [trifixCodeDraft, setTrifixCodeDraft] = useState('');
  const [trifixCodeError, setTrifixCodeError] = useState<string | null>(null);

  const canonicalTrifixCode = useMemo(() => {
    if (!includeTrifix) return '';
    const byCenter: Record<CenterId, string> = {
      gut: formatCoreWing(gutFix, gutWing),
      heart: formatCoreWing(heartFix, heartWing),
      head: formatCoreWing(headFix, headWing),
    };
    const hasAnyWing = Boolean(gutWing || heartWing || headWing);
    return trifixOrder.map((c) => byCenter[c]).join(hasAnyWing ? '-' : '');
  }, [includeTrifix, gutFix, gutWing, heartFix, heartWing, headFix, headWing, trifixOrder]);

  useEffect(() => {
    if (!trifixCodeFocused) {
      setTrifixCodeDraft(canonicalTrifixCode);
      setTrifixCodeError(null);
    }
  }, [canonicalTrifixCode, trifixCodeFocused]);

  const handleTrifixCodeChange = (nextRaw: string) => {
    setTrifixCodeDraft(nextRaw);
    const trimmed = nextRaw.trim();
    if (!trimmed) {
      setTrifixCodeError(null);
      return;
    }
    const parsed = parseTrifixCode(trimmed);
    if (!parsed.ok) {
      if (isIncompleteTrifixCode(trimmed)) {
        setTrifixCodeError(null);
        return;
      }
      setTrifixCodeError(parsed.error);
      return;
    }
    setTrifixCodeError(null);
    if (onApplyTrifixCode) {
      const res = onApplyTrifixCode(trimmed);
      if (!res.ok) setTrifixCodeError(res.error);
      return;
    }
    onSetCenterFix('Gut', parsed.gutFix);
    if (parsed.explicitWings.gut) onSetCenterFixWing('Gut', parsed.gutWing);
    onSetCenterFix('Heart', parsed.heartFix);
    if (parsed.explicitWings.heart) onSetCenterFixWing('Heart', parsed.heartWing);
    onSetCenterFix('Head', parsed.headFix);
    if (parsed.explicitWings.head) onSetCenterFixWing('Head', parsed.headWing);
    onSetTrifixOrder(parsed.order);
  };

  const filteredTimestamps = useMemo(() => {
    const q = clipFilter.trim().toLowerCase();
    if (!q) return timestamps;
    return timestamps.filter(
      (c) =>
        c.time.toLowerCase().includes(q) ||
        c.behavior.toLowerCase().includes(q) ||
        c.comment.toLowerCase().includes(q) ||
        c.triadPoints.some((t) => t.toLowerCase().includes(q)),
    );
  }, [timestamps, clipFilter]);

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

  const safeObsTallies = useMemo(
    () => observationTallies ?? createEmptyObservationTallies(),
    [observationTallies],
  );
  const obsSummary = useMemo(
    () => summarizeObservationTallies(safeObsTallies),
    [safeObsTallies],
  );
  const hasInstinctObsTallies = hasAnyObservationTallies(safeObsTallies, 'instincts');
  const hasStackObsTallies = hasAnyObservationTallies(safeObsTallies, 'instinctStacking');
  const hasWomObsTallies = hasAnyObservationTallies(safeObsTallies, 'wom');
  const hasStepObsTallies = hasAnyObservationTallies(safeObsTallies, 'fixationSteps');
  const hasAnyObsTallies = obsSummary.totalCount > 0;
  const maxInstinctTally = useMemo(
    () => Math.max(0, ...INSTINCT_CODES.map((c) => safeObsTallies.instincts[c] ?? 0)),
    [safeObsTallies.instincts],
  );
  const maxStackTally = useMemo(
    () => Math.max(0, ...INSTINCTS.map((s) => safeObsTallies.instinctStacking[s] ?? 0)),
    [safeObsTallies.instinctStacking],
  );
  const instinctsSectionTotal = useMemo(
    () =>
      obsSummary.instincts.reduce((acc, i) => acc + i.count, 0) +
      obsSummary.instinctStacking.reduce((acc, i) => acc + i.count, 0),
    [obsSummary.instincts, obsSummary.instinctStacking],
  );
  const womSectionTotal = useMemo(
    () => obsSummary.wom.reduce((acc, i) => acc + i.count, 0),
    [obsSummary.wom],
  );
  const stepsSectionTotal = useMemo(
    () => obsSummary.fixationSteps.reduce((acc, i) => acc + i.count, 0),
    [obsSummary.fixationSteps],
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
    if (!includeTrifix) {
      return manualCore
        ? [
            {
              center:
                CORE_META[manualCore].center === 'Heart'
                  ? ('Heart' as const)
                  : CORE_META[manualCore].center === 'Head'
                    ? ('Head' as const)
                    : ('Gut' as const),
              fix: manualCore,
              wing: manualWing,
            },
          ]
        : [];
    }
    return trifixOrder.map((centerId) => {
      if (centerId === 'heart') return { center: 'Heart' as const, fix: heartFix, wing: heartWing };
      if (centerId === 'head') return { center: 'Head' as const, fix: headFix, wing: headWing };
      return { center: 'Gut' as const, fix: gutFix, wing: gutWing };
    });
  }, [includeTrifix, manualCore, manualWing, trifixOrder, heartFix, heartWing, headFix, headWing, gutFix, gutWing]);
  const dominantInstinct =
    INSTINCT_CODES.find((code) => instinctRoles[code] === 'dominant') ?? null;
  const sourceDisplayLabel = safeVideoHref
    ? videoTitle.trim() || getShortVideoLinkLabel(safeVideoHref)
    : 'Add YouTube / video link';

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {/* 1. YouTube + Mark / Save & Collapsible Source */}
      {showPlayerAndNotes && (
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-hidden">
        {!hidePlayer && videoSource && videoSource.kind !== 'external' && showPlayer ? (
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
            onTogglePlayPause={onTogglePlayPause}
            onSeekRelative={onSeekRelative}
            playbackRate={playbackRate}
            onSetPlaybackRate={onSetPlaybackRate}
            onStepClip={onStepClip}
            clipCount={timestamps.length}
          />
        ) : !hidePlayer && !trimmedVideoUrl && !sharedVideoRestricted ? (
          <div className="px-4 py-6 border-b border-[var(--border-line)] bg-[var(--bg-section)]/60 text-center space-y-1">
            <p className="font-serif text-sm text-[var(--text-primary)]">
              No video attached to this profile
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Open Source below to paste a YouTube or video URL and begin logging timestamps.
            </p>
          </div>
        ) : null}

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

        {/* Always-Visible Video Link / Report File Inline Selector Bar */}
        <div data-tour="video-files">
        <div className="px-3 py-2 border-b border-[var(--border-line)] bg-[var(--bg-surface)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] shrink-0">
                Video File
              </span>
              <span
                className={`font-mono text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 border shrink-0 ${
                  isSavedVideoNote
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-muted)]'
                }`}
              >
                {isSavedVideoNote ? 'Saved file' : 'New report'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                onClearVideoSession();
                setIsSourceOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              <Plus className="w-3 h-3" />
              New video link
            </button>
          </div>

          <div
            role="group"
            aria-label="Video link report files"
            className="flex flex-wrap items-center gap-1.5 min-w-0"
          >
            <button
              type="button"
              aria-pressed={!activeVideoSessionKey || !savedVideoSessions.some((s) => s.key === activeVideoSessionKey)}
              onClick={() => {
                onClearVideoSession();
                setIsSourceOpen(true);
              }}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                !activeVideoSessionKey || !savedVideoSessions.some((s) => s.key === activeVideoSessionKey)
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                  : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Plus className="w-3 h-3 shrink-0" />
              <span>
                New video link{!activeVideoSessionKey && trimmedVideoUrl ? ' (unsaved)' : ''}
              </span>
            </button>

            {savedVideoSessions.map((session) => {
              const isActive = activeVideoSessionKey === session.key;
              const label =
                session.videoTitle?.trim() ||
                getShortVideoLinkLabel(session.videoUrl) ||
                'Untitled video';
              const visTag = session.videoVisibility === 'public' ? 'PUBLIC' : 'ADMIN';
              const savedTag = session.noteId ? '' : ' · Draft';
              return (
                <button
                  key={session.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSwitchSavedVideoSession(session.key)}
                  title={`${label} (${session.timestamps.length} clips)`}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] border transition-colors cursor-pointer max-w-full min-w-0 ${
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                      : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    className={`font-mono text-[9px] uppercase tracking-wider shrink-0 ${
                      session.videoVisibility === 'public'
                        ? 'text-[var(--accent-text)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    [{visTag}]
                  </span>
                  <span className="truncate max-w-[180px] sm:max-w-[220px]">{label}</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                    ({session.timestamps.length}){savedTag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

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
              {savedVideoSessions.length > 0 ? ` · ${savedVideoSessions.length} files` : ''}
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
            {canEdit && (onToggleSavedVideoVisibility || onVideoVisibilityChange) && (
              <button
                type="button"
                disabled={togglingVideoVisibility}
                onClick={() => {
                  if (onToggleSavedVideoVisibility) {
                    onToggleSavedVideoVisibility();
                  } else if (onVideoVisibilityChange) {
                    onVideoVisibilityChange(videoVisibility === 'public' ? 'admin_only' : 'public');
                  }
                }}
                title={
                  videoVisibility === 'public'
                    ? 'Video link is PUBLIC (click to set ADMIN ONLY)'
                    : 'Video link is ADMIN ONLY (click to make PUBLIC)'
                }
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider border transition-colors cursor-pointer disabled:opacity-50 ${
                  videoVisibility === 'public'
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--draft-border,var(--border-strong))] bg-[var(--bg-surface)] text-[var(--draft-text,var(--text-secondary))]'
                }`}
              >
                {videoVisibility === 'public' ? (
                  <Globe className="w-2.5 h-2.5 shrink-0" />
                ) : (
                  <Lock className="w-2.5 h-2.5 shrink-0" />
                )}
                {togglingVideoVisibility
                  ? 'Saving...'
                  : videoVisibility === 'public'
                    ? 'PUBLIC'
                    : 'ADMIN ONLY'}
              </button>
            )}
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

        {sharedVideoRestricted && !canEdit && (
          <div className="px-3 py-2 border-t border-[var(--border-line)] bg-[var(--bg-section)] flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)]" />
            <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
              Admin-only video
            </span>
            <span className="text-[11px]">
              The attached typing video link and clips are restricted to editors.
            </span>
          </div>
        )}

        {/* Hidden Secondary Source / File-Picker Drawer */}
        {isSourceOpen && (
          <div className="p-3.5 border-t border-[var(--border-line)] bg-[var(--bg-surface)] space-y-3">
            {canEdit && (onVideoVisibilityChange || onToggleSavedVideoVisibility) && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-line)]">
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-[var(--text-primary)]">
                    Video Link &amp; File Visibility
                  </span>
                  <span className="block text-[10.5px] text-[var(--text-muted)]">
                    Independent of profile visibility. Admin-only videos are omitted from public views.
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Video link visibility"
                  className="inline-flex border border-[var(--border-line)] bg-[var(--bg-section)] p-0.5 shrink-0"
                >
                  {(['admin_only', 'public'] as ContentVisibility[]).map((vis) => {
                    const active = videoVisibility === vis;
                    return (
                      <button
                        key={vis}
                        type="button"
                        disabled={togglingVideoVisibility}
                        aria-pressed={active}
                        onClick={() => {
                          if (vis === videoVisibility) return;
                          if (onToggleSavedVideoVisibility && isSavedVideoNote) {
                            onToggleSavedVideoVisibility();
                          } else if (onVideoVisibilityChange) {
                            onVideoVisibilityChange(vis);
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 ${
                          active
                            ? vis === 'public'
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {vis === 'public' ? (
                          <Globe className="w-2.5 h-2.5" />
                        ) : (
                          <Lock className="w-2.5 h-2.5" />
                        )}
                        {vis === 'public' ? 'Public' : 'Admin Only'}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={compact ? 'tool-video-url-rail' : 'tool-video-url-main'}
                  className="text-[11px] font-medium text-[var(--text-muted)]"
                >
                  YouTube / Video URL
                </label>
                {hasActiveContent && (
                  <button
                    type="button"
                    onClick={onClearVideoSession}
                    className="text-[11px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Start blank video link
                  </button>
                )}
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

            {canEdit && hasTargetEntry && safeVideoHref && onSaveVideoReport && (
              <div className="pt-2.5 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10.5px] text-[var(--text-muted)]">
                  {isSavedVideoNote
                    ? 'Updates only this video link’s saved report file.'
                    : 'Creates a separate report file for this video link.'}
                </span>
                <button
                  type="button"
                  disabled={savingToCard}
                  onClick={onSaveVideoReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  {savingToCard
                    ? 'Saving...'
                    : isSavedVideoNote
                      ? 'Update Report File'
                      : 'Save New Report'}
                </button>
              </div>
            )}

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
      </div>
      )}

      {/* 2. Collapsible Triads & Instincts */}
      {showControls && (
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
                    <div className="flex items-center gap-2">
                      {(onUndo || onRedo) && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={onUndo}
                            disabled={!canUndo}
                            title="Undo last tally, clip, WoM, or step change (Ctrl/Cmd+Z)"
                            aria-label="Undo"
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 font-mono text-[10px] border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                          >
                            <Undo2 className="w-3 h-3" />
                            Undo
                          </button>
                          <button
                            type="button"
                            onClick={onRedo}
                            disabled={!canRedo}
                            title="Redo (Ctrl/Cmd+Shift+Z)"
                            aria-label="Redo"
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 font-mono text-[10px] border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                          >
                            <Redo2 className="w-3 h-3" />
                            Redo
                          </button>
                        </div>
                      )}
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

        {/* Collapsible Instincts & Instinct Stacking (Multi-Click Live Tallies) */}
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
              <span className="font-mono text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                {instincts
                  ? instincts.toUpperCase()
                  : dominantInstinct
                    ? `${dominantInstinct.toUpperCase()} dom.`
                    : 'Optional'}
                {compartmentalizedInstinct
                  ? ` (${compartmentalizedInstinct.toUpperCase()} blind)`
                  : ''}
                {instinctsSectionTotal > 0 ? ` · ${instinctsSectionTotal} tallied` : ''}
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] pb-2 border-b border-[var(--border-line)]">
                <span className="text-[var(--text-muted)]">
                  Click to tally (+1). Right-click or Shift+click to subtract (−1).
                </span>
                {(hasInstinctObsTallies || hasStackObsTallies) && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetObservationTallies?.('instincts');
                      onResetObservationTallies?.('instinctStacking');
                    }}
                    className="font-mono text-[10px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Clear tallies
                  </button>
                )}
              </div>

              <div className="space-y-1.5 pb-2.5 border-b border-[var(--border-line)]">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    Instincts (SP · SO · SX)
                  </span>
                  <div className="flex items-center gap-2.5">
                    {hasInstinctObsTallies && onResetObservationTallies && (
                      <button
                        type="button"
                        onClick={() => onResetObservationTallies('instincts')}
                        className="font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Reset counts
                      </button>
                    )}
                    {(instincts || Object.keys(instinctRoles).length > 0) && (
                      <button
                        type="button"
                        onClick={onClearInstincts}
                        className="text-[10px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Clear final
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {INSTINCT_CODES.map((code) => {
                    const count = safeObsTallies.instincts[code] ?? 0;
                    const isTop = maxInstinctTally > 0 && count === maxInstinctTally;
                    const isLockedDom = instinctRoles[code] === 'dominant';
                    return (
                      <button
                        key={`quick-instinct-${code}`}
                        type="button"
                        onClick={(e) => {
                          if (e.shiftKey) {
                            onAdjustObservationTally?.('instincts', code, -1);
                          } else {
                            onAdjustObservationTally?.('instincts', code, 1);
                          }
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          onAdjustObservationTally?.('instincts', code, -1);
                        }}
                        title={`${code.toUpperCase()} tallied ${count}×${isLockedDom ? ' (Final Dominant)' : ''}. Click +1, right-click or Shift+click −1.`}
                        className={`min-h-[38px] sm:min-h-0 py-1.5 px-2 font-mono text-xs border transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                          isTop
                            ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                            : count > 0
                              ? 'bg-[var(--bg-section)] border-[var(--border-strong)] text-[var(--text-primary)]'
                              : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 min-w-0">
                          {isLockedDom && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                              title="Final Dominant"
                            />
                          )}
                          <span>{code.toUpperCase()}</span>
                        </span>
                        {count > 0 && (
                          <span
                            className={`font-mono text-[10px] tabular-nums shrink-0 px-1 py-0.25 border ${
                              isTop
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--accent-text)]'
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

              <div className="space-y-1.5 pb-2.5 border-b border-[var(--border-line)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    Instinct Stacking
                  </span>
                  <div className="flex items-center gap-2.5">
                    {hasStackObsTallies && onLockTopObservationTallies && (
                      <button
                        type="button"
                        onClick={() => onLockTopObservationTallies('instinctStacking')}
                        className="font-mono text-[10px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Lock top
                      </button>
                    )}
                    {hasStackObsTallies && onResetObservationTallies && (
                      <button
                        type="button"
                        onClick={() => onResetObservationTallies('instinctStacking')}
                        className="font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Reset counts
                      </button>
                    )}
                  </div>
                </div>
                <div className={`grid gap-1.5 ${compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-6'}`}>
                  {INSTINCTS.map((stack) => {
                    const count = safeObsTallies.instinctStacking[stack] ?? 0;
                    const isTop = maxStackTally > 0 && count === maxStackTally;
                    const isLocked = instincts === stack;
                    return (
                      <button
                        key={stack}
                        type="button"
                        onClick={(e) => {
                          if (e.shiftKey) {
                            onAdjustObservationTally?.('instinctStacking', stack, -1);
                          } else {
                            onAdjustObservationTally?.('instinctStacking', stack, 1);
                          }
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          onAdjustObservationTally?.('instinctStacking', stack, -1);
                        }}
                        title={`${stack.toUpperCase()} tallied ${count}×${isLocked ? ' (Final Result)' : ''}. Click +1, right-click or Shift+click −1.`}
                        className={`min-h-[38px] sm:min-h-0 py-1.5 px-1.5 font-mono text-[11px] border transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                          isTop
                            ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                            : count > 0
                              ? 'bg-[var(--bg-section)] border-[var(--border-strong)] text-[var(--text-primary)]'
                              : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 min-w-0 truncate">
                          {isLocked && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                              title="Final Stacking"
                            />
                          )}
                          <span>{stack.toUpperCase()}</span>
                        </span>
                        {count > 0 && (
                          <span
                            className={`font-mono text-[9.5px] tabular-nums shrink-0 px-1 border ${
                              isTop
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--accent-text)]'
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

              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Manual Role Lock (Dominant · Secondary · Blind)
                </span>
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
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Wings of Movement (WoM) — immediately after Instinct Stacking */}
        <div>
          <button
            type="button"
            onClick={() => setIsWomOpen((prev) => !prev)}
            aria-expanded={isWomOpen}
            className="w-full px-3.5 py-2.5 bg-[var(--bg-section)] flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-bar)] transition-colors cursor-pointer"
          >
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Wings of Movement (WoM)
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                {womSectionTotal > 0 ? `${womSectionTotal} tallied` : 'Optional'}
                {wingsOfMovementLines.length > 0 ? ` · ${wingsOfMovementLines.length} set` : ''}
              </span>
            </div>
            <span className="text-[var(--text-muted)] shrink-0">
              {isWomOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {isWomOpen && (
            <div className="p-3.5 space-y-2 border-t border-[var(--border-line)]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                <span className="text-[var(--text-muted)]">
                  Click wing to tally (+1). Right-click or Shift+click (−1).
                </span>
                <div className="flex items-center gap-2.5">
                  {hasWomObsTallies && onLockTopObservationTallies && (
                    <button
                      type="button"
                      onClick={() => onLockTopObservationTallies('wom')}
                      className="font-mono text-[10px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Lock top
                    </button>
                  )}
                  {hasWomObsTallies && onResetObservationTallies && (
                    <button
                      type="button"
                      onClick={() => onResetObservationTallies('wom')}
                      className="font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Clear tallies
                    </button>
                  )}
                </div>
              </div>

              {orderedFixSlots.length === 0 ? (
                <p className="font-mono text-[10px] text-[var(--text-muted)] bg-[var(--bg-section)] border border-[var(--border-line)] px-2.5 py-2">
                  Pick a core type or trifix in Final Result to tally WoM destination wings.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {orderedFixSlots.map((slot) => {
                    const [firstDest, secondDest] = MOVEMENT_LINES[slot.fix];
                    const firstOptions = getValidWingsForPoint(firstDest);
                    const secondOptions = getValidWingsForPoint(secondDest);
                    const sel = womByFix[slot.fix];
                    const firstWing = sel?.firstWing ?? '';
                    const secondWing = sel?.secondWing ?? '';
                    const maxFirst = Math.max(
                      0,
                      ...firstOptions.map(
                        (w) => safeObsTallies.wom[getWomTallyKey(slot.fix, 'first', firstDest, w)] ?? 0,
                      ),
                    );
                    const maxSecond = Math.max(
                      0,
                      ...secondOptions.map(
                        (w) =>
                          safeObsTallies.wom[getWomTallyKey(slot.fix, 'second', secondDest, w)] ?? 0,
                      ),
                    );

                    return (
                      <div
                        key={`tally-wom-${slot.fix}`}
                        className="border border-[var(--border-line)] bg-[var(--bg-section)] p-2 flex flex-wrap items-center justify-between gap-1.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)] tabular-nums min-w-[34px]">
                            {formatCoreWing(slot.fix, slot.wing)}
                          </span>
                          <span className="text-[var(--text-muted)] text-[10px]" aria-hidden="true">
                            &gt;
                          </span>
                          <div
                            className="inline-flex items-center gap-1"
                            role="group"
                            aria-label={`Tally line ${slot.fix} to ${firstDest} wing`}
                          >
                            {firstOptions.map((w) => {
                              const tallyKey = getWomTallyKey(slot.fix, 'first', firstDest, w);
                              const count = safeObsTallies.wom[tallyKey] ?? 0;
                              const isTop = maxFirst > 0 && count === maxFirst;
                              const isLocked = firstWing === w;
                              return (
                                <button
                                  key={`${slot.fix}-1-${w}`}
                                  type="button"
                                  onClick={(e) =>
                                    onAdjustObservationTally?.('wom', tallyKey, e.shiftKey ? -1 : 1)
                                  }
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    onAdjustObservationTally?.('wom', tallyKey, -1);
                                  }}
                                  title={`${firstDest}w${w} tallied ${count}×${isLocked ? ' (Final WoM)' : ''}. Click +1, right-click or Shift+click −1.`}
                                  className={`px-1.5 py-0.5 text-[10px] font-mono border transition-colors cursor-pointer tabular-nums inline-flex items-center gap-1 ${
                                    isTop
                                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                                      : count > 0
                                        ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
                                        : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {isLocked && (
                                    <span
                                      className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                                      title="Final WoM"
                                    />
                                  )}
                                  <span>
                                    {firstDest}w{w}
                                  </span>
                                  {count > 0 && (
                                    <span
                                      className={`px-0.5 text-[9px] leading-tight border ${
                                        isTop
                                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                          : 'border-[var(--border-line)] text-[var(--accent-text)]'
                                      }`}
                                    >
                                      ×{count}
                                    </span>
                                  )}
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
                            aria-label={`Tally line ${slot.fix} to ${secondDest} wing`}
                          >
                            {secondOptions.map((w) => {
                              const tallyKey = getWomTallyKey(slot.fix, 'second', secondDest, w);
                              const count = safeObsTallies.wom[tallyKey] ?? 0;
                              const isTop = maxSecond > 0 && count === maxSecond;
                              const isLocked = secondWing === w;
                              return (
                                <button
                                  key={`${slot.fix}-2-${w}`}
                                  type="button"
                                  onClick={(e) =>
                                    onAdjustObservationTally?.('wom', tallyKey, e.shiftKey ? -1 : 1)
                                  }
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    onAdjustObservationTally?.('wom', tallyKey, -1);
                                  }}
                                  title={`${secondDest}w${w} tallied ${count}×${isLocked ? ' (Final WoM)' : ''}. Click +1, right-click or Shift+click −1.`}
                                  className={`px-1.5 py-0.5 text-[10px] font-mono border transition-colors cursor-pointer tabular-nums inline-flex items-center gap-1 ${
                                    isTop
                                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                                      : count > 0
                                        ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
                                        : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {isLocked && (
                                    <span
                                      className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                                      title="Final WoM"
                                    />
                                  )}
                                  <span>
                                    {secondDest}w{w}
                                  </span>
                                  {count > 0 && (
                                    <span
                                      className={`px-0.5 text-[9px] leading-tight border ${
                                        isTop
                                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                          : 'border-[var(--border-line)] text-[var(--accent-text)]'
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
                        {(firstWing || secondWing) && (
                          <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums truncate">
                            Final: {formatCoreWing(firstDest, firstWing)} &gt;{' '}
                            {formatCoreWing(secondDest, secondWing)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Collapsible Fixation Steps (Multi-Click Live Tallies) — immediately after WoM */}
        <div>
          <button
            type="button"
            onClick={() => setIsFixationStepsOpen((prev) => !prev)}
            aria-expanded={isFixationStepsOpen}
            className="w-full px-3.5 py-2.5 bg-[var(--bg-section)] flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-bar)] transition-colors cursor-pointer"
          >
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Fixation Steps (x = 9 · y = 3 · z = 6)
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                {stepsSectionTotal > 0 ? `${stepsSectionTotal} tallied` : 'Optional'}
                {fixationStepsDisplay ? ` · ${fixationStepsDisplay.replace(/(\d+:\s*[xyz](?:-[xyz])?)\s+(?=\d+:)/g, '$1 · ')}` : ''}
              </span>
            </div>
            <span className="text-[var(--text-muted)] shrink-0">
              {isFixationStepsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {isFixationStepsOpen && (
            <div className="p-3.5 space-y-2 border-t border-[var(--border-line)]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                <span className="text-[var(--text-muted)]">
                  Click x/y/z to tally (+1). Right-click or Shift+click (−1).
                </span>
                <div className="flex items-center gap-2.5">
                  {hasStepObsTallies && onLockTopObservationTallies && (
                    <button
                      type="button"
                      onClick={() => onLockTopObservationTallies('fixationSteps')}
                      className="font-mono text-[10px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Lock top
                    </button>
                  )}
                  {hasStepObsTallies && onResetObservationTallies && (
                    <button
                      type="button"
                      onClick={() => onResetObservationTallies('fixationSteps')}
                      className="font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Clear tallies
                    </button>
                  )}
                </div>
              </div>

              {orderedFixSlots.length === 0 ? (
                <p className="font-mono text-[10px] text-[var(--text-muted)] bg-[var(--bg-section)] border border-[var(--border-line)] px-2.5 py-2">
                  Pick a core type or trifix in Final Result to tally Fixation Steps.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {orderedFixSlots.map(({ fix }) => {
                    const sel = fixationStepsByFix[fix];
                    const start = sel?.start ?? '';
                    const end = sel?.end ?? '';
                    const hasLocked = Boolean(start || end);
                    const display = start && end ? `${start}-${end}` : start || end || '-';
                    const maxStart = Math.max(
                      0,
                      ...FIXATION_STEP_CODES.map(
                        (code) =>
                          safeObsTallies.fixationSteps[getFixationStepTallyKey(fix, 'start', code)] ??
                          0,
                      ),
                    );
                    const maxEnd = Math.max(
                      0,
                      ...FIXATION_STEP_CODES.map(
                        (code) =>
                          safeObsTallies.fixationSteps[getFixationStepTallyKey(fix, 'end', code)] ?? 0,
                      ),
                    );
                    return (
                      <div
                        key={`tally-fix-step-${fix}`}
                        className={`border p-1.5 space-y-1.5 min-w-0 transition-colors ${
                          hasLocked
                            ? 'border-[var(--accent-border)] bg-[var(--bg-section)]'
                            : 'border-[var(--border-line)] bg-[var(--bg-section)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[10px] text-[var(--text-primary)] font-medium">
                            Fix {fix}
                          </span>
                          <span
                            className={`font-mono text-[10px] ${
                              hasLocked
                                ? 'font-medium text-[var(--accent-text)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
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
                                const tallyKey = getFixationStepTallyKey(fix, 'start', code);
                                const count = safeObsTallies.fixationSteps[tallyKey] ?? 0;
                                const isTop = maxStart > 0 && count === maxStart;
                                const isLocked = start === code;
                                return (
                                  <button
                                    key={`${fix}-step1-tally-${code}`}
                                    type="button"
                                    onClick={(e) =>
                                      onAdjustObservationTally?.(
                                        'fixationSteps',
                                        tallyKey,
                                        e.shiftKey ? -1 : 1,
                                      )
                                    }
                                    onContextMenu={(e) => {
                                      e.preventDefault();
                                      onAdjustObservationTally?.('fixationSteps', tallyKey, -1);
                                    }}
                                    title={`Fix ${fix} Step 1 (${FIXATION_STEP_META[code].summary}): tallied ${count}×${isLocked ? ' (Final Step)' : ''}. Click +1, right-click or Shift+click −1.`}
                                    className={`py-1 px-0.5 text-[10px] font-mono border transition-colors cursor-pointer flex items-center justify-center gap-0.5 tabular-nums ${
                                      isTop
                                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                                        : count > 0
                                          ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
                                          : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {isLocked && (
                                      <span
                                        className="w-1 h-1 rounded-full bg-[var(--accent)] shrink-0"
                                        title="Final Step 1"
                                      />
                                    )}
                                    <span>{code}</span>
                                    {count > 0 && (
                                      <span className="text-[8.5px] text-[var(--accent-text)] font-bold">
                                        ×{count}
                                      </span>
                                    )}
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
                                const tallyKey = getFixationStepTallyKey(fix, 'end', code);
                                const count = safeObsTallies.fixationSteps[tallyKey] ?? 0;
                                const isTop = maxEnd > 0 && count === maxEnd;
                                const isLocked = end === code;
                                return (
                                  <button
                                    key={`${fix}-step2-tally-${code}`}
                                    type="button"
                                    onClick={(e) =>
                                      onAdjustObservationTally?.(
                                        'fixationSteps',
                                        tallyKey,
                                        e.shiftKey ? -1 : 1,
                                      )
                                    }
                                    onContextMenu={(e) => {
                                      e.preventDefault();
                                      onAdjustObservationTally?.('fixationSteps', tallyKey, -1);
                                    }}
                                    title={`Fix ${fix} Step 2 (${FIXATION_STEP_META[code].summary}): tallied ${count}×${isLocked ? ' (Final Step)' : ''}. Click +1, right-click or Shift+click −1.`}
                                    className={`py-1 px-0.5 text-[10px] font-mono border transition-colors cursor-pointer flex items-center justify-center gap-0.5 tabular-nums ${
                                      isTop
                                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                                        : count > 0
                                          ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
                                          : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {isLocked && (
                                      <span
                                        className="w-1 h-1 rounded-full bg-[var(--accent)] shrink-0"
                                        title="Final Step 2"
                                      />
                                    )}
                                    <span>{code}</span>
                                    {count > 0 && (
                                      <span className="text-[8.5px] text-[var(--accent-text)] font-bold">
                                        ×{count}
                                      </span>
                                    )}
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
              )}
            </div>
          )}
        </div>

        {(hasAnyObsTallies || hasManualTallies) && (onResetAllTallies || onResetObservationTallies) && (
          <div className="px-3.5 py-2 bg-[var(--bg-bar)]/40 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              {obsSummary.totalCount + triadTallies.reduce((s, t) => s + t.manualDelta, 0)} manual observation tallies recorded
            </span>
            <button
              type="button"
              onClick={() => {
                if (onResetAllTallies) {
                  onResetAllTallies();
                } else {
                  onResetObservationTallies?.();
                }
              }}
              className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              Clear all tallies
            </button>
          </div>
        )}
      </div>
      )}

      {/* Automatic Video / YouTube Transcript & Subtitle Search */}
      {showControls && trimmedVideoUrl && !videoUrlError && (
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
      {showPlayerAndNotes && (
      <div data-tour="video-timestamps" className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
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
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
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
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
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
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Write timestamped observations and why the clip fits your selected triads or instincts... (Cmd/Ctrl+Enter to save)"
              className="w-full px-2.5 py-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none resize-y leading-relaxed"
            />
          </div>

          {/* Inline Quick-Tag Triad Chips for Active Clip */}
          {(draftTriadPoints.length > 0 || triadTallies.length > 0) && (
            <div className="pt-1 border-t border-[var(--border-line)] flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mr-0.5">
                Quick tags:
              </span>
              {draftTriadPoints.map((tag) => (
                <button
                  key={`draft-tag-${tag}`}
                  type="button"
                  onClick={() => onToggleDraftTriadPoint(tag)}
                  title={`Remove ${tag} from clip`}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[10px] border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  <span>{tag}</span>
                  <X className="w-2.5 h-2.5" />
                </button>
              ))}
              {triadTallies
                .filter((item) => !draftTriadPoints.includes(item.tag))
                .slice(0, 8)
                .map((item) => (
                  <button
                    key={`quick-tag-${item.tag}`}
                    type="button"
                    onClick={() => onToggleDraftTriadPoint(item.tag)}
                    title={`Attach ${item.tag} to clip`}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[10px] border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] cursor-pointer"
                  >
                    <Plus className="w-2.5 h-2.5" />
                    <span>{item.tag}</span>
                  </button>
                ))}
              <button
                type="button"
                onClick={onPullToolTriadPoints}
                className="px-1.5 py-0.5 font-mono text-[10px] border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:border-[var(--accent-border)] cursor-pointer"
              >
                + From Tool
              </button>
              {draftTriadPoints.length > 0 && (
                <button
                  type="button"
                  onClick={onClearDraftTriadPoints}
                  className="px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--danger-text)] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {timestampFormError && (
            <p className="text-xs text-[var(--danger-text)]">{timestampFormError}</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-mono text-[10px] text-[var(--text-muted)] truncate">
              {draftTriadPoints.length > 0
                ? `${draftTriadPoints.length} triad${draftTriadPoints.length === 1 ? '' : 's'} attached`
                : '⌘/Ctrl+Enter saves clip'}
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
          <div className="border-t border-[var(--border-line)]">
            {timestamps.length >= 4 && (
              <div className="px-3.5 py-2 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3 h-3 text-[var(--text-muted)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={clipFilter}
                    onChange={(e) => setClipFilter(e.target.value)}
                    placeholder="Filter timestamped notes..."
                    aria-label="Filter timestamped notes"
                    className="w-full pl-6 pr-6 py-1 text-[11px] bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  {clipFilter && (
                    <button
                      type="button"
                      onClick={() => setClipFilter('')}
                      aria-label="Clear note filter"
                      className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                  {filteredTimestamps.length}/{timestamps.length}
                </span>
              </div>
            )}

            <ul
              className={`divide-y divide-[var(--border-line)] ${
                compact ? 'max-h-72 overflow-y-auto' : ''
              }`}
            >
              {filteredTimestamps.map((clip) => {
                const seconds = parseTimestampToSeconds(clip.time);
                const isActive = activeClipId === clip.id;
                const isSynced = syncedClipId === clip.id;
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
                      isActive ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-section)]/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div
                        className={`flex items-baseline gap-2 ${
                          canSeekInline && seconds !== null ? 'cursor-pointer group' : ''
                        }`}
                        onClick={() => {
                          if (canSeekInline && seconds !== null) onJumpToTimestamp(clip);
                        }}
                        role={canSeekInline && seconds !== null ? 'button' : undefined}
                        tabIndex={canSeekInline && seconds !== null ? 0 : undefined}
                        onKeyDown={(e) => {
                          if (
                            canSeekInline &&
                            seconds !== null &&
                            (e.key === 'Enter' || e.key === ' ')
                          ) {
                            e.preventDefault();
                            onJumpToTimestamp(clip);
                          }
                        }}
                        title={
                          canSeekInline && seconds !== null
                            ? `Jump video to ${clip.time}`
                            : undefined
                        }
                      >
                        {canSeekInline && seconds !== null ? (
                          <span
                            className={`shrink-0 px-2 py-0.5 font-mono text-[11px] tabular-nums border transition-colors ${
                              isActive
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                                : 'bg-[var(--bg-input)] text-[var(--accent-text)] border-[var(--accent-border)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-fg)]'
                            }`}
                          >
                            {clip.time}
                          </span>
                        ) : (
                          <span className="shrink-0 px-2 py-0.5 font-mono text-[11px] tabular-nums border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--accent-text)]">
                            {clip.time}
                          </span>
                        )}
                        <p className="text-xs font-medium text-[var(--text-primary)] leading-snug break-words group-hover:text-[var(--accent-text)] transition-colors">
                          {clip.behavior}
                        </p>
                        {isSynced && (
                          <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--accent-text)] shrink-0">
                            Synced
                          </span>
                        )}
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
          </div>
        )}
      </div>
      )}

      {/* 4. Manual Final Result (Collapsible Dropdown in Right Controls Panel) */}
      {showControls && (
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div
          className={`px-3 py-2 bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2 ${
            isFinalResultOpen ? 'border-b border-[var(--border-line)]' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => setIsFinalResultOpen((prev) => !prev)}
            aria-expanded={isFinalResultOpen}
            className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left hover:text-[var(--accent-text)] transition-colors cursor-pointer"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Final Result (Manual)
              </span>
              <span className="font-mono text-[10.5px] text-[var(--accent-text)] tabular-nums truncate">
                {[
                  manualCore ? formatCoreWing(manualCore, manualWing) : 'Unset',
                  includeTrifix ? trifixDisplay || null : 'Core only',
                  instincts ? instincts.toUpperCase() : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
            <span className="text-[var(--text-muted)] shrink-0">
              {isFinalResultOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>
        </div>

        {isFinalResultOpen && (
        <div className="p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-line)]">
            <div className="min-w-0">
              {(wingsOfMovementDisplay || fixationStepsDisplay) ? (
                <span
                  className="block font-mono text-[10px] text-[var(--text-muted)] tabular-nums truncate max-w-[260px] sm:max-w-[420px]"
                  title={`${wingsOfMovementDisplay ? `WoM: ${wingsOfMovementDisplay}` : ''}${wingsOfMovementDisplay && fixationStepsDisplay ? ' · ' : ''}${fixationStepsDisplay ? `Steps: ${fixationStepsDisplay}` : ''}`}
                >
                  {wingsOfMovementDisplay ? `WoM: ${wingsOfMovementDisplay}` : ''}
                  {wingsOfMovementDisplay && fixationStepsDisplay ? ' · ' : ''}
                  {fixationStepsDisplay ? `Steps: ${fixationStepsDisplay}` : ''}
                </span>
              ) : (
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Core, Trifix code, WoM &amp; Fixation Steps
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {(onUndo || onRedo) && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onUndo}
                    disabled={!canUndo}
                    title="Undo (Ctrl/Cmd+Z)"
                    aria-label="Undo edit"
                    className="p-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                  >
                    <Undo2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={onRedo}
                    disabled={!canRedo}
                    title="Redo (Ctrl/Cmd+Shift+Z)"
                    aria-label="Redo edit"
                    className="p-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                  >
                    <Redo2 className="w-3 h-3" />
                  </button>
                </div>
              )}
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
          <div className="space-y-2.5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Core
                </span>
                {manualCore && (
                  <span className="font-mono text-[10px] text-[var(--accent-text)] tabular-nums">
                    Type {formatCoreWing(manualCore, manualWing)}
                  </span>
                )}
              </div>
              <div
                role="group"
                aria-label="Final Core type"
                className="flex flex-wrap items-center gap-1"
              >
                <button
                  type="button"
                  aria-pressed={manualCore === ''}
                  onClick={() => onSetManualCore('')}
                  className={`px-2 py-1 text-[11px] font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                    manualCore === ''
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                      : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Unset
                </button>
                {CORE_TYPES.map((t) => {
                  const active = manualCore === t;
                  return (
                    <button
                      key={`final-core-btn-${t}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSetManualCore(active ? '' : t)}
                      className={`min-w-[30px] px-2 py-1 text-[11px] font-mono border transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                          : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)] mb-1">
                Wing
              </span>
              {!manualCore ? (
                <span className="inline-block font-mono text-[10.5px] text-[var(--text-muted)] px-2 py-1 border border-[var(--border-line)] bg-[var(--bg-section)]">
                  Select Core first
                </span>
              ) : (
                <div
                  role="group"
                  aria-label="Final Core wing"
                  className="flex flex-wrap items-center gap-1"
                >
                  <button
                    type="button"
                    aria-pressed={manualWing === ''}
                    onClick={() => onSetCoreWing('')}
                    className={`px-2 py-1 text-[11px] font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                      manualWing === ''
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                        : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    None
                  </button>
                  {validWings.map((w) => {
                    const active = manualWing === w;
                    return (
                      <button
                        key={`final-wing-btn-${w}`}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSetCoreWing(active ? '' : w)}
                        className={`px-2 py-1 text-[11px] font-mono border transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                            : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {manualCore}w{w}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)] mb-1">
                Instinct Stacking
              </span>
              <div
                role="group"
                aria-label="Final Instinct Stacking"
                className="flex flex-wrap items-center gap-1"
              >
                <button
                  type="button"
                  aria-pressed={instincts === ''}
                  onClick={() => onSetManualInstinctStack('')}
                  className={`px-2 py-1 text-[11px] font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                    instincts === ''
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                      : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Unset
                </button>
                {INSTINCTS.map((stack) => {
                  const active = instincts === stack;
                  return (
                    <button
                      key={`final-stack-btn-${stack}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSetManualInstinctStack(active ? '' : stack)}
                      className={`px-2 py-1 text-[11px] font-mono border transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                        active
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                          : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {stack.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div data-tour="typing-scope" className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor={compact ? 'final-trifix-code-rail' : 'final-trifix-code-main'}
                  className="font-mono text-[10px] text-[var(--text-muted)]"
                >
                  Trifix Code &amp; Order
                </label>
                {onToggleIncludeTrifix && (
                  <button
                    type="button"
                    onClick={() => onToggleIncludeTrifix(!includeTrifix)}
                    className="font-mono text-[10px] text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    {includeTrifix ? 'Switch to Core only' : '+ Add trifix'}
                  </button>
                )}
              </div>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {includeTrifix
                  ? trifixOrder
                      .map((c) => (c === 'gut' ? 'Gut' : c === 'heart' ? 'Heart' : 'Head'))
                      .join(' · ')
                  : 'Core only'}
              </span>
            </div>

            {!includeTrifix ? (
              <p className="font-mono text-[10px] text-[var(--text-muted)] bg-[var(--bg-section)] border border-[var(--border-line)] px-2.5 py-2">
                Core-only mode active (trifix blank). Click + Add trifix to assign a 3-center code.
              </p>
            ) : (
            <>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id={compact ? 'final-trifix-code-rail' : 'final-trifix-code-main'}
                type="text"
                value={trifixCodeFocused ? trifixCodeDraft : canonicalTrifixCode}
                onFocus={() => {
                  setTrifixCodeFocused(true);
                  setTrifixCodeDraft(canonicalTrifixCode);
                }}
                onBlur={() => {
                  setTrifixCodeFocused(false);
                  setTrifixCodeError(null);
                  setTrifixCodeDraft(canonicalTrifixCode);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setTrifixCodeError(null);
                    setTrifixCodeDraft(canonicalTrifixCode);
                    setTrifixCodeFocused(false);
                    e.currentTarget.blur();
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const trimmed = trifixCodeDraft.trim();
                    if (!trimmed) {
                      e.currentTarget.blur();
                      return;
                    }
                    const parsed = parseTrifixCode(trimmed);
                    if (!parsed.ok) {
                      setTrifixCodeError(parsed.error);
                      return;
                    }
                    handleTrifixCodeChange(trimmed);
                    setTrifixCodeFocused(false);
                    e.currentTarget.blur();
                  }
                }}
                onChange={(e) => handleTrifixCodeChange(e.target.value)}
                placeholder="972 or 9w8-7w8-2w3"
                aria-label="Trifix code and stacking order"
                aria-invalid={Boolean(trifixCodeError)}
                className={`w-full sm:w-44 min-h-[36px] sm:min-h-[32px] px-2.5 py-1 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border focus:outline-none placeholder:text-[var(--text-muted)] tabular-nums ${
                  trifixCodeError
                    ? 'border-[var(--danger-border)] focus:border-[var(--danger-border)]'
                    : 'border-[var(--border-line)] focus:border-[var(--accent)]'
                }`}
              />

              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                {trifixOrder.map((centerId: CenterId) => {
                  const slot =
                    centerId === 'heart'
                      ? { label: 'Heart', center: 'Heart' as const, value: heartFix, wing: heartWing }
                      : centerId === 'head'
                        ? { label: 'Head', center: 'Head' as const, value: headFix, wing: headWing }
                        : { label: 'Gut', center: 'Gut' as const, value: gutFix, wing: gutWing };
                  const wingOptions = CORE_META[slot.value].wings;
                  return (
                    <div
                      key={centerId}
                      className="inline-flex items-center gap-0.5 border border-[var(--border-line)] bg-[var(--bg-section)] px-1.5 py-1"
                      title={`${slot.label} fix ${formatCoreWing(slot.value, slot.wing)}`}
                    >
                      <span className="font-mono text-[10.5px] font-semibold text-[var(--accent-text)] tabular-nums mr-0.5">
                        {slot.value}
                      </span>
                      {wingOptions.map((w) => {
                        const active = slot.wing === w;
                        return (
                          <button
                            key={`${centerId}-w${w}`}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onSetCenterFixWing(slot.center, active ? '' : w)}
                            className={`px-1 py-0.5 font-mono text-[10px] border transition-colors cursor-pointer tabular-nums ${
                              active
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                                : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            w{w}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {trifixCodeError ? (
              <p className="font-mono text-[10px] text-[var(--danger-text)]">{trifixCodeError}</p>
            ) : (
              <p className="font-mono text-[9.5px] text-[var(--text-muted)]">
                Type 3 digits in order, e.g. <span className="text-[var(--text-secondary)]">972</span> (Gut · Head · Heart) or <span className="text-[var(--text-secondary)]">9w8-7w8-2w3</span>.
              </p>
            )}
            </>
            )}
          </div>

          {/* Wings of Movement (WoM) */}
          <div className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Final Wings of Movement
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Final Fixation Steps
                </span>
                {fixationStepsDisplay ? (
                  <span className="font-mono text-[10.5px] font-medium text-[var(--accent-text)] bg-[var(--accent-soft)] border border-[var(--accent-border)] px-1.5 py-0.5 tabular-nums">
                    {fixationStepsDisplay.replace(/(\d+:\s*[xyz](?:-[xyz])?)\s+(?=\d+:)/g, '$1 · ')}
                  </span>
                ) : (
                  <span className="hidden sm:inline font-mono text-[9.5px] text-[var(--text-muted)]/70">
                    Attaching (x) → Asserting (y) → Reacting (z)
                  </span>
                )}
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
                const hasSelection = Boolean(start || end);
                const display = start && end ? `${start}-${end}` : start || end || '-';
                return (
                  <div
                    key={`final-fix-step-${fix}`}
                    className={`border p-1.5 space-y-1 min-w-0 transition-colors ${
                      hasSelection
                        ? 'border-[var(--accent-border)] bg-[var(--bg-section)]'
                        : 'border-[var(--border-line)] bg-[var(--bg-section)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono text-[10px] ${
                          hasSelection ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        Fix {fix}
                      </span>
                      <span
                        className={`font-mono text-[10px] ${
                          hasSelection ? 'font-medium text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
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
                                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-semibold ring-1 ring-[var(--accent-border)]'
                                    : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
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
                                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-semibold ring-1 ring-[var(--accent-border)]'
                                    : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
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
          </div>
        </div>
        )}
      </div>
      )}
    </div>
  );
}
