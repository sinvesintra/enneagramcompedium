import {
  ArrowRight,
  Check,
  ExternalLink,
  FileDown,
  FileText,
  Film,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sliders,
  Trash2,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  type CenterId,
  TRIFIX_ORDER_PRESETS,
  type TrifixCenterOrder,
  buildTrifixCode,
  getTrifixOrderKey,
  resolveTrifixOrder,
} from '../data/typingToolData';
import { fetchEditors, listSubmissions, updateSubmissionStatus } from '../lib/firebase';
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
import { EditorialPageHeader } from './EditorialHeader';
import { PortraitImage } from './PortraitImage';

type ManagerPrimaryTab = 'profiles' | 'reports';
type CohortFilter = 'active' | 'drafts' | 'up-next' | 'requests' | 'all';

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
  metaLine: string;
  searchBlob: string;
  reportCount: number;
  clipCount: number;
  imageUrl?: string;
  fallbackSrc?: string;
  cohort: 'draft' | 'provisional' | 'verified' | 'queue' | 'request';
  updatedAtMs: number;
}

interface InlineProfileDraft {
  name: string;
  subtitle: string;
  category: EntryCategory;
  visibility: EntryVisibility;
  verificationStatus: EntryVerificationStatus;
  core: CoreType;
  wing: WingType;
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
  defaultVisibility: EntryVisibility;
  onRefreshAll: () => Promise<void>;
  onUpdateEntry: (id: string, input: EnneagramEntryInput) => Promise<void>;
  onCreateEntry: () => void;
  onOpenDetail: (entry: EnneagramEntry) => void;
  onEditEntryModal: (entry: EnneagramEntry) => void;
  onSetEntryVisibility: (entry: EnneagramEntry, next: EntryVisibility) => Promise<void>;
  onAnalyzeInTool: (entry: EnneagramEntry) => void;
  onAnalyzeSubmissionInTool: (prefill: Partial<EnneagramEntryInput>) => void;
  onPublishFromQueue: (input: EnneagramEntryInput) => Promise<void>;
  onAddTypingNext: () => void;
  onEditTypingNext: (item: TypingNextItem) => void;
  onDeleteTypingNext: (item: TypingNextItem) => void;
  onTypeFromTypingNext: (item: TypingNextItem) => void;
  onStartTypingNextInTool: (item: TypingNextItem) => void;
  onDeleteVideoNote: (entryId: string, noteId: string) => Promise<void>;
}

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

function buildInlineDraftFromEntry(entry: EnneagramEntry): InlineProfileDraft {
  const digits = TRIFIX_REGEX.test(entry.trifix)
    ? (entry.trifix.split('') as CoreType[])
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
    verificationStatus: resolveEntryVerificationStatus(entry),
    core: entry.core,
    wing: entry.wing,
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

  return {
    subject: entry.name,
    videoTitle: note.title || getShortVideoLinkLabel(note.videoUrl) || 'Video Note File',
    videoUrl: note.videoUrl,
    videoNotes: note.notes,
    authorName: note.createdByName || undefined,
    readout: {
      likelyCoreCode: entry.core,
      likelyCoreLabel: `Type ${coreWing}`,
      likelyCoreSubtitle: coreMeta ? `${coreMeta.center} Center · ${coreMeta.name}` : '',
      trifixCode: entry.trifix || null,
      trifixStemLabel: tritype ? tritype.title : trifixLabel || '',
      trifixBreakdown: trifixLabel || entry.trifix || 'Not recorded',
      instinctSummary: entry.instincts || 'Not recorded',
      confidenceLabel:
        clipCount > 0 ? `${clipCount} Timestamped ${clipCount === 1 ? 'Clip' : 'Clips'}` : 'Notes Only',
      confidenceNote: `${coreWing} · ${trifixLabel} · ${entry.instincts}`,
      selectionsCount: clipCount,
      maxSelections: Math.max(clipCount, 1),
      progressPct: clipCount > 0 ? 100 : 0,
      matchSentence: entry.coreEvidence.trim() || entry.subtitle.trim() || coreMeta?.description || '',
      traits: [],
    },
    tallies,
    clips: (note.timestamps ?? []).map((clip) => ({
      time: clip.time,
      behavior: clip.label,
      triadPoints: clip.triadPoints ?? [],
      comment: clip.note ?? '',
    })),
    generalNotes: note.triadSummary.trim() || entry.notes || undefined,
  };
}

function isPreTyped(sub: EntrySubmission): boolean {
  return Boolean(sub.core && sub.instincts && TRIFIX_REGEX.test(sub.trifix.trim()));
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
    trifix: typed ? sub.trifix : '479',
    trifixWings: typed ? sub.trifixWings : '',
    instincts: typed && sub.instincts ? sub.instincts : 'sx/sp',
    expandedInstincts: typed ? sub.expandedInstincts ?? '' : '',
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
  defaultVisibility,
  onRefreshAll,
  onUpdateEntry,
  onCreateEntry,
  onOpenDetail,
  onEditEntryModal,
  onSetEntryVisibility,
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
  const [primaryTab, setPrimaryTab] = useState<ManagerPrimaryTab>('profiles');
  const [cohortFilter, setCohortFilter] = useState<CohortFilter>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [selection, setSelection] = useState<SubjectSelection>(null);

  const [editors, setEditors] = useState<EditorSummary[]>([]);
  const [submissions, setSubmissions] = useState<EntrySubmission[]>([]);
  const [loadingAux, setLoadingAux] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
    } finally {
      setRefreshing(false);
    }
  }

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
      const hasReports = (entry.videoNotes?.length ?? 0) > 0;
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

  const totalAdminReports = useMemo(() => {
    let total = 0;
    for (const entry of entries) {
      const notes = entry.videoNotes ?? [];
      const noteAuthors = new Set<string>();
      for (const note of notes) {
        total += 1;
        noteAuthors.add(note.createdBy || 'unknown');
      }
      const isDraft = entry.visibility === 'draft';
      const hasDirectClips = (entry.videoTimestamps?.length ?? 0) > 0;
      const draftOwnerUid = entry.updatedBy || entry.createdBy || 'unknown';
      if ((isDraft || hasDirectClips) && !noteAuthors.has(draftOwnerUid)) {
        total += 1;
      }
    }
    return total;
  }, [entries]);

  const uniqueAdminAuthorCount = useMemo(() => {
    const uids = new Set<string>();
    for (const ed of editors) uids.add(ed.uid);
    for (const entry of entries) {
      for (const note of entry.videoNotes ?? []) {
        if (note.createdBy) uids.add(note.createdBy);
      }
    }
    return uids.size;
  }, [editors, entries]);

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
        const reportCount = entry.videoNotes?.length ?? 0;
        const clipCount =
          reportCount > 0
            ? (entry.videoNotes ?? []).reduce((sum, n) => sum + (n.timestamps?.length ?? 0), 0)
            : entry.videoTimestamps?.length ?? 0;
        const isDraftOrProvisional = entry.visibility === 'draft' || verification === 'provisional';

        if (cohortFilter === 'drafts' && !isDraftOrProvisional) continue;
        if (cohortFilter === 'active' && !isDraftOrProvisional && reportCount === 0) continue;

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
            ...(entry.videoNotes ?? []).map((n) => `${n.title} ${n.createdByName ?? ''}`),
          ]
            .join(' ')
            .toLowerCase();
          if (!matchesTrifix && !hay.includes(q)) continue;
        }

        const coreWing = formatCoreWing(entry.core, entry.wing);
        const trifix = formatTrifix(entry.trifix, entry.trifixWings);
        const visLabel =
          entry.visibility === 'draft'
            ? 'Draft'
            : entry.visibility === 'archived'
              ? 'Archived'
              : VERIFICATION_STATUS_META[verification].shortLabel;

        items.push({
          key: `entry:${entry.id}`,
          selection: { kind: 'entry', id: entry.id },
          name: entry.name,
          kicker: `${visLabel} · ${entry.category}`,
          metaLine: `${coreWing} · ${trifix} · ${entry.instincts}`,
          searchBlob: '',
          reportCount,
          clipCount,
          imageUrl: entry.imageUrl,
          fallbackSrc: `/api/entries/${encodeURIComponent(entry.id)}/portrait`,
          cohort:
            entry.visibility === 'draft'
              ? 'draft'
              : verification === 'provisional'
                ? 'provisional'
                : 'verified',
          updatedAtMs: Date.parse(entry.updatedAt || entry.createdAt || '') || 0,
        });
      }
    }

    if (includeQueue) {
      for (const item of typingNextItems) {
        if (q && !item.name.toLowerCase().includes(q)) {
          continue;
        }
        items.push({
          key: `queue:${item.id}`,
          selection: { kind: 'queue', id: item.id },
          name: item.name,
          kicker: 'Up Next Queue',
          metaLine: 'Queued for typing',
          searchBlob: '',
          reportCount: 0,
          clipCount: 0,
          imageUrl: item.imageUrl,
          fallbackSrc: `/api/typing-next/${encodeURIComponent(item.id)}/portrait`,
          cohort: 'queue',
          updatedAtMs: Date.parse(item.createdAt || '') || 0,
        });
      }
    }

    if (includeRequests) {
      for (const sub of pendingSubmissions) {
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
          kicker: 'Pending Request',
          metaLine:
            isPreTyped(sub) && sub.core
              ? `${formatCoreWing(sub.core, sub.wing)} · ${sub.trifix} · ${sub.instincts}`
              : sub.sourceCredit
                ? `Source: ${sub.sourceCredit}`
                : 'Community typing request',
          searchBlob: '',
          reportCount: 0,
          clipCount: 0,
          imageUrl: sub.imageUrl,
          cohort: 'request',
          updatedAtMs: Date.parse(sub.createdAt || '') || 0,
        });
      }
    }

    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs || a.name.localeCompare(b.name));
  }, [entries, typingNextItems, pendingSubmissions, cohortFilter, searchQuery]);

  // Keep valid selection across filter/list changes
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
    if (!stillExists) {
      setSelection(subjectItems[0].selection);
    }
  }, [subjectItems, selection]);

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

  // Reset inline editor draft whenever selected entry changes or updates cleanly
  useEffect(() => {
    if (!selectedEntry) {
      setDraft(null);
      setSaveFeedback(null);
      return;
    }
    setDraft(buildInlineDraftFromEntry(selectedEntry));
    setSaveFeedback(null);
  }, [selectedEntry?.id, selectedEntry?.updatedAt]);

  // Compute formatted trifix and dirtiness for inline draft
  const draftComputed = useMemo(() => {
    if (!draft) return null;
    const trifixCode = buildTrifixCode(
      draft.core,
      draft.gutFix,
      draft.heartFix,
      draft.headFix,
      draft.trifixOrder,
    );
    const trifixWings = buildTrifixWingsString(trifixCode, draft.wingsByCenter);
    const trifixDisplay = formatTrifix(trifixCode, trifixWings);
    const tritypeProfile = findTritypeProfile(trifixCode);
    const validCoreWings = getValidWingsForCore(draft.core);
    return {
      trifixCode,
      trifixWings,
      trifixDisplay,
      tritypeProfile,
      validCoreWings,
    };
  }, [draft]);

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
        typingVideoUrl: draft.typingVideoUrl.trim(),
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

  function handleJumpToAdminReport(entry: EnneagramEntry, note: VideoNoteFile) {
    setReportTargetWorkspaceUid(note.createdBy || null);
    setReportTargetEntryId(entry.id);
    setPrimaryTab('reports');
  }

  const cohortTabs: Array<{ id: CohortFilter; label: string; count: number }> = [
    { id: 'active', label: 'All Active', count: cohortCounts.active },
    { id: 'drafts', label: 'Drafts & Unconfirmed', count: cohortCounts.drafts },
    { id: 'up-next', label: 'Up Next Queue', count: cohortCounts.upNext },
    { id: 'requests', label: 'Requests', count: cohortCounts.requests },
    { id: 'all', label: 'All Profiles', count: cohortCounts.all },
  ];

  const isLoadingList = entriesLoading || loadingAux;

  return (
    <section className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-7 py-5 sm:py-7 space-y-5 min-w-0">
      <EditorialPageHeader
        kicker="Typing Desk · People & Reports"
        title="Typing Profiles & Admin Reports"
        description="Manage the people you are typing, adjust core wings and trifix stacking inline, and inspect each admin's individual file reports."
        meta={
          <>
            <span className="tabular-nums">
              {cohortCounts.active} active {cohortCounts.active === 1 ? 'subject' : 'subjects'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {totalAdminReports} admin {totalAdminReports === 1 ? 'file report' : 'file reports'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {uniqueAdminAuthorCount} {uniqueAdminAuthorCount === 1 ? 'editor' : 'editors'}
            </span>
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAddTypingNext}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add to Queue
            </button>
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
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
        tabs={
          <div
            role="tablist"
            aria-label="Profiles manager views"
            className="flex flex-wrap items-center gap-1 border-t border-[var(--border-line)] pt-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={primaryTab === 'profiles'}
              onClick={() => setPrimaryTab('profiles')}
              className={`min-h-[40px] sm:min-h-0 px-4 py-2 text-xs font-mono uppercase tracking-wider border-b-2 inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                primaryTab === 'profiles'
                  ? 'border-[var(--accent)] text-[var(--text-primary)] font-medium'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>People Being Typed</span>
              <span className="text-[11px] tabular-nums text-[var(--accent-text)]">
                ({cohortCounts.active})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={primaryTab === 'reports'}
              onClick={() => setPrimaryTab('reports')}
              className={`min-h-[40px] sm:min-h-0 px-4 py-2 text-xs font-mono uppercase tracking-wider border-b-2 inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                primaryTab === 'reports'
                  ? 'border-[var(--accent)] text-[var(--text-primary)] font-medium'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Admin File Reports</span>
              <span className="text-[11px] tabular-nums text-[var(--accent-text)]">
                ({totalAdminReports})
              </span>
            </button>
          </div>
        }
      />

      {auxError && (
        <div className="px-4 py-2.5 border border-[var(--danger-border)] bg-[var(--danger-bg)] text-xs text-[var(--danger-text)]">
          {auxError}
        </div>
      )}

      {primaryTab === 'reports' ? (
        <AdminVideoWorkspacesPanel
          entries={entries}
          editors={editors}
          currentUserUid={currentUserUid}
          currentUserName={currentUserName}
          isOwner={isOwner}
          initialWorkspaceUid={reportTargetWorkspaceUid}
          initialEntryId={reportTargetEntryId}
          onDeleteVideoNote={onDeleteVideoNote}
          onOpenEntry={onOpenDetail}
          onInspectProfile={(entry) => {
            setCohortFilter('all');
            setSearchQuery('');
            setSelection({ kind: 'entry', id: entry.id });
            setPrimaryTab('profiles');
          }}
          onAnalyzeInTool={onAnalyzeInTool}
        />
      ) : (
        <div className="space-y-4 min-w-0">
          {/* Cohort Filter Bar + Search */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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

            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, trifix, admin, instinct..."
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
          </div>

          {/* Two-Column Subject Ledger + Inline Dossier Workbench */}
          {isLoadingList && subjectItems.length === 0 ? (
            <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-10 text-center text-sm font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Loading typing profiles...
            </div>
          ) : subjectItems.length === 0 ? (
            <div className="border border-dashed border-[var(--border-line)] bg-[var(--bg-surface)] p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No subjects match this view.
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Add someone to the queue, create a new profile, or switch to All Profiles.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-[315px_minmax(0,1fr)] gap-5 items-start min-w-0">
              {/* Left Subject Ledger */}
              <aside
                aria-label="People being typed"
                className="border border-[var(--border-line)] bg-[var(--bg-surface)] divide-y divide-[var(--border-line)] xl:max-h-[760px] xl:overflow-y-auto min-w-0"
              >
                <div className="px-3.5 py-2.5 bg-[var(--bg-bar)] flex items-center justify-between gap-2 sticky top-0 z-10 border-b border-[var(--border-line)]">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    Subject Ledger
                  </span>
                  <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                    {subjectItems.length}
                  </span>
                </div>

                {subjectItems.map((item) => {
                  const isSelected =
                    selection?.kind === item.selection.kind && selection.id === item.selection.id;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setSelection(item.selection)}
                      className={`w-full px-3.5 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--bg-hover)]/55'
                      }`}
                    >
                      <div className="w-10 h-12 shrink-0 border border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden">
                        <PortraitImage
                          src={item.imageUrl ?? ''}
                          name={item.name}
                          aspectClass="aspect-[5/6]"
                          fallbackSrc={item.fallbackSrc}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p
                          className={`text-sm font-serif font-medium truncate ${
                            isSelected ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="font-mono text-[10.5px] text-[var(--text-muted)] truncate">
                          {item.kicker}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--text-secondary)] truncate tabular-nums">
                          {item.metaLine}
                        </p>
                        {item.reportCount > 0 && (
                          <p className="font-mono text-[10px] text-[var(--accent-text)] tabular-nums">
                            {item.reportCount} {item.reportCount === 1 ? 'report' : 'reports'} ·{' '}
                            {item.clipCount} {item.clipCount === 1 ? 'clip' : 'clips'}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </aside>

              {/* Right Selected Dossier / Inline Typing Workbench */}
              <div className="min-w-0 space-y-5">
                {selectedEntry && draft && draftComputed && (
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
                            <span>
                              {selectedEntry.visibility === 'draft'
                                ? 'Draft'
                                : selectedEntry.visibility === 'archived'
                                  ? 'Archived'
                                  : 'Published'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {VERIFICATION_STATUS_META[resolveEntryVerificationStatus(selectedEntry)].label}
                            </span>
                          </div>
                          <h2 className="mt-1 font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)] truncate">
                            {selectedEntry.name}
                          </h2>
                          <p className="mt-0.5 font-mono text-xs text-[var(--accent-text)] tabular-nums">
                            {formatCoreWing(draft.core, draft.wing)} · {draftComputed.trifixDisplay} ·{' '}
                            {draft.instincts}
                            {draftComputed.tritypeProfile
                              ? ` · ${draftComputed.tritypeProfile.title}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                          Portrait &amp; Full Form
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
                          {selectedEntry.visibility !== 'published' && (
                            <button
                              type="button"
                              onClick={() => void onSetEntryVisibility(selectedEntry, 'published')}
                              className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Publish Card
                            </button>
                          )}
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
                              onChange={(e) =>
                                setDraft((p) => (p ? { ...p, name: e.target.value } : p))
                              }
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
                                    ? 'Published'
                                    : vis === 'draft'
                                      ? 'Draft (In Progress)'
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
                              onChange={(e) =>
                                setDraft((p) => (p ? { ...p, subtitle: e.target.value } : p))
                              }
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
                                        verificationStatus: e.target
                                          .value as EntryVerificationStatus,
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
                            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                              Trifix Stacking Order &amp; Per-Fix Wings
                            </span>
                            <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                              {draftComputed.trifixDisplay}
                              {draftComputed.tritypeProfile
                                ? ` · ${draftComputed.tritypeProfile.title}`
                                : ''}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {TRIFIX_ORDER_PRESETS.map((preset) => {
                              const active =
                                getTrifixOrderKey(draft.trifixOrder) === preset.key;
                              return (
                                <button
                                  key={preset.key}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() =>
                                    setDraft((p) =>
                                      p ? { ...p, trifixOrder: preset.order } : p,
                                    )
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
                        </div>

                        {/* Video Link & Evidence Notes */}
                        <div className="pt-4 border-t border-[var(--border-line)] space-y-3.5">
                          <div>
                            <label htmlFor="tpm-video-url" className={labelCls}>
                              Primary Reference Video URL
                            </label>
                            <input
                              id="tpm-video-url"
                              type="url"
                              maxLength={FIELD_LIMITS.urlMax}
                              value={draft.typingVideoUrl}
                              onChange={(e) =>
                                setDraft((p) =>
                                  p ? { ...p, typingVideoUrl: e.target.value } : p,
                                )
                              }
                              placeholder="https://www.youtube.com/watch?v=..."
                              className={fieldCls}
                            />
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
                                  setDraft((p) =>
                                    p ? { ...p, coreEvidence: e.target.value } : p,
                                  )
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
                                  setDraft((p) =>
                                    p ? { ...p, trifixEvidence: e.target.value } : p,
                                  )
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
                                  setDraft((p) =>
                                    p ? { ...p, subtypeNotes: e.target.value } : p,
                                  )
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
                                onChange={(e) =>
                                  setDraft((p) => (p ? { ...p, notes: e.target.value } : p))
                                }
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
                            Admin File Reports on {selectedEntry.name} (
                            {selectedEntry.videoNotes?.length ?? 0})
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReportTargetWorkspaceUid(null);
                            setReportTargetEntryId(selectedEntry.id);
                            setPrimaryTab('reports');
                          }}
                          className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                        >
                          Open in Reports Tab
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      {!selectedEntry.videoNotes || selectedEntry.videoNotes.length === 0 ? (
                        <div className="p-5 text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-3">
                          <span>
                            No per-admin file reports saved on this person yet. Open them in the
                            Typing Tool to record timestamps and save a file report.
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
                            const isSelfAuthor =
                              Boolean(currentUserUid) && note.createdBy === currentUserUid;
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
                                    <span className="tabular-nums">
                                      {clipCount} {clipCount === 1 ? 'clip' : 'clips'}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>Updated {formatDateShort(note.updatedAt || note.createdAt)}</span>
                                  </div>
                                  <p className="text-sm font-medium text-[var(--text-primary)] break-words">
                                    {note.title || getShortVideoLinkLabel(note.videoUrl) || 'Video File'}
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
                                    Inspect File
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
                )}

                {selectedQueueItem && (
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
                )}

                {selectedSubmission && (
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
                          <p className="text-sm text-[var(--text-secondary)]">
                            {selectedSubmission.subtitle}
                          </p>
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
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
