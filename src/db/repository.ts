import crypto from 'node:crypto';
import { and, asc, desc, eq, inArray, lt, notInArray, sql } from 'drizzle-orm';
import {
  CATEGORIES,
  CORE_TYPES,
  DEFAULT_SITE_SETTINGS,
  ABOUT_TEXT_ALIGNMENTS,
  FIELD_LIMITS,
  INSTINCTS,
  LAYOUT_MODES,
  LINEAGE_ERA_FOCUSES,
  OWNER_EMAIL,
  PORTRAIT_FOCAL_POINTS,
  SORT_MODES,
  VERIFICATION_STATUSES,
  VISIBILITIES,
  compareEntriesByTypeOrder,
  getSafeHref,
  getSafeImageSrc,
  getSafeLineagePortraitSrc,
  getVideoKey,
  sanitizeEntryInput,
  sanitizeLineageAuthorInput,
  sanitizePageLabels,
  sanitizeSectionInput,
  sanitizeSectionPostInput,
  sanitizeSiteSettingsInput,
  sanitizeSubmissionInput,
  sanitizeTypingNextInput,
  sanitizeVideoNoteFileInput,
  sanitizeVideoTimestamps,
  sanitizeContentVisibility,
  slugifySectionTitle,
  stripControlChars,
} from '../lib/validation.js';
import {
  isValidIconOverrides,
  sanitizeIconOverrides,
  type IconOverridesMap,
} from '../lib/iconSchema.js';
import { LINEAGE_SEED_AUTHORS } from '../data/lineageSeedData.js';
import {
  sanitizeLibraryV2State,
  type LibraryV2State,
} from '../lib/libraryStore.js';
import {
  sanitizeCarouselDeck,
  type CarouselAspect,
  type CarouselDeckState,
  type CarouselSlideMeta,
  type CarouselTemplateId,
  type CarouselThemeId,
  type FormatPresetId,
} from '../lib/carouselStore.js';
import type {
  AdminGrant,
  AdminInvite,
  AdminOverviewStats,
  ContentVisibility,
  CoreType,
  CustomSection,
  CustomSectionInput,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryCategory,
  EntrySubmission,
  EntrySubmissionInput,
  EntryVerificationStatus,
  EntryVisibility,
  InstinctStacking,
  LayoutMode,
  LineageAuthor,
  LineageAuthorInput,
  LineageEraFocus,
  PageLabels,
  PortraitFocalPoint,
  SectionPost,
  SectionPostInput,
  SiteSettings,
  SiteSettingsInput,
  SortMode,
  SubmissionStatus,
  TypingNextInput,
  TypingNextItem,
  UserProfile,
  VideoNoteFile,
  VideoNoteFileInput,
  VideoTranscriptRecord,
  VideoTranscriptSegment,
  EditorSummary,
  WingType,
} from '../types/enneagram.js';
import { db, isTransientPgError } from './index.js';
import {
  adminInvites,
  admins,
  customSections,
  entries,
  entryVideoNotes,
  lineageAuthors,
  libraryContent,
  sectionPosts,
  sharedTypingSessions,
  siteIconOverrides,
  siteSettings,
  studioDecks,
  studioTemplates,
  submissions,
  typingNext,
  uploadedImages,
  users,
  videoTranscripts,
  writingSubmissions,
} from './schema.js';

function extractPgErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current && typeof current === 'object'; depth += 1) {
    const obj = current as { code?: unknown; cause?: unknown };
    if (typeof obj.code === 'string' && obj.code) {
      return obj.code;
    }
    current = obj.cause;
  }
  return undefined;
}

export class DbQueryError extends Error {
  pgCode?: string;
  isTransient: boolean;

  constructor(label: string, cause: unknown) {
    super('Database request failed. Please try again.', { cause });
    this.name = 'DbQueryError';
    this.pgCode = extractPgErrorCode(cause);
    this.isTransient = isTransientPgError(cause);
  }
}

async function runDbQuery<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const retryDelays = [200, 600, 1400];
  let lastError: unknown;
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retryDelays.length && isTransientPgError(error)) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      break;
    }
  }
  console.error(`[DB ERROR] ${label}:`, lastError);
  throw new DbQueryError(label, lastError);
}

export function hashEmailSha256(email: string): string {
  return crypto
    .createHash('sha256')
    .update(email.trim().toLowerCase())
    .digest('hex');
}

function safePhotoUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  return getSafeImageSrc(raw) ?? '';
}

type EntrySelectRow = Omit<typeof entries.$inferSelect, 'videoVisibility'> & {
  videoVisibility?: string;
};

type VideoNoteSelectRow = Omit<typeof entryVideoNotes.$inferSelect, 'visibility'> & {
  visibility?: string;
};

function mapEntryRow(row: EntrySelectRow): EnneagramEntry {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    category: CATEGORIES.includes(row.category as EntryCategory)
      ? (row.category as EntryCategory)
      : 'Other',
    imageUrl: safePhotoUrl(row.imageUrl),
    core: CORE_TYPES.includes(row.core as CoreType) ? (row.core as CoreType) : '9',
    wing: CORE_TYPES.includes(row.wing as CoreType) ? (row.wing as WingType) : '',
    trifix: row.trifix,
    trifixWings: row.trifixWings,
    instincts: INSTINCTS.includes(row.instincts as InstinctStacking)
      ? (row.instincts as InstinctStacking)
      : 'sp/so',
    expandedInstincts: row.expandedInstincts,
    wingsOfMovement: row.wingsOfMovement ?? '',
    fixationSteps: row.fixationSteps ?? '',
    typingVideoUrl: getSafeHref(row.typingVideoUrl) ?? '',
    videoTimestamps: sanitizeVideoTimestamps(row.videoTimestamps),
    videoVisibility: sanitizeContentVisibility(row.videoVisibility, 'public'),
    videoNotes: [],
    coreEvidence: row.coreEvidence ?? '',
    trifixEvidence: row.trifixEvidence ?? '',
    subtypeNotes: row.subtypeNotes,
    sourceCredit: row.sourceCredit,
    notes: row.notes,
    visibility: VISIBILITIES.includes(row.visibility as EntryVisibility)
      ? (row.visibility as EntryVisibility)
      : 'published',
    ...(VERIFICATION_STATUSES.includes(row.verificationStatus as EntryVerificationStatus)
      ? { verificationStatus: row.verificationStatus as EntryVerificationStatus }
      : {}),
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapVideoNoteRow(row: VideoNoteSelectRow): VideoNoteFile {
  return {
    id: row.id,
    entryId: row.entryId,
    videoKey: row.videoKey,
    videoUrl: getSafeHref(row.videoUrl) ?? '',
    title: row.title ?? '',
    triadSummary: row.triadSummary ?? '',
    notes: row.notes ?? '',
    timestamps: sanitizeVideoTimestamps(row.timestamps),
    visibility: sanitizeContentVisibility(row.visibility, 'public'),
    createdBy: row.createdBy,
    createdByName: row.createdByName || 'Editor',
    updatedBy: row.updatedBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function selectEntriesLegacy(includeNonPublished: boolean): Promise<EntrySelectRow[]> {
  const cols = {
    id: entries.id,
    name: entries.name,
    subtitle: entries.subtitle,
    category: entries.category,
    imageUrl: entries.imageUrl,
    core: entries.core,
    wing: entries.wing,
    trifix: entries.trifix,
    trifixWings: entries.trifixWings,
    instincts: entries.instincts,
    expandedInstincts: entries.expandedInstincts,
    wingsOfMovement: entries.wingsOfMovement,
    fixationSteps: entries.fixationSteps,
    typingVideoUrl: entries.typingVideoUrl,
    videoTimestamps: entries.videoTimestamps,
    coreEvidence: entries.coreEvidence,
    trifixEvidence: entries.trifixEvidence,
    subtypeNotes: entries.subtypeNotes,
    sourceCredit: entries.sourceCredit,
    notes: entries.notes,
    visibility: entries.visibility,
    verificationStatus: entries.verificationStatus,
    createdBy: entries.createdBy,
    updatedBy: entries.updatedBy,
    createdAt: entries.createdAt,
    updatedAt: entries.updatedAt,
  };
  return includeNonPublished
    ? db.select(cols).from(entries).orderBy(desc(entries.updatedAt)).limit(500)
    : db
        .select(cols)
        .from(entries)
        .where(eq(entries.visibility, 'published'))
        .orderBy(desc(entries.updatedAt))
        .limit(500);
}

async function attachVideoNotesToEntries(items: EnneagramEntry[]): Promise<EnneagramEntry[]> {
  if (items.length === 0) return items;
  const ids = items.map((item) => item.id);
  let noteRows: VideoNoteSelectRow[];
  try {
    noteRows = await runDbQuery('attachVideoNotesToEntries', () =>
      db
        .select()
        .from(entryVideoNotes)
        .where(inArray(entryVideoNotes.entryId, ids))
        .orderBy(desc(entryVideoNotes.updatedAt)),
    );
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    noteRows = await runDbQuery('attachVideoNotesToEntriesLegacy', () =>
      db
        .select({
          id: entryVideoNotes.id,
          entryId: entryVideoNotes.entryId,
          videoKey: entryVideoNotes.videoKey,
          videoUrl: entryVideoNotes.videoUrl,
          title: entryVideoNotes.title,
          triadSummary: entryVideoNotes.triadSummary,
          notes: entryVideoNotes.notes,
          timestamps: entryVideoNotes.timestamps,
          createdBy: entryVideoNotes.createdBy,
          createdByName: entryVideoNotes.createdByName,
          updatedBy: entryVideoNotes.updatedBy,
          createdAt: entryVideoNotes.createdAt,
          updatedAt: entryVideoNotes.updatedAt,
        })
        .from(entryVideoNotes)
        .where(inArray(entryVideoNotes.entryId, ids))
        .orderBy(desc(entryVideoNotes.updatedAt)),
    );
  }
  const byEntryId = new Map<string, VideoNoteFile[]>();
  for (const row of noteRows) {
    const mapped = mapVideoNoteRow(row);
    const list = byEntryId.get(mapped.entryId);
    if (list) {
      list.push(mapped);
    } else {
      byEntryId.set(mapped.entryId, [mapped]);
    }
  }
  return items.map((item) => ({
    ...item,
    videoNotes: byEntryId.get(item.id) ?? [],
  }));
}

function mapSubmissionRow(row: typeof submissions.$inferSelect): EntrySubmission {
  const status: SubmissionStatus =
    row.status === 'approved' || row.status === 'rejected' ? row.status : 'pending';
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    category: CATEGORIES.includes(row.category as EntryCategory)
      ? (row.category as EntryCategory)
      : 'Other',
    imageUrl: safePhotoUrl(row.imageUrl),
    core: CORE_TYPES.includes(row.core as CoreType) ? (row.core as CoreType) : '',
    wing: CORE_TYPES.includes(row.wing as CoreType) ? (row.wing as WingType) : '',
    trifix: row.trifix,
    trifixWings: row.trifixWings,
    instincts: INSTINCTS.includes(row.instincts as InstinctStacking)
      ? (row.instincts as InstinctStacking)
      : '',
    expandedInstincts: row.expandedInstincts,
    wingsOfMovement: row.wingsOfMovement ?? '',
    fixationSteps: row.fixationSteps ?? '',
    typingVideoUrl: getSafeHref(row.typingVideoUrl) ?? '',
    subtypeNotes: row.subtypeNotes,
    sourceCredit: row.sourceCredit,
    notes: row.notes,
    submitterNote: row.submitterNote,
    status,
    createdAt: row.createdAt,
  };
}

export async function upsertUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
}): Promise<void> {
  const email = stripControlChars(params.email).trim().slice(0, FIELD_LIMITS.emailMax);
  const displayName = stripControlChars(params.displayName)
    .trim()
    .slice(0, FIELD_LIMITS.displayNameMax);
  const photoURL = safePhotoUrl(params.photoURL);
  const now = new Date().toISOString();

  await runDbQuery('upsertUserProfile', () =>
    db
      .insert(users)
      .values({
        uid: params.uid,
        email,
        displayName,
        photoURL,
        createdAt: now,
        lastLoginAt: now,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName,
          photoURL,
          lastLoginAt: now,
        },
      }),
  );
}

export async function checkIsAdminInDb(uid: string, email: string | null): Promise<boolean> {
  return runDbQuery('checkIsAdminInDb', async () => {
    const adminRows = await db.select({ uid: admins.uid }).from(admins).where(eq(admins.uid, uid)).limit(1);
    if (adminRows.length > 0) return true;
    if (email) {
      const emailHash = hashEmailSha256(email);
      const inviteRows = await db
        .select({ emailHash: adminInvites.emailHash })
        .from(adminInvites)
        .where(eq(adminInvites.emailHash, emailHash))
        .limit(1);
      return inviteRows.length > 0;
    }
    return false;
  });
}

export async function listEntries(includeNonPublished: boolean): Promise<EnneagramEntry[]> {
  let rows: EntrySelectRow[];
  try {
    rows = await runDbQuery('listEntries', () =>
      includeNonPublished
        ? db.select().from(entries).orderBy(desc(entries.updatedAt)).limit(500)
        : db
            .select()
            .from(entries)
            .where(eq(entries.visibility, 'published'))
            .orderBy(desc(entries.updatedAt))
            .limit(500),
    );
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    rows = await runDbQuery('listEntriesLegacy', () => selectEntriesLegacy(includeNonPublished));
  }
  const mapped = rows.map(mapEntryRow).sort(compareEntriesByTypeOrder);
  return attachVideoNotesToEntries(mapped);
}

export async function getEntryById(entryId: string): Promise<EnneagramEntry | null> {
  let rows: EntrySelectRow[];
  try {
    rows = await runDbQuery('getEntryById', () =>
      db.select().from(entries).where(eq(entries.id, entryId)).limit(1),
    );
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    rows = await runDbQuery('getEntryByIdLegacy', () =>
      db
        .select({
          id: entries.id,
          name: entries.name,
          subtitle: entries.subtitle,
          category: entries.category,
          imageUrl: entries.imageUrl,
          core: entries.core,
          wing: entries.wing,
          trifix: entries.trifix,
          trifixWings: entries.trifixWings,
          instincts: entries.instincts,
          expandedInstincts: entries.expandedInstincts,
          wingsOfMovement: entries.wingsOfMovement,
          fixationSteps: entries.fixationSteps,
          typingVideoUrl: entries.typingVideoUrl,
          videoTimestamps: entries.videoTimestamps,
          coreEvidence: entries.coreEvidence,
          trifixEvidence: entries.trifixEvidence,
          subtypeNotes: entries.subtypeNotes,
          sourceCredit: entries.sourceCredit,
          notes: entries.notes,
          visibility: entries.visibility,
          verificationStatus: entries.verificationStatus,
          createdBy: entries.createdBy,
          updatedBy: entries.updatedBy,
          createdAt: entries.createdAt,
          updatedAt: entries.updatedAt,
        })
        .from(entries)
        .where(eq(entries.id, entryId))
        .limit(1),
    );
  }
  if (!rows[0]) return null;
  const [enriched] = await attachVideoNotesToEntries([mapEntryRow(rows[0])]);
  return enriched ?? null;
}

export async function createEntry(
  input: EnneagramEntryInput,
  actorUid: string,
  ownerUidOverride?: string,
): Promise<EnneagramEntry> {
  const clean = sanitizeEntryInput(input);
  const { videoTimestamps, coreEvidence, trifixEvidence, videoVisibility, ...rest } = clean;
  const safeVideoVisibility = videoVisibility ?? 'admin_only';
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const createdByUid = ownerUidOverride?.trim() || actorUid;

  try {
    const rows = await runDbQuery('createEntry', () =>
      db
        .insert(entries)
        .values({
          id,
          ...rest,
          wingsOfMovement: rest.wingsOfMovement ?? '',
          fixationSteps: rest.fixationSteps ?? '',
          videoTimestamps: JSON.stringify(videoTimestamps ?? []),
          videoVisibility: safeVideoVisibility,
          coreEvidence: coreEvidence ?? '',
          trifixEvidence: trifixEvidence ?? '',
          createdBy: createdByUid,
          updatedBy: actorUid,
          createdAt: now,
          updatedAt: now,
        })
        .returning(),
    );
    return mapEntryRow(rows[0]);
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    const rows = await runDbQuery('createEntryLegacy', () =>
      db
        .insert(entries)
        .values({
          id,
          ...rest,
          wingsOfMovement: rest.wingsOfMovement ?? '',
          fixationSteps: rest.fixationSteps ?? '',
          videoTimestamps: JSON.stringify(videoTimestamps ?? []),
          coreEvidence: coreEvidence ?? '',
          trifixEvidence: trifixEvidence ?? '',
          createdBy: createdByUid,
          updatedBy: actorUid,
          createdAt: now,
          updatedAt: now,
        })
        .returning({
          id: entries.id,
          name: entries.name,
          subtitle: entries.subtitle,
          category: entries.category,
          imageUrl: entries.imageUrl,
          core: entries.core,
          wing: entries.wing,
          trifix: entries.trifix,
          trifixWings: entries.trifixWings,
          instincts: entries.instincts,
          expandedInstincts: entries.expandedInstincts,
          wingsOfMovement: entries.wingsOfMovement,
          fixationSteps: entries.fixationSteps,
          typingVideoUrl: entries.typingVideoUrl,
          videoTimestamps: entries.videoTimestamps,
          coreEvidence: entries.coreEvidence,
          trifixEvidence: entries.trifixEvidence,
          subtypeNotes: entries.subtypeNotes,
          sourceCredit: entries.sourceCredit,
          notes: entries.notes,
          visibility: entries.visibility,
          verificationStatus: entries.verificationStatus,
          createdBy: entries.createdBy,
          updatedBy: entries.updatedBy,
          createdAt: entries.createdAt,
          updatedAt: entries.updatedAt,
        }),
    );
    return mapEntryRow(rows[0]);
  }
}

export async function updateEntry(
  entryId: string,
  input: EnneagramEntryInput,
  actorUid: string,
): Promise<EnneagramEntry | null> {
  const clean = sanitizeEntryInput(input);
  const { videoTimestamps, coreEvidence, trifixEvidence, videoVisibility, ...rest } = clean;
  const safeVideoVisibility = videoVisibility ?? 'admin_only';
  const now = new Date().toISOString();

  let rows: EntrySelectRow[];
  try {
    rows = await runDbQuery('updateEntry', () =>
      db
        .update(entries)
        .set({
          ...rest,
          wingsOfMovement: rest.wingsOfMovement ?? '',
          fixationSteps: rest.fixationSteps ?? '',
          videoTimestamps: JSON.stringify(videoTimestamps ?? []),
          videoVisibility: safeVideoVisibility,
          coreEvidence: coreEvidence ?? '',
          trifixEvidence: trifixEvidence ?? '',
          updatedBy: actorUid,
          updatedAt: now,
        })
        .where(eq(entries.id, entryId))
        .returning(),
    );
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    rows = await runDbQuery('updateEntryLegacy', () =>
      db
        .update(entries)
        .set({
          ...rest,
          wingsOfMovement: rest.wingsOfMovement ?? '',
          fixationSteps: rest.fixationSteps ?? '',
          videoTimestamps: JSON.stringify(videoTimestamps ?? []),
          coreEvidence: coreEvidence ?? '',
          trifixEvidence: trifixEvidence ?? '',
          updatedBy: actorUid,
          updatedAt: now,
        })
        .where(eq(entries.id, entryId))
        .returning({
          id: entries.id,
          name: entries.name,
          subtitle: entries.subtitle,
          category: entries.category,
          imageUrl: entries.imageUrl,
          core: entries.core,
          wing: entries.wing,
          trifix: entries.trifix,
          trifixWings: entries.trifixWings,
          instincts: entries.instincts,
          expandedInstincts: entries.expandedInstincts,
          wingsOfMovement: entries.wingsOfMovement,
          fixationSteps: entries.fixationSteps,
          typingVideoUrl: entries.typingVideoUrl,
          videoTimestamps: entries.videoTimestamps,
          coreEvidence: entries.coreEvidence,
          trifixEvidence: entries.trifixEvidence,
          subtypeNotes: entries.subtypeNotes,
          sourceCredit: entries.sourceCredit,
          notes: entries.notes,
          visibility: entries.visibility,
          verificationStatus: entries.verificationStatus,
          createdBy: entries.createdBy,
          updatedBy: entries.updatedBy,
          createdAt: entries.createdAt,
          updatedAt: entries.updatedAt,
        }),
    );
  }
  if (!rows[0]) return null;
  const [enriched] = await attachVideoNotesToEntries([mapEntryRow(rows[0])]);
  return enriched ?? null;
}

export async function importEntriesBackup(
  items: Array<{
    id?: string;
    input: EnneagramEntryInput;
    createdBy?: string;
    updatedBy?: string;
    createdAt?: string | null;
    updatedAt?: string | null;
    videoNotes?: Array<{
      id?: string;
      videoUrl: string;
      title: string;
      triadSummary?: string;
      notes: string;
      timestamps?: EnneagramEntryInput['videoTimestamps'];
      visibility?: ContentVisibility;
      createdBy?: string;
      updatedBy?: string;
      createdAt?: string | null;
      updatedAt?: string | null;
    }>;
  }>,
  actorUid: string,
): Promise<{ importedCount: number }> {
  const now = new Date().toISOString();
  return runDbQuery('importEntriesBackup', async () => {
    let importedCount = 0;
    for (const item of items) {
      const clean = sanitizeEntryInput({
        ...item.input,
        videoVisibility: item.input.videoVisibility ?? 'public',
      });
      const { videoTimestamps, coreEvidence, trifixEvidence, videoVisibility, ...rest } = clean;
      const safeVideoVisibility = videoVisibility ?? 'public';
      const id = item.id && item.id.trim() ? item.id.trim() : crypto.randomUUID();
      const createdBy = (item.createdBy ?? '').trim() || actorUid;
      const updatedBy = (item.updatedBy ?? '').trim() || actorUid;
      const createdAt = item.createdAt && !Number.isNaN(Date.parse(item.createdAt))
        ? new Date(item.createdAt).toISOString()
        : now;
      const updatedAt = item.updatedAt && !Number.isNaN(Date.parse(item.updatedAt))
        ? new Date(item.updatedAt).toISOString()
        : now;

      try {
        await db
          .insert(entries)
          .values({
            id,
            ...rest,
            wingsOfMovement: rest.wingsOfMovement ?? '',
            fixationSteps: rest.fixationSteps ?? '',
            videoTimestamps: JSON.stringify(videoTimestamps ?? []),
            videoVisibility: safeVideoVisibility,
            coreEvidence: coreEvidence ?? '',
            trifixEvidence: trifixEvidence ?? '',
            createdBy,
            updatedBy,
            createdAt,
            updatedAt,
          })
          .onConflictDoUpdate({
            target: entries.id,
            set: {
              ...rest,
              wingsOfMovement: rest.wingsOfMovement ?? '',
              fixationSteps: rest.fixationSteps ?? '',
              videoTimestamps: JSON.stringify(videoTimestamps ?? []),
              videoVisibility: safeVideoVisibility,
              coreEvidence: coreEvidence ?? '',
              trifixEvidence: trifixEvidence ?? '',
              updatedBy,
              updatedAt,
            },
          });
      } catch (error) {
        if (!isUndefinedColumnError(error)) throw error;
        await db
          .insert(entries)
          .values({
            id,
            ...rest,
            wingsOfMovement: rest.wingsOfMovement ?? '',
            fixationSteps: rest.fixationSteps ?? '',
            videoTimestamps: JSON.stringify(videoTimestamps ?? []),
            coreEvidence: coreEvidence ?? '',
            trifixEvidence: trifixEvidence ?? '',
            createdBy,
            updatedBy,
            createdAt,
            updatedAt,
          })
          .onConflictDoUpdate({
            target: entries.id,
            set: {
              ...rest,
              wingsOfMovement: rest.wingsOfMovement ?? '',
              fixationSteps: rest.fixationSteps ?? '',
              videoTimestamps: JSON.stringify(videoTimestamps ?? []),
              coreEvidence: coreEvidence ?? '',
              trifixEvidence: trifixEvidence ?? '',
              updatedBy,
              updatedAt,
            },
          });
      }

      if (Array.isArray(item.videoNotes)) {
        for (const rawNote of item.videoNotes) {
          const cleanNote = sanitizeVideoNoteFileInput({
            ...rawNote,
            visibility: rawNote.visibility ?? 'public',
          });
          const videoKey = getVideoKey(cleanNote.videoUrl);
          if (!videoKey || !cleanNote.videoUrl) continue;
          const noteId = rawNote.id && rawNote.id.trim() ? rawNote.id.trim() : crypto.randomUUID();
          const noteCreatedAt = rawNote.createdAt && !Number.isNaN(Date.parse(rawNote.createdAt))
            ? new Date(rawNote.createdAt).toISOString()
            : now;
          const noteUpdatedAt = rawNote.updatedAt && !Number.isNaN(Date.parse(rawNote.updatedAt))
            ? new Date(rawNote.updatedAt).toISOString()
            : now;
          const noteOwnerUid = (rawNote.createdBy ?? '').trim() || actorUid;
          const noteOwnerName =
            ((rawNote as { createdByName?: string }).createdByName ?? '').trim().slice(0, 120) ||
            'Editor';
          try {
            await db
              .insert(entryVideoNotes)
              .values({
                id: noteId,
                entryId: id,
                videoKey,
                videoUrl: cleanNote.videoUrl,
                title: cleanNote.title,
                triadSummary: cleanNote.triadSummary ?? '',
                notes: cleanNote.notes,
                timestamps: JSON.stringify(cleanNote.timestamps ?? []),
                visibility: cleanNote.visibility ?? 'public',
                createdBy: noteOwnerUid,
                createdByName: noteOwnerName,
                updatedBy: (rawNote.updatedBy ?? '').trim() || actorUid,
                createdAt: noteCreatedAt,
                updatedAt: noteUpdatedAt,
              })
              .onConflictDoUpdate({
                target: [entryVideoNotes.entryId, entryVideoNotes.videoKey, entryVideoNotes.createdBy],
                set: {
                  videoUrl: cleanNote.videoUrl,
                  title: cleanNote.title,
                  triadSummary: cleanNote.triadSummary ?? '',
                  notes: cleanNote.notes,
                  timestamps: JSON.stringify(cleanNote.timestamps ?? []),
                  visibility: cleanNote.visibility ?? 'public',
                  createdByName: noteOwnerName,
                  updatedBy: (rawNote.updatedBy ?? '').trim() || actorUid,
                  updatedAt: noteUpdatedAt,
                },
              });
          } catch (error) {
            if (!isUndefinedColumnError(error)) throw error;
            await db
              .insert(entryVideoNotes)
              .values({
                id: noteId,
                entryId: id,
                videoKey,
                videoUrl: cleanNote.videoUrl,
                title: cleanNote.title,
                triadSummary: cleanNote.triadSummary ?? '',
                notes: cleanNote.notes,
                timestamps: JSON.stringify(cleanNote.timestamps ?? []),
                createdBy: noteOwnerUid,
                createdByName: noteOwnerName,
                updatedBy: (rawNote.updatedBy ?? '').trim() || actorUid,
                createdAt: noteCreatedAt,
                updatedAt: noteUpdatedAt,
              })
              .onConflictDoUpdate({
                target: [entryVideoNotes.entryId, entryVideoNotes.videoKey, entryVideoNotes.createdBy],
                set: {
                  videoUrl: cleanNote.videoUrl,
                  title: cleanNote.title,
                  triadSummary: cleanNote.triadSummary ?? '',
                  notes: cleanNote.notes,
                  timestamps: JSON.stringify(cleanNote.timestamps ?? []),
                  createdByName: noteOwnerName,
                  updatedBy: (rawNote.updatedBy ?? '').trim() || actorUid,
                  updatedAt: noteUpdatedAt,
                },
              });
          }
        }
      }
      importedCount += 1;
    }
    return { importedCount };
  });
}

export async function upsertEntryVideoNote(
  entryId: string,
  input: VideoNoteFileInput,
  actorUid: string,
  actorName = 'Editor',
): Promise<VideoNoteFile> {
  const clean = sanitizeVideoNoteFileInput(input);
  const videoKey = getVideoKey(clean.videoUrl);
  if (!videoKey || !clean.videoUrl) {
    throw new Error('A valid http(s) video URL is required.');
  }
  const safeActorName = actorName.trim().slice(0, 120) || 'Editor';
  const noteVisibility = clean.visibility ?? 'admin_only';
  const now = new Date().toISOString();
  const newId = crypto.randomUUID();
  const serializedTimestamps = JSON.stringify(clean.timestamps ?? []);

  return runDbQuery('upsertEntryVideoNote', async () => {
    let rows: VideoNoteSelectRow[];
    try {
      rows = await db
        .insert(entryVideoNotes)
        .values({
          id: newId,
          entryId,
          videoKey,
          videoUrl: clean.videoUrl,
          title: clean.title,
          triadSummary: clean.triadSummary ?? '',
          notes: clean.notes,
          timestamps: serializedTimestamps,
          visibility: noteVisibility,
          createdBy: actorUid,
          createdByName: safeActorName,
          updatedBy: actorUid,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [entryVideoNotes.entryId, entryVideoNotes.videoKey, entryVideoNotes.createdBy],
          set: {
            videoUrl: clean.videoUrl,
            title: clean.title,
            triadSummary: clean.triadSummary ?? '',
            notes: clean.notes,
            timestamps: serializedTimestamps,
            visibility: noteVisibility,
            createdByName: safeActorName,
            updatedBy: actorUid,
            updatedAt: now,
          },
        })
        .returning();
    } catch (error) {
      if (!isUndefinedColumnError(error)) throw error;
      rows = await db
        .insert(entryVideoNotes)
        .values({
          id: newId,
          entryId,
          videoKey,
          videoUrl: clean.videoUrl,
          title: clean.title,
          triadSummary: clean.triadSummary ?? '',
          notes: clean.notes,
          timestamps: serializedTimestamps,
          createdBy: actorUid,
          createdByName: safeActorName,
          updatedBy: actorUid,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [entryVideoNotes.entryId, entryVideoNotes.videoKey, entryVideoNotes.createdBy],
          set: {
            videoUrl: clean.videoUrl,
            title: clean.title,
            triadSummary: clean.triadSummary ?? '',
            notes: clean.notes,
            timestamps: serializedTimestamps,
            createdByName: safeActorName,
            updatedBy: actorUid,
            updatedAt: now,
          },
        })
        .returning({
          id: entryVideoNotes.id,
          entryId: entryVideoNotes.entryId,
          videoKey: entryVideoNotes.videoKey,
          videoUrl: entryVideoNotes.videoUrl,
          title: entryVideoNotes.title,
          triadSummary: entryVideoNotes.triadSummary,
          notes: entryVideoNotes.notes,
          timestamps: entryVideoNotes.timestamps,
          createdBy: entryVideoNotes.createdBy,
          createdByName: entryVideoNotes.createdByName,
          updatedBy: entryVideoNotes.updatedBy,
          createdAt: entryVideoNotes.createdAt,
          updatedAt: entryVideoNotes.updatedAt,
        });
    }

    // Keep legacy entry video fields populated when empty, or updated only by the entry owner/editor matching the same video
    const entryRows = await db
      .select({ typingVideoUrl: entries.typingVideoUrl, updatedBy: entries.updatedBy })
      .from(entries)
      .where(eq(entries.id, entryId))
      .limit(1);
    const currentVideoUrl = entryRows[0]?.typingVideoUrl ?? '';
    const currentVideoKey = currentVideoUrl ? getVideoKey(currentVideoUrl) : null;
    if (!currentVideoUrl.trim() || (currentVideoKey === videoKey && entryRows[0]?.updatedBy === actorUid)) {
      try {
        await db
          .update(entries)
          .set({
            typingVideoUrl: clean.videoUrl,
            videoTimestamps: serializedTimestamps,
            videoVisibility: noteVisibility,
            updatedBy: actorUid,
            updatedAt: now,
          })
          .where(eq(entries.id, entryId));
      } catch (error) {
        if (!isUndefinedColumnError(error)) throw error;
        await db
          .update(entries)
          .set({
            typingVideoUrl: clean.videoUrl,
            videoTimestamps: serializedTimestamps,
            updatedBy: actorUid,
            updatedAt: now,
          })
          .where(eq(entries.id, entryId));
      }
    }

    return mapVideoNoteRow(rows[0]);
  });
}

export async function deleteEntryVideoNote(
  entryId: string,
  noteId: string,
  actorUid: string,
  isOwner = false,
): Promise<'deleted' | 'not_found' | 'forbidden'> {
  return runDbQuery('deleteEntryVideoNote', async () => {
    const existingRows = await db
      .select({
        id: entryVideoNotes.id,
        createdBy: entryVideoNotes.createdBy,
      })
      .from(entryVideoNotes)
      .where(and(eq(entryVideoNotes.id, noteId), eq(entryVideoNotes.entryId, entryId)))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return 'not_found';
    if (!isOwner && existing.createdBy !== actorUid) {
      return 'forbidden';
    }

    const condition = isOwner
      ? and(eq(entryVideoNotes.id, noteId), eq(entryVideoNotes.entryId, entryId))
      : and(
          eq(entryVideoNotes.id, noteId),
          eq(entryVideoNotes.entryId, entryId),
          eq(entryVideoNotes.createdBy, actorUid),
        );
    const deletedRows = await db
      .delete(entryVideoNotes)
      .where(condition)
      .returning({
        id: entryVideoNotes.id,
        videoKey: entryVideoNotes.videoKey,
      });
    const deleted = deletedRows[0];
    if (!deleted) return 'not_found';

    const entryRows = await db
      .select({ typingVideoUrl: entries.typingVideoUrl })
      .from(entries)
      .where(eq(entries.id, entryId))
      .limit(1);
    const currentVideoUrl = entryRows[0]?.typingVideoUrl ?? '';
    const currentVideoKey = currentVideoUrl ? getVideoKey(currentVideoUrl) : null;

    const now = new Date().toISOString();
    if (currentVideoKey && currentVideoKey === deleted.videoKey) {
      const remainingRows = await db
        .select({
          videoUrl: entryVideoNotes.videoUrl,
          timestamps: entryVideoNotes.timestamps,
        })
        .from(entryVideoNotes)
        .where(eq(entryVideoNotes.entryId, entryId))
        .orderBy(desc(entryVideoNotes.updatedAt))
        .limit(1);
      const nextPrimary = remainingRows[0];
      await db
        .update(entries)
        .set({
          typingVideoUrl: nextPrimary ? nextPrimary.videoUrl : '',
          videoTimestamps: nextPrimary ? nextPrimary.timestamps : '[]',
          updatedBy: actorUid,
          updatedAt: now,
        })
        .where(eq(entries.id, entryId));
    }
    return 'deleted';
  });
}

export async function setEntryVisibility(
  entryId: string,
  visibility: EntryVisibility,
  actorUid: string,
): Promise<boolean> {
  const now = new Date().toISOString();
  const rows = await runDbQuery('setEntryVisibility', () =>
    db
      .update(entries)
      .set({
        visibility,
        updatedBy: actorUid,
        updatedAt: now,
      })
      .where(eq(entries.id, entryId))
      .returning({ id: entries.id }),
  );
  return rows.length > 0;
}

export async function setEntryVideoVisibility(
  entryId: string,
  videoVisibility: ContentVisibility,
  actorUid: string,
): Promise<boolean> {
  const now = new Date().toISOString();
  const rows = await runDbQuery('setEntryVideoVisibility', () =>
    db
      .update(entries)
      .set({
        videoVisibility,
        updatedBy: actorUid,
        updatedAt: now,
      })
      .where(eq(entries.id, entryId))
      .returning({ id: entries.id }),
  );
  return rows.length > 0;
}

export async function setVideoNoteVisibility(
  entryId: string,
  noteId: string,
  visibility: ContentVisibility,
  actorUid: string,
): Promise<VideoNoteFile | null> {
  const now = new Date().toISOString();
  const rows = await runDbQuery('setVideoNoteVisibility', () =>
    db
      .update(entryVideoNotes)
      .set({
        visibility,
        updatedBy: actorUid,
        updatedAt: now,
      })
      .where(and(eq(entryVideoNotes.id, noteId), eq(entryVideoNotes.entryId, entryId)))
      .returning(),
  );
  return rows[0] ? mapVideoNoteRow(rows[0]) : null;
}

export async function getPublicVideoTranscriptAccess(
  videoKey: string,
): Promise<'public' | 'restricted' | 'unknown'> {
  let entryRows: Array<{
    visibility: string;
    typingVideoUrl: string;
    videoVisibility?: string;
  }>;
  try {
    entryRows = await runDbQuery('getPublicVideoTranscriptAccessEntries', () =>
      db
        .select({
          visibility: entries.visibility,
          typingVideoUrl: entries.typingVideoUrl,
          videoVisibility: entries.videoVisibility,
        })
        .from(entries),
    );
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    entryRows = await runDbQuery('getPublicVideoTranscriptAccessEntriesLegacy', () =>
      db
        .select({
          visibility: entries.visibility,
          typingVideoUrl: entries.typingVideoUrl,
        })
        .from(entries),
    );
  }

  let matchedAny = false;
  for (const row of entryRows) {
    if (!row.typingVideoUrl) continue;
    const key = getVideoKey(row.typingVideoUrl);
    if (key !== videoKey) continue;
    matchedAny = true;
    const vidVis = sanitizeContentVisibility(row.videoVisibility, 'public');
    if (row.visibility === 'published' && vidVis === 'public') {
      return 'public';
    }
  }

  let noteRows: Array<{
    noteVisibility?: string;
    entryVisibility: string;
  }>;
  try {
    noteRows = await runDbQuery('getPublicVideoTranscriptAccessNotes', () =>
      db
        .select({
          noteVisibility: entryVideoNotes.visibility,
          entryVisibility: entries.visibility,
        })
        .from(entryVideoNotes)
        .innerJoin(entries, eq(entryVideoNotes.entryId, entries.id))
        .where(eq(entryVideoNotes.videoKey, videoKey)),
    );
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    noteRows = await runDbQuery('getPublicVideoTranscriptAccessNotesLegacy', () =>
      db
        .select({
          entryVisibility: entries.visibility,
        })
        .from(entryVideoNotes)
        .innerJoin(entries, eq(entryVideoNotes.entryId, entries.id))
        .where(eq(entryVideoNotes.videoKey, videoKey)),
    );
  }

  for (const note of noteRows) {
    matchedAny = true;
    const noteVis = sanitizeContentVisibility(note.noteVisibility, 'public');
    if (note.entryVisibility === 'published' && noteVis === 'public') {
      return 'public';
    }
  }

  return matchedAny ? 'restricted' : 'unknown';
}

export async function deleteEntry(entryId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteEntry', () =>
    db.delete(entries).where(eq(entries.id, entryId)).returning({ id: entries.id }),
  );
  return rows.length > 0;
}

export async function batchSetEntryVisibility(
  entryIds: string[],
  visibility: EntryVisibility,
  actorUid: string,
): Promise<number> {
  if (entryIds.length === 0) return 0;
  const now = new Date().toISOString();
  const rows = await runDbQuery('batchSetEntryVisibility', () =>
    db
      .update(entries)
      .set({
        visibility,
        updatedBy: actorUid,
        updatedAt: now,
      })
      .where(inArray(entries.id, entryIds))
      .returning({ id: entries.id }),
  );
  return rows.length;
}

export async function batchDeleteEntries(entryIds: string[]): Promise<number> {
  if (entryIds.length === 0) return 0;
  const rows = await runDbQuery('batchDeleteEntries', () =>
    db.delete(entries).where(inArray(entries.id, entryIds)).returning({ id: entries.id }),
  );
  return rows.length;
}

export async function createSubmission(input: EntrySubmissionInput): Promise<string> {
  const clean = sanitizeSubmissionInput(input);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await runDbQuery('createSubmission', () =>
    db.insert(submissions).values({
      id,
      ...clean,
      status: 'pending',
      createdAt: now,
    }),
  );
  return id;
}

export async function listSubmissions(): Promise<EntrySubmission[]> {
  const rows = await runDbQuery('listSubmissions', () =>
    db.select().from(submissions).orderBy(desc(submissions.createdAt)).limit(200),
  );
  return rows.map(mapSubmissionRow);
}

export async function updateSubmissionStatus(
  submissionId: string,
  status: SubmissionStatus,
): Promise<boolean> {
  const rows = await runDbQuery('updateSubmissionStatus', () =>
    db
      .update(submissions)
      .set({ status })
      .where(eq(submissions.id, submissionId))
      .returning({ id: submissions.id }),
  );
  return rows.length > 0;
}

export async function deleteSubmission(submissionId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteSubmission', () =>
    db
      .delete(submissions)
      .where(eq(submissions.id, submissionId))
      .returning({ id: submissions.id }),
  );
  return rows.length > 0;
}

export type WritingSubmissionStatusDb = 'pending' | 'reviewing' | 'accepted' | 'declined';

export interface WritingSubmissionRecord {
  id: string;
  authorName: string;
  email: string;
  category: 'academic' | 'poetic';
  title: string;
  body: string;
  documentUrl: string;
  authorBio: string;
  socialHandle: string;
  status: WritingSubmissionStatusDb;
  editorNotes: string;
  createdAt: string;
}

export interface FeaturedWritingRecord {
  id: string;
  authorName: string;
  category: 'academic' | 'poetic';
  title: string;
  body: string;
  documentUrl: string;
  authorBio: string;
  socialHandle: string;
  createdAt: string;
}

export interface WritingSubmissionCreateInput {
  authorName: string;
  email: string;
  category: 'academic' | 'poetic';
  title: string;
  body: string;
  documentUrl: string;
  authorBio: string;
  socialHandle: string;
}

function stripUnsafeTextBytes(raw: string): string {
  // Remove NUL and C0 control chars except tab, LF, CR
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function isUndefinedColumnError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; cause?: unknown };
  if (e.code === '42703') return true;
  return e.cause ? isUndefinedColumnError(e.cause) : false;
}

export async function createWritingSubmission(
  input: WritingSubmissionCreateInput,
): Promise<string> {
  const id = `ws-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  await runDbQuery('createWritingSubmission', () =>
    db.insert(writingSubmissions).values({
      id,
      authorName: stripUnsafeTextBytes(input.authorName),
      email: stripUnsafeTextBytes(input.email),
      category: input.category,
      title: stripUnsafeTextBytes(input.title),
      body: stripUnsafeTextBytes(input.body),
      documentUrl: stripUnsafeTextBytes(input.documentUrl),
      authorBio: stripUnsafeTextBytes(input.authorBio),
      socialHandle: stripUnsafeTextBytes(input.socialHandle),
      status: 'pending',
      createdAt: now,
    }),
  );
  return id;
}

export async function listWritingSubmissions(): Promise<WritingSubmissionRecord[]> {
  try {
    const rows = await runDbQuery('listWritingSubmissions', () =>
      db
        .select()
        .from(writingSubmissions)
        .orderBy(desc(writingSubmissions.createdAt))
        .limit(200),
    );
    return rows.map((row) => ({
      id: row.id,
      authorName: row.authorName,
      email: row.email,
      category: row.category === 'poetic' ? 'poetic' : 'academic',
      title: row.title,
      body: row.body,
      documentUrl: row.documentUrl,
      authorBio: row.authorBio,
      socialHandle: row.socialHandle,
      status: (
        row.status === 'reviewing' || row.status === 'accepted' || row.status === 'declined'
          ? row.status
          : 'pending'
      ) as WritingSubmissionStatusDb,
      editorNotes: row.editorNotes ?? '',
      createdAt: row.createdAt,
    }));
  } catch (error) {
    if (!isUndefinedColumnError(error)) {
      throw error;
    }
    const rows = await runDbQuery('listWritingSubmissionsLegacy', () =>
      db
        .select({
          id: writingSubmissions.id,
          authorName: writingSubmissions.authorName,
          email: writingSubmissions.email,
          category: writingSubmissions.category,
          title: writingSubmissions.title,
          body: writingSubmissions.body,
          documentUrl: writingSubmissions.documentUrl,
          authorBio: writingSubmissions.authorBio,
          socialHandle: writingSubmissions.socialHandle,
          status: writingSubmissions.status,
          createdAt: writingSubmissions.createdAt,
        })
        .from(writingSubmissions)
        .orderBy(desc(writingSubmissions.createdAt))
        .limit(200),
    );
    return rows.map((row) => ({
      id: row.id,
      authorName: row.authorName,
      email: row.email,
      category: row.category === 'poetic' ? 'poetic' : 'academic',
      title: row.title,
      body: row.body,
      documentUrl: row.documentUrl,
      authorBio: row.authorBio,
      socialHandle: row.socialHandle,
      status: (
        row.status === 'reviewing' || row.status === 'accepted' || row.status === 'declined'
          ? row.status
          : 'pending'
      ) as WritingSubmissionStatusDb,
      editorNotes: '',
      createdAt: row.createdAt,
    }));
  }
}

export async function listFeaturedWritingSubmissions(): Promise<FeaturedWritingRecord[]> {
  const rows = await runDbQuery('listFeaturedWritingSubmissions', () =>
    db
      .select({
        id: writingSubmissions.id,
        authorName: writingSubmissions.authorName,
        category: writingSubmissions.category,
        title: writingSubmissions.title,
        body: writingSubmissions.body,
        documentUrl: writingSubmissions.documentUrl,
        authorBio: writingSubmissions.authorBio,
        socialHandle: writingSubmissions.socialHandle,
        createdAt: writingSubmissions.createdAt,
      })
      .from(writingSubmissions)
      .where(eq(writingSubmissions.status, 'accepted'))
      .orderBy(desc(writingSubmissions.createdAt))
      .limit(200),
  );
  return rows.map((row) => ({
    id: row.id,
    authorName: row.authorName,
    category: row.category === 'poetic' ? 'poetic' : 'academic',
    title: row.title,
    body: row.body,
    documentUrl: getSafeHref(row.documentUrl) ?? '',
    authorBio: row.authorBio,
    socialHandle: row.socialHandle,
    createdAt: row.createdAt,
  }));
}

export async function updateWritingSubmissionStatus(
  submissionId: string,
  status?: WritingSubmissionStatusDb,
  editorNotes?: string,
): Promise<boolean> {
  const patch: { status?: WritingSubmissionStatusDb; editorNotes?: string } = {};
  if (status !== undefined) patch.status = status;
  if (editorNotes !== undefined) {
    patch.editorNotes = stripUnsafeTextBytes(editorNotes).trim().slice(0, 2000);
  }
  if (Object.keys(patch).length === 0) return false;
  const rows = await runDbQuery('updateWritingSubmissionStatus', () =>
    db
      .update(writingSubmissions)
      .set(patch)
      .where(eq(writingSubmissions.id, submissionId))
      .returning({ id: writingSubmissions.id }),
  );
  return rows.length > 0;
}

export async function deleteWritingSubmission(submissionId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteWritingSubmission', () =>
    db
      .delete(writingSubmissions)
      .where(eq(writingSubmissions.id, submissionId))
      .returning({ id: writingSubmissions.id }),
  );
  return rows.length > 0;
}

export async function listRegisteredUsers(): Promise<UserProfile[]> {
  return runDbQuery('listRegisteredUsers', () =>
    db.select().from(users).orderBy(desc(users.lastLoginAt)).limit(200),
  );
}

export async function listAdmins(): Promise<AdminGrant[]> {
  return runDbQuery('listAdmins', () =>
    db.select().from(admins).orderBy(desc(admins.grantedAt)).limit(100),
  );
}

export async function grantAdminByUid(targetUid: string, ownerUid: string): Promise<AdminGrant | null> {
  return runDbQuery('grantAdminByUid', async () => {
    const userRows = await db.select().from(users).where(eq(users.uid, targetUid)).limit(1);
    const target = userRows[0];
    if (!target) return null;

    const now = new Date().toISOString();
    const rows = await db
      .insert(admins)
      .values({
        uid: target.uid,
        email: target.email.slice(0, FIELD_LIMITS.emailMax),
        displayName: target.displayName.slice(0, FIELD_LIMITS.displayNameMax),
        photoURL: safePhotoUrl(target.photoURL),
        grantedBy: ownerUid,
        grantedAt: now,
      })
      .onConflictDoUpdate({
        target: admins.uid,
        set: {
          email: target.email.slice(0, FIELD_LIMITS.emailMax),
          displayName: target.displayName.slice(0, FIELD_LIMITS.displayNameMax),
          photoURL: safePhotoUrl(target.photoURL),
          grantedBy: ownerUid,
          grantedAt: now,
        },
      })
      .returning();

    return rows[0] ?? null;
  });
}

export async function revokeAdmin(targetUid: string): Promise<boolean> {
  const rows = await runDbQuery('revokeAdmin', () =>
    db.delete(admins).where(eq(admins.uid, targetUid)).returning({ uid: admins.uid }),
  );
  return rows.length > 0;
}

export async function listAdminInvites(): Promise<AdminInvite[]> {
  return runDbQuery('listAdminInvites', () =>
    db.select().from(adminInvites).orderBy(desc(adminInvites.createdAt)).limit(100),
  );
}

export async function addAdminInvite(rawEmail: string, ownerUid: string): Promise<AdminInvite> {
  const normalized = rawEmail.trim().toLowerCase().slice(0, FIELD_LIMITS.emailMax);
  const emailHash = hashEmailSha256(normalized);
  const now = new Date().toISOString();

  const rows = await runDbQuery('addAdminInvite', () =>
    db
      .insert(adminInvites)
      .values({
        emailHash,
        email: normalized,
        addedBy: ownerUid,
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: adminInvites.emailHash,
        set: {
          email: normalized,
          addedBy: ownerUid,
        },
      })
      .returning(),
  );

  return rows[0];
}

export async function removeAdminInvite(emailHash: string): Promise<boolean> {
  const rows = await runDbQuery('removeAdminInvite', () =>
    db
      .delete(adminInvites)
      .where(eq(adminInvites.emailHash, emailHash))
      .returning({ emailHash: adminInvites.emailHash }),
  );
  return rows.length > 0;
}

export async function listTypingNext(): Promise<TypingNextItem[]> {
  const rows = await runDbQuery('listTypingNext', () =>
    db.select().from(typingNext).orderBy(desc(typingNext.createdAt)).limit(50),
  );
  return rows.map((row) => ({
    ...row,
    imageUrl: safePhotoUrl(row.imageUrl),
  }));
}

export async function getTypingNextById(itemId: string): Promise<TypingNextItem | null> {
  const rows = await runDbQuery('getTypingNextById', () =>
    db.select().from(typingNext).where(eq(typingNext.id, itemId)).limit(1),
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    imageUrl: safePhotoUrl(row.imageUrl),
  };
}

export async function createTypingNext(
  input: TypingNextInput,
  actorUid: string,
): Promise<TypingNextItem> {
  const clean = sanitizeTypingNextInput(input);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const rows = await runDbQuery('createTypingNext', () =>
    db
      .insert(typingNext)
      .values({
        id,
        name: clean.name,
        imageUrl: clean.imageUrl,
        createdBy: actorUid,
        createdAt: now,
      })
      .returning(),
  );
  return rows[0];
}

export async function updateTypingNext(
  itemId: string,
  input: TypingNextInput,
): Promise<TypingNextItem | null> {
  const clean = sanitizeTypingNextInput(input);
  const rows = await runDbQuery('updateTypingNext', () =>
    db
      .update(typingNext)
      .set({
        name: clean.name,
        imageUrl: clean.imageUrl,
      })
      .where(eq(typingNext.id, itemId))
      .returning(),
  );
  return rows[0] ?? null;
}

export async function deleteTypingNext(itemId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteTypingNext', () =>
    db
      .delete(typingNext)
      .where(eq(typingNext.id, itemId))
      .returning({ id: typingNext.id }),
  );
  return rows.length > 0;
}

export async function createUploadedImage(params: {
  mimeType: string;
  buffer: Buffer;
  createdBy: string;
}): Promise<{ id: string; url: string; mimeType: string; byteSize: number }> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const dataBase64 = params.buffer.toString('base64');
  const byteSize = params.buffer.byteLength;

  await runDbQuery('createUploadedImage', () =>
    db.insert(uploadedImages).values({
      id,
      mimeType: params.mimeType,
      byteSize,
      dataBase64,
      createdBy: params.createdBy,
      createdAt: now,
    }),
  );

  return {
    id,
    url: `/api/images/${id}`,
    mimeType: params.mimeType,
    byteSize,
  };
}

export async function getUploadedImageById(
  imageId: string,
): Promise<{ id: string; mimeType: string; buffer: Buffer } | null> {
  const rows = await runDbQuery('getUploadedImageById', () =>
    db
      .select({
        id: uploadedImages.id,
        mimeType: uploadedImages.mimeType,
        dataBase64: uploadedImages.dataBase64,
      })
      .from(uploadedImages)
      .where(eq(uploadedImages.id, imageId))
      .limit(1),
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    mimeType: row.mimeType,
    buffer: Buffer.from(row.dataBase64, 'base64'),
  };
}

function mapSectionPostRow(row: typeof sectionPosts.$inferSelect): SectionPost {
  return {
    id: row.id,
    sectionId: row.sectionId,
    title: row.title,
    subtitle: row.subtitle,
    coverImageUrl: safePhotoUrl(row.coverImageUrl),
    content: row.content,
    authorName: row.authorName,
    tags: row.tags,
    visibility: VISIBILITIES.includes(row.visibility as EntryVisibility)
      ? (row.visibility as EntryVisibility)
      : 'published',
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function generateUniqueSectionSlug(title: string, excludeId?: string): Promise<string> {
  const base = slugifySectionTitle(title);
  const existingRows = await db
    .select({ id: customSections.id, slug: customSections.slug })
    .from(customSections)
    .limit(200);
  const used = new Set(
    existingRows.filter((row) => row.id !== excludeId).map((row) => row.slug.toLowerCase()),
  );
  if (!used.has(base)) return base;
  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const candidate = `${base.slice(0, Math.max(1, FIELD_LIMITS.sectionSlugMax - 4))}-${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${base.slice(0, 24)}-${crypto.randomBytes(3).toString('hex')}`;
}

export async function listCustomSections(includeNonPublished: boolean): Promise<CustomSection[]> {
  return runDbQuery('listCustomSections', async () => {
    const sectionRows = await (includeNonPublished
      ? db
          .select()
          .from(customSections)
          .orderBy(asc(customSections.sortOrder), asc(customSections.createdAt))
          .limit(50)
      : db
          .select()
          .from(customSections)
          .where(eq(customSections.hidden, false))
          .orderBy(asc(customSections.sortOrder), asc(customSections.createdAt))
          .limit(50));

    const countRows = await (includeNonPublished
      ? db
          .select({
            sectionId: sectionPosts.sectionId,
            count: sql<number>`count(*)::int`,
          })
          .from(sectionPosts)
          .groupBy(sectionPosts.sectionId)
      : db
          .select({
            sectionId: sectionPosts.sectionId,
            count: sql<number>`count(*)::int`,
          })
          .from(sectionPosts)
          .where(eq(sectionPosts.visibility, 'published'))
          .groupBy(sectionPosts.sectionId));

    const counts = new Map(countRows.map((row) => [row.sectionId, Number(row.count) || 0]));

    return sectionRows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      sortOrder: row.sortOrder,
      hidden: Boolean(row.hidden),
      postCount: counts.get(row.id) ?? 0,
      createdBy: row.createdBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  });
}

export async function getCustomSectionById(sectionId: string): Promise<CustomSection | null> {
  return runDbQuery('getCustomSectionById', async () => {
    const rows = await db
      .select()
      .from(customSections)
      .where(eq(customSections.id, sectionId))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      sortOrder: row.sortOrder,
      hidden: Boolean(row.hidden),
      postCount: 0,
      createdBy: row.createdBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  });
}

export async function createCustomSection(
  input: CustomSectionInput,
  actorUid: string,
): Promise<CustomSection> {
  const clean = sanitizeSectionInput(input);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  return runDbQuery('createCustomSection', async () => {
    const slug = await generateUniqueSectionSlug(clean.title);
    const existingCountRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(customSections);
    const defaultOrder = Number(existingCountRows[0]?.count ?? 0);
    const sortOrder =
      input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
        ? clean.sortOrder
        : defaultOrder;

    const rows = await db
      .insert(customSections)
      .values({
        id,
        slug,
        title: clean.title,
        description: clean.description,
        sortOrder,
        hidden: clean.hidden,
        createdBy: actorUid,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return {
      ...rows[0],
      postCount: 0,
    };
  });
}

export async function updateCustomSection(
  sectionId: string,
  input: CustomSectionInput,
): Promise<CustomSection | null> {
  const clean = sanitizeSectionInput(input);
  const now = new Date().toISOString();

  return runDbQuery('updateCustomSection', async () => {
    const existingRows = await db
      .select()
      .from(customSections)
      .where(eq(customSections.id, sectionId))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return null;

    const slug =
      existing.title !== clean.title
        ? await generateUniqueSectionSlug(clean.title, sectionId)
        : existing.slug;
    const sortOrder =
      input.sortOrder !== undefined && Number.isFinite(input.sortOrder)
        ? clean.sortOrder
        : existing.sortOrder;

    const hidden =
      input.hidden !== undefined ? clean.hidden : Boolean(existing.hidden);

    const rows = await db
      .update(customSections)
      .set({
        slug,
        title: clean.title,
        description: clean.description,
        sortOrder,
        hidden,
        updatedAt: now,
      })
      .where(eq(customSections.id, sectionId))
      .returning();

    const countRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(sectionPosts)
      .where(eq(sectionPosts.sectionId, sectionId));

    return {
      ...rows[0],
      postCount: Number(countRows[0]?.count ?? 0),
    };
  });
}

export async function deleteCustomSection(sectionId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteCustomSection', () =>
    db
      .delete(customSections)
      .where(eq(customSections.id, sectionId))
      .returning({ id: customSections.id }),
  );
  return rows.length > 0;
}

export async function listSectionPosts(
  sectionId: string,
  includeNonPublished: boolean,
): Promise<SectionPost[]> {
  const rows = await runDbQuery('listSectionPosts', () =>
    includeNonPublished
      ? db
          .select()
          .from(sectionPosts)
          .where(eq(sectionPosts.sectionId, sectionId))
          .orderBy(desc(sectionPosts.updatedAt))
          .limit(200)
      : db
          .select()
          .from(sectionPosts)
          .where(
            and(
              eq(sectionPosts.sectionId, sectionId),
              eq(sectionPosts.visibility, 'published'),
            ),
          )
          .orderBy(desc(sectionPosts.publishedAt), desc(sectionPosts.updatedAt))
          .limit(200),
  );
  return rows.map(mapSectionPostRow);
}

export async function getSectionPostById(postId: string): Promise<SectionPost | null> {
  const rows = await runDbQuery('getSectionPostById', () =>
    db.select().from(sectionPosts).where(eq(sectionPosts.id, postId)).limit(1),
  );
  return rows[0] ? mapSectionPostRow(rows[0]) : null;
}

export async function createSectionPost(
  sectionId: string,
  input: SectionPostInput,
  actorUid: string,
): Promise<SectionPost> {
  const clean = sanitizeSectionPostInput(input);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const publishedAt = clean.visibility === 'published' ? now : null;

  const rows = await runDbQuery('createSectionPost', () =>
    db
      .insert(sectionPosts)
      .values({
        id,
        sectionId,
        ...clean,
        publishedAt,
        createdBy: actorUid,
        updatedBy: actorUid,
        createdAt: now,
        updatedAt: now,
      })
      .returning(),
  );
  return mapSectionPostRow(rows[0]);
}

export async function updateSectionPost(
  postId: string,
  input: SectionPostInput,
  actorUid: string,
): Promise<SectionPost | null> {
  const clean = sanitizeSectionPostInput(input);
  const now = new Date().toISOString();

  return runDbQuery('updateSectionPost', async () => {
    const existingRows = await db
      .select({ publishedAt: sectionPosts.publishedAt })
      .from(sectionPosts)
      .where(eq(sectionPosts.id, postId))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return null;

    const publishedAt =
      clean.visibility === 'published' ? existing.publishedAt ?? now : existing.publishedAt;

    const rows = await db
      .update(sectionPosts)
      .set({
        ...clean,
        publishedAt,
        updatedBy: actorUid,
        updatedAt: now,
      })
      .where(eq(sectionPosts.id, postId))
      .returning();

    return rows[0] ? mapSectionPostRow(rows[0]) : null;
  });
}

export async function deleteSectionPost(postId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteSectionPost', () =>
    db
      .delete(sectionPosts)
      .where(eq(sectionPosts.id, postId))
      .returning({ id: sectionPosts.id }),
  );
  return rows.length > 0;
}

const SITE_SETTINGS_ID = 'default';

function parseHiddenPages(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}

function parsePageLabels(raw: string | null | undefined): PageLabels {
  if (!raw) return { ...DEFAULT_SITE_SETTINGS.pageLabels };
  try {
    return sanitizePageLabels(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SITE_SETTINGS.pageLabels };
  }
}

function mapSiteSettingsRow(row: typeof siteSettings.$inferSelect): SiteSettings {
  const rawSiteTitle = (row.siteTitle ?? '').trim();
  const normalizedSiteTitle =
    !rawSiteTitle || rawSiteTitle === 'The Enneagram Compendium'
      ? DEFAULT_SITE_SETTINGS.siteTitle
      : rawSiteTitle;
  return {
    siteTitle: normalizedSiteTitle,
    pageLabels: parsePageLabels(row.pageLabels),
    editionLabel: row.editionLabel || DEFAULT_SITE_SETTINGS.editionLabel,
    editionBanner: row.editionBanner,
    announcementEnabled: row.announcementEnabled,
    announcementText: row.announcementText,
    defaultSort: SORT_MODES.includes(row.defaultSort as SortMode)
      ? (row.defaultSort as SortMode)
      : DEFAULT_SITE_SETTINGS.defaultSort,
    defaultLayout: LAYOUT_MODES.includes(row.defaultLayout as LayoutMode)
      ? (row.defaultLayout as LayoutMode)
      : DEFAULT_SITE_SETTINGS.defaultLayout,
    defaultGroupByCore: row.defaultGroupByCore,
    defaultVisibility: VISIBILITIES.includes(row.defaultVisibility as EntryVisibility)
      ? (row.defaultVisibility as EntryVisibility)
      : DEFAULT_SITE_SETTINGS.defaultVisibility,
    showFeaturedSpotlight: row.showFeaturedSpotlight,
    featuredEntryId: row.featuredEntryId,
    showTypingNext: row.showTypingNext,
    allowPublicCardDownload: row.allowPublicCardDownload,
    submissionsOpen: row.submissionsOpen,
    requireAuthForSubmissions: row.requireAuthForSubmissions,
    allowPublicImageUploads: row.allowPublicImageUploads,
    aboutAlignment: ABOUT_TEXT_ALIGNMENTS.includes(
      row.aboutAlignment as SiteSettings['aboutAlignment'],
    )
      ? (row.aboutAlignment as SiteSettings['aboutAlignment'])
      : DEFAULT_SITE_SETTINGS.aboutAlignment,
    aboutTitle: row.aboutTitle || DEFAULT_SITE_SETTINGS.aboutTitle,
    aboutSubtitle: row.aboutSubtitle ?? '',
    aboutContent: row.aboutContent ?? '',
    hiddenPages: parseHiddenPages(row.hiddenPages),
    updatedBy: row.updatedBy,
    updatedAt: row.updatedAt,
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return runDbQuery('getSiteSettings', async () => {
    const rows = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.id, SITE_SETTINGS_ID))
      .limit(1);
    return rows[0] ? mapSiteSettingsRow(rows[0]) : { ...DEFAULT_SITE_SETTINGS };
  });
}

export async function updateSiteSettings(
  input: SiteSettingsInput,
  actorUid: string,
): Promise<SiteSettings> {
  const clean = sanitizeSiteSettingsInput(input);
  const { hiddenPages, pageLabels, ...restClean } = clean;
  const hiddenPagesJson = JSON.stringify(hiddenPages);
  const pageLabelsJson = JSON.stringify(pageLabels);
  const now = new Date().toISOString();

  const rows = await runDbQuery('updateSiteSettings', () =>
    db
      .insert(siteSettings)
      .values({
        id: SITE_SETTINGS_ID,
        ...restClean,
        hiddenPages: hiddenPagesJson,
        pageLabels: pageLabelsJson,
        updatedBy: actorUid,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: siteSettings.id,
        set: {
          ...restClean,
          hiddenPages: hiddenPagesJson,
          pageLabels: pageLabelsJson,
          updatedBy: actorUid,
          updatedAt: now,
        },
      })
      .returning(),
  );
  return rows[0] ? mapSiteSettingsRow(rows[0]) : { ...DEFAULT_SITE_SETTINGS };
}

const SITE_ICON_OVERRIDES_ID = 'default';

function parseSiteIconOverrides(raw: string | null | undefined): IconOverridesMap {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error('Stored site icon overrides are not valid JSON.');
  }
  if (!isValidIconOverrides(parsed)) {
    throw new Error('Stored site icon overrides are invalid.');
  }
  return sanitizeIconOverrides(parsed);
}

export async function getSiteIconOverrides(): Promise<{
  overrides: IconOverridesMap;
  configured: boolean;
}> {
  return runDbQuery('getSiteIconOverrides', async () => {
    const rows = await db
      .select({ data: siteIconOverrides.data })
      .from(siteIconOverrides)
      .where(eq(siteIconOverrides.id, SITE_ICON_OVERRIDES_ID))
      .limit(1);
    return rows[0]
      ? { overrides: parseSiteIconOverrides(rows[0].data), configured: true }
      : { overrides: {}, configured: false };
  });
}

export async function updateSiteIconOverrides(
  overrides: IconOverridesMap,
  actorUid: string,
): Promise<IconOverridesMap> {
  if (!isValidIconOverrides(overrides)) {
    throw new Error('The site icon overrides are invalid.');
  }
  const clean = sanitizeIconOverrides(overrides);
  const now = new Date().toISOString();
  const rows = await runDbQuery('updateSiteIconOverrides', () =>
    db
      .insert(siteIconOverrides)
      .values({
        id: SITE_ICON_OVERRIDES_ID,
        data: JSON.stringify(clean),
        updatedBy: actorUid,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: siteIconOverrides.id,
        set: {
          data: JSON.stringify(clean),
          updatedBy: actorUid,
          updatedAt: now,
        },
      })
      .returning({ data: siteIconOverrides.data }),
  );
  return rows[0] ? parseSiteIconOverrides(rows[0].data) : clean;
}

const LIBRARY_CONTENT_ID = 'default';

export async function getLibraryContent(): Promise<LibraryV2State | null> {
  return runDbQuery('getLibraryContent', async () => {
    const rows = await db
      .select({ data: libraryContent.data })
      .from(libraryContent)
      .where(eq(libraryContent.id, LIBRARY_CONTENT_ID))
      .limit(1);
    if (!rows[0]) return null;
    return sanitizeLibraryV2State(JSON.parse(rows[0].data));
  });
}

export async function updateLibraryContent(
  input: LibraryV2State,
  actorUid: string,
): Promise<LibraryV2State> {
  const clean = sanitizeLibraryV2State(input);
  const now = new Date().toISOString();

  await runDbQuery('updateLibraryContent', () =>
    db
      .insert(libraryContent)
      .values({
        id: LIBRARY_CONTENT_ID,
        data: JSON.stringify(clean),
        updatedBy: actorUid,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: libraryContent.id,
        set: {
          data: JSON.stringify(clean),
          updatedBy: actorUid,
          updatedAt: now,
        },
      }),
  );

  return clean;
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  return runDbQuery('getAdminOverviewStats', async () => {
    const [
      entryGroups,
      submissionGroups,
      sectionCounts,
      postCounts,
      imageStats,
      userCounts,
      adminCounts,
      inviteCounts,
    ] = await Promise.all([
      db
        .select({
          visibility: entries.visibility,
          count: sql<number>`count(*)::int`,
        })
        .from(entries)
        .groupBy(entries.visibility),
      db
        .select({
          status: submissions.status,
          count: sql<number>`count(*)::int`,
        })
        .from(submissions)
        .groupBy(submissions.status),
      db.select({ count: sql<number>`count(*)::int` }).from(customSections),
      db.select({ count: sql<number>`count(*)::int` }).from(sectionPosts),
      db
        .select({
          count: sql<number>`count(*)::int`,
          bytes: sql<number>`coalesce(sum(${uploadedImages.byteSize}), 0)::bigint`,
        })
        .from(uploadedImages),
      db.select({ count: sql<number>`count(*)::int` }).from(users),
      db.select({ count: sql<number>`count(*)::int` }).from(admins),
      db.select({ count: sql<number>`count(*)::int` }).from(adminInvites),
    ]);

    const entryMap = new Map(entryGroups.map((r) => [r.visibility, Number(r.count) || 0]));
    const published = entryMap.get('published') ?? 0;
    const draft = entryMap.get('draft') ?? 0;
    const archived = entryMap.get('archived') ?? 0;

    const subMap = new Map(submissionGroups.map((r) => [r.status, Number(r.count) || 0]));
    const pending = subMap.get('pending') ?? 0;
    const approved = subMap.get('approved') ?? 0;
    const rejected = subMap.get('rejected') ?? 0;

    return {
      entries: {
        total: published + draft + archived,
        published,
        draft,
        archived,
      },
      submissions: {
        total: pending + approved + rejected,
        pending,
        approved,
        rejected,
      },
      sectionsCount: Number(sectionCounts[0]?.count ?? 0),
      postsCount: Number(postCounts[0]?.count ?? 0),
      uploadedImagesCount: Number(imageStats[0]?.count ?? 0),
      uploadedImagesBytes: Number(imageStats[0]?.bytes ?? 0),
      usersCount: Number(userCounts[0]?.count ?? 0),
      adminsCount: Number(adminCounts[0]?.count ?? 0),
      invitesCount: Number(inviteCounts[0]?.count ?? 0),
    };
  });
}

const IMAGE_ID_FROM_URL_REGEX =
  /^\/api\/images\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const IMAGE_ID_IN_TEXT_REGEX =
  /\/api\/images\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi;

export async function pruneOrphanedUploadedImages(): Promise<{
  deletedCount: number;
  reclaimedBytes: number;
}> {
  return runDbQuery('pruneOrphanedUploadedImages', async () => {
    const [
      entryUrls,
      submissionUrls,
      typingNextUrls,
      postUrls,
      lineageUrls,
      postContents,
      aboutRows,
    ] = await Promise.all([
      db.select({ url: entries.imageUrl }).from(entries),
      db.select({ url: submissions.imageUrl }).from(submissions),
      db.select({ url: typingNext.imageUrl }).from(typingNext),
      db.select({ url: sectionPosts.coverImageUrl }).from(sectionPosts),
      db.select({ url: lineageAuthors.portraitUrl }).from(lineageAuthors),
      db.select({ text: sectionPosts.content }).from(sectionPosts),
      db.select({ text: siteSettings.aboutContent }).from(siteSettings),
    ]);

    const referencedIds = new Set<string>();
    for (const row of [
      ...entryUrls,
      ...submissionUrls,
      ...typingNextUrls,
      ...postUrls,
      ...lineageUrls,
    ]) {
      const match = IMAGE_ID_FROM_URL_REGEX.exec((row.url ?? '').trim());
      if (match?.[1]) {
        referencedIds.add(match[1].toLowerCase());
      }
    }

    for (const row of [...postContents, ...aboutRows]) {
      const text = row.text ?? '';
      if (!text) continue;
      IMAGE_ID_IN_TEXT_REGEX.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = IMAGE_ID_IN_TEXT_REGEX.exec(text)) !== null) {
        if (match[1]) {
          referencedIds.add(match[1].toLowerCase());
        }
      }
    }

    const cutoffIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const keepIds = [...referencedIds];

    const deleted = await db
      .delete(uploadedImages)
      .where(
        keepIds.length > 0
          ? and(
              notInArray(uploadedImages.id, keepIds),
              lt(uploadedImages.createdAt, cutoffIso),
            )
          : lt(uploadedImages.createdAt, cutoffIso),
      )
      .returning({ id: uploadedImages.id, byteSize: uploadedImages.byteSize });

    return {
      deletedCount: deleted.length,
      reclaimedBytes: deleted.reduce((sum, item) => sum + (Number(item.byteSize) || 0), 0),
    };
  });
}

function mapLineageAuthorRow(row: typeof lineageAuthors.$inferSelect): LineageAuthor {
  const eraFocus = LINEAGE_ERA_FOCUSES.includes(row.eraFocus as LineageEraFocus)
    ? (row.eraFocus as LineageEraFocus)
    : 'Process & Cosmology';
  const portraitFocal = PORTRAIT_FOCAL_POINTS.includes(row.portraitFocal as PortraitFocalPoint)
    ? (row.portraitFocal as PortraitFocalPoint)
    : 'face';
  return {
    id: row.id,
    sortOrder: Number.isFinite(row.sortOrder) ? row.sortOrder : 0,
    period: row.period,
    authorName: row.authorName,
    roleTitle: row.roleTitle,
    summary: row.summary ?? '',
    eraFocus,
    isMajorShift: Boolean(row.isMajorShift),
    portraitUrl: row.portraitUrl ? getSafeLineagePortraitSrc(row.portraitUrl) ?? '' : '',
    portraitFocal,
    principalSources: row.principalSources ?? '',
    definition: row.definition ?? '',
    foundationalConcepts: row.foundationalConcepts ?? '',
    methodology: row.methodology ?? '',
    process: row.process ?? '',
    contributionAndLimitations: row.contributionAndLimitations ?? '',
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listLineageAuthors(): Promise<LineageAuthor[]> {
  return runDbQuery('listLineageAuthors', async () => {
    let rows = await db
      .select()
      .from(lineageAuthors)
      .orderBy(asc(lineageAuthors.sortOrder), asc(lineageAuthors.createdAt))
      .limit(FIELD_LIMITS.lineageMaxAuthors);

    if (rows.length === 0) {
      const now = new Date().toISOString();
      await db
        .insert(lineageAuthors)
        .values(
          LINEAGE_SEED_AUTHORS.map((item) => ({
            id: item.id,
            sortOrder: item.sortOrder,
            period: item.period,
            authorName: item.authorName,
            roleTitle: item.roleTitle,
            summary: item.summary,
            eraFocus: item.eraFocus,
            isMajorShift: item.isMajorShift,
            portraitUrl: item.portraitUrl,
            portraitFocal: item.portraitFocal,
            principalSources: item.principalSources,
            definition: item.definition,
            foundationalConcepts: item.foundationalConcepts,
            methodology: item.methodology,
            process: item.process,
            contributionAndLimitations: item.contributionAndLimitations,
            createdBy: 'seed',
            updatedBy: 'seed',
            createdAt: now,
            updatedAt: now,
          })),
        )
        .onConflictDoNothing();

      rows = await db
        .select()
        .from(lineageAuthors)
        .orderBy(asc(lineageAuthors.sortOrder), asc(lineageAuthors.createdAt))
        .limit(FIELD_LIMITS.lineageMaxAuthors);
    }

    return rows.map(mapLineageAuthorRow);
  });
}

export async function createLineageAuthor(
  input: LineageAuthorInput,
  actorUid: string,
): Promise<LineageAuthor> {
  const clean = sanitizeLineageAuthorInput(input);
  const id = `lineage-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  return runDbQuery('createLineageAuthor', async () => {
    const maxRows = await db
      .select({ maxOrder: sql<number>`coalesce(max(${lineageAuthors.sortOrder}), -1)::int` })
      .from(lineageAuthors);
    const sortOrder = Number(maxRows[0]?.maxOrder ?? -1) + 1;

    const rows = await db
      .insert(lineageAuthors)
      .values({
        id,
        sortOrder,
        ...clean,
        createdBy: actorUid,
        updatedBy: actorUid,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return mapLineageAuthorRow(rows[0]);
  });
}

export async function updateLineageAuthor(
  authorId: string,
  input: LineageAuthorInput,
  actorUid: string,
): Promise<LineageAuthor | null> {
  const clean = sanitizeLineageAuthorInput(input);
  const now = new Date().toISOString();

  const rows = await runDbQuery('updateLineageAuthor', () =>
    db
      .update(lineageAuthors)
      .set({
        ...clean,
        updatedBy: actorUid,
        updatedAt: now,
      })
      .where(eq(lineageAuthors.id, authorId))
      .returning(),
  );
  return rows[0] ? mapLineageAuthorRow(rows[0]) : null;
}

export async function deleteLineageAuthor(authorId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteLineageAuthor', () =>
    db
      .delete(lineageAuthors)
      .where(eq(lineageAuthors.id, authorId))
      .returning({ id: lineageAuthors.id }),
  );
  return rows.length > 0;
}

export async function reorderLineageAuthors(
  orderedIds: string[],
  actorUid: string,
): Promise<LineageAuthor[]> {
  const now = new Date().toISOString();
  return runDbQuery('reorderLineageAuthors', async () => {
    await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: lineageAuthors.id })
        .from(lineageAuthors)
        .orderBy(asc(lineageAuthors.sortOrder), asc(lineageAuthors.createdAt));
      const existingSet = new Set(existing.map((r) => r.id));
      const seen = new Set<string>();
      const finalOrder: string[] = [];

      for (const id of orderedIds) {
        if (existingSet.has(id) && !seen.has(id)) {
          seen.add(id);
          finalOrder.push(id);
        }
      }
      for (const row of existing) {
        if (!seen.has(row.id)) {
          finalOrder.push(row.id);
        }
      }

      for (let i = 0; i < finalOrder.length; i += 1) {
        await tx
          .update(lineageAuthors)
          .set({ sortOrder: i, updatedBy: actorUid, updatedAt: now })
          .where(eq(lineageAuthors.id, finalOrder[i]));
      }
    });

    const rows = await db
      .select()
      .from(lineageAuthors)
      .orderBy(asc(lineageAuthors.sortOrder), asc(lineageAuthors.createdAt))
      .limit(FIELD_LIMITS.lineageMaxAuthors);
    return rows.map(mapLineageAuthorRow);
  });
}

export async function replaceLineageAuthors(
  items: LineageAuthorInput[],
  actorUid: string,
): Promise<LineageAuthor[]> {
  const now = new Date().toISOString();
  const sanitized = items.slice(0, FIELD_LIMITS.lineageMaxAuthors).map(sanitizeLineageAuthorInput);

  return runDbQuery('replaceLineageAuthors', async () => {
    await db.transaction(async (tx) => {
      await tx.delete(lineageAuthors);
      if (sanitized.length > 0) {
        await tx.insert(lineageAuthors).values(
          sanitized.map((item, idx) => ({
            id: `lineage-${crypto.randomUUID()}`,
            sortOrder: idx,
            ...item,
            createdBy: actorUid,
            updatedBy: actorUid,
            createdAt: now,
            updatedAt: now,
          })),
        );
      }
    });

    const rows = await db
      .select()
      .from(lineageAuthors)
      .orderBy(asc(lineageAuthors.sortOrder), asc(lineageAuthors.createdAt))
      .limit(FIELD_LIMITS.lineageMaxAuthors);
    return rows.map(mapLineageAuthorRow);
  });
}

export async function resetLineageAuthorsToSeed(actorUid: string): Promise<LineageAuthor[]> {
  const now = new Date().toISOString();
  return runDbQuery('resetLineageAuthorsToSeed', async () => {
    await db.transaction(async (tx) => {
      await tx.delete(lineageAuthors);
      await tx.insert(lineageAuthors).values(
        LINEAGE_SEED_AUTHORS.map((item) => ({
          id: item.id,
          sortOrder: item.sortOrder,
          period: item.period,
          authorName: item.authorName,
          roleTitle: item.roleTitle,
          summary: item.summary,
          eraFocus: item.eraFocus,
          isMajorShift: item.isMajorShift,
          portraitUrl: item.portraitUrl,
          portraitFocal: item.portraitFocal,
          principalSources: item.principalSources,
          definition: item.definition,
          foundationalConcepts: item.foundationalConcepts,
          methodology: item.methodology,
          process: item.process,
          contributionAndLimitations: item.contributionAndLimitations,
          createdBy: actorUid,
          updatedBy: actorUid,
          createdAt: now,
          updatedAt: now,
        })),
      );
    });

    const rows = await db
      .select()
      .from(lineageAuthors)
      .orderBy(asc(lineageAuthors.sortOrder), asc(lineageAuthors.createdAt))
      .limit(FIELD_LIMITS.lineageMaxAuthors);
    return rows.map(mapLineageAuthorRow);
  });
}

export interface StudioDeckRecord {
  id: string;
  title: string;
  preset: FormatPresetId;
  aspect: CarouselAspect;
  theme: CarouselThemeId;
  slideCount: number;
  deckData: CarouselDeckState;
  createdBy: string;
  createdByName: string;
  updatedBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StudioTemplateRecord {
  id: string;
  name: string;
  category: CarouselTemplateId;
  description: string;
  preset: FormatPresetId;
  theme: CarouselThemeId;
  slideData: CarouselSlideMeta;
  createdBy: string;
  createdByName: string;
  updatedBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

function toEpochMs(value: string | null | undefined): number {
  if (!value) return Date.now();
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function safeParseJsonObject(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function mapStudioDeckRow(row: typeof studioDecks.$inferSelect): StudioDeckRecord {
  const deckData = sanitizeCarouselDeck(safeParseJsonObject(row.deckData));
  return {
    id: row.id,
    title: row.title.trim() || deckData.deckTitle || 'Untitled Deck',
    preset: deckData.preset,
    aspect: deckData.aspect,
    theme: deckData.theme,
    slideCount: deckData.slides.length,
    deckData,
    createdBy: row.createdBy,
    createdByName: row.createdByName || 'Editor',
    updatedBy: row.updatedBy,
    createdAtMs: toEpochMs(row.createdAt),
    updatedAtMs: toEpochMs(row.updatedAt),
  };
}

function mapStudioTemplateRow(row: typeof studioTemplates.$inferSelect): StudioTemplateRecord {
  const parsed = safeParseJsonObject(row.slideData);
  const deck = sanitizeCarouselDeck({
    slides: [parsed],
    preset: row.preset,
    theme: row.theme,
  });
  const slideData = deck.slides[0];
  return {
    id: row.id,
    name: row.name.trim() || 'Saved Template',
    category: slideData.template,
    description: row.description ?? '',
    preset: deck.preset,
    theme: deck.theme,
    slideData,
    createdBy: row.createdBy,
    createdByName: row.createdByName || 'Editor',
    updatedBy: row.updatedBy,
    createdAtMs: toEpochMs(row.createdAt),
    updatedAtMs: toEpochMs(row.updatedAt),
  };
}

export async function listStudioDecks(): Promise<StudioDeckRecord[]> {
  const rows = await runDbQuery('listStudioDecks', () =>
    db.select().from(studioDecks).orderBy(desc(studioDecks.updatedAt)).limit(50),
  );
  return rows.map(mapStudioDeckRow);
}

export async function createStudioDeck(
  deckInput: unknown,
  titleInput: string | undefined,
  actorUid: string,
  actorName: string,
): Promise<StudioDeckRecord> {
  const sanitized = sanitizeCarouselDeck(deckInput);
  const title =
    stripControlChars(titleInput ?? sanitized.deckTitle ?? 'Untitled Deck')
      .trim()
      .slice(0, 120) || 'Untitled Deck';
  const normalizedDeck: CarouselDeckState = {
    ...sanitized,
    deckTitle: title,
  };
  const serialized = JSON.stringify(normalizedDeck);
  if (Buffer.byteLength(serialized, 'utf8') > 1_500_000) {
    throw new Error('STUDIO_PAYLOAD_TOO_LARGE');
  }
  const now = new Date().toISOString();
  const id = `deck-${crypto.randomUUID()}`;
  const cleanActorName = stripControlChars(actorName || 'Editor').trim().slice(0, 120) || 'Editor';

  const rows = await runDbQuery('createStudioDeck', () =>
    db
      .insert(studioDecks)
      .values({
        id,
        title,
        preset: normalizedDeck.preset,
        aspect: normalizedDeck.aspect,
        theme: normalizedDeck.theme,
        slideCount: normalizedDeck.slides.length,
        deckData: serialized,
        createdBy: actorUid,
        createdByName: cleanActorName,
        updatedBy: actorUid,
        createdAt: now,
        updatedAt: now,
      })
      .returning(),
  );
  return mapStudioDeckRow(rows[0]);
}

export async function updateStudioDeck(
  deckId: string,
  deckInput: unknown,
  titleInput: string | undefined,
  actorUid: string,
): Promise<StudioDeckRecord | null> {
  const sanitized = sanitizeCarouselDeck(deckInput);
  const title =
    stripControlChars(titleInput ?? sanitized.deckTitle ?? 'Untitled Deck')
      .trim()
      .slice(0, 120) || 'Untitled Deck';
  const normalizedDeck: CarouselDeckState = {
    ...sanitized,
    deckTitle: title,
  };
  const serialized = JSON.stringify(normalizedDeck);
  if (Buffer.byteLength(serialized, 'utf8') > 1_500_000) {
    throw new Error('STUDIO_PAYLOAD_TOO_LARGE');
  }
  const now = new Date().toISOString();

  const rows = await runDbQuery('updateStudioDeck', () =>
    db
      .update(studioDecks)
      .set({
        title,
        preset: normalizedDeck.preset,
        aspect: normalizedDeck.aspect,
        theme: normalizedDeck.theme,
        slideCount: normalizedDeck.slides.length,
        deckData: serialized,
        updatedBy: actorUid,
        updatedAt: now,
      })
      .where(eq(studioDecks.id, deckId))
      .returning(),
  );
  return rows[0] ? mapStudioDeckRow(rows[0]) : null;
}

export async function deleteStudioDeck(deckId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteStudioDeck', () =>
    db.delete(studioDecks).where(eq(studioDecks.id, deckId)).returning({ id: studioDecks.id }),
  );
  return rows.length > 0;
}

export async function listStudioTemplates(): Promise<StudioTemplateRecord[]> {
  const rows = await runDbQuery('listStudioTemplates', () =>
    db.select().from(studioTemplates).orderBy(desc(studioTemplates.updatedAt)).limit(50),
  );
  return rows.map(mapStudioTemplateRow);
}

export async function createStudioTemplate(
  input: {
    slide: unknown;
    name: string;
    description?: string;
    preset?: string;
    theme?: string;
  },
  actorUid: string,
  actorName: string,
): Promise<StudioTemplateRecord> {
  const cleanName = stripControlChars(input.name || '').trim().slice(0, 80);
  if (!cleanName) {
    throw new Error('STUDIO_TEMPLATE_NAME_REQUIRED');
  }
  const description = stripControlChars(input.description ?? '').trim().slice(0, 240);
  const sanitizedDeck = sanitizeCarouselDeck({
    slides: [input.slide],
    preset: input.preset,
    theme: input.theme,
  });
  const slideData = sanitizedDeck.slides[0];
  const serialized = JSON.stringify(slideData);
  if (Buffer.byteLength(serialized, 'utf8') > 1_500_000) {
    throw new Error('STUDIO_PAYLOAD_TOO_LARGE');
  }
  const now = new Date().toISOString();
  const id = `tpl-${crypto.randomUUID()}`;
  const cleanActorName = stripControlChars(actorName || 'Editor').trim().slice(0, 120) || 'Editor';

  const rows = await runDbQuery('createStudioTemplate', () =>
    db
      .insert(studioTemplates)
      .values({
        id,
        name: cleanName,
        category: slideData.template,
        description,
        preset: sanitizedDeck.preset,
        theme: sanitizedDeck.theme,
        slideData: serialized,
        createdBy: actorUid,
        createdByName: cleanActorName,
        updatedBy: actorUid,
        createdAt: now,
        updatedAt: now,
      })
      .returning(),
  );
  return mapStudioTemplateRow(rows[0]);
}

export async function deleteStudioTemplate(templateId: string): Promise<boolean> {
  const rows = await runDbQuery('deleteStudioTemplate', () =>
    db
      .delete(studioTemplates)
      .where(eq(studioTemplates.id, templateId))
      .returning({ id: studioTemplates.id }),
  );
  return rows.length > 0;
}

export async function listEditorSummaries(): Promise<EditorSummary[]> {
  const rows = await runDbQuery('listEditorSummaries', () =>
    db
      .select({
        uid: admins.uid,
        displayName: admins.displayName,
        email: admins.email,
        photoURL: admins.photoURL,
      })
      .from(admins)
      .orderBy(asc(admins.displayName))
      .limit(100),
  );
  return rows.map((row) => ({
    uid: row.uid,
    displayName:
      row.displayName?.trim() ||
      (row.email ? row.email.split('@')[0] : '') ||
      'Editor',
    photoURL: getSafeImageSrc(row.photoURL) ?? '',
    role: row.email.toLowerCase() === OWNER_EMAIL.toLowerCase() ? 'owner' : 'admin',
  }));
}

function mapVideoTranscriptRow(row: typeof videoTranscripts.$inferSelect): VideoTranscriptRecord {
  let segments: VideoTranscriptSegment[] = [];
  try {
    const parsed = JSON.parse(row.segmentsJson);
    if (Array.isArray(parsed)) {
      segments = parsed.filter(
        (seg): seg is VideoTranscriptSegment =>
          Boolean(seg && typeof seg === 'object' && typeof seg.text === 'string'),
      );
    }
  } catch {
    segments = [];
  }
  const source: VideoTranscriptRecord['source'] =
    row.source === 'generated' || row.source === 'audio' ? row.source : 'captions';
  return {
    videoKey: row.videoKey,
    videoUrl: row.videoUrl,
    title: row.title,
    source,
    language: row.language || 'en',
    segments,
    fullText: row.fullText,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getVideoTranscriptByKey(
  videoKey: string,
): Promise<VideoTranscriptRecord | null> {
  try {
    const rows = await runDbQuery('getVideoTranscriptByKey', () =>
      db
        .select()
        .from(videoTranscripts)
        .where(eq(videoTranscripts.videoKey, videoKey))
        .limit(1),
    );
    return rows[0] ? mapVideoTranscriptRow(rows[0]) : null;
  } catch (err) {
    // Graceful fallback if table hasn't been created in restricted DML DB role
    if (extractPgErrorCode(err) === '42P01') return null;
    throw err;
  }
}

export async function upsertVideoTranscript(input: {
  videoKey: string;
  videoUrl: string;
  title: string;
  source: VideoTranscriptRecord['source'];
  language: string;
  segments: VideoTranscriptSegment[];
  fullText: string;
  createdBy: string;
}): Promise<VideoTranscriptRecord> {
  const now = new Date().toISOString();
  const safeSegments = JSON.stringify(input.segments.slice(0, 1500));
  const cleanTitle = stripControlChars(input.title || '').trim().slice(0, 200);
  const cleanLang = stripControlChars(input.language || 'en').trim().slice(0, 24) || 'en';
  const fallbackRecord: VideoTranscriptRecord = {
    videoKey: input.videoKey,
    videoUrl: input.videoUrl,
    title: cleanTitle,
    source: input.source,
    language: cleanLang,
    segments: input.segments,
    fullText: input.fullText,
    createdBy: input.createdBy,
    createdAt: now,
    updatedAt: now,
  };
  try {
    const rows = await runDbQuery('upsertVideoTranscript', () =>
      db
        .insert(videoTranscripts)
        .values({
          videoKey: input.videoKey,
          videoUrl: input.videoUrl,
          title: cleanTitle,
          source: input.source,
          language: cleanLang,
          segmentsJson: safeSegments,
          fullText: input.fullText,
          createdBy: input.createdBy,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: videoTranscripts.videoKey,
          set: {
            videoUrl: input.videoUrl,
            title: cleanTitle,
            source: input.source,
            language: cleanLang,
            segmentsJson: safeSegments,
            fullText: input.fullText,
            createdBy: input.createdBy,
            updatedAt: now,
          },
        })
        .returning(),
    );
    return rows[0] ? mapVideoTranscriptRow(rows[0]) : fallbackRecord;
  } catch (err) {
    if (extractPgErrorCode(err) === '42P01') return fallbackRecord;
    throw err;
  }
}

export interface SharedTypingSessionMeta {
  id: string;
  title: string;
  subject: string;
  coreLabel: string;
  trifix: string;
  instincts: string;
  wingsOfMovement: string;
  fixationSteps: string;
  clipCount: number;
  visibility: ContentVisibility;
  createdBy: string;
  createdByName: string;
  expiresAt: string | null;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SharedTypingSessionRecord extends SharedTypingSessionMeta {
  sessionJson: string;
}

export interface CreateSharedTypingSessionInput {
  id: string;
  title: string;
  subject: string;
  coreLabel: string;
  trifix: string;
  instincts: string;
  wingsOfMovement: string;
  fixationSteps: string;
  clipCount: number;
  visibility: ContentVisibility;
  sessionJson: string;
  createdBy: string;
  createdByName: string;
  expiresAt: string | null;
}

function extractShareVisibilityFromJson(sessionJson: string | undefined): ContentVisibility | null {
  if (!sessionJson) return null;
  try {
    const parsed = JSON.parse(sessionJson) as { visibility?: unknown };
    if (parsed.visibility === 'public' || parsed.visibility === 'admin_only') {
      return parsed.visibility;
    }
  } catch {
    // ignore malformed json
  }
  return null;
}

function mapSharedSessionMeta(row: {
  id: string;
  title: string;
  subject: string;
  coreLabel: string;
  trifix: string;
  instincts: string;
  wingsOfMovement: string;
  fixationSteps: string;
  clipCount: number;
  visibility?: string;
  sessionJson?: string;
  createdBy: string;
  createdByName: string;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}): SharedTypingSessionMeta {
  const fromJson = extractShareVisibilityFromJson(row.sessionJson);
  const visibility = sanitizeContentVisibility(
    row.visibility ?? fromJson,
    'admin_only',
  );
  return {
    id: row.id,
    title: row.title || 'Untitled Session',
    subject: row.subject || '',
    coreLabel: row.coreLabel || '',
    trifix: row.trifix || '',
    instincts: row.instincts || '',
    wingsOfMovement: row.wingsOfMovement || '',
    fixationSteps: row.fixationSteps || '',
    clipCount: Number.isFinite(row.clipCount) ? row.clipCount : 0,
    visibility,
    createdBy: row.createdBy,
    createdByName: row.createdByName || 'Editor',
    expiresAt: row.expiresAt ?? null,
    createdAtMs: toEpochMs(row.createdAt),
    updatedAtMs: toEpochMs(row.updatedAt),
  };
}

export async function createSharedTypingSession(
  input: CreateSharedTypingSessionInput,
): Promise<SharedTypingSessionMeta> {
  const now = new Date().toISOString();
  const safeVisibility = sanitizeContentVisibility(input.visibility, 'admin_only');
  const valuesBase = {
    id: input.id,
    title: stripControlChars(input.title).trim().slice(0, 120) || 'Untitled Session',
    subject: stripControlChars(input.subject).trim().slice(0, 120),
    coreLabel: stripControlChars(input.coreLabel).trim().slice(0, 64),
    trifix: stripControlChars(input.trifix).trim().slice(0, 64),
    instincts: stripControlChars(input.instincts).trim().slice(0, 32),
    wingsOfMovement: stripControlChars(input.wingsOfMovement, true).trim().slice(0, 160),
    fixationSteps: stripControlChars(input.fixationSteps).trim().slice(0, 80),
    clipCount: Math.max(0, Math.min(500, Math.round(input.clipCount || 0))),
    sessionJson: input.sessionJson,
    createdBy: input.createdBy,
    createdByName:
      stripControlChars(input.createdByName || 'Editor').trim().slice(0, 120) || 'Editor',
    expiresAt: input.expiresAt,
    createdAt: now,
    updatedAt: now,
  };
  try {
    const rows = await runDbQuery('createSharedTypingSession', () =>
      db
        .insert(sharedTypingSessions)
        .values({
          ...valuesBase,
          visibility: safeVisibility,
        })
        .returning({
          id: sharedTypingSessions.id,
          title: sharedTypingSessions.title,
          subject: sharedTypingSessions.subject,
          coreLabel: sharedTypingSessions.coreLabel,
          trifix: sharedTypingSessions.trifix,
          instincts: sharedTypingSessions.instincts,
          wingsOfMovement: sharedTypingSessions.wingsOfMovement,
          fixationSteps: sharedTypingSessions.fixationSteps,
          clipCount: sharedTypingSessions.clipCount,
          visibility: sharedTypingSessions.visibility,
          createdBy: sharedTypingSessions.createdBy,
          createdByName: sharedTypingSessions.createdByName,
          expiresAt: sharedTypingSessions.expiresAt,
          createdAt: sharedTypingSessions.createdAt,
          updatedAt: sharedTypingSessions.updatedAt,
        }),
    );
    return mapSharedSessionMeta(rows[0]);
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    const rows = await runDbQuery('createSharedTypingSessionLegacy', () =>
      db
        .insert(sharedTypingSessions)
        .values(valuesBase)
        .returning({
          id: sharedTypingSessions.id,
          title: sharedTypingSessions.title,
          subject: sharedTypingSessions.subject,
          coreLabel: sharedTypingSessions.coreLabel,
          trifix: sharedTypingSessions.trifix,
          instincts: sharedTypingSessions.instincts,
          wingsOfMovement: sharedTypingSessions.wingsOfMovement,
          fixationSteps: sharedTypingSessions.fixationSteps,
          clipCount: sharedTypingSessions.clipCount,
          sessionJson: sharedTypingSessions.sessionJson,
          createdBy: sharedTypingSessions.createdBy,
          createdByName: sharedTypingSessions.createdByName,
          expiresAt: sharedTypingSessions.expiresAt,
          createdAt: sharedTypingSessions.createdAt,
          updatedAt: sharedTypingSessions.updatedAt,
        }),
    );
    return mapSharedSessionMeta(rows[0]);
  }
}

export async function listSharedTypingSessions(limit = 30): Promise<SharedTypingSessionMeta[]> {
  const safeLimit = Math.max(1, Math.min(100, Math.round(limit)));
  try {
    const rows = await runDbQuery('listSharedTypingSessions', () =>
      db
        .select({
          id: sharedTypingSessions.id,
          title: sharedTypingSessions.title,
          subject: sharedTypingSessions.subject,
          coreLabel: sharedTypingSessions.coreLabel,
          trifix: sharedTypingSessions.trifix,
          instincts: sharedTypingSessions.instincts,
          wingsOfMovement: sharedTypingSessions.wingsOfMovement,
          fixationSteps: sharedTypingSessions.fixationSteps,
          clipCount: sharedTypingSessions.clipCount,
          visibility: sharedTypingSessions.visibility,
          createdBy: sharedTypingSessions.createdBy,
          createdByName: sharedTypingSessions.createdByName,
          expiresAt: sharedTypingSessions.expiresAt,
          createdAt: sharedTypingSessions.createdAt,
          updatedAt: sharedTypingSessions.updatedAt,
        })
        .from(sharedTypingSessions)
        .orderBy(desc(sharedTypingSessions.updatedAt))
        .limit(safeLimit),
    );
    return rows.map(mapSharedSessionMeta);
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    const rows = await runDbQuery('listSharedTypingSessionsLegacy', () =>
      db
        .select({
          id: sharedTypingSessions.id,
          title: sharedTypingSessions.title,
          subject: sharedTypingSessions.subject,
          coreLabel: sharedTypingSessions.coreLabel,
          trifix: sharedTypingSessions.trifix,
          instincts: sharedTypingSessions.instincts,
          wingsOfMovement: sharedTypingSessions.wingsOfMovement,
          fixationSteps: sharedTypingSessions.fixationSteps,
          clipCount: sharedTypingSessions.clipCount,
          sessionJson: sharedTypingSessions.sessionJson,
          createdBy: sharedTypingSessions.createdBy,
          createdByName: sharedTypingSessions.createdByName,
          expiresAt: sharedTypingSessions.expiresAt,
          createdAt: sharedTypingSessions.createdAt,
          updatedAt: sharedTypingSessions.updatedAt,
        })
        .from(sharedTypingSessions)
        .orderBy(desc(sharedTypingSessions.updatedAt))
        .limit(safeLimit),
    );
    return rows.map(mapSharedSessionMeta);
  }
}

export async function getSharedTypingSessionById(
  id: string,
): Promise<SharedTypingSessionRecord | null> {
  try {
    const rows = await runDbQuery('getSharedTypingSessionById', () =>
      db
        .select()
        .from(sharedTypingSessions)
        .where(eq(sharedTypingSessions.id, id))
        .limit(1),
    );
    const row = rows[0];
    if (!row) return null;
    return {
      ...mapSharedSessionMeta(row),
      sessionJson: row.sessionJson,
    };
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    const rows = await runDbQuery('getSharedTypingSessionByIdLegacy', () =>
      db
        .select({
          id: sharedTypingSessions.id,
          title: sharedTypingSessions.title,
          subject: sharedTypingSessions.subject,
          coreLabel: sharedTypingSessions.coreLabel,
          trifix: sharedTypingSessions.trifix,
          instincts: sharedTypingSessions.instincts,
          wingsOfMovement: sharedTypingSessions.wingsOfMovement,
          fixationSteps: sharedTypingSessions.fixationSteps,
          clipCount: sharedTypingSessions.clipCount,
          sessionJson: sharedTypingSessions.sessionJson,
          createdBy: sharedTypingSessions.createdBy,
          createdByName: sharedTypingSessions.createdByName,
          expiresAt: sharedTypingSessions.expiresAt,
          createdAt: sharedTypingSessions.createdAt,
          updatedAt: sharedTypingSessions.updatedAt,
        })
        .from(sharedTypingSessions)
        .where(eq(sharedTypingSessions.id, id))
        .limit(1),
    );
    const row = rows[0];
    if (!row) return null;
    return {
      ...mapSharedSessionMeta(row),
      sessionJson: row.sessionJson,
    };
  }
}

export async function setSharedTypingSessionVisibility(
  id: string,
  visibility: ContentVisibility,
): Promise<SharedTypingSessionMeta | null> {
  const safeVisibility = sanitizeContentVisibility(visibility, 'admin_only');
  const existing = await getSharedTypingSessionById(id);
  if (!existing) return null;
  let updatedJson = existing.sessionJson;
  try {
    const parsed = JSON.parse(existing.sessionJson) as Record<string, unknown>;
    parsed.visibility = safeVisibility;
    updatedJson = JSON.stringify(parsed);
  } catch {
    // keep raw sessionJson if unparseable
  }
  const now = new Date().toISOString();
  try {
    const rows = await runDbQuery('setSharedTypingSessionVisibility', () =>
      db
        .update(sharedTypingSessions)
        .set({
          visibility: safeVisibility,
          sessionJson: updatedJson,
          updatedAt: now,
        })
        .where(eq(sharedTypingSessions.id, id))
        .returning({
          id: sharedTypingSessions.id,
          title: sharedTypingSessions.title,
          subject: sharedTypingSessions.subject,
          coreLabel: sharedTypingSessions.coreLabel,
          trifix: sharedTypingSessions.trifix,
          instincts: sharedTypingSessions.instincts,
          wingsOfMovement: sharedTypingSessions.wingsOfMovement,
          fixationSteps: sharedTypingSessions.fixationSteps,
          clipCount: sharedTypingSessions.clipCount,
          visibility: sharedTypingSessions.visibility,
          createdBy: sharedTypingSessions.createdBy,
          createdByName: sharedTypingSessions.createdByName,
          expiresAt: sharedTypingSessions.expiresAt,
          createdAt: sharedTypingSessions.createdAt,
          updatedAt: sharedTypingSessions.updatedAt,
        }),
    );
    return rows[0] ? mapSharedSessionMeta(rows[0]) : null;
  } catch (error) {
    if (!isUndefinedColumnError(error)) throw error;
    const rows = await runDbQuery('setSharedTypingSessionVisibilityLegacy', () =>
      db
        .update(sharedTypingSessions)
        .set({
          sessionJson: updatedJson,
          updatedAt: now,
        })
        .where(eq(sharedTypingSessions.id, id))
        .returning({
          id: sharedTypingSessions.id,
          title: sharedTypingSessions.title,
          subject: sharedTypingSessions.subject,
          coreLabel: sharedTypingSessions.coreLabel,
          trifix: sharedTypingSessions.trifix,
          instincts: sharedTypingSessions.instincts,
          wingsOfMovement: sharedTypingSessions.wingsOfMovement,
          fixationSteps: sharedTypingSessions.fixationSteps,
          clipCount: sharedTypingSessions.clipCount,
          sessionJson: sharedTypingSessions.sessionJson,
          createdBy: sharedTypingSessions.createdBy,
          createdByName: sharedTypingSessions.createdByName,
          expiresAt: sharedTypingSessions.expiresAt,
          createdAt: sharedTypingSessions.createdAt,
          updatedAt: sharedTypingSessions.updatedAt,
        }),
    );
    return rows[0] ? mapSharedSessionMeta(rows[0]) : null;
  }
}

export async function deleteSharedTypingSession(id: string): Promise<boolean> {
  const rows = await runDbQuery('deleteSharedTypingSession', () =>
    db
      .delete(sharedTypingSessions)
      .where(eq(sharedTypingSessions.id, id))
      .returning({ id: sharedTypingSessions.id }),
  );
  return rows.length > 0;
}



