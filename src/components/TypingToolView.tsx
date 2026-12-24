import { Download, Layers, Plus, RotateCcw, Save, Sliders, Video } from 'lucide-react';
import { formatCoreWing } from '../lib/validation';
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
import { ToolSummaryRail } from './tool/ToolSummaryRail';
import { TriadWorkbench } from './tool/TriadWorkbench';
import {
  type SaveToolToRecordPayload,
  useTypingToolState,
} from '../hooks/useTypingToolState';

interface TypingToolViewProps {
  canEdit: boolean;
  adminUserId?: string | null;
  entries?: EnneagramEntry[];
  initialEntryId?: string | null;
  initialPrefill?: Partial<EnneagramEntryInput> | null;
  onUseForEntry: (prefill: EnneagramEntryInput) => void;
  onSaveToRecord?: (entryId: string, payload: SaveToolToRecordPayload) => Promise<void>;
  onSaveVideoNote?: (entryId: string, input: VideoNoteFileInput) => Promise<VideoNoteFile>;
  onDeleteVideoNote?: (entryId: string, noteId: string) => Promise<void>;
}

export function TypingToolView({
  canEdit,
  adminUserId = null,
  entries = [],
  initialEntryId = null,
  initialPrefill = null,
  onUseForEntry,
  onSaveToRecord,
  onSaveVideoNote,
  onDeleteVideoNote,
}: TypingToolViewProps) {
  const tool = useTypingToolState({
    canEdit,
    adminUserId,
    entries,
    initialEntryId,
    initialPrefill,
    onUseForEntry,
    onSaveToRecord,
    onSaveVideoNote,
    onDeleteVideoNote,
  });

  const isDockedInRail = Boolean(tool.isDockedVideoActive && tool.workspaceTab !== 'video');

  const dockedPlayerNode = canEdit ? (
    <AdminVideoPlayerBox
      videoSource={tool.videoSource}
      showPlayer={tool.showPlayer}
      isDesktop={tool.isDesktop}
      dockPlayer={tool.dockPlayer}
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
        const nextDock = !tool.dockPlayer;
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

  const videoStudioNode = canEdit ? (
    <AdminVideoStudio
      compact={isDockedInRail}
      hidePlayer={isDockedInRail}
      videoUrl={tool.adminVideo.videoUrl}
      videoTitle={tool.adminVideo.videoTitle}
      videoNotes={tool.adminVideo.videoNotes}
      isSavedVideoNote={Boolean(tool.activeSavedVideoNote)}
      hasTargetEntry={Boolean(tool.selectedTargetEntry)}
      savingToCard={tool.savingToCard}
      trimmedVideoUrl={tool.trimmedVideoUrl}
      safeVideoHref={tool.safeVideoHref}
      videoUrlError={tool.videoUrlError}
      videoSource={tool.videoSource}
      canWatchInline={tool.canWatchInline}
      canSeekInline={tool.canSeekInline}
      showPlayer={tool.showPlayer}
      isDesktop={tool.isDesktop}
      dockPlayer={tool.dockPlayer}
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
      draftTime={tool.draftTime}
      draftTriadPoints={tool.draftTriadPoints}
      draftBehavior={tool.draftBehavior}
      draftComment={tool.draftComment}
      editingTimestampId={tool.editingTimestampId}
      timestampFormError={tool.timestampFormError}
      onVideoUrlChange={tool.handleVideoUrlChange}
      onVideoTitleChange={tool.handleVideoTitleChange}
      onVideoNotesChange={tool.handleVideoNotesChange}
      onDeleteVideoNoteFile={
        onDeleteVideoNote ? () => void tool.handleDeleteActiveVideoNoteFile() : undefined
      }
      onSwitchSavedVideoSession={tool.handleSwitchSavedVideoSession}
      onToggleShowPlayer={() => tool.setShowPlayer((prev) => !prev)}
      onToggleDockPlayer={() => {
        const nextDock = !tool.dockPlayer;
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
      onPullToolTriadPoints={() => tool.setDraftTriadPoints(tool.getSelectedToolTriadPoints())}
      onClearDraftTriadPoints={() => tool.setDraftTriadPoints([])}
      onSaveTimestamp={tool.handleSaveTimestamp}
      onCancelEditTimestamp={tool.resetTimestampComposer}
      onJumpToTimestamp={tool.handleJumpToTimestamp}
      onStartEditTimestamp={tool.handleStartEditTimestamp}
      onDeleteTimestamp={tool.handleDeleteTimestamp}
    />
  ) : null;

  const showVideoWorkspaceTab = canEdit;

  return (
    <section className="max-w-7xl w-full mx-auto px-5 sm:px-6 py-5 sm:py-6 space-y-4">
      {/* Page Header */}
      <EditorialPageHeader
        kicker="Analytical Workbench · Triads & Media"
        title="Tool"
        meta={
          <span>
            {tool.totalSelectionsCount} triad{' '}
            {tool.totalSelectionsCount === 1 ? 'selection' : 'selections'}
            {tool.exactCoreMatches.length > 0
              ? ` · ${
                  tool.exactCoreMatches.length === 1
                    ? `match: ${tool.exactCoreMatches[0]}`
                    : `matches: ${tool.exactCoreMatches.join(', ')}`
                }`
              : ''}
            {canEdit && tool.adminVideo.timestamps.length > 0
              ? ` · ${tool.adminVideo.timestamps.length} ${
                  tool.adminVideo.timestamps.length === 1 ? 'clip' : 'clips'
                }`
              : ''}
          </span>
        }
        actions={
          <button
            type="button"
            onClick={() => tool.setConfirmReset(true)}
            disabled={!tool.hasAnySelection}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        }
      />

      {/* Unified Active Typing Target Bar */}
      <div className="p-4 border border-[var(--border-line)] bg-[var(--bg-section)] space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className={canEdit ? 'md:col-span-4' : 'md:col-span-8'}>
            <label
              htmlFor="typing-subject"
              className="block text-[11px] text-[var(--text-muted)] mb-1"
            >
              Subject / Name
            </label>
            <input
              id="typing-subject"
              type="text"
              value={tool.state.subject}
              onChange={(e) =>
                tool.setState((prev) => ({ ...prev, subject: e.target.value }))
              }
              placeholder="Person, character, or subject..."
              className="w-full px-3 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors"
            />
          </div>

          {canEdit && (
            <>
              <div className="md:col-span-4">
                <label
                  htmlFor="tool-target-record"
                  className="block text-[11px] text-[var(--text-muted)] mb-1"
                >
                  Target Catalog Card
                </label>
                <select
                  id="tool-target-record"
                  value={tool.adminVideo.targetEntryId}
                  onChange={(e) => tool.handleSelectTargetEntry(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  <option value="">New card (use Publish new card)</option>
                  {tool.sortedTargetEntries.map((entry) => {
                    const noteCount = entry.videoNotes?.length ?? 0;
                    const hasVideo = noteCount > 0 || Boolean(entry.typingVideoUrl);
                    return (
                      <option key={entry.id} value={entry.id}>
                        {entry.name} · {formatCoreWing(entry.core, entry.wing)}
                        {noteCount > 1
                          ? ` · ${noteCount} videos`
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
                      title={`Load ${tool.selectedTargetEntry.name}'s saved profile & video into tool`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Load card
                    </button>
                    {tool.safeVideoHref && onSaveVideoNote && (
                      <button
                        type="button"
                        onClick={() => void tool.handleSaveToCard('video')}
                        disabled={tool.savingToCard}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save video note
                      </button>
                    )}
                    {onSaveToRecord && (
                      <button
                        type="button"
                        onClick={() => void tool.handleSaveToCard('full')}
                        disabled={tool.savingToCard}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {tool.savingToCard
                          ? 'Saving...'
                          : tool.safeVideoHref
                            ? 'Update profile + video'
                            : 'Update profile'}
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={tool.handleSendToEntry}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Publish new card
                  </button>
                )}
              </div>
            </>
          )}

          {!canEdit && (
            <div className="md:col-span-4 flex md:justify-end">
              <button
                type="button"
                onClick={tool.handleSendToEntry}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Request typing
              </button>
            </div>
          )}
        </div>

        {tool.cardSaveStatus && (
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

      {/* Workspace Mode Switch */}
      <div className="border-b border-[var(--border-line)] flex items-center gap-1 overflow-x-auto">
        <button
          type="button"
          onClick={() => tool.setWorkspaceTab('triads')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tool.workspaceTab === 'triads'
              ? 'border-[var(--accent)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          1. Triads Matrix
          {tool.totalSelectionsCount > 0 && (
            <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums">
              ({tool.totalSelectionsCount})
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => tool.setWorkspaceTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tool.workspaceTab === 'profile'
              ? 'border-[var(--accent)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          2. Core, Trifix &amp; Instincts
        </button>

        {showVideoWorkspaceTab && (
          <button
            type="button"
            onClick={() => {
              tool.setDockPlayer(false);
              tool.setWorkspaceTab('video');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tool.workspaceTab === 'video'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            3. Video Studio
            {tool.adminVideo.timestamps.length > 0 && (
              <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums">
                ({tool.adminVideo.timestamps.length})
              </span>
            )}
          </button>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 xl:col-span-8 min-w-0">
          {tool.workspaceTab === 'triads' ? (
            <TriadWorkbench
              state={tool.state}
              canEdit={canEdit}
              timestampTriadCounts={tool.timestampTriadCounts}
              onToggleCenterExpression={tool.toggleCenterExpression}
              onToggleCenterTriad={tool.toggleCenterTriad}
              onClearCenters={tool.clearCentersSelections}
              onClearSystem={tool.clearSystemSelections}
              onApplyVideoEvidence={tool.applyVideoEvidenceToTriads}
            />
          ) : tool.workspaceTab === 'profile' ? (
            <CoreTrifixInstinctsPanel
              state={tool.state}
              matchByType={tool.matchByType}
              validWings={tool.validWings}
              trifixDisplay={tool.trifixDisplay}
              hasAnyInstinctSelection={tool.hasAnyInstinctSelection}
              compartmentalizedInstinct={tool.compartmentalizedInstinct}
              onSelectCore={tool.selectCore}
              onSetCoreWing={tool.setCoreWing}
              onSetCenterFix={tool.setCenterFix}
              onSetCenterFixWing={tool.setCenterFixWing}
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
          state={tool.state}
          headlineCore={tool.headlineCore}
          trifixDisplay={tool.trifixDisplay}
          hasAnyFixWing={tool.hasAnyFixWing}
          hasAnyInstinctSelection={tool.hasAnyInstinctSelection}
          totalSelectionsCount={tool.totalSelectionsCount}
          matchByType={tool.matchByType}
          railTab={tool.railTab}
          isDockedVideoActive={tool.isDockedVideoActive}
          safeVideoHref={tool.safeVideoHref}
          videoTitle={tool.adminVideo.videoTitle}
          videoNotes={tool.adminVideo.videoNotes}
          timestamps={tool.adminVideo.timestamps}
          selectedTargetEntry={tool.selectedTargetEntry}
          savingToCard={tool.savingToCard}
          copied={tool.copied}
          dockedPlayerNode={dockedPlayerNode}
          videoStudioNode={videoStudioNode}
          onChangeRailTab={tool.setRailTab}
          onSelectCore={tool.selectCore}
          onCopySummary={() => void tool.handleCopySummary()}
          onSaveToCard={(mode) => void tool.handleSaveToCard(mode)}
          onSendToEntry={tool.handleSendToEntry}
          onOpenExpandedVideo={() => {
            tool.setDockPlayer(false);
            tool.setWorkspaceTab('video');
          }}
        />
      </div>

      {tool.confirmReset && (
        <ConfirmDialog
          title="Reset tool?"
          description="This clears your selected triads, core, trifix, instincts, and notes."
          confirmLabel="Reset"
          onCancel={() => tool.setConfirmReset(false)}
          onConfirm={tool.handleResetConfirmed}
        />
      )}
    </section>
  );
}
