import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  LayoutGrid,
  Link2,
  List,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CENTER_OVERVIEW,
  FIX_LENS_MAP,
  GUT_FIXES,
  GUT_GROUP_META,
  HEAD_FIXES,
  HEART_FIXES,
  POINT_GIFT_ISSUE_LIST,
  SCHOOL_DIVERGENCE_NOTE,
  TRITYPE_PROFILES,
  getOrderedTritypeBreakdown,
  getTritypePermutations,
  matchesTritypeSearch,
  normalizeTrifixToTritype,
  type GutFix,
  type HeadFix,
  type HeartFix,
  type TritypeProfile,
} from '../lib/tritypes';
import { formatCoreWing, formatTrifix } from '../lib/validation';
import type { EnneagramEntry } from '../types/enneagram';
import { EditorialPageHeader } from './EditorialHeader';
import { PortraitImage } from './PortraitImage';

type TritypeLayoutMode = 'grid' | 'ledger';
type TritypeSortMode = 'code' | 'most' | 'gaps';

const GUIDE_STORAGE_KEY = 'enneagram-tritype-guide-open';
const LAYOUT_STORAGE_KEY = 'enneagram-tritype-layout';

function readStoredBoolean(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function readStoredLayout(): TritypeLayoutMode {
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (raw === 'grid' || raw === 'ledger') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'grid';
}

function setUrlTritypeParams(code: string | null, stacking: string | null): void {
  try {
    const url = new URL(window.location.href);
    if (code) {
      url.searchParams.set('view', 'trifix');
      url.searchParams.set('trifix', code);
      url.searchParams.delete('tritype');
      if (stacking) {
        url.searchParams.set('stack', stacking);
      } else {
        url.searchParams.delete('stack');
      }
    } else {
      url.searchParams.delete('trifix');
      url.searchParams.delete('tritype');
      url.searchParams.delete('stack');
    }
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignore history API restrictions
  }
}

interface TritypesViewProps {
  entries: EnneagramEntry[];
  canEdit?: boolean;
  initialTritypeCode?: string | null;
  initialStacking?: string | null;
  onOpenEntry: (entry: EnneagramEntry) => void;
  onLogTritype?: (trifix: string) => void;
  onFilterCatalogByTrifix?: (trifix: string) => void;
}

export function TritypesView({
  entries,
  canEdit = false,
  initialTritypeCode = null,
  initialStacking = null,
  onOpenEntry,
  onLogTritype,
  onFilterCatalogByTrifix,
}: TritypesViewProps) {
  const [query, setQuery] = useState('');
  const [gutFilter, setGutFilter] = useState<GutFix | 'all'>('all');
  const [heartFilter, setHeartFilter] = useState<HeartFix | 'all'>('all');
  const [headFilter, setHeadFilter] = useState<HeadFix | 'all'>('all');
  const [onlyWithEntries, setOnlyWithEntries] = useState(false);
  const [sortMode, setSortMode] = useState<TritypeSortMode>('code');
  const [layoutMode, setLayoutMode] = useState<TritypeLayoutMode>(() => readStoredLayout());
  const [guideOpen, setGuideOpen] = useState<boolean>(() =>
    readStoredBoolean(GUIDE_STORAGE_KEY, false),
  );
  const [selectedCode, setSelectedCode] = useState<string | null>(() => {
    if (!initialTritypeCode) return null;
    const normalized = normalizeTrifixToTritype(initialTritypeCode);
    return normalized && TRITYPE_PROFILES.some((p) => p.code === normalized) ? normalized : null;
  });
  const [selectedStacking, setSelectedStacking] = useState<string | null>(
    () => initialStacking ?? null,
  );
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, String(guideOpen));
    } catch {
      // Ignore storage errors
    }
  }, [guideOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, layoutMode);
    } catch {
      // Ignore storage errors
    }
  }, [layoutMode]);

  useEffect(() => {
    setUrlTritypeParams(selectedCode, selectedCode ? selectedStacking : null);
  }, [selectedCode, selectedStacking]);

  useEffect(() => {
    return () => {
      setUrlTritypeParams(null, null);
    };
  }, []);

  const publishedEntriesByTritype = useMemo(() => {
    const map = new Map<string, EnneagramEntry[]>();
    for (const entry of entries) {
      if (entry.visibility !== 'published') continue;
      const normalized = normalizeTrifixToTritype(entry.trifix);
      if (!normalized) continue;
      const list = map.get(normalized);
      if (list) {
        list.push(entry);
      } else {
        map.set(normalized, [entry]);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return map;
  }, [entries]);

  const stats = useMemo(() => {
    let totalRecords = 0;
    let coveredArchetypes = 0;
    let maxRecords = 0;
    for (const profile of TRITYPE_PROFILES) {
      const count = publishedEntriesByTritype.get(profile.code)?.length ?? 0;
      totalRecords += count;
      if (count > 0) coveredArchetypes += 1;
      if (count > maxRecords) maxRecords = count;
    }
    return { totalRecords, coveredArchetypes, maxRecords };
  }, [publishedEntriesByTritype]);

  const stackingStatsByCode = useMemo(() => {
    const map = new Map<
      string,
      { coveredStackings: number; topStacking: string | null; topCount: number }
    >();
    for (const profile of TRITYPE_PROFILES) {
      const list = publishedEntriesByTritype.get(profile.code) ?? [];
      const counts = new Map<string, number>();
      for (const entry of list) {
        const key = entry.trifix.trim();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      let topStacking: string | null = null;
      let topCount = 0;
      for (const [stack, count] of counts.entries()) {
        if (count > topCount || (count === topCount && topStacking && stack < topStacking)) {
          topStacking = stack;
          topCount = count;
        }
      }
      map.set(profile.code, {
        coveredStackings: counts.size,
        topStacking,
        topCount,
      });
    }
    return map;
  }, [publishedEntriesByTritype]);

  // Availability counts per Gut/Heart/Head fix given current search + other filters
  const fixCounts = useMemo(() => {
    const gut: Record<GutFix, number> = { '1': 0, '8': 0, '9': 0 };
    const heart: Record<HeartFix, number> = { '2': 0, '3': 0, '4': 0 };
    const head: Record<HeadFix, number> = { '5': 0, '6': 0, '7': 0 };
    for (const profile of TRITYPE_PROFILES) {
      const hasEntries = (publishedEntriesByTritype.get(profile.code)?.length ?? 0) > 0;
      if (onlyWithEntries && !hasEntries) continue;
      if (
        (heartFilter === 'all' || profile.heart === heartFilter) &&
        (headFilter === 'all' || profile.head === headFilter)
      ) {
        gut[profile.gut] += 1;
      }
      if (
        (gutFilter === 'all' || profile.gut === gutFilter) &&
        (headFilter === 'all' || profile.head === headFilter)
      ) {
        heart[profile.heart] += 1;
      }
      if (
        (gutFilter === 'all' || profile.gut === gutFilter) &&
        (heartFilter === 'all' || profile.heart === heartFilter)
      ) {
        head[profile.head] += 1;
      }
    }
    return { gut, heart, head };
  }, [publishedEntriesByTritype, onlyWithEntries, gutFilter, heartFilter, headFilter]);

  const filteredProfiles = useMemo(() => {
    const matched = TRITYPE_PROFILES.filter((profile) => {
      if (gutFilter !== 'all' && profile.gut !== gutFilter) return false;
      if (heartFilter !== 'all' && profile.heart !== heartFilter) return false;
      if (headFilter !== 'all' && profile.head !== headFilter) return false;
      if (onlyWithEntries && !(publishedEntriesByTritype.get(profile.code)?.length ?? 0)) {
        return false;
      }
      return matchesTritypeSearch(profile, query);
    });

    if (sortMode === 'most') {
      return [...matched].sort((a, b) => {
        const diff =
          (publishedEntriesByTritype.get(b.code)?.length ?? 0) -
          (publishedEntriesByTritype.get(a.code)?.length ?? 0);
        return diff !== 0 ? diff : a.code.localeCompare(b.code);
      });
    }
    if (sortMode === 'gaps') {
      return [...matched].sort((a, b) => {
        const diff =
          (publishedEntriesByTritype.get(a.code)?.length ?? 0) -
          (publishedEntriesByTritype.get(b.code)?.length ?? 0);
        return diff !== 0 ? diff : a.code.localeCompare(b.code);
      });
    }
    return matched;
  }, [query, gutFilter, heartFilter, headFilter, onlyWithEntries, sortMode, publishedEntriesByTritype]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    gutFilter !== 'all' ||
    heartFilter !== 'all' ||
    headFilter !== 'all' ||
    onlyWithEntries;

  const exactBuilderMatch = useMemo(() => {
    if (gutFilter === 'all' || heartFilter === 'all' || headFilter === 'all') return null;
    const code = [gutFilter, heartFilter, headFilter].sort().join('');
    return TRITYPE_PROFILES.find((p) => p.code === code) ?? null;
  }, [gutFilter, heartFilter, headFilter]);

  const selectedProfile = useMemo(
    () => (selectedCode ? TRITYPE_PROFILES.find((p) => p.code === selectedCode) ?? null : null),
    [selectedCode],
  );

  const navigationList = useMemo(() => {
    if (!selectedProfile) return filteredProfiles;
    return filteredProfiles.some((p) => p.code === selectedProfile.code)
      ? filteredProfiles
      : TRITYPE_PROFILES;
  }, [filteredProfiles, selectedProfile]);

  const selectedIndex = selectedProfile
    ? navigationList.findIndex((p) => p.code === selectedProfile.code)
    : -1;

  function openProfile(code: string, trigger?: HTMLElement | null, stacking: string | null = null) {
    if (trigger) lastTriggerRef.current = trigger;
    setSelectedCode(code);
    setSelectedStacking(stacking);
  }

  function closeProfile() {
    setSelectedCode(null);
    setSelectedStacking(null);
    const trigger = lastTriggerRef.current;
    if (trigger) {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }

  function resetFilters() {
    setQuery('');
    setGutFilter('all');
    setHeartFilter('all');
    setHeadFilter('all');
    setOnlyWithEntries(false);
    setSortMode('code');
  }

  useEffect(() => {
    if (!selectedProfile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeProfile();
      } else if (e.key === 'ArrowLeft' && selectedIndex > 0) {
        setSelectedCode(navigationList[selectedIndex - 1].code);
        setSelectedStacking(null);
      } else if (
        e.key === 'ArrowRight' &&
        selectedIndex >= 0 &&
        selectedIndex < navigationList.length - 1
      ) {
        setSelectedCode(navigationList[selectedIndex + 1].code);
        setSelectedStacking(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedProfile, selectedIndex, navigationList]);

  function renderCard(profile: TritypeProfile) {
    const matches = publishedEntriesByTritype.get(profile.code) ?? [];
    const count = matches.length;
    const isEmpty = count === 0;
    const meta = stackingStatsByCode.get(profile.code);
    const densityPct =
      stats.maxRecords > 0 && count > 0 ? Math.max(8, Math.round((count / stats.maxRecords) * 100)) : 0;
    const hoverTooltip = `${profile.code} · ${profile.title}\nFormula: ${profile.giftIssueFormula}\nGift: ${profile.giftSummary}\nIssue: ${profile.issueSummary}\nFriction Loop: ${profile.frictionLoop}`;

    return (
      <button
        key={profile.code}
        type="button"
        title={hoverTooltip}
        onClick={(e) => openProfile(profile.code, e.currentTarget)}
        className={`relative card-surface group text-left border p-4 sm:p-5 min-h-[218px] flex flex-col justify-between transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
          isEmpty
            ? 'border-[var(--border-line)] bg-[var(--bg-section)]/65 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
            : 'border-[var(--card-border)] bg-[var(--bg-surface)] hover:border-[var(--card-border-hover)] hover:bg-[var(--bg-hover)]/35'
        }`}
      >
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <span
              className={`font-mono text-2xl sm:text-[26px] font-medium tracking-tight tabular-nums leading-tight transition-colors ${
                isEmpty
                  ? 'text-[var(--text-muted)] group-hover:text-[var(--accent-text)]'
                  : 'text-[var(--accent-text)] group-hover:text-[var(--text-primary)]'
              }`}
            >
              {profile.code}
            </span>
            {isEmpty ? (
              <span
                className="font-mono text-[11px] text-[var(--text-muted)] italic"
                aria-label="0 records"
              >
                —
              </span>
            ) : (
              <span
                className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums"
                title={`${count} published ${count === 1 ? 'record' : 'records'}`}
              >
                {count}
              </span>
            )}
          </div>

          <h3 className="mt-2.5 font-masthead text-[17px] sm:text-[18px] font-bold text-[var(--text-primary)] leading-[1.2] text-left break-words">
            {profile.title}
          </h3>
          <p className="mt-1.5 font-mono text-[10.5px] text-[var(--accent-text)]/90 text-left leading-[1.45]">
            {profile.giftIssueFormula}
          </p>

          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-line)]/70 space-y-1.5 text-[12px] leading-[1.45]">
            <p className="text-[var(--text-secondary)]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] mr-1.5">
                Gift
              </span>
              {profile.giftSummary}
            </p>
            <p className="text-[var(--text-muted)]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mr-1.5">
                Issue
              </span>
              {profile.issueSummary}
            </p>
          </div>
        </div>

        <div className="mt-3.5 pt-2.5 border-t border-[var(--border-line)] flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-muted)] tabular-nums">
            {isEmpty
              ? 'Unlogged'
              : `${meta?.coveredStackings ?? 0} of 6 stackings`}
          </span>

          <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-text)] group-hover:translate-x-0.5 transition-transform shrink-0">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {densityPct > 0 && (
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[2px] bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${densityPct}%` }}
          />
        )}
      </button>
    );
  }

  function renderLedger(list: TritypeProfile[]) {
    return (
      <div className="mt-4 border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-[var(--border-line)] bg-[var(--bg-bar)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <th className="py-2.5 px-4 font-medium w-20">Stem</th>
              <th className="py-2.5 px-4 font-medium">Title &amp; Gift/Issue Formula</th>
              <th className="py-2.5 px-4 font-medium">Friction Loop</th>
              <th className="py-2.5 px-4 font-medium w-28">Top Order</th>
              <th className="py-2.5 px-4 font-medium w-24">Vectors</th>
              <th className="py-2.5 px-4 font-medium text-right w-36">Records</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-line)] text-sm">
            {list.map((profile) => {
              const count = publishedEntriesByTritype.get(profile.code)?.length ?? 0;
              const isEmpty = count === 0;
              const meta = stackingStatsByCode.get(profile.code);
              const densityPct =
                stats.maxRecords > 0 && count > 0
                  ? Math.max(6, Math.round((count / stats.maxRecords) * 100))
                  : 0;
              const rowTooltip = `Gift: ${profile.giftSummary}\nIssue: ${profile.issueSummary}\nDistinction: ${profile.operationalDistinction}`;

              return (
                <tr
                  key={profile.code}
                  title={rowTooltip}
                  className={`transition-colors hover:bg-[var(--bg-hover)]/45 ${
                    isEmpty ? 'bg-[var(--bg-section)]/40' : ''
                  }`}
                >
                  <td className="py-3 px-4 font-mono text-sm font-medium tabular-nums align-top">
                    <button
                      type="button"
                      onClick={(e) => openProfile(profile.code, e.currentTarget)}
                      className={`hover:underline cursor-pointer ${
                        isEmpty ? 'text-[var(--text-muted)]' : 'text-[var(--accent-text)]'
                      }`}
                    >
                      {profile.code}
                    </button>
                  </td>
                  <td className="py-3 px-4 align-top">
                    <button
                      type="button"
                      onClick={(e) => openProfile(profile.code, e.currentTarget)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="font-serif text-[15px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors leading-snug">
                        {profile.title}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--accent-text)] mt-0.5 leading-snug">
                        {profile.giftIssueFormula}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] leading-relaxed mt-1">
                        {profile.operationalDistinction}
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11.5px] text-[var(--text-secondary)] align-top">
                    {profile.frictionLoop}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[var(--text-primary)] tabular-nums align-top">
                    {meta?.topStacking ? `${meta.topStacking} (${meta.topCount})` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[var(--text-muted)] tabular-nums align-top">
                    {meta?.coveredStackings ?? 0} / 6
                  </td>
                  <td className="py-3 px-4 align-top">
                    <div className="flex items-center justify-end gap-3">
                      <div className="w-20 h-1.5 bg-[var(--bg-muted)] overflow-hidden shrink-0">
                        {densityPct > 0 && (
                          <div
                            className="h-full bg-[var(--accent)]"
                            style={{ width: `${densityPct}%` }}
                          />
                        )}
                      </div>
                      <span
                        className={`font-mono text-xs tabular-nums w-6 text-right ${
                          isEmpty ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)] font-medium'
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  const exactMatchCount = exactBuilderMatch
    ? publishedEntriesByTritype.get(exactBuilderMatch.code)?.length ?? 0
    : 0;
  const shouldGroupByGut = sortMode === 'code' && !hasActiveFilters && layoutMode === 'grid';

  return (
    <section className="max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 sm:py-8">
      <EditorialPageHeader
        kicker="Section II · 27 Trifix Stems"
        title="The 27 Trifix"
        description="One point from each center—Gut, Heart, and Head—encoded by functional gift and structural issue across 27 stems and 162 lead-order vectors."
        actions={
          <div className="flex items-stretch border border-[var(--border-line)] bg-[var(--bg-bar)] divide-x divide-[var(--border-line)] shrink-0">
            <div className="px-4 py-2.5 text-center">
              <div className="font-mono text-lg font-medium text-[var(--accent-text)] tabular-nums leading-tight">
                27
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Stems
              </div>
            </div>
            <div className="px-4 py-2.5 text-center">
              <div className="font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums leading-tight">
                {stats.coveredArchetypes}/27
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Logged
              </div>
            </div>
            <div className="px-4 py-2.5 text-center">
              <div className="font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums leading-tight">
                {stats.totalRecords}
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Records
              </div>
            </div>
          </div>
        }
      />

      {/* Collapsible Gift/Issue Matrix & Center Reference */}
      <div className="mt-5 border border-[var(--border-line)] bg-[var(--bg-bar)]">
        <button
          type="button"
          onClick={() => setGuideOpen((prev) => !prev)}
          aria-expanded={guideOpen}
          className="w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 text-left hover:bg-[var(--bg-hover)]/40 transition-colors cursor-pointer"
        >
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Point 1–9 Gift / Issue Matrix &amp; Center Mechanics
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              3 centers × 3 points = 27 stems · ordered lead vectors &amp; cross-ideator notes
            </span>
          </div>
          {guideOpen ? (
            <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          )}
        </button>

        {guideOpen && (
          <div className="border-t border-[var(--border-line)] divide-y divide-[var(--border-line)]">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
              {CENTER_OVERVIEW.map((center) => (
                <div key={center.id} className="p-4 sm:p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">
                      {center.title}
                    </h2>
                    <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                      {center.types}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">{center.drive}</p>
                  <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                    {center.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-4 sm:p-5 bg-[var(--bg-surface)]">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Points 1–9 Functional Gift / Structural Issue Matrix
                </h3>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Clear expression vs. fixated distortion
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-[var(--border-line)] divide-y sm:divide-y-0 sm:gap-px bg-[var(--border-line)]">
                {POINT_GIFT_ISSUE_LIST.map((item) => (
                  <div key={item.core} className="bg-[var(--bg-surface)] p-3.5 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-sm font-medium text-[var(--accent-text)] tabular-nums">
                        Point {item.core} · {item.center}
                      </span>
                      <span className="font-serif text-sm font-semibold text-[var(--text-primary)]">
                        {item.pairLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-snug">
                      <span className="font-mono text-[10px] uppercase text-[var(--accent-text)] mr-1">
                        Gift:
                      </span>
                      {item.giftLens}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] leading-snug">
                      <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] mr-1">
                        Issue:
                      </span>
                      {item.issueLens}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-line)]/60 leading-snug">
                      {item.schoolBasis}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-[var(--text-secondary)] leading-relaxed editorial-justify">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] mr-1.5">
                  School Divergence:
                </span>
                {SCHOOL_DIVERGENCE_NOTE}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Search & 3-Center Filter Sub-Rail */}
      <div className="sticky top-0 z-20 mt-5 border border-[var(--border-line)] bg-[var(--bg-surface)]/95 backdrop-blur-sm p-3.5 sm:p-4 space-y-3 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stem (458), gift/issue, friction, or historical alias…"
              aria-label="Search trifix"
              className="w-full h-9 pl-9 pr-9 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyWithEntries((prev) => !prev)}
              aria-pressed={onlyWithEntries}
              className={`h-9 px-3 text-xs border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                onlyWithEntries
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)] font-medium'
                  : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border-line)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              With records ({stats.coveredArchetypes})
            </button>

            <select
              aria-label="Sort trifix"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as TritypeSortMode)}
              className="h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-line)] hover:border-[var(--border-strong)] focus:border-[var(--accent-border)] focus:outline-none cursor-pointer"
            >
              <option value="code">Sort: Stem (125–479)</option>
              <option value="most">Sort: Most logged</option>
              <option value="gaps">Sort: Coverage gaps</option>
            </select>

            <div
              className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
              role="group"
              aria-label="Layout view"
            >
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                aria-pressed={layoutMode === 'grid'}
                title="Grid view"
                className={`h-9 w-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                  layoutMode === 'grid'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-input)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('ledger')}
                aria-pressed={layoutMode === 'ledger'}
                title="Ledger table view"
                className={`h-9 w-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                  layoutMode === 'ledger'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-input)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-3 text-xs border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Center Fix Selectors */}
        <div className="pt-2.5 border-t border-[var(--border-line)] grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)] w-11 shrink-0">Gut</span>
            <div className="flex items-center border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              <button
                type="button"
                onClick={() => setGutFilter('all')}
                className={`h-8 px-2.5 text-xs transition-colors cursor-pointer ${
                  gutFilter === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                All
              </button>
              {GUT_FIXES.map((fix) => {
                const avail = fixCounts.gut[fix];
                const muted = onlyWithEntries && avail === 0 && gutFilter !== fix;
                return (
                  <button
                    key={fix}
                    type="button"
                    onClick={() => setGutFilter(gutFilter === fix ? 'all' : fix)}
                    className={`h-8 px-2.5 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      gutFilter === fix
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                        : muted
                          ? 'bg-[var(--bg-input)] text-[var(--text-muted)]/50 hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {fix}
                    {onlyWithEntries && (
                      <span className="ml-1 opacity-65 text-[10px]">{avail}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)] w-11 shrink-0">
              Heart
            </span>
            <div className="flex items-center border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              <button
                type="button"
                onClick={() => setHeartFilter('all')}
                className={`h-8 px-2.5 text-xs transition-colors cursor-pointer ${
                  heartFilter === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                All
              </button>
              {HEART_FIXES.map((fix) => {
                const avail = fixCounts.heart[fix];
                const muted = onlyWithEntries && avail === 0 && heartFilter !== fix;
                return (
                  <button
                    key={fix}
                    type="button"
                    onClick={() => setHeartFilter(heartFilter === fix ? 'all' : fix)}
                    className={`h-8 px-2.5 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      heartFilter === fix
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                        : muted
                          ? 'bg-[var(--bg-input)] text-[var(--text-muted)]/50 hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {fix}
                    {onlyWithEntries && (
                      <span className="ml-1 opacity-65 text-[10px]">{avail}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)] w-11 shrink-0">Head</span>
            <div className="flex items-center border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              <button
                type="button"
                onClick={() => setHeadFilter('all')}
                className={`h-8 px-2.5 text-xs transition-colors cursor-pointer ${
                  headFilter === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                All
              </button>
              {HEAD_FIXES.map((fix) => {
                const avail = fixCounts.head[fix];
                const muted = onlyWithEntries && avail === 0 && headFilter !== fix;
                return (
                  <button
                    key={fix}
                    type="button"
                    onClick={() => setHeadFilter(headFilter === fix ? 'all' : fix)}
                    className={`h-8 px-2.5 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      headFilter === fix
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                        : muted
                          ? 'bg-[var(--bg-input)] text-[var(--text-muted)]/50 hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {fix}
                    {onlyWithEntries && (
                      <span className="ml-1 opacity-65 text-[10px]">{avail}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Exact Builder Match Strip */}
        {exactBuilderMatch && (
          <div className="pt-2.5 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <span className="font-mono text-sm font-medium text-[var(--accent-text)] px-2 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] tabular-nums">
                {exactBuilderMatch.code}
              </span>
              <span className="font-serif text-base font-medium text-[var(--text-primary)]">
                {exactBuilderMatch.title}
              </span>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {exactMatchCount === 0
                  ? 'No published records yet'
                  : `${exactMatchCount} ${exactMatchCount === 1 ? 'record' : 'records'}`}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onlyWithEntries && exactMatchCount === 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyWithEntries(false)}
                  className="h-8 px-2.5 text-xs border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Show unlogged
                </button>
              )}
              <button
                type="button"
                onClick={(e) => openProfile(exactBuilderMatch.code, e.currentTarget)}
                className="h-8 px-3 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open profile
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results Summary */}
      <div className="mt-5 flex items-center justify-between gap-4 text-xs text-[var(--text-muted)] tabular-nums">
        <span>Showing {filteredProfiles.length} of 27 stems</span>
        <span className="hidden sm:inline">
          {layoutMode === 'ledger'
            ? 'Click any row to inspect vectors & records'
            : 'Click or hover any card to inspect Gift/Issue tension & records'}
        </span>
      </div>

      {/* Results */}
      {filteredProfiles.length === 0 ? (
        <div className="mt-4 border border-[var(--border-line)] bg-[var(--bg-bar)] p-10 text-center">
          {exactBuilderMatch ? (
            <>
              <p className="font-serif text-xl text-[var(--text-primary)]">
                No published records for {exactBuilderMatch.code} yet
              </p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Open its profile to inspect the Gift/Issue breakdown or disable &ldquo;With records&rdquo;.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={(e) => openProfile(exactBuilderMatch.code, e.currentTarget)}
                  className="h-9 px-4 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium cursor-pointer"
                >
                  Open {exactBuilderMatch.code} profile
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyWithEntries(false)}
                  className="h-9 px-4 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Disable &ldquo;With records&rdquo;
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="font-serif text-xl text-[var(--text-primary)]">No matching trifix stems</p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Try clearing a center filter or searching another Gift, Issue, or historical alias.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 h-9 px-4 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium cursor-pointer"
              >
                Show all 27
              </button>
            </>
          )}
        </div>
      ) : layoutMode === 'ledger' ? (
        renderLedger(filteredProfiles)
      ) : shouldGroupByGut ? (
        <div className="mt-6 space-y-10">
          {GUT_FIXES.map((gut) => {
            const group = TRITYPE_PROFILES.filter((p) => p.gut === gut);
            const meta = GUT_GROUP_META[gut];
            const groupRecords = group.reduce(
              (sum, p) => sum + (publishedEntriesByTritype.get(p.code)?.length ?? 0),
              0,
            );
            return (
              <div key={gut}>
                <div className="pb-2.5 mb-4 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-3">
                    <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                      {meta.title}
                    </h2>
                    <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                      {groupRecords} {groupRecords === 1 ? 'record' : 'records'}
                    </span>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{meta.subtitle}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {group.map(renderCard)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredProfiles.map(renderCard)}
        </div>
      )}

      {/* Detail Modal */}
      {selectedProfile && (
        <TritypeDetailModal
          profile={selectedProfile}
          matchingEntries={publishedEntriesByTritype.get(selectedProfile.code) ?? []}
          canEdit={canEdit}
          activeStacking={selectedStacking}
          onSelectStacking={setSelectedStacking}
          canPrev={selectedIndex > 0}
          canNext={selectedIndex >= 0 && selectedIndex < navigationList.length - 1}
          onPrev={() => {
            if (selectedIndex > 0) {
              setSelectedCode(navigationList[selectedIndex - 1].code);
              setSelectedStacking(null);
            }
          }}
          onNext={() => {
            if (selectedIndex >= 0 && selectedIndex < navigationList.length - 1) {
              setSelectedCode(navigationList[selectedIndex + 1].code);
              setSelectedStacking(null);
            }
          }}
          onClose={closeProfile}
          onOpenEntry={(entry) => {
            closeProfile();
            onOpenEntry(entry);
          }}
          onLogTritype={onLogTritype}
          onFilterCatalogByTrifix={onFilterCatalogByTrifix}
        />
      )}
    </section>
  );
}

interface TritypeDetailModalProps {
  profile: TritypeProfile;
  matchingEntries: EnneagramEntry[];
  canEdit: boolean;
  activeStacking: string | null;
  onSelectStacking: (stack: string | null) => void;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onOpenEntry: (entry: EnneagramEntry) => void;
  onLogTritype?: (trifix: string) => void;
  onFilterCatalogByTrifix?: (trifix: string) => void;
}

function TritypeDetailModal({
  profile,
  matchingEntries,
  canEdit,
  activeStacking,
  onSelectStacking,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onClose,
  onOpenEntry,
  onLogTritype,
  onFilterCatalogByTrifix,
}: TritypeDetailModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const permutations = getTritypePermutations(profile.code);

  const countsByStacking = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of matchingEntries) {
      const key = entry.trifix.trim();
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [matchingEntries]);

  const maxStackingCount = useMemo(
    () => Math.max(0, ...Object.values(countsByStacking)),
    [countsByStacking],
  );

  const instinctCounts = useMemo(() => {
    const counts = { sp: 0, so: 0, sx: 0 };
    for (const entry of matchingEntries) {
      const lead = entry.instincts.split('/')[0];
      if (lead === 'sp' || lead === 'so' || lead === 'sx') {
        counts[lead] += 1;
      }
    }
    return counts;
  }, [matchingEntries]);

  const visibleEntries = useMemo(() => {
    if (!activeStacking) return matchingEntries;
    return matchingEntries.filter((entry) => entry.trifix.trim() === activeStacking);
  }, [matchingEntries, activeStacking]);

  const groupedVisibleEntries = useMemo(() => {
    if (activeStacking || matchingEntries.length <= 6) return null;
    return permutations
      .map((stack) => ({
        stack,
        items: matchingEntries.filter((entry) => entry.trifix.trim() === stack),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeStacking, matchingEntries, permutations]);

  const defaultLogTrifix = activeStacking ?? permutations[0];

  const fixes = [
    FIX_LENS_MAP[profile.gut],
    FIX_LENS_MAP[profile.heart],
    FIX_LENS_MAP[profile.head],
  ];

  async function handleCopyShareLink() {
    const url = new URL(window.location.href);
    url.searchParams.set('view', 'trifix');
    url.searchParams.set('trifix', profile.code);
    url.searchParams.delete('tritype');
    if (activeStacking) {
      url.searchParams.set('stack', activeStacking);
    } else {
      url.searchParams.delete('stack');
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  function renderEntryCard(entry: EnneagramEntry) {
    return (
      <button
        key={entry.id}
        type="button"
        onClick={() => onOpenEntry(entry)}
        className="flex items-center gap-3 p-2.5 text-left border border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/45 transition-colors cursor-pointer"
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
          <div className="font-medium text-sm text-[var(--text-primary)]">
            {entry.name}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {formatCoreWing(entry.core, entry.wing)} · {formatTrifix(entry.trifix, entry.trifixWings)} · {entry.instincts}
          </div>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
      </button>
    );
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tritype-modal-title"
        className="modal-enter relative w-full max-w-4xl max-h-[90vh] flex flex-col border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="relative px-5 sm:px-7 py-5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-col items-center text-center gap-3 shrink-0">
          <div className="w-full flex justify-end sm:w-auto sm:absolute sm:right-6 sm:top-5 items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              disabled={!canPrev}
              aria-label="Previous trifix stem"
              title="Previous trifix stem"
              className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!canNext}
              aria-label="Next trifix stem"
              title="Next trifix stem"
              className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0 max-w-2xl mx-auto flex flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className="font-mono text-2xl sm:text-3xl font-medium tracking-wider text-[var(--accent-text)] tabular-nums leading-tight">
                {profile.code}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {profile.centerTriad}
              </span>
              {profile.legacyAliases[0] && (
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  · Legacy alias: {profile.legacyAliases[0]}
                </span>
              )}
            </div>
            <h2
              id="tritype-modal-title"
              className="mt-2 font-masthead text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-[1.15] text-balance text-center"
            >
              {profile.title}
            </h2>
            <p className="mt-1.5 font-mono text-xs text-[var(--accent-text)] text-center leading-snug">
              {profile.giftIssueFormula}
            </p>
            <p className="mt-2 text-sm text-[var(--text-secondary)] leading-[1.6] max-w-[60ch] mx-auto text-center">
              {profile.tagline}
            </p>

            {/* Retention / Workflow Action Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                className="h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    Link copied
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    Copy link
                  </>
                )}
              </button>

              {onFilterCatalogByTrifix && activeStacking && (countsByStacking[activeStacking] ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFilterCatalogByTrifix(activeStacking);
                  }}
                  className="h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                >
                  Open {activeStacking} in Catalog
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {onLogTritype && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogTritype(defaultLogTrifix);
                  }}
                  className="h-8 px-3 inline-flex items-center gap-1.5 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium transition-colors cursor-pointer"
                >
                  {canEdit ? (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      {matchingEntries.length === 0
                        ? `Log first ${profile.code} entry`
                        : `Log ${defaultLogTrifix} entry`}
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Suggest a {defaultLogTrifix} figure
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {/* Immediate Gift / Issue Tension + Friction Loop */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-bar)] divide-y divide-[var(--border-line)]">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
              <div className="p-4 sm:p-5 bg-[var(--accent-soft)]">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Functional Gift (When Clear)
                </h3>
                <p className="mt-2 text-sm text-[var(--text-primary)] leading-relaxed editorial-justify">
                  {profile.giftSummary}
                </p>
              </div>
              <div className="p-4 sm:p-5 bg-[var(--bg-input)]">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Structural Issue (When Over-Identified)
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                  {profile.issueSummary}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
              <div className="p-4 sm:p-5">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Primary Friction Loop
                </h3>
                <p className="mt-1.5 font-mono text-xs sm:text-sm text-[var(--accent-text)]">
                  {profile.frictionLoop}
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Operational Distinction
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                  {profile.operationalDistinction}
                </p>
              </div>
            </div>
          </div>

          {/* Core Summary */}
          <div>
            <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              Structural Synthesis
            </h3>
            <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed editorial-justify">
              {profile.summary}
            </p>
          </div>

          {/* Three Centers Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--border-line)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)] bg-[var(--bg-bar)]">
            {fixes.map((fix) => (
              <div key={fix.core} className="p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-[var(--text-muted)]">{fix.center} point</span>
                  <span className="font-mono text-sm font-medium text-[var(--accent-text)] tabular-nums">
                    Type {fix.core}
                  </span>
                </div>
                <p className="mt-1 font-serif text-base font-medium text-[var(--text-primary)]">
                  {fix.label}
                </p>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed editorial-justify">
                  {fix.lens}
                </p>
              </div>
            ))}
          </div>

          {/* Strengths & Blind Spots */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[var(--border-line)] bg-[var(--bg-input)] p-4 sm:p-5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                Constructive Capacities
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)] editorial-justify">
                {profile.strengths.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-1.5 h-1.5 bg-[var(--accent)] shrink-0"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-[var(--border-line)] bg-[var(--bg-input)] p-4 sm:p-5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Fixation Costs &amp; Blind Spots
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)] editorial-justify">
                {profile.blindSpots.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-1.5 h-1.5 border border-[var(--border-strong)] shrink-0"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Stress & Growth */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[var(--border-line)] p-4 sm:p-5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Under Escalation
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                {profile.stressPattern}
              </p>
            </div>

            <div className="border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 sm:p-5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                De-Fixation Direction
              </h3>
              <p className="mt-2 text-sm text-[var(--text-primary)] leading-relaxed editorial-justify">
                {profile.growthFocus}
              </p>
            </div>
          </div>

          {/* Interactive 6 Lead-Order Stackings */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                6 Lead-Order Stackings (Ordered Gift / Issue Vectors)
              </h3>
              <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                <span>Click an order to inspect lead vector &amp; filter entries</span>
                {activeStacking && (
                  <button
                    type="button"
                    onClick={() => onSelectStacking(null)}
                    className="text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    Show all
                  </button>
                )}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 border border-[var(--border-line)] divide-x divide-y sm:divide-y-0 divide-[var(--border-line)]">
              {permutations.map((stack) => {
                const count = countsByStacking[stack] ?? 0;
                const isActive = activeStacking === stack;
                const ordered = getOrderedTritypeBreakdown(stack);
                const fillPct =
                  maxStackingCount > 0 && count > 0
                    ? Math.max(10, Math.round((count / maxStackingCount) * 100))
                    : 0;
                return (
                  <button
                    key={stack}
                    type="button"
                    aria-pressed={isActive}
                    title={ordered ? `${ordered.formula}\n${ordered.orderDistinction}` : stack}
                    onClick={() => onSelectStacking(isActive ? null : stack)}
                    className={`relative p-3 text-center transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : count > 0
                          ? 'bg-[var(--accent-soft)] hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-input)] hover:bg-[var(--bg-hover)]/60'
                    }`}
                  >
                    <div
                      className={`font-mono text-sm font-medium tabular-nums ${
                        isActive
                          ? 'text-[var(--accent-fg)]'
                          : count > 0
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {stack}
                    </div>
                    {ordered && (
                      <div
                        className={`mt-1 text-[10px] leading-tight ${
                          isActive ? 'text-[var(--accent-fg)]/85' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {ordered.leadGift}
                      </div>
                    )}
                    <div
                      className={`mt-1 font-mono text-xs tabular-nums ${
                        isActive ? 'text-[var(--accent-fg)]/85' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {count}
                    </div>
                    {!isActive && fillPct > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 h-[2px] bg-[var(--accent)]"
                        style={{ width: `${fillPct}%` }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {activeStacking && (() => {
              const activeOrdered = getOrderedTritypeBreakdown(activeStacking);
              if (!activeOrdered) return null;
              return (
                <div className="mt-3 p-3.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-xs space-y-1">
                  <div className="font-mono text-[var(--accent-text)] font-medium">
                    Ordered Vector {activeOrdered.orderedCode} · {activeOrdered.formula}
                  </div>
                  <p className="text-[var(--text-primary)] leading-relaxed">
                    {activeOrdered.orderDistinction}
                  </p>
                </div>
              );
            })()}

            {matchingEntries.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)] font-mono tabular-nums">
                <span>Dominant instinct:</span>
                <span>sp {instinctCounts.sp}</span>
                <span>so {instinctCounts.so}</span>
                <span>sx {instinctCounts.sx}</span>
              </div>
            )}
          </div>

          {/* Matching Database Entries */}
          <div className="pt-3 border-t border-[var(--border-line)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {activeStacking
                  ? `Entries in ${activeStacking} (${visibleEntries.length})`
                  : `Entries in Database (${matchingEntries.length})`}
              </h3>
              {activeStacking && (
                <button
                  type="button"
                  onClick={() => onSelectStacking(null)}
                  className="text-xs text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Clear filter
                </button>
              )}
            </div>

            {visibleEntries.length === 0 ? (
              <div className="mt-3 p-6 border border-dashed border-[var(--border-line)] bg-[var(--bg-section)] text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  {activeStacking
                    ? `No ${activeStacking} entries logged yet.`
                    : `No ${profile.code} entries logged yet.`}
                </p>
                {onLogTritype && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLogTritype(defaultLogTrifix);
                    }}
                    className="mt-3.5 h-8 px-3.5 inline-flex items-center gap-1.5 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium cursor-pointer"
                  >
                    {canEdit ? (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        Log first {defaultLogTrifix} entry
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Suggest a {defaultLogTrifix} figure
                      </>
                    )}
                  </button>
                )}
              </div>
            ) : groupedVisibleEntries ? (
              <div className="mt-3 space-y-5">
                {groupedVisibleEntries.map((group) => (
                  <div key={group.stack}>
                    <div className="mb-2 flex items-center justify-between gap-2 pb-1 border-b border-[var(--border-line)]">
                      <span className="font-mono text-xs font-medium text-[var(--accent-text)] tabular-nums">
                        {group.stack}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {group.items.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {group.items.map(renderEntryCard)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {visibleEntries.map(renderEntryCard)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
