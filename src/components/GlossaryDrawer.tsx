import { ChevronDown, ChevronUp, Pencil, RotateCcw, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  CenterName,
  GlossaryHouseEntry,
  MatrixHouseRow,
} from '../lib/libraryStore';
import {
  sanitizeGutTriadsRationale,
  type GutTriadsRationale,
} from '../lib/trifixContentStore';

type DrawerTab = 'glossary' | 'matrix';
type RoleFilter = 'all' | 'Virtue' | 'Fixation';

const CENTER_GROUPS: ReadonlyArray<{ center: CenterName; title: string; points: string }> = [
  { center: 'Gut', title: 'Gut / Body Center', points: '1, 8, 9' },
  { center: 'Heart', title: 'Heart / Image Center', points: '2, 3, 4' },
  { center: 'Head', title: 'Head / Thinking Center', points: '5, 6, 7' },
];

interface GlossaryDrawerProps {
  glossary: GlossaryHouseEntry[];
  matrix: MatrixHouseRow[];
  defaultGlossary: GlossaryHouseEntry[];
  defaultMatrix: MatrixHouseRow[];
  gutTriadsRationale: GutTriadsRationale;
  initialTab?: DrawerTab;
  isOwner: boolean;
  onSaveGlossaryTerm: (id: string, houseDefinition: string, schoolFootnote: string) => void;
  onResetGlossaryTerm: (id: string) => void;
  onSaveMatrixRow: (row: MatrixHouseRow) => void;
  onResetMatrixRow: (core: MatrixHouseRow['core']) => void;
  onSaveGutTriadsRationale?: (next: GutTriadsRationale) => void;
  onResetGutTriadsRationale?: () => void;
  onClose: () => void;
}

export function GlossaryDrawer({
  glossary,
  matrix,
  defaultGlossary,
  defaultMatrix,
  gutTriadsRationale,
  initialTab = 'glossary',
  isOwner,
  onSaveGlossaryTerm,
  onResetGlossaryTerm,
  onSaveMatrixRow,
  onResetMatrixRow,
  onSaveGutTriadsRationale,
  onResetGutTriadsRationale,
  onClose,
}: GlossaryDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const [query, setQuery] = useState('');
  const [centerFilter, setCenterFilter] = useState<'all' | CenterName>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [expandedFootnotes, setExpandedFootnotes] = useState<Set<string>>(() => new Set());
  const [rationaleOpen, setRationaleOpen] = useState(true);
  const [editingRationale, setEditingRationale] = useState(false);
  const [rationaleTitleDraft, setRationaleTitleDraft] = useState('');
  const [rationaleBodyDraft, setRationaleBodyDraft] = useState('');

  const [editingTermId, setEditingTermId] = useState<string | null>(null);
  const [termDefDraft, setTermDefDraft] = useState('');
  const [termFootnoteDraft, setTermFootnoteDraft] = useState('');

  const [editingCore, setEditingCore] = useState<string | null>(null);
  const [matrixDraft, setMatrixDraft] = useState<MatrixHouseRow | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping) return;
      if (e.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  function toggleFootnote(key: string) {
    setExpandedFootnotes((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const filteredGroups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return CENTER_GROUPS.filter(
      (group) => centerFilter === 'all' || group.center === centerFilter,
    )
      .map((group) => {
        const terms = glossary.filter((item) => {
          if (item.center !== group.center) return false;
          if (roleFilter !== 'all' && item.role !== roleFilter) return false;
          if (!needle) return true;
          return (
            item.term.toLowerCase().includes(needle) ||
            item.point.includes(needle) ||
            item.houseDefinition.toLowerCase().includes(needle) ||
            item.schoolFootnote.toLowerCase().includes(needle)
          );
        });
        return { ...group, terms };
      })
      .filter((group) => group.terms.length > 0);
  }, [glossary, query, centerFilter, roleFilter]);

  const filteredMatrix = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return matrix.filter((row) => {
      if (centerFilter !== 'all' && row.center !== centerFilter) return false;
      if (!needle) return true;
      return (
        row.core.includes(needle) ||
        row.pairLabel.toLowerCase().includes(needle) ||
        row.houseVirtue.toLowerCase().includes(needle) ||
        row.houseFixation.toLowerCase().includes(needle) ||
        row.schoolFootnote.toLowerCase().includes(needle)
      );
    });
  }, [matrix, query, centerFilter]);

  function renderTermCell(term: GlossaryHouseEntry) {
    const isEditing = editingTermId === term.id;
    const footOpen = expandedFootnotes.has(`t-${term.id}`);
    const defaultItem = defaultGlossary.find((d) => d.id === term.id);

    return (
      <div key={term.id} className="bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-serif text-[15px] font-semibold text-[var(--text-primary)] leading-snug">
                {term.term} ({term.point})
              </span>
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.12em] ${
                  term.role === 'Virtue'
                    ? 'text-[var(--accent-text)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {term.role}
              </span>
            </div>
            {isOwner && !isEditing && (
              <button
                type="button"
                onClick={() => {
                  setEditingTermId(term.id);
                  setTermDefDraft(term.houseDefinition);
                  setTermFootnoteDraft(term.schoolFootnote);
                }}
                className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--accent-text)] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Pencil className="w-3 h-3" />
                Edit
              </button>
            )}
          </div>

          {isEditing ? (
            <div className="mt-2 space-y-2.5">
              <label className="block space-y-1">
                <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--accent-text)]">
                  Compendium Definition (Primary)
                </span>
                <textarea
                  rows={3}
                  value={termDefDraft}
                  onChange={(e) => setTermDefDraft(e.target.value)}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  Secondary School Footnote
                </span>
                <textarea
                  rows={2}
                  value={termFootnoteDraft}
                  onChange={(e) => setTermFootnoteDraft(e.target.value)}
                  className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-secondary)] leading-relaxed"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSaveGlossaryTerm(term.id, termDefDraft, termFootnoteDraft);
                    setEditingTermId(null);
                  }}
                  className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTermId(null)}
                  className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
                {defaultItem && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetGlossaryTerm(term.id);
                      setEditingTermId(null);
                    }}
                    className="h-7 px-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Default
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <p className="mt-1.5 text-[13px] text-[var(--text-primary)] leading-[1.55]">
                {term.houseDefinition}
              </p>
              {term.schoolFootnote && (
                <div className="mt-2 pt-1.5 border-t border-[var(--border-line)]/60">
                  <button
                    type="button"
                    onClick={() => toggleFootnote(`t-${term.id}`)}
                    className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
                  >
                    {footOpen ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                    Secondary school footnote
                  </button>
                  {footOpen && (
                    <p className="mt-1 text-[11.5px] text-[var(--text-muted)] leading-[1.5] italic">
                      {term.schoolFootnote}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-[70] flex items-center justify-end bg-black/70"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="glossary-drawer-title"
        className="modal-enter w-full max-w-4xl h-[100dvh] flex flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] surface-elevation overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--border-line)] bg-[var(--bg-bar)] shrink-0">
          <div className="flex items-start justify-between gap-3 sm:gap-4 min-w-0">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-text)]">
                Compendium Reference · Primary Framework First
              </p>
              <h2
                id="glossary-drawer-title"
                className="mt-0.5 font-masthead text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-tight break-words"
              >
                Virtues &amp; Fixations Glossary &amp; Point Table
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-[65ch]">
                Every entry leads with the Compendium’s own interpretation. Other authors sit collapsed inside muted secondary footnotes.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Glossary"
              className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              <button
                type="button"
                onClick={() => setTab('glossary')}
                className={`h-8 px-3.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors ${
                  tab === 'glossary'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Glossary (18 Terms)
              </button>
              <button
                type="button"
                onClick={() => setTab('matrix')}
                className={`h-8 px-3.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors ${
                  tab === 'matrix'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Point 1 to 9 Table
              </button>
            </div>

            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search terms or notes…"
                className="w-full h-8 pl-8 pr-8 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-xs text-[var(--text-primary)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              {(['all', 'Gut', 'Heart', 'Head'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCenterFilter(c)}
                  className={`h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                    centerFilter === c
                      ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)] font-semibold'
                      : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {c === 'all' ? 'All Centers' : c}
                </button>
              ))}
            </div>

            {tab === 'glossary' && (
              <div className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
                {(['all', 'Virtue', 'Fixation'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                      roleFilter === r
                        ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)] font-semibold'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {r === 'all' ? 'Both Roles' : r}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {/* Why Gut Triads Reference Note */}
          <div className="border-b border-[var(--border-line)] bg-[var(--bg-section)]/45">
            <div className="px-5 py-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setRationaleOpen((prev) => !prev)}
                aria-expanded={rationaleOpen}
                className="flex-1 flex items-center justify-between gap-3 text-left cursor-pointer group"
              >
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                    Trifix Structure · Gut Grouping
                  </span>
                  <h3 className="font-masthead text-base sm:text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors leading-tight">
                    {gutTriadsRationale.title}
                  </h3>
                </div>
                {rationaleOpen ? (
                  <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                )}
              </button>
              {isOwner && !editingRationale && onSaveGutTriadsRationale && (
                <button
                  type="button"
                  onClick={() => {
                    setRationaleOpen(true);
                    setRationaleTitleDraft(gutTriadsRationale.title);
                    setRationaleBodyDraft(gutTriadsRationale.paragraphs.join('\n\n'));
                    setEditingRationale(true);
                  }}
                  className="h-7 px-2.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
              )}
            </div>

            {rationaleOpen && (
              <div className="px-5 pb-4 pt-1 border-t border-[var(--border-line)]/70">
                {isOwner && editingRationale && onSaveGutTriadsRationale ? (
                  <div className="mt-2 space-y-2.5">
                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Heading
                      </span>
                      <input
                        type="text"
                        value={rationaleTitleDraft}
                        onChange={(e) => setRationaleTitleDraft(e.target.value)}
                        className="w-full h-8 px-2.5 text-xs font-serif font-semibold bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Paragraphs (separate with a blank line)
                      </span>
                      <textarea
                        rows={5}
                        value={rationaleBodyDraft}
                        onChange={(e) => setRationaleBodyDraft(e.target.value)}
                        className="w-full p-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                      />
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const paragraphs = rationaleBodyDraft
                            .split(/\n\s*\n/)
                            .map((p) => p.trim())
                            .filter(Boolean);
                          const next = sanitizeGutTriadsRationale({
                            title: rationaleTitleDraft,
                            paragraphs:
                              paragraphs.length > 0
                                ? paragraphs
                                : rationaleBodyDraft
                                    .split(/\n/)
                                    .map((p) => p.trim())
                                    .filter(Boolean),
                          });
                          onSaveGutTriadsRationale(next);
                          setEditingRationale(false);
                        }}
                        className="h-7 px-2.5 font-mono text-[11px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRationale(false)}
                        className="h-7 px-2.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      {onResetGutTriadsRationale && (
                        <button
                          type="button"
                          onClick={() => {
                            onResetGutTriadsRationale();
                            setEditingRationale(false);
                          }}
                          className="h-7 px-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Default
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 space-y-2 max-w-[74ch]">
                    {gutTriadsRationale.paragraphs.map((paragraph, idx) => {
                      const isLast =
                        idx === gutTriadsRationale.paragraphs.length - 1 &&
                        gutTriadsRationale.paragraphs.length >= 3;
                      return (
                        <p
                          key={idx}
                          className={`font-serif text-[12.5px] sm:text-[13px] leading-[1.6] ${
                            isLast
                              ? 'text-[var(--text-muted)] pt-1 border-t border-[var(--border-line)]/60'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {paragraph}
                        </p>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {tab === 'glossary' ? (
            filteredGroups.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--text-muted)]">
                No glossary terms match this filter.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-line)]">
                {filteredGroups.map((group) => {
                  const pairs: Array<{
                    point: string;
                    virtue?: GlossaryHouseEntry;
                    fixation?: GlossaryHouseEntry;
                  }> = [];
                  if (roleFilter === 'all') {
                    const byPoint = new Map<
                      string,
                      { point: string; virtue?: GlossaryHouseEntry; fixation?: GlossaryHouseEntry }
                    >();
                    for (const term of group.terms) {
                      let b = byPoint.get(term.point);
                      if (!b) {
                        b = { point: term.point };
                        byPoint.set(term.point, b);
                        pairs.push(b);
                      }
                      if (term.role === 'Virtue') b.virtue = term;
                      else b.fixation = term;
                    }
                  }

                  return (
                    <div key={group.center}>
                      <div className="px-5 py-2.5 bg-[var(--bg-section)]/65 border-b border-[var(--border-line)] flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-[16px] font-semibold text-[var(--text-primary)]">
                          {group.title}{' '}
                          <span className="font-mono text-xs font-normal text-[var(--accent-text)] tabular-nums">
                            ({group.points})
                          </span>
                        </h3>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                          {group.terms.length} {group.terms.length === 1 ? 'term' : 'terms'}
                        </span>
                      </div>

                      {roleFilter === 'all' ? (
                        <div>
                          <div className="hidden md:grid md:grid-cols-2 divide-x divide-[var(--border-line)] border-b border-[var(--border-line)] bg-[var(--bg-bar)]/45">
                            <div className="px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                              Virtue
                            </div>
                            <div className="px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                              Fixation
                            </div>
                          </div>
                          <div className="divide-y divide-[var(--border-line)]">
                            {pairs.map((pair) => (
                              <div
                                key={pair.point}
                                className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]"
                              >
                                {pair.virtue ? (
                                  renderTermCell(pair.virtue)
                                ) : (
                                  <div className="hidden md:block bg-[var(--bg-section)]/25" />
                                )}
                                {pair.fixation ? (
                                  renderTermCell(pair.fixation)
                                ) : (
                                  <div className="hidden md:block bg-[var(--bg-section)]/25" />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-[var(--border-line)]">
                          {group.terms.map(renderTermCell)}
                          {group.terms.length % 2 === 1 && (
                            <div className="hidden md:block bg-[var(--bg-surface)]" />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="divide-y divide-[var(--border-line)]">
              {filteredMatrix.map((row) => {
                const isEditing = editingCore === row.core && matrixDraft !== null;
                const footOpen = expandedFootnotes.has(`m-${row.core}`);
                const hasDefault = defaultMatrix.some((d) => d.core === row.core);
                return (
                  <div key={row.core} className="p-4 sm:p-5 bg-[var(--bg-surface)]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
                          Point {row.core} · {row.center}
                        </span>
                        <span className="font-serif text-base font-semibold text-[var(--text-primary)]">
                          {row.pairLabel}
                        </span>
                      </div>
                      {isOwner && !isEditing && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCore(row.core);
                            setMatrixDraft({ ...row });
                          }}
                          className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--accent-text)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit row
                        </button>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="space-y-2.5 border border-[var(--border-strong)] bg-[var(--bg-bar)]/60 p-3.5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <label className="block space-y-1">
                            <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--accent-text)]">
                              Compendium Virtue Reading
                            </span>
                            <textarea
                              rows={2}
                              value={matrixDraft.houseVirtue}
                              onChange={(e) =>
                                setMatrixDraft({ ...matrixDraft, houseVirtue: e.target.value })
                              }
                              className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                              Compendium Fixation Reading
                            </span>
                            <textarea
                              rows={2}
                              value={matrixDraft.houseFixation}
                              onChange={(e) =>
                                setMatrixDraft({ ...matrixDraft, houseFixation: e.target.value })
                              }
                              className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                            />
                          </label>
                        </div>
                        <label className="block space-y-1">
                          <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                            Secondary School Footnote
                          </span>
                          <input
                            type="text"
                            value={matrixDraft.schoolFootnote}
                            onChange={(e) =>
                              setMatrixDraft({ ...matrixDraft, schoolFootnote: e.target.value })
                            }
                            className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-secondary)]"
                          />
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onSaveMatrixRow(matrixDraft);
                              setEditingCore(null);
                              setMatrixDraft(null);
                            }}
                            className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCore(null);
                              setMatrixDraft(null);
                            }}
                            className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                          >
                            Cancel
                          </button>
                          {hasDefault && (
                            <button
                              type="button"
                              onClick={() => {
                                onResetMatrixRow(row.core);
                                setEditingCore(null);
                                setMatrixDraft(null);
                              }}
                              className="h-7 px-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              Default
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border border-[var(--border-line)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)] bg-[var(--bg-bar)]/35">
                          <div className="p-3">
                            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                              Virtue
                            </span>
                            <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-primary)] leading-[1.5]">
                              {row.houseVirtue}
                            </p>
                          </div>
                          <div className="p-3">
                            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                              Fixation
                            </span>
                            <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.5]">
                              {row.houseFixation}
                            </p>
                          </div>
                        </div>
                        {row.schoolFootnote && (
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={() => toggleFootnote(`m-${row.core}`)}
                              className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
                            >
                              {footOpen ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                              Secondary school footnote
                            </button>
                            {footOpen && (
                              <p className="mt-1 text-[11.5px] text-[var(--text-muted)] italic leading-[1.5]">
                                {row.schoolFootnote}
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
