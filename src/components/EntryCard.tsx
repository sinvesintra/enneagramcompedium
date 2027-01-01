import { Archive, ArchiveRestore, ExternalLink, Loader2, Lock, Pencil, Play, Sliders, Trash2 } from 'lucide-react';
import {
  VERIFICATION_STATUS_META,
  formatCoreWing,
  formatTrifix,
  getSafeHref,
  getShortVideoLinkLabel,
  resolveEntryVerificationStatus,
} from '../lib/validation';
import type { EnneagramEntry } from '../types/enneagram';
import { formatWingsOfMovementLines } from '../lib/movementTheory';
import { PortraitImage } from './PortraitImage';
import { SiteIcon } from './SiteIcon';

interface EntryCardProps {
  entry: EnneagramEntry;
  canEdit: boolean;
  allowCardDownload?: boolean;
  exporting?: boolean;
  displayName?: string;
  franchiseLabel?: string;
  secondaryLabel?: string;
  hideVerification?: boolean;
  mediaAspectClass?: string;
  density?: 'compact' | 'standard' | 'large';
  onOpen: (entry: EnneagramEntry) => void;
  onAnalyzeInTool?: (entry: EnneagramEntry) => void;
  onExportCard: (entry: EnneagramEntry) => void;
  onEdit: (entry: EnneagramEntry) => void;
  onToggleArchive: (entry: EnneagramEntry) => void;
  onDelete: (entry: EnneagramEntry) => void;
}

export function EntryCard({
  entry,
  canEdit,
  allowCardDownload = true,
  exporting = false,
  displayName,
  franchiseLabel,
  secondaryLabel,
  hideVerification = false,
  mediaAspectClass = 'aspect-[4/5]',
  density = 'standard',
  onOpen,
  onAnalyzeInTool,
  onExportCard,
  onEdit,
  onToggleArchive,
  onDelete,
}: EntryCardProps) {
  const cardTitle = displayName?.trim() || entry.name;
  const footerLabel = secondaryLabel?.trim() || entry.subtitle || entry.category;
  const coreWing = formatCoreWing(entry.core, entry.wing);
  const trifixDisplay = formatTrifix(entry.trifix, entry.trifixWings);
  const videoNotes = entry.videoNotes ?? [];
  const primaryVideoUrl = videoNotes[0]?.videoUrl || entry.typingVideoUrl;
  const safeVideoHref = getSafeHref(primaryVideoUrl);
  const videoCount = videoNotes.length > 0 ? videoNotes.length : safeVideoHref ? 1 : 0;
  const isVideoRestricted = Boolean(!canEdit && entry.videoRestricted && !safeVideoHref);
  const hasAdminOnlyVideo = Boolean(
    canEdit &&
      (entry.videoVisibility === 'admin_only' ||
        videoNotes.some((note) => note.visibility === 'admin_only')),
  );
  const hasVideo = videoCount > 0;
  const videoLabel = safeVideoHref ? getShortVideoLinkLabel(safeVideoHref) : '';
  const clipCount =
    videoNotes.length > 0
      ? videoNotes.reduce((sum, note) => sum + (note.timestamps?.length ?? 0), 0)
      : entry.videoTimestamps?.length ?? 0;
  const isArchived = entry.visibility === 'archived';
  const resolvedVerification = resolveEntryVerificationStatus(entry);
  const verificationMeta = VERIFICATION_STATUS_META[resolvedVerification];
  const epistemicShortText = verificationMeta.shortLabel;
  const womLines = formatWingsOfMovementLines(entry.wingsOfMovement);
  const fixationStepsText = (entry.fixationSteps ?? '').trim();

  return (
    <article className="catalog-entry-card relative group bg-[var(--bg-surface)] border border-[var(--card-border)] flex flex-col overflow-hidden">
      <button
        type="button"
        onClick={() => onOpen(entry)}
        className="catalog-entry-card-trigger text-left flex-1 flex flex-col cursor-pointer min-w-0"
        aria-label={`Open ${entry.name}`}
      >
        <div
          className="px-2.5 py-1 border-b border-[var(--card-border)] bg-[var(--bg-bar)] flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider"
        >
          <span className="font-medium text-[var(--accent-text)] tabular-nums shrink-0">
            {coreWing}
          </span>
          <span className="text-[var(--text-muted)] tabular-nums">
            {trifixDisplay || 'Core only'}
          </span>
        </div>

        <div className="relative w-full overflow-hidden border-b border-[var(--card-border)]">
          <PortraitImage
            src={entry.imageUrl}
            name={entry.name}
            altText={`${entry.name} — Enneagram ${coreWing}${trifixDisplay ? ` ${trifixDisplay}` : ''} (${entry.instincts}) dossier portrait`}
            aspectClass={mediaAspectClass}
            fallbackSrc={
              entry.visibility === 'published'
                ? `/api/entries/${encodeURIComponent(entry.id)}/portrait`
                : undefined
            }
          />
          <div
            aria-hidden="true"
            className="catalog-entry-card-overlay pointer-events-none absolute inset-0"
          />
          <span
            aria-hidden="true"
            className="catalog-entry-card-cue pointer-events-none absolute bottom-2 left-2.5 px-1.5 py-0.5 bg-black/75 border border-white/25 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#FAF6EE]"
          >
            Read dossier
          </span>
          {hasVideo && (
            <span
              className="absolute top-2.5 right-2.5 w-6.5 h-6.5 rounded-none bg-black/75 text-white ring-1 ring-white/25 flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity duration-300 ease-out"
              aria-label="Typing video"
              title="Has typing video"
            >
              <Play className="w-3 h-3 fill-current ml-[1px]" />
            </span>
          )}
          {entry.visibility === 'draft' && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-black/80 border border-[var(--draft-text)] font-mono text-[10px] uppercase tracking-wider font-medium text-[var(--draft-text)]">
              Draft
            </span>
          )}
          {isArchived && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-black/80 border border-white/40 font-mono text-[10px] uppercase tracking-wider font-medium text-white/90">
              Archived
            </span>
          )}
        </div>

        <div
          className={`${
            density === 'compact'
              ? 'p-2'
              : density === 'large'
                ? 'p-4'
                : 'p-3'
          } flex-1 flex flex-col min-w-0`}
        >
          <h3
            className={`font-serif ${
              density === 'compact'
                ? 'text-[14px]'
                : density === 'large'
                  ? 'text-[19px]'
                  : 'text-[16px] sm:text-[16.5px]'
            } font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors duration-300 ease-out leading-[1.2] break-words`}
          >
            {cardTitle}
          </h3>

          {franchiseLabel ? (
            <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)] leading-[1.35] break-words">
              {franchiseLabel}
            </p>
          ) : null}

          <p className="mt-1.5 min-w-0 font-mono text-[11px] text-[var(--text-secondary)] leading-[1.4] break-words">
            <span>{entry.instincts}</span>
          </p>

          {(womLines.length > 0 || fixationStepsText) && (
            <div className="mt-1.5 pt-1.5 border-t border-[var(--border-line)]/60 font-mono text-[10px] leading-[1.35] text-[var(--text-muted)] space-y-0.5 tabular-nums">
              {womLines.length > 0 && (
                <p className="truncate" title={womLines.join(' · ')}>
                  <span className="text-[var(--text-secondary)] mr-1">WoM</span>
                  {womLines.join(' / ')}
                </p>
              )}
              {fixationStepsText && (
                <p className="truncate" title={`Fixation steps: ${fixationStepsText}`}>
                  <span className="text-[var(--text-secondary)] mr-1">Steps</span>
                  {fixationStepsText}
                </p>
              )}
            </div>
          )}

          <div className="mt-auto pt-2.5 border-t border-[var(--border-line)] flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5 sm:gap-2 text-[11px] leading-[1.45] min-w-0">
            <span className="text-[var(--text-muted)] min-w-0 break-words">
              {footerLabel}
            </span>
            {!hideVerification && (
              <span
                className={`font-mono text-[9.5px] uppercase tracking-[0.11em] shrink-0 whitespace-nowrap ${
                  resolvedVerification === 'verified'
                    ? 'text-[var(--accent-text)]'
                    : 'text-[var(--text-muted)]'
                }`}
                title={`${verificationMeta.label} — ${verificationMeta.sublabel}`}
              >
                {epistemicShortText}
              </span>
            )}
          </div>
        </div>
      </button>

      {safeVideoHref ? (
        <div className="px-3 py-1.5 border-t border-[var(--card-border)] bg-[var(--bg-bar)] flex items-center justify-between gap-2 text-[11px]">
          <a
            href={safeVideoHref}
            target="_blank"
            rel="noopener noreferrer"
            className="catalog-entry-card-action inline-flex items-center gap-1.5 font-mono text-[var(--accent-text)] hover:underline min-w-0"
            title={`Watch ${entry.name} video`}
          >
            <Play className="w-3 h-3 shrink-0" />
            <span className="break-words">{videoLabel || 'Watch video'}</span>
            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
          </a>
          <div className="flex items-center gap-1.5 shrink-0">
            {hasAdminOnlyVideo && (
              <span
                title="Video link or note file is set to Admin Only"
                className="inline-flex items-center gap-0.5 px-1 py-0.2 border border-[var(--border-line)] bg-[var(--bg-surface)] font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]"
              >
                <Lock className="w-2.5 h-2.5" />
                ADMIN ONLY
              </span>
            )}
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              {videoCount > 1
                ? `${videoCount} videos${clipCount > 0 ? ` · ${clipCount} clips` : ''}`
                : clipCount > 0
                  ? `${clipCount} ${clipCount === 1 ? 'clip' : 'clips'}`
                  : ''}
            </span>
          </div>
        </div>
      ) : isVideoRestricted ? (
        <div className="px-3 py-1.5 border-t border-[var(--card-border)] bg-[var(--bg-bar)] flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            <Lock className="w-3 h-3 shrink-0" />
            Admin-only video
          </span>
        </div>
      ) : null}

      {canEdit ? (
        <div className="px-2.5 py-1.5 border-t border-[var(--card-border)] flex items-center justify-between bg-[var(--bg-section)]">
          <div className="flex items-center gap-0.5">
            {onAnalyzeInTool && (
              <button
                type="button"
                onClick={() => onAnalyzeInTool(entry)}
                aria-label={`Analyze ${entry.name} in tool`}
                title="Analyze in Tool"
                className="catalog-entry-card-action p-1.5 rounded-md text-[var(--accent-text)] hover:bg-[var(--accent-soft)] cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onEdit(entry)}
              aria-label={`Edit ${entry.name}`}
              title="Edit"
              className="catalog-entry-card-action p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onToggleArchive(entry)}
              aria-label={isArchived ? `Restore ${entry.name}` : `Archive ${entry.name}`}
              title={isArchived ? 'Restore' : 'Archive'}
              className="catalog-entry-card-action p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent-text)] cursor-pointer"
            >
              {isArchived ? (
                <ArchiveRestore className="w-3.5 h-3.5" />
              ) : (
                <Archive className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onExportCard(entry)}
              disabled={exporting}
              aria-label={`Download ${entry.name} card image`}
              title="Download card image"
              className="catalog-entry-card-action p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent-text)] disabled:opacity-60 cursor-pointer"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <SiteIcon slot="catalog.download" className="w-3.5 h-3.5" strokeWidth={1.7} />
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={() => onDelete(entry)}
            aria-label={`Delete ${entry.name}`}
            title="Delete"
            className="catalog-entry-card-action p-1.5 rounded-md text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : allowCardDownload ? (
        <div className="px-2.5 py-1.5 border-t border-[var(--card-border)] flex items-center justify-end bg-[var(--bg-section)]">
          <button
            type="button"
            onClick={() => onExportCard(entry)}
            disabled={exporting}
            aria-label={`Download ${entry.name} card image`}
            title="Download card image"
            className="catalog-entry-card-action p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent-text)] cursor-pointer disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <SiteIcon slot="catalog.download" className="w-3.5 h-3.5" strokeWidth={1.7} />
            )}
          </button>
        </div>
      ) : null}
    </article>
  );
}
