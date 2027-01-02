import { useEffect, useState } from 'react';
import {
  CORE_META,
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  INSTINCTS,
  formatCoreWing,
  getValidWingsForCore,
  isIncompleteTrifixCode,
  parseTrifixCode,
} from '../../lib/validation';
import type { CoreType, InstinctStacking, WingType } from '../../types/enneagram';
import {
  FIXATION_STEP_CODES,
  FIXATION_STEP_META,
  FIXATION_STEPS_THEORY_SUMMARY,
  type FixationStepCode,
  MOVEMENT_LINES,
  type OrderedFixSpec,
  WOM_THEORY_SUMMARY,
  getValidWingsForPoint,
} from '../../lib/movementTheory';
import {
  INSTINCT_INFO,
  INSTINCT_ROLES,
  INSTINCT_ROLE_LABEL,
  type InstinctCode,
  type InstinctRole,
  MATRIX_ROWS,
  type TypingToolState,
  getExactTriadLabelsForType,
} from '../../data/typingToolData';

interface CoreTrifixInstinctsPanelProps {
  state: TypingToolState;
  matchByType: Record<CoreType, { matched: number; total: number; isExact: boolean }>;
  validWings: CoreType[];
  trifixDisplay: string;
  orderedFixes: OrderedFixSpec[];
  wingsOfMovementLines: string[];
  fixationStepsDisplay: string;
  hasAnyInstinctSelection: boolean;
  compartmentalizedInstinct: InstinctCode | null;
  onSelectCore: (type: CoreType) => void;
  onSetCoreWing: (wing: WingType) => void;
  includeTrifix?: boolean;
  onToggleIncludeTrifix?: (nextInclude: boolean) => void;
  onSetCenterFix: (center: 'Gut' | 'Heart' | 'Head', value: CoreType) => void;
  onSetCenterFixWing: (center: 'Gut' | 'Heart' | 'Head', wing: WingType) => void;
  onApplyTrifixCode?: (rawCode: string) => { ok: true } | { ok: false; error: string };
  onSetWomWing: (fix: CoreType, slot: 'first' | 'second', wing: WingType) => void;
  onClearWom: () => void;
  onSetFixationStep: (fix: CoreType, slot: 'start' | 'end', step: FixationStepCode | '') => void;
  onClearFixationSteps: () => void;
  onToggleInstinctRole: (code: InstinctCode, role: InstinctRole) => void;
  onToggleInstinctStack: (stack: InstinctStacking) => void;
  onClearInstincts: () => void;
  onUpdateCoreEvidence: (coreEvidence: string) => void;
  onUpdateTrifixEvidence: (trifixEvidence: string) => void;
  onUpdateNotes: (notes: string) => void;
  onUpdateSubtypeNotes: (subtypeNotes: string) => void;
}

export function CoreTrifixInstinctsPanel({
  state,
  matchByType,
  validWings,
  trifixDisplay,
  orderedFixes,
  wingsOfMovementLines,
  fixationStepsDisplay,
  hasAnyInstinctSelection,
  compartmentalizedInstinct,
  onSelectCore,
  onSetCoreWing,
  includeTrifix = true,
  onToggleIncludeTrifix,
  onSetCenterFix,
  onSetCenterFixWing,
  onApplyTrifixCode,
  onSetWomWing,
  onClearWom,
  onSetFixationStep,
  onClearFixationSteps,
  onToggleInstinctRole,
  onToggleInstinctStack,
  onClearInstincts,
  onUpdateCoreEvidence,
  onUpdateTrifixEvidence,
  onUpdateNotes,
  onUpdateSubtypeNotes,
}: CoreTrifixInstinctsPanelProps) {
  const [trifixFocused, setTrifixFocused] = useState(false);
  const [trifixDraft, setTrifixDraft] = useState('');
  const [trifixError, setTrifixError] = useState<string | null>(null);
  const currentTrifixCode = includeTrifix
    ? orderedFixes
        .map((f) => formatCoreWing(f.fix, f.wing))
        .join(orderedFixes.some((f) => Boolean(f.wing)) ? '-' : '')
    : '';

  useEffect(() => {
    if (!trifixFocused) {
      setTrifixDraft(currentTrifixCode);
      setTrifixError(null);
    }
  }, [currentTrifixCode, trifixFocused]);

  return (
    <div className="space-y-6">
      {/* Core & Wing */}
      <div className="space-y-2.5">
        <div className="pb-1.5 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">
            Core &amp; Wing
          </h2>
          <span className="font-mono text-xs font-medium text-[var(--accent-text)] tabular-nums">
            {state.core ? formatCoreWing(state.core, state.wing) : 'Unselected'}
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
          {MATRIX_ROWS.flat().map((type) => {
            const isSelected = state.core === type;
            const match = matchByType[type];
            const isExact = match.isExact;
            const isMuted = match.total > 0 && !isExact && !isSelected;

            return (
              <button
                key={type}
                type="button"
                onClick={() => onSelectCore(type)}
                aria-pressed={isSelected}
                className={`py-2 rounded-sm border flex flex-col items-center justify-center transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                    : isExact
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] hover:border-[var(--accent)]'
                      : isMuted
                        ? 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-muted)] opacity-50 hover:opacity-100 hover:border-[var(--border-strong)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="font-serif text-2xl font-medium tabular-nums leading-tight">
                  {type}
                </span>
                {match.total > 0 && (
                  <span
                    className={`mt-1.5 font-mono text-[11px] tabular-nums ${
                      isSelected
                        ? 'text-[var(--accent-fg)]/80'
                        : isExact
                          ? 'text-[var(--accent-text)]'
                          : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {match.matched}/{match.total}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {state.core && (
          <div className="pt-3 border-t border-[var(--border-line)] flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--text-muted)] mr-1">Wing</span>
            <button
              type="button"
              onClick={() => onSetCoreWing('')}
              className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-mono rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
                state.wing === ''
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              None
            </button>
            {validWings.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onSetCoreWing(w)}
                className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-mono rounded-sm border transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  state.wing === w
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {state.core}w{w}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Trifix */}
      <div data-tour="typing-scope" className="pt-4 border-t border-[var(--border-line)] space-y-2.5">
        <div className="pb-1.5 border-b border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">Trifix</h2>
            <span
              className={`font-mono text-xs font-medium tabular-nums ${
                includeTrifix ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {includeTrifix ? trifixDisplay || 'Unset' : 'Core only (optional)'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onToggleIncludeTrifix && (
              <button
                type="button"
                onClick={() => onToggleIncludeTrifix(!includeTrifix)}
                className="text-[11px] font-mono text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
              >
                {includeTrifix ? 'Switch to Core only' : '+ Add trifix'}
              </button>
            )}
            {includeTrifix && onApplyTrifixCode && (
              <div className="flex flex-col items-end gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {orderedFixes.map((f) => CORE_META[f.fix].center).join(' · ')}
                  </span>
                  <input
                    type="text"
                    value={trifixFocused ? trifixDraft : currentTrifixCode}
                    onFocus={() => {
                      setTrifixFocused(true);
                      setTrifixDraft(currentTrifixCode);
                    }}
                    onBlur={() => {
                      setTrifixFocused(false);
                      setTrifixError(null);
                      setTrifixDraft(currentTrifixCode);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setTrifixError(null);
                        setTrifixDraft(currentTrifixCode);
                        setTrifixFocused(false);
                        e.currentTarget.blur();
                      } else if (e.key === 'Enter') {
                        e.preventDefault();
                        const trimmed = trifixDraft.trim();
                        if (!trimmed) {
                          e.currentTarget.blur();
                          return;
                        }
                        const parsed = parseTrifixCode(trimmed);
                        if (!parsed.ok) {
                          setTrifixError(parsed.error);
                          return;
                        }
                        const res = onApplyTrifixCode(trimmed);
                        if (!res.ok) {
                          setTrifixError(res.error);
                          return;
                        }
                        setTrifixError(null);
                        setTrifixFocused(false);
                        e.currentTarget.blur();
                      }
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTrifixDraft(val);
                      if (!val.trim()) {
                        setTrifixError(null);
                        return;
                      }
                      const parsed = parseTrifixCode(val);
                      if (!parsed.ok) {
                        if (isIncompleteTrifixCode(val)) {
                          setTrifixError(null);
                          return;
                        }
                        setTrifixError(parsed.error);
                        return;
                      }
                      setTrifixError(null);
                      const res = onApplyTrifixCode(val);
                      if (!res.ok) setTrifixError(res.error);
                    }}
                    placeholder="972 or 9w8-7w8-2w3"
                    aria-label="Enter trifix code in stacking order"
                    aria-invalid={Boolean(trifixError)}
                    className={`w-44 px-2 py-1 text-xs font-mono bg-[var(--bg-input)] text-[var(--text-primary)] border focus:outline-none tabular-nums placeholder:text-[var(--text-muted)] ${
                      trifixError
                        ? 'border-[var(--danger-border)]'
                        : 'border-[var(--border-line)] focus:border-[var(--accent)]'
                    }`}
                  />
                </div>
                {trifixError && (
                  <span className="font-mono text-[10px] text-[var(--danger-text)]">{trifixError}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {!includeTrifix ? (
          <div className="p-3 border border-[var(--border-line)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              Core-only mode active: this profile can be saved without a three-type trifix pattern.
            </span>
            {onToggleIncludeTrifix && (
              <button
                type="button"
                onClick={() => onToggleIncludeTrifix(true)}
                className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
              >
                + Add trifix
              </button>
            )}
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                center: 'Heart' as const,
                label: 'Heart',
                types: HEART_TYPES,
                value: state.heartFix,
                wing: state.heartWing,
              },
              {
                center: 'Head' as const,
                label: 'Head',
                types: HEAD_TYPES,
                value: state.headFix,
                wing: state.headWing,
              },
              {
                center: 'Gut' as const,
                label: 'Gut',
                types: GUT_TYPES,
                value: state.gutFix,
                wing: state.gutWing,
              },
            ] as const
          ).map(({ center, label, types, value, wing }) => {
            const fixWings = getValidWingsForCore(value);
            return (
              <div key={center} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
                  <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                    {formatCoreWing(value, wing)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {types.map((t) => {
                    const isSelected = value === t;
                    const isCoreFix = state.core === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => onSetCenterFix(center, t)}
                        aria-pressed={isSelected}
                        className={`py-3 rounded-sm border transition-colors cursor-pointer flex flex-col items-center justify-center ${
                          isSelected
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span className="font-serif text-2xl font-medium tabular-nums leading-none">
                          {t}
                        </span>
                        {isCoreFix && (
                          <span
                            className={`mt-1 text-[10px] font-mono ${
                              isSelected ? 'text-[var(--accent-fg)]/80' : 'text-[var(--accent-text)]'
                            }`}
                          >
                            core
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetCenterFixWing(center, '')}
                    aria-pressed={wing === ''}
                    className={`py-1.5 px-1 text-[11px] font-mono rounded-xs border transition-colors cursor-pointer ${
                      wing === ''
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] font-medium'
                        : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    No w
                  </button>
                  {fixWings.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onSetCenterFixWing(center, wing === w ? '' : w)}
                      aria-pressed={wing === w}
                      className={`py-1.5 px-1 text-[11px] font-mono rounded-xs border transition-colors cursor-pointer tabular-nums ${
                        wing === w
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                          : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {value}w{w}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {getExactTriadLabelsForType(value).join(' · ')}
                </p>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Wings of Movement (WoM) */}
      <div className="pt-4 border-t border-[var(--border-line)] space-y-2.5">
        <div className="pb-1.5 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">
              Wings of Movement
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)] max-w-[68ch]">
              {WOM_THEORY_SUMMARY}
            </p>
          </div>
          {wingsOfMovementLines.length > 0 && (
            <button
              type="button"
              onClick={onClearWom}
              className="text-[11px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
            >
              Clear WoM
            </button>
          )}
        </div>

        <div className="divide-y divide-[var(--border-line)] border border-[var(--border-line)] bg-[var(--bg-surface)]">
          {orderedFixes.map(({ fix, wing }) => {
            const [firstDest, secondDest] = MOVEMENT_LINES[fix];
            const firstOptions = getValidWingsForPoint(firstDest);
            const secondOptions = getValidWingsForPoint(secondDest);
            const sel = state.womByFix?.[fix];
            const firstWing = sel?.firstWing ?? '';
            const secondWing = sel?.secondWing ?? '';
            return (
              <div
                key={`wom-${fix}`}
                className="px-3 py-2 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3"
              >
                <div className="w-16 shrink-0">
                  <span className="font-mono text-base font-semibold text-[var(--accent-text)] tabular-nums">
                    {formatCoreWing(fix, wing)}
                  </span>
                </div>

                <div className="flex-1 flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-xs">
                  <span className="text-[var(--text-muted)]" aria-hidden="true">
                    &gt;
                  </span>
                  <div className="inline-flex items-center gap-1" role="group" aria-label={`Line ${fix} to ${firstDest} wing`}>
                    {firstOptions.map((w) => {
                      const active = firstWing === w;
                      return (
                        <button
                          key={`${fix}-1-${w}`}
                          type="button"
                          onClick={() => onSetWomWing(fix, 'first', w)}
                          aria-pressed={active}
                          className={`px-2.5 py-1.5 rounded-xs border transition-colors cursor-pointer tabular-nums ${
                            active
                              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                              : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {firstDest}w{w}
                        </button>
                      );
                    })}
                  </div>

                  <span className="text-[var(--text-muted)]" aria-hidden="true">
                    &gt;
                  </span>
                  <div className="inline-flex items-center gap-1" role="group" aria-label={`Line ${fix} to ${secondDest} wing`}>
                    {secondOptions.map((w) => {
                      const active = secondWing === w;
                      return (
                        <button
                          key={`${fix}-2-${w}`}
                          type="button"
                          onClick={() => onSetWomWing(fix, 'second', w)}
                          aria-pressed={active}
                          className={`px-2.5 py-1.5 rounded-xs border transition-colors cursor-pointer tabular-nums ${
                            active
                              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                              : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {secondDest}w{w}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(firstWing || secondWing) && (
                  <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                    {formatCoreWing(fix, wing)} &gt; {formatCoreWing(firstDest, firstWing)} &gt;{' '}
                    {formatCoreWing(secondDest, secondWing)}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {wingsOfMovementLines.length > 0 && (
          <div className="px-3.5 py-2.5 bg-[var(--bg-section)] border border-[var(--border-line)] font-mono text-xs text-[var(--text-primary)] whitespace-pre-line tabular-nums leading-relaxed">
            {wingsOfMovementLines.join('\n')}
          </div>
        )}
      </div>

      {/* Fixation Steps */}
      <div className="pt-4 border-t border-[var(--border-line)] space-y-2.5">
        <div className="pb-1.5 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">
              Fixation Steps
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)] max-w-[68ch]">
              {FIXATION_STEPS_THEORY_SUMMARY}
            </p>
          </div>
          <div className="flex items-baseline gap-3">
            {fixationStepsDisplay && (
              <span className="font-mono text-sm font-medium text-[var(--accent-text)] tabular-nums">
                {fixationStepsDisplay}
              </span>
            )}
            {fixationStepsDisplay && (
              <button
                type="button"
                onClick={onClearFixationSteps}
                className="text-[11px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {orderedFixes.map(({ fix }) => {
            const sel = state.fixationStepsByFix?.[fix];
            const start = sel?.start ?? '';
            const end = sel?.end ?? '';
            const display = start && end ? `${start}-${end}` : start || end || '-';
            return (
              <div
                key={`step-${fix}`}
                className="p-2.5 rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] space-y-2"
              >
                <div className="pb-2 border-b border-[var(--border-line)] flex items-baseline justify-between gap-2">
                  <span className="font-serif text-lg font-medium text-[var(--text-primary)] tabular-nums">
                    Fix {fix}
                  </span>
                  <span className="font-mono text-xs font-medium text-[var(--accent-text)]">
                    {display}
                  </span>
                </div>

                <div className="space-y-2">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
                      First step
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      {FIXATION_STEP_CODES.map((code) => {
                        const active = start === code;
                        return (
                          <button
                            key={`${fix}-start-${code}`}
                            type="button"
                            onClick={() => onSetFixationStep(fix, 'start', code)}
                            aria-pressed={active}
                            title={FIXATION_STEP_META[code].summary}
                            className={`py-1.5 rounded-xs border font-mono text-xs transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                                : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {code}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
                      Second step
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      {FIXATION_STEP_CODES.map((code) => {
                        const active = end === code;
                        return (
                          <button
                            key={`${fix}-end-${code}`}
                            type="button"
                            onClick={() => onSetFixationStep(fix, 'end', code)}
                            aria-pressed={active}
                            title={FIXATION_STEP_META[code].summary}
                            className={`py-1.5 rounded-xs border font-mono text-xs transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)] font-medium'
                                : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {code}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] font-mono text-[var(--text-muted)]">
          x = 9 (Attaching) · y = 3 (Asserting) · z = 6 (Reacting)
        </p>
      </div>

      {/* Instincts */}
      <div className="pt-4 border-t border-[var(--border-line)] space-y-2.5">
        <div className="pb-1.5 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">Instincts</h2>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-sm font-medium text-[var(--accent-text)]">
              {state.instincts ? state.instincts.toUpperCase() : 'Unselected'}
              {compartmentalizedInstinct ? (
                <span className="text-xs font-normal text-[var(--text-muted)] ml-2">
                  ({compartmentalizedInstinct.toUpperCase()} blind)
                </span>
              ) : null}
            </span>
            {hasAnyInstinctSelection && (
              <button
                type="button"
                onClick={onClearInstincts}
                className="text-[11px] text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
          {INSTINCT_INFO.map(({ code, label, summary }) => {
            const assignedRole = state.instinctRoles[code];
            const isCompartmentalized = assignedRole === 'blind';
            const isDom = assignedRole === 'dominant';
            return (
              <div
                key={code}
                className={`rounded-sm border p-3.5 flex flex-col gap-3 transition-all ${
                  isDom
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : isCompartmentalized
                      ? 'border-[var(--border-line)] bg-[var(--bg-section)] opacity-80'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="pb-2 border-b border-[var(--border-line)] flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xl font-medium text-[var(--accent-text)] leading-none">
                    {code.toUpperCase()}
                  </span>
                  {assignedRole && (
                    <span
                      className={`text-[11px] font-mono ${
                        isDom ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {INSTINCT_ROLE_LABEL[assignedRole]}
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {summary}
                  </p>
                </div>

                <div className="mt-auto pt-1 space-y-1.5">
                  {INSTINCT_ROLES.map(({ id, label: roleLabel }) => {
                    const isSelected = assignedRole === id;
                    const isDimmed = Boolean(assignedRole) && !isSelected;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onToggleInstinctRole(code, id)}
                        aria-pressed={isSelected}
                        className={`w-full min-h-[40px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-xs border text-left flex items-center justify-between gap-2 text-xs font-medium transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                            : isDimmed
                              ? 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] opacity-55 hover:opacity-100 hover:border-[var(--border-strong)]'
                              : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span className="whitespace-nowrap">{roleLabel}</span>
                        <span
                          className={`font-mono text-[11px] ${
                            isSelected ? 'text-[var(--accent-fg)]/80' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {code.toUpperCase()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2">
          <p className="text-xs text-[var(--text-muted)] mb-2">Quick stack</p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {INSTINCTS.map((stack) => {
              const isSelected = state.instincts === stack;
              return (
                <button
                  key={stack}
                  type="button"
                  onClick={() => onToggleInstinctStack(stack)}
                  aria-pressed={isSelected}
                  className={`min-h-[42px] sm:min-h-0 py-2 px-3 rounded-sm border font-mono text-xs transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {stack.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Evidence & Notes */}
      <div className="pt-4 border-t border-[var(--border-line)] grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="typing-core-evidence"
            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            Core Evidence
          </label>
          <textarea
            id="typing-core-evidence"
            rows={4}
            value={state.coreEvidence}
            onChange={(e) => onUpdateCoreEvidence(e.target.value)}
            placeholder="Core fixation, triad alignment, and supporting evidence..."
            className="w-full px-3 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors resize-y leading-relaxed"
          />
        </div>

        <div>
          <label
            htmlFor="typing-trifix-evidence"
            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            Trifix Evidence
          </label>
          <textarea
            id="typing-trifix-evidence"
            rows={4}
            value={state.trifixEvidence}
            onChange={(e) => onUpdateTrifixEvidence(e.target.value)}
            placeholder="Supporting evidence for the heart, head, and gut fixes..."
            className="w-full px-3 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors resize-y leading-relaxed"
          />
        </div>

        <div>
          <label
            htmlFor="typing-notes"
            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            Typing Notes
          </label>
          <textarea
            id="typing-notes"
            rows={4}
            value={state.notes}
            onChange={(e) => onUpdateNotes(e.target.value)}
            placeholder="Behavioral patterns, key quotes, and observations..."
            className="w-full px-3 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors resize-y leading-relaxed"
          />
        </div>

        <div>
          <label
            htmlFor="typing-subtype-notes"
            className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
          >
            Subtype / Instinct Notes
          </label>
          <textarea
            id="typing-subtype-notes"
            rows={4}
            value={state.subtypeNotes}
            onChange={(e) => onUpdateSubtypeNotes(e.target.value)}
            placeholder="Dominant, secondary, and blind instinct observations..."
            className="w-full px-3 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors resize-y leading-relaxed"
          />
        </div>
      </div>
    </div>
  );
}
