import {
  BookmarkPlus,
  Check,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Maximize2,
  PanelRight,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { type FormEvent, type MutableRefObject, useEffect, useState } from 'react';
import {
  FIELD_LIMITS,
  TRIAD_POINT_GROUPS,
  formatSecondsToTimestamp,
  getShortVideoLinkLabel,
  getYouTubeWatchUrlAtTime,
  parseTimestampToSeconds,
  resolveVideoSource,
} from '../../lib/validation';
import type { ToolTimestampComment, VideoSessionEntry } from '../../data/typingToolData';

interface AdminVideoStudioProps {
  compact: boolean;
  hidePlayer?: boolean;
  videoUrl: string;
  videoTitle: string;
  videoNotes: string;
  isSavedVideoNote?: boolean;
  hasTargetEntry?: boolean;
  savingToCard?: boolean;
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
  draftTime: string;
  draftTriadPoints: string[];
  draftBehavior: string;
  draftComment: string;
  editingTimestampId: string | null;
  timestampFormError: string | null;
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
  onSaveTimestamp: (e: FormEvent) => void;
  onCancelEditTimestamp: () => void;
  onJumpToTimestamp: (clip: ToolTimestampComment) => void;
  onStartEditTimestamp: (clip: ToolTimestampComment) => void;
  onDeleteTimestamp: (id: string) => void;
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
            title="Admin typing analysis video"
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

      {/* Live Playback Tracker & Instant Timestamp Marker Bar */}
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
              title="Set timestamp into composer and focus note"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-3 h-3" />
              {formattedTrackedTime ? `Mark ${formattedTrackedTime}` : 'Mark time'}
            </button>
            <button
              type="button"
              onClick={onQuickMarkTimestamp}
              disabled={!formattedTrackedTime}
              title="Immediately add this timestamp to your clip list"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookmarkPlus className="w-3 h-3" />
              {formattedTrackedTime ? `Save ${formattedTrackedTime}` : 'Quick save'}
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
  savingToCard = false,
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
  draftTime,
  draftTriadPoints,
  draftBehavior,
  draftComment,
  editingTimestampId,
  timestampFormError,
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
  onSaveTimestamp,
  onCancelEditTimestamp,
  onJumpToTimestamp,
  onStartEditTimestamp,
  onDeleteTimestamp,
}: AdminVideoStudioProps) {
  const [confirmDeleteFile, setConfirmDeleteFile] = useState(false);

  useEffect(() => {
    setConfirmDeleteFile(false);
  }, [trimmedVideoUrl, isSavedVideoNote]);

  const formattedTrackedTime =
    trackedVideoSeconds !== null ? formatSecondsToTimestamp(trackedVideoSeconds) : null;
  const hasActiveContent = Boolean(
    trimmedVideoUrl || videoTitle.trim() || videoNotes.trim() || timestamps.length > 0,
  );

  return (
    <div className={compact ? 'space-y-3.5' : 'space-y-5'}>
      {/* Inline Video Player sits at the very top when visible */}
      {!hidePlayer && videoSource && videoSource.kind !== 'external' && showPlayer && (
        <div className="border border-b-0 border-[var(--border-line)] bg-[var(--bg-surface)] overflow-hidden">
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
        </div>
      )}

      {/* Video Link & Switcher */}
      <div className="p-3 border border-[var(--border-line)] bg-[var(--bg-section)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={compact ? 'tool-video-url-rail' : 'tool-video-url-main'}
            className="text-[11px] font-medium text-[var(--text-secondary)]"
          >
            YouTube / Video Link · Admin
          </label>
          <div className="flex items-center gap-2.5">
            {savedVideoSessions.length > 0 && (
              <select
                aria-label="Switch saved video note file"
                value=""
                onChange={(e) => {
                  if (e.target.value) onSwitchSavedVideoSession(e.target.value);
                }}
                className="max-w-[180px] px-2 py-0.5 text-[11px] rounded-sm bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="">Files ({savedVideoSessions.length})...</option>
                {savedVideoSessions.map((session) => {
                  const label =
                    session.videoTitle?.trim() || getShortVideoLinkLabel(session.videoUrl) || 'Untitled';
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
                title="Start a separate video note file"
                className="text-[11px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
              >
                New video
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-1.5">
          <input
            id={compact ? 'tool-video-url-rail' : 'tool-video-url-main'}
            type="url"
            maxLength={FIELD_LIMITS.urlMax}
            value={videoUrl}
            onChange={(e) => onVideoUrlChange(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          {canWatchInline && (
            <button
              type="button"
              onClick={onToggleShowPlayer}
              title={showPlayer ? 'Hide player' : 'Watch video'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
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
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {videoUrlError && <p className="text-xs text-[var(--danger-text)]">{videoUrlError}</p>}

        {safeVideoHref && (
          <a
            href={safeVideoHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent-text)] hover:underline truncate"
          >
            <Play className="w-3 h-3 shrink-0" />
            <span className="truncate">{getShortVideoLinkLabel(safeVideoHref)}</span>
          </a>
        )}
      </div>

      {/* Separate Video Note File Metadata & Notes */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="px-3.5 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
            <h3 className="text-xs font-medium text-[var(--text-primary)] leading-snug break-words">
              Video note file
            </h3>
            {isSavedVideoNote && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[10px] border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] shrink-0">
                <Check className="w-2.5 h-2.5" />
                Saved on card
              </span>
            )}
          </div>

          {isSavedVideoNote && onDeleteVideoNoteFile && hasTargetEntry && (
            <div className="flex items-center gap-1.5 shrink-0">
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
          )}
        </div>

        <div className="p-3.5 space-y-3">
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
              className="w-full px-2.5 py-1.5 text-xs rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor={compact ? 'tool-video-notes-rail' : 'tool-video-notes-main'}
                className="text-[11px] text-[var(--text-muted)]"
              >
                Notes for this video
              </label>
              <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {videoNotes.length}/{FIELD_LIMITS.videoNoteBodyMax}
              </span>
            </div>
            <textarea
              id={compact ? 'tool-video-notes-rail' : 'tool-video-notes-main'}
              rows={compact ? 3 : 4}
              maxLength={FIELD_LIMITS.videoNoteBodyMax}
              value={videoNotes}
              onChange={(e) => onVideoNotesChange(e.target.value)}
              placeholder="Observations specific to this video. Saved as a separate note file on the card instead of general profile notes."
              className="w-full px-2.5 py-1.5 text-xs rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none resize-y leading-relaxed"
            />
          </div>
        </div>
      </div>

      {/* Single Unified Timestamp Composer */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="px-3.5 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
            <h3 className="text-xs font-medium text-[var(--text-primary)]">
              {editingTimestampId ? 'Edit Timestamp Clip' : 'Log Timestamp Clip'}
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {timestamps.length}/{FIELD_LIMITS.videoTimestampsMaxCount}
          </span>
        </div>

        <form onSubmit={onSaveTimestamp} className="p-3.5 space-y-3">
          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-4">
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
                    Use {formattedTrackedTime}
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
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none tabular-nums"
              />
            </div>

            <div className="col-span-8">
              <label
                htmlFor="tool-ts-behavior"
                className="block text-[11px] text-[var(--text-muted)] mb-1"
              >
                Speech or behavior analyzed
              </label>
              <input
                ref={behaviorInputRef}
                id="tool-ts-behavior"
                type="text"
                maxLength={FIELD_LIMITS.timestampLabelMax}
                value={draftBehavior}
                onChange={(e) => onDraftBehaviorChange(e.target.value)}
                placeholder="Quote, vocal shift, or behavioral cue"
                className="w-full px-2.5 py-1.5 text-xs rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--text-muted)]">Triad points seen</span>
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
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="p-2 border border-[var(--border-line)] bg-[var(--bg-section)] space-y-1.5">
              {TRIAD_POINT_GROUPS.map((group) => (
                <div key={group.id} className="grid grid-cols-3 gap-1">
                  {group.points.map((point) => {
                    const selected = draftTriadPoints.includes(point);
                    return (
                      <button
                        key={point}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onToggleDraftTriadPoint(point)}
                        className={`px-1.5 py-1 text-[11px] border transition-colors truncate cursor-pointer ${
                          selected
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {point}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="tool-ts-comment"
              className="block text-[11px] text-[var(--text-muted)] mb-1"
            >
              Analysis / comment
            </label>
            <textarea
              id="tool-ts-comment"
              rows={2}
              maxLength={FIELD_LIMITS.timestampNoteMax}
              value={draftComment}
              onChange={(e) => onDraftCommentChange(e.target.value)}
              placeholder="What this speech or behavior shows..."
              className="w-full px-2.5 py-1.5 text-xs rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none resize-y leading-relaxed"
            />
          </div>

          {timestampFormError && (
            <p className="text-xs text-[var(--danger-text)]">{timestampFormError}</p>
          )}

          <div className="flex items-center justify-end gap-2">
            {editingTimestampId && (
              <button
                type="button"
                onClick={onCancelEditTimestamp}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {editingTimestampId ? 'Save clip' : 'Add clip'}
            </button>
          </div>
        </form>

        {/* Logged Clips */}
        {timestamps.length === 0 ? (
          <p className="px-3.5 py-4 border-t border-[var(--border-line)] text-xs text-center text-[var(--text-muted)]">
            No clips logged yet.
          </p>
        ) : (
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

              return (
                <li
                  key={clip.id}
                  className={`px-3.5 py-3 flex items-start justify-between gap-2.5 transition-colors ${
                    isActive ? 'bg-[var(--accent-soft)]' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-1">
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
                      <p className="text-xs font-medium text-[var(--text-primary)] leading-snug">
                        {clip.behavior}
                      </p>
                    </div>
                    {clip.triadPoints.length > 0 && (
                      <p className="font-mono text-[10px] text-[var(--accent-text)]">
                        {clip.triadPoints.join(' · ')}
                      </p>
                    )}
                    {clip.comment && (
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                        {clip.comment}
                      </p>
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
    </div>
  );
}
