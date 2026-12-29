import {
  BookOpen,
  Check,
  Clock,
  ExternalLink,
  Mail,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WritingSubmissionRecord } from '../lib/firebase';
import { WRITING_SUBMISSION_LIMITS } from '../lib/featuredSubmissionsStore';
import { TRIFIX_REGEX, formatCoreWing, formatTrifix, getSafeHref } from '../lib/validation';
import type { EntrySubmission, SubmissionStatus } from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';

type ArchiveSource = 'writing' | 'typing';
type WritingFilterStatus = 'pending' | 'reviewing' | 'accepted' | 'declined' | 'all';
type TypingFilterStatus = SubmissionStatus | 'all';
type TrackFilter = 'all' | 'academic' | 'poetic';
type ArchiveSort = 'newest' | 'oldest' | 'title';

interface WritingSubmissionsArchivePanelProps {
  writingSubmissions: WritingSubmissionRecord[];
  writingLoading: boolean;
  writingError: string | null;
  typingSubmissions: EntrySubmission[];
  typingLoading: boolean;
  typingError?: string | null;
  searchQuery: string;
  onClearSearch?: () => void;
  onRefreshSubmissions?: () => void;
  onUpdateWritingStatus: (
    id: string,
    status?: WritingSubmissionRecord['status'],
    editorNotes?: string,
  ) => Promise<void>;
  onDeleteWriting: (id: string) => Promise<void>;
  onApproveTyping: (sub: EntrySubmission) => Promise<void>;
  onReviewTyping: (sub: EntrySubmission) => void;
  onRejectTyping: (sub: EntrySubmission) => Promise<void>;
  onDeleteTyping: (sub: EntrySubmission) => void;
}

const WRITING_STATUS_LABEL: Record<WritingSubmissionRecord['status'], string> = {
  pending: 'Pending',
  reviewing: 'Reviewing',
  accepted: 'Approved',
  declined: 'Rejected',
};

const TYPING_STATUS_LABEL: Record<SubmissionStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

function safeDateTimestamp(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? ts : 0;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return 'Unknown date';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Unknown date';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(ts));
}

function wordCount(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}

function isPreTyped(sub: EntrySubmission): boolean {
  return Boolean(sub.core && sub.instincts && TRIFIX_REGEX.test(sub.trifix.trim()));
}

function statusBadgeClass(status: string): string {
  if (status === 'accepted' || status === 'approved') {
    return 'border-[var(--border-strong)] bg-[var(--bg-bar)] text-[var(--text-primary)]';
  }
  if (status === 'declined' || status === 'rejected') {
    return 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]';
  }
  if (status === 'reviewing') {
    return 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--draft-text)]';
  }
  return 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]';
}

export function WritingSubmissionsArchivePanel({
  writingSubmissions,
  writingLoading,
  writingError,
  typingSubmissions,
  typingLoading,
  typingError = null,
  searchQuery,
  onClearSearch,
  onRefreshSubmissions,
  onUpdateWritingStatus,
  onDeleteWriting,
  onApproveTyping,
  onReviewTyping,
  onRejectTyping,
  onDeleteTyping,
}: WritingSubmissionsArchivePanelProps) {
  const [source, setSource] = useState<ArchiveSource>('writing');
  const [writingStatus, setWritingStatus] = useState<WritingFilterStatus>('pending');
  const [typingStatus, setTypingStatus] = useState<TypingFilterStatus>('pending');
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('all');
  const [archiveSort, setArchiveSort] = useState<ArchiveSort>('newest');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [selectedWritingIds, setSelectedWritingIds] = useState<Set<string>>(() => new Set());
  const [readingItem, setReadingItem] = useState<WritingSubmissionRecord | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSavedMsg, setNoteSavedMsg] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WritingSubmissionRecord | null>(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const noteTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const writingFilterInitRef = useRef(false);
  const typingFilterInitRef = useRef(false);
  const userPickedWritingFilterRef = useRef(false);

  useEffect(() => {
    setSelectedWritingIds(new Set());
  }, [source, writingStatus, trackFilter]);

  useEffect(() => {
    return () => {
      if (noteTimerRef.current !== null) {
        window.clearTimeout(noteTimerRef.current);
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (noteTimerRef.current !== null) {
      window.clearTimeout(noteTimerRef.current);
      noteTimerRef.current = null;
    }
    if (!readingItem) return;
    setNoteDraft(readingItem.editorNotes ?? '');
    setNoteSavedMsg(false);
  }, [readingItem?.id]);

  useEffect(() => {
    if (!readingItem) return;
    const latest = writingSubmissions.find((item) => item.id === readingItem.id);
    if (!latest) {
      setReadingItem(null);
    } else if (
      latest.status !== readingItem.status ||
      (latest.editorNotes ?? '') !== (readingItem.editorNotes ?? '')
    ) {
      setReadingItem(latest);
    }
  }, [writingSubmissions, readingItem]);

  useEffect(() => {
    if (!readingItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !deleteTarget && !batchDeleteOpen) {
        setReadingItem(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [readingItem, deleteTarget, batchDeleteOpen]);

  const writingCounts = useMemo(
    () => ({
      pending: writingSubmissions.filter((s) => s.status === 'pending').length,
      reviewing: writingSubmissions.filter((s) => s.status === 'reviewing').length,
      accepted: writingSubmissions.filter((s) => s.status === 'accepted').length,
      declined: writingSubmissions.filter((s) => s.status === 'declined').length,
      all: writingSubmissions.length,
    }),
    [writingSubmissions],
  );

  const typingCounts = useMemo(
    () => ({
      pending: typingSubmissions.filter((s) => s.status === 'pending').length,
      approved: typingSubmissions.filter((s) => s.status === 'approved').length,
      rejected: typingSubmissions.filter((s) => s.status === 'rejected').length,
      all: typingSubmissions.length,
    }),
    [typingSubmissions],
  );

  useEffect(() => {
    if (writingLoading || writingCounts.all === 0) return;
    if (!writingFilterInitRef.current) {
      writingFilterInitRef.current = true;
      if (writingCounts.pending === 0) {
        setWritingStatus('all');
      }
      return;
    }
    if (!userPickedWritingFilterRef.current && writingCounts.pending > 0 && writingStatus === 'all') {
      setWritingStatus('pending');
    }
  }, [writingLoading, writingCounts.pending, writingCounts.all, writingStatus]);

  useEffect(() => {
    if (typingLoading || typingFilterInitRef.current || typingCounts.all === 0) return;
    typingFilterInitRef.current = true;
    if (typingCounts.pending === 0) {
      setTypingStatus('all');
    }
  }, [typingLoading, typingCounts.pending, typingCounts.all]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleWriting = useMemo(() => {
    const filtered = writingSubmissions.filter((item) => {
      if (writingStatus !== 'all' && item.status !== writingStatus) return false;
      if (trackFilter !== 'all' && item.category !== trackFilter) return false;
      if (normalizedQuery) {
        const haystack = [
          item.title,
          item.authorName,
          item.email,
          item.category,
          item.authorBio,
          item.socialHandle,
          item.body,
          item.editorNotes ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (archiveSort === 'title') return a.title.localeCompare(b.title);
      const diff = safeDateTimestamp(b.createdAt) - safeDateTimestamp(a.createdAt);
      return archiveSort === 'oldest' ? -diff : diff;
    });
  }, [writingSubmissions, writingStatus, trackFilter, normalizedQuery, archiveSort]);

  const visibleTyping = useMemo(() => {
    const filtered = typingSubmissions.filter((item) => {
      if (typingStatus !== 'all' && item.status !== typingStatus) return false;
      if (normalizedQuery) {
        const haystack = [
          item.name,
          item.subtitle,
          item.category,
          item.core,
          item.trifix,
          item.instincts,
          item.sourceCredit,
          item.notes,
          item.subtypeNotes,
          item.submitterNote,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (archiveSort === 'title') return a.name.localeCompare(b.name);
      const diff = safeDateTimestamp(b.createdAt) - safeDateTimestamp(a.createdAt);
      return archiveSort === 'oldest' ? -diff : diff;
    });
  }, [typingSubmissions, typingStatus, normalizedQuery, archiveSort]);

  function showTransientNotice(msg: string) {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    setStatusNotice(msg);
    noticeTimerRef.current = window.setTimeout(() => {
      setStatusNotice(null);
      noticeTimerRef.current = null;
    }, 4500);
  }

  async function handleSingleWritingStatus(
    id: string,
    status: WritingSubmissionRecord['status'],
    editorNotes?: string,
  ) {
    setBusyId(id);
    setLocalError(null);
    try {
      await onUpdateWritingStatus(id, status, editorNotes);
      setSelectedWritingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      if (status === 'accepted') {
        showTransientNotice('Submission approved — it is now published in Get Featured.');
      } else if (status === 'declined') {
        showTransientNotice('Submission moved to Rejected.');
      } else if (status === 'reviewing') {
        showTransientNotice('Submission marked as Reviewing.');
      } else {
        showTransientNotice('Submission moved back to Pending.');
      }
    } catch {
      setLocalError('Could not update submission status. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveEditorNotes() {
    if (!readingItem || noteSaving || busyId === readingItem.id) return;
    setNoteSaving(true);
    setNoteSavedMsg(false);
    setLocalError(null);
    if (noteTimerRef.current !== null) {
      window.clearTimeout(noteTimerRef.current);
      noteTimerRef.current = null;
    }
    try {
      await onUpdateWritingStatus(readingItem.id, undefined, noteDraft.trim());
      setNoteSavedMsg(true);
      noteTimerRef.current = window.setTimeout(() => {
        setNoteSavedMsg(false);
        noteTimerRef.current = null;
      }, 2200);
    } catch {
      setLocalError('Could not save editor notes. Please try again.');
    } finally {
      setNoteSaving(false);
    }
  }

  async function handleConfirmDeleteWriting() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setLocalError(null);
    try {
      await onDeleteWriting(deleteTarget.id);
      setSelectedWritingIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      if (readingItem?.id === deleteTarget.id) setReadingItem(null);
      setDeleteTarget(null);
    } catch {
      setLocalError('Could not delete submission. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleBatchWritingStatus(status: WritingSubmissionRecord['status']) {
    const ids = [...selectedWritingIds];
    if (ids.length === 0) return;
    setBatchBusy(true);
    setLocalError(null);
    try {
      const results = await Promise.allSettled(ids.map((id) => onUpdateWritingStatus(id, status)));
      const succeeded = ids.filter((_, idx) => results[idx].status === 'fulfilled');
      const failedCount = ids.length - succeeded.length;
      if (succeeded.length > 0) {
        const succeededSet = new Set(succeeded);
        setSelectedWritingIds((prev) => {
          const next = new Set(prev);
          for (const id of succeededSet) next.delete(id);
          return next;
        });
      }
      if (failedCount > 0) {
        setLocalError(
          `Updated ${succeeded.length} of ${ids.length} submissions. Please retry the remaining items.`,
        );
      }
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleConfirmBatchDeleteWriting() {
    const ids = [...selectedWritingIds];
    if (ids.length === 0) return;
    setBatchBusy(true);
    setLocalError(null);
    try {
      const results = await Promise.allSettled(ids.map((id) => onDeleteWriting(id)));
      const succeeded = ids.filter((_, idx) => results[idx].status === 'fulfilled');
      const failedCount = ids.length - succeeded.length;
      if (succeeded.length > 0) {
        const succeededSet = new Set(succeeded);
        setSelectedWritingIds((prev) => {
          const next = new Set(prev);
          for (const id of succeededSet) next.delete(id);
          return next;
        });
      }
      setBatchDeleteOpen(false);
      if (failedCount > 0) {
        setLocalError(
          `Deleted ${succeeded.length} of ${ids.length} submissions. Please retry the remaining items.`,
        );
      }
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleTypingAction(
    sub: EntrySubmission,
    action: () => Promise<void>,
  ) {
    setBusyId(sub.id);
    setLocalError(null);
    try {
      await action();
    } catch {
      setLocalError('Could not update typing submission.');
    } finally {
      setBusyId(null);
    }
  }

  const allWritingSelected =
    visibleWriting.length > 0 && visibleWriting.every((item) => selectedWritingIds.has(item.id));

  const combinedError = localError || (source === 'writing' ? writingError : typingError);

  return (
    <div className="space-y-4">
      {/* Source Switch + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Submission source"
          className="inline-flex border border-[var(--border-strong)] bg-[var(--bg-bar)] divide-x divide-[var(--border-strong)] self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={source === 'writing'}
            onClick={() => setSource('writing')}
            className={`h-9 px-4 inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.13em] transition-colors cursor-pointer ${
              source === 'writing'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>Writing Submissions</span>
            <span className="tabular-nums opacity-85">{writingCounts.all}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={source === 'typing'}
            onClick={() => setSource('typing')}
            className={`h-9 px-4 inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.13em] transition-colors cursor-pointer ${
              source === 'typing'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>Typing Requests</span>
            <span className="tabular-nums opacity-85">{typingCounts.all}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {source === 'writing' && (
            <select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value as TrackFilter)}
              aria-label="Filter by writing track"
              className="h-9 px-3 text-xs font-mono uppercase tracking-wider bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-line)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
            >
              <option value="all">All tracks</option>
              <option value="academic">Academic</option>
              <option value="poetic">Poetic</option>
            </select>
          )}
          <select
            value={archiveSort}
            onChange={(e) => setArchiveSort(e.target.value as ArchiveSort)}
            aria-label="Sort submissions"
            className="h-9 px-3 text-xs font-mono uppercase tracking-wider bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-line)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="title">Sort: Title</option>
          </select>
          {onRefreshSubmissions && (
            <button
              type="button"
              onClick={() => {
                setLocalError(null);
                onRefreshSubmissions();
              }}
              disabled={writingLoading || typingLoading}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-line)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${writingLoading || typingLoading ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Sub-Filter Tabs */}
      {source === 'writing' ? (
        <div className="flex flex-wrap items-center gap-0 border border-[var(--border-line)] bg-[var(--bg-bar)]/70 divide-x divide-[var(--border-line)] w-fit max-w-full overflow-x-auto">
          {(
            [
              { id: 'pending' as WritingFilterStatus, label: 'Pending', count: writingCounts.pending },
              { id: 'reviewing' as WritingFilterStatus, label: 'Reviewing', count: writingCounts.reviewing },
              { id: 'accepted' as WritingFilterStatus, label: 'Approved', count: writingCounts.accepted },
              { id: 'declined' as WritingFilterStatus, label: 'Rejected', count: writingCounts.declined },
              { id: 'all' as WritingFilterStatus, label: 'All', count: writingCounts.all },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                userPickedWritingFilterRef.current = true;
                setWritingStatus(item.id);
              }}
              className={`h-8 px-3 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                writingStatus === item.id
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{item.label}</span>
              <span className="tabular-nums opacity-80">{item.count}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-0 border border-[var(--border-line)] bg-[var(--bg-bar)]/70 divide-x divide-[var(--border-line)] w-fit max-w-full overflow-x-auto">
          {(
            [
              { id: 'pending' as TypingFilterStatus, label: 'Pending', count: typingCounts.pending },
              { id: 'approved' as TypingFilterStatus, label: 'Approved', count: typingCounts.approved },
              { id: 'rejected' as TypingFilterStatus, label: 'Rejected', count: typingCounts.rejected },
              { id: 'all' as TypingFilterStatus, label: 'All', count: typingCounts.all },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTypingStatus(item.id)}
              className={`h-8 px-3 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                typingStatus === item.id
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{item.label}</span>
              <span className="tabular-nums opacity-80">{item.count}</span>
            </button>
          ))}
        </div>
      )}

      {statusNotice && !combinedError && (
        <div
          role="status"
          aria-live="polite"
          className="px-3.5 py-2.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-xs sm:text-sm text-[var(--text-primary)] flex items-center justify-between gap-3"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            aria-label="Dismiss notice"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {combinedError && (
        <div
          role="alert"
          className="p-3.5 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)] flex flex-wrap items-center justify-between gap-3"
        >
          <span>{combinedError}</span>
          {onRefreshSubmissions && (
            <button
              type="button"
              onClick={() => {
                setLocalError(null);
                onRefreshSubmissions();
              }}
              className="h-7 px-2.5 inline-flex items-center gap-1 border border-[var(--danger-border)] bg-[var(--bg-surface)] text-[var(--danger-text)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Try Again
            </button>
          )}
        </div>
      )}

      {/* Writing Submissions List */}
      {source === 'writing' ? (
        writingLoading ? (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-8 text-sm font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Loading writing submissions...
          </div>
        ) : visibleWriting.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--border-line)] p-10 text-center space-y-3">
            <p className="text-sm text-[var(--text-muted)]">
              {normalizedQuery || trackFilter !== 'all'
                ? 'No writing submissions match the current filters.'
                : writingStatus === 'all'
                  ? 'No writing submissions recorded yet.'
                  : `No ${WRITING_STATUS_LABEL[writingStatus].toLowerCase()} writing submissions.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {writingStatus !== 'all' && writingCounts.all > 0 && (
                <button
                  type="button"
                  onClick={() => setWritingStatus('all')}
                  className="h-8 px-3 border border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-primary)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                >
                  View all ({writingCounts.all})
                </button>
              )}
              {(normalizedQuery || trackFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setTrackFilter('all');
                    onClearSearch?.();
                  }}
                  className="h-8 px-3 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Batch selection bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border border-[var(--border-line)] bg-[var(--bg-bar)]">
              <label className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allWritingSelected}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedWritingIds(new Set(visibleWriting.map((s) => s.id)));
                    } else {
                      setSelectedWritingIds(new Set());
                    }
                  }}
                  className="accent-[var(--accent)] w-3.5 h-3.5 cursor-pointer"
                />
                Select all visible ({visibleWriting.length})
              </label>

              {selectedWritingIds.size > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-primary)] tabular-nums">
                    {selectedWritingIds.size} selected
                  </span>
                  <button
                    type="button"
                    disabled={batchBusy}
                    onClick={() => void handleBatchWritingStatus('accepted')}
                    className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3 h-3" />
                    Approve selected
                  </button>
                  <button
                    type="button"
                    disabled={batchBusy}
                    onClick={() => void handleBatchWritingStatus('declined')}
                    className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-3 h-3" />
                    Reject selected
                  </button>
                  <button
                    type="button"
                    disabled={batchBusy}
                    onClick={() => setBatchDeleteOpen(true)}
                    className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:opacity-90 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete selected
                  </button>
                </div>
              )}
            </div>

            {visibleWriting.map((item) => {
              const docHref = getSafeHref(item.documentUrl);
              const busy = busyId === item.id;
              const checked = selectedWritingIds.has(item.id);
              const words = wordCount(item.body);
              const excerpt =
                item.body.length > 260 ? `${item.body.slice(0, 260).trimEnd()}...` : item.body;

              return (
                <article
                  key={item.id}
                  className={`bg-[var(--bg-surface)] border transition-colors p-4 sm:p-5 flex flex-col gap-3.5 ${
                    checked
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-line)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        aria-label={`Select ${item.title}`}
                        onChange={() => {
                          setSelectedWritingIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(item.id)) next.delete(item.id);
                            else next.add(item.id);
                            return next;
                          });
                        }}
                        className="mt-1 accent-[var(--accent)] w-4 h-4 shrink-0 cursor-pointer"
                      />

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums">
                          <span className={`px-1.5 py-0.5 border ${statusBadgeClass(item.status)}`}>
                            {WRITING_STATUS_LABEL[item.status]}
                          </span>
                          <span className="px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/70 text-[var(--text-secondary)]">
                            {item.category === 'academic' ? 'Academic' : 'Poetic'}
                          </span>
                          <span className="text-[var(--text-muted)]">{formatDate(item.createdAt)}</span>
                          {words > 0 && (
                            <span className="text-[var(--text-muted)]">· {words.toLocaleString()} words</span>
                          )}
                        </div>

                        <h3 className="mt-1.5 font-masthead text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-[1.2] break-words">
                          {item.title}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {item.authorName}
                          </span>
                          <a
                            href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Your submission: ${item.title}`)}`}
                            className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline break-all"
                          >
                            <Mail className="w-3 h-3 shrink-0" />
                            {item.email}
                          </a>
                          {item.socialHandle && (
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                              {item.socialHandle}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setReadingItem(item)}
                        className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Read
                      </button>

                      {item.status !== 'accepted' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSingleWritingStatus(item.id, 'accepted')}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}

                      {item.status === 'pending' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSingleWritingStatus(item.id, 'reviewing')}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Review
                        </button>
                      )}

                      {item.status !== 'declined' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSingleWritingStatus(item.id, 'declined')}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      )}

                      {item.status !== 'pending' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSingleWritingStatus(item.id, 'pending')}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                          title="Move back to pending"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Pending
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.title}`}
                        className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:border-[var(--danger-border)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {(excerpt || docHref || item.authorBio) && (
                    <div className="pt-3 border-t border-[var(--border-line)]/80 space-y-2 text-[13.5px] text-[var(--text-secondary)] max-w-[76ch] leading-[1.6]">
                      {excerpt && (
                        <p className="whitespace-pre-wrap break-words font-serif">{excerpt}</p>
                      )}
                      {docHref && (
                        <a
                          href={docHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)] hover:underline break-all"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          Open external draft
                        </a>
                      )}
                      {item.authorBio && (
                        <p className="text-xs text-[var(--text-muted)]">
                          <span className="font-mono text-[10px] uppercase tracking-wider mr-1.5">
                            Bio:
                          </span>
                          {item.authorBio}
                        </p>
                      )}
                      {item.editorNotes && item.editorNotes.trim() && (
                        <p className="text-xs text-[var(--text-secondary)] border-l-2 border-[var(--accent-border)] pl-2.5 py-0.5 bg-[var(--bg-bar)]/45">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] mr-1.5">
                            Editor note:
                          </span>
                          {item.editorNotes}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : typingLoading ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-8 text-sm font-mono uppercase tracking-wider text-[var(--text-muted)]">
          Loading typing requests...
        </div>
      ) : visibleTyping.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--border-line)] p-10 text-center space-y-3">
          <p className="text-sm text-[var(--text-muted)]">
            {normalizedQuery
              ? 'No typing requests match the current search.'
              : typingStatus === 'all'
                ? 'No typing requests yet.'
                : `No ${TYPING_STATUS_LABEL[typingStatus].toLowerCase()} typing requests.`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {typingStatus !== 'all' && typingCounts.all > 0 && (
              <button
                type="button"
                onClick={() => setTypingStatus('all')}
                className="h-8 px-3 border border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-primary)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
              >
                View all ({typingCounts.all})
              </button>
            )}
            {normalizedQuery && onClearSearch && (
              <button
                type="button"
                onClick={onClearSearch}
                className="h-8 px-3 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
              >
                Clear search
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleTyping.map((sub) => {
            const typed = isPreTyped(sub);
            const busy = busyId === sub.id;
            const videoHref = getSafeHref(sub.typingVideoUrl);

            return (
              <article
                key={sub.id}
                className="bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--border-strong)] transition-colors p-4 sm:p-5 flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums">
                      <span className={`px-1.5 py-0.5 border ${statusBadgeClass(sub.status)}`}>
                        {TYPING_STATUS_LABEL[sub.status]}
                      </span>
                      <span className="text-[var(--text-secondary)]">{sub.category}</span>
                      {typed && sub.core ? (
                        <span className="text-[var(--accent-text)] font-semibold">
                          {formatCoreWing(sub.core, sub.wing)} ·{' '}
                          {formatTrifix(sub.trifix, sub.trifixWings)} · {sub.instincts}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">Untyped request</span>
                      )}
                      <span className="text-[var(--text-muted)]">{formatDate(sub.createdAt)}</span>
                    </div>
                    <h3 className="mt-1.5 font-masthead text-lg font-bold text-[var(--text-primary)] leading-snug">
                      {sub.name}
                    </h3>
                    {sub.subtitle && (
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">{sub.subtitle}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {sub.status === 'pending' && (
                      <>
                        {typed ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleTypingAction(sub, () => onApproveTyping(sub))}
                            className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onReviewTyping(sub)}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {typed ? 'Review & Edit' : 'Type & Publish'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleTypingAction(sub, () => onRejectTyping(sub))}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDeleteTyping(sub)}
                      aria-label={`Delete ${sub.name}`}
                      className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:border-[var(--danger-border)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {(sub.notes || sub.submitterNote || videoHref) && (
                  <div className="pt-2.5 border-t border-[var(--border-line)]/80 space-y-1 text-xs text-[var(--text-secondary)] max-w-[72ch] leading-relaxed">
                    {sub.notes && <p className="whitespace-pre-wrap">{sub.notes}</p>}
                    {videoHref && (
                      <a
                        href={videoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline break-all"
                      >
                        {sub.typingVideoUrl}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                    {sub.submitterNote && (
                      <p className="text-[var(--text-muted)]">Submitted by: {sub.submitterNote}</p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Full-Text Reader Modal for Writing Submissions */}
      {readingItem && (
        <div
          className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="writing-reader-title"
          onClick={() => setReadingItem(null)}
        >
          <div
            className="modal-enter w-full max-w-3xl max-h-[88dvh] bg-[var(--bg-surface)] border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[6px] flex flex-col overflow-hidden surface-elevation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-7 py-4 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums">
                  <span className={`px-1.5 py-0.5 border ${statusBadgeClass(readingItem.status)}`}>
                    {WRITING_STATUS_LABEL[readingItem.status]}
                  </span>
                  <span className="text-[var(--accent-text)]">
                    {readingItem.category === 'academic' ? 'Academic Track' : 'Poetic Track'}
                  </span>
                  <span className="text-[var(--text-muted)]">
                    {formatDate(readingItem.createdAt)}
                  </span>
                </div>
                <h2
                  id="writing-reader-title"
                  className="mt-1.5 font-masthead text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-tight break-words"
                >
                  {readingItem.title}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  By <span className="font-semibold text-[var(--text-primary)]">{readingItem.authorName}</span>
                  {readingItem.socialHandle ? ` · ${readingItem.socialHandle}` : ''} ·{' '}
                  <a
                    href={`mailto:${encodeURIComponent(readingItem.email)}?subject=${encodeURIComponent(`Your submission: ${readingItem.title}`)}`}
                    className="text-[var(--accent-text)] hover:underline"
                  >
                    {readingItem.email}
                  </a>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReadingItem(null)}
                aria-label="Close reader"
                className="w-8 h-8 shrink-0 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-7 overflow-y-auto flex-1 space-y-5">
              {getSafeHref(readingItem.documentUrl) && (
                <div className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/60 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-secondary)]">
                    External draft link attached
                  </span>
                  <a
                    href={getSafeHref(readingItem.documentUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)] hover:bg-[var(--accent-soft)] transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Open Document
                  </a>
                </div>
              )}

              {readingItem.body ? (
                <div className="font-serif text-[15px] sm:text-[16px] leading-[1.75] text-[var(--text-primary)] whitespace-pre-wrap break-words max-w-[68ch]">
                  {readingItem.body}
                </div>
              ) : (
                <p className="text-sm italic text-[var(--text-muted)]">
                  No inline text submitted. Review using the external draft link above.
                </p>
              )}

              {readingItem.authorBio && (
                <div className="pt-4 border-t border-[var(--border-line)]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1">
                    Author Bio
                  </p>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {readingItem.authorBio}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-[var(--border-line)] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="writing-editor-notes"
                    className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]"
                  >
                    Internal Editor Notes (Private)
                  </label>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {noteDraft.length}/{WRITING_SUBMISSION_LIMITS.editorNotesMax}
                  </span>
                </div>
                <textarea
                  id="writing-editor-notes"
                  rows={3}
                  maxLength={WRITING_SUBMISSION_LIMITS.editorNotesMax}
                  value={noteDraft}
                  onChange={(e) => {
                    setNoteDraft(e.target.value);
                    if (noteSavedMsg) setNoteSavedMsg(false);
                  }}
                  placeholder="Add private review notes before approving or rejecting..."
                  className="w-full px-3.5 py-2.5 text-sm font-serif bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors resize-y"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Never shown publicly. Saved automatically when you change status.
                  </span>
                  <button
                    type="button"
                    disabled={
                      noteSaving ||
                      busyId === readingItem.id ||
                      noteDraft.trim() === (readingItem.editorNotes ?? '').trim()
                    }
                    onClick={() => void handleSaveEditorNotes()}
                    className="h-7 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {noteSaving ? 'Saving...' : noteSavedMsg ? 'Saved' : 'Save Note'}
                  </button>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-7 py-3.5 border-t border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] tabular-nums">
                ID: {readingItem.id}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {readingItem.status !== 'accepted' && (
                  <button
                    type="button"
                    disabled={busyId === readingItem.id || noteSaving}
                    onClick={() =>
                      void handleSingleWritingStatus(
                        readingItem.id,
                        'accepted',
                        noteDraft.trim(),
                      )
                    }
                    className="h-8 inline-flex items-center gap-1.5 px-3.5 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                )}
                {readingItem.status !== 'reviewing' && readingItem.status !== 'accepted' && (
                  <button
                    type="button"
                    disabled={busyId === readingItem.id || noteSaving}
                    onClick={() =>
                      void handleSingleWritingStatus(
                        readingItem.id,
                        'reviewing',
                        noteDraft.trim(),
                      )
                    }
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Mark Reviewing
                  </button>
                )}
                {readingItem.status !== 'declined' && (
                  <button
                    type="button"
                    disabled={busyId === readingItem.id || noteSaving}
                    onClick={() =>
                      void handleSingleWritingStatus(
                        readingItem.id,
                        'declined',
                        noteDraft.trim(),
                      )
                    }
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                )}
                {readingItem.status !== 'pending' && (
                  <button
                    type="button"
                    disabled={busyId === readingItem.id || noteSaving}
                    onClick={() =>
                      void handleSingleWritingStatus(
                        readingItem.id,
                        'pending',
                        noteDraft.trim(),
                      )
                    }
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Pending
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === readingItem.id || noteSaving}
                  onClick={() => setDeleteTarget(readingItem)}
                  className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:opacity-90 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete submission "${deleteTarget.title}"?`}
          description="This permanently removes the writing submission from the archive."
          confirmLabel="Delete"
          busy={busyId === deleteTarget.id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDeleteWriting()}
        />
      )}

      {batchDeleteOpen && (
        <ConfirmDialog
          title={`Delete ${selectedWritingIds.size} selected submissions?`}
          description="This permanently removes the selected writing submissions from the archive."
          confirmLabel="Delete selected"
          busy={batchBusy}
          onCancel={() => setBatchDeleteOpen(false)}
          onConfirm={() => void handleConfirmBatchDeleteWriting()}
        />
      )}
    </div>
  );
}
