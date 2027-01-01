import { Archive, ArchiveRestore, ExternalLink, ImageDown, Loader2, Lock, Pencil, Play, Sliders, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { findTritypeProfile, getOrderedTritypeBreakdown } from '../lib/tritypes';
import {
  VERIFICATION_STATUS_META,
  formatCoreWing,
  formatEntrySummary,
  formatTrifix,
  getSafeHref,
  resolveEntryVerificationStatus,
} from '../lib/validation';
import type { EnneagramEntry } from '../types/enneagram';
import { PortraitImage } from './PortraitImage';

interface EntryTableViewProps {
  entries: EnneagramEntry[];
  canEdit: boolean;
  allowCardDownload?: boolean;
  selectedIds: Set<string>;
  exportingCardId?: string | null;
  onToggleSelect: (id: string) => void;
  onToggleSelectMany: (ids: string[], checked: boolean) => void;
  onOpen: (entry: EnneagramEntry) => void;
  onAnalyzeInTool?: (entry: EnneagramEntry) => void;
  onExportCard: (entry: EnneagramEntry) => void;
  onEdit: (entry: EnneagramEntry) => void;
  onToggleArchive: (entry: EnneagramEntry) => void;
  onDelete: (entry: EnneagramEntry) => void;
}

export function EntryTableView({
  entries,
  canEdit,
  allowCardDownload = true,
  selectedIds,
  exportingCardId = null,
  onToggleSelect,
  onToggleSelectMany,
  onOpen,
  onAnalyzeInTool,
  onExportCard,
  onEdit,
  onToggleArchive,
  onDelete,
}: EntryTableViewProps) {
  const selectAllRef = useRef<HTMLInputElement>(null);
  const entryIds = entries.map((e) => e.id);
  const selectedInViewCount = entryIds.filter((id) => selectedIds.has(id)).length;
  const allSelected = entries.length > 0 && selectedInViewCount === entries.length;
  const someSelected = selectedInViewCount > 0 && !allSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-line)]">
      {/* Compact stacked archival cards on mobile (< sm) */}
      <div className="sm:hidden divide-y divide-[var(--border-line)]">
        {entries.map((entry) => {
          const coreWing = formatCoreWing(entry.core, entry.wing);
          const trifixDisplay = formatTrifix(entry.trifix, entry.trifixWings);
          const isArchived = entry.visibility === 'archived';
          const isSelected = selectedIds.has(entry.id);
          const prof = findTritypeProfile(entry.trifix);
          const resolvedVerification = resolveEntryVerificationStatus(entry);
          const epistemicShort = VERIFICATION_STATUS_META[resolvedVerification].shortLabel;
          return (
            <div
              key={entry.id}
              className={`p-3 flex flex-col gap-2.5 ${isSelected ? 'bg-[var(--accent-soft)]' : ''}`}
            >
              <div className="flex items-start gap-3 min-w-0">
                {canEdit && (
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(entry.id)}
                    aria-label={`Select ${entry.name}`}
                    className="accent-[var(--accent)] w-4 h-4 mt-2.5 shrink-0 cursor-pointer"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onOpen(entry)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <div className="w-11 h-11 shrink-0 overflow-hidden border border-[var(--border-line)]">
                    <PortraitImage
                      src={entry.imageUrl}
                      name={entry.name}
                      aspectClass="aspect-square"
                      compact
                      fallbackSrc={
                        entry.visibility === 'published'
                          ? `/api/entries/${encodeURIComponent(entry.id)}/portrait`
                          : undefined
                      }
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-[15px] font-semibold text-[var(--text-primary)] leading-snug break-words">
                      {entry.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--accent-text)] tabular-nums break-words">
                      {formatEntrySummary(entry)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-snug break-words">
                      {prof ? `${prof.title} · ` : ''}{entry.category} · {epistemicShort}
                      {entry.visibility === 'draft' ? ' · Admin Only' : ''}
                      {isArchived ? ' · Archived' : ''}
                      {!canEdit && entry.videoRestricted
                        ? ' · Admin-only video'
                        : canEdit && entry.videoVisibility === 'admin_only' && entry.typingVideoUrl.trim()
                          ? ' · Video: Admin Only'
                          : ''}
                    </p>
                  </div>
                </button>
              </div>
              {(canEdit || allowCardDownload) && (
                <div className="flex items-center justify-end gap-1 pt-1.5 border-t border-[var(--border-line)]/60">
                  <button
                    type="button"
                    onClick={() => onExportCard(entry)}
                    disabled={exportingCardId === entry.id}
                    aria-label={`Download ${entry.name} card image`}
                    className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer disabled:opacity-60"
                  >
                    {exportingCardId === entry.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageDown className="w-3.5 h-3.5" />}
                  </button>
                  {canEdit && (
                    <>
                      {onAnalyzeInTool && (
                        <button
                          type="button"
                          onClick={() => onAnalyzeInTool(entry)}
                          aria-label={`Analyze ${entry.name} in tool`}
                          className="p-1.5 text-[var(--accent-text)] cursor-pointer"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(entry)}
                        aria-label={`Edit ${entry.name}`}
                        className="p-1.5 text-[var(--text-secondary)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleArchive(entry)}
                        aria-label={isArchived ? `Restore ${entry.name}` : `Archive ${entry.name}`}
                        className="p-1.5 text-[var(--text-secondary)] cursor-pointer"
                      >
                        {isArchived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(entry)}
                        aria-label={`Delete ${entry.name}`}
                        className="p-1.5 text-[var(--text-muted)] hover:text-[var(--danger-text)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Archival table on sm+ with horizontal scroll fallback */}
      <div className="hidden sm:block overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[700px]">
        <thead>
          <tr className="border-b border-[var(--border-line)] bg-[var(--bg-bar)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {canEdit && (
              <th className="py-3 pl-4 pr-2 w-10">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => onToggleSelectMany(entryIds, e.target.checked)}
                  aria-label="Select all profiles on this page"
                  className="accent-[var(--accent)] w-4 h-4 cursor-pointer align-middle"
                />
              </th>
            )}
            <th className="py-3 px-4 font-medium">Name</th>
            <th className="py-3 px-4 font-medium">Type</th>
            <th className="py-3 px-4 font-medium">Type Pattern</th>
            <th className="py-3 px-4 font-medium">Instinct Order</th>
            <th className="py-3 px-4 font-medium">Category</th>
            <th className="py-3 px-4 font-medium">Video</th>
            {(canEdit || allowCardDownload) && (
              <th className="py-3 px-4 font-medium text-right">
                {canEdit ? 'Actions' : 'Card'}
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-line)] text-sm">
          {entries.map((entry) => {
            const coreWing = formatCoreWing(entry.core, entry.wing);
            const videoNotes = entry.videoNotes ?? [];
            const primaryVideoUrl = videoNotes[0]?.videoUrl || entry.typingVideoUrl;
            const videoHref = getSafeHref(primaryVideoUrl);
            const videoCount = videoNotes.length > 0 ? videoNotes.length : videoHref ? 1 : 0;
            const isVideoRestricted = Boolean(!canEdit && entry.videoRestricted && !videoHref);
            const hasAdminOnlyVideo = Boolean(
              canEdit &&
                (entry.videoVisibility === 'admin_only' ||
                  videoNotes.some((n) => n.visibility === 'admin_only')),
            );
            const isArchived = entry.visibility === 'archived';
            const isSelected = selectedIds.has(entry.id);

            return (
              <tr
                key={entry.id}
                className={`transition-colors ${
                  isSelected
                    ? 'bg-[var(--accent-soft)]'
                    : 'hover:bg-[var(--bg-hover)]/55'
                }`}
              >
                {canEdit && (
                  <td className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(entry.id)}
                      aria-label={`Select ${entry.name}`}
                      className="accent-[var(--accent)] w-4 h-4 cursor-pointer align-middle"
                    />
                  </td>
                )}
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => onOpen(entry)}
                    className="flex items-center gap-3 text-left group cursor-pointer"
                  >
                    <div className="w-9 h-9 shrink-0 overflow-hidden border border-[var(--border-line)]">
                      <PortraitImage
                        src={entry.imageUrl}
                        name={entry.name}
                        aspectClass="aspect-square"
                        compact
                        fallbackSrc={
                          entry.visibility === 'published'
                            ? `/api/entries/${encodeURIComponent(entry.id)}/portrait`
                            : undefined
                        }
                      />
                    </div>
                    <div className="min-w-0 max-w-[240px]">
                      <p className="font-serif text-[15px] font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors leading-snug whitespace-normal">
                        {entry.name}
                      </p>
                      {entry.subtitle && (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)] leading-snug whitespace-normal">
                          {entry.subtitle}
                        </p>
                      )}
                    </div>
                  </button>
                </td>
                <td className="py-3 px-4 font-mono text-[13px] font-medium text-[var(--accent-text)] tabular-nums whitespace-nowrap">
                  {coreWing}
                </td>
                <td
                  className="py-3 px-4 font-mono text-[13px] text-[var(--text-primary)] tabular-nums whitespace-nowrap"
                  title={(() => {
                    const prof = findTritypeProfile(entry.trifix);
                    const ord = getOrderedTritypeBreakdown(entry.trifix);
                    return prof
                      ? `${prof.title}\n${ord?.formula ?? prof.giftIssueFormula}\nVirtue: ${prof.giftSummary}\nFixation: ${prof.issueSummary}`
                      : undefined;
                  })()}
                >
                  <div>
                    {formatTrifix(entry.trifix, entry.trifixWings) || (
                      <span className="text-[var(--text-muted)]">Core only</span>
                    )}
                  </div>
                  {(() => {
                    const prof = findTritypeProfile(entry.trifix);
                    return prof ? (
                      <div className="mt-0.5 font-sans text-[11px] text-[var(--text-muted)] leading-snug max-w-[220px] whitespace-normal">
                        {prof.title}
                      </div>
                    ) : null;
                  })()}
                </td>
                <td className="py-3 px-4 font-mono text-[13px] text-[var(--text-primary)] whitespace-nowrap">
                  <div>{entry.instincts}</div>
                </td>
                <td className="py-3 px-4 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                  <div>{entry.category}</div>
                  {(() => {
                    const resolved = resolveEntryVerificationStatus(entry);
                    const meta = VERIFICATION_STATUS_META[resolved];
                    const shortLabel = meta.shortLabel;
                    return (
                      <div
                        className={`mt-0.5 font-mono text-[10px] uppercase tracking-wider ${
                          resolved === 'verified'
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                        title={`${meta.label} — ${meta.sublabel}`}
                      >
                        {shortLabel}
                      </div>
                    );
                  })()}
                  {entry.visibility === 'draft' && (
                    <span className="mt-0.5 inline-block font-mono text-[var(--draft-text)]">Draft</span>
                  )}
                  {isArchived && (
                    <span className="mt-0.5 inline-block font-mono text-[var(--text-muted)]">Archived</span>
                  )}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  {videoHref ? (
                    <div className="inline-flex items-center gap-1.5">
                      <a
                        href={videoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline"
                      >
                        <Play className="w-3 h-3" />
                        {videoCount > 1 ? `Watch (${videoCount})` : 'Watch'}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {hasAdminOnlyVideo && (
                        <span
                          title="Contains admin-only video link or note"
                          className="inline-flex items-center gap-0.5 px-1 py-0.2 border border-[var(--border-line)] font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]"
                        >
                          <Lock className="w-2.5 h-2.5" />
                          ADMIN ONLY
                        </span>
                      )}
                    </div>
                  ) : isVideoRestricted ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      <Lock className="w-3 h-3" />
                      Admin-only video
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">—</span>
                  )}
                </td>
                {(canEdit || allowCardDownload) && (
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {(canEdit || allowCardDownload) && (
                        <button
                          type="button"
                          onClick={() => onExportCard(entry)}
                          disabled={exportingCardId === entry.id}
                          aria-label={`Download ${entry.name} card image`}
                          title="Download card image"
                          className="p-1.5 rounded-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent-text)] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          {exportingCardId === entry.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ImageDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    {canEdit && (
                      <>
                        {onAnalyzeInTool && (
                          <button
                            type="button"
                            onClick={() => onAnalyzeInTool(entry)}
                            aria-label={`Analyze ${entry.name} in tool`}
                            title="Analyze in Tool"
                            className="p-1.5 rounded-xs text-[var(--accent-text)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEdit(entry)}
                          aria-label={`Edit ${entry.name}`}
                          title="Edit"
                          className="p-1.5 rounded-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleArchive(entry)}
                          aria-label={
                            isArchived ? `Restore ${entry.name}` : `Archive ${entry.name}`
                          }
                          title={isArchived ? 'Restore' : 'Archive'}
                          className="p-1.5 rounded-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                        >
                          {isArchived ? (
                            <ArchiveRestore className="w-3.5 h-3.5" />
                          ) : (
                            <Archive className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(entry)}
                          aria-label={`Delete ${entry.name}`}
                          title="Delete"
                          className="p-1.5 rounded-xs text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}
