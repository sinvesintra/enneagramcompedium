import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Columns2,
  ExternalLink,
  FileDown,
  FileText,
  Film,
  Globe,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sliders,
  Table2,
  Trash2,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { type FormEvent, Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type CenterId,
  TRIFIX_ORDER_PRESETS,
  type TrifixCenterOrder,
  buildTrifixCode,
  getTrifixOrderKey,
  parseObservationTallySummary,
  parsedToObservationTallySummary,
  resolveTrifixOrder,
} from '../data/typingToolData';
import {
  buildAdminIdentityResolver,
  buildHydratedWorkspaceRecords,
  getRecordVisibility,
} from '../lib/adminReports';
import {
  type CollaboratedCandidate,
  buildCollaboratedCandidatesForSubject,
} from '../lib/collaboratedReport';
import { fetchEditors, listSubmissions, updateSubmissionStatus } from '../lib/firebase';
import { formatWingsOfMovementLines } from '../lib/movementTheory';
import { entryMatchesTritypeSearch, findTritypeProfile } from '../lib/tritypes';
import {
  CATEGORIES,
  CORE_META,
  CORE_TYPES,
  FIELD_LIMITS,
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  INSTINCTS,
  TRIFIX_REGEX,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_META,
  VISIBILITIES,
  buildTrifixWingsString,
  findCenterTriadCombo,
  formatCoreWing,
  formatEntrySummary,
  formatTrifix,
  getCenterForType,
  getSafeHref,
  getShortVideoLinkLabel,
  getValidWingsForCore,
  parseTrifixWings,
  resolveEntryVerificationStatus,
} from '../lib/validation';
import {
  type VideoReportExportInput,
  type VideoReportTallyRow,
  exportVideoReportDocx,
  exportVideoReportPdf,
} from '../lib/videoReportExport';
import type {
  ContentVisibility,
  CoreType,
  EditorSummary,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryCategory,
  EntrySubmission,
  EntryVerificationStatus,
  EntryVisibility,
  InstinctStacking,
  TypingNextItem,
  VideoNoteFile,
  WingType,
} from '../types/enneagram';
import { AdminVideoWorkspacesPanel } from './AdminVideoWorkspacesPanel';
import { CollaboratedPdfModal } from './CollaboratedPdfModal';
import { EditorialPageHeader } from './EditorialHeader';
import { PortraitImage } from './PortraitImage';

type ManagerPrimaryTab = 'profiles' | 'reports';
type CohortFilter = 'active' | 'drafts' | 'up-next' | 'requests' | 'all';
type ProfilesViewMode = 'grid' | 'table' | 'split';
type ProfilesSortMode = 'updated' | 'name' | 'clips' | 'core';
type ProfilesGroupMode = 'auto' | 'none' | 'stage' | 'category' | 'core' | 'editor';
type ProfilesEvidenceFilter = 'all' | 'has-evidence' | 'no-evidence';
type ProfilesOwnerFilter = 'all' | 'mine';
type ProfilesVisibilityFilter = 'all' | 'public' | 'admin_only';

type SubjectSelection =
  | { kind: 'entry'; id: string }
  | { kind: 'queue'; id: string }
  | { kind: 'submission'; id: string }
  | null;

interface SubjectListItem {
  key: string;
  selection: NonNullable<SubjectSelection>;
  name: string;
  kicker: string;
  statusLabel: string;
  category: string;
  core: CoreType | '';
  trifix: string;
  instincts: string;
  shorthand: string;
  ownerUid: string;
  ownerName: string;
  reportCount: number;
  clipCount: number;
  profileVisibility?: EntryVisibility;
  videoVisibility?: ContentVisibility;
  hasAdminOnlyVideoNotes?: boolean;
  imageUrl?: string;
  fallbackSrc?: string;
  cohort: 'draft' | 'provisional' | 'verified' | 'queue' | 'request';
  updatedAtMs: number;
  updatedAtIso: string | null;
}

interface InlineProfileDraft {
  name: string;
  subtitle: string;
  category: EntryCategory;
  visibility: EntryVisibility;
  videoVisibility: ContentVisibility;
  verificationStatus: EntryVerificationStatus;
  core: CoreType;
  wing: WingType;
  includeTrifix: boolean;
  heartFix: CoreType;
  headFix: CoreType;
  gutFix: CoreType;
  trifixOrder: TrifixCenterOrder;
  wingsByCenter: Record<'Heart' | 'Head' | 'Gut', '' | CoreType>;
  instincts: InstinctStacking;
  typingVideoUrl: string;
  coreEvidence: string;
  trifixEvidence: string;
  subtypeNotes: string;
  notes: string;
}

interface TypingProfilesManagerViewProps {
  entries: EnneagramEntry[];
  entriesLoading?: boolean;
  typingNextItems: TypingNextItem[];
  canEdit: boolean;
  isOwner: boolean;
  currentUserUid: string | null;
  currentUserName: string | null;
  currentUserPhotoUrl?: string | null;
  defaultVisibility: EntryVisibility;
  onRefreshAll: () => Promise<void>;
  onUpdateEntry: (id: string, input: EnneagramEntryInput) => Promise<void>;
  onCreateEntry: () => void;
  onCreateProfileForAdmin?: (
    input: EnneagramEntryInput,
    assignedAdminUid: string,
  ) => Promise<void>;
  onOpenDetail: (entry: EnneagramEntry) => void;
  onEditEntryModal: (entry: EnneagramEntry) => void;
  onSetEntryVisibility: (entry: EnneagramEntry, next: EntryVisibility) => Promise<void>;
  onSetEntryVideoVisibility?: (entryId: string, videoVisibility: ContentVisibility) => Promise<void>;
  onSetVideoNoteVisibility?: (
    entryId: string,
    noteId: string,
    visibility: ContentVisibility,
  ) => Promise<VideoNoteFile>;
  onAnalyzeInTool: (entry: EnneagramEntry, noteId?: string | null) => void;
  onAnalyzeSubmissionInTool: (prefill: Partial<EnneagramEntryInput>) => void;
  onPublishFromQueue: (input: EnneagramEntryInput) => Promise<void>;
  onAddTypingNext: () => void;
  onEditTypingNext: (item: TypingNextItem) => void;
  onDeleteTypingNext: (item: TypingNextItem) => void;
  onTypeFromTypingNext: (item: TypingNextItem) => void;
  onStartTypingNextInTool: (item: TypingNextItem) => void;
  onDeleteVideoNote: (entryId: string, noteId: string) => Promise<void>;
}

const PREFS_STORAGE_KEY = 'enneagram_profiles_manager_prefs_v1';
const PINNED_STORAGE_KEY = 'enneagram_profiles_manager_pins_v1';
const RECENT_STORAGE_KEY = 'enneagram_profiles_manager_recents_v1';

const CENTER_TO_TITLE: Record<CenterId, 'Heart' | 'Head' | 'Gut'> = {
  heart: 'Heart',
  head: 'Head',
  gut: 'Gut',
};

const TITLE_TO_CENTER: Record<'Heart' | 'Head' | 'Gut', CenterId> = {
  Heart: 'heart',
  Head: 'head',
  Gut: 'gut',
};

const COHORT_ACCENT_BORDER: Record<SubjectListItem['cohort'], string> = {
  draft: 'border-l-[var(--accent)]',
  provisional: 'border-l-[var(--border-strong)]',
  verified: 'border-l-transparent',
  queue: 'border-l-[var(--text-muted)]',
  request: 'border-l-[var(--accent-border)]',
};

const COHORT_GROUP_ORDER: Record<SubjectListItem['cohort'], number> = {
  draft: 0,
  provisional: 1,
  queue: 2,
  request: 3,
  verified: 4,
};

const COHORT_GROUP_LABELS: Record<SubjectListItem['cohort'], string> = {
  draft: 'Drafts',
  provisional: 'Unconfirmed / Provisional',
  verified: 'Verified Profiles',
  queue: 'Up Next Queue',
  request: 'Pending Requests',
};

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors.
  }
}

function buildInlineDraftFromEntry(entry: EnneagramEntry): InlineProfileDraft {
  const hasValidTrifix = TRIFIX_REGEX.test(entry.trifix.trim());
  const digits = hasValidTrifix
    ? (entry.trifix.trim().split('') as CoreType[])
    : (['4', '5', '9'] as CoreType[]);
  const heartFix = digits.find((d) => HEART_TYPES.includes(d)) ?? '4';
  const headFix = digits.find((d) => HEAD_TYPES.includes(d)) ?? '5';
  const gutFix = digits.find((d) => GUT_TYPES.includes(d)) ?? '9';

  const parsedOrder: CenterId[] = [];
  for (const d of digits) {
    const centerName = getCenterForType(d);
    const id = TITLE_TO_CENTER[centerName];
    if (!parsedOrder.includes(id)) parsedOrder.push(id);
  }
  const trifixOrder =
    parsedOrder.length === 3
      ? (parsedOrder as TrifixCenterOrder)
      : resolveTrifixOrder(entry.core, null);

  const wingsByCenter = parseTrifixWings(entry.trifixWings);
  if (entry.wing) {
    const coreCenter = getCenterForType(entry.core);
    if (!wingsByCenter[coreCenter] && getValidWingsForCore(entry.core).includes(entry.wing as CoreType)) {
      wingsByCenter[coreCenter] = entry.wing as CoreType;
    }
  }

  return {
    name: entry.name,
    subtitle: entry.subtitle,
    category: entry.category,
    visibility: entry.visibility,
    videoVisibility: entry.videoVisibility ?? 'admin_only',
    verificationStatus: resolveEntryVerificationStatus(entry),
    core: entry.core,
    wing: entry.wing,
    includeTrifix: hasValidTrifix,
    heartFix,
    headFix,
    gutFix,
    trifixOrder,
    wingsByCenter,
    instincts: entry.instincts,
    typingVideoUrl: entry.typingVideoUrl,
    coreEvidence: entry.coreEvidence,
    trifixEvidence: entry.trifixEvidence,
    subtypeNotes: entry.subtypeNotes,
    notes: entry.notes,
  };
}

function buildEntryInputFromEntry(
  entry: EnneagramEntry,
  overrides: Partial<EnneagramEntryInput> = {},
): EnneagramEntryInput {
  return {
    name: entry.name,
    subtitle: entry.subtitle,
    category: entry.category,
    imageUrl: entry.imageUrl,
    core: entry.core,
    wing: entry.wing,
    trifix: entry.trifix,
    trifixWings: entry.trifixWings,
    instincts: entry.instincts,
    expandedInstincts: entry.expandedInstincts ?? '',
    wingsOfMovement: entry.wingsOfMovement ?? '',
    fixationSteps: entry.fixationSteps ?? '',
    typingVideoUrl: entry.typingVideoUrl,
    videoVisibility: entry.videoVisibility ?? 'admin_only',
    videoTimestamps: entry.videoTimestamps ?? [],
    coreEvidence: entry.coreEvidence,
    trifixEvidence: entry.trifixEvidence,
    subtypeNotes: entry.subtypeNotes,
    sourceCredit: entry.sourceCredit,
    notes: entry.notes,
    visibility: entry.visibility,
    verificationStatus: entry.verificationStatus ?? '',
    ...overrides,
  };
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(parsed));
}

function buildTalliesFromNote(note: VideoNoteFile): VideoReportTallyRow[] {
  const counts = new Map<string, number>();
  for (const clip of note.timestamps ?? []) {
    for (const rawTag of clip.triadPoints ?? []) {
      const tag = rawTag.trim();
      if (!tag) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const rows: VideoReportTallyRow[] = [];
  for (const [tag, count] of counts.entries()) {
    const combo = findCenterTriadCombo(tag);
    rows.push({
      tag,
      clipCount: count,
      manualDelta: 0,
      totalCount: count,
      centerHint: combo?.center,
      typeHint: combo?.typeCode,
    });
  }
  return rows.sort((a, b) => b.totalCount - a.totalCount || a.tag.localeCompare(b.tag));
}

function buildExportInput(entry: EnneagramEntry, note: VideoNoteFile): VideoReportExportInput {
  const coreWing = formatCoreWing(entry.core, entry.wing);
  const trifixLabel = formatTrifix(entry.trifix, entry.trifixWings);
  const tritype = findTritypeProfile(entry.trifix);
  const coreMeta = CORE_META[entry.core];
  const tallies = buildTalliesFromNote(note);
  const clipCount = note.timestamps?.length ?? 0;
  const parsedObs = parseObservationTallySummary(note.triadSummary);
  const visLabel =
    note.visibility === 'public' && entry.visibility === 'published'
      ? 'Public'
      : entry.visibility === 'draft'
        ? 'Draft'
        : 'Admin Only';

  return {
    subject: entry.name,
    videoTitle: note.title || getShortVideoLinkLabel(note.videoUrl) || 'Video Report',
    videoUrl: note.videoUrl,
    videoNotes: note.notes,
    authorName: note.createdByName || undefined,
    visibilityLabel: visLabel,
    observationTallies: parsedObs.hasAny ? parsedToObservationTallySummary(parsedObs) : undefined,
    readout: {
      finalCoreCode: entry.core,
      finalCoreLabel: `Type ${coreWing}`,
      finalCoreSubtitle: coreMeta ? `${coreMeta.center} Center · ${coreMeta.name}` : '',
      wingLabel: entry.wing ? `${entry.core}w${entry.wing}` : '',
      trifixCode: entry.trifix || null,
      trifixStemLabel: tritype ? tritype.title : trifixLabel || 'Unset',
      trifixBreakdown: trifixLabel || entry.trifix || '',
      instinctSummary: entry.instincts ? entry.instincts.toUpperCase() : 'Unset',
      wingsOfMovementLines: formatWingsOfMovementLines(entry.wingsOfMovement),
      fixationSteps: (entry.fixationSteps ?? '').trim(),
      resultStatusLabel: `Type ${coreWing}`,
      selectionsCount: clipCount,
      traits: [],
    },
    tallies,
    clips: (note.timestamps ?? []).map((clip) => ({
      time: clip.time,
      behavior: clip.label,
      triadPoints: clip.triadPoints ?? [],
      comment: clip.note ?? '',
    })),
    generalNotes: parsedObs.remainingSummary.trim() || undefined,
  };
}

function isPreTyped(sub: EntrySubmission): boolean {
  const trimmedTrifix = sub.trifix.trim();
  return Boolean(
    sub.core &&
      sub.instincts &&
      (trimmedTrifix === '' || TRIFIX_REGEX.test(trimmedTrifix)),
  );
}

function submissionToEntryInput(
  sub: EntrySubmission,
  visibility: EntryVisibility,
): EnneagramEntryInput {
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
    expandedInstincts: typed ? (sub.expandedInstincts ?? '') : '',
    wingsOfMovement: typed ? (sub.wingsOfMovement ?? '') : '',
    fixationSteps: typed ? (sub.fixationSteps ?? '') : '',
    typingVideoUrl: sub.typingVideoUrl,
    subtypeNotes: sub.subtypeNotes,
    sourceCredit: sub.sourceCredit,
    notes: sub.notes,
    visibility,
    verificationStatus: '',
  };
}

const fieldCls =
  'w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors';

const labelCls = 'block font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] mb-1';

export function TypingProfilesManagerView({
  entries,
  entriesLoading = false,
  typingNextItems,
  canEdit,
  isOwner,
  currentUserUid,
  currentUserName,
  currentUserPhotoUrl = null,
  defaultVisibility,
  onRefreshAll,
  onUpdateEntry,
  onCreateEntry,
  onCreateProfileForAdmin,
  onOpenDetail,
  onEditEntryModal,
  onSetEntryVisibility,
  onSetEntryVideoVisibility,
  onSetVideoNoteVisibility,
  onAnalyzeInTool,
  onAnalyzeSubmissionInTool,
  onPublishFromQueue,
  onAddTypingNext,
  onEditTypingNext,
  onDeleteTypingNext,
  onTypeFromTypingNext,
  onStartTypingNextInTool,
  onDeleteVideoNote,
}: TypingProfilesManagerViewProps) {
  const [primaryTab, setPrimaryTab] = useState<ManagerPrimaryTab>('reports');
  const [cohortFilter, setCohortFilter] = useState<CohortFilter>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [selection, setSelection] = useState<SubjectSelection>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Saved UI preferences for multi-profile browsing
  const initialPrefs = useMemo(
    () =>
      readJsonStorage<{
        viewMode?: ProfilesViewMode;
        compactList?: boolean;
        sortMode?: ProfilesSortMode;
        groupMode?: ProfilesGroupMode;
      }>(PREFS_STORAGE_KEY, {}),
    [],
  );
  const [viewMode, setViewMode] = useState<ProfilesViewMode>(initialPrefs.viewMode ?? 'grid');
  const [compactList, setCompactList] = useState<boolean>(initialPrefs.compactList ?? false);
  const [sortMode, setSortMode] = useState<ProfilesSortMode>(initialPrefs.sortMode ?? 'updated');
  const [groupMode, setGroupMode] = useState<ProfilesGroupMode>(initialPrefs.groupMode ?? 'auto');

  // Additional filters
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<ProfilesOwnerFilter>('all');
  const [evidenceFilter, setEvidenceFilter] = useState<ProfilesEvidenceFilter>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<ProfilesVisibilityFilter>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const prevDraftEntryIdRef = useRef<string | null>(null);
  const skipNextDraftResetRef = useRef(false);
  const [togglingInlineVisibility, setTogglingInlineVisibility] = useState(false);

  // Pinned & recently opened profiles
  const [pinnedIds, setPinnedIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(PINNED_STORAGE_KEY, []),
  );
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(RECENT_STORAGE_KEY, []),
  );

  // Multi-select & batch operations + side-by-side comparison
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);
  const [bulkCategoryTarget, setBulkCategoryTarget] = useState<EntryCategory>('Public Figure');
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [existingProfileModalOpen, setExistingProfileModalOpen] = useState(false);
  const [existingProfileSearch, setExistingProfileSearch] = useState('');
  const [collaboratedModalTarget, setCollaboratedModalTarget] = useState<{
    subjectName: string;
    candidates: CollaboratedCandidate[];
  } | null>(null);

  const [editors, setEditors] = useState<EditorSummary[]>([]);
  const [submissions, setSubmissions] = useState<EntrySubmission[]>([]);
  const [loadingAux, setLoadingAux] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(() => new Date().toISOString());
  const [auxError, setAuxError] = useState<string | null>(null);

  // Reports tab initial target when jumping from a subject's attached report
  const [reportTargetWorkspaceUid, setReportTargetWorkspaceUid] = useState<string | null>(null);
  const [reportTargetEntryId, setReportTargetEntryId] = useState<string | null>(null);

  // Inline profile editor state
  const [draft, setDraft] = useState<InlineProfileDraft | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [exportingNoteKey, setExportingNoteKey] = useState<string | null>(null);
  const [busySubmissionId, setBusySubmissionId] = useState<string | null>(null);

  useEffect(() => {
    writeJsonStorage(PREFS_STORAGE_KEY, { viewMode, compactList, sortMode, groupMode });
  }, [viewMode, compactList, sortMode, groupMode]);

  useEffect(() => {
    writeJsonStorage(PINNED_STORAGE_KEY, pinnedIds);
  }, [pinnedIds]);

  useEffect(() => {
    writeJsonStorage(RECENT_STORAGE_KEY, recentIds);
  }, [recentIds]);

  const loadAuxData = useCallback(async () => {
    setLoadingAux(true);
    setAuxError(null);
    try {
      const [editorList, subList] = await Promise.all([
        fetchEditors().catch(() => [] as EditorSummary[]),
        listSubmissions().catch(() => [] as EntrySubmission[]),
      ]);
      setEditors(editorList);
      setSubmissions(subList);
      setLastCheckedAt(new Date().toISOString());
    } catch (err) {
      setAuxError(err instanceof Error ? err.message : 'Could not load team directory or queue.');
    } finally {
      setLoadingAux(false);
    }
  }, []);

  useEffect(() => {
    void loadAuxData();
  }, [loadAuxData]);

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([onRefreshAll(), loadAuxData()]);
      setLastCheckedAt(new Date().toISOString());
      setRefreshTick((n) => n + 1);
    } finally {
      setRefreshing(false);
    }
  }

  const editorNameByUid = useMemo(() => {
    const map = new Map<string, string>();
    if (currentUserUid && currentUserName?.trim()) {
      map.set(currentUserUid, currentUserName.trim());
    }
    for (const ed of editors) {
      if (ed.uid && ed.displayName?.trim()) {
        map.set(ed.uid, ed.displayName.trim());
      }
    }
    return map;
  }, [editors, currentUserUid, currentUserName]);

  const pendingSubmissions = useMemo(
    () => submissions.filter((s) => s.status === 'pending'),
    [submissions],
  );

  // Aggregate summary counts across cohorts
  const cohortCounts = useMemo(() => {
    let draftsAndProvisional = 0;
    let activeTotal = typingNextItems.length + pendingSubmissions.length;
    const seenActiveEntryIds = new Set<string>();

    for (const entry of entries) {
      const status = resolveEntryVerificationStatus(entry);
      const isDraftOrProvisional = entry.visibility === 'draft' || status === 'provisional';
      if (isDraftOrProvisional) draftsAndProvisional += 1;
      const hasReports =
        (entry.videoNotes?.length ?? 0) > 0 || (entry.videoTimestamps?.length ?? 0) > 0;
      if (isDraftOrProvisional || hasReports) {
        if (!seenActiveEntryIds.has(entry.id)) {
          seenActiveEntryIds.add(entry.id);
          activeTotal += 1;
        }
      }
    }

    return {
      active: activeTotal,
      drafts: draftsAndProvisional,
      upNext: typingNextItems.length,
      requests: pendingSubmissions.length,
      all: entries.length,
    };
  }, [entries, typingNextItems.length, pendingSubmissions.length]);

  // Hydrated reports and drafts matching AdminVideoWorkspacesPanel identically
  const identityResolver = useMemo(
    () => buildAdminIdentityResolver([], editors, currentUserUid, currentUserName),
    [editors, currentUserUid, currentUserName],
  );

  const hydratedReports = useMemo(() => {
    void refreshTick;
    return buildHydratedWorkspaceRecords(entries, identityResolver);
  }, [entries, identityResolver, refreshTick]);

  const syncStatusSummary = useMemo(() => {
    const localCount = hydratedReports.filter((r) => r.isLocalUnsaved).length;
    const dbCount = hydratedReports.length - localCount;
    return { localCount, dbCount };
  }, [hydratedReports]);

  const lastCheckedLabel = useMemo(() => {
    if (!lastCheckedAt) return null;
    const ts = Date.parse(lastCheckedAt);
    if (Number.isNaN(ts)) return null;
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ts));
  }, [lastCheckedAt]);

  // Unified filtered list of people / subjects being typed
  const subjectItems = useMemo<SubjectListItem[]>(() => {
    const items: SubjectListItem[] = [];
    const q = searchQuery.trim().toLowerCase();

    const includeEntryCohort =
      cohortFilter === 'active' || cohortFilter === 'drafts' || cohortFilter === 'all';
    const includeQueue = cohortFilter === 'active' || cohortFilter === 'up-next';
    const includeRequests = cohortFilter === 'active' || cohortFilter === 'requests';

    if (includeEntryCohort) {
      for (const entry of entries) {
        const verification = resolveEntryVerificationStatus(entry);
        const videoNoteCount = entry.videoNotes?.length ?? 0;
        const directClipCount = entry.videoTimestamps?.length ?? 0;
        const isDraft = entry.visibility === 'draft';
        const hasDraftOrDirect = isDraft || directClipCount > 0;
        const reportCount = videoNoteCount + (hasDraftOrDirect ? 1 : 0);
        const clipCount =
          (entry.videoNotes ?? []).reduce((sum, n) => sum + (n.timestamps?.length ?? 0), 0) +
          directClipCount;
        const isDraftOrProvisional = isDraft || verification === 'provisional';
        const ownerUid = entry.createdBy || entry.updatedBy || 'unknown';
        const ownerName = editorNameByUid.get(ownerUid) || 'Editor';

        if (cohortFilter === 'drafts' && !isDraftOrProvisional) continue;
        if (cohortFilter === 'active' && !isDraftOrProvisional && reportCount === 0) continue;

        if (categoryFilter !== 'all' && entry.category !== categoryFilter) continue;
        if (ownerFilter === 'mine' && currentUserUid && ownerUid !== currentUserUid) continue;
        if (evidenceFilter === 'has-evidence' && videoNoteCount === 0 && directClipCount === 0) {
          continue;
        }
        if (evidenceFilter === 'no-evidence' && (videoNoteCount > 0 || directClipCount > 0)) {
          continue;
        }

        const entryVideoVis: ContentVisibility = entry.videoVisibility ?? 'admin_only';
        const hasAdminOnlyNotes = (entry.videoNotes ?? []).some(
          (note) => note.visibility === 'admin_only',
        );
        if (visibilityFilter === 'public') {
          if (entry.visibility !== 'published' || entryVideoVis === 'admin_only') {
            continue;
          }
        } else if (visibilityFilter === 'admin_only') {
          if (
            entry.visibility === 'published' &&
            entryVideoVis !== 'admin_only' &&
            !hasAdminOnlyNotes
          ) {
            continue;
          }
        }

        if (typeFilter !== 'all') {
          if (typeFilter === 'gut' && !GUT_TYPES.includes(entry.core)) continue;
          if (typeFilter === 'heart' && !HEART_TYPES.includes(entry.core)) continue;
          if (typeFilter === 'head' && !HEAD_TYPES.includes(entry.core)) continue;
          if (CORE_TYPES.includes(typeFilter as CoreType) && entry.core !== typeFilter) continue;
        }

        if (q) {
          const matchesTrifix = entryMatchesTritypeSearch(entry.trifix, q);
          const hay = [
            entry.name,
            entry.subtitle,
            entry.category,
            formatCoreWing(entry.core, entry.wing),
            formatTrifix(entry.trifix, entry.trifixWings),
            entry.instincts,
            entry.sourceCredit,
            ownerName,
            ...(entry.videoNotes ?? []).map((n) => `${n.title} ${n.createdByName ?? ''}`),
          ]
            .join(' ')
            .toLowerCase();
          if (!matchesTrifix && !hay.includes(q)) continue;
        }

        const coreWing = formatCoreWing(entry.core, entry.wing);
        const trifix = formatTrifix(entry.trifix, entry.trifixWings);
        const statusLabel =
          entry.visibility === 'draft'
            ? 'Admin Only'
            : entry.visibility === 'archived'
              ? 'Archived'
              : VERIFICATION_STATUS_META[verification].shortLabel;

        items.push({
          key: `entry:${entry.id}`,
          selection: { kind: 'entry', id: entry.id },
          name: entry.name,
          kicker: `${statusLabel} · ${entry.category}`,
          statusLabel,
          category: entry.category,
          core: entry.core,
          trifix,
          instincts: entry.instincts,
          shorthand: formatEntrySummary(entry),
          ownerUid,
          ownerName,
          reportCount: videoNoteCount,
          clipCount,
          profileVisibility: entry.visibility,
          videoVisibility: entryVideoVis,
          hasAdminOnlyVideoNotes: hasAdminOnlyNotes,
          imageUrl: entry.imageUrl,
          fallbackSrc: `/api/entries/${encodeURIComponent(entry.id)}/portrait`,
          cohort:
            entry.visibility === 'draft'
              ? 'draft'
              : verification === 'provisional'
                ? 'provisional'
                : 'verified',
          updatedAtMs: Date.parse(entry.updatedAt || entry.createdAt || '') || 0,
          updatedAtIso: entry.updatedAt || entry.createdAt,
        });
      }
    }

    const skipQueueAndRequests =
      typeFilter !== 'all' ||
      evidenceFilter === 'has-evidence' ||
      visibilityFilter === 'public' ||
      (ownerFilter === 'mine' && Boolean(currentUserUid));

    if (includeQueue && !skipQueueAndRequests && categoryFilter === 'all') {
      for (const item of typingNextItems) {
        if (q && !item.name.toLowerCase().includes(q)) continue;
        items.push({
          key: `queue:${item.id}`,
          selection: { kind: 'queue', id: item.id },
          name: item.name,
          kicker: 'Up Next Queue',
          statusLabel: 'Up Next',
          category: 'Queue',
          core: '',
          trifix: '',
          instincts: '',
          shorthand: 'Queued for typing',
          ownerUid: item.createdBy || 'unknown',
          ownerName: editorNameByUid.get(item.createdBy) || 'Editor',
          reportCount: 0,
          clipCount: 0,
          imageUrl: item.imageUrl,
          fallbackSrc: `/api/typing-next/${encodeURIComponent(item.id)}/portrait`,
          cohort: 'queue',
          updatedAtMs: Date.parse(item.createdAt || '') || 0,
          updatedAtIso: item.createdAt,
        });
      }
    }

    if (includeRequests && !skipQueueAndRequests) {
      for (const sub of pendingSubmissions) {
        if (categoryFilter !== 'all' && sub.category !== categoryFilter) continue;
        if (
          q &&
          !`${sub.name} ${sub.subtitle} ${sub.category} ${sub.sourceCredit} ${sub.submitterNote} ${sub.notes}`
            .toLowerCase()
            .includes(q)
        ) {
          continue;
        }
        items.push({
          key: `submission:${sub.id}`,
          selection: { kind: 'submission', id: sub.id },
          name: sub.name,
          kicker: `Request · ${sub.category}`,
          statusLabel: 'Request',
          category: sub.category,
          core: sub.core,
          trifix: sub.trifix,
          instincts: sub.instincts,
          shorthand:
            isPreTyped(sub) && sub.core
              ? [formatCoreWing(sub.core, sub.wing), sub.trifix.trim(), sub.instincts]
                  .filter(Boolean)
                  .join(' · ')
              : sub.sourceCredit
                ? `Source: ${sub.sourceCredit}`
                : 'Community request',
          ownerUid: 'community',
          ownerName: 'Community',
          reportCount: 0,
          clipCount: 0,
          imageUrl: sub.imageUrl,
          cohort: 'request',
          updatedAtMs: Date.parse(sub.createdAt || '') || 0,
          updatedAtIso: sub.createdAt,
        });
      }
    }

    return items.sort((a, b) => {
      if (sortMode === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortMode === 'clips') {
        const diff = b.clipCount + b.reportCount - (a.clipCount + a.reportCount);
        if (diff !== 0) return diff;
      }
      if (sortMode === 'core') {
        const ac = a.core ? Number(a.core) : 99;
        const bc = b.core ? Number(b.core) : 99;
        if (ac !== bc) return ac - bc;
      }
      return b.updatedAtMs - a.updatedAtMs || a.name.localeCompare(b.name);
    });
  }, [
    entries,
    typingNextItems,
    pendingSubmissions,
    cohortFilter,
    searchQuery,
    categoryFilter,
    typeFilter,
    ownerFilter,
    evidenceFilter,
    visibilityFilter,
    sortMode,
    currentUserUid,
    editorNameByUid,
  ]);

  // Effective grouping mode
  const effectiveGroupMode: Exclude<ProfilesGroupMode, 'auto'> =
    groupMode === 'auto' ? (cohortFilter === 'active' ? 'stage' : 'none') : groupMode;

  const groupedSubjectItems = useMemo<Array<{ key: string; label: string; items: SubjectListItem[] }>>(() => {
    if (effectiveGroupMode === 'none') {
      return [{ key: 'all', label: '', items: subjectItems }];
    }
    const map = new Map<string, { key: string; label: string; order: number; items: SubjectListItem[] }>();
    for (const item of subjectItems) {
      let gKey = 'other';
      let gLabel = 'Other';
      let gOrder = 99;

      if (effectiveGroupMode === 'stage') {
        gKey = item.cohort;
        gLabel = COHORT_GROUP_LABELS[item.cohort];
        gOrder = COHORT_GROUP_ORDER[item.cohort];
      } else if (effectiveGroupMode === 'category') {
        gKey = item.category;
        gLabel = item.category;
        gOrder = 0;
      } else if (effectiveGroupMode === 'core') {
        if (item.core) {
          gKey = `core-${item.core}`;
          gLabel = `Type ${item.core} · ${CORE_META[item.core].name}`;
          gOrder = Number(item.core);
        } else {
          gKey = 'untyped';
          gLabel = 'Untyped (Queue & Requests)';
          gOrder = 10;
        }
      } else if (effectiveGroupMode === 'editor') {
        gKey = item.ownerUid;
        gLabel = item.ownerUid === currentUserUid ? `${item.ownerName} (You)` : item.ownerName;
        gOrder = item.ownerUid === currentUserUid ? 0 : 1;
      }

      const existing = map.get(gKey);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(gKey, { key: gKey, label: gLabel, order: gOrder, items: [item] });
      }
    }

    return [...map.values()].sort(
      (a, b) => a.order - b.order || a.label.localeCompare(b.label),
    );
  }, [subjectItems, effectiveGroupMode, currentUserUid]);

  // Flat visible order respecting collapsed groups (for Prev/Next & Arrow-key navigation)
  const navigableItems = useMemo(() => {
    if (effectiveGroupMode === 'none') return subjectItems;
    const flat: SubjectListItem[] = [];
    for (const group of groupedSubjectItems) {
      if (collapsedGroups[group.key]) continue;
      flat.push(...group.items);
    }
    return flat;
  }, [subjectItems, effectiveGroupMode, groupedSubjectItems, collapsedGroups]);

  // Pinned + Recently Opened working set strip
  const workingSetEntries = useMemo(() => {
    const byId = new Map(entries.map((e) => [e.id, e]));
    const pinned = pinnedIds.map((id) => byId.get(id)).filter((e): e is EnneagramEntry => Boolean(e));
    const pinnedSet = new Set(pinned.map((e) => e.id));
    const recents = recentIds
      .filter((id) => !pinnedSet.has(id))
      .map((id) => byId.get(id))
      .filter((e): e is EnneagramEntry => Boolean(e));
    return {
      pinned: pinned.slice(0, 6),
      recents: recents.slice(0, Math.max(0, 6 - pinned.length)),
    };
  }, [entries, pinnedIds, recentIds]);

  // Keep valid selection across filter/list changes in split view
  useEffect(() => {
    if (subjectItems.length === 0) {
      setSelection(null);
      return;
    }
    const stillExists =
      selection &&
      subjectItems.some(
        (item) => item.selection.kind === selection.kind && item.selection.id === selection.id,
      );
    if (!stillExists && viewMode === 'split') {
      setSelection(subjectItems[0].selection);
    }
  }, [subjectItems, selection, viewMode]);

  // Arrow-key navigation & Escape to close drawer/compare
  useEffect(() => {
    if (primaryTab !== 'profiles') return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (compareModalOpen) {
          setCompareModalOpen(false);
          return;
        }
        if (drawerOpen) {
          setDrawerOpen(false);
          return;
        }
      }
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      if (navigableItems.length === 0) return;

      const currentIdx = selection
        ? navigableItems.findIndex(
            (i) => i.selection.kind === selection.kind && i.selection.id === selection.id,
          )
        : -1;
      const nextIdx =
        event.key === 'ArrowDown'
          ? (currentIdx + 1) % navigableItems.length
          : currentIdx <= 0
            ? navigableItems.length - 1
            : currentIdx - 1;
      event.preventDefault();
      const nextItem = navigableItems[nextIdx];
      setSelection(nextItem.selection);
      if (nextItem.selection.kind === 'entry') {
        recordRecentEntry(nextItem.selection.id);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [primaryTab, navigableItems, selection, drawerOpen, compareModalOpen]);

  const selectedEntry = useMemo(
    () =>
      selection?.kind === 'entry'
        ? (entries.find((e) => e.id === selection.id) ?? null)
        : null,
    [entries, selection],
  );

  const selectedQueueItem = useMemo(
    () =>
      selection?.kind === 'queue'
        ? (typingNextItems.find((i) => i.id === selection.id) ?? null)
        : null,
    [typingNextItems, selection],
  );

  const selectedSubmission = useMemo(
    () =>
      selection?.kind === 'submission'
        ? (pendingSubmissions.find((s) => s.id === selection.id) ?? null)
        : null,
    [pendingSubmissions, selection],
  );

  const selectedEntryCollaborated = useMemo(() => {
    if (!selectedEntry) {
      return { subjectName: '', candidates: [] as CollaboratedCandidate[] };
    }
    return buildCollaboratedCandidatesForSubject({
      entries,
      resolver: identityResolver,
      entryId: selectedEntry.id,
      subjectName: selectedEntry.name,
    });
  }, [selectedEntry, entries, identityResolver]);

  const selectedNavIndex = useMemo(() => {
    if (!selection) return -1;
    return navigableItems.findIndex(
      (i) => i.selection.kind === selection.kind && i.selection.id === selection.id,
    );
  }, [navigableItems, selection]);

  const selectedBulkEntries = useMemo(() => {
    const idSet = new Set(selectedBulkIds);
    return entries.filter((e) => idSet.has(e.id));
  }, [entries, selectedBulkIds]);

  // Reset inline editor draft whenever selected entry changes (preserving unsaved edits across inline visibility toggles)
  useEffect(() => {
    if (!selectedEntry) {
      prevDraftEntryIdRef.current = null;
      skipNextDraftResetRef.current = false;
      setDraft(null);
      setSaveFeedback(null);
      return;
    }
    if (prevDraftEntryIdRef.current === selectedEntry.id && skipNextDraftResetRef.current) {
      skipNextDraftResetRef.current = false;
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              visibility: selectedEntry.visibility,
              videoVisibility: selectedEntry.videoVisibility ?? 'admin_only',
            }
          : buildInlineDraftFromEntry(selectedEntry),
      );
      return;
    }
    prevDraftEntryIdRef.current = selectedEntry.id;
    skipNextDraftResetRef.current = false;
    setDraft(buildInlineDraftFromEntry(selectedEntry));
    setSaveFeedback(null);
  }, [
    selectedEntry?.id,
    selectedEntry?.updatedAt,
    selectedEntry?.visibility,
    selectedEntry?.videoVisibility,
  ]);

  // Compute formatted trifix for inline draft
  const draftComputed = useMemo(() => {
    if (!draft) return null;
    const trifixCode = draft.includeTrifix
      ? buildTrifixCode(
          draft.core,
          draft.gutFix,
          draft.heartFix,
          draft.headFix,
          draft.trifixOrder,
        )
      : '';
    const trifixWings = draft.includeTrifix
      ? buildTrifixWingsString(trifixCode, draft.wingsByCenter)
      : '';
    const trifixDisplay = draft.includeTrifix
      ? formatTrifix(trifixCode, trifixWings)
      : 'Core only';
    const tritypeProfile = draft.includeTrifix ? findTritypeProfile(trifixCode) : null;
    const validCoreWings = getValidWingsForCore(draft.core);
    return {
      trifixCode,
      trifixWings,
      trifixDisplay,
      tritypeProfile,
      validCoreWings,
    };
  }, [draft]);

  function recordRecentEntry(entryId: string) {
    setRecentIds((prev) => [entryId, ...prev.filter((id) => id !== entryId)].slice(0, 8));
  }

  function handleSelectItem(nextSel: NonNullable<SubjectSelection>, openDrawerInWideMode = true) {
    setSelection(nextSel);
    if (nextSel.kind === 'entry') {
      recordRecentEntry(nextSel.id);
    }
    if (openDrawerInWideMode && viewMode !== 'split') {
      setDrawerOpen(true);
    }
  }

  function handleTogglePin(entryId: string) {
    setPinnedIds((prev) =>
      prev.includes(entryId)
        ? prev.filter((id) => id !== entryId)
        : [entryId, ...prev].slice(0, 6),
    );
  }

  function handleToggleBulkId(entryId: string) {
    setBulkFeedback(null);
    setSelectedBulkIds((prev) =>
      prev.includes(entryId) ? prev.filter((id) => id !== entryId) : [...prev, entryId],
    );
  }

  function handleToggleSelectAllVisibleEntries() {
    const visibleEntryIds = subjectItems
      .filter((i) => i.selection.kind === 'entry')
      .map((i) => i.selection.id);
    if (visibleEntryIds.length === 0) return;
    const allSelected = visibleEntryIds.every((id) => selectedBulkIds.includes(id));
    if (allSelected) {
      setSelectedBulkIds([]);
    } else {
      setSelectedBulkIds(visibleEntryIds);
    }
  }

  async function handleBulkVisibility(next: EntryVisibility) {
    if (!canEdit || selectedBulkEntries.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    setBulkFeedback(null);
    try {
      for (const entry of selectedBulkEntries) {
        if (entry.visibility !== next) {
          await onSetEntryVisibility(entry, next);
        }
      }
      setBulkFeedback(
        `Updated ${selectedBulkEntries.length} ${selectedBulkEntries.length === 1 ? 'profile' : 'profiles'} to ${next}.`,
      );
      setSelectedBulkIds([]);
    } catch {
      setBulkFeedback('Some profiles could not be updated. Please try again.');
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkVerification(status: EntryVerificationStatus) {
    if (!canEdit || selectedBulkEntries.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    setBulkFeedback(null);
    try {
      for (const entry of selectedBulkEntries) {
        await onUpdateEntry(
          entry.id,
          buildEntryInputFromEntry(entry, { verificationStatus: status }),
        );
      }
      setBulkFeedback(
        `Marked ${selectedBulkEntries.length} ${selectedBulkEntries.length === 1 ? 'profile' : 'profiles'} as ${VERIFICATION_STATUS_META[status].shortLabel}.`,
      );
      setSelectedBulkIds([]);
    } catch {
      setBulkFeedback('Could not update verification status for all selected profiles.');
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkCategory(category: EntryCategory) {
    if (!canEdit || selectedBulkEntries.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    setBulkFeedback(null);
    try {
      for (const entry of selectedBulkEntries) {
        if (entry.category !== category) {
          await onUpdateEntry(entry.id, buildEntryInputFromEntry(entry, { category }));
        }
      }
      setBulkFeedback(
        `Moved ${selectedBulkEntries.length} ${selectedBulkEntries.length === 1 ? 'profile' : 'profiles'} to ${category}.`,
      );
      setSelectedBulkIds([]);
    } catch {
      setBulkFeedback('Could not move all selected profiles.');
    } finally {
      setBulkBusy(false);
    }
  }

  function handleDraftCoreChange(nextCore: CoreType) {
    setSaveFeedback(null);
    setDraft((prev) => {
      if (!prev) return prev;
      const allowedWings = getValidWingsForCore(nextCore);
      const nextCenter = getCenterForType(nextCore);
      const existingCenterWing = prev.wingsByCenter[nextCenter];
      const nextWing: WingType =
        prev.wing && allowedWings.includes(prev.wing as CoreType)
          ? prev.wing
          : existingCenterWing && allowedWings.includes(existingCenterWing)
            ? existingCenterWing
            : '';

      const nextCenterId = TITLE_TO_CENTER[nextCenter];
      const nextOrder: TrifixCenterOrder = [
        nextCenterId,
        ...prev.trifixOrder.filter((c) => c !== nextCenterId),
      ] as TrifixCenterOrder;

      return {
        ...prev,
        core: nextCore,
        wing: nextWing,
        heartFix: nextCenter === 'Heart' ? nextCore : prev.heartFix,
        headFix: nextCenter === 'Head' ? nextCore : prev.headFix,
        gutFix: nextCenter === 'Gut' ? nextCore : prev.gutFix,
        trifixOrder: nextOrder,
        wingsByCenter: {
          ...prev.wingsByCenter,
          [nextCenter]: nextWing,
        },
      };
    });
  }

  function handleDraftCoreWingChange(nextWing: WingType) {
    setSaveFeedback(null);
    setDraft((prev) => {
      if (!prev) return prev;
      const coreCenter = getCenterForType(prev.core);
      return {
        ...prev,
        wing: nextWing,
        wingsByCenter: {
          ...prev.wingsByCenter,
          [coreCenter]: nextWing,
        },
      };
    });
  }

  function handleDraftCenterFixChange(center: 'Heart' | 'Head' | 'Gut', nextFix: CoreType) {
    setSaveFeedback(null);
    setDraft((prev) => {
      if (!prev) return prev;
      const allowed = getValidWingsForCore(nextFix);
      const prevWing = prev.wingsByCenter[center];
      const nextWing: WingType = prevWing && allowed.includes(prevWing) ? prevWing : '';
      const isCoreCenter = getCenterForType(prev.core) === center;
      return {
        ...prev,
        core: isCoreCenter ? nextFix : prev.core,
        wing: isCoreCenter ? nextWing : prev.wing,
        heartFix: center === 'Heart' ? nextFix : prev.heartFix,
        headFix: center === 'Head' ? nextFix : prev.headFix,
        gutFix: center === 'Gut' ? nextFix : prev.gutFix,
        wingsByCenter: {
          ...prev.wingsByCenter,
          [center]: nextWing,
        },
      };
    });
  }

  function handleDraftCenterWingChange(center: 'Heart' | 'Head' | 'Gut', nextWing: WingType) {
    setSaveFeedback(null);
    setDraft((prev) => {
      if (!prev) return prev;
      const isCoreCenter = getCenterForType(prev.core) === center;
      return {
        ...prev,
        wing: isCoreCenter ? nextWing : prev.wing,
        wingsByCenter: {
          ...prev.wingsByCenter,
          [center]: nextWing,
        },
      };
    });
  }

  async function handleSaveInlineProfile(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !selectedEntry || !draft || !draftComputed || savingDraft) return;
    if (!draft.name.trim()) {
      setSaveFeedback({ type: 'error', text: 'Name cannot be empty.' });
      return;
    }

    setSavingDraft(true);
    setSaveFeedback(null);
    try {
      const payload: EnneagramEntryInput = {
        name: draft.name.trim(),
        subtitle: draft.subtitle.trim(),
        category: draft.category,
        imageUrl: selectedEntry.imageUrl,
        core: draft.core,
        wing: draft.wing,
        trifix: draftComputed.trifixCode,
        trifixWings: draftComputed.trifixWings,
        instincts: draft.instincts,
        expandedInstincts: selectedEntry.expandedInstincts ?? '',
        wingsOfMovement: selectedEntry.wingsOfMovement ?? '',
        fixationSteps: selectedEntry.fixationSteps ?? '',
        typingVideoUrl: draft.typingVideoUrl.trim(),
        videoVisibility: draft.videoVisibility,
        videoTimestamps: selectedEntry.videoTimestamps ?? [],
        coreEvidence: draft.coreEvidence.trim(),
        trifixEvidence: draft.trifixEvidence.trim(),
        subtypeNotes: draft.subtypeNotes.trim(),
        sourceCredit: selectedEntry.sourceCredit,
        notes: draft.notes.trim(),
        visibility: draft.visibility,
        verificationStatus: draft.verificationStatus,
      };
      await onUpdateEntry(selectedEntry.id, payload);
      setSaveFeedback({ type: 'success', text: 'Profile saved.' });
    } catch (err) {
      setSaveFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save profile changes.',
      });
    } finally {
      setSavingDraft(false);
    }
  }

  async function handlePublishRequest(sub: EntrySubmission) {
    if (!canEdit || busySubmissionId) return;
    setBusySubmissionId(sub.id);
    try {
      await onPublishFromQueue(submissionToEntryInput(sub, defaultVisibility));
      await updateSubmissionStatus(sub.id, 'approved');
      await loadAuxData();
    } finally {
      setBusySubmissionId(null);
    }
  }

  async function handleDeclineRequest(sub: EntrySubmission) {
    if (!canEdit || busySubmissionId) return;
    setBusySubmissionId(sub.id);
    try {
      await updateSubmissionStatus(sub.id, 'rejected');
      await loadAuxData();
    } finally {
      setBusySubmissionId(null);
    }
  }

  async function handleExportReportDocx(entry: EnneagramEntry, note: VideoNoteFile) {
    const key = `${entry.id}:${note.id}`;
    if (exportingNoteKey) return;
    setExportingNoteKey(key);
    try {
      await exportVideoReportDocx(buildExportInput(entry, note));
    } finally {
      setExportingNoteKey(null);
    }
  }

  function handleExportReportPdf(entry: EnneagramEntry, note: VideoNoteFile) {
    exportVideoReportPdf(buildExportInput(entry, note));
  }

  function handleJumpToAdminReport(entry: EnneagramEntry, note?: VideoNoteFile) {
    setReportTargetWorkspaceUid(note?.createdBy || entry.createdBy || null);
    setReportTargetEntryId(entry.id);
    setDrawerOpen(false);
    setPrimaryTab('reports');
  }

  function resetAllFilters() {
    setSearchQuery('');
    setCategoryFilter('all');
    setTypeFilter('all');
    setOwnerFilter('all');
    setEvidenceFilter('all');
    setVisibilityFilter('all');
  }

  const hasExtraFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== 'all' ||
    typeFilter !== 'all' ||
    ownerFilter !== 'all' ||
    evidenceFilter !== 'all' ||
    visibilityFilter !== 'all';

  const cohortTabs: Array<{ id: CohortFilter; label: string; count: number }> = [
    { id: 'active', label: 'All Active', count: cohortCounts.active },
    { id: 'drafts', label: 'Drafts & Unconfirmed', count: cohortCounts.drafts },
    { id: 'up-next', label: 'Up Next Queue', count: cohortCounts.upNext },
    { id: 'requests', label: 'Requests', count: cohortCounts.requests },
    { id: 'all', label: 'All Profiles', count: cohortCounts.all },
  ];

  const isLoadingList = entriesLoading || loadingAux;
  const visibleEntryIds = subjectItems
    .filter((i) => i.selection.kind === 'entry')
    .map((i) => i.selection.id);
  const allVisibleEntriesSelected =
    visibleEntryIds.length > 0 && visibleEntryIds.every((id) => selectedBulkIds.includes(id));

  function renderSelectedDossier() {
    if (selectedEntry && draft && draftComputed) {
      const isPinned = pinnedIds.includes(selectedEntry.id);
      return (
        <div className="space-y-5">
          {/* Profile Header Strip */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-14 h-16 shrink-0 border border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden">
                <PortraitImage
                  src={selectedEntry.imageUrl}
                  name={selectedEntry.name}
                  aspectClass="aspect-[7/8]"
                  fallbackSrc={`/api/entries/${encodeURIComponent(selectedEntry.id)}/portrait`}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <span>{selectedEntry.category}</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    disabled={togglingInlineVisibility}
                    onClick={() => {
                      const nextVis: EntryVisibility =
                        selectedEntry.visibility === 'published' ? 'draft' : 'published';
                      skipNextDraftResetRef.current = true;
                      setTogglingInlineVisibility(true);
                      void onSetEntryVisibility(selectedEntry, nextVis)
                        .then(() => {
                          setSaveFeedback({
                            type: 'success',
                            text: `Profile visibility set to ${nextVis === 'published' ? 'PUBLIC' : 'ADMIN ONLY'} (unsaved edits preserved).`,
                          });
                        })
                        .finally(() => setTogglingInlineVisibility(false));
                    }}
                    title="Toggle profile visibility without losing unsaved edits"
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] border cursor-pointer disabled:opacity-50 ${
                      selectedEntry.visibility === 'published'
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--draft-text,var(--text-secondary))]'
                    }`}
                  >
                    {selectedEntry.visibility === 'published' ? (
                      <Globe className="w-2.5 h-2.5" />
                    ) : (
                      <Lock className="w-2.5 h-2.5" />
                    )}
                    {selectedEntry.visibility === 'published'
                      ? 'PUBLIC'
                      : selectedEntry.visibility === 'archived'
                        ? 'ARCHIVED'
                        : 'ADMIN ONLY'}
                  </button>
                  {onSetEntryVideoVisibility && (
                    <button
                      type="button"
                      disabled={togglingInlineVisibility}
                      onClick={() => {
                        const nextVis: ContentVisibility =
                          selectedEntry.videoVisibility === 'admin_only' ? 'public' : 'admin_only';
                        skipNextDraftResetRef.current = true;
                        setTogglingInlineVisibility(true);
                        void onSetEntryVideoVisibility(selectedEntry.id, nextVis)
                          .then(() => {
                            setSaveFeedback({
                              type: 'success',
                              text: `Video link set to ${nextVis === 'public' ? 'PUBLIC' : 'ADMIN ONLY'} (unsaved edits preserved).`,
                            });
                          })
                          .finally(() => setTogglingInlineVisibility(false));
                      }}
                      title="Toggle primary typing video link visibility without losing unsaved edits"
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] border cursor-pointer disabled:opacity-50 ${
                        selectedEntry.videoVisibility === 'admin_only'
                          ? 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--draft-text,var(--text-secondary))]'
                          : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      }`}
                    >
                      {selectedEntry.videoVisibility === 'admin_only' ? (
                        <Lock className="w-2.5 h-2.5" />
                      ) : (
                        <Globe className="w-2.5 h-2.5" />
                      )}
                      {selectedEntry.videoVisibility === 'admin_only' ? 'VIDEO ADMIN ONLY' : 'VIDEO PUBLIC'}
                    </button>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    {VERIFICATION_STATUS_META[resolveEntryVerificationStatus(selectedEntry)].label}
                  </span>
                </div>
                <h2 className="mt-1 font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)] truncate">
                  {selectedEntry.name}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-[var(--accent-text)] tabular-nums">
                  {[
                    formatCoreWing(draft.core, draft.wing),
                    draft.includeTrifix ? draftComputed.trifixDisplay : 'Core only',
                    draft.instincts,
                    draftComputed.tritypeProfile?.title ?? '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleTogglePin(selectedEntry.id)}
                title={isPinned ? 'Unpin from working set' : 'Pin to working set'}
                className={`h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  isPinned
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
                {isPinned ? 'Pinned' : 'Pin'}
              </button>
              <button
                type="button"
                onClick={() => onAnalyzeInTool(selectedEntry)}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                Open in Typing Tool
              </button>
              <button
                type="button"
                onClick={() => onOpenDetail(selectedEntry)}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
              >
                View Card
              </button>
              <button
                type="button"
                onClick={() => onEditEntryModal(selectedEntry)}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Full Form
              </button>
            </div>
          </div>

          {/* Inline Typing Assessment & Trifix Stacking Form */}
          <form
            onSubmit={(e) => void handleSaveInlineProfile(e)}
            className="border border-[var(--border-line)] bg-[var(--bg-surface)]"
          >
            <div className="px-4 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)]">
                Inline Typing Dossier
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={togglingInlineVisibility}
                  onClick={() => {
                    const nextVis: EntryVisibility =
                      selectedEntry.visibility === 'published' ? 'draft' : 'published';
                    skipNextDraftResetRef.current = true;
                    setTogglingInlineVisibility(true);
                    void onSetEntryVisibility(selectedEntry, nextVis)
                      .then(() => {
                        setSaveFeedback({
                          type: 'success',
                          text: `Profile visibility set to ${nextVis === 'published' ? 'PUBLIC' : 'ADMIN ONLY'}.`,
                        });
                      })
                      .finally(() => setTogglingInlineVisibility(false));
                  }}
                  className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {selectedEntry.visibility === 'published' ? 'Make Admin Only' : 'Publish Card'}
                </button>
                <button
                  type="submit"
                  disabled={savingDraft}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingDraft ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-5">
              {saveFeedback && (
                <div
                  className={`px-3 py-2 text-xs border ${
                    saveFeedback.type === 'success'
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
                  }`}
                >
                  {saveFeedback.text}
                </div>
              )}

              {/* Identity & Status Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="sm:col-span-2">
                  <label htmlFor="tpm-name" className={labelCls}>
                    Person / Subject Name
                  </label>
                  <input
                    id="tpm-name"
                    type="text"
                    maxLength={FIELD_LIMITS.nameMax}
                    value={draft.name}
                    onChange={(e) => setDraft((p) => (p ? { ...p, name: e.target.value } : p))}
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label htmlFor="tpm-category" className={labelCls}>
                    Category
                  </label>
                  <select
                    id="tpm-category"
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((p) =>
                        p ? { ...p, category: e.target.value as EntryCategory } : p,
                      )
                    }
                    className={fieldCls}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tpm-visibility" className={labelCls}>
                    Visibility
                  </label>
                  <select
                    id="tpm-visibility"
                    value={draft.visibility}
                    onChange={(e) =>
                      setDraft((p) =>
                        p ? { ...p, visibility: e.target.value as EntryVisibility } : p,
                      )
                    }
                    className={fieldCls}
                  >
                    {VISIBILITIES.map((vis) => (
                      <option key={vis} value={vis}>
                        {vis === 'published'
                          ? 'Public (Catalog)'
                          : vis === 'draft'
                            ? 'Admin Only (Draft)'
                            : 'Archived'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label htmlFor="tpm-subtitle" className={labelCls}>
                    Subtitle / Role
                  </label>
                  <input
                    id="tpm-subtitle"
                    type="text"
                    maxLength={FIELD_LIMITS.subtitleMax}
                    value={draft.subtitle}
                    onChange={(e) => setDraft((p) => (p ? { ...p, subtitle: e.target.value } : p))}
                    placeholder="e.g. Film Director, Musician, Interview Subject"
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label htmlFor="tpm-verification" className={labelCls}>
                    Verification
                  </label>
                  <select
                    id="tpm-verification"
                    value={draft.verificationStatus}
                    onChange={(e) =>
                      setDraft((p) =>
                        p
                          ? {
                              ...p,
                              verificationStatus: e.target.value as EntryVerificationStatus,
                            }
                          : p,
                      )
                    }
                    className={fieldCls}
                  >
                    {VERIFICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {VERIFICATION_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Core, Wing, Instincts Row */}
              <div className="pt-4 border-t border-[var(--border-line)] grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="tpm-core" className={labelCls}>
                    Core Type
                  </label>
                  <select
                    id="tpm-core"
                    value={draft.core}
                    onChange={(e) => handleDraftCoreChange(e.target.value as CoreType)}
                    className={fieldCls}
                  >
                    {CORE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        Type {t} · {CORE_META[t].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tpm-wing" className={labelCls}>
                    Core Wing
                  </label>
                  <select
                    id="tpm-wing"
                    value={draft.wing}
                    onChange={(e) => handleDraftCoreWingChange(e.target.value as WingType)}
                    className={fieldCls}
                  >
                    <option value="">No dominant wing</option>
                    {draftComputed.validCoreWings.map((w) => (
                      <option key={w} value={w}>
                        {draft.core}w{w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tpm-instincts" className={labelCls}>
                    Instinct Stacking
                  </label>
                  <select
                    id="tpm-instincts"
                    value={draft.instincts}
                    onChange={(e) =>
                      setDraft((p) =>
                        p ? { ...p, instincts: e.target.value as InstinctStacking } : p,
                      )
                    }
                    className={fieldCls}
                  >
                    {INSTINCTS.map((inst) => (
                      <option key={inst} value={inst}>
                        {inst}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Trifix Stacking Order + Fix Numbers & Per-Fix Wings */}
              <div className="pt-4 border-t border-[var(--border-line)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                      Trifix Stacking Order &amp; Per-Fix Wings
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSaveFeedback(null);
                        setDraft((p) => {
                          if (!p) return p;
                          const nextInclude = !p.includeTrifix;
                          if (!nextInclude) {
                            return { ...p, includeTrifix: false };
                          }
                          const coreCenter = getCenterForType(p.core);
                          const coreCenterId = TITLE_TO_CENTER[coreCenter];
                          return {
                            ...p,
                            includeTrifix: true,
                            heartFix: coreCenter === 'Heart' ? p.core : p.heartFix,
                            headFix: coreCenter === 'Head' ? p.core : p.headFix,
                            gutFix: coreCenter === 'Gut' ? p.core : p.gutFix,
                            trifixOrder: [
                              coreCenterId,
                              ...p.trifixOrder.filter((c) => c !== coreCenterId),
                            ] as TrifixCenterOrder,
                            wingsByCenter: {
                              ...p.wingsByCenter,
                              [coreCenter]: p.wing,
                            },
                          };
                        });
                      }}
                      className="px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                    >
                      {draft.includeTrifix ? 'Switch to Core only' : '+ Add trifix'}
                    </button>
                  </div>
                  <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                    {draftComputed.trifixDisplay}
                    {draftComputed.tritypeProfile ? ` · ${draftComputed.tritypeProfile.title}` : ''}
                  </span>
                </div>

                {draft.includeTrifix ? (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {TRIFIX_ORDER_PRESETS.map((preset) => {
                        const active = getTrifixOrderKey(draft.trifixOrder) === preset.key;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setDraft((p) => (p ? { ...p, trifixOrder: preset.order } : p))
                            }
                            className={`px-2.5 py-1 text-[11px] font-mono border transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                                : 'border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {draft.trifixOrder.map((centerId, slotIndex) => {
                        const centerTitle = CENTER_TO_TITLE[centerId];
                        const fixTypes =
                          centerId === 'heart'
                            ? HEART_TYPES
                            : centerId === 'head'
                              ? HEAD_TYPES
                              : GUT_TYPES;
                        const fixValue =
                          centerId === 'heart'
                            ? draft.heartFix
                            : centerId === 'head'
                              ? draft.headFix
                              : draft.gutFix;
                        const wingValue = draft.wingsByCenter[centerTitle];
                        const validFixWings = getValidWingsForCore(fixValue);

                        return (
                          <div
                            key={centerId}
                            className="p-3 border border-[var(--border-line)] bg-[var(--bg-section)] space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                                {slotIndex === 0 ? 'Lead' : slotIndex === 1 ? '2nd' : '3rd'} ·{' '}
                                {centerTitle}
                              </span>
                              <span className="font-mono text-xs font-medium text-[var(--accent-text)] tabular-nums">
                                {formatCoreWing(fixValue, wingValue)}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <select
                                aria-label={`${centerTitle} fix`}
                                value={fixValue}
                                onChange={(e) =>
                                  handleDraftCenterFixChange(
                                    centerTitle,
                                    e.target.value as CoreType,
                                  )
                                }
                                className={fieldCls}
                              >
                                {fixTypes.map((ft) => (
                                  <option key={ft} value={ft}>
                                    {ft}
                                  </option>
                                ))}
                              </select>

                              <select
                                aria-label={`${centerTitle} wing`}
                                value={wingValue}
                                onChange={(e) =>
                                  handleDraftCenterWingChange(
                                    centerTitle,
                                    e.target.value as WingType,
                                  )
                                }
                                className={fieldCls}
                              >
                                <option value="">No wing</option>
                                {validFixWings.map((fw) => (
                                  <option key={fw} value={fw}>
                                    w{fw}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="px-3 py-2 border border-dashed border-[var(--border-line)] bg-[var(--bg-section)] text-xs text-[var(--text-muted)]">
                    Saved as a core-only entry ({formatCoreWing(draft.core, draft.wing)} · {draft.instincts}). Click &ldquo;+ Add trifix&rdquo; anytime to assign Heart, Head, and Gut fixes.
                  </p>
                )}
              </div>

              {/* Video Link & Evidence Notes */}
              <div className="pt-4 border-t border-[var(--border-line)] space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-8">
                    <label htmlFor="tpm-video-url" className={labelCls}>
                      Primary Reference Video URL
                    </label>
                    <input
                      id="tpm-video-url"
                      type="url"
                      maxLength={FIELD_LIMITS.urlMax}
                      value={draft.typingVideoUrl}
                      onChange={(e) =>
                        setDraft((p) => (p ? { ...p, typingVideoUrl: e.target.value } : p))
                      }
                      placeholder="https://www.youtube.com/watch?v=..."
                      className={fieldCls}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label htmlFor="tpm-video-visibility" className={labelCls}>
                      Video Link Visibility
                    </label>
                    <div className="flex items-center gap-1.5">
                      <select
                        id="tpm-video-visibility"
                        value={draft.videoVisibility}
                        onChange={(e) =>
                          setDraft((p) =>
                            p
                              ? { ...p, videoVisibility: e.target.value as ContentVisibility }
                              : p,
                          )
                        }
                        className={fieldCls}
                      >
                        <option value="admin_only">Admin Only</option>
                        <option value="public">Public</option>
                      </select>
                      {onSetEntryVideoVisibility && (
                        <button
                          type="button"
                          disabled={togglingInlineVisibility}
                          onClick={() => {
                            const nextVis: ContentVisibility =
                              draft.videoVisibility === 'admin_only' ? 'public' : 'admin_only';
                            skipNextDraftResetRef.current = true;
                            setDraft((p) => (p ? { ...p, videoVisibility: nextVis } : p));
                            setTogglingInlineVisibility(true);
                            void onSetEntryVideoVisibility(selectedEntry.id, nextVis)
                              .then(() => {
                                setSaveFeedback({
                                  type: 'success',
                                  text: `Video link saved as ${nextVis === 'public' ? 'PUBLIC' : 'ADMIN ONLY'}.`,
                                });
                              })
                              .finally(() => setTogglingInlineVisibility(false));
                          }}
                          title="Apply video visibility change immediately"
                          className={`h-[38px] shrink-0 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border cursor-pointer disabled:opacity-50 ${
                            draft.videoVisibility === 'admin_only'
                              ? 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--draft-text,var(--text-secondary))]'
                              : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          }`}
                        >
                          {draft.videoVisibility === 'admin_only' ? (
                            <Lock className="w-3 h-3" />
                          ) : (
                            <Globe className="w-3 h-3" />
                          )}
                          {draft.videoVisibility === 'admin_only' ? 'ADMIN' : 'PUBLIC'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="tpm-core-evidence" className={labelCls}>
                      Core Type Reasoning
                    </label>
                    <textarea
                      id="tpm-core-evidence"
                      rows={3}
                      maxLength={FIELD_LIMITS.evidenceMax}
                      value={draft.coreEvidence}
                      onChange={(e) =>
                        setDraft((p) => (p ? { ...p, coreEvidence: e.target.value } : p))
                      }
                      placeholder="Why this core type and wing fit..."
                      className={`${fieldCls} resize-y`}
                    />
                  </div>

                  <div>
                    <label htmlFor="tpm-trifix-evidence" className={labelCls}>
                      Trifix Reasoning
                    </label>
                    <textarea
                      id="tpm-trifix-evidence"
                      rows={3}
                      maxLength={FIELD_LIMITS.evidenceMax}
                      value={draft.trifixEvidence}
                      onChange={(e) =>
                        setDraft((p) => (p ? { ...p, trifixEvidence: e.target.value } : p))
                      }
                      placeholder="Observations across head, heart, and gut fixes..."
                      className={`${fieldCls} resize-y`}
                    />
                  </div>

                  <div>
                    <label htmlFor="tpm-subtype-notes" className={labelCls}>
                      Subtype / Instinct Notes
                    </label>
                    <textarea
                      id="tpm-subtype-notes"
                      rows={3}
                      maxLength={FIELD_LIMITS.subtypeNotesMax}
                      value={draft.subtypeNotes}
                      onChange={(e) =>
                        setDraft((p) => (p ? { ...p, subtypeNotes: e.target.value } : p))
                      }
                      placeholder="Dominant, secondary, and blind-spot evidence..."
                      className={`${fieldCls} resize-y`}
                    />
                  </div>

                  <div>
                    <label htmlFor="tpm-general-notes" className={labelCls}>
                      General Editorial Notes
                    </label>
                    <textarea
                      id="tpm-general-notes"
                      rows={3}
                      maxLength={FIELD_LIMITS.notesMax}
                      value={draft.notes}
                      onChange={(e) => setDraft((p) => (p ? { ...p, notes: e.target.value } : p))}
                      placeholder="Additional quotes, interview context, or open questions..."
                      className={`${fieldCls} resize-y`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>

          {/* Attached Admin File Reports for Selected Person */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
            <div className="px-4 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)]">
                  Type Analysis Reviews on {selectedEntry.name} ({selectedEntry.videoNotes?.length ?? 0})
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {selectedEntryCollaborated.candidates.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setCollaboratedModalTarget(selectedEntryCollaborated)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10.5px] font-mono uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                  >
                    <Users className="w-3 h-3" />
                    Export Collaborated PDF ({selectedEntryCollaborated.candidates.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleJumpToAdminReport(selectedEntry)}
                  className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Open in Reports Tab
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {!selectedEntry.videoNotes || selectedEntry.videoNotes.length === 0 ? (
              <div className="p-5 text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-3">
                <span>
                  No timestamp reviews saved on this entry yet. Open it in the Typing Tool to record timestamps and save a review.
                </span>
                <button
                  type="button"
                  onClick={() => onAnalyzeInTool(selectedEntry)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  Start Report in Tool
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-line)]">
                {selectedEntry.videoNotes.map((note) => {
                  const key = `${selectedEntry.id}:${note.id}`;
                  const safeHref = getSafeHref(note.videoUrl);
                  const clipCount = note.timestamps?.length ?? 0;
                  const isSelfAuthor = Boolean(currentUserUid) && note.createdBy === currentUserUid;
                  return (
                    <li
                      key={note.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1 text-[var(--accent-text)] font-medium">
                            <UserIcon className="w-3 h-3" />
                            {note.createdByName || 'Editor'}
                            {isSelfAuthor ? ' (You)' : ''}
                          </span>
                          <span aria-hidden="true">·</span>
                          {onSetVideoNoteVisibility ? (
                            <button
                              type="button"
                              disabled={togglingInlineVisibility}
                              onClick={() => {
                                const nextVis: ContentVisibility =
                                  note.visibility === 'admin_only' ? 'public' : 'admin_only';
                                skipNextDraftResetRef.current = true;
                                setTogglingInlineVisibility(true);
                                void onSetVideoNoteVisibility(selectedEntry.id, note.id, nextVis)
                                  .then(() => {
                                    setSaveFeedback({
                                      type: 'success',
                                      text: `Video report visibility set to ${nextVis === 'public' ? 'PUBLIC' : 'ADMIN ONLY'}.`,
                                    });
                                  })
                                  .finally(() => setTogglingInlineVisibility(false));
                              }}
                              title="Toggle report visibility inline"
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider border cursor-pointer disabled:opacity-50 ${
                                note.visibility === 'admin_only'
                                  ? 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--draft-text,var(--text-secondary))]'
                                  : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                              }`}
                            >
                              {note.visibility === 'admin_only' ? (
                                <Lock className="w-2.5 h-2.5" />
                              ) : (
                                <Globe className="w-2.5 h-2.5" />
                              )}
                              {note.visibility === 'admin_only' ? 'ADMIN ONLY' : 'PUBLIC'}
                            </button>
                          ) : (
                            <span className="px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider border border-[var(--border-line)]">
                              {note.visibility === 'admin_only' ? 'ADMIN ONLY' : 'PUBLIC'}
                            </span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {clipCount} {clipCount === 1 ? 'clip' : 'clips'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Updated {formatDateShort(note.updatedAt || note.createdAt)}</span>
                        </div>
                        <p className="text-sm font-medium text-[var(--text-primary)] break-words">
                          {note.title || getShortVideoLinkLabel(note.videoUrl) || 'Video Report'}
                        </p>
                        {note.notes.trim() && (
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                            {note.notes}
                          </p>
                        )}
                        {safeHref && (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--accent-text)] hover:underline"
                          >
                            {getShortVideoLinkLabel(safeHref) || safeHref}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleExportReportPdf(selectedEntry, note)}
                          className="px-2.5 py-1.5 text-[11px] font-mono border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileDown className="w-3 h-3" />
                          PDF
                        </button>
                        <button
                          type="button"
                          disabled={exportingNoteKey === key}
                          onClick={() => void handleExportReportDocx(selectedEntry, note)}
                          className="px-2.5 py-1.5 text-[11px] font-mono border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                        >
                          <FileDown className="w-3 h-3" />
                          {exportingNoteKey === key ? '...' : 'DOCX'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleJumpToAdminReport(selectedEntry, note)}
                          className="px-3 py-1.5 text-[11px] font-medium border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          Inspect Report
                          <ArrowRight className="w-3 h-3" />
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

    if (selectedQueueItem) {
      return (
        <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-20 h-24 shrink-0 border border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden">
                <PortraitImage
                  src={selectedQueueItem.imageUrl}
                  name={selectedQueueItem.name}
                  aspectClass="aspect-[5/6]"
                  fallbackSrc={`/api/typing-next/${encodeURIComponent(selectedQueueItem.id)}/portrait`}
                />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)]">
                  Up Next Queue
                </p>
                <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                  {selectedQueueItem.name}
                </h2>
                {selectedQueueItem.createdAt && (
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    Added {formatDateShort(selectedQueueItem.createdAt)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onStartTypingNextInTool(selectedQueueItem)}
                className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                Type in Video Tool
              </button>
              <button
                type="button"
                onClick={() => onTypeFromTypingNext(selectedQueueItem)}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Profile Card
              </button>
              <button
                type="button"
                onClick={() => onEditTypingNext(selectedQueueItem)}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Queue Item
              </button>
              <button
                type="button"
                onClick={() => onDeleteTypingNext(selectedQueueItem)}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (selectedSubmission) {
      return (
        <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)]">
                Pending Typing Request · {selectedSubmission.category}
              </p>
              <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                {selectedSubmission.name}
              </h2>
              {selectedSubmission.subtitle && (
                <p className="text-sm text-[var(--text-secondary)]">{selectedSubmission.subtitle}</p>
              )}
              <p className="font-mono text-xs text-[var(--text-muted)]">
                Submitted {formatDateShort(selectedSubmission.createdAt)}
                {selectedSubmission.sourceCredit
                  ? ` · Source: ${selectedSubmission.sourceCredit}`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onAnalyzeSubmissionInTool(
                    submissionToEntryInput(selectedSubmission, defaultVisibility),
                  )
                }
                className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                Open in Typing Tool
              </button>
              <button
                type="button"
                disabled={busySubmissionId === selectedSubmission.id}
                onClick={() => void handlePublishRequest(selectedSubmission)}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Create Card
              </button>
              <button
                type="button"
                disabled={busySubmissionId === selectedSubmission.id}
                onClick={() => void handleDeclineRequest(selectedSubmission)}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] disabled:opacity-50 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Decline
              </button>
            </div>
          </div>

          {selectedSubmission.typingVideoUrl && (
            <div className="text-xs font-mono text-[var(--text-secondary)]">
              Video:{' '}
              <a
                href={getSafeHref(selectedSubmission.typingVideoUrl) ?? '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-text)] hover:underline break-all"
              >
                {selectedSubmission.typingVideoUrl}
              </a>
            </div>
          )}

          {(selectedSubmission.notes || selectedSubmission.subtypeNotes) && (
            <div className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-section)] text-xs text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
              {selectedSubmission.notes || selectedSubmission.subtypeNotes}
            </div>
          )}
        </div>
      );
    }

    return null;
  }

  function renderGridCard(item: SubjectListItem) {
    const isEntry = item.selection.kind === 'entry';
    const isChecked = isEntry && selectedBulkIds.includes(item.selection.id);
    const isSelected =
      selection?.kind === item.selection.kind && selection.id === item.selection.id;
    const isPinned = isEntry && pinnedIds.includes(item.selection.id);

    return (
      <div
        key={item.key}
        className={`group border bg-[var(--bg-surface)] flex flex-col min-w-0 transition-colors border-l-2 ${
          COHORT_ACCENT_BORDER[item.cohort]
        } ${
          isSelected
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35'
            : 'border-[var(--border-line)] hover:border-[var(--border-strong)]'
        }`}
      >
        <div className="relative bg-[var(--bg-muted)] overflow-hidden">
          <button
            type="button"
            onClick={() => handleSelectItem(item.selection, true)}
            className="block w-full text-left cursor-pointer"
          >
            <PortraitImage
              src={item.imageUrl ?? ''}
              name={item.name}
              aspectClass="aspect-[4/3]"
              fallbackSrc={item.fallbackSrc}
            />
          </button>

          {isEntry && (
            <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none">
              <label className="pointer-events-auto inline-flex items-center justify-center w-6 h-6 bg-[var(--bg-surface)]/90 border border-[var(--border-strong)] cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={`Select ${item.name}`}
                  checked={isChecked}
                  onChange={() => handleToggleBulkId(item.selection.id)}
                  className="accent-[var(--accent)] cursor-pointer"
                />
              </label>
              <button
                type="button"
                aria-label={isPinned ? `Unpin ${item.name}` : `Pin ${item.name}`}
                onClick={() => handleTogglePin(item.selection.id)}
                className={`pointer-events-auto inline-flex items-center justify-center w-6 h-6 border transition-colors cursor-pointer ${
                  isPinned
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-surface)]/85 border-[var(--border-line)] text-[var(--text-muted)] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[var(--text-primary)]'
                }`}
              >
                <Pin className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleSelectItem(item.selection, true)}
          className="p-3 text-left flex-1 flex flex-col gap-1 min-w-0 cursor-pointer"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] truncate flex items-center gap-1.5">
            <span className={item.cohort === 'draft' ? 'text-[var(--accent-text)] font-medium' : ''}>
              {item.statusLabel}
            </span>
            {isEntry && (
              <span
                className={`px-1 py-0.2 text-[9px] border ${
                  item.profileVisibility === 'published'
                    ? 'border-[var(--accent-border)] text-[var(--accent-text)]'
                    : 'border-[var(--border-strong)] text-[var(--draft-text,var(--text-secondary))]'
                }`}
              >
                {item.profileVisibility === 'published' ? 'PUBLIC' : 'ADMIN ONLY'}
              </span>
            )}
            {isEntry && (item.videoVisibility === 'admin_only' || item.hasAdminOnlyVideoNotes) && (
              <span className="px-1 py-0.2 text-[9px] border border-[var(--border-line)] text-[var(--text-muted)]">
                VID LOCK
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span className="truncate">{item.category}</span>
          </p>
          <h3 className="font-serif text-base font-medium text-[var(--text-primary)] leading-snug truncate">
            {item.name}
          </h3>
          <p className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums truncate">
            {item.shorthand}
          </p>
          <div className="mt-auto pt-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            <span className="truncate">
              {item.reportCount > 0 || item.clipCount > 0
                ? `${item.reportCount} ${item.reportCount === 1 ? 'rep' : 'reps'} · ${item.clipCount} ${item.clipCount === 1 ? 'clip' : 'clips'}`
                : item.ownerName}
            </span>
            <span className="shrink-0">{formatDateShort(item.updatedAtIso)}</span>
          </div>
        </button>
      </div>
    );
  }

  function renderSplitRow(item: SubjectListItem) {
    const isSelected =
      selection?.kind === item.selection.kind && selection.id === item.selection.id;
    const isEntry = item.selection.kind === 'entry';
    const isChecked = isEntry && selectedBulkIds.includes(item.selection.id);

    return (
      <div
        key={item.key}
        className={`flex items-start gap-2.5 border-l-2 transition-colors ${
          COHORT_ACCENT_BORDER[item.cohort]
        } ${compactList ? 'px-3 py-2' : 'px-3.5 py-2.5'} ${
          isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-hover)]/55'
        }`}
      >
        {isEntry && (
          <input
            type="checkbox"
            aria-label={`Select ${item.name}`}
            checked={isChecked}
            onChange={() => handleToggleBulkId(item.selection.id)}
            className="mt-1.5 shrink-0 accent-[var(--accent)] cursor-pointer"
          />
        )}
        <button
          type="button"
          onClick={() => handleSelectItem(item.selection, false)}
          className="flex-1 min-w-0 flex items-start gap-2.5 text-left cursor-pointer"
        >
          {!compactList && (
            <div className="w-9 h-11 shrink-0 border border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden">
              <PortraitImage
                src={item.imageUrl ?? ''}
                name={item.name}
                aspectClass="aspect-[9/11]"
                fallbackSrc={item.fallbackSrc}
              />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <p
                className={`text-sm font-serif font-medium truncate ${
                  isSelected ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {item.name}
              </p>
              <div className="flex items-center gap-1 shrink-0">
                {isEntry && (
                  <span
                    className={`font-mono text-[9px] uppercase tracking-wider px-1 border ${
                      item.profileVisibility === 'published'
                        ? 'border-[var(--accent-border)] text-[var(--accent-text)]'
                        : 'border-[var(--border-strong)] text-[var(--draft-text,var(--text-secondary))]'
                    }`}
                  >
                    {item.profileVisibility === 'published' ? 'PUBLIC' : 'ADMIN ONLY'}
                  </span>
                )}
                {compactList && item.core && (
                  <span className="font-mono text-[10px] text-[var(--accent-text)] tabular-nums">
                    {item.core} · {item.instincts}
                  </span>
                )}
              </div>
            </div>
            {!compactList && (
              <>
                <p className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                  {item.kicker}
                </p>
                <p className="font-mono text-[11px] text-[var(--text-secondary)] truncate tabular-nums">
                  {item.shorthand}
                </p>
              </>
            )}
            {(item.reportCount > 0 || item.clipCount > 0 || compactList) && (
              <p className="font-mono text-[10px] text-[var(--text-muted)] truncate tabular-nums">
                {compactList ? `${item.statusLabel} · ` : ''}
                {item.reportCount > 0 || item.clipCount > 0
                  ? `${item.reportCount} ${item.reportCount === 1 ? 'report' : 'reports'} · ${item.clipCount} ${item.clipCount === 1 ? 'clip' : 'clips'}`
                  : item.category}
              </p>
            )}
          </div>
        </button>
      </div>
    );
  }

  function renderTableView() {
    return (
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-[var(--border-line)] bg-[var(--bg-bar)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <th className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  aria-label="Select all visible profiles"
                  checked={allVisibleEntriesSelected}
                  onChange={handleToggleSelectAllVisibleEntries}
                  className="accent-[var(--accent)] cursor-pointer"
                />
              </th>
              <th className="px-3 py-2.5">Person</th>
              <th className="px-3 py-2.5">Typing</th>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5">Owner</th>
              <th className="px-3 py-2.5 text-right">Reports / Clips</th>
              <th className="px-3 py-2.5 text-right">Updated</th>
              <th className="w-10 px-2 py-2.5" aria-label="Pin" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-line)]">
            {groupedSubjectItems.map((group) => {
              const isCollapsed = Boolean(collapsedGroups[group.key]);
              return (
                <Fragment key={group.key}>
                  {effectiveGroupMode !== 'none' && (
                    <tr className="bg-[var(--bg-section)]">
                    <td colSpan={9} className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedGroups((prev) => ({
                            ...prev,
                            [group.key]: !prev[group.key],
                          }))
                        }
                        className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                        <span>{group.label}</span>
                        <span className="text-[var(--text-muted)] tabular-nums">
                          ({group.items.length})
                        </span>
                      </button>
                    </td>
                  </tr>
                  )}
                  {!isCollapsed &&
                    group.items.map((item) => {
                    const isEntry = item.selection.kind === 'entry';
                    const isChecked = isEntry && selectedBulkIds.includes(item.selection.id);
                    const isPinned = isEntry && pinnedIds.includes(item.selection.id);
                    const isSelected =
                      selection?.kind === item.selection.kind && selection.id === item.selection.id;
                    return (
                      <tr
                        key={item.key}
                        className={`border-l-2 transition-colors ${COHORT_ACCENT_BORDER[item.cohort]} ${
                          isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-hover)]/60'
                        }`}
                      >
                        <td className="px-3 py-2.5">
                          {isEntry && (
                            <input
                              type="checkbox"
                              aria-label={`Select ${item.name}`}
                              checked={isChecked}
                              onChange={() => handleToggleBulkId(item.selection.id)}
                              className="accent-[var(--accent)] cursor-pointer"
                            />
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => handleSelectItem(item.selection, true)}
                            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                          >
                            <div className="w-7 h-8 shrink-0 border border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden">
                              <PortraitImage
                                src={item.imageUrl ?? ''}
                                name={item.name}
                                aspectClass="aspect-[7/8]"
                                fallbackSrc={item.fallbackSrc}
                              />
                            </div>
                            <span className="font-serif text-sm font-medium text-[var(--text-primary)] truncate max-w-[210px]">
                              {item.name}
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-[var(--accent-text)] tabular-nums whitespace-nowrap">
                          {item.shorthand}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-secondary)] whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={item.cohort === 'draft' ? 'text-[var(--accent-text)] font-medium' : ''}>
                              {item.statusLabel}
                            </span>
                            {isEntry && (item.videoVisibility === 'admin_only' || item.hasAdminOnlyVideoNotes) && (
                              <span
                                title="Primary typing video or attached notes are admin-only"
                                className="px-1 py-0.2 text-[9px] border border-[var(--border-line)] text-[var(--text-muted)]"
                              >
                                VID LOCK
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-[var(--text-muted)] whitespace-nowrap">
                          {item.ownerUid === currentUserUid ? 'You' : item.ownerName}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[11px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                          {item.reportCount > 0 || item.clipCount > 0
                            ? `${item.reportCount} / ${item.clipCount}`
                            : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[11px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                          {formatDateShort(item.updatedAtIso)}
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          {isEntry && (
                            <button
                              type="button"
                              aria-label={isPinned ? `Unpin ${item.name}` : `Pin ${item.name}`}
                              onClick={() => handleTogglePin(item.selection.id)}
                              className={`p-1 transition-colors cursor-pointer ${
                                isPinned
                                  ? 'text-[var(--accent-text)]'
                                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-7 py-5 sm:py-7 space-y-5 min-w-0">
      <EditorialPageHeader
        kicker="Typing Desk · Type Analysis"
        title="Type Analysis"
        description="Browse each editor's saved drafts, timestamped video reviews, tally summaries, and analysis notes, and reopen any report in the Typing Tool."
        actions={
          <div className="flex flex-col items-center gap-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onCreateEntry}
                className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New Profile
              </button>
              <button
                type="button"
                onClick={() => setExistingProfileModalOpen(true)}
                className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-section)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                Existing Profile
              </button>
              <button
                type="button"
                onClick={() => void handleRefresh()}
                disabled={refreshing}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] tabular-nums">
              {refreshing
                ? 'Checking DB & local drafts...'
                : lastCheckedLabel
                  ? `Last checked ${lastCheckedLabel}`
                  : 'Ready'}
              <span aria-hidden="true"> · </span>
              {syncStatusSummary.localCount > 0 ? (
                <span className="text-[var(--accent-text)]">
                  {syncStatusSummary.dbCount} DB synced · {syncStatusSummary.localCount} local only
                </span>
              ) : (
                <span>DB synced</span>
              )}
            </p>
          </div>
        }
      />

      {auxError && (
        <div className="px-4 py-2.5 border border-[var(--danger-border)] bg-[var(--danger-bg)] text-xs text-[var(--danger-text)]">
          {auxError}
        </div>
      )}

      {true ? (
        <AdminVideoWorkspacesPanel
          entries={entries}
          editors={editors}
          currentUserUid={currentUserUid}
          currentUserName={currentUserName}
          currentUserPhotoUrl={currentUserPhotoUrl}
          isOwner={isOwner}
          canEdit={canEdit}
          initialWorkspaceUid={reportTargetWorkspaceUid}
          initialEntryId={reportTargetEntryId}
          refreshTick={refreshTick}
          onDeleteVideoNote={onDeleteVideoNote}
          onOpenEntry={onOpenDetail}
          onInspectProfile={(entry) => onEditEntryModal(entry)}
          onAnalyzeInTool={onAnalyzeInTool}
          onCreateProfileForAdmin={onCreateProfileForAdmin}
          onSetEntryVisibility={onSetEntryVisibility}
          onSetEntryVideoVisibility={onSetEntryVideoVisibility}
          onSetVideoNoteVisibility={onSetVideoNoteVisibility}
          onUpdateEntry={onUpdateEntry}
        />
      ) : (
        <div className="space-y-4 min-w-0">
          {/* Pinned & Recently Opened Working Set Strip */}
          {(workingSetEntries.pinned.length > 0 || workingSetEntries.recents.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 px-3.5 py-2 border border-[var(--border-line)] bg-[var(--bg-section)]/60">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] shrink-0 mr-1">
                {workingSetEntries.pinned.length > 0 ? 'Pinned & Recent' : 'Recent'}
              </span>
              {[...workingSetEntries.pinned, ...workingSetEntries.recents].map((entry) => {
                const pinned = pinnedIds.includes(entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleSelectItem({ kind: 'entry', id: entry.id }, true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {pinned && <Pin className="w-3 h-3 text-[var(--accent-text)] shrink-0" />}
                    <span className="font-serif truncate max-w-[140px]">{entry.name}</span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      {formatCoreWing(entry.core, entry.wing)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Cohort Tabs, View Switcher, Search & Filters */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {cohortTabs.map((tab) => {
                  const active = cohortFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCohortFilter(tab.id)}
                      className={`px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-wider border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                          : 'border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="tabular-nums opacity-80">{tab.count}</span>
                    </button>
                  );
                })}
              </div>

              {/* View Mode Switcher: Grid · Table · Split */}
              <div className="inline-flex items-center gap-1 p-0.5 border border-[var(--border-line)] bg-[var(--bg-section)]">
                {(
                  [
                    { id: 'grid', label: 'Grid', Icon: LayoutGrid },
                    { id: 'table', label: 'Table', Icon: Table2 },
                    { id: 'split', label: 'Split', Icon: List },
                  ] as Array<{ id: ProfilesViewMode; label: string; Icon: typeof LayoutGrid }>
                ).map(({ id, label, Icon }) => {
                  const active = viewMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setViewMode(id);
                        if (id === 'split') setDrawerOpen(false);
                      }}
                      className={`px-2.5 py-1 text-[10.5px] font-mono uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] font-medium'
                          : 'border border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search + Practical Filter Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-center">
              <div className="sm:col-span-2 lg:col-span-2 relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, trifix..."
                  className="w-full h-9 pl-9 pr-8 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear subject filter"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by center or core type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="all">All Types</option>
                  <option value="gut">Gut Center (8/9/1)</option>
                  <option value="heart">Heart Center (2/3/4)</option>
                  <option value="head">Head Center (5/6/7)</option>
                  {CORE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      Type {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-1">
                <select
                  aria-label="Filter by visibility"
                  value={visibilityFilter}
                  onChange={(e) =>
                    setVisibilityFilter(e.target.value as ProfilesVisibilityFilter)
                  }
                  className="w-full h-9 px-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="all">Vis: All</option>
                  <option value="public">Public</option>
                  <option value="admin_only">Admin Only</option>
                </select>
              </div>

              <div className="lg:col-span-1">
                <select
                  aria-label="Filter by owner"
                  value={ownerFilter}
                  onChange={(e) => setOwnerFilter(e.target.value as ProfilesOwnerFilter)}
                  className="w-full h-9 px-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="all">Everyone</option>
                  <option value="mine">Mine</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by video evidence"
                  value={evidenceFilter}
                  onChange={(e) => setEvidenceFilter(e.target.value as ProfilesEvidenceFilter)}
                  className="w-full h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="all">Any Evidence</option>
                  <option value="has-evidence">Has Reports / Clips</option>
                  <option value="no-evidence">No Clips Yet</option>
                </select>
              </div>

              <div className="lg:col-span-1">
                <select
                  aria-label="Group profiles"
                  value={groupMode}
                  onChange={(e) => setGroupMode(e.target.value as ProfilesGroupMode)}
                  className="w-full h-9 px-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="auto">Group: Auto</option>
                  <option value="none">No Groups</option>
                  <option value="stage">By Stage</option>
                  <option value="category">By Category</option>
                  <option value="core">By Type</option>
                  <option value="editor">By Editor</option>
                </select>
              </div>

              <div className="lg:col-span-1">
                <select
                  aria-label="Sort profiles"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as ProfilesSortMode)}
                  className="w-full h-9 px-2 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="updated">Recent</option>
                  <option value="name">A–Z</option>
                  <option value="clips">Clips</option>
                  <option value="core">Type</option>
                </select>
              </div>
            </div>

            {hasExtraFilters && (
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] font-mono">
                <span className="tabular-nums">
                  Showing {subjectItems.length} matching {subjectItems.length === 1 ? 'item' : 'items'}
                </span>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>

          {bulkFeedback && (
            <div
              role="status"
              className="px-4 py-2.5 border border-[var(--border-strong)] bg-[var(--bg-section)] text-xs text-[var(--text-primary)] flex items-center justify-between gap-3"
            >
              <span>{bulkFeedback}</span>
              <button
                type="button"
                onClick={() => setBulkFeedback(null)}
                aria-label="Dismiss batch message"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Batch Selection Bar */}
          {selectedBulkEntries.length > 0 && (
            <div className="sticky top-2 z-20 border border-[var(--accent)] bg-[var(--bg-surface)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-md">
              <div className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
                <span className="font-medium text-[var(--accent-text)]">
                  {selectedBulkEntries.length}
                </span>{' '}
                {selectedBulkEntries.length === 1 ? 'profile' : 'profiles'} selected
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedBulkEntries.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setCompareModalOpen(true)}
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    Compare ({selectedBulkEntries.length})
                  </button>
                )}
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void handleBulkVisibility('published')}
                  className="h-8 px-2.5 text-xs font-mono border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--accent-border)] disabled:opacity-50 cursor-pointer"
                >
                  Publish
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void handleBulkVerification('verified')}
                  className="h-8 px-2.5 text-xs font-mono border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--accent-border)] disabled:opacity-50 cursor-pointer"
                >
                  Mark Verified
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void handleBulkVerification('provisional')}
                  className="h-8 px-2.5 text-xs font-mono border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--accent-border)] disabled:opacity-50 cursor-pointer"
                >
                  Mark Provisional
                </button>
                <div className="inline-flex items-center gap-1">
                  <select
                    aria-label="Target category for batch move"
                    value={bulkCategoryTarget}
                    onChange={(e) => setBulkCategoryTarget(e.target.value as EntryCategory)}
                    className="h-8 px-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void handleBulkCategory(bulkCategoryTarget)}
                    className="h-8 px-2.5 text-xs font-mono border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--accent-border)] disabled:opacity-50 cursor-pointer"
                  >
                    Move
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBulkIds([])}
                  className="h-8 px-2.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Main Profiles Content: Grid / Table / Split */}
          {isLoadingList && subjectItems.length === 0 ? (
            <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-10 text-center text-sm font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Loading typing profiles...
            </div>
          ) : subjectItems.length === 0 ? (
            <div className="border border-dashed border-[var(--border-line)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No subjects match these filters.
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {hasExtraFilters
                  ? 'Try resetting your filters or searching with a broader term.'
                  : 'Add someone to the queue, create a new profile, or switch to All Profiles.'}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="space-y-5">
              {groupedSubjectItems.map((group) => {
                const isCollapsed = Boolean(collapsedGroups[group.key]);
                return (
                  <div key={group.key} className="space-y-2.5">
                    {effectiveGroupMode !== 'none' && (
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedGroups((prev) => ({
                            ...prev,
                            [group.key]: !prev[group.key],
                          }))
                        }
                        className="w-full flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-line)] text-left cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                          {isCollapsed ? (
                            <ChevronRight className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          <span>{group.label}</span>
                          <span className="text-[var(--text-muted)] tabular-nums">
                            ({group.items.length})
                          </span>
                        </span>
                      </button>
                    )}
                    {!isCollapsed && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                        {group.items.map(renderGridCard)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'table' ? (
            renderTableView()
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-[330px_minmax(0,1fr)] gap-5 items-start min-w-0">
              {/* Left Subject Ledger */}
              <aside
                aria-label="People being typed"
                className="border border-[var(--border-line)] bg-[var(--bg-surface)] xl:max-h-[780px] xl:overflow-y-auto min-w-0"
              >
                <div className="px-3.5 py-2.5 bg-[var(--bg-bar)] flex items-center justify-between gap-2 sticky top-0 z-10 border-b border-[var(--border-line)]">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label="Select all visible profiles"
                      checked={allVisibleEntriesSelected}
                      onChange={handleToggleSelectAllVisibleEntries}
                      className="accent-[var(--accent)] cursor-pointer"
                    />
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      People ({subjectItems.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-pressed={compactList}
                    onClick={() => setCompactList((prev) => !prev)}
                    className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 border transition-colors cursor-pointer ${
                      compactList
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {compactList ? 'Compact' : 'Comfort'}
                  </button>
                </div>

                <div className="divide-y divide-[var(--border-line)]">
                  {groupedSubjectItems.map((group) => {
                    const isCollapsed = Boolean(collapsedGroups[group.key]);
                    return (
                      <div key={group.key}>
                        {effectiveGroupMode !== 'none' && (
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedGroups((prev) => ({
                                ...prev,
                                [group.key]: !prev[group.key],
                              }))
                            }
                            className="w-full px-3.5 py-2 bg-[var(--bg-section)] flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                            <span className="truncate">{group.label}</span>
                            <span className="text-[var(--text-muted)] tabular-nums ml-auto">
                              {group.items.length}
                            </span>
                          </button>
                        )}
                        {!isCollapsed && (
                          <div className="divide-y divide-[var(--border-line)]">
                            {group.items.map(renderSplitRow)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </aside>

              {/* Right Selected Dossier / Inline Typing Workbench */}
              <div className="min-w-0">{renderSelectedDossier()}</div>
            </div>
          )}
        </div>
      )}

      {/* Slide-Over Dossier Drawer for Grid & Table Modes */}
      {primaryTab === 'profiles' && viewMode !== 'split' && drawerOpen && selection && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label="Profile dossier editor"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="w-full max-w-4xl h-full bg-[var(--bg-canvas)] border-l border-[var(--border-strong)] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={selectedNavIndex <= 0}
                  onClick={() => {
                    if (selectedNavIndex > 0) {
                      handleSelectItem(navigableItems[selectedNavIndex - 1].selection, false);
                    }
                  }}
                  className="h-8 px-2.5 text-xs font-mono border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={selectedNavIndex < 0 || selectedNavIndex >= navigableItems.length - 1}
                  onClick={() => {
                    if (selectedNavIndex >= 0 && selectedNavIndex < navigableItems.length - 1) {
                      handleSelectItem(navigableItems[selectedNavIndex + 1].selection, false);
                    }
                  }}
                  className="h-8 px-2.5 text-xs font-mono border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  Next
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {selectedNavIndex >= 0 && (
                  <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums ml-1">
                    {selectedNavIndex + 1} / {navigableItems.length}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="h-8 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">{renderSelectedDossier()}</div>
          </div>
        </div>
      )}

      {/* Side-by-Side Profile Comparison Modal */}
      {compareModalOpen && selectedBulkEntries.length >= 2 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-label="Compare selected profiles"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCompareModalOpen(false);
          }}
        >
          <div className="w-full max-w-6xl max-h-[88vh] bg-[var(--bg-surface)] border border-[var(--border-strong)] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-3 shrink-0">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Side-by-Side Comparison
                </p>
                <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">
                  Comparing {selectedBulkEntries.length} Profiles
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="h-8 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {selectedBulkEntries.map((entry) => {
                const status = resolveEntryVerificationStatus(entry);
                const reportCount = entry.videoNotes?.length ?? 0;
                const clipCount =
                  (entry.videoNotes ?? []).reduce(
                    (sum, n) => sum + (n.timestamps?.length ?? 0),
                    0,
                  ) + (entry.videoTimestamps?.length ?? 0);
                return (
                  <div
                    key={entry.id}
                    className="border border-[var(--border-line)] bg-[var(--bg-section)]/40 p-4 space-y-3 min-w-0 flex flex-col"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-14 shrink-0 border border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden">
                        <PortraitImage
                          src={entry.imageUrl}
                          name={entry.name}
                          aspectClass="aspect-[6/7]"
                          fallbackSrc={`/api/entries/${encodeURIComponent(entry.id)}/portrait`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          {entry.visibility === 'draft'
                            ? 'Draft'
                            : VERIFICATION_STATUS_META[status].shortLabel}{' '}
                          · {entry.category}
                        </p>
                        <h3 className="font-serif text-lg font-medium text-[var(--text-primary)] truncate">
                          {entry.name}
                        </h3>
                        <p className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                          {formatEntrySummary(entry)}
                        </p>
                      </div>
                    </div>

                    <p className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                      {reportCount} {reportCount === 1 ? 'report' : 'reports'} · {clipCount}{' '}
                      {clipCount === 1 ? 'clip' : 'clips'} · Updated {formatDateShort(entry.updatedAt)}
                    </p>

                    {entry.coreEvidence.trim() && (
                      <div className="space-y-1">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Core Reasoning
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-4 whitespace-pre-wrap">
                          {entry.coreEvidence.trim()}
                        </p>
                      </div>
                    )}

                    {entry.trifixEvidence.trim() && (
                      <div className="space-y-1">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Trifix Reasoning
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-4 whitespace-pre-wrap">
                          {entry.trifixEvidence.trim()}
                        </p>
                      </div>
                    )}

                    <div className="pt-2 mt-auto flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCompareModalOpen(false);
                          handleSelectItem({ kind: 'entry', id: entry.id }, true);
                        }}
                        className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        Edit Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCompareModalOpen(false);
                          handleJumpToAdminReport(entry);
                        }}
                        className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                      >
                        View Reports
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <CollaboratedPdfModal
        isOpen={Boolean(collaboratedModalTarget)}
        subjectName={collaboratedModalTarget?.subjectName ?? ''}
        candidates={collaboratedModalTarget?.candidates ?? []}
        onClose={() => setCollaboratedModalTarget(null)}
        onExported={(count) => {
          const targetName = collaboratedModalTarget?.subjectName || 'subject';
          setSaveFeedback({
            type: 'success',
            text: `Exported Collaborated PDF for ${targetName} (${count} ${count === 1 ? 'report' : 'reports'}).`,
          });
        }}
      />

      {existingProfileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="existing-profile-modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setExistingProfileModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg max-h-[85dvh] flex flex-col border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-between gap-3">
              <h2
                id="existing-profile-modal-title"
                className="font-serif text-lg font-medium text-[var(--text-primary)]"
              >
                Select Existing Profile
              </h2>
              <button
                type="button"
                onClick={() => setExistingProfileModalOpen(false)}
                aria-label="Close existing profile selector"
                className="p-1.5 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-[var(--border-line)]">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={existingProfileSearch}
                  onChange={(e) => setExistingProfileSearch(e.target.value)}
                  placeholder="Search existing profiles by name, type, or trifix..."
                  className="w-full h-10 pl-9 pr-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-line)] max-h-96">
              {entries
                .filter((e) => {
                  const q = existingProfileSearch.trim().toLowerCase();
                  if (!q) return true;
                  return [e.name, e.subtitle, e.core, e.trifix, e.instincts]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase()
                    .includes(q);
                })
                .slice(0, 30)
                .map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setExistingProfileModalOpen(false);
                      onAnalyzeInTool(entry);
                    }}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[var(--bg-section)] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-sm font-medium text-[var(--text-primary)] truncate">
                        {entry.name}
                      </p>
                      <p className="font-mono text-[10.5px] text-[var(--text-muted)] truncate tabular-nums">
                        {formatEntrySummary(entry)}
                        {(entry.videoNotes?.length ?? 0) > 0 &&
                          ` · ${entry.videoNotes?.length} ${entry.videoNotes?.length === 1 ? 'review' : 'reviews'}`}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider px-2 py-1 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      Open in Tool
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
