import { Download, Layers, Plus, RotateCcw, Save, Send, Sliders, Video } from 'lucide-react';
import type { CenterTriadSystemId } from '../data/typingToolData';
import type { SelectedTraitChip } from '../lib/toolReadout';
import { formatCoreWing, sanitizeTriadPoints } from '../lib/validation';
import type {
  EnneagramEntry,
  EnneagramEntryInput,
  VideoNoteFile,
  VideoNoteFileInput,
} from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialPageHeader } from './EditorialHeader';
import { AdminVideoPlayerBox, AdminVideoStudio } from './tool/AdminVideoStudio';
import { CoreTrifixInstinctsPanel } from './tool/CoreTrifixInstinctsPanel';
import {
  type ToolCatalogFilterTarget,
  ToolSummaryRail,
} from './tool/ToolSummaryRail';
import { TriadWorkbench } from './tool/TriadWorkbench';
import {
  type SaveToolToRecordPayload,
  useTypingToolState,
} from '../hooks/useTypingToolState';

interface TypingToolViewProps {
  canEdit: boolean;
  adminUserId?: string | null;
  adminUserName?: string | null;
  entries?: EnneagramEntry[];
  initialEntryId?: string | null;
  initialPrefill?: Partial<EnneagramEntryInput> | null;
  onUseForEntry: (prefill: EnneagramEntryInput) => void;
  onSaveToRecord?: (entryId: string, payload: SaveToolToRecordPayload) => Promise<void>;
  onSaveVideoNote?: (entryId: string, input: VideoNoteFileInput) => Promise<VideoNoteFile>;
  onDeleteVideoNote?: (entryId: string, noteId: string) => Promise<void>;
  onOpenEntry?: (entry: EnneagramEntry) => void;
  onBrowseCatalog?: (target: ToolCatalogFilterTarget) => void;
  onOpenTypingManager?: () => void;
}

export function TypingToolView({
  canEdit,
  adminUserId = null,
  adminUserName = null,
  entries = [],
  initialEntryId = null,
  initialPrefill = null,
  onUseForEntry,
  onSaveToRecord,
  onSaveVideoNote,
  onDeleteVideoNote,
  onOpenEntry,
  onBrowseCatalog,
  onOpenTypingManager,
}: TypingToolViewProps) {
  const tool = useTypingToolState({
    canEdit,
    adminUserId,
    adminUserName,
    entries,
    initialEntryId,
    initialPrefill,
    onUseForEntry,
    onSaveToRecord,
    onSaveVideoNote,
    onDeleteVideoNote,
  });

  const isEditorMode = tool.isEditorMode;
  const isDockedInRail = Boolean(
    isEditorMode && tool.isDockedVideoActive && tool.workspaceTab !== 'video',
  );

  function handleSetMode(next: 'guided' | 'editor') {
    tool.setWorkbenchMode(next);
    if (next === 'guided' && tool.workspaceTab === 'video') {
      tool.setWorkspaceTab('triads');
    } else if (next === 'editor') {
      tool.setWorkspaceTab('video');
    }
  }

  function handleRemoveTrait(chip: SelectedTraitChip) {
    if (chip.kind === 'center') {
      tool.toggleCenterExpression(chip.center, chip.typeCode);
      return;
    }
    const sysId = chip.systemId as CenterTriadSystemId;
    const pickedId = tool.state.triadsByCenter[sysId][chip.center];
    if (pickedId) {
      tool.toggleCenterTriad(sysId, chip.center, pickedId);
    }
  }

  const dockedPlayerNode = isEditorMode ? (
    <AdminVideoPlayerBox
      videoSource={tool.videoSource}
      showPlayer={tool.showPlayer}
      isDesktop={tool.isDesktop}
      dockPlayer={isDockedInRail}
      activeClip={tool.activeClip}
      activeStartSeconds={tool.activeStartSeconds}
      playerJumpNonce={tool.playerJumpNonce}
      trackedVideoSeconds={tool.trackedVideoSeconds}
      videoPlaybackState={tool.videoPlaybackState}
      htmlVideoRef={tool.htmlVideoRef}
      iframeRef={tool.iframeRef}
      pendingSeekSecondsRef={tool.pendingSeekSecondsRef}
      onToggleShowPlayer={() => tool.setShowPlayer((prev) => !prev)}
      onToggleDockPlayer={() => {
        const nextDock = !isDockedInRail;
        tool.setDockPlayer(nextDock);
        if (nextDock && tool.isDesktop) {
          tool.setRailTab('video');
          if (tool.workspaceTab === 'video') tool.setWorkspaceTab('triads');
        } else {
          tool.setWorkspaceTab('video');
        }
      }}
      onIframeLoad={tool.handleIframeLoad}
      onHtmlVideoTimeUpdate={tool.handleHtmlVideoTimeUpdate}
      onHtmlVideoPlay={tool.handleHtmlVideoPlay}
      onHtmlVideoPause={tool.handleHtmlVideoPause}
      onMarkCurrentTimestamp={tool.handleMarkCurrentTimestamp}
      onQuickMarkTimestamp={tool.handleQuickMarkTimestamp}
    />
  ) : null;

  const videoStudioNode = isEditorMode ? (
    <AdminVideoStudio
      compact={isDockedInRail}
      hidePlayer={isDockedInRail}
      videoUrl={tool.adminVideo.videoUrl}
      videoTitle={tool.adminVideo.videoTitle}
      videoNotes={tool.adminVideo.videoNotes}
      isSavedVideoNote={Boolean(tool.activeSavedVideoNote)}
      hasTargetEntry={Boolean(tool.selectedTargetEntry)}
      targetEntryName={tool.selectedTargetEntry?.name ?? null}
      canEdit={canEdit}
      savingToCard={tool.savingToCard}
      cardSaveStatus={tool.cardSaveStatus}
      trimmedVideoUrl={tool.trimmedVideoUrl}
      safeVideoHref={tool.safeVideoHref}
      videoUrlError={tool.videoUrlError}
      videoSource={tool.videoSource}
      canWatchInline={tool.canWatchInline}
      canSeekInline={tool.canSeekInline}
      showPlayer={tool.showPlayer}
      isDesktop={tool.isDesktop}
      dockPlayer={isDockedInRail}
      activeClip={tool.activeClip}
      activeClipId={tool.activeClipId}
      activeStartSeconds={tool.activeStartSeconds}
      playerJumpNonce={tool.playerJumpNonce}
      trackedVideoSeconds={tool.trackedVideoSeconds}
      videoPlaybackState={tool.videoPlaybackState}
      htmlVideoRef={tool.htmlVideoRef}
      iframeRef={tool.iframeRef}
      behaviorInputRef={tool.behaviorInputRef}
      pendingSeekSecondsRef={tool.pendingSeekSecondsRef}
      timestamps={tool.adminVideo.timestamps}
      savedVideoSessions={tool.savedVideoSessions}
      triadTallies={tool.triadTallies}
      hasManualTallies={tool.hasManualTallies}
      exportingDocx={tool.exportingDocx}
      draftTime={tool.draftTime}
      draftTriadPoints={tool.draftTriadPoints}
      draftBehavior={tool.draftBehavior}
      draftComment={tool.draftComment}
      editingTimestampId={tool.editingTimestampId}
      timestampFormError={tool.timestampFormError}
      manualCore={tool.state.core}
      manualWing={tool.state.wing}
      validWings={tool.validWings}
      gutFix={tool.state.gutFix}
      gutWing={tool.state.gutWing}
      heartFix={tool.state.heartFix}
      heartWing={tool.state.heartWing}
      headFix={tool.state.headFix}
      headWing={tool.state.headWing}
      trifixOrder={tool.activeTrifixOrder}
      isCustomTrifixOrder={Boolean(tool.state.trifixOrder)}
      trifixDisplay={tool.trifixDisplay}
      instincts={tool.state.instincts}
      instinctRoles={tool.state.instinctRoles}
      compartmentalizedInstinct={tool.compartmentalizedInstinct}
      onVideoUrlChange={tool.handleVideoUrlChange}
      onVideoTitleChange={tool.handleVideoTitleChange}
      onVideoNotesChange={tool.handleVideoNotesChange}
      onDeleteVideoNoteFile={
        canEdit && onDeleteVideoNote ? () => void tool.handleDeleteActiveVideoNoteFile() : undefined
      }
      onSwitchSavedVideoSession={tool.handleSwitchSavedVideoSession}
      onToggleShowPlayer={() => tool.setShowPlayer((prev) => !prev)}
      onToggleDockPlayer={() => {
        const nextDock = !isDockedInRail;
        tool.setDockPlayer(nextDock);
        if (nextDock && tool.isDesktop) {
          tool.setRailTab('video');
          if (tool.workspaceTab === 'video') tool.setWorkspaceTab('triads');
        } else {
          tool.setWorkspaceTab('video');
        }
      }}
      onClearVideoSession={tool.handleClearVideoSession}
      onIframeLoad={tool.handleIframeLoad}
      onHtmlVideoTimeUpdate={tool.handleHtmlVideoTimeUpdate}
      onHtmlVideoPlay={tool.handleHtmlVideoPlay}
      onHtmlVideoPause={tool.handleHtmlVideoPause}
      onMarkCurrentTimestamp={tool.handleMarkCurrentTimestamp}
      onQuickMarkTimestamp={tool.handleQuickMarkTimestamp}
      onCaptureVideoTime={tool.handleCaptureVideoTime}
      onDraftTimeChange={(value) => {
        tool.setDraftTime(value);
        if (tool.timestampFormError) tool.setTimestampFormError(null);
      }}
      onDraftBehaviorChange={(value) => {
        tool.setDraftBehavior(value);
        if (tool.timestampFormError) tool.setTimestampFormError(null);
      }}
      onDraftCommentChange={tool.setDraftComment}
      onToggleDraftTriadPoint={tool.toggleDraftTriadPoint}
      onPullToolTriadPoints={() =>
        tool.setDraftTriadPoints((prev) =>
          sanitizeTriadPoints([...prev, ...tool.getSelectedToolTriadPoints()]),
        )
      }
      onClearDraftTriadPoints={() => tool.setDraftTriadPoints([])}
      onAdjustManualTally={tool.handleAdjustManualTally}
      onResetManualTallies={tool.handleResetManualTallies}
      onSetManualCore={tool.setManualCore}
      onSetCoreWing={tool.setCoreWing}
      onSetCenterFix={tool.setCenterFix}
      onSetCenterFixWing={tool.setCenterFixWing}
      onSetTrifixOrder={tool.setTrifixOrder}
      womByFix={tool.state.womByFix}
      fixationStepsByFix={tool.state.fixationStepsByFix}
      wingsOfMovementDisplay={tool.wingsOfMovementDisplay}
      wingsOfMovementLines={tool.wingsOfMovementLines}
      fixationStepsDisplay={tool.fixationStepsDisplay}
      onSetWomWing={tool.setWomWing}
      onClearWom={tool.clearWom}
      onSetFixationStep={tool.setFixationStep}
      onClearFixationSteps={tool.clearFixationSteps}
      onToggleInstinctRole={tool.toggleInstinctRole}
      onSetManualInstinctStack={tool.setManualInstinctStack}
      onClearInstincts={() =>
        tool.setState((prev) => ({ ...prev, instincts: '', instinctRoles: {} }))
      }
      onClearManualFinal={() =>
        tool.setState((prev) => ({
          ...prev,
          core: '',
          wing: '',
          gutWing: '',
          heartWing: '',
          headWing: '',
          trifixOrder: null,
          instincts: '',
          instinctRoles: {},
          womByFix: {},
          fixationStepsByFix: {},
        }))
      }
      onExportDocx={() => void tool.handleExportDocx()}
      onExportPdf={tool.handleExportPdf}
      onDownloadPng={tool.handleDownloadPng}
      onSaveTimestamp={tool.handleSaveTimestamp}
      onCancelEditTimestamp={tool.resetTimestampComposer}
      onJumpToTimestamp={tool.handleJumpToTimestamp}
      onJumpToSeconds={tool.handleJumpToSeconds}
      onInsertTranscriptQuote={tool.handleInsertTranscriptQuote}
      onStartEditTimestamp={tool.handleStartEditTimestamp}
      onDeleteTimestamp={tool.handleDeleteTimestamp}
      onSaveToCard={
        canEdit && (onSaveToRecord || onSaveVideoNote)
          ? (mode) => void tool.handleSaveToCard(mode)
          : undefined
      }
      onSendToEntry={tool.handleSendToEntry}
    />
  ) : null;

  const activeWorkspaceTab =
    !isEditorMode && tool.workspaceTab === 'video' ? 'triads' : tool.workspaceTab;

  return (
    <section className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4 min-w-0">
      {/* Page Header */}
      <EditorialPageHeader
        kicker={
          isEditorMode
            ? 'Tool · Editing & Video Notes'
            : 'Typing Workbench · Triads & Trifix'
        }
        title="Tool"
        meta={
          <span>
            {tool.plainReadout.confidenceLabel} · {tool.totalSelectionsCount} cue
            {tool.totalSelectionsCount === 1 ? '' : 's'}
            {tool.plainReadout.likelyCoreCode
              ? ` · Likely core: ${tool.plainReadout.likelyCoreCode}`
              : ''}
            {isEditorMode && tool.adminVideo.timestamps.length > 0
              ? ` · ${tool.adminVideo.timestamps.length} ${
                  tool.adminVideo.timestamps.length === 1 ? 'clip' : 'clips'
                }`
              : ''}
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Tool mode"
              className="inline-flex border border-[var(--border-line)] bg-[var(--bg-section)] p-0.5"
            >
              <button
                type="button"
                onClick={() => handleSetMode('guided')}
                aria-pressed={!isEditorMode}
                className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  !isEditorMode
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-strong)]'
                    : 'border border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Guided
              </button>
              <button
                type="button"
                onClick={() => handleSetMode('editor')}
                aria-pressed={isEditorMode}
                className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isEditorMode
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-strong)]'
                    : 'border border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Editor
              </button>
            </div>

            {canEdit && onOpenTypingManager && (
              <button
                type="button"
                onClick={onOpenTypingManager}
                className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Profiles &amp; Reports
              </button>
            )}

            <button
              type="button"
              onClick={() => tool.setConfirmReset(true)}
              disabled={!tool.hasAnySelection}
              className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        }
      />

      {/* Active Subject Bar (Minimal in Guided Mode, Publishing Controls in Editor Mode) */}
      <div className="p-3.5 sm:p-4 border border-[var(--border-line)] bg-[var(--bg-section)] space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className={isEditorMode ? 'md:col-span-4' : 'md:col-span-7'}>
            <label
              htmlFor="typing-subject"
              className="block text-[11px] font-mono text-[var(--text-muted)] mb-1"
            >
              Person's name (optional)
            </label>
            <input
              id="typing-subject"
              type="text"
              value={tool.state.subject}
              onChange={(e) =>
                tool.setState((prev) => ({ ...prev, subject: e.target.value }))
              }
              placeholder="Enter a person's name"
              className="w-full px-3 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors"
            />
          </div>

          {!isEditorMode && (
            <div className="md:col-span-5 text-xs text-[var(--text-secondary)] leading-relaxed md:pb-1">
              Start with <span className="font-medium text-[var(--text-primary)]">1. Triads</span>{' '}
              and select 2–3 cues, then copy your summary or download a PNG card.
            </div>
          )}

          {isEditorMode && (
            <>
              <div className="md:col-span-4">
                <label
                  htmlFor="tool-target-record"
                  className="block text-[11px] font-mono text-[var(--text-muted)] mb-1"
                >
                  {canEdit ? 'Profile to Update' : 'Reference Profile (optional)'}
                </label>
                <select
                  id="tool-target-record"
                  value={tool.adminVideo.targetEntryId}
                  onChange={(e) => tool.handleSelectTargetEntry(e.target.value)}
                  className="w-full h-10 sm:h-auto px-3 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="">
                    {canEdit
                      ? 'New profile (choose Publish new card)'
                      : 'New subject (scratchpad)'}
                  </option>
                  {tool.sortedTargetEntries.map((entry) => {
                    const allNotes = entry.videoNotes ?? [];
                    const myNoteCount = adminUserId
                      ? allNotes.filter((note) => note.createdBy === adminUserId).length
                      : allNotes.length;
                    const hasVideo =
                      myNoteCount > 0 || (allNotes.length === 0 && Boolean(entry.typingVideoUrl));
                    return (
                      <option key={entry.id} value={entry.id}>
                        {entry.name} · {formatCoreWing(entry.core, entry.wing)}
                        {myNoteCount > 1
                          ? ` · ${myNoteCount} my files`
                          : myNoteCount === 1
                            ? ' · 1 my file'
                            : hasVideo
                              ? ' · video'
                              : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="md:col-span-4 flex flex-wrap md:justify-end gap-2">
                {tool.selectedTargetEntry ? (
                  <>
                    <button
                      type="button"
                      onClick={tool.handleLoadRecordIntoTool}
                      title={`Load ${tool.selectedTargetEntry.name}'s saved profile and video`}
                      className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Load card
                    </button>
                    {canEdit && tool.safeVideoHref && onSaveVideoNote && (
                      <button
                        type="button"
                        onClick={() => void tool.handleSaveToCard('video')}
                        disabled={tool.savingToCard}
                        title="Save only the video link, title, notes, and timestamps without changing the profile's core, trifix, or wings"
                        className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save video note only
                      </button>
                    )}
                    {canEdit && onSaveToRecord && (
                      <button
                        type="button"
                        onClick={() => void tool.handleSaveToCard('full')}
                        disabled={tool.savingToCard}
                        className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {tool.savingToCard
                          ? 'Saving...'
                          : tool.safeVideoHref
                            ? 'Update profile + video'
                            : 'Update profile'}
                      </button>
                    )}
                    {!canEdit && (
                      <button
                        type="button"
                        onClick={tool.handleSendToEntry}
                        className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Submit request
                      </button>
                    )}
                  </>
                ) : canEdit ? (
                  <button
                    type="button"
                    onClick={tool.handleSendToEntry}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Publish new card
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={tool.handleSendToEntry}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Submit typing request
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {isEditorMode && tool.cardSaveStatus && (
          <p
            className={`text-xs ${
              tool.cardSaveStatus.type === 'success'
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--danger-text)]'
            }`}
          >
            {tool.cardSaveStatus.text}
          </p>
        )}
      </div>

      {/* Step Flow Tabs: Video Studio first (Editor), then Triads, then Core/Trifix/Instincts */}
      <div className="border-b border-[var(--border-line)] flex items-center gap-1.5 sm:gap-1 overflow-x-auto min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {isEditorMode && (
          <button
            type="button"
            onClick={() => {
              tool.setWorkspaceTab('video');
            }}
            className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 sm:py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeWorkspaceTab === 'video'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            1. Video Studio
            {tool.adminVideo.timestamps.length > 0 && (
              <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums">
                ({tool.adminVideo.timestamps.length})
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => tool.setWorkspaceTab('triads')}
          className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 sm:py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeWorkspaceTab === 'triads'
              ? 'border-[var(--accent)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          {isEditorMode ? '2. Triads' : '1. Triads'}
          {tool.totalSelectionsCount > 0 && (
            <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums">
              ({tool.totalSelectionsCount})
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => tool.setWorkspaceTab('profile')}
          className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 sm:py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeWorkspaceTab === 'profile'
              ? 'border-[var(--accent)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          {isEditorMode ? '3. Core, Trifix & Instincts' : '2. Core, Trifix & Instincts'}
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start min-w-0">
        <div className="lg:col-span-7 xl:col-span-8 min-w-0">
          {activeWorkspaceTab === 'triads' ? (
            <TriadWorkbench
              state={tool.state}
              isEditorMode={isEditorMode}
              canUndo={tool.canUndoTriad}
              selectedTraits={tool.plainReadout.traits}
              timestampTriadCounts={tool.timestampTriadCounts}
              onToggleCenterExpression={tool.toggleCenterExpression}
              onToggleCenterTriad={tool.toggleCenterTriad}
              onClearCenters={tool.clearCentersSelections}
              onClearSystem={tool.clearSystemSelections}
              onUndo={tool.handleUndoTriad}
              onClearAll={() => tool.setConfirmReset(true)}
              onRemoveTrait={handleRemoveTrait}
              onApplyVideoEvidence={tool.applyVideoEvidenceToTriads}
            />
          ) : activeWorkspaceTab === 'profile' ? (
            <CoreTrifixInstinctsPanel
              state={tool.state}
              matchByType={tool.matchByType}
              validWings={tool.validWings}
              trifixDisplay={tool.trifixDisplay}
              orderedFixes={tool.orderedFixes}
              wingsOfMovementLines={tool.wingsOfMovementLines}
              fixationStepsDisplay={tool.fixationStepsDisplay}
              hasAnyInstinctSelection={tool.hasAnyInstinctSelection}
              compartmentalizedInstinct={tool.compartmentalizedInstinct}
              onSelectCore={tool.selectCore}
              onSetCoreWing={tool.setCoreWing}
              onSetCenterFix={tool.setCenterFix}
              onSetCenterFixWing={tool.setCenterFixWing}
              onSetWomWing={tool.setWomWing}
              onClearWom={tool.clearWom}
              onSetFixationStep={tool.setFixationStep}
              onClearFixationSteps={tool.clearFixationSteps}
              onToggleInstinctRole={tool.toggleInstinctRole}
              onToggleInstinctStack={tool.toggleInstinctStack}
              onClearInstincts={() =>
                tool.setState((prev) => ({ ...prev, instincts: '', instinctRoles: {} }))
              }
              onUpdateCoreEvidence={(coreEvidence) =>
                tool.setState((prev) => ({ ...prev, coreEvidence }))
              }
              onUpdateTrifixEvidence={(trifixEvidence) =>
                tool.setState((prev) => ({ ...prev, trifixEvidence }))
              }
              onUpdateNotes={(notes) => tool.setState((prev) => ({ ...prev, notes }))}
              onUpdateSubtypeNotes={(subtypeNotes) =>
                tool.setState((prev) => ({ ...prev, subtypeNotes }))
              }
            />
          ) : (
            videoStudioNode
          )}
        </div>

        <ToolSummaryRail
          canEdit={canEdit}
          isEditorMode={isEditorMode}
          entries={entries}
          state={tool.state}
          readout={tool.plainReadout}
          hasAnyFixWing={tool.hasAnyFixWing}
          hasAnyInstinctSelection={tool.hasAnyInstinctSelection}
          totalSelectionsCount={tool.totalSelectionsCount}
          matchByType={tool.matchByType}
          railTab={tool.railTab}
          isDockedVideoActive={isDockedInRail}
          isVideoTabActive={activeWorkspaceTab === 'video'}
          safeVideoHref={tool.safeVideoHref}
          videoTitle={tool.adminVideo.videoTitle}
          videoNotes={tool.adminVideo.videoNotes}
          timestamps={tool.adminVideo.timestamps}
          exportingDocx={tool.exportingDocx}
          selectedTargetEntry={tool.selectedTargetEntry}
          savingToCard={tool.savingToCard}
          cardSaveStatus={tool.cardSaveStatus}
          copied={tool.copied}
          dockedPlayerNode={dockedPlayerNode}
          videoStudioNode={videoStudioNode}
          onChangeRailTab={tool.setRailTab}
          onSelectCore={tool.selectCore}
          onCopySummary={() => void tool.handleCopySummary()}
          onDownloadPng={tool.handleDownloadPng}
          onExportDocx={() => void tool.handleExportDocx()}
          onExportPdf={tool.handleExportPdf}
          onSaveToCard={(mode) => void tool.handleSaveToCard(mode)}
          onSendToEntry={tool.handleSendToEntry}
          onSwitchToEditor={() => handleSetMode('editor')}
          onOpenExpandedVideo={() => {
            tool.setDockPlayer(false);
            tool.setWorkspaceTab('video');
          }}
          onOpenEntry={onOpenEntry}
          onBrowseCatalog={onBrowseCatalog}
        />
      </div>

      {tool.confirmReset && (
        <ConfirmDialog
          title="Reset tool?"
          description="This clears your selected triads, core type, trifix, instincts, and notes."
          confirmLabel="Reset"
          onCancel={() => tool.setConfirmReset(false)}
          onConfirm={tool.handleResetConfirmed}
        />
      )}
    </section>
  );
}
