import {
  ADMIN_VIDEO_STORAGE_PREFIX,
  STORAGE_KEY,
  formatObservationTallySummaryLines,
  getVideoSessionKey,
  hasAnyObservationTallies,
  loadAdminVideoState,
  loadInitialState,
  sanitizeObservationTallies,
  summarizeObservationTallies,
} from '../data/typingToolData';
import { getShortVideoLinkLabel } from './validation';
import type {
  AdminGrant,
  ContentVisibility,
  CoreType,
  EditorSummary,
  EnneagramEntry,
  InstinctStacking,
  VideoNoteFile,
} from '../types/enneagram';

export interface WorkspaceRecord {
  key: string;
  kind: 'video-note' | 'profile-draft';
  entry: EnneagramEntry;
  note: VideoNoteFile;
  ownerUid: string;
  ownerName: string;
  lastEditedByName: string | null;
  isLocalUnsaved?: boolean;
}

export interface AdminIdentityResolver {
  resolveCanonicalUid: (
    rawUid?: string | null,
    rawName?: string | null,
    fallbackUid?: string | null,
  ) => string;
  getLabel: (uid: string, fallbackName?: string | null) => string;
}

export function getRecordTimestampMs(record: WorkspaceRecord): number {
  const raw = record.note.updatedAt || record.note.createdAt || record.entry.updatedAt || record.entry.createdAt || '';
  return raw ? Date.parse(raw) || 0 : 0;
}

export function getRecordVisibility(record: WorkspaceRecord): ContentVisibility {
  if (record.kind === 'video-note') {
    return record.note.visibility === 'admin_only' ? 'admin_only' : 'public';
  }
  return record.entry.visibility !== 'published' ||
    record.entry.videoVisibility === 'admin_only'
    ? 'admin_only'
    : 'public';
}

function normalizeToken(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase();
}

export function buildAdminIdentityResolver(
  admins: AdminGrant[],
  editors: EditorSummary[],
  currentUserUid: string | null | undefined,
  currentUserName: string | null | undefined,
): AdminIdentityResolver {
  const byExactUid = new Map<string, string>();
  const byLowerUid = new Map<string, string>();
  const byEmail = new Map<string, string>();
  const byName = new Map<string, string>();
  const labelByUid = new Map<string, string>();

  const register = (
    uid: string | null | undefined,
    displayName?: string | null,
    email?: string | null,
  ) => {
    const cleanUid = (uid ?? '').trim();
    if (!cleanUid) return;
    if (!byExactUid.has(cleanUid)) byExactUid.set(cleanUid, cleanUid);
    const lowerUid = cleanUid.toLowerCase();
    if (!byLowerUid.has(lowerUid)) byLowerUid.set(lowerUid, cleanUid);

    const cleanName = (displayName ?? '').trim();
    const cleanEmail = (email ?? '').trim();
    if (cleanName && !labelByUid.has(cleanUid)) {
      labelByUid.set(cleanUid, cleanName);
    } else if (cleanEmail && !labelByUid.has(cleanUid)) {
      labelByUid.set(cleanUid, cleanEmail);
    }

    if (cleanEmail) {
      const lowerEmail = cleanEmail.toLowerCase();
      if (!byEmail.has(lowerEmail)) byEmail.set(lowerEmail, cleanUid);
    }
    if (cleanName) {
      const lowerName = cleanName.toLowerCase();
      if (!byName.has(lowerName)) byName.set(lowerName, cleanUid);
    }
  };

  if (currentUserUid) {
    register(
      currentUserUid,
      currentUserName,
      currentUserName?.includes('@') ? currentUserName : undefined,
    );
  }
  for (const editor of editors) {
    register(editor.uid, editor.displayName, undefined);
  }
  for (const admin of admins) {
    register(admin.uid, admin.displayName, admin.email);
  }

  const lookupSingle = (value: string | null | undefined): string | null => {
    const raw = (value ?? '').trim();
    if (!raw || raw.toLowerCase() === 'unknown') return null;
    if (byExactUid.has(raw)) return byExactUid.get(raw) ?? null;
    const lower = raw.toLowerCase();
    if (byLowerUid.has(lower)) return byLowerUid.get(lower) ?? null;
    if (byEmail.has(lower)) return byEmail.get(lower) ?? null;
    if (byName.has(lower)) return byName.get(lower) ?? null;
    // Also match email local-part or first word if unique (e.g. "ivis" matching "Ivis ...")
    if (lower.includes('@')) {
      const localPart = lower.split('@')[0];
      if (byName.has(localPart)) return byName.get(localPart) ?? null;
    }
    return null;
  };

  return {
    resolveCanonicalUid(rawUid, rawName, fallbackUid) {
      return (
        lookupSingle(rawUid) ??
        lookupSingle(rawName) ??
        lookupSingle(fallbackUid) ??
        ((rawUid ?? '').trim() && normalizeToken(rawUid) !== 'unknown'
          ? (rawUid ?? '').trim()
          : (fallbackUid ?? '').trim() && normalizeToken(fallbackUid) !== 'unknown'
            ? (fallbackUid ?? '').trim()
            : 'unknown')
      );
    },
    getLabel(uid, fallbackName) {
      const existing = labelByUid.get(uid);
      if (existing) return existing;
      const cleanFallback = (fallbackName ?? '').trim();
      if (cleanFallback) return cleanFallback;
      if (!uid || uid === 'unknown') return 'Unassigned';
      return 'Editor';
    },
  };
}

function buildSyntheticLocalEntry(params: {
  syntheticId: string;
  name: string;
  core?: CoreType | '';
  wing?: EnneagramEntry['wing'];
  instincts?: InstinctStacking | '';
  notes?: string;
  coreEvidence?: string;
  trifixEvidence?: string;
  subtypeNotes?: string;
  typingVideoUrl?: string;
  ownerUid: string;
  nowIso: string;
}): EnneagramEntry {
  return {
    id: params.syntheticId,
    name: params.name,
    subtitle: 'Local Typing Tool draft',
    category: 'Public Figure',
    imageUrl: '',
    core: (params.core || '9') as CoreType,
    wing: params.wing || '',
    trifix: '',
    trifixWings: '',
    instincts: (params.instincts || 'sp/so') as InstinctStacking,
    expandedInstincts: '',
    wingsOfMovement: '',
    fixationSteps: '',
    typingVideoUrl: params.typingVideoUrl || '',
    videoTimestamps: [],
    videoVisibility: 'admin_only',
    videoNotes: [],
    coreEvidence: params.coreEvidence || '',
    trifixEvidence: params.trifixEvidence || '',
    subtypeNotes: params.subtypeNotes || '',
    sourceCredit: '',
    notes: params.notes || '',
    visibility: 'draft',
    verificationStatus: 'provisional',
    createdBy: params.ownerUid,
    updatedBy: params.ownerUid,
    createdAt: params.nowIso,
    updatedAt: params.nowIso,
  };
}

function readLocalDraftRecords(
  entries: EnneagramEntry[],
  resolver: AdminIdentityResolver,
  existingNoteIds: Set<string>,
  existingEntryVideoKeys: Set<string>,
): WorkspaceRecord[] {
  if (typeof window === 'undefined') return [];
  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  const items: WorkspaceRecord[] = [];
  const seenKeys = new Set<string>();
  const nowIso = new Date().toISOString();

  try {
    const rawToolRaw = window.localStorage.getItem(STORAGE_KEY);
    const localToolState = rawToolRaw ? loadInitialState() : null;
    const localSubjectName = localToolState?.subject?.trim() || '';
    const hasToolAnalysisWork = Boolean(
      localToolState &&
        (localSubjectName ||
          localToolState.core ||
          localToolState.instincts ||
          localToolState.notes.trim() ||
          localToolState.coreEvidence.trim() ||
          localToolState.trifixEvidence.trim() ||
          localToolState.subtypeNotes.trim()),
    );

    let matchedToolStateToVideo = false;

    for (let i = 0; i < window.localStorage.length; i += 1) {
      const storageKey = window.localStorage.key(i);
      if (!storageKey || !storageKey.startsWith(ADMIN_VIDEO_STORAGE_PREFIX)) continue;
      const storageSuffix = storageKey.slice(ADMIN_VIDEO_STORAGE_PREFIX.length).trim();
      if (!storageSuffix) continue;

      const parsed = loadAdminVideoState(storageSuffix);
      const candidates = [
        { sessionKey: '__active__', session: parsed },
        ...Object.entries(parsed.sessionsByKey ?? {}).map(([sessionKey, session]) => ({
          sessionKey,
          session,
        })),
      ];

      for (const { sessionKey, session } of candidates) {
        const entryId = (session.targetEntryId || '').trim();
        const dbEntry = entryId ? entryById.get(entryId) ?? null : null;

        const cleanUrl = (session.videoUrl || '').trim();
        const videoKey = getVideoSessionKey(cleanUrl) || sessionKey;
        const hasTimestamps = (session.timestamps?.length ?? 0) > 0;
        const hasNotes = Boolean((session.videoNotes || '').trim());
        const hasTitle = Boolean((session.videoTitle || '').trim());
        const obsTallies = sanitizeObservationTallies(session.observationTallies);
        const hasTallies = hasAnyObservationTallies(obsTallies);

        if (!cleanUrl && !hasTimestamps && !hasNotes && !hasTitle && !hasTallies) {
          continue;
        }
        if (session.noteId && existingNoteIds.has(session.noteId)) {
          continue;
        }
        if (dbEntry && cleanUrl && existingEntryVideoKeys.has(`${dbEntry.id}::${videoKey}`)) {
          continue;
        }

        const ownerUid = resolver.resolveCanonicalUid(
          storageSuffix,
          null,
          dbEntry?.createdBy || dbEntry?.updatedBy,
        );
        const ownerName = resolver.getLabel(ownerUid);

        let effectiveEntry = dbEntry;
        if (!effectiveEntry) {
          const fallbackName =
            (sessionKey === '__active__' && localSubjectName) ||
            (session.videoTitle || '').trim() ||
            (cleanUrl ? getShortVideoLinkLabel(cleanUrl) : '') ||
            'Unsaved Tool Draft';
          const syntheticId = `local-draft::${storageSuffix}::${videoKey}`;
          if (sessionKey === '__active__' && localSubjectName) {
            matchedToolStateToVideo = true;
          }
          effectiveEntry = buildSyntheticLocalEntry({
            syntheticId,
            name: fallbackName,
            core: sessionKey === '__active__' ? localToolState?.core : '',
            wing: sessionKey === '__active__' ? localToolState?.wing : '',
            instincts: sessionKey === '__active__' ? localToolState?.instincts : '',
            notes: sessionKey === '__active__' ? localToolState?.notes : '',
            coreEvidence: sessionKey === '__active__' ? localToolState?.coreEvidence : '',
            trifixEvidence: sessionKey === '__active__' ? localToolState?.trifixEvidence : '',
            subtypeNotes: sessionKey === '__active__' ? localToolState?.subtypeNotes : '',
            typingVideoUrl: cleanUrl,
            ownerUid,
            nowIso,
          });
        }

        const dedupeKey = `local::${effectiveEntry.id}::${videoKey}`;
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);

        const obsSummaryLines = hasTallies
          ? formatObservationTallySummaryLines(summarizeObservationTallies(obsTallies))
          : [];
        const combinedTriadSummary = [
          (session.triadSummary || '').trim(),
          ...obsSummaryLines,
        ]
          .filter(Boolean)
          .join('\n');

        items.push({
          key: dedupeKey,
          kind: 'profile-draft',
          entry: effectiveEntry,
          note: {
            id: dbEntry ? `draft-${effectiveEntry.id}` : `local-session::${videoKey}`,
            entryId: effectiveEntry.id,
            videoKey: videoKey || `local:${effectiveEntry.id}`,
            videoUrl: cleanUrl,
            title: (session.videoTitle || '').trim() || 'Local draft review',
            triadSummary: combinedTriadSummary,
            notes: (session.videoNotes || '').trim(),
            timestamps: (session.timestamps ?? []).map((clip) => ({
              time: clip.time,
              label: clip.behavior,
              note: clip.comment,
              triadPoints: clip.triadPoints ?? [],
            })),
            visibility: 'admin_only',
            createdBy: ownerUid,
            createdByName: ownerName,
            updatedBy: ownerUid,
            createdAt: effectiveEntry.createdAt,
            updatedAt: effectiveEntry.updatedAt || effectiveEntry.createdAt || nowIso,
          },
          ownerUid,
          ownerName,
          lastEditedByName: null,
          isLocalUnsaved: true,
        });
      }
    }

    // If an admin typed an active draft in enneagram-typing-tool-v3 without adding a video yet,
    // surface it unless a saved entry with that exact name already exists.
    if (localToolState && hasToolAnalysisWork && !matchedToolStateToVideo && localSubjectName) {
      const hasMatchingDbEntry = entries.some(
        (e) => e.name.trim().toLowerCase() === localSubjectName.toLowerCase(),
      );
      if (!hasMatchingDbEntry) {
        const ownerUid = resolver.resolveCanonicalUid(null, null, null);
        const ownerName = resolver.getLabel(ownerUid);
        const syntheticId = `local-draft::tool-state::${localSubjectName.toLowerCase()}`;
        const syntheticEntry = buildSyntheticLocalEntry({
          syntheticId,
          name: localSubjectName,
          core: localToolState.core,
          wing: localToolState.wing,
          instincts: localToolState.instincts,
          notes: localToolState.notes,
          coreEvidence: localToolState.coreEvidence,
          trifixEvidence: localToolState.trifixEvidence,
          subtypeNotes: localToolState.subtypeNotes,
          ownerUid,
          nowIso,
        });
        items.push({
          key: `local::${syntheticId}`,
          kind: 'profile-draft',
          entry: syntheticEntry,
          note: {
            id: 'local-session::__active__',
            entryId: syntheticId,
            videoKey: `local:${syntheticId}`,
            videoUrl: '',
            title: 'Unsaved Typing Tool draft',
            triadSummary: '',
            notes: [localToolState.notes.trim(), localToolState.coreEvidence.trim()]
              .filter(Boolean)
              .join('\n\n'),
            timestamps: [],
            visibility: 'admin_only',
            createdBy: ownerUid,
            createdByName: ownerName,
            updatedBy: ownerUid,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          ownerUid,
          ownerName,
          lastEditedByName: null,
          isLocalUnsaved: true,
        });
      }
    }
  } catch {
    // Ignore localStorage access errors.
  }

  return items;
}

export function buildHydratedWorkspaceRecords(
  entries: EnneagramEntry[],
  resolver: AdminIdentityResolver,
): WorkspaceRecord[] {
  const items: WorkspaceRecord[] = [];
  const existingNoteIds = new Set<string>();
  const existingEntryVideoKeys = new Set<string>();

  for (const entry of entries) {
    const notes = entry.videoNotes ?? [];

    for (const note of notes) {
      if (note.id) existingNoteIds.add(note.id);
      const vk = note.videoKey || getVideoSessionKey(note.videoUrl);
      if (vk) existingEntryVideoKeys.add(`${entry.id}::${vk}`);

      const ownerUid = resolver.resolveCanonicalUid(
        note.createdBy,
        note.createdByName,
        entry.createdBy || entry.updatedBy,
      );
      const ownerName = resolver.getLabel(ownerUid, note.createdByName);
      const editedUid = resolver.resolveCanonicalUid(note.updatedBy, null, ownerUid);
      const lastEditedByName =
        editedUid && editedUid !== ownerUid ? resolver.getLabel(editedUid, 'Another editor') : null;

      items.push({
        key: `${entry.id}::${note.id}`,
        kind: 'video-note',
        entry,
        note,
        ownerUid,
        ownerName,
        lastEditedByName,
      });
    }

    const isDraft = entry.visibility === 'draft';
    const hasDirectClips = (entry.videoTimestamps?.length ?? 0) > 0;
    const hasEntryNotesOrEvidence = Boolean(
      entry.notes?.trim() ||
        entry.coreEvidence?.trim() ||
        entry.trifixEvidence?.trim() ||
        entry.subtypeNotes?.trim(),
    );

    // Include ALL saved drafts (such as in-progress drafts created under an admin before clips
    // are attached) AND any entry with direct timestamp clips. Published catalog/imported
    // entries with zero video notes and zero direct clips are excluded.
    if (hasDirectClips || (isDraft && (notes.length === 0 || hasEntryNotesOrEvidence))) {
      const ownerUid = resolver.resolveCanonicalUid(
        entry.createdBy,
        null,
        entry.updatedBy,
      );
      const ownerName = resolver.getLabel(ownerUid);
      const editedUid = resolver.resolveCanonicalUid(entry.updatedBy, null, ownerUid);
      const lastEditedByName =
        editedUid && editedUid !== ownerUid ? resolver.getLabel(editedUid, 'Another editor') : null;

      const combinedNotes = [
        entry.notes?.trim() ?? '',
        entry.coreEvidence?.trim() ? `Core evidence:\n${entry.coreEvidence.trim()}` : '',
        entry.trifixEvidence?.trim() ? `Trifix evidence:\n${entry.trifixEvidence.trim()}` : '',
        entry.subtypeNotes?.trim() ? `Subtype notes:\n${entry.subtypeNotes.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const directVideoKey = getVideoSessionKey(entry.typingVideoUrl);
      if (directVideoKey) {
        existingEntryVideoKeys.add(`${entry.id}::${directVideoKey}`);
      }

      items.push({
        key: `draft::${entry.id}`,
        kind: 'profile-draft',
        entry,
        note: {
          id: `draft-${entry.id}`,
          entryId: entry.id,
          videoKey: directVideoKey || `draft:${entry.id}`,
          videoUrl: entry.typingVideoUrl || '',
          title: isDraft
            ? entry.subtitle?.trim() || 'Draft review'
            : entry.subtitle?.trim() || 'Direct timestamp clips',
          triadSummary: '',
          notes: combinedNotes,
          timestamps: entry.videoTimestamps ?? [],
          visibility: isDraft ? 'admin_only' : (entry.videoVisibility ?? 'public'),
          createdBy: ownerUid,
          createdByName: ownerName,
          updatedBy: editedUid,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt || entry.createdAt,
        },
        ownerUid,
        ownerName,
        lastEditedByName,
      });
    }
  }

  // Merge any unsaved local Typing Tool drafts not yet persisted to videoNotes
  const localDrafts = readLocalDraftRecords(
    entries,
    resolver,
    existingNoteIds,
    existingEntryVideoKeys,
  );
  if (localDrafts.length > 0) {
    const localDraftEntryIds = new Set(localDrafts.map((rec) => rec.entry.id));
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const rec = items[i];
      if (
        rec.kind === 'profile-draft' &&
        localDraftEntryIds.has(rec.entry.id) &&
        !(rec.note.timestamps?.length ?? 0) &&
        !rec.note.videoUrl?.trim() &&
        !rec.note.notes?.trim()
      ) {
        items.splice(i, 1);
      }
    }
    items.push(...localDrafts);
  }

  return items.sort((a, b) => {
    const timeA = getRecordTimestampMs(a);
    const timeB = getRecordTimestampMs(b);
    return timeB - timeA || a.entry.name.localeCompare(b.entry.name);
  });
}
