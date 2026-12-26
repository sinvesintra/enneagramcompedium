import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  ExternalLink,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AuthorCustomBlock,
  AuthorPerspective,
  LibraryTabId,
} from '../lib/libraryStore';
import { getSafeImageSrc } from '../lib/validation';
import type { CoreType } from '../types/enneagram';

interface AuthorPerspectivePageProps {
  author: AuthorPerspective;
  prevAuthor: AuthorPerspective | null;
  nextAuthor: AuthorPerspective | null;
  authorIndex: number;
  totalAuthors: number;
  isOwner: boolean;
  onBackToAuthors: () => void;
  onBackToLibrary: () => void;
  onSelectAuthor: (author: AuthorPerspective) => void;
  onSaveAuthor: (updated: AuthorPerspective) => void;
  onOpenLibraryTab: (tab: LibraryTabId) => void;
  onOpenGlossary: () => void;
  onFilterCatalogByCore?: (core: CoreType) => void;
  onBrowseCatalog: () => void;
}

const ALL_CORES: CoreType[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function AuthorPerspectivePage({
  author,
  prevAuthor,
  nextAuthor,
  authorIndex,
  totalAuthors,
  isOwner,
  onBackToAuthors,
  onBackToLibrary,
  onSelectAuthor,
  onSaveAuthor,
  onOpenLibraryTab,
  onOpenGlossary,
  onFilterCatalogByCore,
  onBrowseCatalog,
}: AuthorPerspectivePageProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<AuthorPerspective>(author);
  const [addingBlock, setAddingBlock] = useState(false);
  const [newBlock, setNewBlock] = useState({ label: 'Archival Note', heading: '', body: '' });

  useEffect(() => {
    setEditing(false);
    setAddingBlock(false);
    setDraft(author);
  }, [author]);

  const portraitSrc = author.portraitUrl ? getSafeImageSrc(author.portraitUrl) : null;
  const blocks = [...(author.customBlocks ?? [])].sort((a, b) => a.order - b.order);
  const relatedCores = author.relatedCores ?? [];

  function startEdit() {
    setDraft({
      ...author,
      relatedCores: [...(author.relatedCores ?? [])],
      customBlocks: (author.customBlocks ?? []).map((b) => ({ ...b })),
    });
    setEditing(true);
  }

  function handleSave() {
    const cleanedBlocks = (draft.customBlocks ?? []).map((b, i) => ({
      ...b,
      order: i,
    }));
    onSaveAuthor({
      ...draft,
      customBlocks: cleanedBlocks,
    });
    setEditing(false);
  }

  function toggleRelatedCore(core: CoreType) {
    setDraft((prev) => {
      const current = prev.relatedCores ?? [];
      const exists = current.includes(core);
      const next = exists ? current.filter((c) => c !== core) : [...current, core].sort();
      return { ...prev, relatedCores: next };
    });
  }

  function handleAddBlock() {
    if (!newBlock.heading.trim() && !newBlock.body.trim()) return;
    const created: AuthorCustomBlock = {
      id: `${author.id}-blk-${Date.now().toString(36)}`,
      label: newBlock.label.trim() || 'Note',
      heading: newBlock.heading.trim() || 'Additional Note',
      body: newBlock.body.trim(),
      order: (author.customBlocks ?? []).length,
    };
    const nextBlocks = [...(author.customBlocks ?? []), created];
    onSaveAuthor({
      ...author,
      customBlocks: nextBlocks.map((b, i) => ({ ...b, order: i })),
    });
    setNewBlock({ label: 'Archival Note', heading: '', body: '' });
    setAddingBlock(false);
  }

  function handleMoveBlock(index: number, delta: -1 | 1) {
    const sorted = [...blocks];
    const target = index + delta;
    if (target < 0 || target >= sorted.length) return;
    const [moved] = sorted.splice(index, 1);
    sorted.splice(target, 0, moved);
    onSaveAuthor({
      ...author,
      customBlocks: sorted.map((b, i) => ({ ...b, order: i })),
    });
  }

  function handleDeleteBlock(blockId: string) {
    const remaining = blocks.filter((b) => b.id !== blockId).map((b, i) => ({ ...b, order: i }));
    onSaveAuthor({
      ...author,
      customBlocks: remaining,
    });
  }

  function renderNavBar(position: 'top' | 'bottom') {
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          position === 'top'
            ? 'pb-4 border-b border-[var(--border-line)]'
            : 'pt-5 mt-8 border-t border-[var(--border-line)]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToAuthors}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Author Perspectives
          </button>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Back to Library
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!prevAuthor}
            onClick={() => prevAuthor && onSelectAuthor(prevAuthor)}
            className="h-8 px-2.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-3 h-3" />
            <span className="hidden sm:inline">{prevAuthor ? prevAuthor.author.split(' ').slice(-1)[0] : 'Prev'}</span>
          </button>
          <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)] px-1">
            {String(authorIndex + 1).padStart(2, '0')} / {String(totalAuthors).padStart(2, '0')}
          </span>
          <button
            type="button"
            disabled={!nextAuthor}
            onClick={() => nextAuthor && onSelectAuthor(nextAuthor)}
            className="h-8 px-2.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] disabled:opacity-40 cursor-pointer"
          >
            <span className="hidden sm:inline">{nextAuthor ? nextAuthor.author.split(' ').slice(-1)[0] : 'Next'}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <article className="mt-5 space-y-6">
      {renderNavBar('top')}

      {/* Secondary Tier Framing + Masthead */}
      <header className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-7">
        <div className="flex flex-col md:flex-row gap-6 md:items-start justify-between">
          <div className="space-y-3 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <span className="text-[var(--accent-text)]">{author.focusTag || 'Secondary School'}</span>
              <span aria-hidden="true">·</span>
              <span>{author.tradition}</span>
              <span aria-hidden="true">·</span>
              <span>{author.era}</span>
            </div>

            {editing ? (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Author name
                    </span>
                    <input
                      type="text"
                      value={draft.author}
                      onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                      className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-sm font-serif text-[var(--text-primary)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Tradition / School
                    </span>
                    <input
                      type="text"
                      value={draft.tradition}
                      onChange={(e) => setDraft({ ...draft, tradition: e.target.value })}
                      className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Era / Dates
                    </span>
                    <input
                      type="text"
                      value={draft.era}
                      onChange={(e) => setDraft({ ...draft, era: e.target.value })}
                      className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Focus tag
                    </span>
                    <input
                      type="text"
                      value={draft.focusTag ?? ''}
                      onChange={(e) => setDraft({ ...draft, focusTag: e.target.value })}
                      className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Portrait URL (optional)
                  </span>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={draft.portraitUrl ?? ''}
                    onChange={(e) => setDraft({ ...draft, portraitUrl: e.target.value })}
                    className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Secondary tier framing note
                  </span>
                  <textarea
                    rows={2}
                    value={draft.framingNote ?? ''}
                    onChange={(e) => setDraft({ ...draft, framingNote: e.target.value })}
                    className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                  />
                </label>
              </div>
            ) : (
              <>
                <h2 className="font-masthead text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.12]">
                  {author.author}
                </h2>
                <p className="text-xs sm:text-[13px] text-[var(--text-muted)] border-l-2 border-[var(--accent-border)] pl-3 py-0.5 max-w-[66ch] leading-relaxed">
                  {author.framingNote ||
                    'Secondary historical reference. Where terms diverge, the Enneagram of Ideas page and Virtues & Fixations Glossary take precedence.'}
                </p>
              </>
            )}

            {/* Quick Section Jump Links */}
            {!editing && (
              <nav
                aria-label="Jump to section"
                className="pt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--border-line)] font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]"
              >
                <a href="#author-overview" className="hover:text-[var(--accent-text)]">
                  Overview
                </a>
                <a href="#author-positions" className="hover:text-[var(--accent-text)]">
                  Four Positions
                </a>
                <a href="#author-works" className="hover:text-[var(--accent-text)]">
                  Key Works
                </a>
                <a href="#author-tensions" className="hover:text-[var(--accent-text)]">
                  Compendium Tensions
                </a>
                {blocks.length > 0 && (
                  <a href="#author-notes" className="hover:text-[var(--accent-text)]">
                    Additional Notes ({blocks.length})
                  </a>
                )}
                <a href="#author-links" className="hover:text-[var(--accent-text)]">
                  Cross-Links
                </a>
              </nav>
            )}
          </div>

          <div className="flex flex-row md:flex-col items-start md:items-end gap-3 shrink-0">
            {portraitSrc && !editing && (
              <div className="w-28 h-36 border border-[var(--border-strong)] bg-[var(--bg-bar)] overflow-hidden">
                <img
                  src={portraitSrc}
                  alt={author.author}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover sepia-[0.22] contrast-[1.03] brightness-[0.98]"
                />
              </div>
            )}

            {isOwner && !editing && (
              <button
                type="button"
                onClick={startEdit}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                Edit Page
              </button>
            )}

            {isOwner && editing && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Core Sections */}
      {editing ? (
        <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
          <label className="block space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Overview &amp; Biography
            </span>
            <textarea
              rows={4}
              value={draft.overview ?? ''}
              onChange={(e) => setDraft({ ...draft, overview: e.target.value })}
              className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-sm text-[var(--text-primary)] leading-relaxed"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['centersView', 'Centers'],
                ['passionsView', 'Passions'],
                ['fixationsView', 'Fixations'],
                ['virtuesView', 'Virtues'],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="block space-y-1">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {label}
                </span>
                <textarea
                  rows={3}
                  value={draft[field]}
                  onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                  className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)] leading-relaxed"
                />
              </label>
            ))}
          </div>

          <label className="block space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Key Works &amp; Theses
            </span>
            <textarea
              rows={3}
              value={draft.keyWorks ?? ''}
              onChange={(e) => setDraft({ ...draft, keyWorks: e.target.value })}
              className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)] leading-relaxed"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Structural Notes &amp; Tensions with the Compendium Framework
            </span>
            <textarea
              rows={3}
              value={draft.tensions ?? ''}
              onChange={(e) => setDraft({ ...draft, tensions: e.target.value })}
              className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)] leading-relaxed"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
              Summary Compendium Contrast
            </span>
            <textarea
              rows={2}
              value={draft.houseContrast}
              onChange={(e) => setDraft({ ...draft, houseContrast: e.target.value })}
              className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)] leading-relaxed"
            />
          </label>

          <div className="space-y-1.5 pt-2 border-t border-[var(--border-line)]">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Related Core Types
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_CORES.map((core) => {
                const active = (draft.relatedCores ?? []).includes(core);
                return (
                  <button
                    key={core}
                    type="button"
                    onClick={() => toggleRelatedCore(core)}
                    className={`w-9 h-8 font-mono text-xs border cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                        : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {core}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-9 px-4 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overview */}
          <section
            id="author-overview"
            className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6 scroll-mt-6"
          >
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              Overview &amp; Biography
            </h3>
            <p className="mt-3 text-[15px] leading-[1.7] text-[var(--text-primary)] max-w-[68ch]">
              {author.overview || author.houseContrast}
            </p>
          </section>

          {/* Four Structural Positions */}
          <section
            id="author-positions"
            className="space-y-3 scroll-mt-6"
          >
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Core Positions: Centers, Passions, Fixations &amp; Virtues
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  ['Centers', author.centersView],
                  ['Passions', author.passionsView],
                  ['Fixations', author.fixationsView],
                  ['Virtues', author.virtuesView],
                ] as const
              ).map(([title, copy]) => (
                <div
                  key={title}
                  className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5"
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                    {title}
                  </div>
                  <p className="mt-2 text-sm leading-[1.65] text-[var(--text-secondary)]">
                    {copy}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Key Works & Tensions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section
              id="author-works"
              className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6 scroll-mt-6"
            >
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Key Works &amp; Theses
              </h3>
              <p className="mt-3 text-sm leading-[1.68] text-[var(--text-secondary)] whitespace-pre-line">
                {author.keyWorks || 'Add principal publications, lecture series, or core theses.'}
              </p>
            </section>

            <section
              id="author-tensions"
              className="border border-[var(--accent-border)]/70 bg-[var(--accent-soft)]/50 p-5 sm:p-6 scroll-mt-6"
            >
              <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                Tensions with the Compendium Framework
              </h3>
              <p className="mt-3 text-sm leading-[1.68] text-[var(--text-primary)] whitespace-pre-line">
                {author.tensions || author.houseContrast}
              </p>
              <p className="mt-3 pt-3 border-t border-[var(--border-line)] text-xs italic text-[var(--text-muted)] leading-relaxed">
                {author.houseContrast}
              </p>
            </section>
          </div>

          {/* Custom Owner Blocks */}
          {(blocks.length > 0 || isOwner) && (
            <section id="author-notes" className="space-y-3 scroll-mt-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Additional Archival Notes
                </h3>
                {isOwner && !addingBlock && (
                  <button
                    type="button"
                    onClick={() => setAddingBlock(true)}
                    className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:border-[var(--accent-border)] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Block
                  </button>
                )}
              </div>

              {isOwner && addingBlock && (
                <div className="border border-[var(--accent-border)] bg-[var(--bg-surface)] p-4 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Label (e.g. Citation Note)"
                      value={newBlock.label}
                      onChange={(e) => setNewBlock({ ...newBlock, label: e.target.value })}
                      className="h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="text"
                      placeholder="Heading"
                      value={newBlock.heading}
                      onChange={(e) => setNewBlock({ ...newBlock, heading: e.target.value })}
                      className="h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-sm font-serif text-[var(--text-primary)]"
                    />
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Body text..."
                    value={newBlock.body}
                    onChange={(e) => setNewBlock({ ...newBlock, body: e.target.value })}
                    className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddBlock}
                      className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                    >
                      Save Block
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingBlock(false)}
                      className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {blocks.length > 0 && (
                <div className="space-y-3">
                  {blocks.map((block, idx) => (
                    <div
                      key={block.id}
                      className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                            {block.label}
                          </div>
                          <h4 className="mt-1 font-serif text-lg font-semibold text-[var(--text-primary)]">
                            {block.heading}
                          </h4>
                        </div>
                        {isOwner && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveBlock(idx, -1)}
                              aria-label="Move block up"
                              className="w-7 h-7 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === blocks.length - 1}
                              onClick={() => handleMoveBlock(idx, 1)}
                              aria-label="Move block down"
                              className="w-7 h-7 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBlock(block.id)}
                              aria-label="Delete block"
                              className="w-7 h-7 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="mt-2.5 text-sm leading-[1.68] text-[var(--text-secondary)] whitespace-pre-line max-w-[68ch]">
                        {block.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Cross-Links */}
          <section
            id="author-links"
            className="border border-[var(--border-line)] bg-[var(--bg-section)] p-5 sm:p-6 space-y-4 scroll-mt-6"
          >
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              Related Library Rooms &amp; Catalog Records
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenLibraryTab('house')}
                className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
              >
                Enneagram of Ideas
              </button>
              <button
                type="button"
                onClick={onOpenGlossary}
                className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
              >
                Virtues &amp; Fixations Glossary
              </button>
              <button
                type="button"
                onClick={() => onOpenLibraryTab('core-types')}
                className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
              >
                Core Types
              </button>
              <button
                type="button"
                onClick={() => onOpenLibraryTab('wings')}
                className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
              >
                Wings
              </button>
              <button
                type="button"
                onClick={() => onOpenLibraryTab('instincts')}
                className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
              >
                Instinctual Drives
              </button>
              <button
                type="button"
                onClick={onBrowseCatalog}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:border-[var(--accent)] cursor-pointer"
              >
                Browse Catalog
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>

            {relatedCores.length > 0 && onFilterCatalogByCore && (
              <div className="pt-3 border-t border-[var(--border-line)] flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mr-1">
                  Related Points:
                </span>
                {relatedCores.map((core) => (
                  <button
                    key={core}
                    type="button"
                    onClick={() => onFilterCatalogByCore(core)}
                    className="h-7 px-2.5 font-mono text-[11px] border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
                  >
                    Point {core} in Catalog
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {renderNavBar('bottom')}
    </article>
  );
}
