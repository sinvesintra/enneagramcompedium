import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Box,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { type ChangeEvent, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type { ExhibitionFocusId } from '../exhibition3d/geometry3d';
import {
  createLineageAuthor,
  deleteLineageAuthor,
  fetchLineageAuthors,
  importLineageAuthors,
  reorderLineageAuthors,
  resetLineageAuthors,
  updateLineageAuthor,
} from '../lib/firebase';
import { getInitials, getSafeLineagePortraitSrc } from '../lib/validation';
import type { CoreType, LineageAuthor, LineageAuthorInput } from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';
import { useEditorialSiteConfig } from '../lib/editorialSiteStore';
import { LineageAuthorModal, getFocalObjectClass } from './LineageAuthorModal';

const LazyModelViewer = lazy(() => import('./ModelViewer'));

type PortraitTone = 'grayscale' | 'sepia' | 'color';

interface HistoricalLineageViewProps {
  isOwner: boolean;
  onOpenLibrary?: () => void;
  onOpenCatalog?: () => void;
  onOpenCoreProfile?: (core: CoreType) => void;
}

export function HistoricalLineageView({
  isOwner,
  onOpenLibrary,
  onOpenCatalog,
  onOpenCoreProfile,
}: HistoricalLineageViewProps) {
  const [authors, setAuthors] = useState<LineageAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [expandAll, setExpandAll] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [hero3DFocus, setHero3DFocus] = useState<ExhibitionFocusId>('hourglass');
  const [showHero3D, setShowHero3D] = useState(true);
  const [portraitTone, setPortraitTone] = useState<PortraitTone>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('enneagram_lineage_portrait_tone');
      if (saved === 'grayscale' || saved === 'sepia' || saved === 'color') {
        return saved;
      }
    }
    return 'sepia';
  });

  const handleSetPortraitTone = (tone: PortraitTone) => {
    setPortraitTone(tone);
    try {
      window.localStorage.setItem('enneagram_lineage_portrait_tone', tone);
    } catch {
      // ignore
    }
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState<LineageAuthor | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<LineageAuthor | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);

  const loadAuthors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchLineageAuthors();
      setAuthors(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load historical lineage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAuthors();
  }, [loadAuthors]);

  const portraitFilterClass =
    portraitTone === 'grayscale'
      ? 'grayscale contrast-[1.06]'
      : portraitTone === 'sepia'
        ? 'sepia-[0.4] contrast-[1.05] brightness-[0.98]'
        : '';

  function toggleExpanded(id: string) {
    if (expandAll) {
      setExpandAll(false);
      const next = new Set(authors.map((a) => a.id));
      next.delete(id);
      setExpandedIds(next);
      return;
    }
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleToggleExpandAll() {
    if (expandAll) {
      setExpandAll(false);
      setExpandedIds(new Set());
    } else {
      setExpandAll(true);
    }
  }

  async function handleSaveAuthor(input: LineageAuthorInput) {
    if (!isOwner) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      if (editingAuthor) {
        const updated = await updateLineageAuthor(editingAuthor.id, input);
        setAuthors((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        setNotice(`Updated ${updated.authorName}.`);
      } else {
        const created = await createLineageAuthor(input);
        setAuthors((prev) => [...prev, created]);
        setExpandedIds((prev) => new Set(prev).add(created.id));
        setNotice(`Added ${created.authorName} to the lineage.`);
      }
      setModalOpen(false);
      setEditingAuthor(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleMove(authorId: string, direction: -1 | 1) {
    if (!isOwner || busyAction) return;
    const idx = authors.findIndex((a) => a.id === authorId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= authors.length) return;
    const nextList = [...authors];
    const [moved] = nextList.splice(idx, 1);
    nextList.splice(swapIdx, 0, moved);
    setAuthors(nextList);
    setBusyAction(true);
    setError(null);
    try {
      const persisted = await reorderLineageAuthors(nextList.map((a) => a.id));
      setAuthors(persisted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save new order.');
      await loadAuthors();
    } finally {
      setBusyAction(false);
    }
  }

  async function handleConfirmDelete() {
    if (!isOwner || !deleteTarget) return;
    setBusyAction(true);
    setError(null);
    setNotice(null);
    try {
      await deleteLineageAuthor(deleteTarget.id);
      setAuthors((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setNotice(`Removed ${deleteTarget.authorName} from the timeline.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete author.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleConfirmReset() {
    if (!isOwner) return;
    setBusyAction(true);
    setError(null);
    setNotice(null);
    try {
      const restored = await resetLineageAuthors();
      setAuthors(restored);
      setResetConfirmOpen(false);
      setNotice('Restored the default 11 archival authors.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore default authors.');
    } finally {
      setBusyAction(false);
    }
  }

  function handleExportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: 'The Enneagram Movement Compendium — Historical Lineage',
      authors: authors.map((a) => ({
        period: a.period,
        authorName: a.authorName,
        roleTitle: a.roleTitle,
        summary: a.summary,
        eraFocus: a.eraFocus,
        isMajorShift: a.isMajorShift,
        portraitUrl: a.portraitUrl,
        portraitFocal: a.portraitFocal,
        principalSources: a.principalSources,
        definition: a.definition,
        foundationalConcepts: a.foundationalConcepts,
        methodology: a.methodology,
        process: a.process,
        contributionAndLimitations: a.contributionAndLimitations,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'enneagram-historical-lineage.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${authors.length} author entries as JSON.`);
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    if (!isOwner) return;
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setNotice(null);
    setBusyAction(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { authors?: unknown }).authors)
          ? (parsed as { authors: LineageAuthorInput[] }).authors
          : null;
      if (!list || list.length === 0) {
        throw new Error('JSON must contain a non-empty array of authors.');
      }
      const imported = await importLineageAuthors(list);
      setAuthors(imported);
      setNotice(`Imported ${imported.length} author entries from JSON.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import lineage JSON.');
    } finally {
      setBusyAction(false);
    }
  }

  const editorialConfig = useEditorialSiteConfig();
  const lineageConfig = editorialConfig.lineage;

  return (
    <div className="pt-4 sm:pt-6 space-y-6 sm:space-y-8">
      {/* Broadsheet Hero Header */}
      <header className="text-center max-w-[66ch] mx-auto px-2 space-y-2.5">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[var(--accent-text)]">
            {lineageConfig.kicker}
          </span>
          {!isOwner && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 border border-[var(--border-line)] text-[var(--text-muted)]">
              <Lock className="w-2.5 h-2.5" />
              Read-only archive
            </span>
          )}
        </div>

        <h1 className="font-masthead text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.12] text-balance">
          {lineageConfig.title}
        </h1>

        <p className="text-sm sm:text-base italic font-serif text-[var(--text-secondary)] leading-[1.55] max-w-[60ch] mx-auto pt-1">
          {lineageConfig.subtitle}
        </p>
      </header>

      {/* Interactive 3D Enneagram Movement Model Showcase */}
      <section
        aria-label="Interactive 3D Enneagram Movement Model"
        className="border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[5px] bg-[var(--bg-surface)]"
      >
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Box className="w-4 h-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
            <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent-text)] font-medium">
              3D Exhibition · Movement Model
            </span>
            <span className="hidden md:inline font-mono text-[10px] text-[var(--text-muted)]">
              Drag to orbit · Click any point to inspect
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hero3DFocus !== 'hourglass' &&
              ['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(hero3DFocus) &&
              onOpenCoreProfile && (
                <button
                  type="button"
                  onClick={() => onOpenCoreProfile(hero3DFocus as CoreType)}
                  className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                >
                  <span>Type {hero3DFocus} Guide</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            {onOpenLibrary && (
              <button
                type="button"
                onClick={onOpenLibrary}
                className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                The Library
              </button>
            )}
            {onOpenCatalog && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                Profiles
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHero3D((prev) => !prev)}
              aria-expanded={showHero3D}
              className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-bar)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {showHero3D ? (
                <>
                  <ChevronUp className="w-3 h-3" />
                  Hide 3D
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" />
                  Show 3D
                </>
              )}
            </button>
          </div>
        </div>

        {showHero3D && (
          <div className="p-2 sm:p-3 bg-[var(--bg-canvas)]/40">
            <Suspense
              fallback={
                <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] h-[380px] sm:h-[460px] flex items-center justify-center gap-2.5 font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-text)]" />
                  Loading Interactive 3D Model...
                </div>
              }
            >
              <LazyModelViewer
                focus={hero3DFocus}
                onFocusChange={(next) => setHero3DFocus(next)}
                allowMediaTexture={false}
                heightClassName="h-[380px] sm:h-[460px] lg:h-[520px]"
              />
            </Suspense>
          </div>
        )}
      </section>

      {/* Toolbar */}
      <div className="border-y border-[var(--border-line)] bg-[var(--bg-section)] px-3.5 sm:px-4 py-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] tabular-nums">
            {authors.length} archival {authors.length === 1 ? 'contributor' : 'contributors'}
          </span>

          {/* Display controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleExpandAll}
              className="min-h-[40px] sm:min-h-0 sm:h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              {expandAll ? 'Compact timeline' : 'Expand all contributions'}
            </button>

            <div className="inline-flex border border-[var(--border-line)] bg-[var(--bg-surface)]" role="group" aria-label="Portrait treatment">
              {(
                [
                  ['sepia', 'Sepia'],
                  ['grayscale', 'B&W'],
                  ['color', 'Color'],
                ] as const
              ).map(([tone, label]) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => handleSetPortraitTone(tone)}
                  className={`min-h-[40px] sm:min-h-0 sm:h-8 px-3 sm:px-2.5 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                    portraitTone === tone
                      ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Owner-Only Actions */}
        {isOwner && (
          <div className="pt-2.5 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingAuthor(null);
                  setModalOpen(true);
                }}
                disabled={busyAction}
                className="h-8 px-3.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Add author
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                disabled={authors.length === 0}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3 h-3" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                disabled={busyAction}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3 h-3" />
                Import JSON
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => void handleImportFile(e)}
              />
            </div>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              disabled={busyAction}
              className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              Restore default 11 authors
            </button>
          </div>
        )}
      </div>

      {/* Notices / Errors */}
      {error && (
        <div className="p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 bg-[var(--accent-soft)] border border-[var(--accent-border)] text-sm text-[var(--text-primary)]">
          {notice}
        </div>
      )}

      {/* Timeline Body */}
      {loading ? (
        <div className="py-16 text-center font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
          Loading archival lineage...
        </div>
      ) : authors.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-[var(--border-line)] text-sm text-[var(--text-muted)]">
          No author entries in the timeline yet.
        </div>
      ) : (
        <div className="relative py-4">
          {/* Central vertical axis (desktop center, mobile left) */}
          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-[15px] md:left-1/2 md:-translate-x-px w-[1px] bg-[var(--border-strong)]"
          />

          <ol className="space-y-10 sm:space-y-12">
            {authors.map((author, index) => {
              const isLeftDesktop = index % 2 === 0;
              const isExpanded = expandAll || expandedIds.has(author.id);
              const safePortrait = author.portraitUrl
                ? getSafeLineagePortraitSrc(author.portraitUrl)
                : null;
              const globalIndex = index;
              const canReorder = isOwner && !busyAction;

              return (
                <li
                  key={author.id}
                  className="relative grid grid-cols-1 md:grid-cols-2 md:gap-12 items-start pl-8 sm:pl-10 md:pl-0"
                >
                  {/* Axis node marker */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-5 left-[15px] md:left-1/2 -translate-x-1/2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] z-10 flex items-center justify-center transition-transform ${
                      author.isMajorShift ? 'w-6 h-6 ring-4 ring-[var(--bg-canvas)]' : 'w-3.5 h-3.5'
                    }`}
                  >
                    {author.isMajorShift ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-primary)]" />
                    )}
                  </span>

                  {/* Card wrapper positioned alternating left/right on desktop */}
                  <div
                    className={`min-w-0 ${
                      isLeftDesktop
                        ? 'md:col-start-1 md:pr-2'
                        : 'md:col-start-2 md:pl-2'
                    }`}
                  >
                    <article
                      className={`border transition-colors bg-[var(--bg-surface)] ${
                        author.isMajorShift
                          ? 'border-[var(--border-strong)]'
                          : 'border-[var(--border-line)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {/* Clickable summary header */}
                      <div
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpanded(author.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleExpanded(author.id);
                          }
                        }}
                        className={`p-4 sm:p-5 cursor-pointer flex gap-4 items-start text-left ${
                          isLeftDesktop ? 'md:flex-row-reverse' : 'flex-row'
                        }`}
                      >
                        {/* Portrait thumbnail */}
                        <div className="shrink-0">
                          <div
                            className={`overflow-hidden border bg-[var(--bg-bar)] flex items-center justify-center ${
                              author.isMajorShift
                                ? 'w-16 h-20 sm:w-20 sm:h-24 border-[var(--accent)]'
                                : 'w-14 h-16 sm:w-16 sm:h-20 border-[var(--border-strong)]'
                            }`}
                          >
                            {safePortrait ? (
                              <img
                                src={safePortrait}
                                alt={author.authorName}
                                loading="lazy"
                                className={`w-full h-full object-cover transition-all duration-300 ${portraitFilterClass} ${getFocalObjectClass(author.portraitFocal)}`}
                              />
                            ) : (
                              <span className="font-masthead text-lg font-bold text-[var(--text-muted)]">
                                {getInitials(author.authorName)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Text summary */}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-baseline justify-start gap-x-2.5 gap-y-0.5">
                            <span className="font-masthead text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.2]">
                              {author.period}
                            </span>
                            {author.isMajorShift && (
                              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--accent-text)] border-b border-[var(--accent)]">
                                Paradigm Shift
                              </span>
                            )}
                          </div>

                          <h3 className="font-serif text-lg sm:text-xl font-semibold text-[var(--text-primary)] leading-[1.2] text-balance">
                            {author.authorName}
                          </h3>

                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] leading-snug">
                            {author.roleTitle}
                          </p>

                          {author.summary && (
                            <p className="pt-1 text-sm leading-[1.6] text-[var(--text-secondary)] editorial-justify">
                              {author.summary}
                            </p>
                          )}

                          <div className="pt-2 flex flex-wrap items-center justify-start gap-2">
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                              {author.eraFocus}
                            </span>
                            <span aria-hidden="true" className="text-[var(--border-strong)]">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                              {isExpanded ? (
                                <>
                                  Hide dossier <ChevronUp className="w-3 h-3" />
                                </>
                              ) : (
                                <>
                                  Read 5 dimensions <ChevronDown className="w-3 h-3" />
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Expanded 5-dimension archival dossier */}
                      {isExpanded && (
                        <div className="px-4 sm:px-5 pb-5 pt-4 border-t border-[var(--border-line)] bg-[var(--bg-section)] text-left space-y-4">
                          {author.principalSources && (
                            <div className="pb-3 border-b border-[var(--border-line)]">
                              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                                Principal Source(s)
                              </p>
                              <p className="mt-1 font-serif italic text-sm text-[var(--text-primary)]">
                                {author.principalSources}
                              </p>
                            </div>
                          )}

                          <dl className="space-y-3.5 text-sm leading-relaxed">
                            {(
                              [
                                ['1. Definition', author.definition],
                                ['2. Foundational Concepts', author.foundationalConcepts],
                                ['3. Methodology', author.methodology],
                                ['4. Process', author.process],
                                ['5. Contribution & Limitations', author.contributionAndLimitations],
                              ] as const
                            ).map(([heading, content]) =>
                              content ? (
                                <div key={heading}>
                                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-text)] mb-1">
                                    {heading}
                                  </dt>
                                  <dd className="text-[var(--text-secondary)] whitespace-pre-line editorial-justify">
                                    {content}
                                  </dd>
                                </div>
                              ) : null,
                            )}
                          </dl>
                        </div>
                      )}

                      {/* Owner inline controls footer */}
                      {isOwner && (
                        <div className="px-4 py-2 border-t border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-wrap items-center justify-start gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAuthor(author);
                              setModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <span aria-hidden="true" className="text-[var(--border-line)]">
                            |
                          </span>
                          <button
                            type="button"
                            disabled={!canReorder || globalIndex <= 0}
                            onClick={() => void handleMove(author.id, -1)}
                            title="Move up"
                            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-3 h-3" />
                            Up
                          </button>
                          <button
                            type="button"
                            disabled={!canReorder || globalIndex >= authors.length - 1}
                            onClick={() => void handleMove(author.id, 1)}
                            title="Move down"
                            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-3 h-3" />
                            Down
                          </button>
                          <span aria-hidden="true" className="text-[var(--border-line)]">
                            |
                          </span>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(author)}
                            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--danger-text)] hover:opacity-80 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      )}
                    </article>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Closing Footer */}
      <footer className="pt-6 pb-2 text-center border-t border-[var(--border-line)] max-w-[64ch] mx-auto space-y-2">
        <p className="font-serif italic text-lg sm:text-xl text-[var(--text-primary)] leading-snug">
          And the compendium continues...
        </p>
        <p className="text-xs leading-[1.6] text-[var(--text-muted)] editorial-justify">
          Archival note: G. I. Gurdjieff’s original Enneagram is a universal diagram of process governed
          by the Laws of Three and Seven—distinct from the later Enneagram of personality fixations,
          character structures, and instinctual drives developed from Oscar Ichazo onward.
        </p>
      </footer>

      {/* Owner Modals & Confirmations */}
      {isOwner && modalOpen && (
        <LineageAuthorModal
          author={editingAuthor}
          saving={saving}
          onClose={() => {
            if (!saving) {
              setModalOpen(false);
              setEditingAuthor(null);
            }
          }}
          onSave={handleSaveAuthor}
        />
      )}

      {isOwner && deleteTarget && (
        <ConfirmDialog
          title={`Delete ${deleteTarget.authorName}?`}
          description="This permanently removes this author entry from the historical lineage timeline."
          confirmLabel="Delete author"
          busy={busyAction}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}

      {isOwner && resetConfirmOpen && (
        <ConfirmDialog
          title="Restore default 11 authors?"
          description="This replaces the current timeline with the original 11 chronological authors and portraits from the research archive."
          confirmLabel="Restore defaults"
          busy={busyAction}
          onCancel={() => setResetConfirmOpen(false)}
          onConfirm={() => void handleConfirmReset()}
        />
      )}
    </div>
  );
}
