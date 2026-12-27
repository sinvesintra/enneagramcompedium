import {
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  INSTINCTS,
  formatCoreWing,
  getValidWingsForCore,
} from '../../lib/validation';
import type { CoreType, InstinctStacking, WingType } from '../../types/enneagram';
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
  hasAnyInstinctSelection: boolean;
  compartmentalizedInstinct: InstinctCode | null;
  onSelectCore: (type: CoreType) => void;
  onSetCoreWing: (wing: WingType) => void;
  onSetCenterFix: (center: 'Gut' | 'Heart' | 'Head', value: CoreType) => void;
  onSetCenterFixWing: (center: 'Gut' | 'Heart' | 'Head', wing: WingType) => void;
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
  hasAnyInstinctSelection,
  compartmentalizedInstinct,
  onSelectCore,
  onSetCoreWing,
  onSetCenterFix,
  onSetCenterFixWing,
  onToggleInstinctRole,
  onToggleInstinctStack,
  onClearInstincts,
  onUpdateCoreEvidence,
  onUpdateTrifixEvidence,
  onUpdateNotes,
  onUpdateSubtypeNotes,
}: CoreTrifixInstinctsPanelProps) {
  return (
    <div className="space-y-10">
      {/* Core & Wing */}
      <div className="space-y-4">
        <div className="pb-2.5 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">
            Core &amp; Wing
          </h2>
          <span className="font-mono text-sm font-medium text-[var(--accent-text)] tabular-nums">
            {state.core ? formatCoreWing(state.core, state.wing) : 'Unselected'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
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
                className={`py-4 rounded-sm border flex flex-col items-center justify-center transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                    : isExact
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] hover:border-[var(--accent)]'
                      : isMuted
                        ? 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-muted)] opacity-50 hover:opacity-100 hover:border-[var(--border-strong)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="font-serif text-3xl sm:text-4xl font-medium tabular-nums leading-tight">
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
      <div className="pt-6 border-t border-[var(--border-line)] space-y-4">
        <div className="pb-2.5 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">Trifix</h2>
          <span className="font-mono text-sm font-medium text-[var(--accent-text)] tabular-nums">
            {trifixDisplay}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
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
      </div>

      {/* Instincts */}
      <div className="pt-6 border-t border-[var(--border-line)] space-y-4">
        <div className="pb-2.5 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">Instincts</h2>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-sm font-medium text-[var(--accent-text)]">
              {state.instincts || 'Unselected'}
              {compartmentalizedInstinct ? (
                <span className="text-xs font-normal text-[var(--text-muted)] ml-2">
                  ({compartmentalizedInstinct} blind)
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
                    {code}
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
                          {code}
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
                  {stack}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Evidence & Notes */}
      <div className="pt-6 border-t border-[var(--border-line)] grid grid-cols-1 md:grid-cols-2 gap-4">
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
