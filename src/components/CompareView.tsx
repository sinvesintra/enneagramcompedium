import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ExternalLink,
  Link2,
  Search,
  Shuffle,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { entryMatchesTritypeSearch, findTritypeProfile, getOrderedTritypeBreakdown } from '../lib/tritypes';
import {
  CORE_META,
  EXPANDED_INSTINCT_CENTERS,
  EXPANDED_INSTINCT_LABELS,
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  formatCoreWing,
  formatTrifix,
  getSafeHref,
  parseExpandedInstincts,
  parseTrifixWings,
} from '../lib/validation';
import type { CoreType, EnneagramEntry, InstinctStacking } from '../types/enneagram';
import { EditorialPageHeader } from './EditorialHeader';
import { PortraitImage } from './PortraitImage';
import { useEditorialSiteConfig } from '../lib/editorialSiteStore';

interface CompareViewProps {
  entries: EnneagramEntry[];
  leftId: string | null;
  rightId: string | null;
  onChangeLeft: (id: string | null) => void;
  onChangeRight: (id: string | null) => void;
  onOpenEntry: (entry: EnneagramEntry) => void;
  embedded?: boolean;
}

type InstinctCode = 'sp' | 'so' | 'sx';

const INSTINCT_NAMES: Record<InstinctCode, string> = {
  sp: 'Self-Preservation',
  so: 'Social',
  sx: 'Sexual',
};

const ALL_INSTINCTS: readonly InstinctCode[] = ['sp', 'so', 'sx'];

function getInstinctOrder(stacking: InstinctStacking): {
  dominant: InstinctCode;
  secondary: InstinctCode;
  blind: InstinctCode;
} {
  const parts = stacking.split('/') as InstinctCode[];
  const dominant = parts[0] ?? 'sp';
  const secondary = parts[1] ?? 'so';
  const blind = ALL_INSTINCTS.find((i) => i !== dominant && i !== secondary) ?? 'sx';
  return { dominant, secondary, blind };
}

function getTrifixByCenter(entry: EnneagramEntry): Record<'Heart' | 'Head' | 'Gut', CoreType | ''> {
  const chars = entry.trifix.trim().split('') as CoreType[];
  return {
    Heart: chars.find((d) => HEART_TYPES.includes(d)) ?? '',
    Head: chars.find((d) => HEAD_TYPES.includes(d)) ?? '',
    Gut: chars.find((d) => GUT_TYPES.includes(d)) ?? '',
  };
}

interface EntryPickerProps {
  label: string;
  entries: EnneagramEntry[];
  selected: EnneagramEntry | null;
  otherId: string | null;
  onSelect: (id: string | null) => void;
}

function EntryPicker({ label, entries, selected, otherId, onSelect }: EntryPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => searchRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
    setQuery('');
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? entries.filter((entry) => {
          const coreWing = formatCoreWing(entry.core, entry.wing).toLowerCase();
          return (
            entry.name.toLowerCase().includes(q) ||
            entry.subtitle.toLowerCase().includes(q) ||
            entry.category.toLowerCase().includes(q) ||
            coreWing.includes(q) ||
            entry.trifix.includes(q) ||
            entry.trifixWings.toLowerCase().includes(q) ||
            entryMatchesTritypeSearch(entry.trifix, q) ||
            entry.instincts.toLowerCase().includes(q) ||
            entry.expandedInstincts.toLowerCase().includes(q)
          );
        })
      : entries;
    return list.slice(0, 60);
  }, [entries, query]);

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </span>
        {selected && (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`w-full h-14 px-3 flex items-center justify-between gap-3 text-left bg-[var(--bg-input)] border transition-colors cursor-pointer ${
          open
            ? 'border-[var(--accent-border)]'
            : 'border-[var(--border-line)] hover:border-[var(--border-strong)]'
        }`}
      >
        {selected ? (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 shrink-0 overflow-hidden border border-[var(--border-line)] bg-[var(--bg-muted)]">
              <PortraitImage
                src={selected.imageUrl}
                name={selected.name}
                aspectClass="aspect-square"
                fallbackSrc={`/api/entries/${encodeURIComponent(selected.id)}/portrait`}
                compact
                eager
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {selected.name}
              </p>
              <p className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums">
                {formatCoreWing(selected.core, selected.wing)} · {formatTrifix(selected.trifix, selected.trifixWings)} · {selected.instincts}
              </p>
            </div>
          </div>
        ) : (
          <span className="text-sm text-[var(--text-muted)]">Choose a profile...</span>
        )}
        <ChevronDown
          className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="modal-enter absolute left-0 right-0 mt-1 z-30 bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] surface-elevation">
          <div className="p-2 border-b border-[var(--border-line)] relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-4.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people, types, type patterns, or instincts..."
              className="w-full h-9 pl-8 pr-7 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-text)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <ul className="max-h-72 overflow-y-auto divide-y divide-[var(--border-line)]">
            {filtered.length === 0 ? (
              <li className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                No matching profiles
              </li>
            ) : (
              filtered.map((entry) => {
                const isSelected = selected?.id === entry.id;
                const isOther = otherId === entry.id;
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(entry.id);
                        setOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 shrink-0 overflow-hidden border border-[var(--border-line)] bg-[var(--bg-muted)]">
                          <PortraitImage
                            src={entry.imageUrl}
                            name={entry.name}
                            aspectClass="aspect-square"
                            fallbackSrc={`/api/entries/${encodeURIComponent(entry.id)}/portrait`}
                            compact
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-[var(--text-primary)]">
                            {entry.name}
                            {isOther && (
                              <span className="ml-2 font-mono text-[10px] text-[var(--text-muted)]">
                                (selected)
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {entry.category}
                            {entry.visibility !== 'published' ? ` · ${entry.visibility}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[var(--accent-text)] shrink-0 tabular-nums">
                        {formatCoreWing(entry.core, entry.wing)} · {entry.trifix} · {entry.instincts}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

function MatchTag({ match, partial, label }: { match?: boolean; partial?: boolean; label: string }) {
  return (
    <span
      className={`font-mono text-[11px] uppercase tracking-wider px-2 py-0.5 border whitespace-nowrap ${
        match
          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
          : partial
            ? 'bg-[var(--bg-bar)] border-[var(--border-strong)] text-[var(--text-primary)]'
            : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-muted)]'
      }`}
    >
      {label}
    </span>
  );
}

export function CompareView({
  entries,
  leftId,
  rightId,
  onChangeLeft,
  onChangeRight,
  onOpenEntry,
  embedded = false,
}: CompareViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const left = useMemo(
    () => (leftId ? entries.find((e) => e.id === leftId) ?? null : null),
    [entries, leftId],
  );
  const right = useMemo(
    () => (rightId ? entries.find((e) => e.id === rightId) ?? null : null),
    [entries, rightId],
  );

  async function handleCopyCompareLink() {
    const url = new URL(window.location.href);
    url.searchParams.delete('entry');
    url.searchParams.set('view', 'compare');
    if (leftId) {
      url.searchParams.set('left', leftId);
    } else {
      url.searchParams.delete('left');
    }
    if (rightId) {
      url.searchParams.set('right', rightId);
    } else {
      url.searchParams.delete('right');
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }

  function handleSwap() {
    onChangeLeft(rightId);
    onChangeRight(leftId);
  }

  function handleRandomPair() {
    if (entries.length === 0) return;
    if (entries.length === 1) {
      onChangeLeft(entries[0].id);
      onChangeRight(entries[0].id);
      return;
    }
    const firstIdx = Math.floor(Math.random() * entries.length);
    let secondIdx = Math.floor(Math.random() * (entries.length - 1));
    if (secondIdx >= firstIdx) secondIdx += 1;
    onChangeLeft(entries[firstIdx].id);
    onChangeRight(entries[secondIdx].id);
  }

  const comparison = useMemo(() => {
    if (!left || !right) return null;

    const leftCoreMeta = CORE_META[left.core];
    const rightCoreMeta = CORE_META[right.core];
    const sameCore = left.core === right.core;
    const sameCoreWing = sameCore && left.wing === right.wing;
    const sameCenter = leftCoreMeta.center === rightCoreMeta.center;

    const leftTrifixMap = getTrifixByCenter(left);
    const rightTrifixMap = getTrifixByCenter(right);
    const leftTrifixWings = parseTrifixWings(left.trifixWings);
    const rightTrifixWings = parseTrifixWings(right.trifixWings);

    const centers: Array<'Heart' | 'Head' | 'Gut'> = ['Heart', 'Head', 'Gut'];
    const trifixMatches = centers.filter(
      (c) => leftTrifixMap[c] !== '' && leftTrifixMap[c] === rightTrifixMap[c],
    ).length;
    const exactTrifixOrder = left.trifix === right.trifix;

    const leftInst = getInstinctOrder(left.instincts);
    const rightInst = getInstinctOrder(right.instincts);
    const exactInstincts = left.instincts === right.instincts;
    const sameDominant = leftInst.dominant === rightInst.dominant;
    const sameBlind = leftInst.blind === rightInst.blind;
    const swappedStacking =
      leftInst.dominant === rightInst.secondary && leftInst.secondary === rightInst.dominant;

    const leftExpanded = parseExpandedInstincts(left.expandedInstincts);
    const rightExpanded = parseExpandedInstincts(right.expandedInstincts);
    const hasExpanded =
      left.expandedInstincts.trim().length > 0 || right.expandedInstincts.trim().length > 0;
    const expandedMatches = EXPANDED_INSTINCT_CENTERS.filter(
      (c) => leftExpanded[c.id] !== '' && leftExpanded[c.id] === rightExpanded[c.id],
    ).length;

    const hasContext =
      left.coreEvidence.trim().length > 0 ||
      right.coreEvidence.trim().length > 0 ||
      left.trifixEvidence.trim().length > 0 ||
      right.trifixEvidence.trim().length > 0 ||
      left.subtypeNotes.trim().length > 0 ||
      right.subtypeNotes.trim().length > 0 ||
      left.sourceCredit.trim().length > 0 ||
      right.sourceCredit.trim().length > 0 ||
      left.typingVideoUrl.trim().length > 0 ||
      right.typingVideoUrl.trim().length > 0 ||
      (left.videoTimestamps?.length ?? 0) > 0 ||
      (right.videoTimestamps?.length ?? 0) > 0;

    return {
      leftCoreMeta,
      rightCoreMeta,
      sameCore,
      sameCoreWing,
      sameCenter,
      leftTrifixMap,
      rightTrifixMap,
      leftTrifixWings,
      rightTrifixWings,
      centers,
      trifixMatches,
      exactTrifixOrder,
      leftInst,
      rightInst,
      exactInstincts,
      sameDominant,
      sameBlind,
      swappedStacking,
      leftExpanded,
      rightExpanded,
      hasExpanded,
      expandedMatches,
      hasContext,
    };
  }, [left, right]);

  const actionButtons = (
    <>
      {(left || right) && (
        <button
          type="button"
          onClick={() => void handleCopyCompareLink()}
          className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/60 transition-colors whitespace-nowrap cursor-pointer"
        >
          {copiedLink ? (
            <>
              <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              Copied link
            </>
          ) : (
            <>
              <Link2 className="w-3.5 h-3.5" />
              Share pair
            </>
          )}
        </button>
      )}
      <button
        type="button"
        onClick={handleRandomPair}
        disabled={entries.length < 1}
        className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/60 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
      >
        <Shuffle className="w-3.5 h-3.5" />
        Random pair
      </button>
      <button
        type="button"
        onClick={handleSwap}
        disabled={!leftId && !rightId}
        className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
      >
        <ArrowLeftRight className="w-3.5 h-3.5" />
        Swap
      </button>
    </>
  );

  const compareConfig = useEditorialSiteConfig().compare;
  const Container = embedded ? 'div' : 'section';
  const containerClass = embedded
    ? 'w-full pt-5'
    : 'max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 sm:py-8';

  return (
    <Container className={containerClass}>
      {embedded ? (
        <div className="pb-4 border-b border-[var(--border-line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[var(--text-secondary)]">
            {compareConfig.description}
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">{actionButtons}</div>
        </div>
      ) : (
        <EditorialPageHeader
          kicker={compareConfig.kicker}
          title={compareConfig.title}
          description={compareConfig.description}
          actions={actionButtons}
        />
      )}

      {/* Entry Selectors */}
      <div className="py-6 border-b border-[var(--border-line)] grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <EntryPicker
          label={compareConfig.entryALabel}
          entries={entries}
          selected={left}
          otherId={rightId}
          onSelect={onChangeLeft}
        />
        <EntryPicker
          label={compareConfig.entryBLabel}
          entries={entries}
          selected={right}
          otherId={leftId}
          onSelect={onChangeRight}
        />
      </div>

      {!left || !right || !comparison ? (
        <div className="mt-8 border border-[var(--border-line)] bg-[var(--bg-section)] px-6 py-16 text-center">
          <ArrowLeftRight className="w-8 h-8 mx-auto text-[var(--text-muted)]" />
          <h2 className="mt-4 font-serif text-xl font-medium text-[var(--text-primary)]">
            {entries.length === 0
              ? 'No profiles to compare yet'
              : !left && !right
                ? 'Choose two profiles to compare'
                : 'Choose one more profile'}
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            {entries.length === 0
              ? 'Add profiles first, then you can compare them side by side.'
              : 'Choose profiles above or pick a random pair to compare their types, wings, and instincts.'}
          </p>
          {entries.length >= 2 && (
            <button
              type="button"
              onClick={handleRandomPair}
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              Compare random pair
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* At-a-glance Overlap Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--card-border)] bg-[var(--bg-surface)] divide-y lg:divide-y-0 divide-x divide-[var(--border-line)]">
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Type
              </p>
              <p
                className={`mt-1.5 text-sm font-medium ${
                  comparison.sameCore
                    ? 'text-[var(--accent-text)]'
                    : comparison.sameCenter
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                }`}
              >
                {comparison.sameCoreWing
                  ? 'Exact type & wing'
                  : comparison.sameCore
                    ? `Same type (${left.core})`
                    : comparison.sameCenter
                      ? `Same group (${comparison.leftCoreMeta.center})`
                      : 'Different groups'}
              </p>
            </div>

            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Shared Type Patterns
              </p>
              <p
                className={`mt-1.5 text-sm font-medium tabular-nums ${
                  comparison.trifixMatches >= 2
                    ? 'text-[var(--accent-text)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {comparison.exactTrifixOrder
                  ? 'Identical (3/3)'
                  : `${comparison.trifixMatches} of 3 types shared`}
              </p>
            </div>

            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Instinct Order
              </p>
              <p
                className={`mt-1.5 text-sm font-medium ${
                  comparison.exactInstincts
                    ? 'text-[var(--accent-text)]'
                    : comparison.sameDominant || comparison.sameBlind
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                }`}
              >
                {comparison.exactInstincts
                  ? 'Exact match'
                  : comparison.swappedStacking
                    ? 'Same instincts, different order'
                    : comparison.sameDominant
                      ? `Same first instinct (${comparison.leftInst.dominant})`
                      : comparison.sameBlind
                        ? `Same least-used instinct (${comparison.leftInst.blind})`
                        : 'Different order'}
              </p>
            </div>

            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                {comparison.hasExpanded ? 'More Specific Instincts' : 'Profile Types'}
              </p>
              <p className="mt-1.5 text-sm font-medium text-[var(--text-primary)] tabular-nums">
                {comparison.hasExpanded
                  ? `${comparison.expandedMatches} of 3 matched`
                  : left.category === right.category
                    ? `Both ${left.category}`
                    : `${left.category} vs ${right.category}`}
              </p>
            </div>
          </div>

          {/* Portrait & Identity Header */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5">
            {([left, right] as const).map((entry, idx) => (
              <div
                key={`${idx}-${entry.id}`}
                className="border border-[var(--card-border)] bg-[var(--bg-surface)] flex flex-col sm:flex-row items-stretch overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onOpenEntry(entry)}
                  className="sm:w-32 md:w-36 shrink-0 border-b sm:border-b-0 sm:border-r border-[var(--border-line)] bg-[var(--bg-muted)] cursor-pointer group overflow-hidden"
                  aria-label={`Open ${entry.name}`}
                >
                  <PortraitImage
                    src={entry.imageUrl}
                    name={entry.name}
                    aspectClass="aspect-square"
                    fallbackSrc={`/api/entries/${encodeURIComponent(entry.id)}/portrait`}
                    eager
                  />
                </button>
                <div className="p-3.5 sm:p-5 flex-1 min-w-0 flex flex-col justify-center">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {entry.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenEntry(entry)}
                    className="mt-1 text-left font-serif text-lg sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors leading-[1.18] cursor-pointer"
                  >
                    {entry.name}
                  </button>
                  {entry.subtitle && (
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-snug">
                      {entry.subtitle}
                    </p>
                  )}
                  <p className="mt-2.5 font-mono text-xs sm:text-sm font-medium text-[var(--accent-text)] tabular-nums">
                    {formatCoreWing(entry.core, entry.wing)} · {formatTrifix(entry.trifix, entry.trifixWings)} · {entry.instincts}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Core Type Comparison */}
          <div className="border border-[var(--card-border)] bg-[var(--bg-surface)]">
            <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]">
                Type &amp; Wing
              </h2>
              <MatchTag
                match={comparison.sameCore}
                partial={!comparison.sameCore && comparison.sameCenter}
                label={
                  comparison.sameCoreWing
                    ? 'Exact match'
                    : comparison.sameCore
                      ? 'Same type'
                      : comparison.sameCenter
                        ? 'Same group'
                        : 'Different'
                }
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-line)]">
              {[
                { entry: left, meta: comparison.leftCoreMeta },
                { entry: right, meta: comparison.rightCoreMeta },
              ].map(({ entry, meta }, idx) => (
                <div key={`${idx}-${entry.id}`} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-mono text-3xl sm:text-4xl font-medium text-[var(--accent-text)] tabular-nums">
                      {formatCoreWing(entry.core, entry.wing)}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      {meta.center} group
                    </span>
                  </div>
                  <p className="mt-1.5 font-serif text-base sm:text-lg text-[var(--text-primary)]">
                    {meta.name}
                  </p>
                  <p className="mt-2 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                    {meta.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Three-type pattern comparison */}
          <div className="border border-[var(--card-border)] bg-[var(--bg-surface)]">
            <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]">
                Three-Type Pattern &amp; Wings
              </h2>
              <MatchTag
                match={comparison.exactTrifixOrder}
                partial={!comparison.exactTrifixOrder && comparison.trifixMatches > 0}
                label={
                  comparison.exactTrifixOrder
                    ? 'Exact match'
                    : `${comparison.trifixMatches}/3 shared`
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-line)] border-b border-[var(--border-line)]">
              {[left, right].map((entry, idx) => {
                const tritypeProfile = findTritypeProfile(entry.trifix);
                const ordered = getOrderedTritypeBreakdown(entry.trifix);
                return (
                  <div key={`${idx}-${entry.id}`} className="p-4 sm:p-5 space-y-1.5">
                    <p className="font-mono text-2xl sm:text-3xl font-medium text-[var(--text-primary)] tabular-nums break-words">
                      {formatTrifix(entry.trifix, entry.trifixWings)}
                    </p>
                    {entry.trifixWings.trim() && (
                      <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                        Type pattern: {entry.trifix}
                      </p>
                    )}
                    {tritypeProfile && (
                      <>
                        <p className="font-serif text-sm sm:text-base font-medium text-[var(--accent-text)]">
                          {tritypeProfile.title}
                        </p>
                        {ordered && (
                          <p className="font-mono text-[11px] text-[var(--text-muted)]">
                            {ordered.formula}
                          </p>
                        )}
                        <p className="text-xs text-[var(--text-secondary)] leading-snug pt-1">
                          <span className="font-mono text-[10px] uppercase text-[var(--accent-text)] mr-1">
                            Virtue:
                          </span>
                          {tritypeProfile.giftSummary}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] leading-snug">
                          <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] mr-1">
                            Fixation:
                          </span>
                          {tritypeProfile.issueSummary}
                        </p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="divide-y divide-[var(--border-line)]">
              {comparison.centers.map((center) => {
                const lf = comparison.leftTrifixMap[center];
                const rf = comparison.rightTrifixMap[center];
                const lw = comparison.leftTrifixWings[center];
                const rw = comparison.rightTrifixWings[center];
                const matched = lf !== '' && lf === rf;
                const exactWing = matched && lw === rw;

                return (
                  <div
                    key={center}
                    className={`grid grid-cols-12 items-center ${
                      matched ? 'bg-[var(--accent-soft)]' : ''
                    }`}
                  >
                    <div className="col-span-4 sm:col-span-5 px-3 sm:px-5 py-3.5 border-r border-[var(--border-line)]">
                      <span className="font-mono text-base sm:text-lg font-medium text-[var(--text-primary)] tabular-nums">
                        {lf ? (lw ? `${lf}w${lw}` : lf) : '—'}
                      </span>
                      {lf && (
                        <span className="hidden sm:inline ml-2 text-xs text-[var(--text-secondary)]">
                          {CORE_META[lf].name}
                        </span>
                      )}
                    </div>
                    <div className="col-span-4 sm:col-span-2 px-1 py-3.5 text-center border-r border-[var(--border-line)]">
                      <span
                        className={`font-mono text-[10px] sm:text-[11px] uppercase tracking-wider ${
                          matched ? 'text-[var(--accent-text)] font-medium' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {center}
                      </span>
                      {matched && (
                        <span className="block font-mono text-[9px] text-[var(--accent-text)] mt-0.5">
                          {exactWing ? 'Same' : 'Fix match'}
                        </span>
                      )}
                    </div>
                    <div className="col-span-4 sm:col-span-5 px-3 sm:px-5 py-3.5 text-right sm:text-left">
                      <span className="font-mono text-base sm:text-lg font-medium text-[var(--text-primary)] tabular-nums">
                        {rf ? (rw ? `${rf}w${rw}` : rf) : '—'}
                      </span>
                      {rf && (
                        <span className="hidden sm:inline ml-2 text-xs text-[var(--text-secondary)]">
                          {CORE_META[rf].name}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instinct order comparison */}
          <div className="border border-[var(--card-border)] bg-[var(--bg-surface)]">
            <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]">
                Instinct Order
              </h2>
              <MatchTag
                match={comparison.exactInstincts}
                partial={
                  !comparison.exactInstincts &&
                  (comparison.sameDominant || comparison.sameBlind || comparison.swappedStacking)
                }
                label={
                  comparison.exactInstincts
                    ? 'Exact match'
                    : comparison.swappedStacking
                      ? 'Swapped'
                      : comparison.sameDominant
                        ? 'Same dominant'
                        : comparison.sameBlind
                          ? 'Same compartmentalized'
                          : 'Different'
                }
              />
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-line)] border-b border-[var(--border-line)]">
              {[left, right].map((entry, idx) => (
                <div key={`${idx}-${entry.id}`} className="p-4 sm:p-5">
                  <p className="font-mono text-2xl sm:text-3xl font-medium text-[var(--text-primary)] tabular-nums">
                    {entry.instincts}
                  </p>
                </div>
              ))}
            </div>

            <div className="divide-y divide-[var(--border-line)]">
              {(
                [
                  { key: 'dominant', label: 'Dominant' },
                  { key: 'secondary', label: 'Secondary' },
                  { key: 'blind', label: 'Compartmentalized' },
                ] as const
              ).map(({ key, label }) => {
                const li = comparison.leftInst[key];
                const ri = comparison.rightInst[key];
                const matched = li === ri;
                return (
                  <div
                    key={key}
                    className={`grid grid-cols-12 items-center ${
                      matched ? 'bg-[var(--accent-soft)]' : ''
                    }`}
                  >
                    <div className="col-span-4 sm:col-span-5 px-3 sm:px-5 py-3.5 border-r border-[var(--border-line)]">
                      <span className="font-mono text-base font-medium text-[var(--text-primary)] uppercase">
                        {li}
                      </span>
                      <span className="hidden sm:inline ml-2 text-xs text-[var(--text-secondary)]">
                        {INSTINCT_NAMES[li]}
                      </span>
                    </div>
                    <div className="col-span-4 sm:col-span-2 px-1 py-3.5 text-center border-r border-[var(--border-line)]">
                      <span
                        className={`font-mono text-[10px] sm:text-[11px] uppercase tracking-wider ${
                          matched ? 'text-[var(--accent-text)] font-medium' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                    <div className="col-span-4 sm:col-span-5 px-3 sm:px-5 py-3.5 text-right sm:text-left">
                      <span className="font-mono text-base font-medium text-[var(--text-primary)] uppercase">
                        {ri}
                      </span>
                      <span className="hidden sm:inline ml-2 text-xs text-[var(--text-secondary)]">
                        {INSTINCT_NAMES[ri]}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Expanded Instincts Comparison (only if at least one entry has them) */}
          {comparison.hasExpanded && (
            <div className="border border-[var(--card-border)] bg-[var(--bg-surface)]">
              <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]">
                  Expanded Instincts
                </h2>
                <MatchTag
                  match={comparison.expandedMatches === 3}
                  partial={comparison.expandedMatches > 0 && comparison.expandedMatches < 3}
                  label={`${comparison.expandedMatches}/3 matched`}
                />
              </div>

              <div className="divide-y divide-[var(--border-line)]">
                {EXPANDED_INSTINCT_CENTERS.map((center) => {
                  const lc = comparison.leftExpanded[center.id];
                  const rc = comparison.rightExpanded[center.id];
                  const matched = lc !== '' && lc === rc;
                  return (
                    <div
                      key={center.id}
                      className={`grid grid-cols-12 items-center ${
                        matched ? 'bg-[var(--accent-soft)]' : ''
                      }`}
                    >
                      <div className="col-span-4 sm:col-span-5 px-3 sm:px-5 py-3.5 border-r border-[var(--border-line)]">
                        <span className="font-mono text-sm sm:text-base font-medium text-[var(--text-primary)]">
                          {lc || '—'}
                        </span>
                        {lc && (
                          <span className="hidden sm:inline ml-2 text-xs text-[var(--text-secondary)]">
                            {EXPANDED_INSTINCT_LABELS[lc]}
                          </span>
                        )}
                      </div>
                      <div className="col-span-4 sm:col-span-2 px-1 py-3.5 text-center border-r border-[var(--border-line)]">
                        <span
                          className={`font-mono text-[10px] sm:text-[11px] uppercase tracking-wider ${
                            matched ? 'text-[var(--accent-text)] font-medium' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {center.id}
                        </span>
                      </div>
                      <div className="col-span-4 sm:col-span-5 px-3 sm:px-5 py-3.5 text-right sm:text-left">
                        <span className="font-mono text-sm sm:text-base font-medium text-[var(--text-primary)]">
                          {rc || '—'}
                        </span>
                        {rc && (
                          <span className="hidden sm:inline ml-2 text-xs text-[var(--text-secondary)]">
                            {EXPANDED_INSTINCT_LABELS[rc]}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Evidence, Notes & Sources */}
          {comparison.hasContext && (
            <div className="border border-[var(--card-border)] bg-[var(--bg-surface)]">
              <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)]">
                <h2 className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]">
                  Evidence, Notes &amp; Sources
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-line)]">
                {[left, right].map((entry, idx) => {
                  const safeVideo = getSafeHref(entry.typingVideoUrl);
                  const clips = entry.videoTimestamps ?? [];
                  const hasEntryContext =
                    entry.coreEvidence.trim().length > 0 ||
                    entry.trifixEvidence.trim().length > 0 ||
                    entry.subtypeNotes.trim().length > 0 ||
                    entry.sourceCredit.trim().length > 0 ||
                    Boolean(safeVideo) ||
                    clips.length > 0;

                  return (
                    <div key={`${idx}-${entry.id}`} className="p-4 sm:p-5 space-y-3.5">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        {entry.name}
                      </p>
                      {entry.coreEvidence.trim() && (
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
                            Core evidence
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line editorial-justify">
                            {entry.coreEvidence}
                          </p>
                        </div>
                      )}
                      {entry.trifixEvidence.trim() && (
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
                            Type-pattern evidence
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line editorial-justify">
                            {entry.trifixEvidence}
                          </p>
                        </div>
                      )}
                      {entry.subtypeNotes.trim() && (
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
                            Subtype notes
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line editorial-justify">
                            {entry.subtypeNotes}
                          </p>
                        </div>
                      )}
                      {clips.length > 0 && (
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
                            Clip timestamps ({clips.length})
                          </p>
                          <ul className="space-y-1">
                            {clips.slice(0, 4).map((clip, cIdx) => (
                              <li key={cIdx} className="text-xs text-[var(--text-secondary)]">
                                <span className="font-mono text-[var(--accent-text)] mr-1.5 tabular-nums">
                                  {clip.time}
                                </span>
                                {clip.label}
                              </li>
                            ))}
                            {clips.length > 4 && (
                              <li className="font-mono text-[11px] text-[var(--text-muted)]">
                                +{clips.length - 4} more in record
                              </li>
                            )}
                          </ul>
                        </div>
                      )}
                      {entry.sourceCredit.trim() && (
                        <p className="text-xs text-[var(--text-secondary)]">
                          <span className="text-[var(--text-muted)]">Source: </span>
                          {entry.sourceCredit}
                        </p>
                      )}
                      {safeVideo && (
                        <a
                          href={safeVideo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline underline-offset-4"
                        >
                          Typing video <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {!hasEntryContext && (
                        <p className="text-xs text-[var(--text-muted)]">No extra notes.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </Container>
  );
}
