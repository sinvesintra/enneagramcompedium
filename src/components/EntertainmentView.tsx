import { ArrowLeftRight, ChevronDown, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CORE_TYPES,
  INSTINCTS,
  compareEntriesByInstinctOrder,
  compareEntriesByTypeOrder,
  formatCoreWing,
  getValidWingsForCore,
  parseCharacterFranchise,
} from '../lib/validation';
import type {
  CoreType,
  EnneagramEntry,
  InstinctStacking,
  SortMode,
} from '../types/enneagram';
import {
  type CardSizePreferences,
  getCardAspectClass,
  getCardDensity,
  getCardGridClass,
} from '../lib/cardSizePrefs';
import { CardSizeControl } from './CardSizeControl';
import { CompareView } from './CompareView';
import { EditorialPageHeader } from './EditorialHeader';
import { EntryCard } from './EntryCard';

interface EntertainmentViewProps {
  entries: EnneagramEntry[];
  entriesLoading: boolean;
  refreshingEntries: boolean;
  canEdit: boolean;
  allowCardDownload: boolean;
  exportingCardId: string | null;
  activeSubTab: 'browse' | 'compare';
  onChangeSubTab: (tab: 'browse' | 'compare') => void;
  compareLeftId: string | null;
  compareRightId: string | null;
  onChangeCompareLeft: (id: string | null) => void;
  onChangeCompareRight: (id: string | null) => void;
  onRefreshEntries: () => void;
  onCreateFictionalEntry?: () => void;
  onOpenDetail: (entry: EnneagramEntry) => void;
  onAnalyzeInTool: (entry: EnneagramEntry) => void;
  onExportCard: (entry: EnneagramEntry) => void;
  onEditEntry: (entry: EnneagramEntry) => void;
  onToggleArchive: (entry: EnneagramEntry) => void;
  onDeleteEntry: (entry: EnneagramEntry) => void;
  cardSizePrefs: CardSizePreferences;
  onChangeCardSizePrefs: (next: CardSizePreferences) => void;
}

const selectCls =
  'appearance-none w-full sm:w-auto h-9 pl-3 pr-8 text-sm rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors cursor-pointer';

export function EntertainmentView({
  entries,
  entriesLoading,
  refreshingEntries,
  canEdit,
  allowCardDownload,
  exportingCardId,
  activeSubTab,
  onChangeSubTab,
  compareLeftId,
  compareRightId,
  onChangeCompareLeft,
  onChangeCompareRight,
  onRefreshEntries,
  onCreateFictionalEntry,
  onOpenDetail,
  onAnalyzeInTool,
  onExportCard,
  onEditEntry,
  onToggleArchive,
  onDeleteEntry,
  cardSizePrefs,
  onChangeCardSizePrefs,
}: EntertainmentViewProps) {
  const cardGridClass = getCardGridClass(cardSizePrefs, 'entertainment');
  const cardAspectClass = getCardAspectClass(cardSizePrefs);
  const cardDensity = getCardDensity(cardSizePrefs);
  const [searchQuery, setSearchQuery] = useState('');
  const [coreFilter, setCoreFilter] = useState<CoreType | 'all'>('all');
  const [wingFilter, setWingFilter] = useState<CoreType | 'all'>('all');
  const [franchiseFilter, setFranchiseFilter] = useState<string>('all');
  const [instinctFilter, setInstinctFilter] = useState<InstinctStacking | 'all'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('type');

  // Strict defensive filter: only fictional characters belong in this view
  const publishedEntries = useMemo(
    () =>
      entries.filter(
        (e) => e.category === 'Fictional Characters' && e.visibility === 'published',
      ),
    [entries],
  );

  // Editors can also browse draft/archived fictional entries when signed in
  const visibleSource = useMemo(
    () =>
      canEdit
        ? entries.filter((e) => e.category === 'Fictional Characters')
        : publishedEntries,
    [canEdit, entries, publishedEntries],
  );

  const parsedById = useMemo(() => {
    const map = new Map<string, { displayName: string; franchise: string }>();
    for (const entry of visibleSource) {
      map.set(entry.id, parseCharacterFranchise(entry));
    }
    return map;
  }, [visibleSource]);

  const franchiseOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of visibleSource) {
      const { franchise } = parsedById.get(entry.id) ?? { displayName: entry.name, franchise: '' };
      if (!franchise) continue;
      counts.set(franchise, (counts.get(franchise) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [visibleSource, parsedById]);

  const countsByCore = useMemo(() => {
    const map: Record<CoreType, number> = {
      '1': 0,
      '2': 0,
      '3': 0,
      '4': 0,
      '5': 0,
      '6': 0,
      '7': 0,
      '8': 0,
      '9': 0,
    };
    for (const entry of visibleSource) {
      map[entry.core] = (map[entry.core] ?? 0) + 1;
    }
    return map;
  }, [visibleSource]);

  const validWingsForSelection = useMemo(
    () => (coreFilter === 'all' ? [] : getValidWingsForCore(coreFilter)),
    [coreFilter],
  );

  const filteredEntries = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    const list = visibleSource.filter((entry) => {
      if (coreFilter !== 'all' && entry.core !== coreFilter) return false;
      if (wingFilter !== 'all' && entry.wing !== wingFilter) return false;
      if (instinctFilter !== 'all' && entry.instincts !== instinctFilter) return false;
      const meta = parsedById.get(entry.id) ?? parseCharacterFranchise(entry);
      if (franchiseFilter !== 'all' && meta.franchise !== franchiseFilter) return false;
      if (needle) {
        const haystack = [
          entry.name,
          meta.displayName,
          meta.franchise,
          entry.subtitle,
          formatCoreWing(entry.core, entry.wing),
          entry.trifix,
          entry.trifixWings,
          entry.instincts,
          entry.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === 'type') {
      sorted.sort(compareEntriesByTypeOrder);
    } else if (sortMode === 'instinct') {
      sorted.sort(compareEntriesByInstinctOrder);
    } else if (sortMode === 'name') {
      sorted.sort((a, b) => {
        const aName = parsedById.get(a.id)?.displayName ?? a.name;
        const bName = parsedById.get(b.id)?.displayName ?? b.name;
        return aName.localeCompare(bName);
      });
    } else {
      sorted.sort((a, b) => {
        const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
        const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
        return tb - ta;
      });
    }
    return sorted;
  }, [
    visibleSource,
    parsedById,
    searchQuery,
    coreFilter,
    wingFilter,
    franchiseFilter,
    instinctFilter,
    sortMode,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    coreFilter !== 'all' ||
    wingFilter !== 'all' ||
    franchiseFilter !== 'all' ||
    instinctFilter !== 'all';

  function resetFilters() {
    setSearchQuery('');
    setCoreFilter('all');
    setWingFilter('all');
    setFranchiseFilter('all');
    setInstinctFilter('all');
  }

  function handleSelectCore(next: CoreType | 'all') {
    setCoreFilter(next);
    setWingFilter('all');
  }

  return (
    <section className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-7 py-5 sm:py-7 min-w-0">
      <EditorialPageHeader
        kicker="Standalone Section · Fictional Characters"
        title="For Entertainment"
        description="Fictional characters typed for fun and analysis. Completely separate from the real-world archive and Library dossiers."
        meta={
          activeSubTab === 'compare' ? (
            <>
              <span>
                {publishedEntries.length} {publishedEntries.length === 1 ? 'character' : 'characters'} available
              </span>
              <span aria-hidden="true">·</span>
              <span>Fiction-only comparison</span>
            </>
          ) : (
            <>
              <span>
                {filteredEntries.length}
                {hasActiveFilters && visibleSource.length !== filteredEntries.length
                  ? ` of ${visibleSource.length}`
                  : ''}{' '}
                {filteredEntries.length === 1 ? 'character' : 'characters'}
              </span>
              {franchiseOptions.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {franchiseOptions.length}{' '}
                    {franchiseOptions.length === 1 ? 'series' : 'series'}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Excluded from main archive</span>
            </>
          )
        }
        actions={
          <>
            <button
              type="button"
              onClick={onRefreshEntries}
              disabled={entriesLoading || refreshingEntries}
              aria-label="Refresh fictional characters"
              title="Refresh fictional characters"
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingEntries ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {canEdit && onCreateFictionalEntry && (
              <button
                type="button"
                onClick={onCreateFictionalEntry}
                className="h-9 inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add character
              </button>
            )}
          </>
        }
        tabs={
          <div
            role="tablist"
            aria-label="For Entertainment views"
            className="flex items-center gap-4 sm:gap-6 overflow-x-auto max-w-full min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'browse'}
              onClick={() => onChangeSubTab('browse')}
              className={`relative pb-3 pt-1 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                activeSubTab === 'browse'
                  ? 'text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>All Characters</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  activeSubTab === 'browse' ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {visibleSource.length}
              </span>
              {activeSubTab === 'browse' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-[2px] rounded-none bg-[var(--ember)]"
                />
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'compare'}
              onClick={() => onChangeSubTab('compare')}
              className={`relative pb-3 pt-1 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                activeSubTab === 'compare'
                  ? 'text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ArrowLeftRight
                className={`w-3.5 h-3.5 ${activeSubTab === 'compare' ? 'text-[var(--accent-text)]' : ''}`}
                strokeWidth={1.45}
                absoluteStrokeWidth
              />
              <span>Compare Characters</span>
              {activeSubTab === 'compare' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-[2px] rounded-none bg-[var(--ember)]"
                />
              )}
            </button>
          </div>
        }
      />

      {activeSubTab === 'compare' ? (
        <CompareView
          embedded
          entries={publishedEntries}
          leftId={compareLeftId}
          rightId={compareRightId}
          onChangeLeft={onChangeCompareLeft}
          onChangeRight={onChangeCompareRight}
          onOpenEntry={onOpenDetail}
        />
      ) : (
        <>
          {/* Filter controls */}
          <div className="mt-5 pb-4 border-b border-[var(--border-line)] space-y-3 min-w-0">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search characters, series, types, or instincts..."
                  aria-label="Search fictional characters"
                  className="w-full h-9 pl-9 pr-8 text-sm rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-line)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {validWingsForSelection.length > 0 && (
                  <div className="relative">
                    <select
                      aria-label="Filter by wing"
                      value={wingFilter}
                      onChange={(e) => setWingFilter(e.target.value as CoreType | 'all')}
                      className={`${selectCls} font-mono`}
                    >
                      <option value="all" className="font-sans">
                        All {coreFilter} wings
                      </option>
                      {validWingsForSelection.map((w) => (
                        <option key={w} value={w}>
                          {coreFilter}w{w}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                )}

                {franchiseOptions.length > 0 && (
                  <div className="relative">
                    <select
                      aria-label="Filter by series or franchise"
                      value={franchiseFilter}
                      onChange={(e) => setFranchiseFilter(e.target.value)}
                      className={selectCls}
                    >
                      <option value="all">All series</option>
                      {franchiseOptions.map(({ name, count }) => (
                        <option key={name} value={name}>
                          {name} ({count})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                )}

                <div className="relative">
                  <select
                    aria-label="Filter by instinct order"
                    value={instinctFilter}
                    onChange={(e) => setInstinctFilter(e.target.value as InstinctStacking | 'all')}
                    className={`${selectCls} font-mono`}
                  >
                    <option value="all" className="font-sans">
                      All instincts
                    </option>
                    {INSTINCTS.map((inst) => (
                      <option key={inst} value={inst}>
                        {inst}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    aria-label="Sort characters"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className={selectCls}
                  >
                    <option value="type">Type number</option>
                    <option value="instinct">Instinct order</option>
                    <option value="name">Name</option>
                    <option value="newest">Recent</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <CardSizeControl prefs={cardSizePrefs} onChange={onChangeCardSizePrefs} />
              </div>
            </div>

            {/* Type filter strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div
                role="group"
                aria-label="Filter fictional characters by core type"
                className="flex flex-wrap items-center gap-1.5 min-w-0"
              >
                <button
                  type="button"
                  onClick={() => handleSelectCore('all')}
                  aria-pressed={coreFilter === 'all'}
                  className={`h-8 px-2.5 border font-mono text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                    coreFilter === 'all'
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                      : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  All <span className="tabular-nums opacity-80">{visibleSource.length}</span>
                </button>
                {CORE_TYPES.map((type) => {
                  const count = countsByCore[type];
                  const active = coreFilter === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleSelectCore(active ? 'all' : type)}
                      aria-pressed={active}
                      className={`h-8 px-2.5 border font-mono text-[11px] tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                          : count === 0
                            ? 'bg-[var(--bg-bar)]/50 border-[var(--border-line)]/70 text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {type}{' '}
                      <span className={active ? 'opacity-85' : 'text-[var(--text-muted)]'}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Results grid */}
          <div className="pt-6 min-w-0">
            {entriesLoading ? (
              <div className={cardGridClass}>
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-hidden"
                  >
                    <div className="h-6 bg-[var(--bg-bar)] border-b border-[var(--border-line)]" />
                    <div className={`${cardAspectClass} bg-[var(--bg-muted)]/60 animate-pulse`} />
                    <div className="p-3 space-y-2">
                      <div className="h-4 w-3/4 bg-[var(--bg-muted)] animate-pulse" />
                      <div className="h-3 w-1/2 bg-[var(--bg-muted)]/70 animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="border border-[var(--border-line)] bg-[var(--bg-section)]/45 px-6 py-12 text-center space-y-3">
                <p className="font-masthead text-xl font-bold text-[var(--text-primary)]">
                  No matching characters
                </p>
                <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  {hasActiveFilters
                    ? 'No fictional characters match the current filters.'
                    : 'No fictional characters have been added to For Entertainment yet.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 h-9 px-4 border border-[var(--border-line)] bg-[var(--bg-surface)] text-xs font-mono uppercase tracking-[0.12em] text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <div className={`${cardGridClass} min-w-0`}>
                {filteredEntries.map((entry) => {
                  const meta = parsedById.get(entry.id) ?? parseCharacterFranchise(entry);
                  return (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      displayName={meta.displayName}
                      franchiseLabel={meta.franchise || undefined}
                      secondaryLabel="Fictional Character"
                      hideVerification
                      mediaAspectClass={cardAspectClass}
                      density={cardDensity}
                      canEdit={canEdit}
                      allowCardDownload={allowCardDownload}
                      exporting={exportingCardId === entry.id}
                      onOpen={onOpenDetail}
                      onAnalyzeInTool={onAnalyzeInTool}
                      onExportCard={onExportCard}
                      onEdit={onEditEntry}
                      onToggleArchive={onToggleArchive}
                      onDelete={onDeleteEntry}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
