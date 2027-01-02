import { Download, Globe, HelpCircle, Layers, Lock, Redo2, RotateCcw, Search, Sliders, Undo2, Video, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CenterTriadSystemId } from '../data/typingToolData';
import { buildAdminIdentityResolver } from '../lib/adminReports';
import {
  type CollaboratedCandidate,
  buildCollaboratedCandidatesForSubject,
} from '../lib/collaboratedReport';
import { fetchEditors } from '../lib/firebase';
import type { SelectedTraitChip } from '../lib/toolReadout';
import {
  findCenterTriadCombo,
  formatCoreWing,
  formatEntrySummary,
  formatTrifix,
  getShortVideoLinkLabel,
  sanitizeTriadPoints,
} from '../lib/validation';
import type {
  ContentVisibility,
  EditorSummary,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryVisibility,
  VideoNoteFile,
  VideoNoteFileInput,
} from '../types/enneagram';
import { CollaboratedPdfModal } from './CollaboratedPdfModal';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialPageHeader } from './EditorialHeader';
import {
  ADMIN_TOUR_STORAGE_KEY,
  AdminGuidedTour,
  AdminTourPromptBar,
  type AdminTourStep,
} from './tool/AdminGuidedTour';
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
  initialNoteId?: string | null;
  initialPrefill?: Partial<EnneagramEntryInput> | null;
  onUseForEntry: (prefill: EnneagramEntryInput) => void;
  onSaveToRecord?: (entryId: string, payload: SaveToolToRecordPayload) => Promise<void>;
  onSaveVideoNote?: (entryId: string, input: VideoNoteFileInput) => Promise<VideoNoteFile>;
  onDeleteVideoNote?: (entryId: string, noteId: string) => Promise<void>;
  onSetEntryVisibility?: (entryId: string, visibility: EntryVisibility) => Promise<void>;
  onSetEntryVideoVisibility?: (entryId: string, videoVisibility: ContentVisibility) => Promise<void>;
  onSetVideoNoteVisibility?: (
    entryId: string,
    noteId: string,
    visibility: ContentVisibility,
  ) => Promise<VideoNoteFile>;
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
  initialNoteId = null,
  initialPrefill = null,
  onUseForEntry,
  onSaveToRecord,
  onSaveVideoNote,
  onDeleteVideoNote,
  onSetEntryVisibility,
  onSetEntryVideoVisibility,
  onSetVideoNoteVisibility,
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
    initialNoteId,
    initialPrefill,
    onUseForEntry,
    onSaveToRecord,
    onSaveVideoNote,
    onDeleteVideoNote,
    onSetEntryVisibility,
    onSetEntryVideoVisibility,
    onSetVideoNoteVisibility,
  });

  const isEditorMode = tool.isEditorMode;
  const [profileSearchQuery, setProfileSearchQuery] = useState('');
  const [profileVisibilityFilter, setProfileVisibilityFilter] = useState<'all' | 'public' | 'admin_only'>('all');
  const [isProfilePickerOpen, setIsProfilePickerOpen] = useState(false);
  const [highlightedProfileIndex, setHighlightedProfileIndex] = useState(0);
  const profilePickerRef = useRef<HTMLDivElement | null>(null);

  const [hasSeenAdminTour, setHasSeenAdminTour] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(ADMIN_TOUR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [forceOpenSourceNonce, setForceOpenSourceNonce] = useState(0);
  const [forceVideoRailSummaryNonce, setForceVideoRailSummaryNonce] = useState(0);
  const [editors, setEditors] = useState<EditorSummary[]>([]);
  const [collaboratedModalOpen, setCollaboratedModalOpen] = useState(false);

  useEffect(() => {
    if (!canEdit) return;
    let active = true;
    void fetchEditors()
      .then((list) => {
        if (active) setEditors(list);
      })
      .catch(() => {
        // Ignore editor directory lookup failures in non-privileged sessions
      });
    return () => {
      active = false;
    };
  }, [canEdit]);

  const identityResolver = useMemo(
    () => buildAdminIdentityResolver([], editors, adminUserId, adminUserName),
    [editors, adminUserId, adminUserName],
  );

  const activeToolCandidate = useMemo<CollaboratedCandidate | null>(() => {
    const subjectText = (tool.state.subject.trim() || tool.selectedTargetEntry?.name || '').trim();
    if (!subjectText) return null;
    const hasContent =
      tool.hasAnySelection ||
      tool.adminVideo.timestamps.length > 0 ||
      Boolean(tool.trimmedVideoUrl) ||
      Boolean(tool.activeSavedVideoNote);
    if (!hasContent) return null;

    const ownerUid = adminUserId?.trim() || 'current-editor';
    const ownerName = adminUserName?.trim() || 'Current Editor';
    const coreCode = tool.plainReadout.finalCoreCode || '';
    const wingLabel = tool.plainReadout.wingLabel || 'Unset';
    const trifixLabel =
      tool.plainReadout.trifixBreakdown ||
      (tool.plainReadout.trifixStemLabel !== 'Unset' ? tool.plainReadout.trifixStemLabel : 'Unset');
    const instinctsLabel =
      tool.plainReadout.instinctSummary !== 'Unset'
        ? tool.plainReadout.instinctSummary
        : 'Unset';
    const safeUrl = tool.safeVideoHref ?? tool.trimmedVideoUrl;
    const reportTitle =
      tool.adminVideo.videoTitle.trim() ||
      (safeUrl ? getShortVideoLinkLabel(safeUrl) : '') ||
      'Current Session';

    return {
      id: `active-tool:${tool.activeSavedVideoNote?.id || ownerUid}`,
      adminUid: ownerUid,
      adminName: ownerName,
      entryId: tool.selectedTargetEntry?.id ?? '',
      noteId: tool.activeSavedVideoNote?.id ?? '',
      reportTitle,
      visibilityLabel: tool.isDirty
        ? 'Current Session'
        : tool.videoVisibility === 'public'
          ? 'Public'
          : 'Admin Only',
      videoUrl: safeUrl,
      updatedAtMs: Date.now(),
      updatedAtLabel: 'Active session',
      finalCoreLabel: tool.plainReadout.finalCoreLabel || 'Unset',
      wingLabel,
      trifixLabel,
      instinctsLabel,
      wingsOfMovementLines: tool.plainReadout.wingsOfMovementLines,
      fixationSteps: tool.plainReadout.fixationSteps,
      observationTallies:
        tool.observationTallySummary.totalCount > 0
          ? tool.observationTallySummary
          : undefined,
      tallies: tool.triadTallies.map((row) => {
        const combo = findCenterTriadCombo(row.tag);
        return {
          tag: row.tag,
          clipCount: row.clipCount,
          manualDelta: row.manualDelta,
          totalCount: row.totalCount,
          centerHint: combo?.center,
          typeHint: combo?.typeCode,
        };
      }),
      clips: tool.adminVideo.timestamps.map((clip) => ({
        time: clip.time,
        behavior: clip.behavior,
        triadPoints: clip.triadPoints,
        comment: clip.comment,
      })),
      coreCompareValue: coreCode ? `Type ${coreCode}` : 'Unset',
      wingCompareValue: wingLabel,
      trifixCompareValue: trifixLabel,
      stackingCompareValue: instinctsLabel,
    };
  }, [
    tool.state.subject,
    tool.selectedTargetEntry,
    tool.hasAnySelection,
    tool.adminVideo.timestamps,
    tool.adminVideo.videoTitle,
    tool.trimmedVideoUrl,
    tool.safeVideoHref,
    tool.activeSavedVideoNote,
    tool.plainReadout,
    tool.isDirty,
    tool.videoVisibility,
    tool.observationTallySummary,
    tool.triadTallies,
    adminUserId,
    adminUserName,
  ]);

  const collaboratedData = useMemo(() => {
    const subjectName = (tool.state.subject.trim() || tool.selectedTargetEntry?.name || '').trim();
    if (!subjectName && !tool.selectedTargetEntry) {
      return { subjectName: '', candidates: [] as CollaboratedCandidate[] };
    }
    return buildCollaboratedCandidatesForSubject({
      entries,
      resolver: identityResolver,
      entryId: tool.selectedTargetEntry?.id ?? null,
      subjectName,
      activeToolCandidate: canEdit ? activeToolCandidate : null,
    });
  }, [
    entries,
    identityResolver,
    tool.state.subject,
    tool.selectedTargetEntry,
    canEdit,
    activeToolCandidate,
  ]);

  const markAdminTourSeen = useCallback(() => {
    setHasSeenAdminTour(true);
    try {
      window.localStorage.setItem(ADMIN_TOUR_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage quota or privacy restrictions
    }
  }, []);

  const handleOpenAdminTour = useCallback(() => {
    setIsTourOpen(true);
  }, []);

  const handleCloseAdminTour = useCallback(() => {
    setIsTourOpen(false);
    markAdminTourSeen();
  }, [markAdminTourSeen]);

  const selectedProfileDisplay = tool.selectedTargetEntry
    ? `${tool.selectedTargetEntry.name} · ${formatCoreWing(
        tool.selectedTargetEntry.core,
        tool.selectedTargetEntry.wing,
      )}`
    : '';

  const filteredTargetEntries = useMemo(() => {
    const q = profileSearchQuery.trim().toLowerCase();
    const visFiltered = tool.sortedTargetEntries.filter((entry) => {
      if (!canEdit || profileVisibilityFilter === 'all') return true;
      const isPublic = entry.visibility === 'published';
      const hasAdminOnlyVideo =
        entry.videoVisibility === 'admin_only' ||
        (entry.videoNotes ?? []).some((n) => n.visibility === 'admin_only');
      if (profileVisibilityFilter === 'public') return isPublic && !hasAdminOnlyVideo;
      return !isPublic || hasAdminOnlyVideo;
    });
    if (!q) return visFiltered.slice(0, 20);
    return visFiltered
      .filter((entry) => {
        const coreLabel = formatCoreWing(entry.core, entry.wing).toLowerCase();
        const trifixLabel = formatTrifix(entry.trifix, entry.trifixWings).toLowerCase();
        const haystack = [
          entry.name,
          entry.subtitle,
          coreLabel,
          `type ${entry.core}`,
          entry.trifix,
          trifixLabel,
          entry.instincts,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 25);
  }, [profileSearchQuery, profileVisibilityFilter, canEdit, tool.sortedTargetEntries]);

  useEffect(() => {
    if (!isProfilePickerOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        profilePickerRef.current &&
        !profilePickerRef.current.contains(event.target as Node)
      ) {
        setIsProfilePickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isProfilePickerOpen]);
  const isDockedInRail = Boolean(
    isEditorMode && tool.isDockedVideoActive && tool.workspaceTab !== 'video',
  );

  const autosaveTimeText = useMemo(() => {
    if (!tool.lastAutosavedAt) return null;
    try {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(tool.lastAutosavedAt));
    } catch {
      return null;
    }
  }, [tool.lastAutosavedAt]);

  // Keyboard shortcuts for faster live typing & undo/redo
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditable =
        !target ||
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      // Undo / Redo outside editable fields
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isEditable) {
        e.preventDefault();
        if (e.shiftKey) {
          tool.handleRedo();
        } else {
          tool.handleUndo();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y' && !isEditable) {
        e.preventDefault();
        tool.handleRedo();
        return;
      }

      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!isEditorMode || !tool.canWatchInline) return;

      if (e.code === 'Space' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        tool.togglePlayPauseInlineVideo();
      } else if (e.key === 'ArrowLeft' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        tool.seekRelativeSeconds(-5);
      } else if (e.key === 'ArrowRight' || e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        tool.seekRelativeSeconds(5);
      } else if (e.key === '[') {
        e.preventDefault();
        tool.handleStepClip(-1);
      } else if (e.key === ']') {
        e.preventDefault();
        tool.handleStepClip(1);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        tool.handleMarkCurrentTimestamp();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        tool.handleQuickMarkTimestamp();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isEditorMode,
    tool.canWatchInline,
    tool.handleUndo,
    tool.handleRedo,
    tool.togglePlayPauseInlineVideo,
    tool.seekRelativeSeconds,
    tool.handleStepClip,
    tool.handleMarkCurrentTimestamp,
    tool.handleQuickMarkTimestamp,
  ]);

  const ensureEditorMode = useCallback(() => {
    tool.setWorkbenchMode('editor');
  }, [tool.setWorkbenchMode]);

  function handleSetMode(next: 'guided' | 'editor') {
    tool.setWorkbenchMode(next);
    if (next === 'guided' && tool.workspaceTab === 'video') {
      tool.setWorkspaceTab('triads');
    } else if (next === 'editor') {
      tool.setWorkspaceTab('video');
    }
  }

  const adminTourSteps = useMemo<AdminTourStep[]>(
    () => [
      {
        id: 'profile-loader',
        target: '[data-tour="profile-loader"]',
        title: 'Load or Create a Profile',
        description:
          'Search for any existing profile to load it directly without blocking prompts, or type a new name to begin a fresh typing session.',
        onBeforeShow: () => {
          ensureEditorMode();
        },
      },
      {
        id: 'video-files',
        target: '[data-tour="video-files"]',
        title: 'Manage Multiple Files',
        description:
          'Use the Source drawer and file strip to attach, switch between, or delete multiple independent video note files under a single profile, each with its own visibility.',
        onBeforeShow: () => {
          ensureEditorMode();
          tool.setWorkspaceTab('video');
          setForceOpenSourceNonce((prev) => prev + 1);
        },
      },
      {
        id: 'typing-scope',
        target: '[data-tour="typing-scope"]',
        title: 'Set Typing Scope',
        description:
          'Entries can be saved flexibly with just a core type, type and wing, instincts, or a full tritype pattern. Toggle Core-only mode anytime inside Final Result when a trifix is still undecided.',
        onBeforeShow: () => {
          ensureEditorMode();
          tool.setWorkspaceTab('video');
        },
      },
      {
        id: 'video-timestamps',
        target: '[data-tour="video-timestamps"]',
        title: 'Video & Timestamp Logging',
        description:
          'Log YouTube timestamps alongside observations for triads, instinct stacking, and key evidence. Pair them with the player mark controls to capture moments as you watch.',
        onBeforeShow: () => {
          ensureEditorMode();
          tool.setWorkspaceTab('video');
        },
      },
      {
        id: 'save-sync',
        target: '[data-tour="save-sync"]',
        title: 'Save & Sync',
        description:
          'Check live draft and sync status here before saving. Choose Save New, Update Existing, or Save Video Note to sync changes directly to the profile detail view.',
        onBeforeShow: () => {
          ensureEditorMode();
          tool.setRailTab('summary');
          setForceVideoRailSummaryNonce((prev) => prev + 1);
        },
      },
      {
        id: 'export-controls',
        target: '[data-tour="export-controls"]',
        title: 'Export',
        description:
          'Copy a formatted summary or export completed notes as PNG cards, PDF reports, Word documents, or JSON drafts for archiving and sharing.',
        onBeforeShow: () => {
          ensureEditorMode();
          tool.setRailTab('summary');
          setForceVideoRailSummaryNonce((prev) => prev + 1);
        },
      },
    ],
    [ensureEditorMode, tool.setRailTab, tool.setWorkspaceTab],
  );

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
      onTogglePlayPause={tool.togglePlayPauseInlineVideo}
      onSeekRelative={tool.seekRelativeSeconds}
      playbackRate={tool.playbackRate}
      onSetPlaybackRate={tool.setInlinePlaybackRate}
      onStepClip={tool.handleStepClip}
      clipCount={tool.adminVideo.timestamps.length}
    />
  ) : null;

  const renderVideoStudio = (opts: {
    compact: boolean;
    hidePlayer: boolean;
    layoutSection: 'full' | 'player-notes' | 'controls';
  }) => (
    <AdminVideoStudio
      compact={opts.compact}
      hidePlayer={opts.hidePlayer}
      layoutSection={opts.layoutSection}
      videoUrl={tool.adminVideo.videoUrl}
      videoTitle={tool.adminVideo.videoTitle}
      videoNotes={tool.adminVideo.videoNotes}
      isSavedVideoNote={Boolean(tool.activeSavedVideoNote)}
      activeVideoSessionKey={tool.activeSavedVideoKey}
      hasTargetEntry={Boolean(tool.selectedTargetEntry)}
      canEdit={canEdit}
      savingToCard={tool.savingToCard}
      onSaveVideoReport={() => void tool.handleSaveToCard('video')}
      videoVisibility={tool.videoVisibility}
      sharedVideoRestricted={tool.sharedVideoRestricted}
      togglingVideoVisibility={tool.togglingVisibility === 'video'}
      onVideoVisibilityChange={tool.setVideoVisibility}
      onToggleSavedVideoVisibility={
        canEdit ? () => void tool.handleToggleActiveVideoVisibility() : undefined
      }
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
      onClearVideoSession={tool.requestClearVideoSession}
      onIframeLoad={tool.handleIframeLoad}
      onHtmlVideoTimeUpdate={tool.handleHtmlVideoTimeUpdate}
      onHtmlVideoPlay={tool.handleHtmlVideoPlay}
      onHtmlVideoPause={tool.handleHtmlVideoPause}
      onMarkCurrentTimestamp={tool.handleMarkCurrentTimestamp}
      onQuickMarkTimestamp={tool.handleQuickMarkTimestamp}
      onCaptureVideoTime={tool.handleCaptureVideoTime}
      onTogglePlayPause={tool.togglePlayPauseInlineVideo}
      onSeekRelative={tool.seekRelativeSeconds}
      playbackRate={tool.playbackRate}
      onSetPlaybackRate={tool.setInlinePlaybackRate}
      onStepClip={tool.handleStepClip}
      syncedClipId={tool.syncedClipId}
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
      observationTallies={tool.observationTallies}
      onAdjustObservationTally={tool.handleAdjustObservationTally}
      onResetObservationTallies={tool.handleResetObservationTallies}
      onResetAllTallies={tool.handleResetAllTallies}
      onLockTopObservationTallies={tool.handleLockTopObservationTallies}
      onSetManualCore={tool.setManualCore}
      onSetCoreWing={tool.setCoreWing}
      includeTrifix={tool.includeTrifix}
      onToggleIncludeTrifix={tool.setIncludeTrifix}
      onSetCenterFix={tool.setCenterFix}
      onSetCenterFixWing={tool.setCenterFixWing}
      onSetTrifixOrder={tool.setTrifixOrder}
      onApplyTrifixCode={tool.applyTrifixCode}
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
      onSaveTimestamp={tool.handleSaveTimestamp}
      onCancelEditTimestamp={tool.resetTimestampComposer}
      onJumpToTimestamp={tool.handleJumpToTimestamp}
      onJumpToSeconds={tool.handleJumpToSeconds}
      onInsertTranscriptQuote={tool.handleInsertTranscriptQuote}
      onStartEditTimestamp={tool.handleStartEditTimestamp}
      onDeleteTimestamp={tool.handleDeleteTimestamp}
      canUndo={tool.canUndo}
      canRedo={tool.canRedo}
      onUndo={tool.handleUndo}
      onRedo={tool.handleRedo}
      forceOpenSourceNonce={forceOpenSourceNonce}
    />
  );

  const videoStudioNode = isEditorMode
    ? renderVideoStudio({
        compact: isDockedInRail,
        hidePlayer: isDockedInRail,
        layoutSection: isDockedInRail ? 'full' : 'player-notes',
      })
    : null;

  const videoControlsNode =
    isEditorMode && !isDockedInRail
      ? renderVideoStudio({
          compact: true,
          hidePlayer: true,
          layoutSection: 'controls',
        })
      : null;

  const activeWorkspaceTab = isEditorMode
    ? 'video'
    : tool.workspaceTab === 'video'
      ? 'triads'
      : tool.workspaceTab;

  return (
    <section className="max-w-7xl w-full mx-auto px-3 sm:px-5 py-3 sm:py-4 space-y-2.5 min-w-0">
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
            {`Final Result: ${
              tool.plainReadout.finalCoreCode
                ? `${tool.plainReadout.finalCoreLabel.replace(/^Type\s+/, '')}${
                    tool.plainReadout.trifixCode ? ` · ${tool.plainReadout.trifixCode}` : ''
                  }${
                    tool.state.instincts ? ` · ${tool.state.instincts.toUpperCase()}` : ''
                  }`
                : 'Unset'
            }${
              tool.totalSelectionsCount > 0
                ? ` · ${tool.totalSelectionsCount} ${
                    tool.totalSelectionsCount === 1 ? 'cue' : 'cues'
                  }`
                : ''
            }${
              isEditorMode && tool.adminVideo.timestamps.length > 0
                ? ` · ${tool.adminVideo.timestamps.length} ${
                    tool.adminVideo.timestamps.length === 1 ? 'clip' : 'clips'
                  }`
                : ''
            }${
              autosaveTimeText
                ? ` · ${tool.isDirty ? 'Unsaved changes · ' : ''}Autosaved ${autosaveTimeText}`
                : ''
            }`}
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
                Type Analysis
              </button>
            )}

            <div className="inline-flex items-center border border-[var(--border-line)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={tool.handleUndo}
                disabled={!tool.canUndo}
                title="Undo last edit (Ctrl/Cmd+Z)"
                aria-label="Undo"
                className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer border-r border-[var(--border-line)]"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Undo</span>
              </button>
              <button
                type="button"
                onClick={tool.handleRedo}
                disabled={!tool.canRedo}
                title="Redo (Ctrl/Cmd+Shift+Z)"
                aria-label="Redo"
                className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Redo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => tool.setConfirmReset(true)}
              disabled={!tool.hasAnySelection}
              className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={handleOpenAdminTour}
                title="Open interactive Admin Guide walkthrough"
                aria-label="Admin Guide"
                className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin Guide</span>
              </button>
            )}
          </div>
        }
      />

      {canEdit && !hasSeenAdminTour && !isTourOpen && (
        <AdminTourPromptBar
          onStartTour={handleOpenAdminTour}
          onDismiss={markAdminTourSeen}
        />
      )}

      {tool.sessionStatus && (
        <div
          role="status"
          className={`px-3.5 py-2 border text-xs flex items-center justify-between gap-2 ${
            tool.sessionStatus.type === 'success'
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger-text)]'
          }`}
        >
          <span>{tool.sessionStatus.text}</span>
          <button
            type="button"
            onClick={() => tool.setSessionStatus(null)}
            aria-label="Dismiss status message"
            className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active Subject Bar (Minimal in Guided Mode, Publishing Controls in Editor Mode) */}
      <div
        data-tour="profile-loader"
        className="p-2.5 sm:p-3 border border-[var(--border-line)] bg-[var(--bg-section)] space-y-2"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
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
              <div className="md:col-span-5" ref={profilePickerRef}>
                <label
                  htmlFor="tool-target-record"
                  className="block text-[11px] font-mono text-[var(--text-muted)] mb-1"
                >
                  {canEdit ? 'Active Profile (type to filter)' : 'Reference Profile (type to filter)'}
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="tool-target-record"
                    type="text"
                    role="combobox"
                    aria-expanded={isProfilePickerOpen}
                    aria-controls="tool-target-record-list"
                    aria-autocomplete="list"
                    value={isProfilePickerOpen ? profileSearchQuery : selectedProfileDisplay}
                    onFocus={() => {
                      setIsProfilePickerOpen(true);
                      setProfileSearchQuery('');
                      setHighlightedProfileIndex(0);
                    }}
                    onChange={(e) => {
                      setIsProfilePickerOpen(true);
                      setProfileSearchQuery(e.target.value);
                      setHighlightedProfileIndex(0);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setIsProfilePickerOpen(false);
                        setProfileSearchQuery('');
                        e.currentTarget.blur();
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setIsProfilePickerOpen(true);
                        setHighlightedProfileIndex((prev) =>
                          filteredTargetEntries.length > 0
                            ? (prev + 1) % filteredTargetEntries.length
                            : 0,
                        );
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setIsProfilePickerOpen(true);
                        setHighlightedProfileIndex((prev) =>
                          filteredTargetEntries.length > 0
                            ? (prev - 1 + filteredTargetEntries.length) %
                              filteredTargetEntries.length
                            : 0,
                        );
                      } else if (e.key === 'Enter' && isProfilePickerOpen) {
                        const pick =
                          filteredTargetEntries[highlightedProfileIndex] ??
                          filteredTargetEntries[0];
                        if (pick) {
                          e.preventDefault();
                          tool.requestLoadEntry(pick);
                          setIsProfilePickerOpen(false);
                          setProfileSearchQuery('');
                          e.currentTarget.blur();
                        }
                      }
                    }}
                    placeholder={
                      tool.selectedTargetEntry
                        ? selectedProfileDisplay
                        : 'Type a name, type (9w8), trifix, or instinct...'
                    }
                    className="w-full h-10 sm:h-auto pl-8 pr-8 py-2 text-sm rounded-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none transition-colors"
                  />
                  {(tool.selectedTargetEntry || profileSearchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileSearchQuery('');
                        setIsProfilePickerOpen(false);
                        if (tool.adminVideo.targetEntryId) {
                          tool.handleSelectTargetEntry('');
                        }
                      }}
                      aria-label="Clear active profile filter"
                      title="Clear selected profile"
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {isProfilePickerOpen && (
                    <div
                      id="tool-target-record-list"
                      role="listbox"
                      className="absolute left-0 right-0 top-full mt-1 z-40 border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl max-h-72 overflow-y-auto divide-y divide-[var(--border-line)]"
                    >
                      {canEdit && (
                        <div className="sticky top-0 z-10 px-2.5 py-1.5 bg-[var(--bg-section)] border-b border-[var(--border-line)] flex items-center justify-between gap-2">
                          <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                            Filter
                          </span>
                          <div className="inline-flex border border-[var(--border-line)] bg-[var(--bg-surface)] p-0.5">
                            {(
                              [
                                { id: 'all', label: 'All' },
                                { id: 'public', label: 'Public' },
                                { id: 'admin_only', label: 'Admin Only' },
                              ] as const
                            ).map((tab) => (
                              <button
                                key={tab.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setProfileVisibilityFilter(tab.id);
                                  setHighlightedProfileIndex(0);
                                }}
                                className={`px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider cursor-pointer ${
                                  profileVisibilityFilter === tab.id
                                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {tab.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {filteredTargetEntries.length === 0 ? (
                        <p className="px-3 py-2.5 text-xs text-[var(--text-muted)]">
                          {profileSearchQuery.trim()
                            ? <>No profiles match &ldquo;{profileSearchQuery.trim()}&rdquo;.</>
                            : 'No profiles match this visibility filter.'}
                        </p>
                      ) : (
                        filteredTargetEntries.map((entry, idx) => {
                          const allNotes = entry.videoNotes ?? [];
                          const myNoteCount = adminUserId
                            ? allNotes.filter((note) => note.createdBy === adminUserId).length
                            : allNotes.length;
                          const hasVideo =
                            myNoteCount > 0 ||
                            (allNotes.length === 0 && Boolean(entry.typingVideoUrl));
                          const isSelected = tool.adminVideo.targetEntryId === entry.id;
                          const isHighlighted = idx === highlightedProfileIndex;
                          const isPublic = entry.visibility === 'published';
                          const hasRestrictedVideo =
                            entry.videoVisibility === 'admin_only' ||
                            allNotes.some((n) => n.visibility === 'admin_only');
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onMouseEnter={() => setHighlightedProfileIndex(idx)}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                tool.requestLoadEntry(entry);
                                setIsProfilePickerOpen(false);
                                setProfileSearchQuery('');
                              }}
                              className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--accent-soft)]'
                                  : isHighlighted
                                    ? 'bg-[var(--bg-section)]'
                                    : 'hover:bg-[var(--bg-section)]'
                              }`}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                                    {entry.name}
                                  </span>
                                  {canEdit && (
                                    <span
                                      className={`shrink-0 font-mono text-[8.5px] uppercase tracking-wider px-1 border ${
                                        isPublic
                                          ? 'border-[var(--accent-border)] text-[var(--accent-text)]'
                                          : 'border-[var(--border-line)] text-[var(--draft-text,var(--text-muted))]'
                                      }`}
                                    >
                                      {isPublic ? 'PUBLIC' : 'ADMIN ONLY'}
                                    </span>
                                  )}
                                  {canEdit && hasRestrictedVideo && (
                                    <span className="shrink-0 font-mono text-[8.5px] uppercase tracking-wider px-1 border border-[var(--border-line)] text-[var(--text-muted)]">
                                      VID LOCK
                                    </span>
                                  )}
                                </span>
                                <span className="block font-mono text-[10px] text-[var(--text-muted)] tabular-nums truncate">
                                  {formatEntrySummary(entry)}
                                  {myNoteCount > 1
                                    ? ` · ${myNoteCount} my files`
                                    : myNoteCount === 1
                                      ? ' · 1 my file'
                                      : hasVideo
                                        ? ' · video'
                                        : ''}
                                </span>
                              </span>
                              <span
                                className={`shrink-0 font-mono text-[10px] px-1.5 py-0.5 border ${
                                  isSelected
                                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                    : 'border-[var(--border-line)] text-[var(--accent-text)]'
                                }`}
                              >
                                {isSelected ? 'Active' : 'Load'}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="md:col-span-3 flex flex-wrap items-center md:justify-end gap-1.5">
                {canEdit && tool.selectedTargetEntry && (
                  <button
                    type="button"
                    disabled={tool.togglingVisibility === 'profile'}
                    onClick={() => void tool.handleToggleActiveEntryVisibility()}
                    title="Toggle profile visibility inline without losing unsaved edits"
                    className={`min-h-[40px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-2 font-mono text-[10px] uppercase tracking-wider rounded-sm border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                      tool.selectedTargetEntry.visibility === 'published'
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--draft-text,var(--text-primary))]'
                    }`}
                  >
                    {tool.selectedTargetEntry.visibility === 'published' ? (
                      <Globe className="w-3 h-3 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 shrink-0" />
                    )}
                    {tool.togglingVisibility === 'profile'
                      ? 'Saving...'
                      : tool.selectedTargetEntry.visibility === 'published'
                        ? 'PUBLIC'
                        : 'ADMIN ONLY'}
                  </button>
                )}
                {tool.selectedTargetEntry ? (
                  <button
                    type="button"
                    onClick={tool.handleLoadRecordIntoTool}
                    title={`Reload ${tool.selectedTargetEntry.name}'s saved profile and video into the tool`}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Load profile
                  </button>
                ) : (
                  <span className="font-mono text-[10px] text-[var(--text-muted)] md:pb-2">
                    Save &amp; export in rail →
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Workspace Tab Bar: Video Studio in Editor mode; Step Flow in Guided mode */}
      <div className="border-b border-[var(--border-line)] flex items-center gap-1.5 sm:gap-1 overflow-x-auto min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {isEditorMode ? (
          <button
            type="button"
            onClick={() => {
              tool.setWorkspaceTab('video');
            }}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 sm:py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-[var(--accent)] text-[var(--text-primary)]"
          >
            <Video className="w-3.5 h-3.5" />
            1. Video Studio
            {tool.adminVideo.timestamps.length > 0 && (
              <span className="font-mono text-[11px] text-[var(--accent-text)] tabular-nums">
                ({tool.adminVideo.timestamps.length})
              </span>
            )}
          </button>
        ) : (
          <>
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
              1. Triads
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
              2. Core, Trifix &amp; Instincts
            </button>
          </>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start min-w-0">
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
              includeTrifix={tool.includeTrifix}
              onToggleIncludeTrifix={tool.setIncludeTrifix}
              onSetCenterFix={tool.setCenterFix}
              onSetCenterFixWing={tool.setCenterFixWing}
              onApplyTrifixCode={tool.applyTrifixCode}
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
          isSavedVideoNote={Boolean(tool.activeSavedVideoNote)}
          timestamps={tool.adminVideo.timestamps}
          exportingDocx={tool.exportingDocx}
          selectedTargetEntry={tool.selectedTargetEntry}
          savingToCard={tool.savingToCard}
          cardSaveStatus={tool.cardSaveStatus}
          copied={tool.copied}
          dockedPlayerNode={dockedPlayerNode}
          videoStudioNode={videoStudioNode}
          videoControlsNode={videoControlsNode}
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
          profileSaveMode={tool.profileSaveMode}
          onProfileSaveModeChange={tool.setProfileSaveMode}
          profileVisibility={tool.profileVisibility}
          videoVisibility={tool.videoVisibility}
          togglingVisibility={tool.togglingVisibility}
          onProfileVisibilityChange={tool.setProfileVisibility}
          onVideoVisibilityChange={tool.setVideoVisibility}
          onToggleActiveEntryVisibility={() => void tool.handleToggleActiveEntryVisibility()}
          onToggleActiveVideoVisibility={() => void tool.handleToggleActiveVideoVisibility()}
          onSelectTargetEntry={tool.handleSelectTargetEntry}
          onLoadEntry={tool.requestLoadEntry}
          onExportSessionJson={tool.handleExportSessionJson}
          onImportSessionJson={tool.handleImportSessionJson}
          isDirty={tool.isDirty}
          lastAutosavedAt={tool.lastAutosavedAt}
          pngVideoReport={tool.pngVideoReport}
          buildSessionExport={tool.buildCurrentSessionExport}
          onLoadSharedSessionJson={tool.handleLoadSharedSessionJson}
          forceVideoRailSummaryNonce={forceVideoRailSummaryNonce}
          collaboratedCount={collaboratedData.candidates.length}
          onOpenCollaboratedPdf={() => setCollaboratedModalOpen(true)}
        />
      </div>

      {tool.confirmReset && (
        <ConfirmDialog
          title="Reset tool?"
          description="This clears your selected triads, core type, trifix, instincts, WoM, Fixation Steps, and notes."
          confirmLabel="Reset"
          onCancel={() => tool.setConfirmReset(false)}
          onConfirm={tool.handleResetConfirmed}
        />
      )}

      {tool.pendingUnsavedAction && (
        <ConfirmDialog
          title="Unsaved changes in current session"
          description={
            tool.pendingUnsavedAction.kind === 'load-entry'
              ? `Loading ${tool.pendingUnsavedAction.entry.name} will replace your unsaved edits in the typing tool. Continue?`
              : tool.pendingUnsavedAction.kind === 'import-session'
                ? 'Importing this JSON session file will replace your unsaved edits in the typing tool. Continue?'
                : tool.pendingUnsavedAction.kind === 'clear-video'
                  ? 'Clearing the current video session will discard unsaved clips and notes. Continue?'
                  : 'Switching away will replace your unsaved edits in the typing tool. Continue?'
          }
          confirmLabel="Discard & Continue"
          onCancel={tool.cancelPendingUnsavedAction}
          onConfirm={tool.confirmPendingUnsavedAction}
        />
      )}

      {canEdit && (
        <AdminGuidedTour
          isOpen={isTourOpen}
          steps={adminTourSteps}
          onClose={handleCloseAdminTour}
        />
      )}

      <CollaboratedPdfModal
        isOpen={collaboratedModalOpen}
        subjectName={collaboratedData.subjectName}
        candidates={collaboratedData.candidates}
        onClose={() => setCollaboratedModalOpen(false)}
        onExported={(count) => {
          tool.setSessionStatus({
            type: 'success',
            text: `Exported Collaborated PDF for ${collaboratedData.subjectName} (${count} ${count === 1 ? 'report' : 'reports'}).`,
          });
        }}
      />
    </section>
  );
}
