import { Archive, ArchiveRestore, Check, Clock, ExternalLink, FileText, Globe, Link2, Loader2, Lock, Pencil, Play, Sliders, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findTritypeProfile, getOrderedTritypeBreakdown } from '../lib/tritypes';
import { formatWingsOfMovementLines } from '../lib/movementTheory';
import {
  VERIFICATION_STATUS_META,
  formatCoreWing,
  formatTrifix,
  getSafeHref,
  getShortVideoLinkLabel,
  getYouTubeWatchUrlAtTime,
  parseCharacterFranchise,
  parseTimestampToSeconds,
  resolveEntryVerificationStatus,
  resolveVideoSource,
} from '../lib/validation';
import type {
  ContentVisibility,
  EnneagramEntry,
  VideoNoteFile,
  VideoTimestampNote,
} from '../types/enneagram';
import { PortraitImage } from './PortraitImage';
import { SiteIcon } from './SiteIcon';
import { VideoTranscriptPanel } from './VideoTranscriptPanel';

interface DisplayVideoNoteFile {
  id: string | null;
  key: string;
  videoUrl: string;
  title: string;
  triadSummary: string;
  notes: string;
  visibility: ContentVisibility;
  timestamps: VideoTimestampNote[];
  createdBy?: string;
  createdByName?: string;
}

interface EntryDetailModalProps {
  entry: EnneagramEntry;
  canEdit: boolean;
  currentUserUid?: string | null;
  isOwner?: boolean;
  allowCardDownload?: boolean;
  exporting?: boolean;
  onClose: () => void;
  onCompare?: (entry: EnneagramEntry) => void;
  onAnalyzeInTool?: (entry: EnneagramEntry) => void;
  onExportCard: (entry: EnneagramEntry) => void;
  onEdit: (entry: EnneagramEntry) => void;
  onToggleArchive: (entry: EnneagramEntry) => void;
  onToggleVerification?: (entry: EnneagramEntry) => Promise<void> | void;
  onSetEntryVideoVisibility?: (entryId: string, videoVisibility: ContentVisibility) => Promise<void>;
  onSetVideoNoteVisibility?: (
    entryId: string,
    noteId: string,
    visibility: ContentVisibility,
  ) => Promise<VideoNoteFile>;
  onDelete: (entry: EnneagramEntry) => void;
  onDeleteVideoNote?: (entryId: string, noteId: string) => Promise<void>;
}

export function EntryDetailModal({
  entry,
  canEdit,
  currentUserUid = null,
  isOwner = false,
  allowCardDownload = true,
  exporting = false,
  onClose,
  onCompare,
  onAnalyzeInTool,
  onExportCard,
  onEdit,
  onToggleArchive,
  onToggleVerification,
  onSetEntryVideoVisibility,
  onSetVideoNoteVisibility,
  onDelete,
  onDeleteVideoNote,
}: EntryDetailModalProps) {
  const isArchived = entry.visibility === 'archived';
  const isFictional = entry.category === 'Fictional Characters';
  const characterMeta = isFictional ? parseCharacterFranchise(entry) : null;
  const resolvedVerification = resolveEntryVerificationStatus(entry);
  const verificationMeta = VERIFICATION_STATUS_META[resolvedVerification];
  const [togglingVerification, setTogglingVerification] = useState(false);
  const [togglingVideoVisibility, setTogglingVideoVisibility] = useState(false);
  const [togglingNoteVisId, setTogglingNoteVisId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [selectedNoteKey, setSelectedNoteKey] = useState<string>('');
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [activeClipIndex, setActiveClipIndex] = useState<number | null>(null);
  const [activeStartSeconds, setActiveStartSeconds] = useState<number | null>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const isClosingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  const coreWing = formatCoreWing(entry.core, entry.wing);
  const trifixDisplay = formatTrifix(entry.trifix, entry.trifixWings);
  const tritypeProfile = findTritypeProfile(entry.trifix);
  const orderedTritype = getOrderedTritypeBreakdown(entry.trifix);

  const videoNoteList = useMemo<DisplayVideoNoteFile[]>(() => {
    const saved = entry.videoNotes ?? [];
    if (saved.length > 0) {
      return saved.map((note) => ({
        id: note.id,
        key: note.id,
        videoUrl: note.videoUrl,
        title: note.title,
        triadSummary: note.triadSummary,
        notes: note.notes,
        visibility: note.visibility === 'admin_only' ? 'admin_only' : 'public',
        timestamps: note.timestamps ?? [],
        createdBy: note.createdBy,
        createdByName: note.createdByName || 'Editor',
      }));
    }
    if (entry.typingVideoUrl || (entry.videoTimestamps?.length ?? 0) > 0) {
      return [
        {
          id: null,
          key: 'legacy',
          videoUrl: entry.typingVideoUrl,
          title: '',
          triadSummary: '',
          notes: '',
          visibility: entry.videoVisibility === 'admin_only' ? 'admin_only' : 'public',
          timestamps: entry.videoTimestamps ?? [],
        },
      ];
    }
    return [];
  }, [entry.videoNotes, entry.typingVideoUrl, entry.videoTimestamps, entry.videoVisibility]);

  const activeVideoNote = useMemo(() => {
    if (videoNoteList.length === 0) return null;
    return videoNoteList.find((item) => item.key === selectedNoteKey) ?? videoNoteList[0];
  }, [videoNoteList, selectedNoteKey]);

  const activeVideoUrl = activeVideoNote?.videoUrl ?? '';
  const videoSource = resolveVideoSource(activeVideoUrl, activeStartSeconds);
  const safeVideoHref = getSafeHref(activeVideoUrl);
  const clips = activeVideoNote?.timestamps ?? [];
  const hasEvidenceBreakdown =
    entry.coreEvidence.trim().length > 0 ||
    entry.trifixEvidence.trim().length > 0 ||
    entry.subtypeNotes.trim().length > 0 ||
    entry.notes.trim().length > 0;

  useEffect(() => {
    setSelectedNoteKey('');
    setConfirmDeleteNoteId(null);
    setActiveClipIndex(null);
    setActiveStartSeconds(null);
  }, [entry.id]);

  useEffect(() => {
    setActiveClipIndex(null);
    setActiveStartSeconds(null);
    setConfirmDeleteNoteId(null);
  }, [activeVideoNote?.key]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const requestClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onCloseRef.current();
    }, 170);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') requestClose();
    }
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [requestClose]);

  async function handleCopyLink() {
    const shareUrl = `${window.location.origin}/entry/${encodeURIComponent(entry.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto ${
        isClosing ? 'backdrop-exit pointer-events-none' : 'backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        className={`rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-line)] w-full max-w-4xl max-h-[94dvh] sm:max-h-[92dvh] overflow-y-auto surface-elevation min-w-0 ${
          isClosing ? 'modal-exit' : 'modal-enter'
        }`}
      >
        <div className="sticky top-0 z-10 bg-[var(--bg-surface-elevated)] border-b border-[var(--border-line)] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
            <span className="font-mono text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {entry.category}
            </span>
            {canEdit && (
              <span
                className={`px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider border ${
                  entry.visibility === 'published'
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--draft-text,var(--text-secondary))]'
                }`}
              >
                {entry.visibility === 'published' ? 'PUBLIC' : 'ADMIN ONLY'}
              </span>
            )}
            {entry.visibility === 'draft' && (
              <span className="text-xs font-mono text-[var(--draft-text)] whitespace-nowrap">· Draft</span>
            )}
            {isArchived && (
              <span className="text-xs font-mono text-[var(--text-muted)] whitespace-nowrap">· Archived</span>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0 max-w-full">
            {onAnalyzeInTool && (
              <button
                type="button"
                onClick={() => onAnalyzeInTool(entry)}
                title="Open this profile & video directly in the Typing Tool"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs text-xs font-medium text-[var(--accent-text)] bg-[var(--accent-soft)] border border-[var(--accent-border)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Analyze in Tool</span>
              </button>
            )}
            {onCompare && (
              <button
                type="button"
                onClick={() => onCompare(entry)}
                title="Compare with another entry"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <SiteIcon slot="catalog.compare" className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span className="hidden sm:inline">Compare</span>
              </button>
            )}
            {(canEdit || allowCardDownload) && (
              <button
                type="button"
                onClick={() => onExportCard(entry)}
                disabled={exporting}
                title="Download card image"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent-text)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                {exporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-text)]" />
                    <span className="hidden sm:inline">Downloading...</span>
                  </>
                ) : (
                  <>
                    <SiteIcon slot="catalog.download" className="w-3.5 h-3.5" strokeWidth={1.7} />
                    <span className="hidden sm:inline">Download card</span>
                  </>
                )}
              </button>
            )}
            {entry.visibility === 'published' && (
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Copy link</span>
                  </>
                )}
              </button>
            )}
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(entry)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleArchive(entry)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isArchived ? (
                    <>
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Restore</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Archive</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(entry)}
                  aria-label="Delete"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close"
              className="p-1.5 rounded-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-7 sm:gap-8 items-start">
            <div className="md:col-span-5">
              <div className="group rounded-lg overflow-hidden border border-[var(--border-line)] shadow-md">
                <PortraitImage
                  src={entry.imageUrl}
                  name={entry.name}
                  altText={`${entry.name} — Enneagram ${coreWing}${trifixDisplay ? ` ${trifixDisplay}` : ''} (${entry.instincts}) dossier portrait`}
                  aspectClass="aspect-square"
                  eager
                  fetchPriority="high"
                  fallbackSrc={
                    entry.visibility === 'published'
                      ? `/api/entries/${encodeURIComponent(entry.id)}/portrait`
                      : undefined
                  }
                />
              </div>
            </div>

            <div className="md:col-span-7 flex flex-col">
              <h2
                id="entry-detail-title"
                className="font-masthead text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.15] text-balance text-center"
              >
                {characterMeta ? characterMeta.displayName : entry.name}
              </h2>
              {characterMeta?.franchise ? (
                <p className="mt-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)] text-center">
                  {characterMeta.franchise}
                </p>
              ) : (
                entry.subtitle && (
                  <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed max-w-[52ch] mx-auto text-center">
                    {entry.subtitle}
                  </p>
                )
              )}

              <p className="mt-3 flex flex-wrap items-center justify-center gap-2 font-mono text-sm tabular-nums">
                <span className="font-medium text-[var(--accent-text)]">{coreWing}</span>
                {trifixDisplay && (
                  <>
                    <span className="text-[var(--text-muted)]/60" aria-hidden="true">·</span>
                    <span className="text-[var(--text-primary)]">{trifixDisplay}</span>
                  </>
                )}
                <span className="text-[var(--text-muted)]/60" aria-hidden="true">·</span>
                <span className="text-[var(--text-secondary)]">{entry.instincts}</span>
              </p>

              <dl className="mt-7 border-t border-[var(--border-line)] divide-y divide-[var(--border-line)]">
                <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                  <dt className="text-xs text-[var(--text-muted)]">Type</dt>
                  <dd className="col-span-2 font-mono text-lg font-medium text-[var(--accent-text)] tabular-nums">
                    {coreWing}
                  </dd>
                </div>
                <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                  <dt className="text-xs text-[var(--text-muted)]">Three-type pattern</dt>
                  <dd className="col-span-2">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span
                        className={`font-mono text-sm font-medium tabular-nums ${
                          trifixDisplay ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {trifixDisplay || 'Core only (not assigned)'}
                      </span>
                      {tritypeProfile && (
                        <span className="font-serif text-sm font-semibold text-[var(--accent-text)]">
                          {tritypeProfile.title}
                        </span>
                      )}
                    </div>
                    {orderedTritype && (
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {orderedTritype.formula}
                      </p>
                    )}
                    {tritypeProfile && (
                      <div className="mt-1.5 space-y-0.5 text-xs leading-snug">
                        <p className="text-[var(--text-secondary)]">
                          <span className="font-mono text-[10px] uppercase text-[var(--accent-text)] mr-1">
                            Virtue:
                          </span>
                          {tritypeProfile.giftSummary}
                        </p>
                        <p className="text-[var(--text-muted)]">
                          <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] mr-1">
                            Fixation:
                          </span>
                          {tritypeProfile.issueSummary}
                        </p>
                      </div>
                    )}
                  </dd>
                </div>
                <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                  <dt className="text-xs text-[var(--text-muted)]">Instincts</dt>
                  <dd className="col-span-2 font-mono text-sm font-medium text-[var(--text-primary)]">
                    {entry.instincts}
                  </dd>
                </div>
                {formatWingsOfMovementLines(entry.wingsOfMovement).length > 0 && (
                  <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                    <dt className="text-xs text-[var(--text-muted)]">Wings of movement</dt>
                    <dd className="col-span-2 space-y-0.5 font-mono text-xs sm:text-sm font-medium text-[var(--text-primary)] tabular-nums">
                      {formatWingsOfMovementLines(entry.wingsOfMovement).map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </dd>
                  </div>
                )}
                {(entry.fixationSteps ?? '').trim() && (
                  <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                    <dt className="text-xs text-[var(--text-muted)]">Fixation steps</dt>
                    <dd className="col-span-2">
                      <p className="font-mono text-sm font-medium text-[var(--accent-text)] tabular-nums">
                        {(entry.fixationSteps ?? '').trim()}
                      </p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                        x = 9 (Attaching) · y = 3 (Asserting) · z = 6 (Reacting)
                      </p>
                    </dd>
                  </div>
                )}
                <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                  <dt className="text-xs text-[var(--text-muted)]">Category</dt>
                  <dd className="col-span-2 text-sm text-[var(--text-primary)]">{entry.category}</dd>
                </div>
                <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                  <dt className="text-xs text-[var(--text-muted)]">Record Status</dt>
                  <dd className="col-span-2 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-[var(--text-primary)]">
                        {verificationMeta.label}
                      </span>
                      {canEdit && onToggleVerification && (
                        <button
                          type="button"
                          disabled={togglingVerification}
                          onClick={() => {
                            setTogglingVerification(true);
                            Promise.resolve(onToggleVerification(entry)).finally(() =>
                              setTogglingVerification(false),
                            );
                          }}
                          className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {togglingVerification
                            ? 'Updating...'
                            : resolvedVerification === 'verified'
                              ? 'Mark as not confirmed'
                              : 'Mark as confirmed'}
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] leading-snug">
                      {verificationMeta.sublabel}.
                    </p>
                  </dd>
                </div>
                {entry.sourceCredit && (
                  <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                    <dt className="text-xs text-[var(--text-muted)]">Source</dt>
                    <dd className="col-span-2 text-sm text-[var(--text-primary)]">{entry.sourceCredit}</dd>
                  </div>
                )}
                <div className="py-3 grid grid-cols-3 gap-4 items-baseline">
                  <dt className="text-xs text-[var(--text-muted)]">
                    {videoNoteList.length > 1 ? 'Videos' : 'Video'}
                  </dt>
                  <dd className="col-span-2">
                    {safeVideoHref ? (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <a
                          href={safeVideoHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-mono text-[var(--accent-text)] hover:underline break-words [overflow-wrap:anywhere]"
                        >
                          <Play className="w-3.5 h-3.5 shrink-0" />
                          <span>{getShortVideoLinkLabel(safeVideoHref) || 'Open video'}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        {videoNoteList.length > 1 && (
                          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                            ({videoNoteList.length} files)
                          </span>
                        )}
                        {canEdit && (
                          onSetEntryVideoVisibility ? (
                            <button
                              type="button"
                              disabled={togglingVideoVisibility}
                              onClick={() => {
                                const nextVis: ContentVisibility =
                                  entry.videoVisibility === 'admin_only' ? 'public' : 'admin_only';
                                setTogglingVideoVisibility(true);
                                void Promise.resolve(
                                  onSetEntryVideoVisibility(entry.id, nextVis),
                                ).finally(() => setTogglingVideoVisibility(false));
                              }}
                              title="Toggle primary typing video link visibility"
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider border cursor-pointer disabled:opacity-50 ${
                                entry.videoVisibility === 'admin_only'
                                  ? 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--draft-text,var(--text-secondary))]'
                                  : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                              }`}
                            >
                              {entry.videoVisibility === 'admin_only' ? (
                                <Lock className="w-2.5 h-2.5" />
                              ) : (
                                <Globe className="w-2.5 h-2.5" />
                              )}
                              {togglingVideoVisibility
                                ? 'Saving...'
                                : entry.videoVisibility === 'admin_only'
                                  ? 'ADMIN ONLY'
                                  : 'PUBLIC'}
                            </button>
                          ) : (
                            <span className="font-mono text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 border border-[var(--border-line)] text-[var(--text-muted)]">
                              {entry.videoVisibility === 'admin_only' ? 'ADMIN ONLY' : 'PUBLIC'}
                            </span>
                          )
                        )}
                      </div>
                    ) : !canEdit && entry.videoRestricted ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[var(--border-line)] bg-[var(--bg-section)] font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        <Lock className="w-3 h-3 shrink-0" />
                        Admin-only video
                      </span>
                    ) : (
                      <span className="text-sm text-[var(--text-muted)]">—</span>
                    )}
                  </dd>
                </div>
              </dl>

              {hasEvidenceBreakdown && (
                <div className="mt-6 pt-5 border-t border-[var(--border-line)] space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                      Why this profile fits
                    </h3>
                    {entry.sourceCredit && (
                      <span className="font-mono text-[11px] text-[var(--text-muted)] break-words">
                        Source: {entry.sourceCredit}
                      </span>
                    )}
                  </div>

                  {entry.coreEvidence.trim() && (
                    <div className="p-3.5 bg-[var(--bg-section)] border border-[var(--border-line)]">
                      <h4 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                        Type ({coreWing})
                      </h4>
                      <p className="text-sm leading-[1.62] max-w-[66ch] text-[var(--text-primary)] whitespace-pre-wrap editorial-justify">
                        {entry.coreEvidence}
                      </p>
                    </div>
                  )}

                  {entry.trifixEvidence.trim() && (
                    <div className="p-3.5 bg-[var(--bg-section)] border border-[var(--border-line)]">
                      <h4 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                        {trifixDisplay ? `Three-type pattern (${trifixDisplay})` : 'Three-type pattern'}
                      </h4>
                      <p className="text-sm leading-[1.62] max-w-[66ch] text-[var(--text-primary)] whitespace-pre-wrap editorial-justify">
                        {entry.trifixEvidence}
                      </p>
                    </div>
                  )}

                  {entry.subtypeNotes.trim() && (
                    <div className="p-3.5 bg-[var(--bg-section)] border border-[var(--border-line)]">
                      <h4 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                        Subtype Notes ({entry.instincts})
                      </h4>
                      <p className="text-sm leading-[1.62] max-w-[66ch] text-[var(--text-primary)] whitespace-pre-wrap editorial-justify">
                        {entry.subtypeNotes}
                      </p>
                    </div>
                  )}

                  {entry.notes.trim() && (
                    <div className="pt-1">
                      <h4 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                        Editorial Notes
                      </h4>
                      <p className="text-sm leading-[1.62] max-w-[66ch] text-[var(--text-primary)] whitespace-pre-wrap editorial-justify">
                        {entry.notes}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {activeVideoNote && (
            <div className="mt-8 pt-6 border-t border-[var(--border-line)] space-y-5">
              {/* Video Note File Header & Switcher */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                    <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                      Video Note Files ({videoNoteList.length})
                    </h3>
                  </div>

                  {canEdit &&
                    activeVideoNote.id &&
                    onSetVideoNoteVisibility &&
                    (isOwner ||
                      (Boolean(currentUserUid) &&
                        activeVideoNote.createdBy === currentUserUid)) && (
                      <button
                        type="button"
                        disabled={togglingNoteVisId === activeVideoNote.id}
                        onClick={() => {
                          const targetId = activeVideoNote.id;
                          if (!targetId) return;
                          const nextVis: ContentVisibility =
                            activeVideoNote.visibility === 'public' ? 'admin_only' : 'public';
                          setTogglingNoteVisId(targetId);
                          void Promise.resolve(
                            onSetVideoNoteVisibility(entry.id, targetId, nextVis),
                          ).finally(() => setTogglingNoteVisId(null));
                        }}
                        title="Toggle visibility of this video note file"
                        className={`inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] uppercase tracking-wider border cursor-pointer disabled:opacity-50 ${
                          activeVideoNote.visibility === 'public'
                            ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--draft-text,var(--text-secondary))]'
                        }`}
                      >
                        {activeVideoNote.visibility === 'public' ? (
                          <Globe className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        {togglingNoteVisId === activeVideoNote.id
                          ? 'Saving...'
                          : activeVideoNote.visibility === 'public'
                            ? 'PUBLIC'
                            : 'ADMIN ONLY'}
                      </button>
                    )}

                  {canEdit &&
                    onDeleteVideoNote &&
                    activeVideoNote.id &&
                    (isOwner ||
                      (Boolean(currentUserUid) &&
                        activeVideoNote.createdBy === currentUserUid)) && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {confirmDeleteNoteId === activeVideoNote.id ? (
                        <>
                          <button
                            type="button"
                            disabled={deletingNoteId === activeVideoNote.id}
                            onClick={async () => {
                              const targetId = activeVideoNote.id;
                              if (!targetId) return;
                              setDeletingNoteId(targetId);
                              try {
                                await onDeleteVideoNote(entry.id, targetId);
                                setConfirmDeleteNoteId(null);
                              } finally {
                                setDeletingNoteId(null);
                              }
                            }}
                            className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] cursor-pointer disabled:opacity-50"
                          >
                            {deletingNoteId === activeVideoNote.id ? 'Deleting...' : 'Confirm delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteNoteId(null)}
                            className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteNoteId(activeVideoNote.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete file
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {videoNoteList.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {videoNoteList.map((noteFile, index) => {
                      const isSelected = activeVideoNote.key === noteFile.key;
                      const label =
                        noteFile.title.trim() ||
                        getShortVideoLinkLabel(noteFile.videoUrl) ||
                        `Video ${index + 1}`;
                      return (
                        <button
                          key={noteFile.key}
                          type="button"
                          onClick={() => setSelectedNoteKey(noteFile.key)}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                              : 'bg-[var(--bg-section)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <span className="truncate max-w-[200px]">{label}</span>
                          {canEdit && (
                            <span
                              className={`font-mono text-[9px] uppercase tracking-wider px-1 border ${
                                isSelected
                                  ? 'border-[var(--accent-fg)]/40 text-[var(--accent-fg)]'
                                  : 'border-[var(--border-line)] text-[var(--text-muted)]'
                              }`}
                            >
                              {noteFile.visibility === 'public' ? 'PUBLIC' : 'ADMIN ONLY'}
                            </span>
                          )}
                          {noteFile.createdByName && (
                            <span
                              className={`text-[10px] truncate max-w-[110px] ${
                                isSelected ? 'text-[var(--accent-fg)]/80' : 'text-[var(--text-muted)]'
                              }`}
                            >
                              · {noteFile.createdByName}
                            </span>
                          )}
                          <span
                            className={`font-mono text-[10px] tabular-nums ${
                              isSelected ? 'text-[var(--accent-fg)]/80' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {noteFile.timestamps.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {(activeVideoNote.title.trim() || safeVideoHref || activeVideoNote.createdByName) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border border-[var(--border-line)] bg-[var(--bg-bar)]">
                    <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="font-serif text-base font-medium text-[var(--text-primary)] leading-snug break-words">
                        {activeVideoNote.title.trim() || getShortVideoLinkLabel(safeVideoHref ?? '') || 'Video analysis'}
                      </span>
                      {activeVideoNote.createdByName && (
                        <span className="font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                          by {activeVideoNote.createdByName}
                        </span>
                      )}
                      {canEdit && (
                        <span
                          className={`font-mono text-[9.5px] uppercase tracking-wider px-1.5 py-0.2 border ${
                            activeVideoNote.visibility === 'public'
                              ? 'border-[var(--accent-border)] text-[var(--accent-text)]'
                              : 'border-[var(--border-strong)] text-[var(--draft-text,var(--text-muted))]'
                          }`}
                        >
                          {activeVideoNote.visibility === 'public' ? 'PUBLIC' : 'ADMIN ONLY'}
                        </span>
                      )}
                    </div>
                    {safeVideoHref && (
                      <a
                        href={safeVideoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-text)] hover:underline shrink-0"
                      >
                        <Play className="w-3 h-3 shrink-0" />
                        <span>{getShortVideoLinkLabel(safeVideoHref) || 'Open video'}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              {videoSource && videoSource.kind === 'iframe' && (
                <div className="aspect-video w-full rounded-lg bg-black overflow-hidden border border-[var(--border-line)] shadow-lg">
                  <iframe
                    key={`${entry.id}-${activeVideoNote.key}-${videoSource.id}-${activeStartSeconds ?? 'init'}`}
                    src={videoSource.embedUrl}
                    title={activeVideoNote.title.trim() || `${entry.name} typing video`}
                    className="w-full h-full border-0"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}

              {videoSource && videoSource.kind === 'video' && (
                <div className="aspect-video w-full rounded-lg bg-black overflow-hidden border border-[var(--border-line)] shadow-lg">
                  <video
                    ref={htmlVideoRef}
                    key={`${entry.id}-${activeVideoNote.key}-${videoSource.src}`}
                    controls
                    src={videoSource.src}
                    className="w-full h-full object-contain bg-black"
                  />
                </div>
              )}

              {(activeVideoNote.triadSummary.trim() || activeVideoNote.notes.trim()) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeVideoNote.triadSummary.trim() && (
                    <div
                      className={`p-3.5 bg-[var(--bg-section)] border border-[var(--border-line)] ${
                        activeVideoNote.notes.trim() ? '' : 'md:col-span-2'
                      }`}
                    >
                      <h4 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                        Video Type-Group Notes
                      </h4>
                      <p className="text-sm leading-[1.62] max-w-[66ch] text-[var(--text-primary)] whitespace-pre-wrap editorial-justify">
                        {activeVideoNote.triadSummary}
                      </p>
                    </div>
                  )}
                  {activeVideoNote.notes.trim() && (
                    <div
                      className={`p-3.5 bg-[var(--bg-section)] border border-[var(--border-line)] ${
                        activeVideoNote.triadSummary.trim() ? '' : 'md:col-span-2'
                      }`}
                    >
                      <h4 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                        Notes for This Video
                      </h4>
                      <p className="text-sm leading-[1.62] max-w-[66ch] text-[var(--text-primary)] whitespace-pre-wrap editorial-justify">
                        {activeVideoNote.notes}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {safeVideoHref && (
                <VideoTranscriptPanel
                  videoUrl={activeVideoUrl}
                  videoTitle={activeVideoNote.title}
                  canEdit={canEdit}
                  compact
                  onJumpToTime={(sec) => {
                    setActiveStartSeconds(sec);
                    if (htmlVideoRef.current) {
                      htmlVideoRef.current.currentTime = sec;
                      void htmlVideoRef.current.play().catch(() => {});
                    }
                  }}
                />
              )}

              {clips.length > 0 && (
                <div className="border border-[var(--border-line)] bg-[var(--bg-section)]">
                  <div className="px-4 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      <h3 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-primary)]">
                        Timestamped Clip Notes ({clips.length})
                      </h3>
                    </div>
                    {videoSource && videoSource.kind !== 'external' && (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        Click a timestamp to jump
                      </span>
                    )}
                  </div>
                  <ul className="divide-y divide-[var(--border-line)]">
                    {clips.map((clip, idx) => {
                      const seconds = parseTimestampToSeconds(clip.time);
                      const isActive = activeClipIndex === idx;
                      const canJumpInline = Boolean(videoSource && videoSource.kind !== 'external' && seconds !== null);
                      const jumpUrl =
                        safeVideoHref && seconds !== null
                          ? getYouTubeWatchUrlAtTime(activeVideoUrl, seconds) ?? safeVideoHref
                          : safeVideoHref;

                      return (
                        <li
                          key={`${idx}-${clip.time}`}
                          className={`px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                            isActive ? 'bg-[var(--accent-soft)]' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {canJumpInline && seconds !== null ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveClipIndex(idx);
                                  setActiveStartSeconds(seconds);
                                  if (htmlVideoRef.current) {
                                    htmlVideoRef.current.currentTime = seconds;
                                    void htmlVideoRef.current.play().catch(() => {});
                                  }
                                }}
                                className={`shrink-0 px-2 py-0.5 font-mono text-xs tabular-nums border transition-colors cursor-pointer ${
                                  isActive
                                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                                    : 'bg-[var(--bg-surface)] text-[var(--accent-text)] border-[var(--accent-border)] hover:bg-[var(--accent-soft)]'
                                }`}
                              >
                                {clip.time}
                              </button>
                            ) : (
                              <span className="shrink-0 px-2 py-0.5 font-mono text-xs tabular-nums border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
                                {clip.time || '—'}
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--text-primary)]">
                                {clip.label}
                              </p>
                              {clip.triadPoints && clip.triadPoints.length > 0 && (
                                <p className="mt-0.5 font-mono text-[11px] text-[var(--accent-text)]">
                                  {clip.triadPoints.join(' · ')}
                                </p>
                              )}
                              {clip.note && (
                                <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap editorial-justify">
                                  {clip.note}
                                </p>
                              )}
                            </div>
                          </div>
                          {jumpUrl && (
                            <a
                              href={jumpUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Open external link at ${clip.time}`}
                              className="shrink-0 p-1 text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}

          {!activeVideoNote && !canEdit && entry.videoRestricted && (
            <div className="mt-8 pt-6 border-t border-[var(--border-line)]">
              <div className="px-4 py-3 border border-[var(--border-line)] bg-[var(--bg-section)] flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
                <Lock className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" />
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] mr-2">
                    Admin-only video
                  </span>
                  <span>
                    The typing video link and private notes for this profile are restricted to editors.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
