import { ArrowRight, Clock, FileText, Globe, Lock, Plus, Video, VideoOff, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { parseObservationTallySummary } from '../data/typingToolData';
import { formatWingsOfMovementLines } from '../lib/movementTheory';
import {
  CATEGORIES,
  CORE_TYPES,
  FIELD_LIMITS,
  INSTINCTS,
  TRIFIX_REGEX,
  formatCoreWing,
  formatTrifix,
  getSafeHref,
  getSafeImageSrc,
  getShortVideoLinkLabel,
  getValidWingsForCore,
} from '../lib/validation';
import type {
  ContentVisibility,
  CoreType,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryCategory,
  InstinctStacking,
  VideoNoteFile,
  WingType,
} from '../types/enneagram';

export interface AdminRosterItem {
  uid: string;
  label: string;
  photoURL: string;
  role: 'owner' | 'admin';
  isSelf: boolean;
  fileCount: number;
  publicCount: number;
  draftCount: number;
  localCount: number;
  clipCount: number;
  latestUpdatedMs: number;
  latestFileTitle: string;
  latestSubjectName: string;
  syncStatus: 'db' | 'local' | 'mixed' | 'none';
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'AD';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(parsed));
}

export function getTypingScopeInfo(entry: EnneagramEntry): {
  scopeTag: string;
  summary: string;
} {
  const coreWing = formatCoreWing(entry.core, entry.wing);
  const hasWing = Boolean(entry.wing);
  const hasTrifix = Boolean(entry.trifix?.trim());
  const hasInstincts = Boolean(entry.instincts?.trim());

  if (hasTrifix) {
    const trifixFormatted = formatTrifix(entry.trifix, entry.trifixWings);
    return {
      scopeTag: 'Full tritype',
      summary: [coreWing, trifixFormatted, hasInstincts ? entry.instincts : '']
        .filter(Boolean)
        .join(' · '),
    };
  }
  if (hasWing && hasInstincts) {
    return {
      scopeTag: 'Type + wing · instincts',
      summary: `${coreWing} · ${entry.instincts}`,
    };
  }
  if (hasWing) {
    return {
      scopeTag: 'Type + wing',
      summary: coreWing,
    };
  }
  if (hasInstincts) {
    return {
      scopeTag: 'Instincts',
      summary: `${coreWing} · ${entry.instincts}`,
    };
  }
  return {
    scopeTag: 'Core only',
    summary: `Type ${entry.core}`,
  };
}

export function AdminAvatar({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const safeSrc = !failed ? getSafeImageSrc(src ?? '') : null;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeClass =
    size === 'lg'
      ? 'w-14 h-14 text-lg'
      : size === 'sm'
        ? 'w-9 h-9 text-xs'
        : 'w-12 h-12 text-base';

  if (safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={name}
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 object-cover border border-[var(--border-line)] bg-[var(--bg-section)]`}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} shrink-0 border border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--accent-text)] font-serif font-medium flex items-center justify-center select-none tracking-wide`}
    >
      {getInitials(name)}
    </div>
  );
}

interface AdminProfileCardProps {
  admin: AdminRosterItem;
  onOpen: (uid: string) => void;
}

export function AdminProfileCard({ admin, onOpen }: AdminProfileCardProps) {
  const roleLabel = admin.role === 'owner' ? 'Owner · Lead Editor' : 'Admin · Editor';
  const lastActive =
    admin.latestUpdatedMs > 0 ? formatShortDate(new Date(admin.latestUpdatedMs).toISOString()) : null;

  const syncLabel =
    admin.syncStatus === 'mixed'
      ? 'DB + Local'
      : admin.syncStatus === 'local'
        ? 'Local only'
        : 'DB synced';

  const latestLabel =
    admin.fileCount === 0
      ? 'No saved reviews yet'
      : admin.latestFileTitle &&
          admin.latestFileTitle.toLowerCase() !== admin.latestSubjectName.toLowerCase()
        ? `${admin.latestSubjectName} — ${admin.latestFileTitle}`
        : admin.latestSubjectName;

  const ledgerSummary =
    admin.fileCount === 0
      ? 'Active drafts: 0 · Ready for first review'
      : [
          `${admin.fileCount} ${admin.fileCount === 1 ? 'review' : 'reviews'}`,
          `${admin.publicCount} public / ${admin.draftCount} draft`,
          admin.localCount > 0 ? `${admin.localCount} local` : '',
          admin.clipCount > 0
            ? `${admin.clipCount} ${admin.clipCount === 1 ? 'clip' : 'clips'}`
            : '',
        ]
          .filter(Boolean)
          .join(' · ');

  return (
    <button
      type="button"
      onClick={() => onOpen(admin.uid)}
      className="group text-left w-full border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--accent)] transition-colors p-5 flex flex-col gap-3.5 cursor-pointer min-w-0"
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <AdminAvatar src={admin.photoURL} name={admin.label} size="lg" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] truncate">
                {roleLabel}
              </span>
              {admin.isSelf && (
                <span className="shrink-0 font-mono text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                  You
                </span>
              )}
            </div>
            <span
              className={`shrink-0 font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border ${
                admin.syncStatus === 'local' || admin.syncStatus === 'mixed'
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-muted)]'
              }`}
            >
              {syncLabel}
            </span>
          </div>
          <h3 className="font-serif text-xl font-medium text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent-text)] transition-colors truncate">
            {admin.label}
          </h3>
          <p className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums truncate">
            {lastActive ? `Last active ${lastActive}` : 'Last active — · Ready'}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-[var(--border-line)] space-y-1.5 text-xs">
        <div className="flex items-baseline justify-between gap-2 min-w-0">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] shrink-0">
            Latest
          </span>
          <span className="text-[var(--text-primary)] font-medium truncate text-right" title={latestLabel}>
            {latestLabel}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2 min-w-0">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] shrink-0">
            Ledger
          </span>
          <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums truncate text-right">
            {ledgerSummary}
          </span>
        </div>
      </div>

      <div className="mt-auto pt-2 border-t border-dashed border-[var(--border-line)] flex items-center justify-between gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-text)]">
        <span>Open Desk</span>
        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

interface AssignedProfileCardProps {
  entry: EnneagramEntry;
  noteCount: number;
  clipCount: number;
  onOpenInTool: (entry: EnneagramEntry) => void;
  onInspectReports: (entry: EnneagramEntry) => void;
}

export function AssignedProfileCard({
  entry,
  noteCount,
  clipCount,
  onOpenInTool,
  onInspectReports,
}: AssignedProfileCardProps) {
  const scope = getTypingScopeInfo(entry);
  const isDraft = entry.visibility === 'draft';
  const isPublic = entry.visibility === 'published';

  return (
    <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--accent)] transition-colors flex flex-col min-w-0 group">
      <button
        type="button"
        onClick={() => onOpenInTool(entry)}
        className="p-4 text-left flex-1 flex flex-col gap-2.5 cursor-pointer min-w-0"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider border ${
                isPublic
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-secondary)]'
              }`}
            >
              {isPublic ? <Globe className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
              {isPublic ? 'Public' : isDraft ? 'Draft' : 'Admin Only'}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] truncate">
              {entry.category}
            </span>
          </div>
          <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            {formatShortDate(entry.updatedAt || entry.createdAt)}
          </span>
        </div>

        <div className="min-w-0">
          <h3 className="font-serif text-lg font-medium text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent-text)] transition-colors break-words">
            {entry.name}
          </h3>
          {entry.subtitle?.trim() && (
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
              {entry.subtitle.trim()}
            </p>
          )}
        </div>

        <div className="mt-auto pt-2.5 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {scope.scopeTag}
            </span>
            <span className="block font-mono text-xs font-medium text-[var(--accent-text)] tabular-nums truncate">
              {scope.summary}
            </span>
          </div>

          <div className="text-right shrink-0">
            <span className="block font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Timestamp Reviews
            </span>
            <span className="block font-mono text-xs text-[var(--text-primary)] tabular-nums">
              {noteCount} {noteCount === 1 ? 'review' : 'reviews'}
              {clipCount > 0 ? ` · ${clipCount} ${clipCount === 1 ? 'clip' : 'clips'}` : ''}
            </span>
          </div>
        </div>
      </button>

      <div className="px-4 py-2 border-t border-[var(--border-line)] bg-[var(--bg-section)]/60 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onInspectReports(entry)}
          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <FileText className="w-3 h-3" />
          Inspect reviews
        </button>

        <button
          type="button"
          onClick={() => onOpenInTool(entry)}
          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] hover:underline transition-colors cursor-pointer"
        >
          Open in Tool
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

export interface ReportReviewCardProps {
  recordKey: string;
  entry: EnneagramEntry;
  note: VideoNoteFile;
  ownerName: string;
  visibility: ContentVisibility;
  isDirectClips: boolean;
  isLocalUnsaved?: boolean;
  clipTallies: Array<{ tag: string; count: number }>;
  onInspect: (recordKey: string) => void;
  onOpenInTool: (entry: EnneagramEntry, noteId: string) => void;
}

export function ReportReviewCard({
  recordKey,
  entry,
  note,
  ownerName,
  visibility,
  isDirectClips,
  isLocalUnsaved = false,
  clipTallies,
  onInspect,
  onOpenInTool,
}: ReportReviewCardProps) {
  const scope = getTypingScopeInfo(entry);
  const isDraftEntry = entry.visibility === 'draft';
  const isPublic = visibility === 'public';
  const safeVideoHref = getSafeHref(note.videoUrl);
  const videoLabel = safeVideoHref ? getShortVideoLinkLabel(safeVideoHref) || 'YouTube' : null;
  const clipCount = note.timestamps?.length ?? 0;
  const womLines = formatWingsOfMovementLines(entry.wingsOfMovement);
  const fixationStepsText = (entry.fixationSteps ?? '').trim();
  const expandedInstinctsText = (entry.expandedInstincts ?? '').trim();
  const obsSummary = parseObservationTallySummary(note.triadSummary);

  // Merge non-zero observation tally badges and top clip triad tags cleanly without zero noise
  const tallyBadges: Array<{ key: string; label: string; count: number; accent: boolean }> = [
    ...obsSummary.topBadges.slice(0, 4).map((item, idx) => ({
      key: `obs-${item.section}-${item.label}-${idx}`,
      label: item.label,
      count: item.count,
      accent: true,
    })),
    ...clipTallies.slice(0, Math.max(0, 5 - obsSummary.topBadges.slice(0, 4).length)).map((item) => ({
      key: `tag-${item.tag}`,
      label: item.tag,
      count: item.count,
      accent: false,
    })),
  ];

  // Prioritize the latest clip with a reasoning note, then the latest clip, then general review notes
  const clips = note.timestamps ?? [];
  const prioritizedClip =
    [...clips].reverse().find((c) => c.note?.trim()) ??
    clips[clips.length - 1] ??
    null;
  const previewText =
    prioritizedClip?.note?.trim() ||
    prioritizedClip?.label?.trim() ||
    note.notes?.trim() ||
    '';

  const reportTitle = note.title.trim();
  const showDistinctTitle =
    reportTitle.length > 0 &&
    reportTitle.toLowerCase() !== entry.name.trim().toLowerCase();

  return (
    <article className="border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--accent)] transition-colors flex flex-col min-w-0 group">
      <div className="p-4 flex-1 flex flex-col gap-3 min-w-0">
        {/* Top Row: Visibility + Video Source + Date */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider border ${
                isPublic
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-secondary)]'
              }`}
            >
              {isPublic ? <Globe className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
              {isPublic ? 'Public' : isDraftEntry ? 'Draft' : 'Admin Only'}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider border ${
                safeVideoHref
                  ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'border-[var(--border-line)] bg-[var(--bg-section)]/60 text-[var(--text-muted)]'
              }`}
              title={videoLabel ?? 'No video attached'}
            >
              {safeVideoHref ? (
                <Video className="w-2.5 h-2.5 text-[var(--accent-text)]" />
              ) : (
                <VideoOff className="w-2.5 h-2.5" />
              )}
              {safeVideoHref ? videoLabel : 'No video'}
            </span>
          </div>
          <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            {formatShortDate(note.updatedAt || note.createdAt || entry.updatedAt)}
          </span>
        </div>

        {/* Subject + Report Title + Author + Clip Count */}
        <div className="min-w-0 space-y-0.5">
          <button
            type="button"
            onClick={() => onInspect(recordKey)}
            className="text-left w-full cursor-pointer"
          >
            <h3 className="font-serif text-lg font-medium text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent-text)] transition-colors break-words">
              {entry.name}
            </h3>
          </button>
          {showDistinctTitle && (
            <p className="text-xs font-medium text-[var(--text-secondary)] truncate" title={reportTitle}>
              {reportTitle}
            </p>
          )}
          <p className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums flex flex-wrap items-center gap-x-1.5">
            <span>by {ownerName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
              <Clock className="w-2.5 h-2.5" />
              {clipCount} {clipCount === 1 ? 'clip' : 'clips'}
            </span>
            {isLocalUnsaved ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--accent-text)]">Local only</span>
              </>
            ) : (
              <>
                <span aria-hidden="true">·</span>
                <span>DB synced</span>
                {isDirectClips && !isDraftEntry && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Direct clips</span>
                  </>
                )}
              </>
            )}
          </p>
        </div>

        {/* Type Analysis Summary */}
        <div className="pt-2.5 border-t border-[var(--border-line)] space-y-2 text-[11px]">
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0">
              <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Final Result · {scope.scopeTag}
              </span>
              <span className="block font-mono text-xs font-medium text-[var(--accent-text)] tabular-nums truncate">
                {scope.summary}
              </span>
            </div>
            <div className="min-w-0">
              <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Instincts &amp; Stacking
              </span>
              <span className="block font-mono text-xs text-[var(--text-primary)] tabular-nums truncate">
                {(entry.instincts || '—').toUpperCase()}
                {expandedInstinctsText ? ` · ${expandedInstinctsText}` : ''}
              </span>
            </div>
          </div>

          {(womLines.length > 0 || fixationStepsText) && (
            <div className="space-y-1 pt-1.5 border-t border-dashed border-[var(--border-line)]">
              {womLines.length > 0 && (
                <p className="font-mono text-[10.5px] text-[var(--text-secondary)] truncate" title={womLines.join(' · ')}>
                  <span className="text-[var(--text-muted)] uppercase text-[9px] tracking-wider mr-1.5">
                    WoM
                  </span>
                  {womLines.join(' · ')}
                </p>
              )}
              {fixationStepsText && (
                <p className="font-mono text-[10.5px] text-[var(--text-secondary)] truncate" title={fixationStepsText}>
                  <span className="text-[var(--text-muted)] uppercase text-[9px] tracking-wider mr-1.5">
                    Steps
                  </span>
                  {fixationStepsText}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Compact Observation Tally Badges (omits zero/empty noise) */}
        {tallyBadges.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            {tallyBadges.map((badge) => (
              <span
                key={badge.key}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums border ${
                  badge.accent
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)]'
                }`}
              >
                <span className="truncate max-w-[110px]">{badge.label}</span>
                <span className="font-medium">×{badge.count}</span>
              </span>
            ))}
          </div>
        )}

        {/* 1-2 line preview of latest or highest-priority timestamped note */}
        {previewText && (
          <p className="mt-auto pt-2 border-t border-[var(--border-line)] text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2 break-words">
            {prioritizedClip?.time && (
              <span className="font-mono text-[10.5px] text-[var(--accent-text)] tabular-nums mr-1.5">
                [{prioritizedClip.time}]
              </span>
            )}
            {previewText}
          </p>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-2 border-t border-[var(--border-line)] bg-[var(--bg-section)]/60 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onInspect(recordKey)}
          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <FileText className="w-3 h-3" />
          Inspect review
        </button>

        <button
          type="button"
          onClick={() => onOpenInTool(entry, note.id)}
          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] hover:underline transition-colors cursor-pointer"
        >
          Open in Tool
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </article>
  );
}

type NewProfileScopeOption = 'core_only' | 'type_wing' | 'full_tritype';

interface CreateAdminProfileModalProps {
  isOpen: boolean;
  admins: AdminRosterItem[];
  defaultAdminUid: string;
  onClose: () => void;
  onCreate: (input: EnneagramEntryInput, assignedAdminUid: string) => Promise<void>;
}

export function CreateAdminProfileModal({
  isOpen,
  admins,
  defaultAdminUid,
  onClose,
  onCreate,
}: CreateAdminProfileModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<EntryCategory>('Public Figure');
  const [scope, setScope] = useState<NewProfileScopeOption>('core_only');
  const [core, setCore] = useState<CoreType>('9');
  const [wing, setWing] = useState<WingType>('');
  const [trifix, setTrifix] = useState('');
  const [instincts, setInstincts] = useState<InstinctStacking>('sp/so');
  const [assignedAdminUid, setAssignedAdminUid] = useState(defaultAdminUid);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setCategory('Public Figure');
    setScope('core_only');
    setCore('9');
    setWing('');
    setTrifix('');
    setInstincts('sp/so');
    setAssignedAdminUid(defaultAdminUid || admins[0]?.uid || '');
    setError(null);
    setSubmitting(false);
  }, [isOpen, defaultAdminUid, admins]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const validWings = getValidWingsForCore(core);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter the person’s name.');
      return;
    }

    const trimmedTrifix = scope === 'full_tritype' ? trifix.trim() : '';
    if (scope === 'full_tritype' && trimmedTrifix && !TRIFIX_REGEX.test(trimmedTrifix)) {
      setError('Enter one digit each from Heart (2/3/4), Head (5/6/7), and Gut (8/9/1).');
      return;
    }

    setError(null);
    setSubmitting(true);

    const payload: EnneagramEntryInput = {
      name: trimmedName,
      subtitle: '',
      category,
      imageUrl: '',
      core,
      wing: scope === 'core_only' ? '' : wing,
      trifix: trimmedTrifix,
      trifixWings: '',
      instincts,
      expandedInstincts: '',
      wingsOfMovement: '',
      fixationSteps: '',
      typingVideoUrl: '',
      videoTimestamps: [],
      videoVisibility: 'admin_only',
      coreEvidence: '',
      trifixEvidence: '',
      subtypeNotes: '',
      sourceCredit: '',
      notes: '',
      visibility: 'draft',
      verificationStatus: '',
    };

    try {
      await onCreate(payload, assignedAdminUid);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-admin-profile-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              New Draft Profile
            </p>
            <h2
              id="create-admin-profile-title"
              className="font-serif text-xl font-medium text-[var(--text-primary)] leading-snug"
            >
              Create New Profile
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close create profile modal"
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="new-admin-profile-name"
              className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]"
            >
              Person&apos;s Name *
            </label>
            <input
              id="new-admin-profile-name"
              type="text"
              autoFocus
              maxLength={FIELD_LIMITS.nameMax}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Björk, Marcus Aurelius..."
              className="w-full h-10 px-3 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="new-admin-profile-category"
                className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]"
              >
                Category
              </label>
              <select
                id="new-admin-profile-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EntryCategory)}
                className="w-full h-10 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="new-admin-profile-owner"
                className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]"
              >
                Assigned Admin
              </label>
              <select
                id="new-admin-profile-owner"
                value={assignedAdminUid}
                onChange={(e) => setAssignedAdminUid(e.target.value)}
                className="w-full h-10 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                {admins.map((admin) => (
                  <option key={admin.uid} value={admin.uid}>
                    {admin.isSelf ? `${admin.label} (You)` : admin.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-[var(--border-line)]">
            <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Starting Typing Scope (optional)
            </span>
            <div className="grid grid-cols-3 border border-[var(--border-line)] bg-[var(--bg-section)] p-0.5">
              {(
                [
                  { id: 'core_only', label: 'Core only' },
                  { id: 'type_wing', label: 'Type + wing' },
                  { id: 'full_tritype', label: 'Full tritype' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScope(opt.id)}
                  className={`py-1.5 text-[11px] font-mono transition-colors cursor-pointer ${
                    scope === opt.id
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-strong)] font-medium'
                      : 'border border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="space-y-1">
                <label
                  htmlFor="new-admin-profile-core"
                  className="block text-[11px] text-[var(--text-muted)]"
                >
                  Core Type
                </label>
                <select
                  id="new-admin-profile-core"
                  value={core}
                  onChange={(e) => {
                    const nextCore = e.target.value as CoreType;
                    setCore(nextCore);
                    setWing('');
                  }}
                  className="w-full h-9 px-2 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  {CORE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      Type {t}
                    </option>
                  ))}
                </select>
              </div>

              {scope !== 'core_only' && (
                <div className="space-y-1">
                  <label
                    htmlFor="new-admin-profile-wing"
                    className="block text-[11px] text-[var(--text-muted)]"
                  >
                    Wing
                  </label>
                  <select
                    id="new-admin-profile-wing"
                    value={wing}
                    onChange={(e) => setWing(e.target.value as WingType)}
                    className="w-full h-9 px-2 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                  >
                    <option value="">None</option>
                    {validWings.map((w) => (
                      <option key={w} value={w}>
                        {core}w{w}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {scope === 'full_tritype' && (
                <div className="space-y-1">
                  <label
                    htmlFor="new-admin-profile-trifix"
                    className="block text-[11px] text-[var(--text-muted)]"
                  >
                    Trifix
                  </label>
                  <input
                    id="new-admin-profile-trifix"
                    type="text"
                    maxLength={3}
                    value={trifix}
                    onChange={(e) => setTrifix(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    placeholder="e.g. 972"
                    className="w-full h-9 px-2.5 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none tabular-nums"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="new-admin-profile-instincts"
                  className="block text-[11px] text-[var(--text-muted)]"
                >
                  Instincts
                </label>
                <select
                  id="new-admin-profile-instincts"
                  value={instincts}
                  onChange={(e) => setInstincts(e.target.value as InstinctStacking)}
                  className="w-full h-9 px-2 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  {INSTINCTS.map((inst) => (
                    <option key={inst} value={inst}>
                      {inst}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            New profiles are saved as private <span className="font-mono text-[var(--text-secondary)]">Draft</span> entries with <span className="font-mono text-[var(--text-secondary)]">Admin Only</span> video visibility, then opened directly in the Typing Tool.
          </p>

          {error && (
            <p
              role="alert"
              className="px-3 py-2 text-xs border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]"
            >
              {error}
            </p>
          )}

          <div className="pt-2 border-t border-[var(--border-line)] flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-9 px-3.5 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 inline-flex items-center gap-1.5 px-4 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {submitting ? 'Creating...' : 'Create & Open in Tool'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
