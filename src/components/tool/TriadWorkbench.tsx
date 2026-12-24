import { BookOpen, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  CENTERS_FURTHER_NOTICE,
  CENTER_OPTIONS,
  CENTER_ORDER,
  type CenterId,
  type CenterTriadSystemId,
  TRIAD_SYSTEMS,
  type TypingToolState,
} from '../../data/typingToolData';
import type { CoreType } from '../../types/enneagram';

interface TriadWorkbenchProps {
  state: TypingToolState;
  canEdit: boolean;
  timestampTriadCounts: Record<string, number>;
  onToggleCenterExpression: (center: CenterId, type: CoreType) => void;
  onToggleCenterTriad: (
    systemId: CenterTriadSystemId,
    center: CenterId,
    optionId: string,
  ) => void;
  onClearCenters: () => void;
  onClearSystem: (systemId: CenterTriadSystemId) => void;
  onApplyVideoEvidence: () => void;
}

export function TriadWorkbench({
  state,
  canEdit,
  timestampTriadCounts,
  onToggleCenterExpression,
  onToggleCenterTriad,
  onClearCenters,
  onClearSystem,
  onApplyVideoEvidence,
}: TriadWorkbenchProps) {
  const [openGuideId, setOpenGuideId] = useState<'centers' | CenterTriadSystemId | null>(null);

  const hasAnyCentersSelection = CENTER_ORDER.some((c) => Boolean(state.centersByCenter[c]));
  const evidenceEntries = Object.entries(timestampTriadCounts).sort((a, b) => b[1] - a[1]);

  function toggleGuide(id: 'centers' | CenterTriadSystemId) {
    setOpenGuideId((prev) => (prev === id ? null : id));
  }

  return (
    <div className="space-y-5">
      {/* Video Triad Evidence Strip (Admin only, when clips have triad points tagged) */}
      {canEdit && evidenceEntries.length > 0 && (
        <div className="px-4 py-3 border border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-[var(--text-muted)]">
              Triad cues from logged clips
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-primary)] font-mono tabular-nums">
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
            Apply top cues
          </button>
        </div>
      )}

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
              {timestampTriadCounts[center.label]
                ? ` · ${timestampTriadCounts[center.label]}c`
                : ''}
            </span>
          </div>
        ))}
      </div>

      {/* Row 1: 1. Centers of Intelligences */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
          {/* Row Label */}
          <div className="md:col-span-3 p-3.5 bg-[var(--bg-section)] flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">1.</span>
                <h2 className="font-serif text-base font-medium text-[var(--text-primary)] leading-snug">
                  Centers of Intelligences
                </h2>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Heart (Shame), Head (Fear), Gut (Anger)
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

          {/* 3 Center Cells */}
          {CENTER_OPTIONS.map((option) => {
            const selectedType = state.centersByCenter[option.id];
            return (
              <div key={option.id} className="md:col-span-3 p-2.5 space-y-1.5">
                <p className="md:hidden text-[11px] font-medium text-[var(--text-muted)] pb-1 border-b border-[var(--border-line)]">
                  {option.label} ({option.types.join(' ')})
                </p>
                {option.expressions.map((expr) => {
                  const isSelected = selectedType === expr.type;
                  const isDimmed = Boolean(selectedType) && !isSelected;
                  return (
                    <button
                      key={expr.id}
                      type="button"
                      onClick={() => onToggleCenterExpression(option.id, expr.type)}
                      aria-pressed={isSelected}
                      className={`w-full px-2.5 py-2 rounded-xs border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                          : isDimmed
                            ? 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] opacity-55 hover:opacity-100 hover:border-[var(--border-strong)]'
                            : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className="text-xs leading-snug">{expr.label}</span>
                      <span
                        className={`font-serif text-base font-medium tabular-nums leading-none shrink-0 ${
                          isSelected ? 'text-[var(--accent-fg)]' : 'text-[var(--accent-text)]'
                        }`}
                      >
                        {expr.type}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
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

      {/* Rows 2–4: Object-relations, Hornevian, Harmonic */}
      {TRIAD_SYSTEMS.map((system) => {
        const hasAnyInSystem = CENTER_ORDER.some((c) => Boolean(state.triadsByCenter[system.id][c]));
        const isGuideOpen = openGuideId === system.id;

        return (
          <div key={system.id} className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
            <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
              {/* Row Label */}
              <div className="md:col-span-3 p-3.5 bg-[var(--bg-section)] flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                      {system.index}.
                    </span>
                    <h2 className="font-serif text-base font-medium text-[var(--text-primary)] leading-snug">
                      {system.title}
                    </h2>
                  </div>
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

              {/* 3 Center Cells */}
              {CENTER_ORDER.map((center) => {
                const selectedOptionId = state.triadsByCenter[system.id][center];
                const centerMeta = CENTER_OPTIONS.find((item) => item.id === center);

                return (
                  <div key={center} className="md:col-span-3 p-2.5 space-y-1.5">
                    <p className="md:hidden text-[11px] font-medium text-[var(--text-muted)] pb-1 border-b border-[var(--border-line)]">
                      {centerMeta?.label} ({centerMeta?.types.join(' ')})
                    </p>
                    {system.options.map((option) => {
                      const isSelected = selectedOptionId === option.id;
                      const isDimmed = Boolean(selectedOptionId) && !isSelected;
                      const matchingType = option.byCenter[center];
                      const clipCount = canEdit ? timestampTriadCounts[option.label] ?? 0 : 0;

                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => onToggleCenterTriad(system.id, center, option.id)}
                          aria-pressed={isSelected}
                          className={`w-full px-2.5 py-2 rounded-xs border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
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
                                className={`font-mono text-[10px] tabular-nums shrink-0 ${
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
                              isSelected ? 'text-[var(--accent-fg)]' : 'text-[var(--accent-text)]'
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
