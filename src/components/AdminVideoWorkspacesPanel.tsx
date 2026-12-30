import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Film,
  Loader2,
  Play,
  Search,
  Sliders,
  Trash2,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { PlainLanguageReadout } from '../lib/toolReadout';
import { findTritypeProfile } from '../lib/tritypes';
import {
  CORE_META,
  findCenterTriadCombo,
  formatCoreWing,
  formatTrifix,
  getSafeHref,
  getShortVideoLinkLabel,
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
  EditorSummary,
  EnneagramEntry,
  VideoNoteFile,
} from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';

interface AdminVideoWorkspacesPanelProps {
  entries: EnneagramEntry[];
  admins?: AdminGrant[];
  editors?: EditorSummary[];
  currentUserUid?: string | null;
  currentUserName?: string | null;
  isOwner?: boolean;
  initialWorkspaceUid?: string | null;
  initialEntryId?: string | null;
  onDeleteVideoNote?: (entryId: string, noteId: string) => Promise<void>;
  onOpenEntry?: (entry: EnneagramEntry) => void;
  onInspectProfile?: (entry: EnneagramEntry) => void;
  onAnalyzeInTool?: (entry: EnneagramEntry) => void;
}

interface WorkspaceRecord {
  key: string;
  kind: 'video-note' | 'profile-draft';
  entry: EnneagramEntry;
  note: VideoNoteFile;
  ownerUid: string;
  ownerName: string;
}

type WorkspaceRecordFilter = 'all' | 'drafts' | 'reports';

interface WorkspaceTabMeta {
  uid: string;
  label: string;
  isSelf: boolean;
  fileCount: number;
  draftCount: number;
  clipCount: number;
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
    confidenceLabel: clipCount > 0 ? `${clipCount} Timestamped ${clipCount === 1 ? 'Clip' : 'Clips'}` : 'Notes Only',
    confidenceNote: note.triadSummary.trim()
      ? note.triadSummary.trim().split(/\r?\n/)[0] ?? ''
      : `Saved on ${entry.name}'s profile dossier.`,
    selectionsCount: clipCount,
    maxSelections: Math.max(clipCount, 1),
    progressPct: clipCount > 0 ? 100 : 0,
    matchSentence:
      entry.coreEvidence.trim() ||
      `Archived video analysis file authored by ${note.createdByName || 'Editor'}.`,
    traits: [],
  };
}

function buildReportPayload(record: WorkspaceRecord): VideoReportExportInput {
  const { entry, note } = record;
  return {
    subject: entry.name,
    videoTitle: note.title.trim() || getShortVideoLinkLabel(note.videoUrl) || 'Video Analysis',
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

export function AdminVideoWorkspacesPanel({
  entries,
  admins = [],
  editors = [],
  currentUserUid = null,
  currentUserName = null,
  isOwner = false,
  initialWorkspaceUid = null,
  initialEntryId = null,
  onDeleteVideoNote,
  onOpenEntry,
  onInspectProfile,
  onAnalyzeInTool,
}: AdminVideoWorkspacesPanelProps) {
  const [selectedWorkspaceUid, setSelectedWorkspaceUid] = useState<string>(
    () => initialWorkspaceUid || currentUserUid || 'all',
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    () => initialEntryId || 'all',
  );
  const [recordFilter, setRecordFilter] = useState<WorkspaceRecordFilter>('all');
  const [selectedFileKey, setSelectedFileKey] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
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
    }
  }, [initialEntryId]);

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
      const noteAuthors = new Set<string>();

      for (const note of notes) {
        const ownerUid = note.createdBy || 'unknown';
        noteAuthors.add(ownerUid);
        const ownerName =
          note.createdByName?.trim() ||
          adminNameByUid.get(ownerUid) ||
          'Editor';
        items.push({
          key: `${entry.id}::${note.id}`,
          kind: 'video-note',
          entry,
          note,
          ownerUid,
          ownerName,
        });
      }

      const isDraft = entry.visibility === 'draft';
      const hasDirectClips = (entry.videoTimestamps?.length ?? 0) > 0;
      const draftOwnerUid = entry.updatedBy || entry.createdBy || 'unknown';

      // Include draft profiles (and entries with direct video clips) even when no separate
      // video note file has been saved under that author yet.
      if ((isDraft || hasDirectClips) && !noteAuthors.has(draftOwnerUid)) {
        const ownerName = adminNameByUid.get(draftOwnerUid) || 'Editor';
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
              : entry.subtitle?.trim() || 'Profile timestamps & notes',
            triadSummary: '',
            notes: combinedNotes,
            timestamps: entry.videoTimestamps ?? [],
            createdBy: entry.createdBy || draftOwnerUid,
            createdByName: ownerName,
            updatedBy: draftOwnerUid,
            createdAt: entry.createdAt,
            updatedAt: entry.updatedAt || entry.createdAt,
          },
          ownerUid: draftOwnerUid,
          ownerName,
        });
      }
    }
    return items.sort((a, b) => {
      const timeA = a.note.updatedAt ? Date.parse(a.note.updatedAt) || 0 : 0;
      const timeB = b.note.updatedAt ? Date.parse(b.note.updatedAt) || 0 : 0;
      return timeB - timeA || a.entry.name.localeCompare(b.entry.name);
    });
  }, [entries, adminNameByUid]);

  const workspaceTabs = useMemo<WorkspaceTabMeta[]>(() => {
    const stats = new Map<
      string,
      { label: string; fileCount: number; draftCount: number; clipCount: number }
    >();

    if (currentUserUid) {
      stats.set(currentUserUid, {
        label: currentUserName?.trim() || 'My Workspace',
        fileCount: 0,
        draftCount: 0,
        clipCount: 0,
      });
    }

    for (const editor of editors) {
      if (!editor.uid) continue;
      if (!stats.has(editor.uid)) {
        stats.set(editor.uid, {
          label: editor.displayName?.trim() || 'Editor',
          fileCount: 0,
          draftCount: 0,
          clipCount: 0,
        });
      }
    }

    for (const admin of admins) {
      if (!admin.uid) continue;
      if (!stats.has(admin.uid)) {
        stats.set(admin.uid, {
          label: admin.displayName?.trim() || admin.email?.trim() || 'Editor',
          fileCount: 0,
          draftCount: 0,
          clipCount: 0,
        });
      }
    }

    for (const record of allRecords) {
      const existing = stats.get(record.ownerUid);
      const clipTotal = record.note.timestamps?.length ?? 0;
      const isDraft = record.entry.visibility === 'draft';
      if (existing) {
        existing.fileCount += 1;
        if (isDraft) existing.draftCount += 1;
        existing.clipCount += clipTotal;
      } else {
        stats.set(record.ownerUid, {
          label: record.ownerName,
          fileCount: 1,
          draftCount: isDraft ? 1 : 0,
          clipCount: clipTotal,
        });
      }
    }

    return [...stats.entries()]
      .map(([uid, data]) => ({
        uid,
        label: data.label,
        isSelf: Boolean(currentUserUid && uid === currentUserUid),
        fileCount: data.fileCount,
        draftCount: data.draftCount,
        clipCount: data.clipCount,
      }))
      .sort((a, b) => {
        if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
        if (b.fileCount !== a.fileCount) return b.fileCount - a.fileCount;
        return a.label.localeCompare(b.label);
      });
  }, [allRecords, admins, editors, currentUserUid, currentUserName]);

  useEffect(() => {
    if (selectedWorkspaceUid === 'all') return;
    const exists = workspaceTabs.some((tab) => tab.uid === selectedWorkspaceUid);
    if (!exists) {
      setSelectedWorkspaceUid(workspaceTabs[0]?.uid || 'all');
    }
  }, [workspaceTabs, selectedWorkspaceUid]);

  const workspaceRecords = useMemo(() => {
    if (selectedWorkspaceUid === 'all') return allRecords;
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
    return workspaceRecords.filter((record) => {
      const { entry, note, ownerName, kind } = record;
      if (recordFilter === 'drafts' && entry.visibility !== 'draft') {
        return false;
      }
      if (recordFilter === 'reports' && kind !== 'video-note') {
        return false;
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
  }, [workspaceRecords, recordFilter, selectedSubjectId, searchQuery]);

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

  const activeTallies = useMemo(
    () => (activeRecord ? buildTalliesFromNote(activeRecord.note) : []),
    [activeRecord],
  );

  const totalClipsInWorkspace = useMemo(
    () => workspaceRecords.reduce((sum, item) => sum + (item.note.timestamps?.length ?? 0), 0),
    [workspaceRecords],
  );

  const activeWorkspaceTab = useMemo(
    () => workspaceTabs.find((tab) => tab.uid === selectedWorkspaceUid) ?? null,
    [workspaceTabs, selectedWorkspaceUid],
  );

  const canDeleteRecord = canDeleteWorkspaceRecord(isOwner, currentUserUid, activeRecord);

  function handleSelectWorkspace(uid: string) {
    setSelectedWorkspaceUid(uid);
    setNotice(null);
  }

  function handleExportPdf(record: WorkspaceRecord) {
    try {
      exportVideoReportPdf(buildReportPayload(record));
      setNotice({
        type: 'success',
        text: `Exported PDF report for "${record.note.title.trim() || record.entry.name}" (by ${record.ownerName}).`,
      });
    } catch {
      setNotice({ type: 'error', text: 'Could not export the PDF report. Please try again.' });
    }
  }

  async function handleExportDocx(record: WorkspaceRecord) {
    if (exportingDocx) return;
    setExportingDocx(true);
    setNotice(null);
    try {
      await exportVideoReportDocx(buildReportPayload(record));
      setNotice({
        type: 'success',
        text: `Exported DOCX report for "${record.note.title.trim() || record.entry.name}" (by ${record.ownerName}).`,
      });
    } catch {
      setNotice({ type: 'error', text: 'Could not export the DOCX report. Please try again.' });
    } finally {
      setExportingDocx(false);
    }
  }

  async function handleCopyReportText(record: WorkspaceRecord) {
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
      lines.push('Session Notes:', payload.videoNotes, '');
    }
    if (payload.generalNotes) {
      lines.push('Saved Triad Summary:', payload.generalNotes);
    }
    try {
      await navigator.clipboard.writeText(lines.filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n'));
      setCopiedReportKey(record.key);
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
        text: `Deleted "${deleteTarget.note.title.trim() || getShortVideoLinkLabel(deleteTarget.note.videoUrl) || 'video file'}" from ${deleteTarget.ownerName}'s workspace.`,
      });
      setDeleteTarget(null);
    } catch {
      setNotice({ type: 'error', text: 'Could not delete the video note file. Please try again.' });
    } finally {
      setDeleting(false);
    }
  }

  const activeSafeHref = activeRecord ? getSafeHref(activeRecord.note.videoUrl) : null;

  return (
    <div className="space-y-5 min-w-0">
      {/* Header & Workspace Summary */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="px-5 py-4 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              Per-Admin Isolation · Clips, Timestamps &amp; Reports
            </p>
            <h2 className="mt-1 font-serif text-xl font-medium text-[var(--text-primary)]">
              Admin Video Workspaces
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-2xl">
              Switch between individual admin workspace tabs to inspect, export, or remove each editor&apos;s saved video note files independently.
            </p>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
            <span>{workspaceTabs.length} {workspaceTabs.length === 1 ? 'workspace' : 'workspaces'}</span>
            <span aria-hidden="true">·</span>
            <span>{allRecords.length} saved {allRecords.length === 1 ? 'file' : 'files'}</span>
          </div>
        </div>

        {/* Individual Admin Workspace Tabs */}
        <div
          role="tablist"
          aria-label="Admin video workspaces"
          className="px-3 py-2.5 flex items-center gap-1.5 overflow-x-auto bg-[var(--bg-section)] border-b border-[var(--border-line)]"
        >
          {workspaceTabs.map((tab) => {
            const isSelected = selectedWorkspaceUid === tab.uid;
            return (
              <button
                key={tab.uid}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectWorkspace(tab.uid)}
                className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                <span className="truncate max-w-[160px]">
                  {tab.isSelf ? `${tab.label} (You)` : tab.label}
                </span>
                <span
                  className={`text-[10px] tabular-nums ${
                    isSelected ? 'text-[var(--accent-fg)]/80' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {tab.fileCount}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            role="tab"
            aria-selected={selectedWorkspaceUid === 'all'}
            onClick={() => handleSelectWorkspace('all')}
            className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono border transition-colors cursor-pointer ${
              selectedWorkspaceUid === 'all'
                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <span>All Files</span>
            <span
              className={`text-[10px] tabular-nums ${
                selectedWorkspaceUid === 'all'
                  ? 'text-[var(--accent-fg)]/80'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {allRecords.length}
            </span>
          </button>
        </div>

        {/* Search, Status Filter, Person Filter & Quick File Selector Toolbar */}
        <div className="p-3.5 bg-[var(--bg-surface)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by file type">
              {(
                [
                  { id: 'all', label: 'All Files & Drafts', count: workspaceRecords.length },
                  { id: 'drafts', label: 'Drafts', count: workspaceDraftCount },
                  { id: 'reports', label: 'Saved Video Reports', count: workspaceReportCount },
                ] as Array<{ id: WorkspaceRecordFilter; label: string; count: number }>
              ).map((tab) => {
                const active = recordFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRecordFilter(tab.id)}
                    className={`px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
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

            <div className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              {workspaceRecords.length} {workspaceRecords.length === 1 ? 'file' : 'files'} ·{' '}
              {workspaceDraftCount} {workspaceDraftCount === 1 ? 'draft' : 'drafts'} ·{' '}
              {totalClipsInWorkspace} {totalClipsInWorkspace === 1 ? 'clip' : 'clips'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
            <div className="md:col-span-5 relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search profile, draft, file title, clip, or note..."
                className="w-full h-9 pl-8 pr-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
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

            <div className="md:col-span-4">
              <select
                aria-label="Select saved video note file or draft"
                value={activeRecord?.key ?? ''}
                onChange={(e) => setSelectedFileKey(e.target.value)}
                disabled={filteredRecords.length === 0}
                className="w-full h-9 px-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50 cursor-pointer"
              >
                {filteredRecords.length === 0 ? (
                  <option value="">No matching files or drafts in this workspace</option>
                ) : (
                  filteredRecords.map((record) => {
                    const title =
                      record.note.title.trim() ||
                      getShortVideoLinkLabel(record.note.videoUrl) ||
                      'Untitled file';
                    const count = record.note.timestamps?.length ?? 0;
                    const draftTag = record.entry.visibility === 'draft' ? '[Draft] ' : '';
                    return (
                      <option key={record.key} value={record.key}>
                        {draftTag}
                        {record.entry.name} — {title}
                        {selectedWorkspaceUid === 'all' ? ` (${record.ownerName})` : ''} · {count}{' '}
                        {count === 1 ? 'clip' : 'clips'}
                      </option>
                    );
                  })
                )}
              </select>
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`px-4 py-2.5 text-xs border ${
            notice.type === 'success'
              ? 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-primary)]'
              : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Split Ledger & File Inspector */}
      {filteredRecords.length === 0 ? (
        <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] px-6 py-12 text-center space-y-2">
          <Film className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
          <p className="font-serif text-lg text-[var(--text-primary)]">
            {searchQuery.trim()
              ? 'No matching video files found'
              : `No saved files yet for ${activeWorkspaceTab?.label ?? 'this workspace'}`}
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            {searchQuery.trim()
              ? 'Try clearing your search term or switching to another admin workspace tab.'
              : 'Video note files saved from the Typing Tool will appear inside this admin’s personal workspace tab automatically.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[290px_minmax(0,1fr)] gap-4 items-start min-w-0">
          {/* Left File Ledger */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
            <div className="px-3.5 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--text-muted)]">
                Saved Files ({filteredRecords.length})
              </span>
              {selectedWorkspaceUid !== 'all' && activeWorkspaceTab && (
                <span className="font-mono text-[10px] text-[var(--accent-text)] truncate max-w-[130px]">
                  {activeWorkspaceTab.isSelf ? 'Yours' : activeWorkspaceTab.label}
                </span>
              )}
            </div>
            <div className="divide-y divide-[var(--border-line)] max-h-[560px] overflow-y-auto">
              {filteredRecords.map((record) => {
                const isSelected = activeRecord?.key === record.key;
                const title =
                  record.note.title.trim() ||
                  getShortVideoLinkLabel(record.note.videoUrl) ||
                  'Untitled video note';
                const clipCount = record.note.timestamps?.length ?? 0;
                return (
                  <button
                    key={record.key}
                    type="button"
                    onClick={() => {
                      setSelectedFileKey(record.key);
                      setNotice(null);
                    }}
                    className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-soft)]'
                        : 'hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-serif text-sm font-medium text-[var(--text-primary)] leading-snug break-words min-w-0">
                        {record.entry.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                        {record.entry.visibility === 'draft' && (
                          <span className="px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                            Draft
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                          {clipCount}
                        </span>
                      </div>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">{title}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                      <span className="truncate">
                        {selectedWorkspaceUid === 'all'
                          ? record.ownerName
                          : formatCoreWing(record.entry.core, record.entry.wing)}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {formatDateShort(record.note.updatedAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right File Detail Inspector */}
          {activeRecord && (
            <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
              {/* File Header & Actions */}
              <div className="p-5 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/50 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                      {activeRecord.entry.visibility === 'draft' && (
                        <span className="px-1.5 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                          Draft
                        </span>
                      )}
                      {activeRecord.kind === 'profile-draft' && activeRecord.entry.visibility !== 'draft' && (
                        <span className="px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)]">
                          Profile Clips
                        </span>
                      )}
                      <span>{formatCoreWing(activeRecord.entry.core, activeRecord.entry.wing)}</span>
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
                    </div>
                    <h3 className="font-serif text-xl font-medium text-[var(--text-primary)] leading-snug break-words">
                      {activeRecord.note.title.trim() ||
                        getShortVideoLinkLabel(activeRecord.note.videoUrl) ||
                        `${activeRecord.entry.name} Video Notes`}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Profile:{' '}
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
                    </p>
                  </div>

                  {activeSafeHref && (
                    <a
                      href={activeSafeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      <span>{getShortVideoLinkLabel(activeSafeHref) || 'Open video'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Action Bar: Reports, Open in Tool, Profile, Delete */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportPdf(activeRecord)}
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Export PDF Report
                  </button>
                  <button
                    type="button"
                    disabled={exportingDocx}
                    onClick={() => void handleExportDocx(activeRecord)}
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {exportingDocx ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    Export DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyReportText(activeRecord)}
                    className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedReportKey === activeRecord.key ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                        Copied Text
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Text
                      </>
                    )}
                  </button>
                  {onInspectProfile && (
                    <button
                      type="button"
                      onClick={() => onInspectProfile(activeRecord.entry)}
                      className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      Edit Typing Profile
                    </button>
                  )}
                  {onAnalyzeInTool && (
                    <button
                      type="button"
                      onClick={() => onAnalyzeInTool(activeRecord.entry)}
                      className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      Open in Typing Tool
                    </button>
                  )}
                  {onDeleteVideoNote && canDeleteRecord && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(activeRecord)}
                      className="h-8 ml-auto inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:bg-[var(--danger-hover-bg)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete file
                    </button>
                  )}
                </div>
              </div>

              {/* Inspector Body */}
              <div className="p-5 space-y-6">
                {/* Triad Tag Tally Summary */}
                {activeTallies.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      Triad Tag Tallies ({activeTallies.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {activeTallies.map((tally) => (
                        <span
                          key={tally.tag}
                          className="inline-flex items-center gap-2 px-2.5 py-1 text-xs font-mono border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)]"
                        >
                          <span>{tally.tag}</span>
                          <span className="text-[var(--accent-text)] font-medium tabular-nums">
                            {tally.totalCount}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Timestamped Clips Ledger */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      Timestamped Clips &amp; Reasoning ({activeRecord.note.timestamps?.length ?? 0})
                    </h4>
                  </div>

                  {(activeRecord.note.timestamps?.length ?? 0) === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] italic py-3 border-y border-[var(--border-line)]">
                      No timestamped clips saved in this file yet.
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
                            className="py-3.5 grid grid-cols-1 sm:grid-cols-[76px_minmax(0,1fr)] gap-2 sm:gap-4"
                          >
                            <div>
                              {jumpUrl ? (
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
                                  Tags: {clip.triadPoints.join('  ·  ')}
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

                {/* Session Video Notes */}
                {activeRecord.note.notes.trim() && (
                  <div className="space-y-2">
                    <h4 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      Session Notes
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap break-words bg-[var(--bg-section)] border border-[var(--border-line)] p-3.5">
                      {activeRecord.note.notes.trim()}
                    </p>
                  </div>
                )}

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
          )}
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this video note file?"
          description={`"${deleteTarget.note.title.trim() || getShortVideoLinkLabel(deleteTarget.note.videoUrl) || 'Untitled file'}" by ${deleteTarget.ownerName} on ${deleteTarget.entry.name}'s profile will be permanently deleted.`}
          confirmLabel="Delete file"
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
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
