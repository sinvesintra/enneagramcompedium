import { Check, Copy, Download, Plus, Save, Send, Sliders, Video } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PlainLanguageReadout } from '../../lib/toolReadout';
import { formatCoreWing } from '../../lib/validation';
import type { CoreType, EnneagramEntry } from '../../types/enneagram';
import {
  CENTER_LABEL_BY_ID,
  CENTER_OPTIONS,
  CENTER_ORDER,
  INSTINCT_CODES,
  INSTINCT_ROLE_LABEL,
  MATRIX_ROWS,
  TRIAD_SYSTEMS,
  type ToolRailTab,
  type ToolTimestampComment,
  type TypingToolState,
} from '../../data/typingToolData';

interface ToolSummaryRailProps {
  canEdit: boolean;
  isEditorMode: boolean;
  state: TypingToolState;
  readout: PlainLanguageReadout;
  hasAnyFixWing: boolean;
  hasAnyInstinctSelection: boolean;
  totalSelectionsCount: number;
  matchByType: Record<CoreType, { matched: number; total: number; isExact: boolean }>;
  railTab: ToolRailTab;
  isDockedVideoActive: boolean;
  safeVideoHref: string | null;
  videoTitle?: string;
  videoNotes?: string;
  timestamps: ToolTimestampComment[];
  selectedTargetEntry: EnneagramEntry | null;
  savingToCard: boolean;
  copied: boolean;
  dockedPlayerNode: ReactNode;
  videoStudioNode: ReactNode;
  onChangeRailTab: (tab: ToolRailTab) => void;
  onSelectCore: (type: CoreType) => void;
  onCopySummary: () => void;
  onDownloadPng: () => void;
  onSaveToCard: (mode: 'video' | 'full') => void;
  onSendToEntry: () => void;
  onSwitchToEditor?: () => void;
  onOpenExpandedVideo: () => void;
}

export function ToolSummaryRail({
  canEdit,
  isEditorMode,
  state,
  readout,
  hasAnyFixWing,
  hasAnyInstinctSelection,
  totalSelectionsCount,
  matchByType,
  railTab,
  isDockedVideoActive,
  safeVideoHref,
  videoTitle = '',
  videoNotes = '',
  timestamps,
  selectedTargetEntry,
  savingToCard,
  copied,
  dockedPlayerNode,
  videoStudioNode,
  onChangeRailTab,
  onSelectCore,
  onCopySummary,
  onDownloadPng,
  onSaveToCard,
  onSendToEntry,
  onSwitchToEditor,
  onOpenExpandedVideo,
}: ToolSummaryRailProps) {
  return (
    <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[72px] lg:max-h-[calc(100dvh-88px)] lg:overflow-y-auto min-w-0">
      <div className="rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-hidden">
        {/* Docked Video Player pinned at the very top of the sticky rail (Editor mode only) */}
        {isEditorMode && isDockedVideoActive && dockedPlayerNode}

        {/* Plain-Language Live Readout Card */}
        <div className="px-4 py-3.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {isEditorMode ? 'Editor Summary' : 'Your Summary'}
            </span>
            <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums">
              {readout.confidenceLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[var(--border-line)]">
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-[var(--text-muted)]">Likely type</p>
              <p className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-[var(--accent-text)] leading-tight break-words">
                {readout.likelyCoreLabel}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                {readout.likelyCoreSubtitle}
              </p>
            </div>

            <div className="min-w-0 pl-3 border-l border-[var(--border-line)]">
              <p className="font-mono text-[11px] text-[var(--text-muted)]">Three-type pattern</p>
              <p className="mt-0.5 font-mono text-base sm:text-lg font-medium text-[var(--text-primary)] leading-tight tabular-nums break-words">
                {readout.trifixStemLabel}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                {readout.trifixBreakdown}
              </p>
            </div>
          </div>

          {/* Confidence / Selections Progress */}
          <div className="space-y-1.5 pt-1 border-t border-[var(--border-line)]">
            <div className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="font-mono text-[var(--text-muted)]">Confidence / clues</span>
              <span className="font-mono text-[var(--text-primary)] tabular-nums">
                {readout.selectionsCount}/{readout.maxSelections}
              </span>
            </div>
            <div className="h-[3px] w-full bg-[var(--border-line)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] transition-[width] duration-200"
                style={{ width: `${readout.progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
              {readout.confidenceNote}
            </p>
          </div>

          {/* 1-Sentence Plain-Language Explanation */}
          <div className="px-3 py-2 border border-[var(--border-line)] bg-[var(--bg-surface)]">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">Why these type groups match</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-primary)]">
              {readout.matchSentence}
            </p>
          </div>

          {/* 9-Type Candidate Strip */}
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              Possible types · choose one as your likely type
            </p>
            <div className="grid grid-cols-9 gap-1">
              {MATRIX_ROWS.flat().map((t) => {
                const isCore = state.core === t;
                const match = matchByType[t];
                const isExact = match.isExact;
                const isDimmed = match.total > 0 && !isExact && !isCore;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onSelectCore(t)}
                    aria-label={`Select type ${t}${match.total ? ` (${match.matched}/${match.total} patterns matched)` : ''}`}
                    className={`py-1 rounded-xs border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      isCore
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                        : isExact
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] hover:border-[var(--accent)]'
                          : isDimmed
                            ? 'border-[var(--border-line)] text-[var(--text-muted)] opacity-45 hover:opacity-100'
                            : 'border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span className="font-serif text-sm font-medium tabular-nums leading-none">
                      {t}
                    </span>
                    {match.total > 0 && (
                      <span
                        className={`mt-0.5 font-mono text-[11px] tabular-nums leading-none ${
                          isCore ? 'text-[var(--accent-fg)]/85' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {match.matched}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Editor Rail Mode Switch (gated strictly behind isEditorMode) */}
        {isEditorMode && (
          <div className="grid grid-cols-2 border-b border-[var(--border-line)] text-xs font-medium">
            <button
              type="button"
              onClick={() => onChangeRailTab('video')}
              className={`py-2.5 transition-colors whitespace-nowrap cursor-pointer border-b-2 tabular-nums ${
                railTab === 'video'
                  ? 'border-[var(--accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Video &amp; Clips{timestamps.length > 0 ? ` (${timestamps.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => onChangeRailTab('summary')}
              className={`py-2.5 transition-colors whitespace-nowrap cursor-pointer border-b-2 ${
                railTab === 'summary'
                  ? 'border-[var(--accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Summary
            </button>
          </div>
        )}

        <div className="p-4 space-y-4">
          {isEditorMode && railTab === 'video' ? (
            isDockedVideoActive ? (
              videoStudioNode
            ) : (
              <div className="p-4 border border-[var(--border-line)] bg-[var(--bg-section)] text-xs space-y-2.5">
                <p className="text-[var(--text-secondary)]">
                  Video &amp; clip studio is expanded in the main workspace.
                </p>
                <button
                  type="button"
                  onClick={onOpenExpandedVideo}
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  Jump to Video Studio tab
                </button>
              </div>
            )
          ) : (
            <div className="space-y-3 text-xs">
              {totalSelectionsCount === 0 &&
              !hasAnyInstinctSelection &&
              !hasAnyFixWing &&
              !(isEditorMode && (safeVideoHref || timestamps.length > 0)) ? (
                <p className="text-[var(--text-muted)] py-2 text-center leading-relaxed">
                  Select traits in Step 1, then adjust your main type, three-type pattern, and instincts in Step 2.
                </p>
              ) : (
                <div className="space-y-3 divide-y divide-[var(--border-line)]">
                  {hasAnyFixWing && (
                    <div className="pb-2.5 space-y-1.5">
                      <p className="text-[var(--text-muted)]">Three-type pattern</p>
                      {(
                        [
                          { label: 'Heart', fix: state.heartFix, wing: state.heartWing },
                          { label: 'Head', fix: state.headFix, wing: state.headWing },
                          { label: 'Gut', fix: state.gutFix, wing: state.gutWing },
                        ] as const
                      ).map(({ label, fix, wing }) => (
                        <div key={label} className="flex items-baseline justify-between gap-2">
                          <span className="text-[var(--text-secondary)]">{label}</span>
                          <span className="font-mono text-[var(--accent-text)] font-medium tabular-nums">
                            {formatCoreWing(fix, wing)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {CENTER_ORDER.some((c) => Boolean(state.centersByCenter[c])) && (
                    <div className="pt-2.5 pb-0.5 space-y-1.5">
                      <p className="text-[var(--text-muted)]">1. Gut, Heart &amp; Head</p>
                      {CENTER_ORDER.flatMap((center) => {
                        const pickedType = state.centersByCenter[center];
                        if (!pickedType) return [];
                        const opt = CENTER_OPTIONS.find((c) => c.id === center);
                        const expr = opt?.expressions.find((e) => e.type === pickedType);
                        return expr ? [{ center, expr, pickedType }] : [];
                      }).map(({ center, expr, pickedType }) => (
                        <div key={center} className="flex items-baseline justify-between gap-2">
                          <span className="text-[var(--text-secondary)]">
                            {CENTER_LABEL_BY_ID[center]}
                          </span>
                          <span className="text-right text-[var(--text-primary)] font-medium">
                            {expr.label}
                            <span className="ml-1.5 font-mono text-[var(--accent-text)] tabular-nums">
                              {pickedType}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {TRIAD_SYSTEMS.map((sys) => {
                    const rows = CENTER_ORDER.flatMap((center) => {
                      const pickedId = state.triadsByCenter[sys.id][center];
                      if (!pickedId) return [];
                      const opt = sys.options.find((o) => o.id === pickedId);
                      return opt ? [{ center, opt }] : [];
                    });
                    if (rows.length === 0) return null;
                    return (
                      <div key={sys.id} className="pt-2.5 pb-0.5 space-y-1.5">
                        <p className="text-[var(--text-muted)]">
                          {sys.index}. {sys.title}
                        </p>
                        {rows.map(({ center, opt }) => (
                          <div key={center} className="flex items-baseline justify-between gap-2">
                            <span className="text-[var(--text-secondary)]">
                              {CENTER_LABEL_BY_ID[center]}
                            </span>
                            <span className="text-right text-[var(--text-primary)] font-medium">
                              {opt.label}
                              <span className="ml-1.5 font-mono text-[var(--accent-text)] tabular-nums">
                                {opt.byCenter[center]}
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })}

                  {hasAnyInstinctSelection && (
                    <div className="pt-2.5 pb-0.5 space-y-1.5">
                      <p className="text-[var(--text-muted)]">Instincts</p>
                      {INSTINCT_CODES.flatMap((code) => {
                        const role = state.instinctRoles[code];
                        return role ? [{ code, role }] : [];
                      }).map(({ code, role }) => (
                        <div key={code} className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-[var(--accent-text)]">{code}</span>
                          <span className="text-right text-[var(--text-primary)] font-medium">
                            {INSTINCT_ROLE_LABEL[role]}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {isEditorMode && (safeVideoHref || timestamps.length > 0 || videoNotes.trim()) && (
                    <div className="pt-2.5 pb-0.5 space-y-1.5">
                      <p className="text-[var(--text-muted)]">
                        Video Note File ({timestamps.length})
                      </p>
                      {videoTitle.trim() && (
                        <p className="text-[var(--text-primary)] font-medium leading-snug break-words">
                          {videoTitle.trim()}
                        </p>
                      )}
                      {videoNotes.trim() && (
                        <p className="text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                          {videoNotes.trim()}
                        </p>
                      )}
                      {timestamps.slice(0, 4).map((clip) => (
                        <div key={clip.id} className="space-y-0.5">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums shrink-0">
                              {clip.time}
                            </span>
                            <span className="text-[var(--text-primary)] font-medium break-words">
                              {clip.behavior}
                            </span>
                          </div>
                          {clip.triadPoints.length > 0 && (
                            <p className="font-mono text-[11px] text-[var(--accent-text)] break-words">
                              {clip.triadPoints.join(' · ')}
                            </p>
                          )}
                        </div>
                      ))}
                      {timestamps.length > 4 && (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          +{timestamps.length - 4} more clips in Video &amp; Clips tab
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {state.notes.trim() && (
                <div className="pt-2.5 border-t border-[var(--border-line)]">
                  <p className="text-[var(--text-muted)] mb-1">Notes</p>
                  <p className="text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                    {state.notes.trim()}
                  </p>
                </div>
              )}

              {state.subtypeNotes.trim() && (
                <div className="pt-2.5 border-t border-[var(--border-line)]">
                  <p className="text-[var(--text-muted)] mb-1">Instinct Notes</p>
                  <p className="text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                    {state.subtypeNotes.trim()}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Portable Outputs (Guided Mode) vs Publishing Actions (Editor Mode) */}
          <div className="pt-3 border-t border-[var(--border-line)] flex flex-col gap-2">
            {!isEditorMode ? (
              <>
                <button
                  type="button"
                  onClick={onCopySummary}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied summary
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Shareable Summary
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onDownloadPng}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-section)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Card / PNG
                </button>

                {canEdit && onSwitchToEditor ? (
                  <button
                    type="button"
                    onClick={onSwitchToEditor}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    Send to Desk / Studio
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSendToEntry}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send to Desk / Studio
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onCopySummary}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy summary
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onDownloadPng}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PNG card
                  </button>
                </div>

                {selectedTargetEntry && safeVideoHref && (
                  <button
                    type="button"
                    onClick={() => onSaveToCard('video')}
                    disabled={savingToCard}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingToCard
                      ? 'Saving...'
                      : `Save video note to ${selectedTargetEntry.name}`}
                  </button>
                )}

                {selectedTargetEntry ? (
                  <button
                    type="button"
                    onClick={() => onSaveToCard('full')}
                    disabled={savingToCard}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingToCard
                      ? 'Saving...'
                      : safeVideoHref
                        ? `Update profile + video (${selectedTargetEntry.name})`
                        : `Update profile (${selectedTargetEntry.name})`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSendToEntry}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Publish new card
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
