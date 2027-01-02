import {
  ArrowRight,
  Check,
  Copy,
  Download,
  FileDown,
  FileText,
  Save,
  Send,
  Sliders,
  Upload,
  Video,
} from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import type { PlainLanguageReadout, ToolPngVideoSummary } from '../../lib/toolReadout';
import type { TypingSessionExportFile } from '../../lib/typingSessionFile';
import { formatEntrySummary } from '../../lib/validation';
import type {
  ContentVisibility,
  CoreType,
  EnneagramEntry,
  InstinctStacking,
} from '../../types/enneagram';
import { ProfileModeSelector, type ProfileSaveMode } from './ProfileModeSelector';
import { SessionSharePanel } from './SessionSharePanel';
import { ToolCardPreview } from './ToolCardPreview';
import {
  CENTER_LABEL_BY_ID,
  CENTER_ORDER,
  INSTINCT_CODES,
  INSTINCT_ROLE_LABEL,
  MATRIX_ROWS,
  TRIAD_SYSTEMS,
  type ToolRailTab,
  type ToolTimestampComment,
  type TypingToolState,
  resolveTrifixOrder,
} from '../../data/typingToolData';

export interface ToolCatalogFilterTarget {
  core?: CoreType | 'all';
  instincts?: InstinctStacking | 'all';
  searchQuery?: string;
}

interface ToolSummaryRailProps {
  canEdit: boolean;
  isEditorMode: boolean;
  entries?: EnneagramEntry[];
  state: TypingToolState;
  readout: PlainLanguageReadout;
  hasAnyFixWing: boolean;
  hasAnyInstinctSelection: boolean;
  totalSelectionsCount: number;
  matchByType: Record<CoreType, { matched: number; total: number; isExact: boolean }>;
  railTab: ToolRailTab;
  isDockedVideoActive: boolean;
  isVideoTabActive?: boolean;
  safeVideoHref: string | null;
  videoTitle?: string;
  videoNotes?: string;
  isSavedVideoNote?: boolean;
  timestamps: ToolTimestampComment[];
  exportingDocx: boolean;
  selectedTargetEntry: EnneagramEntry | null;
  savingToCard: boolean;
  cardSaveStatus?: { type: 'success' | 'error'; text: string } | null;
  copied: boolean;
  dockedPlayerNode: ReactNode;
  videoStudioNode: ReactNode;
  videoControlsNode?: ReactNode;
  onChangeRailTab: (tab: ToolRailTab) => void;
  onSelectCore: (type: CoreType) => void;
  onCopySummary: () => void;
  onDownloadPng: () => void;
  onExportDocx: () => void;
  onExportPdf: () => void;
  onSaveToCard: (mode: 'video' | 'full') => void;
  onSendToEntry: () => void;
  onSwitchToEditor?: () => void;
  onOpenExpandedVideo: () => void;
  onOpenEntry?: (entry: EnneagramEntry) => void;
  onBrowseCatalog?: (target: ToolCatalogFilterTarget) => void;
  // Upgraded workflow props
  profileSaveMode?: ProfileSaveMode;
  onProfileSaveModeChange?: (mode: ProfileSaveMode) => void;
  profileVisibility?: ContentVisibility;
  videoVisibility?: ContentVisibility;
  togglingVisibility?: 'profile' | 'video' | null;
  onProfileVisibilityChange?: (visibility: ContentVisibility) => void;
  onVideoVisibilityChange?: (visibility: ContentVisibility) => void;
  onToggleActiveEntryVisibility?: () => void;
  onToggleActiveVideoVisibility?: () => void;
  onSelectTargetEntry?: (entryId: string) => void;
  onLoadEntry?: (entry: EnneagramEntry) => void;
  onExportSessionJson?: () => void;
  onImportSessionJson?: (rawText: string) => void;
  isDirty?: boolean;
  lastAutosavedAt?: number | null;
  pngVideoReport?: ToolPngVideoSummary;
  buildSessionExport?: () => TypingSessionExportFile;
  onLoadSharedSessionJson?: (rawJson: string, meta: { title: string; createdByName: string }) => void;
  forceVideoRailSummaryNonce?: number;
}

export function ToolSummaryRail({
  canEdit,
  isEditorMode,
  entries = [],
  state,
  readout,
  hasAnyFixWing,
  hasAnyInstinctSelection,
  totalSelectionsCount,
  matchByType,
  railTab,
  isDockedVideoActive,
  isVideoTabActive = false,
  safeVideoHref,
  videoTitle = '',
  videoNotes = '',
  isSavedVideoNote = false,
  timestamps,
  exportingDocx,
  selectedTargetEntry,
  savingToCard,
  cardSaveStatus = null,
  copied,
  dockedPlayerNode,
  videoStudioNode,
  videoControlsNode,
  onChangeRailTab,
  onSelectCore,
  onCopySummary,
  onDownloadPng,
  onExportDocx,
  onExportPdf,
  onSaveToCard,
  onSendToEntry,
  onSwitchToEditor,
  onOpenExpandedVideo,
  onOpenEntry,
  onBrowseCatalog,
  profileSaveMode = 'new',
  onProfileSaveModeChange,
  profileVisibility = 'admin_only',
  videoVisibility = 'admin_only',
  togglingVisibility = null,
  onProfileVisibilityChange,
  onVideoVisibilityChange,
  onToggleActiveEntryVisibility,
  onToggleActiveVideoVisibility,
  onSelectTargetEntry,
  onLoadEntry,
  onExportSessionJson,
  onImportSessionJson,
  isDirty = false,
  lastAutosavedAt = null,
  pngVideoReport,
  buildSessionExport,
  onLoadSharedSessionJson,
  forceVideoRailSummaryNonce = 0,
}: ToolSummaryRailProps) {
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [videoRailTab, setVideoRailTab] = useState<'controls' | 'summary'>('controls');
  useEffect(() => {
    if (forceVideoRailSummaryNonce > 0) {
      setVideoRailTab('summary');
    }
  }, [forceVideoRailSummaryNonce]);
  const railAutosaveText = useMemo(() => {
    if (!lastAutosavedAt) return null;
    try {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(lastAutosavedAt));
    } catch {
      return null;
    }
  }, [lastAutosavedAt]);
  const activeCore = state.core || readout.likelyCoreCode || null;
  const activeWing = state.core ? state.wing : '';
  const activeInstinct = state.instincts || '';

  const matchingCatalogData = useMemo(() => {
    const publishedRealWorld = entries.filter(
      (e) => e.visibility === 'published' && e.category !== 'Fictional Characters',
    );
    if (!activeCore && !activeInstinct) {
      return {
        label: 'Featured Archive Profiles',
        items: publishedRealWorld.slice(0, 3),
        total: publishedRealWorld.length,
        target: {} as ToolCatalogFilterTarget,
      };
    }

    const coreMatches = activeCore
      ? publishedRealWorld.filter((e) => e.core === activeCore)
      : publishedRealWorld;

    const exactWingMatches =
      activeCore && activeWing
        ? coreMatches.filter((e) => e.wing === activeWing)
        : coreMatches;

    const exactInstinctMatches = activeInstinct
      ? exactWingMatches.filter((e) => e.instincts === activeInstinct)
      : exactWingMatches;

    const pool =
      exactInstinctMatches.length > 0
        ? exactInstinctMatches
        : exactWingMatches.length > 0
          ? exactWingMatches
          : coreMatches;

    const sorted = [...pool].sort((a, b) => {
      const aWing = activeWing && a.wing === activeWing ? 1 : 0;
      const bWing = activeWing && b.wing === activeWing ? 1 : 0;
      if (aWing !== bWing) return bWing - aWing;
      const aInst = activeInstinct && a.instincts === activeInstinct ? 1 : 0;
      const bInst = activeInstinct && b.instincts === activeInstinct ? 1 : 0;
      if (aInst !== bInst) return bInst - aInst;
      return a.name.localeCompare(b.name);
    });

    const descriptors: string[] = [];
    if (activeCore) {
      descriptors.push(activeWing ? `${activeCore}w${activeWing}` : `Type ${activeCore}`);
    }
    if (activeInstinct) descriptors.push(activeInstinct);

    const target: ToolCatalogFilterTarget = {
      core: activeCore ?? 'all',
      instincts:
        exactInstinctMatches.length > 0 && activeInstinct
          ? (activeInstinct as InstinctStacking)
          : !activeCore && activeInstinct
            ? (activeInstinct as InstinctStacking)
            : 'all',
      searchQuery:
        exactWingMatches.length > 0 && activeCore && activeWing
          ? `${activeCore}w${activeWing}`
          : undefined,
    };

    return {
      label: `Matching Catalog (${descriptors.join(' · ')})`,
      items: sorted.slice(0, 3),
      total: sorted.length,
      target,
    };
  }, [activeCore, activeInstinct, activeWing, entries]);
  return (
    <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[72px] lg:max-h-[calc(100dvh-88px)] lg:overflow-y-auto min-w-0">
      <div className="rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-hidden">
        {/* Docked Video Player pinned at the very top of the sticky rail (Editor mode only) */}
        {isEditorMode && isDockedVideoActive && dockedPlayerNode}

        {/* Plain-Language Live Readout Card */}
        <div className="px-3 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {isEditorMode ? 'Editor Summary' : 'Live Readout'}
            </span>
            <span
              className={`font-mono text-[10.5px] tabular-nums shrink-0 ${
                readout.hasCoreMismatch
                  ? 'text-[var(--danger-text)] font-medium'
                  : 'text-[var(--accent-text)]'
              }`}
            >
              {readout.confidenceLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-[var(--border-line)]">
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                {readout.isCoreLocked ? 'Locked Core' : 'Likely Core'}
              </p>
              <p className="mt-0.5 font-serif text-xl sm:text-2xl font-medium text-[var(--accent-text)] leading-tight break-words">
                {readout.likelyCoreLabel}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                {readout.likelyCoreSubtitle}
              </p>
            </div>

            <div className="min-w-0 pl-3 border-l border-[var(--border-line)]">
              <p className="font-mono text-[11px] text-[var(--text-muted)]">Trifix</p>
              <p className="mt-0.5 font-mono text-base sm:text-lg font-medium text-[var(--text-primary)] leading-tight tabular-nums break-words">
                {readout.trifixStemLabel}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                {readout.trifixBreakdown}
              </p>
              {readout.cueSuggestedTrifix && (
                <p className="mt-0.5 font-mono text-[10px] text-[var(--danger-text)] tabular-nums">
                  Cues suggest {readout.cueSuggestedTrifix}
                </p>
              )}
            </div>
          </div>

          {!(isEditorMode && isVideoTabActive && videoControlsNode && videoRailTab === 'controls') && (
            <>
              {(readout.wingsOfMovementLines.length > 0 || readout.fixationSteps) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border-line)]">
                  {readout.wingsOfMovementLines.length > 0 && (
                    <div className="min-w-0">
                      <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                        WoM
                      </p>
                      <div className="mt-0.5 font-mono text-[11.5px] text-[var(--text-primary)] leading-snug tabular-nums space-y-0.5">
                        {readout.wingsOfMovementLines.map((line) => (
                          <p key={line}>{line}</p>
                        ))}
                      </div>
                    </div>
                  )}
                  {readout.fixationSteps && (
                    <div
                      className={`min-w-0 ${
                        readout.wingsOfMovementLines.length > 0
                          ? 'sm:pl-2.5 sm:border-l sm:border-[var(--border-line)]'
                          : ''
                      }`}
                    >
                      <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                        Fixation Steps
                      </p>
                      <p className="mt-0.5 font-mono text-[12px] font-medium text-[var(--accent-text)] tabular-nums leading-snug">
                        {readout.fixationSteps}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Confidence / Selections Progress */}
              <div className="space-y-1.5 pt-1 border-t border-[var(--border-line)]">
                <div className="flex items-baseline justify-between gap-2 text-[11px]">
                  <span className="font-mono text-[var(--text-muted)]">Confidence / Cues</span>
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
              <div
                className={`px-3 py-2 border ${
                  readout.hasCoreMismatch
                    ? 'border-[var(--danger-border)] bg-[var(--danger-soft)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)]'
                }`}
              >
                <p
                  className={`font-mono text-[11px] ${
                    readout.hasCoreMismatch ? 'text-[var(--danger-text)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {readout.hasCoreMismatch ? 'Cue alignment check' : 'Why these triads match'}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  {readout.matchSentence}
                </p>
              </div>

              {/* 9-Type Candidate Strip */}
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                  Candidate Cores · click to lock as core
                </p>
                <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5 sm:gap-1">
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
                        className={`min-h-[40px] sm:min-h-0 py-1.5 sm:py-1 rounded-xs border flex flex-col items-center justify-center transition-colors cursor-pointer ${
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
            </>
          )}
        </div>

        {/* Video Studio Right-Side Switcher (Controls dropdowns vs Summary / Save) */}
        {isEditorMode && isVideoTabActive && videoControlsNode && (
          <div className="grid grid-cols-2 border-b border-[var(--border-line)] text-xs font-medium">
            <button
              type="button"
              onClick={() => setVideoRailTab('controls')}
              className={`py-2.5 transition-colors whitespace-nowrap cursor-pointer border-b-2 ${
                videoRailTab === 'controls'
                  ? 'border-[var(--accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Tags &amp; Controls
            </button>
            <button
              type="button"
              onClick={() => setVideoRailTab('summary')}
              className={`py-2.5 transition-colors whitespace-nowrap cursor-pointer border-b-2 ${
                videoRailTab === 'summary'
                  ? 'border-[var(--accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Summary &amp; Save
            </button>
          </div>
        )}

        {/* Editor Rail Mode Switch (gated strictly behind isEditorMode and only when Video Studio is not active in main column) */}
        {isEditorMode && !isVideoTabActive && (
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

        <div className="p-3 space-y-2.5">
          {isEditorMode && isVideoTabActive && videoControlsNode && videoRailTab === 'controls' ? (
            <div className="space-y-2.5">
              {videoControlsNode}
              <button
                type="button"
                onClick={() => setVideoRailTab('summary')}
                className="w-full min-h-[38px] px-3 py-1.5 text-xs font-medium border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Open Summary, Exports &amp; Save</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isEditorMode && !isVideoTabActive && railTab === 'video' ? (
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
                  {isEditorMode
                    ? 'Tag clips in Video Studio, select triad cues, and lock Core, Trifix, and Instincts.'
                    : 'Select triad cues in Step 1, then lock Core, Trifix, and Instincts in Step 2.'}
                </p>
              ) : (
                <div className="space-y-3 divide-y divide-[var(--border-line)]">
                  {hasAnyFixWing && (
                    <div className="pb-2.5 space-y-2 border-b border-[var(--border-line)]">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[var(--text-muted)]">Trifix</p>
                        <span className="font-mono text-[var(--accent-text)] font-medium tabular-nums">
                          {readout.trifixStemLabel}
                        </span>
                      </div>
                      {readout.wingsOfMovementLines.length > 0 && (
                        <div className="space-y-0.5 font-mono text-[11px] text-[var(--text-primary)] tabular-nums bg-[var(--bg-section)] p-2 border border-[var(--border-line)]">
                          <p className="text-[10px] uppercase text-[var(--text-muted)] mb-0.5">
                            Wings of Movement
                          </p>
                          {readout.wingsOfMovementLines.map((line) => (
                            <p key={line}>{line}</p>
                          ))}
                        </div>
                      )}
                      {readout.fixationSteps && (
                        <div className="font-mono text-[11px] text-[var(--text-primary)] tabular-nums bg-[var(--bg-section)] p-2 border border-[var(--border-line)] flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase text-[var(--text-muted)]">
                            Steps
                          </span>
                          <span className="font-medium text-[var(--accent-text)]">
                            {readout.fixationSteps}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {CENTER_ORDER.some((c) => Boolean(state.centersByCenter[c])) && (
                    <div className="pt-2.5 pb-0.5 space-y-1.5">
                      <p className="text-[var(--text-muted)]">1. Centers of Intelligence</p>
                      {CENTER_ORDER.flatMap((center) => {
                        const pickedType = state.centersByCenter[center];
                        if (!pickedType) return [];
                        return [{ center, pickedType }];
                      }).map(({ center, pickedType }) => (
                        <div key={center} className="flex items-baseline justify-between gap-2">
                          <span className="text-[var(--text-secondary)]">
                            {CENTER_LABEL_BY_ID[center]}
                          </span>
                          <span className="text-right font-mono text-[var(--accent-text)] font-medium tabular-nums">
                            Type {pickedType}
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
                          <span className="font-mono text-[var(--accent-text)]">
                            {code.toUpperCase()}
                          </span>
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

          {/* Matching Catalog Cross-Links */}
          {(onOpenEntry || onBrowseCatalog) && matchingCatalogData.total > 0 && (
            <div className="pt-3 border-t border-[var(--border-line)] space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] truncate">
                  {matchingCatalogData.label}
                </p>
                <span className="font-mono text-[10px] text-[var(--accent-text)] tabular-nums shrink-0">
                  {matchingCatalogData.total} {matchingCatalogData.total === 1 ? 'record' : 'records'}
                </span>
              </div>

              {onOpenEntry && (
                <div className="space-y-1.5">
                  {matchingCatalogData.items.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onOpenEntry(entry)}
                      className="w-full min-h-[42px] px-2.5 py-2 border border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--accent-border)] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {entry.name}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums shrink-0">
                        {formatEntrySummary({ ...entry, instincts: entry.instincts.toUpperCase() })}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {onBrowseCatalog && (
                <button
                  type="button"
                  onClick={() => onBrowseCatalog(matchingCatalogData.target)}
                  className="w-full min-h-[40px] sm:min-h-0 px-3 py-2 text-xs font-mono uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Browse {matchingCatalogData.total} in Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Inline PNG Card Preview & Team Share Links */}
          <div className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
            <ToolCardPreview
              compact
              subject={state.subject || selectedTargetEntry?.name || ''}
              readout={readout}
              videoReport={pngVideoReport}
            />
            {buildSessionExport && onLoadSharedSessionJson && (
              <SessionSharePanel
                compact
                canEdit={canEdit}
                defaultTitle={state.subject || selectedTargetEntry?.name || ''}
                videoVisibility={videoVisibility}
                buildSessionExport={buildSessionExport}
                onLoadSharedSessionJson={onLoadSharedSessionJson}
              />
            )}
          </div>

          {/* Portable Outputs (Guided Mode) vs Publishing Actions (Editor Mode) */}
          <div className="pt-2.5 border-t border-[var(--border-line)] flex flex-col gap-1.5">
            {!isEditorMode ? (
              <>
                <button
                  type="button"
                  onClick={onCopySummary}
                  className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied formatted summary
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Formatted Summary
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onDownloadPng}
                  className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-section)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Card / PNG
                </button>

                {(onExportSessionJson || onImportSessionJson) && (
                  <div className="grid grid-cols-2 gap-2">
                    {onExportSessionJson && (
                      <button
                        type="button"
                        onClick={onExportSessionJson}
                        className="min-h-[38px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Save Draft (JSON)
                      </button>
                    )}
                    {onImportSessionJson && (
                      <>
                        <input
                          ref={importInputRef}
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                onImportSessionJson(reader.result);
                              }
                            };
                            reader.readAsText(file);
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => importInputRef.current?.click()}
                          className="min-h-[38px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Import JSON
                        </button>
                      </>
                    )}
                  </div>
                )}

                {onSwitchToEditor ? (
                  <button
                    type="button"
                    onClick={onSwitchToEditor}
                    className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    Open Video Studio &amp; Editor
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSendToEntry}
                    className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {canEdit ? 'Send to Desk / Studio' : 'Submit Typing Request'}
                  </button>
                )}
              </>
            ) : (
              <>
                <div data-tour="export-controls" className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onCopySummary}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap cursor-pointer col-span-2"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied formatted summary
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Formatted Summary
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onDownloadPng}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PNG card
                  </button>
                  <button
                    type="button"
                    onClick={onExportPdf}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    PDF report
                  </button>
                  <button
                    type="button"
                    onClick={onExportDocx}
                    disabled={exportingDocx}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer col-span-2"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {exportingDocx ? 'Building Word doc...' : 'Export Word (.docx)'}
                  </button>
                  {onExportSessionJson && (
                    <button
                      type="button"
                      onClick={onExportSessionJson}
                      className="min-h-[38px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Save Draft
                    </button>
                  )}
                  {onImportSessionJson && (
                    <>
                      <input
                        ref={importInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              onImportSessionJson(reader.result);
                            }
                          };
                          reader.readAsText(file);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => importInputRef.current?.click()}
                        className="min-h-[38px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Import JSON
                      </button>
                    </>
                  )}
                </div>

                <div data-tour="save-sync" className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono">
                    <span className="uppercase tracking-[0.08em] text-[var(--text-muted)]">
                      Save &amp; Sync
                    </span>
                    <span
                      className={
                        isDirty
                          ? 'text-[var(--draft-text,var(--text-secondary))]'
                          : 'text-[var(--accent-text)]'
                      }
                    >
                      {savingToCard
                        ? 'Syncing...'
                        : isDirty
                          ? `Unsaved changes${railAutosaveText ? ` · draft ${railAutosaveText}` : ''}`
                          : railAutosaveText
                            ? `Synced · ${railAutosaveText}`
                            : 'Ready to save'}
                    </span>
                  </div>
                  {onProfileSaveModeChange && onSelectTargetEntry && onLoadEntry ? (
                    <ProfileModeSelector
                      compact
                      canEdit={canEdit}
                      mode={profileSaveMode}
                      entries={entries}
                      selectedEntry={selectedTargetEntry}
                      hasVideoLink={Boolean(safeVideoHref)}
                      isSavedVideoNote={isSavedVideoNote}
                      savingToCard={savingToCard}
                      cardSaveStatus={cardSaveStatus}
                      profileVisibility={profileVisibility}
                      videoVisibility={videoVisibility}
                      togglingVisibility={togglingVisibility}
                      onProfileVisibilityChange={onProfileVisibilityChange}
                      onVideoVisibilityChange={onVideoVisibilityChange}
                      onToggleActiveEntryVisibility={onToggleActiveEntryVisibility}
                      onToggleActiveVideoVisibility={onToggleActiveVideoVisibility}
                      onModeChange={onProfileSaveModeChange}
                      onSelectEntry={onSelectTargetEntry}
                      onLoadEntry={onLoadEntry}
                      onSaveToCard={onSaveToCard}
                      onSendToEntry={onSendToEntry}
                    />
                  ) : canEdit ? (
                    <div className="space-y-1.5">
                      {selectedTargetEntry && safeVideoHref && (
                        <button
                          type="button"
                          onClick={() => onSaveToCard('video')}
                          disabled={savingToCard}
                          title={
                            isSavedVideoNote
                              ? "Update only this video link's saved report file"
                              : "Save this video link as a new separate report file"
                          }
                          className="w-full min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingToCard
                            ? 'Saving...'
                            : isSavedVideoNote
                              ? 'Update Report File'
                              : 'Save New Report'}
                        </button>
                      )}

                      {selectedTargetEntry ? (
                        <button
                          type="button"
                          onClick={() => onSaveToCard('full')}
                          disabled={savingToCard}
                          className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingToCard ? 'Saving...' : `Update ${selectedTargetEntry.name}`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onSendToEntry}
                          className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save New
                        </button>
                      )}
                      {cardSaveStatus && (
                        <p
                          role="status"
                          className={`text-xs leading-snug ${
                            cardSaveStatus.type === 'success'
                              ? 'text-[var(--accent-text)]'
                              : 'text-[var(--danger-text)]'
                          }`}
                        >
                          {cardSaveStatus.text}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={onSendToEntry}
                      className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Submit Typing Request
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
