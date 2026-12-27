import { BookOpen, ChevronDown, ChevronUp, RotateCcw, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import {
  CENTERS_FURTHER_NOTICE,
  CENTER_LABEL_BY_ID,
  CENTER_OPTIONS,
  CENTER_ORDER,
  type CenterId,
  type CenterTriadSystemId,
  TRIAD_SYSTEMS,
  type TypingToolState,
} from '../../data/typingToolData';
import type { SelectedTraitChip } from '../../lib/toolReadout';
import type { CoreType } from '../../types/enneagram';

type TriadGroupId = 'centers' | CenterTriadSystemId;
type TriadFilterTab = 'all' | TriadGroupId;

interface TriadHint {
  title: string;
  badge?: string;
  text: string;
}

interface TriadWorkbenchProps {
  state: TypingToolState;
  isEditorMode: boolean;
  canUndo: boolean;
  selectedTraits: SelectedTraitChip[];
  timestampTriadCounts: Record<string, number>;
  onToggleCenterExpression: (center: CenterId, type: CoreType) => void;
  onToggleCenterTriad: (
    systemId: CenterTriadSystemId,
    center: CenterId,
    optionId: string,
  ) => void;
  onClearCenters: () => void;
  onClearSystem: (systemId: CenterTriadSystemId) => void;
  onUndo: () => void;
  onClearAll: () => void;
  onRemoveTrait: (chip: SelectedTraitChip) => void;
  onApplyVideoEvidence: () => void;
}

const DEFAULT_HINT: TriadHint = {
  title: 'How to read each row',
  text: 'Hover or focus any cue to preview its triad definition before selecting. Picking 2 or 3 cues narrows your likely core.',
};

const GROUP_SHORT_LABELS: Record<TriadGroupId, string> = {
  centers: 'Centers',
  objectRelations: 'Object-Relations',
  hornevian: 'Hornevian',
  harmonic: 'Harmonic',
};

const GROUP_AXIS_EXPLANATIONS: Record<TriadGroupId, string> = {
  centers:
    'Centers of Intelligence: Heart (shame & image), Head (fear & certainty), Gut (anger & autonomy).',
  objectRelations:
    'How each type relates to unmet core needs: Attachment (adapt), Frustration (ideal), or Rejection (self-rely).',
  hornevian:
    'Social stance under pressure: Assertive (move against), Compliant (move toward duty), or Withdrawn (move away).',
  harmonic:
    'How each type copes with conflict and loss: Positive (reframe), Competency (bracket feeling), or Reactive (express directly).',
};

export function TriadWorkbench({
  state,
  isEditorMode,
  canUndo,
  selectedTraits,
  timestampTriadCounts,
  onToggleCenterExpression,
  onToggleCenterTriad,
  onClearCenters,
  onClearSystem,
  onUndo,
  onClearAll,
  onRemoveTrait,
  onApplyVideoEvidence,
}: TriadWorkbenchProps) {
  const [openGuideId, setOpenGuideId] = useState<TriadGroupId | null>(null);
  const [activeTab, setActiveTab] = useState<TriadFilterTab>('all');
  const [compareSelectedOnly, setCompareSelectedOnly] = useState(false);
  const [hoveredHint, setHoveredHint] = useState<TriadHint | null>(null);

  // On narrow screens, open only the first group on first paint so visitors are not hit with 36+ dense buttons at once.
  const [openGroups, setOpenGroups] = useState<Record<TriadGroupId, boolean>>(() => {
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 768;
    return {
      centers: true,
      objectRelations: !isNarrow,
      hornevian: !isNarrow,
      harmonic: !isNarrow,
    };
  });

  const centersCount = CENTER_ORDER.filter((c) => Boolean(state.centersByCenter[c])).length;
  const hasAnyCentersSelection = centersCount > 0;
  const evidenceEntries = Object.entries(timestampTriadCounts).sort((a, b) => b[1] - a[1]);

  const groupCounts: Record<TriadGroupId, number> = {
    centers: centersCount,
    objectRelations: CENTER_ORDER.filter((c) =>
      Boolean(state.triadsByCenter.objectRelations[c]),
    ).length,
    hornevian: CENTER_ORDER.filter((c) => Boolean(state.triadsByCenter.hornevian[c])).length,
    harmonic: CENTER_ORDER.filter((c) => Boolean(state.triadsByCenter.harmonic[c])).length,
  };

  function toggleGuide(id: TriadGroupId) {
    setOpenGuideId((prev) => (prev === id ? null : id));
  }

  function toggleGroupOpen(id: TriadGroupId) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleSelectTab(tab: TriadFilterTab) {
    setActiveTab(tab);
    if (tab !== 'all') {
      setOpenGroups((prev) => ({ ...prev, [tab]: true }));
    }
  }

  const isCompareActive = compareSelectedOnly && selectedTraits.length > 0;
  const activeHint = hoveredHint ?? DEFAULT_HINT;

  const showCentersGroup =
    (activeTab === 'all' || activeTab === 'centers') &&
    (!isCompareActive || groupCounts.centers > 0);

  const visibleTriadSystems = TRIAD_SYSTEMS.filter(
    (system) =>
      (activeTab === 'all' || activeTab === system.id) &&
      (!isCompareActive || groupCounts[system.id] > 0),
  );

  return (
    <div className="space-y-4 min-w-0">
      {/* Video Triad Evidence Strip (Editor mode only) */}
      {isEditorMode && evidenceEntries.length > 0 && (
        <div className="px-4 py-3 border border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-[var(--text-muted)]">
              Triad evidence from saved clips
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-primary)] font-mono tabular-nums break-words">
              {evidenceEntries
                .slice(0, 6)
                .map(([label, count]) => `${label} (${count})`)
                .join(' · ')}
            </p>
          </div>
          <button
            type="button"
            onClick={onApplyVideoEvidence}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Use these suggestions
          </button>
        </div>
      )}

      {/* Quick Pick / Compare Bar */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-section)] p-3 sm:px-4 space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)] whitespace-nowrap">
              Quick Selection
            </span>
            <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums whitespace-nowrap">
              {selectedTraits.length} selected
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCompareSelectedOnly((prev) => !prev)}
              disabled={selectedTraits.length === 0}
              aria-pressed={isCompareActive}
              className={`px-2.5 py-1 text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isCompareActive
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {isCompareActive ? 'Showing selected' : 'Compare'}
            </button>
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3 h-3" />
              Undo
            </button>
            <button
              type="button"
              onClick={() => {
                setCompareSelectedOnly(false);
                onClearAll();
              }}
              disabled={selectedTraits.length === 0}
              className="px-2.5 py-1 text-[11px] font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Clear
            </button>
          </div>
        </div>

        {selectedTraits.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Pick 2 to 3 triad cues that stand out most. Your Likely Core and summary update
            immediately.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {selectedTraits.slice(0, 12).map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => onRemoveTrait(chip)}
                onMouseEnter={() =>
                  setHoveredHint({
                    title: `${chip.axisTitle} · ${chip.label}`,
                    badge: `Type ${chip.typeCode}`,
                    text: chip.summary,
                  })
                }
                onFocus={() =>
                  setHoveredHint({
                    title: `${chip.axisTitle} · ${chip.label}`,
                    badge: `Type ${chip.typeCode}`,
                    text: chip.summary,
                  })
                }
                title="Click to remove trait"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] border border-[var(--accent-border)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer max-w-full"
              >
                <span className="truncate">
                  {chip.kind === 'center' ? CENTER_LABEL_BY_ID[chip.center] : chip.label}
                </span>
                <span className="font-mono text-[var(--accent-text)] tabular-nums shrink-0">
                  {chip.kind === 'center' ? `Type ${chip.typeCode}` : chip.typeCode}
                </span>
                <X className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Helper Microcopy Strip (stable height to avoid layout shift) */}
      <div
        role="status"
        aria-live="polite"
        className="border border-[var(--border-line)] bg-[var(--bg-surface)] px-3.5 py-2.5 min-h-[56px] flex flex-col justify-center gap-0.5"
      >
        <div className="flex items-baseline justify-between gap-2 min-w-0">
          <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--accent-text)] truncate">
            {activeHint.title}
          </span>
          {activeHint.badge && (
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
              {activeHint.badge}
            </span>
          )}
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {activeHint.text}
        </p>
      </div>

      {/* Group Filter Tabs (compact & scrollable on narrow viewports) */}
      <div
        role="tablist"
        aria-label="Triad systems"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {(
          [
            { id: 'all', label: 'All triads', count: selectedTraits.length, max: 12 },
            { id: 'centers', label: GROUP_SHORT_LABELS.centers, count: groupCounts.centers, max: 3 },
            {
              id: 'objectRelations',
              label: GROUP_SHORT_LABELS.objectRelations,
              count: groupCounts.objectRelations,
              max: 3,
            },
            {
              id: 'hornevian',
              label: GROUP_SHORT_LABELS.hornevian,
              count: groupCounts.hornevian,
              max: 3,
            },
            {
              id: 'harmonic',
              label: GROUP_SHORT_LABELS.harmonic,
              count: groupCounts.harmonic,
              max: 3,
            },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(tab.id)}
              onMouseEnter={() => {
                if (tab.id !== 'all') {
                  setHoveredHint({
                    title: tab.label,
                    badge: `${tab.count} of ${tab.max} picked`,
                    text: GROUP_AXIS_EXPLANATIONS[tab.id],
                  });
                }
              }}
              className={`min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                isActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {tab.label}
              <span className="ml-1.5 font-mono text-[11px] opacity-80">
                {tab.count}/{tab.max}
              </span>
            </button>
          );
        })}
      </div>

      {/* Column Header Bar on Desktop */}
      <div className="hidden md:grid md:grid-cols-12 gap-3 px-1 pb-2 border-b border-[var(--border-line)]">
        <div className="md:col-span-3 text-xs font-medium text-[var(--text-muted)]">
          Triad System
        </div>
        {CENTER_OPTIONS.map((center) => (
          <div
            key={center.id}
            className="md:col-span-3 flex items-baseline justify-between gap-2 px-1"
          >
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {center.label}
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              {center.types.join(' ')}
              {isEditorMode && timestampTriadCounts[center.label]
                ? ` · ${timestampTriadCounts[center.label]}c`
                : ''}
            </span>
          </div>
        ))}
      </div>

      {/* Empty Compare Guard */}
      {isCompareActive && !showCentersGroup && visibleTriadSystems.length === 0 && (
        <div className="p-5 border border-[var(--border-line)] bg-[var(--bg-surface)] text-center space-y-2">
          <p className="text-xs text-[var(--text-secondary)]">
            No traits picked in this group yet.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab('all');
              setCompareSelectedOnly(false);
            }}
            className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
          >
            Show all groups
          </button>
        </div>
      )}

      {/* Group 1: Centers of Intelligence */}
      {showCentersGroup && (
        <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
            {/* Row Label & Collapsible Control */}
            <div className="md:col-span-3 p-3.5 bg-[var(--bg-section)] flex flex-col justify-between gap-2">
              <div
                  onMouseEnter={() =>
                    setHoveredHint({
                      title: '1. Centers of Intelligence',
                      badge: `${centersCount}/3 picked`,
                      text: GROUP_AXIS_EXPLANATIONS.centers,
                    })
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggleGroupOpen('centers')}
                    aria-expanded={openGroups.centers}
                    className="w-full flex items-start justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums shrink-0">
                        1.
                      </span>
                      <h2 className="font-serif text-base font-medium text-[var(--text-primary)] leading-snug">
                        Centers of Intelligence
                      </h2>
                    </div>
                    <span className="text-[var(--text-muted)] shrink-0 mt-0.5 md:hidden">
                      {openGroups.centers ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    Heart (shame), Head (fear), Gut (anger)
                  </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => toggleGuide('centers')}
                  aria-expanded={openGuideId === 'centers'}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  Guide
                  {openGuideId === 'centers' ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleGroupOpen('centers')}
                    className="hidden md:inline-flex items-center gap-0.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {openGroups.centers ? 'Hide' : 'Show'}
                  </button>
                  {hasAnyCentersSelection && (
                    <button
                      type="button"
                      onClick={onClearCenters}
                      className="text-[11px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 3 Center Cells */}
            {openGroups.centers &&
              CENTER_OPTIONS.map((option) => {
                const selectedType = state.centersByCenter[option.id];
                if (isCompareActive && !selectedType) {
                  return (
                    <div
                      key={option.id}
                      className="hidden md:flex md:col-span-3 p-3 items-center justify-center text-[11px] text-[var(--text-muted)]"
                    >
                      Not picked
                    </div>
                  );
                }

                const expressionsToShow = isCompareActive
                  ? option.expressions.filter((expr) => expr.type === selectedType)
                  : option.expressions;

                return (
                  <div key={option.id} className="md:col-span-3 p-2.5 space-y-1.5 min-w-0">
                    <p className="md:hidden text-[11px] font-medium text-[var(--text-muted)] pb-1 border-b border-[var(--border-line)]">
                      {option.label} ({option.types.join(' ')})
                    </p>
                    <div
                      className={
                        expressionsToShow.length === 1
                          ? 'grid grid-cols-1 gap-1.5'
                          : 'grid grid-cols-3 gap-1.5'
                      }
                    >
                      {expressionsToShow.map((expr) => {
                        const isSelected = selectedType === expr.type;
                        const isDimmed = Boolean(selectedType) && !isSelected;
                        return (
                          <button
                            key={expr.id}
                            type="button"
                            onClick={() => onToggleCenterExpression(option.id, expr.type)}
                            onMouseEnter={() =>
                              setHoveredHint({
                                title: `${option.label} Center · Type ${expr.type}`,
                                badge: `Type ${expr.type}`,
                                text: option.summary,
                              })
                            }
                            onFocus={() =>
                              setHoveredHint({
                                title: `${option.label} Center · Type ${expr.type}`,
                                badge: `Type ${expr.type}`,
                                text: option.summary,
                              })
                            }
                            aria-label={`${option.label} Center Type ${expr.type}`}
                            aria-pressed={isSelected}
                            className={`w-full min-h-[48px] sm:min-h-[44px] px-2 py-2 rounded-xs border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                : isDimmed
                                  ? 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] opacity-55 hover:opacity-100 hover:border-[var(--border-strong)]'
                                  : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <span
                              className={`font-mono text-[10px] uppercase tracking-[0.06em] leading-none ${
                                isSelected ? 'text-[var(--accent-fg)]/80' : 'text-[var(--text-muted)]'
                              }`}
                            >
                              Type
                            </span>
                            <span
                              className={`font-serif text-base font-medium tabular-nums leading-none ${
                                isSelected ? 'text-[var(--accent-fg)]' : 'text-[var(--accent-text)]'
                              }`}
                            >
                              {expr.type}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

            {!openGroups.centers && (
              <div className="md:col-span-9 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span>
                  {centersCount > 0
                    ? `${centersCount} of 3 picked in Centers of Intelligence`
                    : 'Collapsed · tap to choose Heart, Head, or Gut cues'}
                </span>
                <button
                  type="button"
                  onClick={() => toggleGroupOpen('centers')}
                  className="text-[11px] font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Expand
                </button>
              </div>
            )}
          </div>

          {/* Collapsible Reference Drawer */}
          {openGuideId === 'centers' && (
            <div className="p-4 border-t border-[var(--border-line)] bg-[var(--bg-section)] space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {CENTER_OPTIONS.map((option) => (
                  <div
                    key={option.id}
                    className="p-3 border border-[var(--border-line)] bg-[var(--bg-surface)] space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--text-primary)]">
                        {option.label} · {option.types.join(' ')}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">{option.emotion}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {option.summary}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {CENTERS_FURTHER_NOTICE}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Groups 2-4: Object-relations, Hornevian, Harmonic */}
      {visibleTriadSystems.map((system) => {
        const pickedCount = groupCounts[system.id];
        const hasAnyInSystem = pickedCount > 0;
        const isGuideOpen = openGuideId === system.id;
        const isGroupOpen = openGroups[system.id];

        return (
          <div key={system.id} className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
            <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
              {/* Row Label */}
              <div className="md:col-span-3 p-3.5 bg-[var(--bg-section)] flex flex-col justify-between gap-2">
                <div
                  onMouseEnter={() =>
                    setHoveredHint({
                      title: `${system.index}. ${system.title}`,
                      badge: `${pickedCount}/3 picked`,
                      text: GROUP_AXIS_EXPLANATIONS[system.id],
                    })
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggleGroupOpen(system.id)}
                    aria-expanded={isGroupOpen}
                    className="w-full flex items-start justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums shrink-0">
                        {system.index}.
                      </span>
                      <h2 className="font-serif text-base font-medium text-[var(--text-primary)] leading-snug">
                        {system.title}
                      </h2>
                    </div>
                    <span className="text-[var(--text-muted)] shrink-0 mt-0.5 md:hidden">
                      {isGroupOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {system.options.map((o) => o.label).join(' · ')}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleGuide(system.id)}
                    aria-expanded={isGuideOpen}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-3 h-3" />
                    Guide
                    {isGuideOpen ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleGroupOpen(system.id)}
                      className="hidden md:inline-flex items-center gap-0.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {isGroupOpen ? 'Hide' : 'Show'}
                    </button>
                    {hasAnyInSystem && (
                      <button
                        type="button"
                        onClick={() => onClearSystem(system.id)}
                        className="text-[11px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 3 Center Cells */}
              {isGroupOpen &&
                CENTER_ORDER.map((center) => {
                  const selectedOptionId = state.triadsByCenter[system.id][center];
                  const centerMeta = CENTER_OPTIONS.find((item) => item.id === center);

                  if (isCompareActive && !selectedOptionId) {
                    return (
                      <div
                        key={center}
                        className="hidden md:flex md:col-span-3 p-3 items-center justify-center text-[11px] text-[var(--text-muted)]"
                      >
                        Not picked
                      </div>
                    );
                  }

                  const optionsToShow = isCompareActive
                    ? system.options.filter((option) => option.id === selectedOptionId)
                    : system.options;

                  return (
                    <div key={center} className="md:col-span-3 p-2.5 space-y-1.5 min-w-0">
                      <p className="md:hidden text-[11px] font-medium text-[var(--text-muted)] pb-1 border-b border-[var(--border-line)]">
                        {centerMeta?.label} ({centerMeta?.types.join(' ')})
                      </p>
                      {optionsToShow.map((option) => {
                        const isSelected = selectedOptionId === option.id;
                        const isDimmed = Boolean(selectedOptionId) && !isSelected;
                        const matchingType = option.byCenter[center];
                        const clipCount = isEditorMode
                          ? timestampTriadCounts[option.label] ?? 0
                          : 0;

                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => onToggleCenterTriad(system.id, center, option.id)}
                            onMouseEnter={() =>
                              setHoveredHint({
                                title: `${CENTER_LABEL_BY_ID[center]} · ${option.label}`,
                                badge: `Type ${matchingType}`,
                                text: option.summary,
                              })
                            }
                            onFocus={() =>
                              setHoveredHint({
                                title: `${CENTER_LABEL_BY_ID[center]} · ${option.label}`,
                                badge: `Type ${matchingType}`,
                                text: option.summary,
                              })
                            }
                            aria-pressed={isSelected}
                            className={`w-full min-h-[42px] sm:min-h-0 px-3 sm:px-2.5 py-2.5 sm:py-2 rounded-xs border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                : isDimmed
                                  ? 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] opacity-55 hover:opacity-100 hover:border-[var(--border-strong)]'
                                  : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="min-w-0 flex items-baseline gap-1.5">
                              <span className="text-xs font-medium leading-snug truncate">
                                {option.label}
                              </span>
                              {clipCount > 0 && (
                                <span
                                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                    isSelected
                                      ? 'text-[var(--accent-fg)]/80'
                                      : 'text-[var(--accent-text)]'
                                  }`}
                                >
                                  {clipCount}c
                                </span>
                              )}
                            </div>
                            <span
                              className={`font-serif text-base font-medium tabular-nums leading-none shrink-0 ${
                                isSelected
                                  ? 'text-[var(--accent-fg)]'
                                  : 'text-[var(--accent-text)]'
                              }`}
                            >
                              {matchingType}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}

              {!isGroupOpen && (
                <div className="md:col-span-9 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <span>
                    {pickedCount > 0
                      ? `${pickedCount} of 3 picked in ${system.title}`
                      : `Collapsed · tap to explore ${system.title.toLowerCase()} cues`}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleGroupOpen(system.id)}
                    className="text-[11px] font-medium text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Expand
                  </button>
                </div>
              )}
            </div>

            {/* Collapsible Reference Drawer */}
            {isGuideOpen && (
              <div className="p-4 border-t border-[var(--border-line)] bg-[var(--bg-section)] space-y-3">
                {system.introSummary && (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {system.introSummary}
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {system.options.map((option) => (
                    <div
                      key={option.id}
                      className="p-3 border border-[var(--border-line)] bg-[var(--bg-surface)] space-y-1.5"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          {option.label}
                        </span>
                        <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                          {option.types.join(' ')}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {option.summary}
                      </p>
                    </div>
                  ))}
                </div>
                {system.furtherNotice && (
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    {system.furtherNotice}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
