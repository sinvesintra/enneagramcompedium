import {
  Archive,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns2,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Film,
  Globe,
  Layers,
  Loader2,
  Lock,
  Pencil,
  Play,
  Plus,
  Save,
  Search,
  Send,
  Sliders,
  Trash2,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PlainLanguageReadout } from '../lib/toolReadout';
import { formatWingsOfMovementLines } from '../lib/movementTheory';
import { findTritypeProfile } from '../lib/tritypes';
import {
  CORE_META,
  FIELD_LIMITS,
  findCenterTriadCombo,
  formatCoreWing,
  formatTrifix,
  getSafeHref,
  getShortVideoLinkLabel,
  getYouTubeEmbedUrl,
  getYouTubeWatchUrlAtTime,
  parseTimestampToSeconds,
} from '../lib/validation';
import {
  type VideoReportExportInput,
  type VideoReportTallyRow,
  exportVideoReportDocx,
  exportVideoReportPdf,
} from '../lib/videoReportExport';
import type {
  AdminGrant,
  ContentVisibility,
  EditorSummary,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryVisibility,
  VideoNoteFile,
} from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';
import {
  AdminAvatar,
  AdminProfileCard,
  type AdminRosterItem,
  AssignedProfileCard,
  CreateAdminProfileModal,
} from './AdminWorkspaceOverview';
import { VideoTranscriptPanel } from './VideoTranscriptPanel';

interface AdminVideoWorkspacesPanelProps {
  entries: EnneagramEntry[];
  admins?: AdminGrant[];
  editors?: EditorSummary[];
  currentUserUid?: string | null;
  currentUserName?: string | null;
  currentUserPhotoUrl?: string | null;
  isOwner?: boolean;
  canEdit?: boolean;
  initialWorkspaceUid?: string | null;
  initialEntryId?: string | null;
  onDeleteVideoNote?: (entryId: string, noteId: string) => Promise<void>;
  onOpenEntry?: (entry: EnneagramEntry) => void;
  onInspectProfile?: (entry: EnneagramEntry) => void;
  onAnalyzeInTool?: (entry: EnneagramEntry) => void;
  onCreateProfileForAdmin?: (
    input: EnneagramEntryInput,
    assignedAdminUid: string,
  ) => Promise<void>;
  onSetEntryVisibility?: (entry: EnneagramEntry, next: EntryVisibility) => Promise<void>;
  onSetEntryVideoVisibility?: (entryId: string, videoVisibility: ContentVisibility) => Promise<void>;
  onSetVideoNoteVisibility?: (
    entryId: string,
    noteId: string,
    visibility: ContentVisibility,
  ) => Promise<VideoNoteFile>;
  onUpdateEntry?: (id: string, input: EnneagramEntryInput) => Promise<void>;
}

interface WorkspaceRecord {
  key: string;
  kind: 'video-note' | 'profile-draft';
  entry: EnneagramEntry;
  note: VideoNoteFile;
  ownerUid: string;
  ownerName: string;
  lastEditedByName: string | null;
}

type WorkspaceRecordFilter = 'all' | 'drafts' | 'reports';
type WorkspaceSortMode = 'newest' | 'clips' | 'name' | 'drafts-first';
type ReviewStatus = 'none' | 'in-progress' | 'ready-for-review' | 'agreed';

interface WorkspaceTabMeta {
  uid: string;
  label: string;
  isSelf: boolean;
  fileCount: number;
  draftCount: number;
  clipCount: number;
}

interface PersonGroup {
  entryId: string;
  entryName: string;
  entry: EnneagramEntry;
  records: WorkspaceRecord[];
  totalClips: number;
  hasDraft: boolean;
  latestUpdatedMs: number;
}

const REVIEW_STATUS_STORAGE_KEY = 'enneagram_admin_report_reviews_v1';

const REVIEW_STATUS_META: Record<
  ReviewStatus,
  { label: string; shortLabel: string; toneClass: string }
> = {
  none: {
    label: 'No review tag',
    shortLabel: '',
    toneClass: 'text-[var(--text-muted)]',
  },
  'in-progress': {
    label: 'In Progress',
    shortLabel: 'In progress',
    toneClass: 'text-[var(--text-secondary)]',
  },
  'ready-for-review': {
    label: 'Ready for Review',
    shortLabel: 'Needs review',
    toneClass: 'text-[var(--accent-text)]',
  },
  agreed: {
    label: 'Agreed',
    shortLabel: 'Agreed',
    toneClass: 'text-[var(--text-primary)]',
  },
};

function readReviewStatuses(): Record<string, ReviewStatus> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(REVIEW_STATUS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const valid: Record<string, ReviewStatus> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (val === 'in-progress' || val === 'ready-for-review' || val === 'agreed') {
        valid[key] = val;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

function writeReviewStatuses(next: Record<string, ReviewStatus>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REVIEW_STATUS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues.
  }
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

function buildTalliesFromRecords(records: WorkspaceRecord[]): VideoReportTallyRow[] {
  const counts = new Map<string, number>();
  for (const rec of records) {
    for (const clip of rec.note.timestamps ?? []) {
      for (const rawTag of clip.triadPoints ?? []) {
        const tag = rawTag.trim();
        if (!tag) continue;
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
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

function buildReadoutForEntry(entry: EnneagramEntry, note: VideoNoteFile): PlainLanguageReadout {
  const coreMeta = CORE_META[entry.core];
  const coreWing = formatCoreWing(entry.core, entry.wing);
  const tritype = findTritypeProfile(entry.trifix);
  const trifixDisplay = formatTrifix(entry.trifix, entry.trifixWings);
  const clipCount = note.timestamps?.length ?? 0;

  return {
    likelyCoreCode: entry.core,
    likelyCoreLabel: `Type ${coreWing}`,
    likelyCoreSubtitle: coreMeta?.name ?? '',
    trifixCode: entry.trifix || null,
    trifixStemLabel: tritype ? tritype.title : trifixDisplay || '',
    trifixBreakdown: trifixDisplay || entry.trifix || 'Not recorded',
    instinctSummary: entry.instincts || 'Not recorded',
    wingsOfMovementLines: formatWingsOfMovementLines(entry.wingsOfMovement),
    fixationSteps: (entry.fixationSteps ?? '').trim(),
    confidenceLabel:
      clipCount > 0 ? `${clipCount} Timestamped ${clipCount === 1 ? 'Clip' : 'Clips'}` : 'Notes Only',
    confidenceNote: note.triadSummary.trim()
      ? (note.triadSummary.trim().split(/\r?\n/)[0] ?? '')
      : `Saved on ${entry.name}'s profile dossier.`,
    selectionsCount: clipCount,
    maxSelections: Math.max(clipCount, 1),
    progressPct: clipCount > 0 ? 100 : 0,
    matchSentence:
      entry.coreEvidence.trim() ||
      `Report authored by ${note.createdByName || 'Editor'}.`,
    traits: [],
  };
}

function buildReportPayload(record: WorkspaceRecord): VideoReportExportInput {
  const { entry, note } = record;
  return {
    subject: entry.name,
    videoTitle: note.title.trim() || getShortVideoLinkLabel(note.videoUrl) || 'Video Report',
    videoUrl: getSafeHref(note.videoUrl) ?? note.videoUrl.trim(),
    videoNotes: note.notes.trim(),
    readout: buildReadoutForEntry(entry, note),
    tallies: buildTalliesFromNote(note),
    clips: (note.timestamps ?? []).map((clip) => ({
      time: clip.time,
      behavior: clip.label,
      triadPoints: clip.triadPoints ?? [],
      comment: clip.note ?? '',
    })),
    generalNotes: note.triadSummary.trim() || undefined,
    authorName: record.ownerName,
  };
}

function buildCombinedPersonReportPayload(
  entry: EnneagramEntry,
  records: WorkspaceRecord[],
): VideoReportExportInput {
  const totalClips = records.reduce((sum, r) => sum + (r.note.timestamps?.length ?? 0), 0);
  const authors = Array.from(new Set(records.map((r) => r.ownerName)));
  const combinedNotes = records
    .map((r) => {
      const heading = `${r.ownerName} — ${r.note.title.trim() || getShortVideoLinkLabel(r.note.videoUrl) || (r.kind === 'profile-draft' ? 'Profile Draft' : 'Video Report')}`;
      const body = r.note.notes.trim() || '(No written notes)';
      return `${heading}\n${body}`;
    })
    .join('\n\n');
  const combinedClips = records.flatMap((r) =>
    (r.note.timestamps ?? []).map((clip) => ({
      time: clip.time,
      behavior: `[${r.ownerName}] ${clip.label}`,
      triadPoints: clip.triadPoints ?? [],
      comment: clip.note ?? '',
    })),
  );
  const combinedSummary = records
    .map((r) => (r.note.triadSummary.trim() ? `${r.ownerName}:\n${r.note.triadSummary.trim()}` : ''))
    .filter(Boolean)
    .join('\n\n');
  const coreMeta = CORE_META[entry.core];
  const coreWing = formatCoreWing(entry.core, entry.wing);
  const trifixDisplay = formatTrifix(entry.trifix, entry.trifixWings);
  const tritype = findTritypeProfile(entry.trifix);

  return {
    subject: entry.name,
    videoTitle: `Combined Reports (${records.length})`,
    videoUrl: getSafeHref(entry.typingVideoUrl) ?? '',
    videoNotes: combinedNotes,
    authorName: authors.join(', '),
    readout: {
      likelyCoreCode: entry.core,
      likelyCoreLabel: `Type ${coreWing}`,
      likelyCoreSubtitle: coreMeta?.name ?? '',
      trifixCode: entry.trifix || null,
      trifixStemLabel: tritype ? tritype.title : trifixDisplay || '',
      trifixBreakdown: trifixDisplay || entry.trifix || 'Not recorded',
      instinctSummary: entry.instincts || 'Not recorded',
      wingsOfMovementLines: formatWingsOfMovementLines(entry.wingsOfMovement),
      fixationSteps: (entry.fixationSteps ?? '').trim(),
      confidenceLabel: `${records.length} ${records.length === 1 ? 'Report' : 'Reports'} · ${totalClips} ${totalClips === 1 ? 'Clip' : 'Clips'}`,
      confidenceNote: `Compiled from ${authors.join(', ')}.`,
      selectionsCount: totalClips,
      maxSelections: Math.max(totalClips, 1),
      progressPct: totalClips > 0 ? 100 : 0,
      matchSentence: entry.coreEvidence.trim() || `Compiled dossier for ${entry.name}.`,
      traits: [],
    },
    tallies: buildTalliesFromRecords(records),
    clips: combinedClips,
    generalNotes: combinedSummary || undefined,
  };
}

function buildEntryUpdatePayload(entry: EnneagramEntry, nextNotes: string): EnneagramEntryInput {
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
    videoTimestamps: entry.videoTimestamps ?? [],
    coreEvidence: entry.coreEvidence,
    trifixEvidence: entry.trifixEvidence,
    subtypeNotes: entry.subtypeNotes,
    sourceCredit: entry.sourceCredit,
    notes: nextNotes,
    visibility: entry.visibility,
    videoVisibility: entry.videoVisibility ?? 'admin_only',
    verificationStatus: entry.verificationStatus ?? '',
  };
}

function getRecordTimestampMs(record: WorkspaceRecord): number {
  return record.note.updatedAt ? Date.parse(record.note.updatedAt) || 0 : 0;
}

export function AdminVideoWorkspacesPanel({
  entries,
  admins = [],
  editors = [],
  currentUserUid = null,
  currentUserName = null,
  currentUserPhotoUrl = null,
  isOwner = false,
  canEdit = false,
  initialWorkspaceUid = null,
  initialEntryId = null,
  onDeleteVideoNote,
  onOpenEntry,
  onInspectProfile,
  onAnalyzeInTool,
  onCreateProfileForAdmin,
  onSetEntryVisibility,
  onSetEntryVideoVisibility,
  onSetVideoNoteVisibility,
  onUpdateEntry,
}: AdminVideoWorkspacesPanelProps) {
  // null = clean Admin Profile Cards landing view
  const [selectedWorkspaceUid, setSelectedWorkspaceUid] = useState<string | null>(
    () => initialWorkspaceUid || null,
  );
  const [workspaceSubView, setWorkspaceSubView] = useState<'profiles' | 'inspector'>(() =>
    initialEntryId ? 'inspector' : 'profiles',
  );
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [profileSearchQuery, setProfileSearchQuery] = useState('');
  const [profileVisibilityFilter, setProfileVisibilityFilter] = useState<
    'all' | 'public' | 'admin_only'
  >('all');
  const [profileSortMode, setProfileSortMode] = useState<'updated' | 'name' | 'files'>('updated');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    () => initialEntryId || 'all',
  );
  const [recordFilter, setRecordFilter] = useState<WorkspaceRecordFilter>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | ContentVisibility>('all');
  const [sortMode, setSortMode] = useState<WorkspaceSortMode>('newest');
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewStatus>('all');
  const [groupByPerson, setGroupByPerson] = useState<boolean>(true);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [selectedFileKey, setSelectedFileKey] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [comparePersonId, setComparePersonId] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const [reviewStatuses, setReviewStatuses] = useState<Record<string, ReviewStatus>>(() =>
    readReviewStatuses(),
  );

  // Inline video & transcript preview state
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [previewStartSeconds, setPreviewStartSeconds] = useState<number | null>(null);

  // Quick-edit draft notes state
  const [editingDraftNotes, setEditingDraftNotes] = useState(false);
  const [draftNotesBuffer, setDraftNotesBuffer] = useState('');
  const [savingDraftNotes, setSavingDraftNotes] = useState(false);
  const [busyVisibility, setBusyVisibility] = useState(false);

  const [exportingDocx, setExportingDocx] = useState(false);
  const [copiedReportKey, setCopiedReportKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (initialWorkspaceUid) {
      setSelectedWorkspaceUid(initialWorkspaceUid);
    }
  }, [initialWorkspaceUid]);

  useEffect(() => {
    if (initialEntryId) {
      setSelectedSubjectId(initialEntryId);
      setWorkspaceSubView('inspector');
    }
  }, [initialEntryId]);

  useEffect(() => {
    if (!showExportMenu) return;
    function handleOutsideClick(event: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showExportMenu]);

  const adminNameByUid = useMemo(() => {
    const map = new Map<string, string>();
    if (currentUserUid && currentUserName?.trim()) {
      map.set(currentUserUid, currentUserName.trim());
    }
    for (const editor of editors) {
      if (editor.uid && editor.displayName?.trim()) {
        map.set(editor.uid, editor.displayName.trim());
      }
    }
    for (const admin of admins) {
      const label = admin.displayName?.trim() || admin.email?.trim();
      if (admin.uid && label) {
        map.set(admin.uid, label);
      }
    }
    return map;
  }, [admins, editors, currentUserUid, currentUserName]);

  const allRecords = useMemo<WorkspaceRecord[]>(() => {
    const items: WorkspaceRecord[] = [];
    for (const entry of entries) {
      const notes = entry.videoNotes ?? [];

      for (const note of notes) {
        const ownerUid = note.createdBy || 'unknown';
        const ownerName =
          note.createdByName?.trim() || adminNameByUid.get(ownerUid) || 'Editor';
        const lastEditedByUid = note.updatedBy || ownerUid;
        const lastEditedByName =
          lastEditedByUid && lastEditedByUid !== ownerUid
            ? (adminNameByUid.get(lastEditedByUid) ?? 'Another editor')
            : null;
        items.push({
          key: `${entry.id}::${note.id}`,
          kind: 'video-note',
          entry,
          note,
          ownerUid,
          ownerName,
          lastEditedByName,
        });
      }

      const isDraft = entry.visibility === 'draft';
      const hasDirectClips = (entry.videoTimestamps?.length ?? 0) > 0;
      // Anchor profile drafts to their original creator so fixing a typo never moves
      // a draft out of its author's workspace tab.
      const draftOwnerUid = entry.createdBy || entry.updatedBy || 'unknown';

      // Always surface profile drafts and direct profile clips alongside saved video reports
      // so work on a profile is never silently hidden.
      if (isDraft || hasDirectClips) {
        const ownerName = adminNameByUid.get(draftOwnerUid) || 'Editor';
        const lastEditedByName =
          entry.updatedBy && entry.updatedBy !== draftOwnerUid
            ? (adminNameByUid.get(entry.updatedBy) ?? 'Another editor')
            : null;
        const combinedNotes = [
          entry.notes?.trim() ?? '',
          entry.coreEvidence?.trim() ? `Core evidence:\n${entry.coreEvidence.trim()}` : '',
          entry.trifixEvidence?.trim() ? `Trifix evidence:\n${entry.trifixEvidence.trim()}` : '',
          entry.subtypeNotes?.trim() ? `Subtype notes:\n${entry.subtypeNotes.trim()}` : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        items.push({
          key: `draft::${entry.id}`,
          kind: 'profile-draft',
          entry,
          note: {
            id: `draft-${entry.id}`,
            entryId: entry.id,
            videoKey: `draft:${entry.id}`,
            videoUrl: entry.typingVideoUrl || '',
            title: isDraft
              ? entry.subtitle?.trim() || 'Draft profile'
              : entry.subtitle?.trim() || 'Direct profile clips',
            triadSummary: '',
            notes: combinedNotes,
            timestamps: entry.videoTimestamps ?? [],
            createdBy: draftOwnerUid,
            createdByName: ownerName,
            updatedBy: entry.updatedBy || draftOwnerUid,
            createdAt: entry.createdAt,
            updatedAt: entry.updatedAt || entry.createdAt,
          },
          ownerUid: draftOwnerUid,
          ownerName,
          lastEditedByName,
        });
      }
    }
    return items.sort((a, b) => {
      const timeA = getRecordTimestampMs(a);
      const timeB = getRecordTimestampMs(b);
      return timeB - timeA || a.entry.name.localeCompare(b.entry.name);
    });
  }, [entries, adminNameByUid]);

  const recordsByEntryId = useMemo(() => {
    const map = new Map<string, WorkspaceRecord[]>();
    for (const rec of allRecords) {
      const existing = map.get(rec.entry.id);
      if (existing) {
        existing.push(rec);
      } else {
        map.set(rec.entry.id, [rec]);
      }
    }
    return map;
  }, [allRecords]);

  // Build rich admin roster linking every existing profile and video note to its admin(s)
  const adminRoster = useMemo<AdminRosterItem[]>(() => {
    const map = new Map<
      string,
      {
        label: string;
        photoURL: string;
        role: 'owner' | 'admin';
        profileIds: Set<string>;
        fileCount: number;
        draftCount: number;
        clipCount: number;
        latestUpdatedMs: number;
      }
    >();

    const ensure = (
      uid: string,
      fallbackLabel: string,
      fallbackPhoto = '',
      fallbackRole: 'owner' | 'admin' = 'admin',
    ) => {
      const existing = map.get(uid);
      if (existing) {
        if (!existing.photoURL && fallbackPhoto) existing.photoURL = fallbackPhoto;
        if (fallbackRole === 'owner') existing.role = 'owner';
        return existing;
      }
      const created = {
        label: fallbackLabel || 'Editor',
        photoURL: fallbackPhoto,
        role: fallbackRole,
        profileIds: new Set<string>(),
        fileCount: 0,
        draftCount: 0,
        clipCount: 0,
        latestUpdatedMs: 0,
      };
      map.set(uid, created);
      return created;
    };

    if (currentUserUid) {
      ensure(
        currentUserUid,
        currentUserName?.trim() || 'My Workspace',
        currentUserPhotoUrl || '',
        isOwner ? 'owner' : 'admin',
      );
    }

    for (const editor of editors) {
      if (!editor.uid) continue;
      ensure(
        editor.uid,
        editor.displayName?.trim() || 'Editor',
        editor.photoURL || '',
        editor.role === 'owner' ? 'owner' : 'admin',
      );
    }

    for (const admin of admins) {
      if (!admin.uid) continue;
      ensure(
        admin.uid,
        admin.displayName?.trim() || admin.email?.trim() || 'Editor',
        admin.photoURL || '',
        'admin',
      );
    }

    // Link every entry's creator and every video note's author so nothing is ever lost
    for (const entry of entries) {
      const ownerUid = entry.createdBy || entry.updatedBy || 'unknown';
      const ownerName = adminNameByUid.get(ownerUid) || (ownerUid === 'unknown' ? 'Unassigned' : 'Editor');
      const slot = ensure(ownerUid, ownerName);
      slot.profileIds.add(entry.id);
      if (entry.visibility === 'draft') slot.draftCount += 1;
      const entryTs = entry.updatedAt ? Date.parse(entry.updatedAt) || 0 : 0;
      if (entryTs > slot.latestUpdatedMs) slot.latestUpdatedMs = entryTs;

      for (const note of entry.videoNotes ?? []) {
        const noteUid = note.createdBy || ownerUid;
        const noteName = note.createdByName?.trim() || adminNameByUid.get(noteUid) || 'Editor';
        const noteSlot = ensure(noteUid, noteName);
        noteSlot.profileIds.add(entry.id);
        const noteTs = note.updatedAt ? Date.parse(note.updatedAt) || 0 : 0;
        if (noteTs > noteSlot.latestUpdatedMs) noteSlot.latestUpdatedMs = noteTs;
      }
    }

    for (const record of allRecords) {
      const slot = ensure(record.ownerUid, record.ownerName);
      slot.fileCount += 1;
      slot.clipCount += record.note.timestamps?.length ?? 0;
      const recTs = getRecordTimestampMs(record);
      if (recTs > slot.latestUpdatedMs) slot.latestUpdatedMs = recTs;
    }

    return [...map.entries()]
      .map(([uid, data]) => ({
        uid,
        label: data.label,
        photoURL: data.photoURL,
        role: data.role,
        isSelf: Boolean(currentUserUid && uid === currentUserUid),
        profileCount: data.profileIds.size,
        fileCount: data.fileCount,
        draftCount: data.draftCount,
        clipCount: data.clipCount,
        latestUpdatedMs: data.latestUpdatedMs,
      }))
      .sort((a, b) => {
        if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
        if (b.profileCount !== a.profileCount) return b.profileCount - a.profileCount;
        if (b.fileCount !== a.fileCount) return b.fileCount - a.fileCount;
        return a.label.localeCompare(b.label);
      });
  }, [entries, allRecords, admins, editors, adminNameByUid, currentUserUid, currentUserName, currentUserPhotoUrl, isOwner]);

  const workspaceTabs = useMemo<WorkspaceTabMeta[]>(
    () =>
      adminRoster.map((item) => ({
        uid: item.uid,
        label: item.label,
        isSelf: item.isSelf,
        fileCount: item.fileCount,
        draftCount: item.draftCount,
        clipCount: item.clipCount,
      })),
    [adminRoster],
  );

  const filteredAdminRoster = useMemo(() => {
    const q = adminSearchQuery.trim().toLowerCase();
    if (!q) return adminRoster;
    return adminRoster.filter(
      (admin) =>
        admin.label.toLowerCase().includes(q) ||
        admin.role.toLowerCase().includes(q),
    );
  }, [adminRoster, adminSearchQuery]);

  const activeAdminItem = useMemo(
    () =>
      selectedWorkspaceUid && selectedWorkspaceUid !== 'all'
        ? (adminRoster.find((item) => item.uid === selectedWorkspaceUid) ?? null)
        : null,
    [adminRoster, selectedWorkspaceUid],
  );

  // Profiles linked to the currently selected admin (creator OR authored video note)
  const adminAssignedProfiles = useMemo(() => {
    if (!selectedWorkspaceUid || selectedWorkspaceUid === 'all') return [];
    const targetUid = selectedWorkspaceUid;
    const q = profileSearchQuery.trim().toLowerCase();

    const rows = entries
      .filter((entry) => {
        const ownerUid = entry.createdBy || entry.updatedBy || 'unknown';
        const hasNoteByAdmin = (entry.videoNotes ?? []).some(
          (note) => (note.createdBy || ownerUid) === targetUid,
        );
        return ownerUid === targetUid || hasNoteByAdmin;
      })
      .filter((entry) => {
        if (profileVisibilityFilter === 'public') {
          return entry.visibility === 'published';
        }
        if (profileVisibilityFilter === 'admin_only') {
          return entry.visibility !== 'published';
        }
        return true;
      })
      .filter((entry) => {
        if (!q) return true;
        return [
          entry.name,
          entry.subtitle,
          entry.category,
          formatCoreWing(entry.core, entry.wing),
          entry.trifix,
          entry.instincts,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .map((entry) => {
        const notesForEntry = entry.videoNotes ?? [];
        const adminNotesCount = notesForEntry.filter((n) => n.createdBy === targetUid).length;
        const totalNotesCount = notesForEntry.length;
        const noteCount = totalNotesCount > 0 ? totalNotesCount : (entry.videoTimestamps?.length ?? 0) > 0 ? 1 : 0;
        const clipCount =
          notesForEntry.reduce((sum, n) => sum + (n.timestamps?.length ?? 0), 0) +
          (entry.videoTimestamps?.length ?? 0);
        const updatedMs = Date.parse(entry.updatedAt || entry.createdAt || '') || 0;
        return { entry, noteCount, adminNotesCount, clipCount, updatedMs };
      });

    return rows.sort((a, b) => {
      if (profileSortMode === 'name') {
        return a.entry.name.localeCompare(b.entry.name);
      }
      if (profileSortMode === 'files') {
        const diff = b.noteCount - a.noteCount;
        if (diff !== 0) return diff;
      }
      return b.updatedMs - a.updatedMs || a.entry.name.localeCompare(b.entry.name);
    });
  }, [entries, selectedWorkspaceUid, profileSearchQuery, profileVisibilityFilter, profileSortMode]);

  useEffect(() => {
    if (!selectedWorkspaceUid || selectedWorkspaceUid === 'all') return;
    const exists = workspaceTabs.some((tab) => tab.uid === selectedWorkspaceUid);
    if (!exists && initialWorkspaceUid !== selectedWorkspaceUid) {
      setSelectedWorkspaceUid(null);
    }
  }, [workspaceTabs, selectedWorkspaceUid, initialWorkspaceUid]);

  const workspaceRecords = useMemo(() => {
    if (!selectedWorkspaceUid || selectedWorkspaceUid === 'all') return allRecords;
    return allRecords.filter((record) => record.ownerUid === selectedWorkspaceUid);
  }, [allRecords, selectedWorkspaceUid]);

  const subjectOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const rec of workspaceRecords) {
      const existing = map.get(rec.entry.id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(rec.entry.id, { id: rec.entry.id, name: rec.entry.name, count: 1 });
      }
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [workspaceRecords]);

  useEffect(() => {
    if (selectedSubjectId === 'all') return;
    const exists = subjectOptions.some((s) => s.id === selectedSubjectId);
    if (!exists && initialEntryId !== selectedSubjectId) {
      setSelectedSubjectId('all');
    }
  }, [subjectOptions, selectedSubjectId, initialEntryId]);

  const workspaceDraftCount = useMemo(
    () => workspaceRecords.filter((r) => r.entry.visibility === 'draft').length,
    [workspaceRecords],
  );
  const workspaceReportCount = useMemo(
    () => workspaceRecords.filter((r) => r.kind === 'video-note').length,
    [workspaceRecords],
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = workspaceRecords.filter((record) => {
      const { entry, note, ownerName, kind } = record;
      if (recordFilter === 'drafts' && entry.visibility !== 'draft') {
        return false;
      }
      if (recordFilter === 'reports' && kind !== 'video-note') {
        return false;
      }
      if (visibilityFilter !== 'all') {
        const recVis: ContentVisibility =
          kind === 'video-note'
            ? note.visibility === 'admin_only'
              ? 'admin_only'
              : 'public'
            : entry.videoVisibility === 'admin_only' || entry.visibility !== 'published'
              ? 'admin_only'
              : 'public';
        if (visibilityFilter !== recVis) return false;
      }
      if (reviewFilter !== 'all') {
        const status = reviewStatuses[record.key] ?? 'none';
        if (status !== reviewFilter) return false;
      }
      if (selectedSubjectId !== 'all' && entry.id !== selectedSubjectId) {
        return false;
      }
      if (!q) return true;
      if (
        entry.name.toLowerCase().includes(q) ||
        entry.visibility.toLowerCase().includes(q) ||
        note.title.toLowerCase().includes(q) ||
        note.videoUrl.toLowerCase().includes(q) ||
        note.notes.toLowerCase().includes(q) ||
        note.triadSummary.toLowerCase().includes(q) ||
        ownerName.toLowerCase().includes(q)
      ) {
        return true;
      }
      return (note.timestamps ?? []).some(
        (clip) =>
          clip.time.toLowerCase().includes(q) ||
          clip.label.toLowerCase().includes(q) ||
          (clip.note ?? '').toLowerCase().includes(q) ||
          (clip.triadPoints ?? []).some((pt) => pt.toLowerCase().includes(q)),
      );
    });

    return [...matches].sort((a, b) => {
      if (sortMode === 'clips') {
        const diff = (b.note.timestamps?.length ?? 0) - (a.note.timestamps?.length ?? 0);
        if (diff !== 0) return diff;
      } else if (sortMode === 'name') {
        const diff = a.entry.name.localeCompare(b.entry.name);
        if (diff !== 0) return diff;
      } else if (sortMode === 'drafts-first') {
        const aDraft = a.entry.visibility === 'draft' ? 0 : 1;
        const bDraft = b.entry.visibility === 'draft' ? 0 : 1;
        if (aDraft !== bDraft) return aDraft - bDraft;
      }
      return getRecordTimestampMs(b) - getRecordTimestampMs(a) || a.entry.name.localeCompare(b.entry.name);
    });
  }, [workspaceRecords, recordFilter, visibilityFilter, reviewFilter, reviewStatuses, selectedSubjectId, searchQuery, sortMode]);

  const personGroups = useMemo<PersonGroup[]>(() => {
    const map = new Map<string, PersonGroup>();
    for (const rec of filteredRecords) {
      const existing = map.get(rec.entry.id);
      const clipCount = rec.note.timestamps?.length ?? 0;
      const timeMs = getRecordTimestampMs(rec);
      const isDraft = rec.entry.visibility === 'draft';
      if (existing) {
        existing.records.push(rec);
        existing.totalClips += clipCount;
        if (isDraft) existing.hasDraft = true;
        if (timeMs > existing.latestUpdatedMs) existing.latestUpdatedMs = timeMs;
      } else {
        map.set(rec.entry.id, {
          entryId: rec.entry.id,
          entryName: rec.entry.name,
          entry: rec.entry,
          records: [rec],
          totalClips: clipCount,
          hasDraft: isDraft,
          latestUpdatedMs: timeMs,
        });
      }
    }
    const groups = [...map.values()];
    return groups.sort((a, b) => {
      if (sortMode === 'clips') {
        const diff = b.totalClips - a.totalClips;
        if (diff !== 0) return diff;
      } else if (sortMode === 'name') {
        return a.entryName.localeCompare(b.entryName);
      } else if (sortMode === 'drafts-first') {
        if (a.hasDraft !== b.hasDraft) return a.hasDraft ? -1 : 1;
      }
      return b.latestUpdatedMs - a.latestUpdatedMs || a.entryName.localeCompare(b.entryName);
    });
  }, [filteredRecords, sortMode]);

  useEffect(() => {
    if (filteredRecords.length === 0) {
      if (selectedFileKey) setSelectedFileKey('');
      return;
    }
    const stillVisible = filteredRecords.some((item) => item.key === selectedFileKey);
    if (!stillVisible) {
      setSelectedFileKey(filteredRecords[0].key);
    }
  }, [filteredRecords, selectedFileKey]);

  const activeRecord = useMemo(
    () => filteredRecords.find((item) => item.key === selectedFileKey) ?? filteredRecords[0] ?? null,
    [filteredRecords, selectedFileKey],
  );

  // Reset per-record UI toggles when switching selected report
  useEffect(() => {
    setShowVideoPreview(false);
    setPreviewStartSeconds(null);
    setEditingDraftNotes(false);
    setShowExportMenu(false);
  }, [activeRecord?.key]);

  const activeTallies = useMemo(
    () => (activeRecord ? buildTalliesFromNote(activeRecord.note) : []),
    [activeRecord],
  );

  const activePersonRecords = useMemo(
    () => (activeRecord ? (recordsByEntryId.get(activeRecord.entry.id) ?? [activeRecord]) : []),
    [activeRecord, recordsByEntryId],
  );

  const compareRecords = useMemo(() => {
    if (!comparePersonId) return [];
    return recordsByEntryId.get(comparePersonId) ?? [];
  }, [comparePersonId, recordsByEntryId]);

  const totalClipsInWorkspace = useMemo(
    () => workspaceRecords.reduce((sum, item) => sum + (item.note.timestamps?.length ?? 0), 0),
    [workspaceRecords],
  );

  const activeWorkspaceTab = useMemo(
    () => workspaceTabs.find((tab) => tab.uid === selectedWorkspaceUid) ?? null,
    [workspaceTabs, selectedWorkspaceUid],
  );

  const activeSafeHref = activeRecord ? getSafeHref(activeRecord.note.videoUrl) : null;
  const activeEmbedUrl = useMemo(
    () => (activeSafeHref ? getYouTubeEmbedUrl(activeSafeHref, previewStartSeconds) : null),
    [activeSafeHref, previewStartSeconds],
  );

  const canDeleteRecord = canDeleteWorkspaceRecord(isOwner, currentUserUid, activeRecord);
  const canModifyDraftEntry = Boolean(
    activeRecord &&
      activeRecord.kind === 'profile-draft' &&
      (canEdit || isOwner) &&
      onUpdateEntry,
  );
  const canPublishDraftEntry = Boolean(
    activeRecord &&
      activeRecord.entry.visibility === 'draft' &&
      (canEdit || isOwner) &&
      onSetEntryVisibility,
  );
  const activeReviewStatus: ReviewStatus = activeRecord
    ? (reviewStatuses[activeRecord.key] ?? 'none')
    : 'none';

  function handleSelectWorkspace(uid: string | null) {
    setSelectedWorkspaceUid(uid);
    setWorkspaceSubView('profiles');
    setSelectedSubjectId('all');
    setProfileSearchQuery('');
    setComparePersonId(null);
    setNotice(null);
  }

  function handleInspectPersonReports(entry: EnneagramEntry) {
    setSelectedSubjectId(entry.id);
    setWorkspaceSubView('inspector');
    setComparePersonId(null);
  }

  function handleReviewStatusChange(recordKey: string, nextStatus: ReviewStatus) {
    setReviewStatuses((prev) => {
      const updated = { ...prev };
      if (nextStatus === 'none') {
        delete updated[recordKey];
      } else {
        updated[recordKey] = nextStatus;
      }
      writeReviewStatuses(updated);
      return updated;
    });
  }

  function handleToggleGroup(entryId: string) {
    setExpandedGroups((prev) => ({
      ...prev,
      [entryId]: prev[entryId] === false ? true : false,
    }));
  }

  function handleJumpClipInPlayer(seconds: number) {
    setShowVideoPreview(true);
    setPreviewStartSeconds(seconds);
  }

  function handleStartEditDraftNotes() {
    if (!activeRecord) return;
    setDraftNotesBuffer(activeRecord.entry.notes ?? '');
    setEditingDraftNotes(true);
    setNotice(null);
  }

  async function handleSaveDraftNotes() {
    if (!activeRecord || !onUpdateEntry || savingDraftNotes) return;
    setSavingDraftNotes(true);
    setNotice(null);
    try {
      await onUpdateEntry(
        activeRecord.entry.id,
        buildEntryUpdatePayload(activeRecord.entry, draftNotesBuffer.trim()),
      );
      setEditingDraftNotes(false);
      setNotice({
        type: 'success',
        text: `Updated notes on ${activeRecord.entry.name}.`,
      });
    } catch {
      setNotice({
        type: 'error',
        text: 'Could not save notes. Please try again.',
      });
    } finally {
      setSavingDraftNotes(false);
    }
  }

  async function handleSetDraftVisibility(entry: EnneagramEntry, next: EntryVisibility) {
    if (!onSetEntryVisibility || busyVisibility) return;
    setBusyVisibility(true);
    setNotice(null);
    try {
      await onSetEntryVisibility(entry, next);
      setNotice({
        type: 'success',
        text:
          next === 'published'
            ? `Published ${entry.name}.`
            : next === 'archived'
              ? `Archived ${entry.name}.`
              : `Moved ${entry.name} back to drafts.`,
      });
    } catch {
      setNotice({
        type: 'error',
        text: 'Could not update profile visibility.',
      });
    } finally {
      setBusyVisibility(false);
    }
  }

  function handleExportPdf(record: WorkspaceRecord) {
    setShowExportMenu(false);
    try {
      exportVideoReportPdf(buildReportPayload(record));
      setNotice({
        type: 'success',
        text: `Exported PDF report for "${record.note.title.trim() || record.entry.name}".`,
      });
    } catch {
      setNotice({ type: 'error', text: 'Could not export the PDF report. Please try again.' });
    }
  }

  function handleExportCombinedPersonPdf(entry: EnneagramEntry, records: WorkspaceRecord[]) {
    setShowExportMenu(false);
    try {
      exportVideoReportPdf(buildCombinedPersonReportPayload(entry, records));
      setNotice({
        type: 'success',
        text: `Exported combined PDF for ${entry.name} (${records.length} ${records.length === 1 ? 'report' : 'reports'}).`,
      });
    } catch {
      setNotice({ type: 'error', text: 'Could not export the combined PDF report.' });
    }
  }

  async function handleExportDocx(record: WorkspaceRecord) {
    setShowExportMenu(false);
    if (exportingDocx) return;
    setExportingDocx(true);
    setNotice(null);
    try {
      await exportVideoReportDocx(buildReportPayload(record));
      setNotice({
        type: 'success',
        text: `Exported DOCX report for "${record.note.title.trim() || record.entry.name}".`,
      });
    } catch {
      setNotice({ type: 'error', text: 'Could not export the DOCX report. Please try again.' });
    } finally {
      setExportingDocx(false);
    }
  }

  async function handleCopyReportText(record: WorkspaceRecord) {
    setShowExportMenu(false);
    const payload = buildReportPayload(record);
    const lines: string[] = [
      `${payload.subject} — ${payload.videoTitle}`,
      `Type: ${payload.readout.likelyCoreLabel} · ${payload.readout.trifixBreakdown} · ${payload.readout.instinctSummary}`,
      `Author: ${payload.authorName || 'Editor'}`,
      payload.videoUrl ? `Video: ${payload.videoUrl}` : '',
      '',
    ];
    if (payload.tallies.length > 0) {
      lines.push(
        `Triad Tallies: ${payload.tallies.map((t) => `${t.tag} (${t.totalCount})`).join(', ')}`,
        '',
      );
    }
    if (payload.clips.length > 0) {
      lines.push('Timestamped Clips:');
      for (const clip of payload.clips) {
        lines.push(`[${clip.time}] ${clip.behavior}`);
        if (clip.triadPoints.length > 0) lines.push(`  Tags: ${clip.triadPoints.join(' · ')}`);
        if (clip.comment.trim()) lines.push(`  Note: ${clip.comment.trim()}`);
      }
      lines.push('');
    }
    if (payload.videoNotes) {
      lines.push('Notes:', payload.videoNotes, '');
    }
    if (payload.generalNotes) {
      lines.push('Saved Triad Summary:', payload.generalNotes);
    }
    try {
      await navigator.clipboard.writeText(
        lines.filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n'),
      );
      setCopiedReportKey(record.key);
      setNotice({ type: 'success', text: 'Copied report text to clipboard.' });
      window.setTimeout(() => {
        setCopiedReportKey((curr) => (curr === record.key ? null : curr));
      }, 1700);
    } catch {
      setNotice({ type: 'error', text: 'Could not copy report text to clipboard.' });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !onDeleteVideoNote || deleting) return;
    setDeleting(true);
    setNotice(null);
    try {
      await onDeleteVideoNote(deleteTarget.entry.id, deleteTarget.note.id);
      setNotice({
        type: 'success',
        text: `Deleted "${deleteTarget.note.title.trim() || getShortVideoLinkLabel(deleteTarget.note.videoUrl) || 'video report'}" from ${deleteTarget.ownerName}'s reports.`,
      });
      setDeleteTarget(null);
    } catch {
      setNotice({ type: 'error', text: 'Could not delete the video report. Please try again.' });
    } finally {
      setDeleting(false);
    }
  }

  function getEmptyStateCopy(): { title: string; detail: string } {
    const scopeName =
      selectedWorkspaceUid === 'all'
        ? 'all admins'
        : (activeWorkspaceTab?.label ?? 'this admin');
    if (searchQuery.trim() || reviewFilter !== 'all' || selectedSubjectId !== 'all') {
      return {
        title: 'No reports match these filters',
        detail:
          'Try clearing your search, resetting the review status or person filter, or switching to another admin tab.',
      };
    }
    if (recordFilter === 'drafts') {
      return {
        title: `No drafts yet for ${scopeName}`,
        detail:
          'Draft profiles started by this admin will show up here automatically—even before a saved video report is added.',
      };
    }
    if (recordFilter === 'reports') {
      return {
        title: `No saved video reports yet for ${scopeName}`,
        detail:
          'Save a video analysis report from the Typing Tool to store timestamped clips and triad tallies under this admin.',
      };
    }
    return {
      title: `No reports or drafts yet for ${scopeName}`,
      detail:
        'Saved video reports and profile drafts created by this admin will appear here automatically.',
    };
  }

  function renderRecordRow(record: WorkspaceRecord, compactInGroup: boolean) {
    const isSelected = activeRecord?.key === record.key && !comparePersonId;
    const isDraft = record.entry.visibility === 'draft';
    const title =
      record.note.title.trim() ||
      getShortVideoLinkLabel(record.note.videoUrl) ||
      (record.kind === 'profile-draft' ? 'Profile draft' : 'Untitled video report');
    const clipCount = record.note.timestamps?.length ?? 0;
    const rev = reviewStatuses[record.key] ?? 'none';

    return (
      <button
        key={record.key}
        type="button"
        onClick={() => {
          setComparePersonId(null);
          setSelectedFileKey(record.key);
          setNotice(null);
        }}
        className={`w-full text-left transition-colors cursor-pointer border-l-2 ${
          compactInGroup ? 'pl-4 pr-3.5 py-2.5' : 'px-3.5 py-3'
        } ${
          isDraft
            ? 'border-l-[var(--accent)]'
            : record.kind === 'video-note'
              ? 'border-l-[var(--border-strong)]'
              : 'border-l-transparent'
        } ${isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-hover)]'}`}
      >
        <div className="flex items-start justify-between gap-2">
          <span
            className={`leading-snug break-words min-w-0 ${
              compactInGroup
                ? 'text-xs font-medium text-[var(--text-primary)]'
                : 'font-serif text-sm font-medium text-[var(--text-primary)]'
            }`}
          >
            {compactInGroup ? title : record.entry.name}
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0 mt-0.5">
            {clipCount} {clipCount === 1 ? 'clip' : 'clips'}
          </span>
        </div>

        {!compactInGroup && (
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">{title}</p>
        )}

        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-mono text-[10px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <span
              className={`px-1 border text-[8.5px] uppercase tracking-wider ${
                (record.kind === 'video-note'
                  ? record.note.visibility === 'admin_only'
                  : record.entry.visibility !== 'published' ||
                    record.entry.videoVisibility === 'admin_only')
                  ? 'border-[var(--border-strong)] text-[var(--draft-text,var(--text-secondary))]'
                  : 'border-[var(--accent-border)] text-[var(--accent-text)]'
              }`}
            >
              {(record.kind === 'video-note'
                ? record.note.visibility === 'admin_only'
                : record.entry.visibility !== 'published' ||
                  record.entry.videoVisibility === 'admin_only')
                ? 'ADMIN ONLY'
                : 'PUBLIC'}
            </span>
            <span className="truncate">
              {isDraft ? 'Draft · ' : record.kind === 'profile-draft' ? 'Direct clips · ' : ''}
              {selectedWorkspaceUid === 'all' || compactInGroup
                ? record.ownerName
                : formatCoreWing(record.entry.core, record.entry.wing)}
              {rev !== 'none' ? ` · ${REVIEW_STATUS_META[rev].shortLabel}` : ''}
            </span>
          </span>
          <span className="shrink-0 tabular-nums">
            {formatDateShort(record.note.updatedAt)}
          </span>
        </div>
      </button>
    );
  }

  // MAIN LANDING VIEW: Clean Grid of Admin Profile Cards (no cluttered list of everyone)
  if (!selectedWorkspaceUid) {
    const totalProfiles = entries.length;
    return (
      <div className="space-y-4 min-w-0">
        <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
          <div className="px-5 py-4 bg-[var(--bg-bar)]/70 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                Admin File Reports · Editorial Roster
              </p>
              <h2 className="mt-1 font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)]">
                Select an Admin Workspace
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-2xl">
                Choose an admin card to open their assigned profiles, typing scopes, and attached video note reports.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="hidden sm:flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                <span>
                  {adminRoster.length} {adminRoster.length === 1 ? 'admin' : 'admins'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {totalProfiles} {totalProfiles === 1 ? 'profile' : 'profiles'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {allRecords.length} {allRecords.length === 1 ? 'report' : 'reports'}
                </span>
              </div>
              {canEdit && onCreateProfileForAdmin && (
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(true)}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create New Profile
                </button>
              )}
            </div>
          </div>

          {adminRoster.length >= 4 && (
            <div className="px-5 py-3 border-t border-[var(--border-line)] bg-[var(--bg-section)]/60">
              <div className="relative max-w-sm">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={adminSearchQuery}
                  onChange={(e) => setAdminSearchQuery(e.target.value)}
                  placeholder="Filter admins..."
                  aria-label="Filter admins"
                  className="w-full h-9 pl-8 pr-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {notice && (
          <div
            role="status"
            className={`px-4 py-2.5 text-xs border flex items-center justify-between gap-3 ${
              notice.type === 'success'
                ? 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-primary)]'
                : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {filteredAdminRoster.length === 0 ? (
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] px-6 py-12 text-center space-y-2">
            <Users className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
            <p className="font-serif text-lg text-[var(--text-primary)]">
              No admins match &ldquo;{adminSearchQuery.trim()}&rdquo;
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Clear your filter to view all admin workspaces.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAdminRoster.map((admin) => (
              <AdminProfileCard
                key={admin.uid}
                admin={admin}
                onOpen={(uid) => handleSelectWorkspace(uid)}
              />
            ))}
          </div>
        )}

        <CreateAdminProfileModal
          isOpen={createModalOpen}
          admins={adminRoster}
          defaultAdminUid={currentUserUid || adminRoster[0]?.uid || ''}
          onClose={() => setCreateModalOpen(false)}
          onCreate={async (input, assignedUid) => {
            if (onCreateProfileForAdmin) {
              await onCreateProfileForAdmin(input, assignedUid);
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 min-w-0">
      {/* Per-Admin Workspace Header with Back to Admins + Create New Profile */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="px-4 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleSelectWorkspace(null)}
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Admins
          </button>

          <div
            role="tablist"
            aria-label="Admin workspace sections"
            className="inline-flex border border-[var(--border-line)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={workspaceSubView === 'profiles'}
              onClick={() => setWorkspaceSubView('profiles')}
              className={`px-3 py-1 font-mono text-[10.5px] uppercase tracking-wider transition-colors cursor-pointer ${
                workspaceSubView === 'profiles'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Assigned Profiles ({adminAssignedProfiles.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceSubView === 'inspector'}
              onClick={() => setWorkspaceSubView('inspector')}
              className={`px-3 py-1 font-mono text-[10.5px] uppercase tracking-wider transition-colors cursor-pointer ${
                workspaceSubView === 'inspector'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Report Inspector ({workspaceRecords.length})
            </button>
          </div>
        </div>

        <div className="px-5 py-4 bg-[var(--bg-bar)]/70 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-line)]">
          <div className="flex items-center gap-3.5 min-w-0">
            <AdminAvatar
              src={activeAdminItem?.photoURL}
              name={activeAdminItem?.label || 'Admin Workspace'}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  {activeAdminItem?.role === 'owner' ? 'Owner Workspace' : 'Admin Workspace'}
                </p>
                {activeAdminItem?.isSelf && (
                  <span className="font-mono text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                    You
                  </span>
                )}
              </div>
              <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-[var(--text-primary)] truncate">
                {activeAdminItem?.label || 'All Admins'}
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {adminAssignedProfiles.length}{' '}
                {adminAssignedProfiles.length === 1 ? 'profile' : 'profiles'} ·{' '}
                {workspaceRecords.length} {workspaceRecords.length === 1 ? 'report' : 'reports'} ·{' '}
                {totalClipsInWorkspace} {totalClipsInWorkspace === 1 ? 'clip' : 'clips'}
              </p>
            </div>
          </div>

          {canEdit && onCreateProfileForAdmin && (
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="h-9 inline-flex items-center gap-1.5 px-4 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create New Profile
            </button>
          )}
        </div>

        {/* Assigned Profiles Filter Bar OR Inspector Filter Bar */}
        {workspaceSubView === 'profiles' ? (
          <div className="p-3.5 bg-[var(--bg-surface)] grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
            <div className="md:col-span-6 relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={profileSearchQuery}
                onChange={(e) => setProfileSearchQuery(e.target.value)}
                placeholder="Search assigned profiles by name, type, trifix, or instinct..."
                aria-label="Search assigned profiles"
                className="w-full h-9 pl-8 pr-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter assigned profiles by visibility"
                value={profileVisibilityFilter}
                onChange={(e) =>
                  setProfileVisibilityFilter(e.target.value as 'all' | 'public' | 'admin_only')
                }
                className="w-full h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="all">Visibility: All</option>
                <option value="public">Public Only</option>
                <option value="admin_only">Draft &amp; Admin Only</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Sort assigned profiles"
                value={profileSortMode}
                onChange={(e) =>
                  setProfileSortMode(e.target.value as 'updated' | 'name' | 'files')
                }
                className="w-full h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="updated">Sort: Last Updated</option>
                <option value="name">Sort: Name A–Z</option>
                <option value="files">Sort: Most Note Files</option>
              </select>
            </div>
          </div>
        ) : (
        <div className="p-3.5 bg-[var(--bg-surface)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex flex-wrap items-center gap-1"
              role="group"
              aria-label="Filter by record type"
            >
              {(
                [
                  { id: 'all', label: 'All Reports & Drafts', count: workspaceRecords.length },
                  { id: 'drafts', label: 'Drafts', count: workspaceDraftCount },
                  { id: 'reports', label: 'Video Reports', count: workspaceReportCount },
                ] as Array<{ id: WorkspaceRecordFilter; label: string; count: number }>
              ).map((tab) => {
                const active = recordFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRecordFilter(tab.id)}
                    className={`px-2.5 py-1.5 font-mono text-[10.5px] uppercase tracking-wider border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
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

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-pressed={groupByPerson}
                onClick={() => setGroupByPerson((prev) => !prev)}
                className={`px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  groupByPerson
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                    : 'border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Layers className="w-3 h-3" />
                Group by person
              </button>
              <div className="hidden sm:block font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {personGroups.length} {personGroups.length === 1 ? 'person' : 'people'} ·{' '}
                {totalClipsInWorkspace} {totalClipsInWorkspace === 1 ? 'clip' : 'clips'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
            <div className="md:col-span-4 relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search person, draft, report title, clip, or note..."
                className="w-full h-9 pl-8 pr-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter reports by visibility"
                value={visibilityFilter}
                onChange={(e) =>
                  setVisibilityFilter(e.target.value as 'all' | 'public' | 'admin_only')
                }
                className="w-full h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="all">Visibility: All</option>
                <option value="public">Public Only</option>
                <option value="admin_only">Admin Only</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter reports by person"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="all">All People ({subjectOptions.length})</option>
                {subjectOptions.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name} ({subject.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by review status"
                value={reviewFilter}
                onChange={(e) => setReviewFilter(e.target.value as 'all' | ReviewStatus)}
                className="w-full h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="all">Any Review</option>
                <option value="in-progress">In Progress</option>
                <option value="ready-for-review">Ready for Review</option>
                <option value="agreed">Agreed</option>
                <option value="none">Untagged</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Sort reports"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as WorkspaceSortMode)}
                className="w-full h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="clips">Most Clips</option>
                <option value="name">Name A–Z</option>
                <option value="drafts-first">Drafts First</option>
              </select>
            </div>
          </div>

          {/* Quick selector shown only on narrow screens where the ledger scrolls above */}
          <div className="md:hidden">
            <select
              aria-label="Jump to report or draft"
              value={activeRecord?.key ?? ''}
              onChange={(e) => {
                setComparePersonId(null);
                setSelectedFileKey(e.target.value);
              }}
              disabled={filteredRecords.length === 0}
              className="w-full h-9 px-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
            >
              {filteredRecords.length === 0 ? (
                <option value="">No matching reports or drafts</option>
              ) : (
                filteredRecords.map((record) => {
                  const title =
                    record.note.title.trim() ||
                    getShortVideoLinkLabel(record.note.videoUrl) ||
                    'Untitled';
                  const draftTag = record.entry.visibility === 'draft' ? '[Draft] ' : '';
                  return (
                    <option key={record.key} value={record.key}>
                      {draftTag}
                      {record.entry.name} — {title} ({record.ownerName})
                    </option>
                  );
                })
              )}
            </select>
          </div>
        </div>
        )}
      </div>

      {notice && (
        <div
          role="status"
          className={`px-4 py-2.5 text-xs border flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-primary)]'
              : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {workspaceSubView === 'profiles' ? (
        adminAssignedProfiles.length === 0 ? (
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] px-6 py-12 text-center space-y-3">
            <UserIcon className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
            <div className="space-y-1">
              <p className="font-serif text-lg text-[var(--text-primary)]">
                {profileSearchQuery.trim() || profileVisibilityFilter !== 'all'
                  ? 'No profiles match these filters'
                  : `No profiles assigned to ${activeAdminItem?.label || 'this admin'} yet`}
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                {profileSearchQuery.trim() || profileVisibilityFilter !== 'all'
                  ? 'Try clearing your search or visibility filter.'
                  : 'Create a new profile to start typing and attach video note files directly under this admin.'}
              </p>
            </div>
            {canEdit && onCreateProfileForAdmin && !profileSearchQuery.trim() && (
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="h-9 inline-flex items-center gap-1.5 px-4 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create New Profile
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {adminAssignedProfiles.map(({ entry, noteCount, clipCount }) => (
              <AssignedProfileCard
                key={entry.id}
                entry={entry}
                noteCount={noteCount}
                clipCount={clipCount}
                onOpenInTool={(item) => {
                  if (onAnalyzeInTool) {
                    onAnalyzeInTool(item);
                  } else if (onInspectProfile) {
                    onInspectProfile(item);
                  }
                }}
                onInspectReports={handleInspectPersonReports}
              />
            ))}
          </div>
        )
      ) : filteredRecords.length === 0 ? (
        <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] px-6 py-12 text-center space-y-2">
          <Film className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
          <p className="font-serif text-lg text-[var(--text-primary)]">{getEmptyStateCopy().title}</p>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            {getEmptyStateCopy().detail}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[310px_minmax(0,1fr)] gap-4 items-start min-w-0">
          {/* Left Ledger (Flat or Grouped by Person) */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
            <div className="px-3.5 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--text-muted)]">
                {groupByPerson
                  ? `People (${personGroups.length})`
                  : `Reports & Drafts (${filteredRecords.length})`}
              </span>
              {selectedWorkspaceUid !== 'all' && activeWorkspaceTab && (
                <span className="font-mono text-[10px] text-[var(--accent-text)] truncate max-w-[130px]">
                  {activeWorkspaceTab.isSelf ? 'Yours' : activeWorkspaceTab.label}
                </span>
              )}
            </div>

            <div className="divide-y divide-[var(--border-line)] max-h-[640px] overflow-y-auto">
              {groupByPerson
                ? personGroups.map((group) => {
                    const isExpanded = expandedGroups[group.entryId] !== false;
                    const totalForPersonAcrossAdmins =
                      recordsByEntryId.get(group.entryId)?.length ?? group.records.length;
                    return (
                      <div key={group.entryId} className="min-w-0">
                        <div className="flex items-center justify-between gap-1 px-3 py-2.5 bg-[var(--bg-section)]/65 hover:bg-[var(--bg-hover)]/70 transition-colors">
                          <button
                            type="button"
                            onClick={() => handleToggleGroup(group.entryId)}
                            className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span className="font-serif text-sm font-medium text-[var(--text-primary)] truncate">
                                  {group.entryName}
                                </span>
                                {group.hasDraft && (
                                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] shrink-0">
                                    Draft
                                  </span>
                                )}
                              </div>
                              <p className="font-mono text-[10px] text-[var(--text-muted)] truncate tabular-nums">
                                {formatCoreWing(group.entry.core, group.entry.wing)} ·{' '}
                                {group.records.length}{' '}
                                {group.records.length === 1 ? 'item' : 'items'} ·{' '}
                                {group.totalClips} {group.totalClips === 1 ? 'clip' : 'clips'}
                              </p>
                            </div>
                          </button>
                          {totalForPersonAcrossAdmins >= 2 && (
                            <button
                              type="button"
                              onClick={() => setComparePersonId(group.entryId)}
                              title={`Compare all ${totalForPersonAcrossAdmins} reports for ${group.entryName}`}
                              className={`shrink-0 px-2 py-1 font-mono text-[10px] border transition-colors cursor-pointer ${
                                comparePersonId === group.entryId
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                  : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)]'
                              }`}
                            >
                              Compare
                            </button>
                          )}
                        </div>
                        {isExpanded && (
                          <div className="divide-y divide-[var(--border-line)] border-t border-[var(--border-line)]">
                            {group.records.map((rec) => renderRecordRow(rec, true))}
                          </div>
                        )}
                      </div>
                    );
                  })
                : filteredRecords.map((record) => renderRecordRow(record, false))}
            </div>
          </div>

          {/* Right Pane: Either Side-by-Side Comparison OR Single Report Inspector */}
          {comparePersonId && compareRecords.length >= 2 ? (
            <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
              <div className="px-5 py-4 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/60 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                    Side-by-Side Comparison · {compareRecords.length} items
                  </p>
                  <h3 className="mt-1 font-serif text-xl font-medium text-[var(--text-primary)] truncate">
                    {compareRecords[0].entry.name}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleExportCombinedPersonPdf(compareRecords[0].entry, compareRecords)
                    }
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Export Combined PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setComparePersonId(null)}
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Close Compare
                  </button>
                </div>
              </div>

              <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {compareRecords.map((rec) => {
                  const tallies = buildTalliesFromNote(rec.note).slice(0, 8);
                  const clipCount = rec.note.timestamps?.length ?? 0;
                  const rev = reviewStatuses[rec.key] ?? 'none';
                  return (
                    <div
                      key={rec.key}
                      className="border border-[var(--border-line)] bg-[var(--bg-section)]/40 p-4 space-y-3 min-w-0 flex flex-col"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          <span className="text-[var(--accent-text)] font-medium">
                            {rec.ownerName}
                          </span>
                          <span>
                            {rec.entry.visibility === 'draft'
                              ? 'Draft'
                              : rec.kind === 'profile-draft'
                                ? 'Direct clips'
                                : 'Video report'}
                            {' · '}
                            {(rec.kind === 'video-note'
                              ? rec.note.visibility === 'admin_only'
                              : rec.entry.videoVisibility === 'admin_only' ||
                                rec.entry.visibility !== 'published')
                              ? 'ADMIN ONLY'
                              : 'PUBLIC'}
                            {rev !== 'none' ? ` · ${REVIEW_STATUS_META[rev].shortLabel}` : ''}
                          </span>
                        </div>
                        <h4 className="font-serif text-base font-medium text-[var(--text-primary)] break-words">
                          {rec.note.title.trim() ||
                            getShortVideoLinkLabel(rec.note.videoUrl) ||
                            'Untitled report'}
                        </h4>
                        <p className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {[
                            formatCoreWing(rec.entry.core, rec.entry.wing),
                            formatTrifix(rec.entry.trifix, rec.entry.trifixWings),
                            `${clipCount} ${clipCount === 1 ? 'clip' : 'clips'}`,
                            formatDateShort(rec.note.updatedAt),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>

                      {tallies.length > 0 && (
                        <div className="space-y-1">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Top Triad Tallies
                          </p>
                          <p className="font-mono text-[11px] text-[var(--text-primary)] leading-relaxed">
                            {tallies.map((t) => `${t.tag} (${t.totalCount})`).join(' · ')}
                          </p>
                        </div>
                      )}

                      {rec.note.notes.trim() && (
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-5 whitespace-pre-wrap">
                          {rec.note.notes.trim()}
                        </p>
                      )}

                      {clipCount > 0 && (
                        <div className="border-t border-[var(--border-line)] pt-2.5 space-y-1.5">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Sample Clips
                          </p>
                          {(rec.note.timestamps ?? []).slice(0, 4).map((clip, i) => (
                            <div key={`${rec.key}-cmp-${i}`} className="text-xs text-[var(--text-secondary)]">
                              <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums mr-2">
                                {clip.time}
                              </span>
                              <span>{clip.label}</span>
                            </div>
                          ))}
                          {clipCount > 4 && (
                            <p className="font-mono text-[10px] text-[var(--text-muted)]">
                              +{clipCount - 4} more clips
                            </p>
                          )}
                        </div>
                      )}

                      <div className="pt-2 mt-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedWorkspaceUid('all');
                            setWorkspaceSubView('inspector');
                            setComparePersonId(null);
                            setSelectedFileKey(rec.key);
                          }}
                          className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                        >
                          Open full report
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            activeRecord && (
              <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
                {/* Report Header & Clean Action Hierarchy */}
                <div className="p-5 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/50 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        <span
                          className={
                            activeRecord.entry.visibility === 'draft'
                              ? 'text-[var(--accent-text)] font-medium'
                              : 'text-[var(--text-secondary)]'
                          }
                        >
                          {activeRecord.entry.visibility === 'draft'
                            ? 'Draft (Unpublished)'
                            : activeRecord.kind === 'profile-draft'
                              ? 'Direct Profile Clips'
                              : 'Video Report'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--accent-text)]">
                          {formatCoreWing(activeRecord.entry.core, activeRecord.entry.wing)}
                        </span>
                        {activeRecord.entry.trifix && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {formatTrifix(
                                activeRecord.entry.trifix,
                                activeRecord.entry.trifixWings,
                              )}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>by {activeRecord.ownerName}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[9.5px] border ${
                            (activeRecord.kind === 'video-note'
                              ? activeRecord.note.visibility === 'admin_only'
                              : activeRecord.entry.videoVisibility === 'admin_only')
                              ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--draft-text,var(--text-secondary))]'
                              : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          }`}
                        >
                          {(activeRecord.kind === 'video-note'
                            ? activeRecord.note.visibility === 'admin_only'
                            : activeRecord.entry.videoVisibility === 'admin_only')
                            ? 'VIDEO ADMIN ONLY'
                            : 'VIDEO PUBLIC'}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl font-medium text-[var(--text-primary)] leading-snug break-words">
                        {activeRecord.note.title.trim() ||
                          getShortVideoLinkLabel(activeRecord.note.videoUrl) ||
                          `${activeRecord.entry.name} Report`}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Person:{' '}
                        {onOpenEntry ? (
                          <button
                            type="button"
                            onClick={() => onOpenEntry(activeRecord.entry)}
                            className="font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] hover:text-[var(--accent-text)] cursor-pointer"
                          >
                            {activeRecord.entry.name}
                          </button>
                        ) : (
                          <span className="font-medium text-[var(--text-primary)]">
                            {activeRecord.entry.name}
                          </span>
                        )}
                        <span className="mx-2 text-[var(--text-muted)]">·</span>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          Updated {formatDateShort(activeRecord.note.updatedAt)}
                        </span>
                        {activeRecord.lastEditedByName && (
                          <>
                            <span className="mx-2 text-[var(--text-muted)]">·</span>
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                              Last edited by {activeRecord.lastEditedByName}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Visibility Toggle + Review Status Selector + Video External Link */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {canEdit &&
                        activeRecord.kind === 'video-note' &&
                        activeRecord.note.id &&
                        onSetVideoNoteVisibility && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextVis: ContentVisibility =
                                activeRecord.note.visibility === 'admin_only' ? 'public' : 'admin_only';
                              void onSetVideoNoteVisibility(
                                activeRecord.entry.id,
                                activeRecord.note.id,
                                nextVis,
                              )
                                .then(() => {
                                  setNotice({
                                    type: 'success',
                                    text: `Report visibility set to ${nextVis === 'public' ? 'PUBLIC' : 'ADMIN ONLY'}.`,
                                  });
                                })
                                .catch(() => {
                                  setNotice({
                                    type: 'error',
                                    text: 'Could not update report visibility.',
                                  });
                                });
                            }}
                            title="Toggle this video note file visibility inline"
                            className={`h-8 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider border cursor-pointer ${
                              activeRecord.note.visibility === 'admin_only'
                                ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--draft-text,var(--text-secondary))]'
                                : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                            }`}
                          >
                            {activeRecord.note.visibility === 'admin_only' ? (
                              <Lock className="w-3 h-3" />
                            ) : (
                              <Globe className="w-3 h-3" />
                            )}
                            {activeRecord.note.visibility === 'admin_only' ? 'ADMIN ONLY' : 'PUBLIC'}
                          </button>
                        )}

                      {canEdit &&
                        activeRecord.kind === 'profile-draft' &&
                        onSetEntryVideoVisibility && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextVis: ContentVisibility =
                                activeRecord.entry.videoVisibility === 'admin_only'
                                  ? 'public'
                                  : 'admin_only';
                              void onSetEntryVideoVisibility(activeRecord.entry.id, nextVis)
                                .then(() => {
                                  setNotice({
                                    type: 'success',
                                    text: `Primary video link set to ${nextVis === 'public' ? 'PUBLIC' : 'ADMIN ONLY'}.`,
                                  });
                                })
                                .catch(() => {
                                  setNotice({
                                    type: 'error',
                                    text: 'Could not update primary video link visibility.',
                                  });
                                });
                            }}
                            title="Toggle primary typing video link visibility inline"
                            className={`h-8 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider border cursor-pointer ${
                              activeRecord.entry.videoVisibility === 'admin_only'
                                ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--draft-text,var(--text-secondary))]'
                                : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                            }`}
                          >
                            {activeRecord.entry.videoVisibility === 'admin_only' ? (
                              <Lock className="w-3 h-3" />
                            ) : (
                              <Globe className="w-3 h-3" />
                            )}
                            Video:{' '}
                            {activeRecord.entry.videoVisibility === 'admin_only'
                              ? 'ADMIN ONLY'
                              : 'PUBLIC'}
                          </button>
                        )}

                      <select
                        aria-label="Report review status"
                        value={activeReviewStatus}
                        onChange={(e) =>
                          handleReviewStatusChange(
                            activeRecord.key,
                            e.target.value as ReviewStatus,
                          )
                        }
                        className="h-8 px-2.5 font-mono text-[11px] bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                      >
                        <option value="none">Review: Untagged</option>
                        <option value="in-progress">In Progress</option>
                        <option value="ready-for-review">Ready for Review</option>
                        <option value="agreed">Agreed</option>
                      </select>

                      {activeSafeHref && (
                        <a
                          href={activeSafeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 inline-flex items-center gap-1.5 px-3 font-mono text-[11px] border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors shrink-0"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{getShortVideoLinkLabel(activeSafeHref) || 'Open video'}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Action Bar: Primary actions left, secondary grouped, delete far right */}
                  <div className="flex flex-wrap items-center gap-2">
                    {canPublishDraftEntry && (
                      <button
                        type="button"
                        disabled={busyVisibility}
                        onClick={() => void handleSetDraftVisibility(activeRecord.entry, 'published')}
                        className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Publish Draft
                      </button>
                    )}

                    {onAnalyzeInTool && (
                      <button
                        type="button"
                        onClick={() => onAnalyzeInTool(activeRecord.entry)}
                        className={`h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border transition-colors whitespace-nowrap cursor-pointer ${
                          canPublishDraftEntry
                            ? 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                            : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]'
                        }`}
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        Open in Typing Tool
                      </button>
                    )}

                    {/* Export Menu */}
                    <div className="relative" ref={exportMenuRef}>
                      <button
                        type="button"
                        disabled={exportingDocx}
                        aria-expanded={showExportMenu}
                        onClick={() => setShowExportMenu((prev) => !prev)}
                        className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {exportingDocx ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : copiedReportKey === activeRecord.key ? (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                        ) : (
                          <FileDown className="w-3.5 h-3.5" />
                        )}
                        Export
                        <ChevronDown className="w-3 h-3 opacity-70" />
                      </button>
                      {showExportMenu && (
                        <div className="absolute left-0 mt-1 w-60 z-30 border border-[var(--border-strong)] bg-[var(--bg-surface)] py-1 shadow-lg">
                          <button
                            type="button"
                            onClick={() => handleExportPdf(activeRecord)}
                            className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-2 cursor-pointer"
                          >
                            <FileDown className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                            Export PDF Report
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleExportDocx(activeRecord)}
                            className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-2 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            Export DOCX Report
                          </button>
                          {activePersonRecords.length >= 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleExportCombinedPersonPdf(
                                  activeRecord.entry,
                                  activePersonRecords,
                                )
                              }
                              className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-2 cursor-pointer"
                            >
                              <Layers className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                              Combine All for Person (PDF)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleCopyReportText(activeRecord)}
                            className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-2 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            Copy Report Text
                          </button>
                        </div>
                      )}
                    </div>

                    {activePersonRecords.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => setComparePersonId(activeRecord.entry.id)}
                        className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                        Compare ({activePersonRecords.length})
                      </button>
                    )}

                    {onInspectProfile && (
                      <button
                        type="button"
                        onClick={() => onInspectProfile(activeRecord.entry)}
                        className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <UserIcon className="w-3.5 h-3.5" />
                        Edit Profile
                      </button>
                    )}

                    {activeRecord.entry.visibility === 'draft' &&
                      (canEdit || isOwner) &&
                      onSetEntryVisibility && (
                        <button
                          type="button"
                          disabled={busyVisibility}
                          onClick={() =>
                            void handleSetDraftVisibility(activeRecord.entry, 'archived')
                          }
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          Archive
                        </button>
                      )}

                    {onDeleteVideoNote && canDeleteRecord && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(activeRecord)}
                        className="h-8 ml-auto inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:bg-[var(--danger-hover-bg)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                {/* Inspector Body */}
                <div className="p-5 space-y-6">
                  {/* Inline Video & Transcript Preview */}
                  {activeSafeHref && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                          Video &amp; Transcript Preview
                        </h4>
                        {activeEmbedUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowVideoPreview((prev) => !prev);
                              if (showVideoPreview) setPreviewStartSeconds(null);
                            }}
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--accent-text)] hover:underline cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                            {showVideoPreview ? 'Hide inline player' : 'Preview video inline'}
                          </button>
                        )}
                      </div>

                      {showVideoPreview && activeEmbedUrl && (
                        <div className="aspect-video w-full max-w-2xl border border-[var(--border-line)] bg-black overflow-hidden">
                          <iframe
                            key={activeEmbedUrl}
                            src={activeEmbedUrl}
                            title={`Video preview for ${activeRecord.entry.name}`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="w-full h-full border-0"
                          />
                        </div>
                      )}

                      <VideoTranscriptPanel
                        videoUrl={activeSafeHref}
                        videoTitle={activeRecord.note.title || activeRecord.entry.name}
                        canEdit={Boolean(canEdit || isOwner)}
                        compact
                        onJumpToTime={activeEmbedUrl ? handleJumpClipInPlayer : undefined}
                      />
                    </div>
                  )}

                  {/* Triad Tag Tally Summary (Clean typographic list) */}
                  {activeTallies.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        Triad Tag Tallies ({activeTallies.length})
                      </h4>
                      <p className="font-mono text-xs text-[var(--text-primary)] leading-relaxed">
                        {activeTallies.map((tally, idx) => (
                          <span key={tally.tag}>
                            {idx > 0 && (
                              <span className="mx-2 text-[var(--text-muted)]" aria-hidden="true">
                                ·
                              </span>
                            )}
                            <span>{tally.tag}</span>{' '}
                            <span className="text-[var(--accent-text)] font-medium tabular-nums">
                              ({tally.totalCount})
                            </span>
                          </span>
                        ))}
                      </p>
                    </div>
                  )}

                  {/* Timestamped Clips Ledger */}
                  <div className="space-y-2.5">
                    <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      Timestamped Clips &amp; Reasoning ({activeRecord.note.timestamps?.length ?? 0})
                    </h4>

                    {(activeRecord.note.timestamps?.length ?? 0) === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] italic py-3 border-y border-[var(--border-line)]">
                        No timestamped clips saved in this report yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--border-line)] border-y border-[var(--border-line)]">
                        {activeRecord.note.timestamps.map((clip, index) => {
                          const seconds = parseTimestampToSeconds(clip.time);
                          const jumpUrl =
                            activeSafeHref && seconds !== null
                              ? getYouTubeWatchUrlAtTime(activeSafeHref, seconds)
                              : null;
                          return (
                            <div
                              key={`${activeRecord.key}-clip-${index}`}
                              className="py-3.5 grid grid-cols-1 sm:grid-cols-[84px_minmax(0,1fr)] gap-2 sm:gap-4"
                            >
                              <div className="flex sm:flex-col items-center sm:items-start gap-2">
                                {activeEmbedUrl && seconds !== null ? (
                                  <button
                                    type="button"
                                    onClick={() => handleJumpClipInPlayer(seconds)}
                                    title="Jump inline video to this timestamp"
                                    className="inline-flex items-center gap-1 font-mono text-xs text-[var(--accent-text)] hover:underline tabular-nums cursor-pointer"
                                  >
                                    <Play className="w-3 h-3 shrink-0" />
                                    {clip.time}
                                  </button>
                                ) : jumpUrl ? (
                                  <a
                                    href={jumpUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-mono text-xs text-[var(--accent-text)] hover:underline tabular-nums"
                                  >
                                    <Clock className="w-3 h-3 shrink-0" />
                                    {clip.time}
                                  </a>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                                    <Clock className="w-3 h-3 shrink-0 text-[var(--text-muted)]" />
                                    {clip.time}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0 space-y-1.5">
                                <p className="text-sm font-medium text-[var(--text-primary)] leading-snug break-words">
                                  {clip.label}
                                </p>
                                {clip.triadPoints && clip.triadPoints.length > 0 && (
                                  <p className="font-mono text-[11px] text-[var(--text-muted)] break-words">
                                    Tags: {clip.triadPoints.join(' · ')}
                                  </p>
                                )}
                                {clip.note && clip.note.trim() && (
                                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap break-words bg-[var(--bg-section)]/60 border border-[var(--border-line)] px-3 py-2">
                                    {clip.note.trim()}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Notes (with inline quick-edit for profile drafts) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        {activeRecord.kind === 'profile-draft' ? 'Profile Notes & Evidence' : 'Report Notes'}
                      </h4>
                      {canModifyDraftEntry && !editingDraftNotes && (
                        <button
                          type="button"
                          onClick={handleStartEditDraftNotes}
                          className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Quick-edit notes
                        </button>
                      )}
                    </div>

                    {editingDraftNotes ? (
                      <div className="space-y-2">
                        <textarea
                          rows={5}
                          maxLength={FIELD_LIMITS.notesMax}
                          value={draftNotesBuffer}
                          onChange={(e) => setDraftNotesBuffer(e.target.value)}
                          placeholder="Add general typing notes, quotes, or open questions..."
                          className="w-full p-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none resize-y"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingDraftNotes}
                            onClick={() => void handleSaveDraftNotes()}
                            className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {savingDraftNotes ? 'Saving...' : 'Save Notes'}
                          </button>
                          <button
                            type="button"
                            disabled={savingDraftNotes}
                            onClick={() => setEditingDraftNotes(false)}
                            className="h-8 px-3 text-xs border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : activeRecord.note.notes.trim() ? (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap break-words bg-[var(--bg-section)] border border-[var(--border-line)] p-3.5">
                        {activeRecord.note.notes.trim()}
                      </p>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)] italic">
                        No notes recorded yet.
                      </p>
                    )}
                  </div>

                  {/* Triad Selection Summary */}
                  {activeRecord.note.triadSummary.trim() && (
                    <div className="space-y-2">
                      <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        Saved Triad Summary
                      </h4>
                      <p className="font-mono text-[11px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap break-words bg-[var(--bg-section)] border border-[var(--border-line)] p-3.5">
                        {activeRecord.note.triadSummary.trim()}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this video report?"
          description={`"${deleteTarget.note.title.trim() || getShortVideoLinkLabel(deleteTarget.note.videoUrl) || 'Untitled report'}" by ${deleteTarget.ownerName} on ${deleteTarget.entry.name}'s profile will be permanently deleted.`}
          confirmLabel="Delete report"
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}

      <CreateAdminProfileModal
        isOpen={createModalOpen}
        admins={adminRoster}
        defaultAdminUid={selectedWorkspaceUid || currentUserUid || adminRoster[0]?.uid || ''}
        onClose={() => setCreateModalOpen(false)}
        onCreate={async (input, assignedUid) => {
          if (onCreateProfileForAdmin) {
            await onCreateProfileForAdmin(input, assignedUid);
          }
        }}
      />
    </div>
  );
}

function canDeleteWorkspaceRecord(
  isOwner: boolean,
  currentUserUid: string | null,
  record: WorkspaceRecord | null,
): boolean {
  if (!record || record.kind !== 'video-note') return false;
  if (isOwner) return true;
  return Boolean(currentUserUid && record.ownerUid === currentUserUid);
}
