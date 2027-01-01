import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Inbox,
  Layers,
  LayoutGrid,
  List,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { exportEntriesAsCsv, exportEntriesAsJson } from '../lib/export';
import { entryMatchesTritypeSearch, findTritypeProfile, getOrderedTritypeBreakdown } from '../lib/tritypes';
import {
  deleteSubmission,
  deleteWritingSubmission,
  listSubmissions,
  listWritingSubmissions,
  updateSubmissionStatus,
  updateWritingSubmissionStatus,
  type WritingSubmissionRecord,
} from '../lib/firebase';
import {
  CATEGORIES,
  CORE_META,
  CORE_TYPES,
  TRIFIX_REGEX,
  compareEntriesByInstinctOrder,
  compareEntriesByTypeOrder,
  formatCoreWing,
  formatTrifix,
  getSafeHref,
} from '../lib/validation';
import type {
  CoreType,
  DeskTab,
  EnneagramEntry,
  EnneagramEntryInput,
  EntrySubmission,
  EntryVisibility,
  LayoutMode,
  SortMode,
  SubmissionStatus,
} from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialPageHeader } from './EditorialHeader';
import { EntryCard } from './EntryCard';
import { EntryFormModal } from './EntryFormModal';
import { EntryTableView } from './EntryTableView';
import { PortraitImage } from './PortraitImage';
import { WritingSubmissionsArchivePanel } from './WritingSubmissionsArchivePanel';

type CategoryGroupFilter = 'all' | 'popular' | 'community';

const POPULAR_CATEGORY_SET = new Set<string>(
  CATEGORIES.filter((c) => c !== 'Community' && c !== 'Fictional Characters'),
);

const selectCls =
  'appearance-none h-9 pl-3 pr-8 text-xs font-mono uppercase tracking-wider bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-line)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors cursor-pointer';

interface EditorialDeskViewProps {
  activeTab: DeskTab;
  onChangeTab: (tab: DeskTab) => void;
  entries: EnneagramEntry[];
  entriesLoading: boolean;
  refreshingEntries: boolean;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  layoutMode: LayoutMode;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  sortMode: SortMode;
  onChangeSortMode: (mode: SortMode) => void;
  exportingCardId?: string | null;
  onRefreshEntries: () => Promise<void>;
  onCreateEntry: () => void;
  onPublishFromQueue: (input: EnneagramEntryInput) => Promise<void>;
  onOpenDetail: (entry: EnneagramEntry) => void;
  onEditEntry: (entry: EnneagramEntry) => void;
  onAnalyzeInTool: (entry: EnneagramEntry) => void;
  onAnalyzeSubmissionInTool: (input: Partial<EnneagramEntryInput>) => void;
  onExportCard: (entry: EnneagramEntry) => void;
  onSetEntryVisibility: (entry: EnneagramEntry, next: EntryVisibility) => Promise<void>;
  onDeleteEntry: (entry: EnneagramEntry) => void;
  onBatchVisibility: (ids: string[], next: EntryVisibility) => Promise<void>;
  onBatchDeleteEntries: (ids: string[]) => Promise<void>;
  onOpenStudio?: () => void;
  onOpenTypingManager?: () => void;
}

function isPreTyped(sub: EntrySubmission): boolean {
  const trimmedTrifix = sub.trifix.trim();
  return Boolean(
    sub.core &&
      sub.instincts &&
      (trimmedTrifix === '' || TRIFIX_REGEX.test(trimmedTrifix)),
  );
}

function matchesCategoryGroup(category: string, filter: CategoryGroupFilter): boolean {
  if (category === 'Fictional Characters') return false;
  if (filter === 'all') return true;
  if (filter === 'community') return category === 'Community';
  return POPULAR_CATEGORY_SET.has(category);
}

function toEntryInput(sub: EntrySubmission): EnneagramEntryInput {
  const typed = isPreTyped(sub);
  return {
    name: sub.name,
    subtitle: sub.subtitle,
    category: sub.category,
    imageUrl: sub.imageUrl,
    core: typed && sub.core ? sub.core : '4',
    wing: typed ? sub.wing : '',
    trifix: typed ? sub.trifix.trim() : '',
    trifixWings: typed && sub.trifix.trim() ? sub.trifixWings : '',
    instincts: typed && sub.instincts ? sub.instincts : 'sx/sp',
    expandedInstincts: typed ? sub.expandedInstincts ?? '' : '',
    typingVideoUrl: sub.typingVideoUrl,
    subtypeNotes: sub.subtypeNotes,
    sourceCredit: sub.sourceCredit,
    notes: sub.notes,
    visibility: 'published',
    verificationStatus: '',
  };
}

export function EditorialDeskView({
  activeTab,
  onChangeTab,
  entries,
  entriesLoading,
  refreshingEntries,
  searchInputRef,
  layoutMode,
  onChangeLayoutMode,
  sortMode,
  onChangeSortMode,
  exportingCardId = null,
  onRefreshEntries,
  onCreateEntry,
  onPublishFromQueue,
  onOpenDetail,
  onEditEntry,
  onAnalyzeInTool,
  onAnalyzeSubmissionInTool,
  onExportCard,
  onSetEntryVisibility,
  onDeleteEntry,
  onBatchVisibility,
  onBatchDeleteEntries,
  onOpenStudio,
  onOpenTypingManager,
}: EditorialDeskViewProps) {
  const [submissions, setSubmissions] = useState<EntrySubmission[]>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [queueStatusFilter, setQueueStatusFilter] = useState<SubmissionStatus>('pending');

  const [writingSubmissions, setWritingSubmissions] = useState<WritingSubmissionRecord[]>([]);
  const [writingLoading, setWritingLoading] = useState(true);
  const [writingError, setWritingError] = useState<string | null>(null);

  // Shared toolbar filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryGroup, setCategoryGroup] = useState<CategoryGroupFilter>('all');
  const [coreFilter, setCoreFilter] = useState<CoreType | 'all' | 'untyped'>('all');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Queue item actions
  const [busySubId, setBusySubId] = useState<string | null>(null);
  const [reviewingSub, setReviewingSub] = useState<EntrySubmission | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [savingReview, setSavingReview] = useState(false);
  const [deleteSubTarget, setDeleteSubTarget] = useState<EntrySubmission | null>(null);

  // Selection states (Drafts/Archive entries + Queue submissions)
  const [selectedEntryIds, setSelectedEntryIds] = useState<Set<string>>(() => new Set());
  const [selectedSubIds, setSelectedSubIds] = useState<Set<string>>(() => new Set());
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchDeleteEntriesOpen, setBatchDeleteEntriesOpen] = useState(false);
  const [batchDeleteSubsOpen, setBatchDeleteSubsOpen] = useState(false);

  const loadQueue = useCallback(async () => {
    setQueueLoading(true);
    setQueueError(null);
    try {
      const items = await listSubmissions();
      setSubmissions(Array.isArray(items) ? items : []);
    } catch (err) {
      const msg = err instanceof Error && err.message.trim()
        ? err.message.trim()
        : 'Could not load typing requests.';
      setQueueError(msg);
    } finally {
      setQueueLoading(false);
    }
  }, []);

  const loadWritingSubmissions = useCallback(async () => {
    setWritingLoading(true);
    setWritingError(null);
    try {
      const items = await listWritingSubmissions();
      setWritingSubmissions(Array.isArray(items) ? items : []);
    } catch (err) {
      const msg = err instanceof Error && err.message.trim()
        ? err.message.trim()
        : 'Could not load writing submissions.';
      setWritingError(msg);
    } finally {
      setWritingLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
    void loadWritingSubmissions();
  }, [loadQueue, loadWritingSubmissions]);

  useEffect(() => {
    if (activeTab === 'submissions' || activeTab === 'queue') {
      void loadQueue();
      void loadWritingSubmissions();
    }
  }, [activeTab, loadQueue, loadWritingSubmissions]);

  useEffect(() => {
    const refreshBoth = () => {
      void loadQueue();
      void loadWritingSubmissions();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshBoth();
      }
    };
    window.addEventListener('focus', refreshBoth);
    window.addEventListener('online', refreshBoth);
    window.addEventListener('compendium:submissions-changed', refreshBoth);
    document.addEventListener('visibilitychange', handleVisibility);

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('compendium-submissions');
      channel.onmessage = refreshBoth;
    } catch {
      channel = null;
    }

    return () => {
      window.removeEventListener('focus', refreshBoth);
      window.removeEventListener('online', refreshBoth);
      window.removeEventListener('compendium:submissions-changed', refreshBoth);
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
    };
  }, [loadQueue, loadWritingSubmissions]);

  useEffect(() => {
    setSelectedEntryIds(new Set());
    setSelectedSubIds(new Set());
  }, [activeTab, queueStatusFilter]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    }
    if (exportMenuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [exportMenuOpen]);

  const draftEntries = useMemo(
    () => entries.filter((e) => e.visibility === 'draft'),
    [entries],
  );
  const archivedEntries = useMemo(
    () => entries.filter((e) => e.visibility === 'archived'),
    [entries],
  );

  const subCounts = useMemo(
    () => ({
      pending: submissions.filter((s) => s.status === 'pending').length,
      approved: submissions.filter((s) => s.status === 'approved').length,
      rejected: submissions.filter((s) => s.status === 'rejected').length,
    }),
    [submissions],
  );

  const writingPendingCount = useMemo(
    () => writingSubmissions.filter((item) => item.status === 'pending').length,
    [writingSubmissions],
  );

  const totalSubmissionsArchive = writingSubmissions.length + submissions.length;
  const totalEditorial = subCounts.pending + draftEntries.length + archivedEntries.length;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filterEntryList = useCallback(
    (source: EnneagramEntry[]) => {
      const filtered = source.filter((entry) => {
        if (!matchesCategoryGroup(entry.category, categoryGroup)) return false;
        if (coreFilter === 'untyped') return false;
        if (coreFilter !== 'all' && entry.core !== coreFilter) return false;
        if (normalizedQuery) {
          const haystack = [
            entry.name,
            entry.subtitle,
            entry.category,
            formatCoreWing(entry.core, entry.wing),
            entry.trifix,
            entry.trifixWings,
            entry.instincts,
            entry.sourceCredit,
            entry.notes,
            entry.subtypeNotes,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(normalizedQuery) && !entryMatchesTritypeSearch(entry.trifix, normalizedQuery)) {
            return false;
          }
        }
        return true;
      });
      return [...filtered].sort((a, b) => {
        if (sortMode === 'type') return compareEntriesByTypeOrder(a, b);
        if (sortMode === 'instinct') return compareEntriesByInstinctOrder(a, b);
        if (sortMode === 'name') return a.name.localeCompare(b.name);
        return Date.parse(b.updatedAt ?? '') - Date.parse(a.updatedAt ?? '');
      });
    },
    [categoryGroup, coreFilter, normalizedQuery, sortMode],
  );

  const visibleDrafts = useMemo(() => filterEntryList(draftEntries), [draftEntries, filterEntryList]);
  const visibleArchived = useMemo(
    () => filterEntryList(archivedEntries),
    [archivedEntries, filterEntryList],
  );
  const visibleEditorialEntries = useMemo(() => {
    if (activeTab === 'drafts') return visibleDrafts;
    if (activeTab === 'archive') return visibleArchived;
    if (activeTab === 'all') return filterEntryList([...draftEntries, ...archivedEntries]);
    return [];
  }, [activeTab, draftEntries, archivedEntries, visibleDrafts, visibleArchived, filterEntryList]);

  const visibleSubmissions = useMemo(() => {
    const targetStatus: SubmissionStatus = activeTab === 'all' ? 'pending' : queueStatusFilter;
    const filtered = submissions.filter((sub) => {
      if (sub.status !== targetStatus) return false;
      if (!matchesCategoryGroup(sub.category, categoryGroup)) return false;
      const typed = isPreTyped(sub);
      if (coreFilter === 'untyped') {
        if (typed) return false;
      } else if (coreFilter !== 'all') {
        if (!typed || sub.core !== coreFilter) return false;
      }
      if (normalizedQuery) {
        const haystack = [
          sub.name,
          sub.subtitle,
          sub.category,
          sub.core,
          sub.trifix,
          sub.instincts,
          sub.sourceCredit,
          sub.notes,
          sub.subtypeNotes,
          sub.submitterNote,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery) && !entryMatchesTritypeSearch(sub.trifix, normalizedQuery)) {
          return false;
        }
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortMode === 'name') return a.name.localeCompare(b.name);
      return Date.parse(b.createdAt ?? '') - Date.parse(a.createdAt ?? '');
    });
  }, [activeTab, submissions, queueStatusFilter, categoryGroup, coreFilter, normalizedQuery, sortMode]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() || categoryGroup !== 'all' || coreFilter !== 'all',
  );

  function resetFilters() {
    setSearchQuery('');
    setCategoryGroup('all');
    setCoreFilter('all');
  }

  async function handleRefreshAll() {
    await Promise.all([onRefreshEntries(), loadQueue(), loadWritingSubmissions()]);
  }

  async function handleUpdateWritingStatus(
    id: string,
    status?: WritingSubmissionRecord['status'],
    editorNotes?: string,
  ) {
    setWritingError(null);
    try {
      await updateWritingSubmissionStatus(id, status, editorNotes);
      setWritingSubmissions((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                ...(status !== undefined ? { status } : {}),
                ...(editorNotes !== undefined ? { editorNotes } : {}),
              }
            : item,
        ),
      );
    } catch (err) {
      setWritingError('Could not update submission.');
      throw err;
    }
  }

  async function handleDeleteWriting(id: string) {
    setWritingError(null);
    try {
      await deleteWritingSubmission(id);
      setWritingSubmissions((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setWritingError('Could not delete submission.');
      throw err;
    }
  }

  // Queue mutations
  async function handleQuickApprove(sub: EntrySubmission) {
    setBusySubId(sub.id);
    setQueueError(null);
    try {
      await onPublishFromQueue(toEntryInput(sub));
      await updateSubmissionStatus(sub.id, 'approved');
      setSubmissions((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, status: 'approved' } : s)),
      );
    } catch {
      setQueueError('Could not approve request.');
    } finally {
      setBusySubId(null);
    }
  }

  async function handleReviewSubmit(data: EnneagramEntryInput) {
    if (!reviewingSub) return;
    setSavingReview(true);
    setReviewError(null);
    try {
      await onPublishFromQueue(data);
      await updateSubmissionStatus(reviewingSub.id, 'approved');
      setSubmissions((prev) =>
        prev.map((s) => (s.id === reviewingSub.id ? { ...s, status: 'approved' } : s)),
      );
      setReviewingSub(null);
    } catch {
      setReviewError('Could not publish entry.');
    } finally {
      setSavingReview(false);
    }
  }

  async function handleRejectSub(sub: EntrySubmission) {
    setBusySubId(sub.id);
    setQueueError(null);
    try {
      await updateSubmissionStatus(sub.id, 'rejected');
      setSubmissions((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, status: 'rejected' } : s)),
      );
      setSelectedSubIds((prev) => {
        const next = new Set(prev);
        next.delete(sub.id);
        return next;
      });
    } catch {
      setQueueError('Could not decline request.');
    } finally {
      setBusySubId(null);
    }
  }

  async function handleConfirmDeleteSub() {
    if (!deleteSubTarget) return;
    setBusySubId(deleteSubTarget.id);
    setQueueError(null);
    try {
      await deleteSubmission(deleteSubTarget.id);
      setSubmissions((prev) => prev.filter((s) => s.id !== deleteSubTarget.id));
      setSelectedSubIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteSubTarget.id);
        return next;
      });
      setDeleteSubTarget(null);
    } catch {
      setQueueError('Could not delete request.');
    } finally {
      setBusySubId(null);
    }
  }

  async function handleBatchRejectSubs() {
    const ids = [...selectedSubIds].filter((id) =>
      submissions.some((s) => s.id === id && s.status === 'pending'),
    );
    if (ids.length === 0) return;
    setBatchBusy(true);
    setQueueError(null);
    try {
      await Promise.all(ids.map((id) => updateSubmissionStatus(id, 'rejected')));
      const idSet = new Set(ids);
      setSubmissions((prev) =>
        prev.map((s) => (idSet.has(s.id) ? { ...s, status: 'rejected' } : s)),
      );
      setSelectedSubIds(new Set());
    } catch {
      setQueueError('Could not decline selected requests.');
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleConfirmBatchDeleteSubs() {
    const ids = [...selectedSubIds];
    if (ids.length === 0) return;
    setBatchBusy(true);
    setQueueError(null);
    try {
      await Promise.all(ids.map((id) => deleteSubmission(id)));
      const idSet = new Set(ids);
      setSubmissions((prev) => prev.filter((s) => !idSet.has(s.id)));
      setSelectedSubIds(new Set());
      setBatchDeleteSubsOpen(false);
    } catch {
      setQueueError('Could not delete selected requests.');
    } finally {
      setBatchBusy(false);
    }
  }

  // Entry selection helpers
  function toggleEntrySelect(id: string) {
    setSelectedEntryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleEntrySelectMany(ids: string[], checked: boolean) {
    setSelectedEntryIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const selectedEntries = useMemo(
    () => visibleEditorialEntries.filter((e) => selectedEntryIds.has(e.id)),
    [visibleEditorialEntries, selectedEntryIds],
  );
  const canBatchPublish = selectedEntries.some((e) => e.visibility !== 'published');
  const canBatchArchive = selectedEntries.some((e) => e.visibility !== 'archived');

  async function handleRunBatchVisibility(next: EntryVisibility) {
    if (selectedEntries.length === 0) return;
    setBatchBusy(true);
    try {
      await onBatchVisibility(
        selectedEntries.map((e) => e.id),
        next,
      );
      setSelectedEntryIds(new Set());
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleConfirmBatchDeleteEntries() {
    if (selectedEntries.length === 0) return;
    setBatchBusy(true);
    try {
      await onBatchDeleteEntries(selectedEntries.map((e) => e.id));
      setSelectedEntryIds(new Set());
      setBatchDeleteEntriesOpen(false);
    } finally {
      setBatchBusy(false);
    }
  }

  const tabs: Array<{ id: DeskTab; label: string; count: number; icon: typeof Inbox }> = [
    { id: 'queue', label: 'Suggestions', count: subCounts.pending, icon: Inbox },
    { id: 'submissions', label: 'Submissions Archive', count: totalSubmissionsArchive, icon: ScrollText },
    { id: 'drafts', label: 'Drafts', count: draftEntries.length, icon: Newspaper },
    { id: 'archive', label: 'Archive', count: archivedEntries.length, icon: Archive },
    { id: 'all', label: 'All editorial', count: totalEditorial, icon: LayoutGrid },
  ];

  const isRefreshing = entriesLoading || refreshingEntries || queueLoading || writingLoading;

  function renderQueueItems() {
    if (queueLoading) {
      return (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-8 text-sm font-mono uppercase tracking-wider text-[var(--text-muted)]">
          Loading typing requests...
        </div>
      );
    }
    if (visibleSubmissions.length === 0) {
      return (
        <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--border-line)] p-10 text-center text-sm text-[var(--text-muted)]">
          {hasActiveFilters
            ? 'No typing requests match the active filters.'
            : `No ${
                activeTab === 'all'
                  ? 'pending'
                  : queueStatusFilter === 'approved'
                    ? 'completed'
                    : queueStatusFilter === 'rejected'
                      ? 'declined'
                      : 'pending'
              } typing requests.`}
        </div>
      );
    }

    const allSubsSelected =
      visibleSubmissions.length > 0 &&
      visibleSubmissions.every((s) => selectedSubIds.has(s.id));

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border border-[var(--border-line)] bg-[var(--bg-bar)]">
          <label className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allSubsSelected}
              onChange={(e) => {
                if (e.target.checked) {
                  setSelectedSubIds(new Set(visibleSubmissions.map((s) => s.id)));
                } else {
                  setSelectedSubIds(new Set());
                }
              }}
              className="accent-[var(--accent)] w-3.5 h-3.5 cursor-pointer"
            />
            Select all visible ({visibleSubmissions.length})
          </label>
          {selectedSubIds.size > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-primary)] tabular-nums">
                {selectedSubIds.size} selected
              </span>
              {submissions.some(
                (s) => selectedSubIds.has(s.id) && s.status === 'pending',
              ) && (
                <button
                  type="button"
                  disabled={batchBusy}
                  onClick={() => void handleBatchRejectSubs()}
                  className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3 h-3" />
                  Decline selected
                </button>
              )}
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => setBatchDeleteSubsOpen(true)}
                className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:opacity-90 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3 h-3" />
                Delete selected
              </button>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {visibleSubmissions.map((sub) => {
            const typed = isPreTyped(sub);
            const coreWing = typed && sub.core ? formatCoreWing(sub.core, sub.wing) : '';
            const videoHref = getSafeHref(sub.typingVideoUrl);
            const busy = busySubId === sub.id;
            const checked = selectedSubIds.has(sub.id);

            return (
              <article
                key={sub.id}
                className={`bg-[var(--bg-surface)] border transition-colors p-4 sm:p-5 flex flex-col gap-3.5 ${
                  checked
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-line)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      aria-label={`Select ${sub.name}`}
                      onChange={() => {
                        setSelectedSubIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(sub.id)) next.delete(sub.id);
                          else next.add(sub.id);
                          return next;
                        });
                      }}
                      className="mt-1 accent-[var(--accent)] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    {sub.imageUrl && (
                      <div className="w-12 h-12 shrink-0 overflow-hidden border border-[var(--border-line)]">
                        <PortraitImage
                          src={sub.imageUrl}
                          name={sub.name}
                          aspectClass="aspect-square"
                          compact
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)] tabular-nums">
                        <span className="px-1.5 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-soft)]">
                          Suggestion · {sub.status}
                        </span>
                        {typed ? (
                          <>
                            <span className="font-semibold">{coreWing}</span>
                            {sub.trifix.trim() && (
                              <>
                                <span className="text-[var(--border-strong)]">·</span>
                                <span
                                  title={(() => {
                                    const prof = findTritypeProfile(sub.trifix);
                                    const ord = getOrderedTritypeBreakdown(sub.trifix);
                                    return prof ? `${prof.title}${ord ? ` · ${ord.formula}` : ''}` : undefined;
                                  })()}
                                >
                                  {formatTrifix(sub.trifix, sub.trifixWings)}
                                </span>
                              </>
                            )}
                            <span className="text-[var(--border-strong)]">·</span>
                            <span>{sub.instincts}</span>
                          </>
                        ) : (
                          <span>Untyped request</span>
                        )}
                        <span className="text-[var(--border-strong)]">·</span>
                        <span className="text-[var(--text-secondary)]">{sub.category}</span>
                      </div>
                      <h3 className="mt-1.5 font-serif text-lg sm:text-xl font-medium text-[var(--text-primary)] leading-[1.2] text-balance break-words">
                        {sub.name}
                      </h3>
                      {sub.subtitle && (
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-snug">
                          {sub.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {sub.status === 'pending' && (
                      <>
                        {typed ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleQuickApprove(sub)}
                              disabled={busy}
                              className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReviewError(null);
                                setReviewingSub(sub);
                              }}
                              disabled={busy}
                              className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewError(null);
                              setReviewingSub(sub);
                            }}
                            disabled={busy}
                            className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Type &amp; publish
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onAnalyzeSubmissionInTool(toEntryInput(sub))}
                          disabled={busy}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          Analyze in Tool
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRejectSub(sub)}
                          disabled={busy}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteSubTarget(sub)}
                      disabled={busy}
                      aria-label={`Delete ${sub.name}`}
                      className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:border-[var(--danger-border)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {(sub.sourceCredit || sub.subtypeNotes || sub.notes || sub.submitterNote || videoHref) && (
                  <div className="pt-3 border-t border-[var(--border-line)] space-y-1.5 text-xs text-[var(--text-secondary)] max-w-[66ch] leading-relaxed">
                    {videoHref && (
                      <a
                        href={videoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline break-words [overflow-wrap:anywhere]"
                      >
                        {sub.typingVideoUrl}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                    {sub.sourceCredit && (
                      <p>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Source:{' '}
                        </span>
                        {sub.sourceCredit}
                      </p>
                    )}
                    {sub.subtypeNotes && (
                      <p className="whitespace-pre-wrap editorial-justify">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Subtype:{' '}
                        </span>
                        {sub.subtypeNotes}
                      </p>
                    )}
                    {sub.notes && <p className="whitespace-pre-wrap editorial-justify">{sub.notes}</p>}
                    {sub.submitterNote && (
                      <p className="text-[var(--text-muted)]">Requested by: {sub.submitterNote}</p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  function renderEntriesBlock(list: EnneagramEntry[], emptyLabel: string) {
    if (entriesLoading) {
      return (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-8 text-sm font-mono uppercase tracking-wider text-[var(--text-muted)]">
          Loading profiles...
        </div>
      );
    }
    if (list.length === 0) {
      return (
        <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--border-line)] p-10 text-center text-sm text-[var(--text-muted)]">
          {hasActiveFilters ? 'No profiles match these filters.' : emptyLabel}
        </div>
      );
    }

    const allInBlockSelected = list.every((e) => selectedEntryIds.has(e.id));

    return (
      <div className="space-y-3">
        {layoutMode === 'grid' && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 border border-[var(--border-line)] bg-[var(--bg-bar)]">
            <label className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allInBlockSelected}
                onChange={(e) =>
                  toggleEntrySelectMany(
                    list.map((item) => item.id),
                    e.target.checked,
                  )
                }
                className="accent-[var(--accent)] w-3.5 h-3.5 cursor-pointer"
              />
              Select all ({list.length})
            </label>
          </div>
        )}

        {layoutMode === 'table' ? (
          <EntryTableView
            entries={list}
            canEdit={true}
            allowCardDownload={true}
            selectedIds={selectedEntryIds}
            exportingCardId={exportingCardId}
            onToggleSelect={toggleEntrySelect}
            onToggleSelectMany={toggleEntrySelectMany}
            onOpen={onOpenDetail}
            onAnalyzeInTool={onAnalyzeInTool}
            onExportCard={onExportCard}
            onEdit={onEditEntry}
            onToggleArchive={(entry) =>
              void onSetEntryVisibility(
                entry,
                entry.visibility === 'archived' ? 'published' : 'archived',
              )
            }
            onDelete={onDeleteEntry}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
            {list.map((entry) => {
              const selected = selectedEntryIds.has(entry.id);
              const isDraft = entry.visibility === 'draft';
              const isArchived = entry.visibility === 'archived';
              return (
                <div key={entry.id} className="relative flex flex-col">
                  <label
                    className="absolute top-2 left-2 z-20 inline-flex items-center justify-center w-6 h-6 bg-[var(--bg-surface)]/95 border border-[var(--border-strong)] cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      aria-label={`Select ${entry.name}`}
                      onChange={() => toggleEntrySelect(entry.id)}
                      className="accent-[var(--accent)] w-3.5 h-3.5 cursor-pointer"
                    />
                  </label>
                  <div className={selected ? 'ring-1 ring-[var(--accent)]' : ''}>
                    <EntryCard
                      entry={entry}
                      canEdit={true}
                      allowCardDownload={true}
                      exporting={exportingCardId === entry.id}
                      onOpen={onOpenDetail}
                      onAnalyzeInTool={onAnalyzeInTool}
                      onExportCard={onExportCard}
                      onEdit={onEditEntry}
                      onToggleArchive={(item) =>
                        void onSetEntryVisibility(
                          item,
                          item.visibility === 'archived' ? 'published' : 'archived',
                        )
                      }
                      onDelete={onDeleteEntry}
                    />
                  </div>
                  {/* Explicit Desk quick-action strip for Drafts & Archive */}
                  <div className="flex items-center border-x border-b border-[var(--card-border)] bg-[var(--bg-bar)] divide-x divide-[var(--border-line)]">
                    <button
                      type="button"
                      onClick={() => void onSetEntryVisibility(entry, 'published')}
                      className="flex-1 h-7 inline-flex items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                      {isArchived ? (
                        <ArchiveRestore className="w-3 h-3" />
                      ) : (
                        <Check className="w-3 h-3" />
                      )}
                      {isDraft ? 'Publish' : 'Restore'}
                    </button>
                    {isDraft && (
                      <button
                        type="button"
                        onClick={() => void onSetEntryVisibility(entry, 'archived')}
                        className="flex-1 h-7 inline-flex items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      >
                        <Archive className="w-3 h-3" />
                        Archive
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 sm:py-8">
      {/* Broadsheet Header */}
      <EditorialPageHeader
        kicker="Content Manager · Drafts & Suggestions"
        title="Content Manager"
        meta={
          <>
            <span>{subCounts.pending} pending</span>
            <span aria-hidden="true">·</span>
            <span>{writingPendingCount} writing</span>
            <span aria-hidden="true">·</span>
            <span>{draftEntries.length} drafts</span>
            <span aria-hidden="true">·</span>
            <span>{archivedEntries.length} archived</span>
            <span aria-hidden="true">·</span>
            <span>{totalEditorial} total</span>
          </>
        }
        actions={
          <>
            {onOpenTypingManager && (
              <button
                type="button"
                onClick={onOpenTypingManager}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Profiles &amp; Reports
              </button>
            )}
            {onOpenStudio && (
              <button
                type="button"
                onClick={onOpenStudio}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                Card Design Studio
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={isRefreshing}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((prev) => !prev)}
                disabled={entries.length === 0}
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              </button>

              {exportMenuOpen && (
                <div
                  role="menu"
                  className="modal-enter absolute right-0 mt-2 w-56 bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] py-1.5 z-40 surface-elevation"
                >
                  <div className="px-3 py-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    <span>All profiles</span>
                    <span className="tabular-nums">{entries.length}</span>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportMenuOpen(false);
                      exportEntriesAsJson(entries, 'backup');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <FileJson className="w-4 h-4 text-[var(--accent-text)]" />
                    Export JSON
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportMenuOpen(false);
                      exportEntriesAsCsv(entries, 'backup');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[var(--accent-text)]" />
                    Export CSV
                  </button>
                  {visibleEditorialEntries.length > 0 && (
                    <>
                      <div className="my-1 border-t border-[var(--border-line)]" />
                      <div className="px-3 py-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        <span>Current view</span>
                        <span className="tabular-nums">{visibleEditorialEntries.length}</span>
                      </div>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          exportEntriesAsJson(visibleEditorialEntries, `desk-${activeTab}`);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      >
                        <FileJson className="w-4 h-4 text-[var(--text-muted)]" />
                        Export JSON
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExportMenuOpen(false);
                          exportEntriesAsCsv(visibleEditorialEntries, `desk-${activeTab}`);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-[var(--text-muted)]" />
                        Export CSV
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onCreateEntry}
              className="h-9 inline-flex items-center gap-1.5 px-4 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add profile
            </button>
          </>
        }
        tabs={
          <div
            role="tablist"
            aria-label="Content Manager sections"
            className="flex items-center gap-0 overflow-x-auto border-t border-[var(--border-line)] divide-x divide-[var(--border-line)] bg-[var(--bg-bar)]/50 min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map(({ id, label, count, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeTab(id)}
                  className={`relative h-10 px-4 sm:px-5 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/45'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[var(--accent-text)]' : ''}`} />
                  <span>{label}</span>
                  <span
                    className={`tabular-nums text-[10px] px-1.5 py-0.5 border ${
                      active
                        ? 'border-[var(--accent-border)] text-[var(--accent-text)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-line)] text-[var(--text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--accent)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        }
      />

      {/* Shared Controls Toolbar */}
      <div className="mt-5 p-3 sm:p-3.5 border border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search suggestions, submissions, drafts, and archive..."
            aria-label="Search content"
            className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        {activeTab !== 'submissions' && (
          <>
            <div className="relative">
              <select
                value={categoryGroup}
                onChange={(e) => setCategoryGroup(e.target.value as CategoryGroupFilter)}
                aria-label="Filter by category group"
                className={selectCls}
              >
                <option value="all">All categories</option>
                <option value="popular">Public Figure</option>
                <option value="community">Enneagram Community</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={coreFilter}
                onChange={(e) => setCoreFilter(e.target.value as CoreType | 'all' | 'untyped')}
                aria-label="Filter by type"
                className={selectCls}
              >
                <option value="all">All types</option>
                {CORE_TYPES.map((core) => (
                  <option key={core} value={core}>
                    Type {core} · {CORE_META[core].name}
                  </option>
                ))}
                {(activeTab === 'queue' || activeTab === 'all') && (
                  <option value="untyped">Requests without a type</option>
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={sortMode}
                onChange={(e) => onChangeSortMode(e.target.value as SortMode)}
                aria-label="Sort order"
                className={selectCls}
              >
                <option value="type">Sort: Type &amp; pattern</option>
                <option value="instinct">Sort: Instincts</option>
                <option value="name">Sort: Name</option>
                <option value="newest">Sort: Recently updated</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {activeTab !== 'queue' && (
              <div className="inline-flex border border-[var(--border-line)] bg-[var(--bg-surface)]">
                <button
                  type="button"
                  onClick={() => onChangeLayoutMode('grid')}
                  aria-label="Grid layout"
                  title="Grid layout (G)"
                  className={`h-9 w-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                    layoutMode === 'grid'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLayoutMode('table')}
                  aria-label="Table layout"
                  title="Table layout (G)"
                  className={`h-9 w-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                    layoutMode === 'table'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </>
        )}

        {(activeTab === 'submissions' ? Boolean(searchQuery.trim()) : hasActiveFilters) && (
          <button
            type="button"
            onClick={resetFilters}
            className="h-9 px-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      {/* Queue Status Sub-Toggle (Queue tab only) */}
      {activeTab === 'queue' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex border border-[var(--border-line)] bg-[var(--bg-bar)] divide-x divide-[var(--border-line)]">
            {(
              [
                { id: 'pending' as SubmissionStatus, label: 'Pending', count: subCounts.pending },
                { id: 'approved' as SubmissionStatus, label: 'Completed', count: subCounts.approved },
                { id: 'rejected' as SubmissionStatus, label: 'Declined', count: subCounts.rejected },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setQueueStatusFilter(item.id)}
                className={`h-8 px-3 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  queueStatusFilter === item.id
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{item.label}</span>
                <span className="tabular-nums opacity-80">{item.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Batch Action Bar for Drafts / Archive / All */}
      {activeTab !== 'queue' && activeTab !== 'submissions' && selectedEntries.length > 0 && (
        <div className="bar-enter mt-4 px-4 py-2.5 bg-[var(--accent-soft)] border border-[var(--accent-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-wider">
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {selectedEntries.length} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedEntryIds(new Set())}
              disabled={batchBusy}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canBatchPublish && (
              <button
                type="button"
                onClick={() => void handleRunBatchVisibility('published')}
                disabled={batchBusy}
                className="h-8 inline-flex items-center gap-1.5 px-3 font-mono text-[10px] uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Publish
              </button>
            )}
            {canBatchArchive && (
              <button
                type="button"
                onClick={() => void handleRunBatchVisibility('archived')}
                disabled={batchBusy}
                className="h-8 inline-flex items-center gap-1.5 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                Archive
              </button>
            )}
            <button
              type="button"
              onClick={() => setBatchDeleteEntriesOpen(true)}
              disabled={batchBusy}
              className="h-8 inline-flex items-center gap-1.5 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:opacity-90 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>
      )}

      {queueError && (
        <div className="mt-4 p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
          {queueError}
        </div>
      )}

      {activeTab === 'queue' && writingPendingCount > 0 && (
        <div className="mt-4 px-4 py-3 border border-[var(--accent-border)] bg-[var(--accent-soft)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--text-primary)]">
            <ScrollText className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
            <span>
              <strong className="font-semibold tabular-nums">{writingPendingCount}</strong>{' '}
              pending writing {writingPendingCount === 1 ? 'submission' : 'submissions'} from Get Featured awaiting review.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChangeTab('submissions')}
            className="h-8 px-3 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
          >
            Open Submissions Archive →
          </button>
        </div>
      )}

      {/* Workspace Content */}
      <div className="mt-5 space-y-8">
        {activeTab === 'queue' && renderQueueItems()}

        {activeTab === 'submissions' && (
          <WritingSubmissionsArchivePanel
            writingSubmissions={writingSubmissions}
            writingLoading={writingLoading}
            writingError={writingError}
            typingSubmissions={submissions}
            typingLoading={queueLoading}
            typingError={queueError}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onRefreshSubmissions={() => void Promise.all([loadQueue(), loadWritingSubmissions()])}
            onUpdateWritingStatus={handleUpdateWritingStatus}
            onDeleteWriting={handleDeleteWriting}
            onApproveTyping={handleQuickApprove}
            onReviewTyping={(sub) => {
              setReviewError(null);
              setReviewingSub(sub);
            }}
            onRejectTyping={handleRejectSub}
            onDeleteTyping={setDeleteSubTarget}
          />
        )}

        {activeTab === 'drafts' && renderEntriesBlock(visibleDrafts, 'No drafts yet.')}

        {activeTab === 'archive' && renderEntriesBlock(visibleArchived, 'Archive is empty.')}

        {activeTab === 'all' && (
          <>
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-text)]">
                  Writing Submissions ({writingSubmissions.length} · {writingPendingCount} pending)
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeTab('submissions')}
                  className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Open submissions archive →
                </button>
              </div>
              {writingSubmissions.length === 0 ? (
                <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--border-line)] p-6 text-center text-sm text-[var(--text-muted)]">
                  No writing submissions recorded yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {writingSubmissions.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-4 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                          {item.status === 'accepted'
                            ? 'Approved'
                            : item.status === 'declined'
                              ? 'Rejected'
                              : item.status === 'reviewing'
                                ? 'Reviewing'
                                : 'Pending'}{' '}
                          · {item.category}
                        </p>
                        <p className="mt-1 font-masthead text-base font-bold text-[var(--text-primary)] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {item.authorName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeTab('submissions')}
                        className="h-7 px-2.5 shrink-0 border border-[var(--border-line)] bg-[var(--bg-bar)] font-mono text-[10px] uppercase tracking-wider text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-text)]">
                  Pending Queue ({visibleSubmissions.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeTab('queue')}
                  className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Open queue tab →
                </button>
              </div>
              {renderQueueItems()}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--text-primary)]">
                  Drafts ({visibleDrafts.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeTab('drafts')}
                  className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Open drafts tab →
                </button>
              </div>
              {renderEntriesBlock(visibleDrafts, 'No drafts.')}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                  Archive ({visibleArchived.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeTab('archive')}
                  className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Open archive tab →
                </button>
              </div>
              {renderEntriesBlock(visibleArchived, 'Archive is empty.')}
            </div>
          </>
        )}
      </div>

      {/* Review / Type & Publish Modal */}
      {reviewingSub && (
        <EntryFormModal
          initialEntry={null}
          prefill={toEntryInput(reviewingSub)}
          titleOverride={isPreTyped(reviewingSub) ? 'Review & Approve' : 'Type & Publish Request'}
          submitLabelOverride={isPreTyped(reviewingSub) ? 'Approve & Save' : 'Publish Entry'}
          saving={savingReview}
          serverError={reviewError}
          onClose={() => setReviewingSub(null)}
          onSubmit={handleReviewSubmit}
        />
      )}

      {/* Single Submission Delete Confirmation */}
      {deleteSubTarget && (
        <ConfirmDialog
          title={`Delete request "${deleteSubTarget.name}"?`}
          description="This permanently removes the typing request from the queue."
          confirmLabel="Delete"
          busy={busySubId === deleteSubTarget.id}
          onCancel={() => setDeleteSubTarget(null)}
          onConfirm={() => void handleConfirmDeleteSub()}
        />
      )}

      {/* Batch Delete Submissions Confirmation */}
      {batchDeleteSubsOpen && (
        <ConfirmDialog
          title={`Delete ${selectedSubIds.size} selected requests?`}
          description="This permanently removes the selected typing requests from the queue."
          confirmLabel="Delete selected"
          busy={batchBusy}
          onCancel={() => setBatchDeleteSubsOpen(false)}
          onConfirm={() => void handleConfirmBatchDeleteSubs()}
        />
      )}

      {/* Batch Delete Entries Confirmation */}
      {batchDeleteEntriesOpen && (
        <ConfirmDialog
          title={`Delete ${selectedEntries.length} selected profiles?`}
          description="This permanently deletes the selected draft or archived profiles."
          confirmLabel="Delete selected"
          busy={batchBusy}
          onCancel={() => setBatchDeleteEntriesOpen(false)}
          onConfirm={() => void handleConfirmBatchDeleteEntries()}
        />
      )}
    </section>
  );
}
