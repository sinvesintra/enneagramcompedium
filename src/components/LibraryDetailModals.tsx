import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pencil,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  CoreTypeProfile,
  InstinctDriveProfile,
  InstinctId,
  WingProfile,
} from '../lib/libraryStore';
import { formatCoreWing, formatTrifix } from '../lib/validation';
import type { CoreType, EnneagramEntry, InstinctStacking } from '../types/enneagram';
import { PortraitImage } from './PortraitImage';
import { SiteIcon } from './SiteIcon';

function useModalKeyAndScroll(
  onClose: () => void,
  canPrev?: boolean,
  canNext?: boolean,
  onPrev?: () => void,
  onNext?: () => void,
) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && canPrev && onPrev) onPrev();
      else if (e.key === 'ArrowRight' && canNext && onNext) onNext();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [canNext, canPrev, onClose, onNext, onPrev]);
}

/* ---------------- Core Type Modal ---------------- */

interface CoreTypeDetailModalProps {
  profile: CoreTypeProfile;
  matchingEntries: EnneagramEntry[];
  isOwner: boolean;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onOpenGlossary: () => void;
  onOpenDbEntry: (entry: EnneagramEntry) => void;
  onFilterCatalogByCore: (core: CoreType) => void;
  onSave: (updated: CoreTypeProfile) => void;
}

export function CoreTypeDetailModal({
  profile,
  matchingEntries,
  isOwner,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onClose,
  onOpenGlossary,
  onOpenDbEntry,
  onFilterCatalogByCore,
  onSave,
}: CoreTypeDetailModalProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [showFootnote, setShowFootnote] = useState(false);
  const cleanMatchingEntries = matchingEntries.filter(
    (e) => e.category !== 'Fictional Characters',
  );

  useEffect(() => {
    setEditing(false);
    setDraft(profile);
    setShowFootnote(false);
  }, [profile]);

  useModalKeyAndScroll(onClose, canPrev, canNext, onPrev, onNext);

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="modal-enter w-full max-w-4xl max-h-[92dvh] flex flex-col border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] surface-elevation overflow-hidden"
      >
        <div className="px-5 sm:px-7 py-5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] shrink-0">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em]">
              <span className="text-[var(--accent-text)] font-medium">{profile.center} Center</span>
              <span className="text-[var(--text-muted)]">· {profile.attribution}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onPrev}
                disabled={!canPrev}
                aria-label="Previous core type"
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                aria-label="Next core type"
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close detail"
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <h2 className="font-masthead text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-[1.15]">
            {profile.label} · {profile.epithet}
          </h2>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenGlossary}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <SiteIcon slot="library.glossary" className="w-3.5 h-3.5" strokeWidth={1.6} />
              Open Glossary
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFilterCatalogByCore(profile.type);
              }}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
            >
              View {cleanMatchingEntries.length} Archival Ledger Records
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() => setEditing((prev) => !prev)}
                className="h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                {editing ? 'Close editor' : 'Edit type'}
              </button>
            )}
          </div>
        </div>

        <div className="overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {isOwner && editing ? (
            <div className="border border-[var(--accent-border)] bg-[var(--bg-bar)] p-4 sm:p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Epithet
                  </span>
                  <input
                    type="text"
                    value={draft.epithet}
                    onChange={(e) => setDraft({ ...draft, epithet: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Virtue
                  </span>
                  <input
                    type="text"
                    value={draft.virtue}
                    onChange={(e) => setDraft({ ...draft, virtue: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Core Fixation
                  </span>
                  <input
                    type="text"
                    value={draft.coreFixation}
                    onChange={(e) => setDraft({ ...draft, coreFixation: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Passion
                  </span>
                  <input
                    type="text"
                    value={draft.passion}
                    onChange={(e) => setDraft({ ...draft, passion: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Defense Mechanism
                  </span>
                  <input
                    type="text"
                    value={draft.defenseMechanism}
                    onChange={(e) => setDraft({ ...draft, defenseMechanism: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                  Compendium Reading (Primary)
                </span>
                <textarea
                  rows={3}
                  value={draft.houseSummary}
                  onChange={(e) => setDraft({ ...draft, houseSummary: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Arrow Lines Commentary
                </span>
                <textarea
                  rows={2}
                  value={draft.arrowNote}
                  onChange={(e) => setDraft({ ...draft, arrowNote: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Secondary School Footnote
                </span>
                <textarea
                  rows={2}
                  value={draft.schoolFootnote}
                  onChange={(e) => setDraft({ ...draft, schoolFootnote: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-secondary)] leading-relaxed"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSave(draft);
                    setEditing(false);
                  }}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(profile);
                    setEditing(false);
                  }}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border-line)] divide-x divide-y sm:divide-y-0 divide-[var(--border-line)] bg-[var(--bg-bar)]/45">
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                    Virtue
                  </div>
                  <div className="mt-1 font-serif text-base font-semibold text-[var(--text-primary)]">
                    {profile.virtue}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Core Fixation
                  </div>
                  <div className="mt-1 font-serif text-base font-semibold text-[var(--text-primary)]">
                    {profile.coreFixation}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Passion
                  </div>
                  <div className="mt-1 text-sm text-[var(--text-primary)]">{profile.passion}</div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Defense
                  </div>
                  <div className="mt-1 text-sm text-[var(--text-primary)]">
                    {profile.defenseMechanism}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Compendium Framework Reading
                </h3>
                <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-primary)] leading-[1.65] max-w-[70ch]">
                  {profile.houseSummary}
                </p>
              </div>

              <div className="border border-[var(--border-line)] bg-[var(--bg-input)] p-4 sm:p-5 space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
                  <span className="uppercase tracking-[0.14em] text-[var(--accent-text)]">
                    Arrow Lines
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    Stress &rarr; Type {profile.arrowStress}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    Integration &rarr; Type {profile.arrowGrowth}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-secondary)] leading-[1.6]">
                  {profile.arrowNote}
                </p>
              </div>

              {profile.schoolFootnote && (
                <div className="border-t border-[var(--border-line)] pt-3">
                  <button
                    type="button"
                    onClick={() => setShowFootnote((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
                  >
                    {showFootnote ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    Secondary school footnote
                  </button>
                  {showFootnote && (
                    <p className="mt-1.5 text-xs text-[var(--text-muted)] italic leading-[1.55]">
                      {profile.schoolFootnote}
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {/* Archival Ledger Records */}
          <div className="pt-3 border-t border-[var(--border-line)]">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Archival Ledger Records ({cleanMatchingEntries.length})
              </h3>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                Compendium Editorial Desk
              </span>
            </div>
            {cleanMatchingEntries.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No published Type {profile.type} records logged yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {cleanMatchingEntries.slice(0, 6).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDbEntry(entry);
                    }}
                    className="flex items-center gap-3 p-2.5 text-left border border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--accent-border)] cursor-pointer"
                  >
                    <div className="w-11 h-11 shrink-0 overflow-hidden border border-[var(--border-line)] bg-[var(--bg-muted)]">
                      <PortraitImage
                        src={entry.imageUrl}
                        name={entry.name}
                        aspectClass="aspect-square"
                        fallbackSrc={`/api/entries/${encodeURIComponent(entry.id)}/portrait`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm text-[var(--text-primary)]">{entry.name}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {formatCoreWing(entry.core, entry.wing)} · {formatTrifix(entry.trifix, entry.trifixWings)} · {entry.instincts}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Wing Modal ---------------- */

interface WingDetailModalProps {
  wing: WingProfile;
  matchingEntries?: EnneagramEntry[];
  isOwner: boolean;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onOpenGlossary: () => void;
  onOpenDbEntry?: (entry: EnneagramEntry) => void;
  onFilterCatalogByWing?: (core: CoreType, wing: CoreType) => void;
  onSave: (updated: WingProfile) => void;
}

export function WingDetailModal({
  wing,
  matchingEntries = [],
  isOwner,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onClose,
  onOpenGlossary,
  onOpenDbEntry,
  onFilterCatalogByWing,
  onSave,
}: WingDetailModalProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(wing);
  const cleanMatchingEntries = matchingEntries.filter(
    (entry) => entry.visibility === 'published' && entry.category !== 'Fictional Characters',
  );

  useEffect(() => {
    setEditing(false);
    setDraft(wing);
  }, [wing]);

  useModalKeyAndScroll(onClose, canPrev, canNext, onPrev, onNext);

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="modal-enter w-full max-w-2xl max-h-[92dvh] flex flex-col border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] surface-elevation overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] shrink-0">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              {wing.center} Center · Core {wing.core} with {wing.wing} Wing
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrev}
                disabled={!canPrev}
                aria-label="Previous wing pair"
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                aria-label="Next wing pair"
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close wing detail"
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <h2 className="font-masthead text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight">
            {wing.code} · {wing.title}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenGlossary}
              className="min-h-[38px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer"
            >
              <SiteIcon slot="library.glossary" className="w-3.5 h-3.5" strokeWidth={1.6} />
              Open Glossary
            </button>
            {onFilterCatalogByWing && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFilterCatalogByWing(wing.core, wing.wing);
                }}
                className="min-h-[38px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
              >
                View {cleanMatchingEntries.length} {wing.code} Records
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {isOwner && (
              <button
                type="button"
                onClick={() => setEditing((prev) => !prev)}
                className="min-h-[38px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                {editing ? 'Close editor' : 'Edit wing'}
              </button>
            )}
          </div>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {isOwner && editing ? (
            <div className="space-y-3 border border-[var(--accent-border)] bg-[var(--bg-bar)] p-4">
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Wing Title
                </span>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Pacing
                  </span>
                  <input
                    type="text"
                    value={draft.pacing}
                    onChange={(e) => setDraft({ ...draft, pacing: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Tone
                  </span>
                  <input
                    type="text"
                    value={draft.tone}
                    onChange={(e) => setDraft({ ...draft, tone: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                  Expression Shift
                </span>
                <textarea
                  rows={3}
                  value={draft.expressionShift}
                  onChange={(e) => setDraft({ ...draft, expressionShift: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Unchanged Core Structure
                </span>
                <textarea
                  rows={2}
                  value={draft.unchangedCore}
                  onChange={(e) => setDraft({ ...draft, unchangedCore: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSave(draft);
                    setEditing(false);
                  }}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(wing);
                    setEditing(false);
                  }}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 border border-[var(--border-line)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-line)] bg-[var(--bg-bar)]/45">
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                    Pacing
                  </div>
                  <p className="mt-1 text-sm text-[var(--text-primary)]">{wing.pacing}</p>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Tone
                  </div>
                  <p className="mt-1 text-sm text-[var(--text-primary)]">{wing.tone}</p>
                </div>
              </div>

              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  How the {wing.wing} Wing Tilts Expression
                </h3>
                <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-primary)] leading-[1.65]">
                  {wing.expressionShift}
                </p>
              </div>

              <div className="border border-[var(--border-line)] bg-[var(--bg-input)] p-4">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Unchanged Core Fixation &amp; Defense
                </h3>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-[1.6]">
                  {wing.unchangedCore}
                </p>
              </div>
            </>
          )}

          {/* Archival Ledger Records for this Wing */}
          <div className="pt-3 border-t border-[var(--border-line)]">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Archival Ledger Records ({cleanMatchingEntries.length})
              </h3>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {wing.code} Real-World Archive
              </span>
            </div>
            {cleanMatchingEntries.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No published {wing.code} records logged yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {cleanMatchingEntries.slice(0, 6).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDbEntry?.(entry);
                    }}
                    className="flex items-center gap-3 min-h-[56px] p-2.5 text-left border border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--accent-border)] cursor-pointer"
                  >
                    <div className="w-11 h-11 shrink-0 overflow-hidden border border-[var(--border-line)] bg-[var(--bg-muted)]">
                      <PortraitImage
                        src={entry.imageUrl}
                        name={entry.name}
                        aspectClass="aspect-square"
                        fallbackSrc={`/api/entries/${encodeURIComponent(entry.id)}/portrait`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm text-[var(--text-primary)] truncate">
                        {entry.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums truncate">
                        {formatCoreWing(entry.core, entry.wing)} · {formatTrifix(entry.trifix, entry.trifixWings)} · {entry.instincts}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Instinct Modal ---------------- */

interface InstinctDetailModalProps {
  drive: InstinctDriveProfile;
  matchingEntries?: EnneagramEntry[];
  isOwner: boolean;
  onClose: () => void;
  onOpenGlossary: () => void;
  onOpenDbEntry?: (entry: EnneagramEntry) => void;
  onFilterCatalogByInstinct?: (instinct: InstinctId | InstinctStacking) => void;
  onSave: (updated: InstinctDriveProfile) => void;
}

export function InstinctDetailModal({
  drive,
  matchingEntries = [],
  isOwner,
  onClose,
  onOpenGlossary,
  onOpenDbEntry,
  onFilterCatalogByInstinct,
  onSave,
}: InstinctDetailModalProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(drive);
  const [showFootnote, setShowFootnote] = useState(false);
  const cleanMatchingEntries = matchingEntries.filter(
    (entry) => entry.visibility === 'published' && entry.category !== 'Fictional Characters',
  );
  const stackPairs: readonly InstinctStacking[] =
    drive.id === 'sp'
      ? ['sp/so', 'sp/sx']
      : drive.id === 'so'
        ? ['so/sp', 'so/sx']
        : ['sx/sp', 'sx/so'];

  useEffect(() => {
    setEditing(false);
    setDraft(drive);
    setShowFootnote(false);
  }, [drive]);

  useModalKeyAndScroll(onClose);

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="modal-enter w-full max-w-3xl max-h-[92dvh] flex flex-col border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] surface-elevation overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                Instinctual Drive · {drive.code}
              </span>
              <h2 className="mt-1 font-masthead text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight">
                {drive.name} ({drive.code})
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drive detail"
              className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenGlossary}
              className="min-h-[38px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer"
            >
              <SiteIcon slot="library.glossary" className="w-3.5 h-3.5" strokeWidth={1.6} />
              Open Glossary
            </button>
            {onFilterCatalogByInstinct && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFilterCatalogByInstinct(drive.id);
                }}
                className="min-h-[38px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
              >
                View {cleanMatchingEntries.length} {drive.code}-Dominant Records
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {isOwner && (
              <button
                type="button"
                onClick={() => setEditing((prev) => !prev)}
                className="min-h-[38px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                {editing ? 'Close editor' : 'Edit drive'}
              </button>
            )}
          </div>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {isOwner && editing ? (
            <div className="space-y-3 border border-[var(--accent-border)] bg-[var(--bg-bar)] p-4">
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Primary Arena
                </span>
                <input
                  type="text"
                  value={draft.primaryArena}
                  onChange={(e) => setDraft({ ...draft, primaryArena: e.target.value })}
                  className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                  Compendium Thesis
                </span>
                <textarea
                  rows={3}
                  value={draft.houseThesis}
                  onChange={(e) => setDraft({ ...draft, houseThesis: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Stacking Mechanics
                </span>
                <textarea
                  rows={3}
                  value={draft.stackingMechanics}
                  onChange={(e) => setDraft({ ...draft, stackingMechanics: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Counter-Type Tension
                </span>
                <textarea
                  rows={2}
                  value={draft.counterTypeTension}
                  onChange={(e) => setDraft({ ...draft, counterTypeTension: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Blind Spot Cost
                </span>
                <textarea
                  rows={2}
                  value={draft.blindSpotCost}
                  onChange={(e) => setDraft({ ...draft, blindSpotCost: e.target.value })}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSave(draft);
                    setEditing(false);
                  }}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(drive);
                    setEditing(false);
                  }}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="border border-[var(--border-line)] bg-[var(--bg-bar)]/45 p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Primary Arena
                </div>
                <p className="mt-1 text-sm text-[var(--text-primary)]">{drive.primaryArena}</p>
              </div>
              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Compendium Thesis
                </h3>
                <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-primary)] leading-[1.65]">
                  {drive.houseThesis}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-[var(--border-line)] bg-[var(--bg-input)] p-4">
                  <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Stacking Mechanics
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-[1.6]">
                    {drive.stackingMechanics}
                  </p>
                </div>
                <div className="border border-[var(--border-line)] bg-[var(--bg-input)] p-4">
                  <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Blind Spot Cost
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-[1.6]">
                    {drive.blindSpotCost}
                  </p>
                </div>
              </div>
              <div className="border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Counter-Type Tension
                </h3>
                <p className="mt-1.5 text-sm text-[var(--text-primary)] leading-[1.6]">
                  {drive.counterTypeTension}
                </p>
              </div>
              {drive.schoolFootnote && (
                <div className="border-t border-[var(--border-line)] pt-3">
                  <button
                    type="button"
                    onClick={() => setShowFootnote((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
                  >
                    {showFootnote ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    Secondary school footnote
                  </button>
                  {showFootnote && (
                    <p className="mt-1.5 text-xs text-[var(--text-muted)] italic leading-[1.55]">
                      {drive.schoolFootnote}
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {/* Archival Ledger Records for this Instinct */}
          <div className="pt-3 border-t border-[var(--border-line)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {drive.code}-Dominant Ledger Records ({cleanMatchingEntries.length})
              </h3>
              {onFilterCatalogByInstinct && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {stackPairs.map((stack) => {
                    const count = cleanMatchingEntries.filter(
                      (entry) => entry.instincts === stack,
                    ).length;
                    return (
                      <button
                        key={stack}
                        type="button"
                        onClick={() => {
                          onClose();
                          onFilterCatalogByInstinct(stack);
                        }}
                        className="min-h-[34px] sm:min-h-0 px-2.5 py-1 font-mono text-[11px] border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors tabular-nums cursor-pointer"
                      >
                        {stack} ({count})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {cleanMatchingEntries.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No published {drive.code}-dominant records logged yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {cleanMatchingEntries.slice(0, 6).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDbEntry?.(entry);
                    }}
                    className="flex items-center gap-3 min-h-[56px] p-2.5 text-left border border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--accent-border)] cursor-pointer"
                  >
                    <div className="w-11 h-11 shrink-0 overflow-hidden border border-[var(--border-line)] bg-[var(--bg-muted)]">
                      <PortraitImage
                        src={entry.imageUrl}
                        name={entry.name}
                        aspectClass="aspect-square"
                        fallbackSrc={`/api/entries/${encodeURIComponent(entry.id)}/portrait`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm text-[var(--text-primary)] truncate">
                        {entry.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums truncate">
                        {formatCoreWing(entry.core, entry.wing)} · {formatTrifix(entry.trifix, entry.trifixWings)} · {entry.instincts}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
