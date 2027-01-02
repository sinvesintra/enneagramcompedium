import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import {
  DbQueryError,
  addAdminInvite,
  batchDeleteEntries,
  batchSetEntryVisibility,
  createCustomSection,
  createEntry,
  createLineageAuthor,
  createSectionPost,
  createSharedTypingSession,
  createStudioDeck,
  createStudioTemplate,
  createSubmission,
  createTypingNext,
  createUploadedImage,
  createWritingSubmission,
  deleteCustomSection,
  deleteEntry,
  deleteEntryVideoNote,
  deleteLineageAuthor,
  deleteSectionPost,
  deleteSharedTypingSession,
  deleteStudioDeck,
  deleteStudioTemplate,
  deleteSubmission,
  deleteTypingNext,
  deleteWritingSubmission,
  getAdminOverviewStats,
  getCustomSectionById,
  getEntryById,
  getSectionPostById,
  getSharedTypingSessionById,
  getSiteIconOverrides,
  getSiteSettings,
  getTypingNextById,
  getUploadedImageById,
  getVideoTranscriptByKey,
  grantAdminByUid,
  importEntriesBackup,
  listAdminInvites,
  listAdmins,
  listCustomSections,
  listEditorSummaries,
  listEntries,
  listFeaturedWritingSubmissions,
  listLineageAuthors,
  listRegisteredUsers,
  listSectionPosts,
  listSharedTypingSessions,
  listStudioDecks,
  listStudioTemplates,
  listSubmissions,
  listTypingNext,
  listWritingSubmissions,
  pruneOrphanedUploadedImages,
  removeAdminInvite,
  reorderLineageAuthors,
  replaceLineageAuthors,
  resetLineageAuthorsToSeed,
  revokeAdmin,
  setEntryVisibility,
  updateCustomSection,
  updateEntry,
  updateLibraryContent,
  updateLineageAuthor,
  updateSectionPost,
  updateSiteSettings,
  updateSiteIconOverrides,
  updateStudioDeck,
  updateSubmissionStatus,
  updateTypingNext,
  updateWritingSubmissionStatus,
  getLibraryContent,
  getPublicVideoTranscriptAccess,
  setEntryVideoVisibility,
  setSharedTypingSessionVisibility,
  setVideoNoteVisibility,
  upsertEntryVideoNote,
  upsertUserProfile,
  upsertVideoTranscript,
} from '../db/repository.js';
import {
  buildFullTranscriptText,
  fetchYouTubeVideoTitle,
  generateTranscriptForVideoUrl,
  isTranscriptGenerationAvailable,
  transcribeUploadedAudioBase64,
  tryFetchExistingCaptions,
} from './videoTranscript.js';
import {
  WRITING_SUBMISSION_LIMITS,
  WRITING_SUBMISSION_STATUSES,
  sanitizeWritingSubmission,
  validateWritingSubmission,
  type WritingSubmissionStatus,
} from '../lib/featuredSubmissionsStore.js';
import { sanitizeLibraryV2State } from '../lib/libraryStore.js';
import { isValidIconOverrides } from '../lib/iconSchema.js';
import {
  CONTENT_VISIBILITIES,
  EMAIL_REGEX,
  FIELD_LIMITS,
  ID_REGEX,
  MAX_UPLOAD_IMAGE_BYTES,
  VISIBILITIES,
  extractYouTubeId,
  getVideoKey,
  sanitizeContentVisibility,
  isVerificationStatus,
  parseSafeHttpUrl,
  parseSafeUploadedImagePath,
  sanitizeLineageAuthorInput,
  sanitizeSiteSettingsInput,
  validateEntryInput,
  validateLineageAuthorInput,
  validateSectionInput,
  validateSectionPostInput,
  validateSiteSettingsInput,
  validateSubmissionInput,
  validateTypingNextInput,
  validateVideoNoteFileInput,
} from '../lib/validation.js';
import {
  type AuthenticatedRequest,
  isVerifiedOwner,
  optionalAuth,
  requireAuth,
  requireEditor,
  requireOwner,
  resolveUserRoles,
} from '../middleware/auth.js';
import type {
  ContentVisibility,
  CustomSectionInput,
  EnneagramEntry,
  EnneagramEntryInput,
  EntrySubmissionInput,
  EntryVisibility,
  LayoutMode,
  LineageAuthorInput,
  SectionPostInput,
  SiteSettingsInput,
  SortMode,
  SubmissionStatus,
  TypingNextInput,
  VideoNoteFileInput,
} from '../types/enneagram.js';
import {
  getDatabaseConnectionSummary,
  getServerOwnerEmail,
  isDatabaseConfigured,
  isOriginAllowed,
  validateServerEnv,
} from './env.js';
import { isTransientPgError, pool } from '../db/index.js';
import { ensureDatabaseSchema } from '../db/ensureSchema.js';
import { isAiStudioOrLocalHostname } from '../lib/seoRoutes.js';
import {
  buildDynamicSitemapXml,
  buildRobotsTxt,
  extractRequestHostname,
  extractRequestProtocol,
  getServerCanonicalOrigin,
} from './seoHtml.js';

const EMAIL_HASH_REGEX = /^[a-f0-9]{64}$/;
const SUBMISSION_STATUSES: readonly SubmissionStatus[] = ['pending', 'approved', 'rejected'];
const UPLOADED_IMAGE_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= FIELD_LIMITS.idMax && ID_REGEX.test(id);
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function parseSiteSettingsBody(body: unknown): Partial<SiteSettingsInput> {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return {
    siteTitle: asString(b.siteTitle),
    editionLabel: asString(b.editionLabel),
    editionBanner: asString(b.editionBanner),
    announcementEnabled: Boolean(b.announcementEnabled),
    announcementText: asString(b.announcementText),
    defaultSort: asString(b.defaultSort) as SortMode,
    defaultLayout: asString(b.defaultLayout) as LayoutMode,
    defaultGroupByCore: typeof b.defaultGroupByCore === 'boolean' ? b.defaultGroupByCore : undefined,
    defaultVisibility: asString(b.defaultVisibility) as EntryVisibility,
    showFeaturedSpotlight:
      typeof b.showFeaturedSpotlight === 'boolean' ? b.showFeaturedSpotlight : undefined,
    featuredEntryId: asString(b.featuredEntryId),
    showTypingNext: typeof b.showTypingNext === 'boolean' ? b.showTypingNext : undefined,
    allowPublicCardDownload:
      typeof b.allowPublicCardDownload === 'boolean' ? b.allowPublicCardDownload : undefined,
    submissionsOpen: typeof b.submissionsOpen === 'boolean' ? b.submissionsOpen : undefined,
    requireAuthForSubmissions:
      typeof b.requireAuthForSubmissions === 'boolean' ? b.requireAuthForSubmissions : undefined,
    allowPublicImageUploads:
      typeof b.allowPublicImageUploads === 'boolean' ? b.allowPublicImageUploads : undefined,
    aboutAlignment: asString(b.aboutAlignment) as SiteSettingsInput['aboutAlignment'],
    aboutTitle: asString(b.aboutTitle),
    aboutSubtitle: asString(b.aboutSubtitle),
    aboutContent: asString(b.aboutContent),
  };
}

function parseEntryBody(body: unknown): EnneagramEntryInput {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return {
    name: asString(b.name),
    subtitle: asString(b.subtitle),
    category: asString(b.category) as EnneagramEntryInput['category'],
    imageUrl: asString(b.imageUrl),
    core: asString(b.core) as EnneagramEntryInput['core'],
    wing: asString(b.wing) as EnneagramEntryInput['wing'],
    trifix: asString(b.trifix),
    trifixWings: asString(b.trifixWings),
    instincts: asString(b.instincts) as EnneagramEntryInput['instincts'],
    expandedInstincts: asString(b.expandedInstincts),
    wingsOfMovement: asString(b.wingsOfMovement),
    fixationSteps: asString(b.fixationSteps),
    typingVideoUrl: asString(b.typingVideoUrl),
    videoTimestamps: Array.isArray(b.videoTimestamps)
      ? (b.videoTimestamps as EnneagramEntryInput['videoTimestamps'])
      : [],
    videoVisibility:
      b.videoVisibility === 'public' || b.videoVisibility === 'admin_only'
        ? (b.videoVisibility as ContentVisibility)
        : undefined,
    coreEvidence: asString(b.coreEvidence),
    trifixEvidence: asString(b.trifixEvidence),
    subtypeNotes: asString(b.subtypeNotes),
    sourceCredit: asString(b.sourceCredit),
    notes: asString(b.notes),
    visibility: asString(b.visibility) as EnneagramEntryInput['visibility'],
    verificationStatus: isVerificationStatus(asString(b.verificationStatus).trim())
      ? (asString(b.verificationStatus).trim() as EnneagramEntryInput['verificationStatus'])
      : '',
  };
}

function parseVideoNoteBody(body: unknown): VideoNoteFileInput {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return {
    videoUrl: asString(b.videoUrl),
    title: asString(b.title),
    triadSummary: asString(b.triadSummary),
    notes: asString(b.notes),
    timestamps: Array.isArray(b.timestamps)
      ? (b.timestamps as VideoNoteFileInput['timestamps'])
      : [],
    visibility:
      b.visibility === 'public' || b.visibility === 'admin_only'
        ? (b.visibility as ContentVisibility)
        : undefined,
  };
}

function redactEntryForPublic(entry: EnneagramEntry): EnneagramEntry {
  const allNotes = entry.videoNotes ?? [];
  const publicNotes = allNotes.filter((n) => (n.visibility ?? 'public') === 'public');
  const hadRestrictedNote = publicNotes.length < allNotes.length;
  const isPrimaryRestricted = (entry.videoVisibility ?? 'public') === 'admin_only';
  const hadPrimaryUrl = Boolean(entry.typingVideoUrl && entry.typingVideoUrl.trim());
  const videoRestricted = (isPrimaryRestricted && hadPrimaryUrl) || hadRestrictedNote;
  return {
    ...entry,
    typingVideoUrl: isPrimaryRestricted ? '' : entry.typingVideoUrl,
    videoTimestamps: isPrimaryRestricted ? [] : entry.videoTimestamps,
    videoVisibility: isPrimaryRestricted ? 'admin_only' : (entry.videoVisibility ?? 'public'),
    videoNotes: publicNotes,
    ...(videoRestricted ? { videoRestricted: true } : {}),
  };
}

function parseSubmissionBody(body: unknown): EntrySubmissionInput {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return {
    name: asString(b.name),
    subtitle: asString(b.subtitle),
    category: asString(b.category) as EntrySubmissionInput['category'],
    imageUrl: asString(b.imageUrl),
    core: asString(b.core) as EntrySubmissionInput['core'],
    wing: asString(b.wing) as EntrySubmissionInput['wing'],
    trifix: asString(b.trifix),
    trifixWings: asString(b.trifixWings),
    instincts: asString(b.instincts) as EntrySubmissionInput['instincts'],
    expandedInstincts: asString(b.expandedInstincts),
    wingsOfMovement: asString(b.wingsOfMovement),
    fixationSteps: asString(b.fixationSteps),
    typingVideoUrl: asString(b.typingVideoUrl),
    subtypeNotes: asString(b.subtypeNotes),
    sourceCredit: asString(b.sourceCredit),
    notes: asString(b.notes),
    submitterNote: asString(b.submitterNote),
  };
}

function parseTypingNextBody(body: unknown): TypingNextInput {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return {
    name: asString(b.name),
    imageUrl: asString(b.imageUrl),
  };
}

function parseCustomSectionBody(body: unknown): CustomSectionInput {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const sortOrderRaw = b.sortOrder;
  const sortOrder =
    typeof sortOrderRaw === 'number' && Number.isFinite(sortOrderRaw)
      ? Math.trunc(sortOrderRaw)
      : undefined;
  return {
    title: asString(b.title),
    description: asString(b.description),
    ...(sortOrder !== undefined ? { sortOrder } : {}),
  };
}

function parseSectionPostBody(body: unknown): SectionPostInput {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return {
    title: asString(b.title),
    subtitle: asString(b.subtitle),
    coverImageUrl: asString(b.coverImageUrl),
    content: asString(b.content),
    authorName: asString(b.authorName),
    tags: asString(b.tags),
    visibility: asString(b.visibility) as SectionPostInput['visibility'],
  };
}

function parseLineageAuthorBody(body: unknown): Partial<LineageAuthorInput> {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return {
    period: asString(b.period),
    authorName: asString(b.authorName),
    roleTitle: asString(b.roleTitle),
    summary: asString(b.summary),
    eraFocus: asString(b.eraFocus) as LineageAuthorInput['eraFocus'],
    isMajorShift: Boolean(b.isMajorShift),
    portraitUrl: asString(b.portraitUrl),
    portraitFocal: asString(b.portraitFocal) as LineageAuthorInput['portraitFocal'],
    principalSources: asString(b.principalSources),
    definition: asString(b.definition),
    foundationalConcepts: asString(b.foundationalConcepts),
    methodology: asString(b.methodology),
    process: asString(b.process),
    contributionAndLimitations: asString(b.contributionAndLimitations),
  };
}

function isPrivateOrDisallowedIp(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().replace(/^\[|\]$/g, '');
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) {
      return isPrivateOrDisallowedIp(mapped);
    }
  }
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true;
    if (/^fe[89ab]/.test(ip)) return true;
    if (ip.startsWith('ff')) return true;
    return false;
  }
  return true;
}

async function validatePublicImageUrl(rawUrl: string): Promise<string | null> {
  const safeUrl = parseSafeHttpUrl(rawUrl, { blockPrivateImageHosts: true });
  if (!safeUrl) return null;
  const parsed = new URL(safeUrl);
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) {
    return isPrivateOrDisallowedIp(host) ? null : safeUrl;
  }
  try {
    const records = await dns.lookup(host, { all: true, verbatim: true });
    if (records.length === 0) return null;
    if (records.some((r) => isPrivateOrDisallowedIp(r.address))) return null;
    return safeUrl;
  } catch {
    return null;
  }
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);
const GENERIC_BINARY_MIME_TYPES = new Set(['', 'application/octet-stream', 'binary/octet-stream']);
const MAX_PORTRAIT_BYTES = 5 * 1024 * 1024;
const PORTRAIT_CACHE_MAX_ENTRIES = 120;
const PORTRAIT_CACHE_MAX_BYTES = 25 * 1024 * 1024;
const PORTRAIT_CACHE_TTL_MS = 15 * 60 * 1000;
const PORTRAIT_ERROR_COOLDOWN_MS = 10 * 1000;

const PORTRAIT_USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'EnneagramDatabase/1.0 (PortraitFetcher)',
] as const;

interface CachedPortrait {
  buffer: Buffer;
  contentType: string;
  expiresAt: number;
}

const portraitCache = new Map<string, CachedPortrait>();
const portraitFailCooldown = new Map<string, number>();
let portraitCacheBytes = 0;

function evictPortraitCacheIfNeeded(incomingBytes: number): void {
  const now = Date.now();
  for (const [key, entry] of portraitCache) {
    if (entry.expiresAt <= now) {
      portraitCacheBytes -= entry.buffer.byteLength;
      portraitCache.delete(key);
    }
  }
  while (
    portraitCache.size > 0 &&
    (portraitCache.size >= PORTRAIT_CACHE_MAX_ENTRIES ||
      portraitCacheBytes + incomingBytes > PORTRAIT_CACHE_MAX_BYTES)
  ) {
    const oldestKey = portraitCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldest = portraitCache.get(oldestKey);
    if (oldest) portraitCacheBytes -= oldest.buffer.byteLength;
    portraitCache.delete(oldestKey);
  }
}

function sniffRasterImageMime(buffer: Buffer): string | null {
  if (buffer.byteLength < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return 'image/gif';
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (brand === 'avif' || brand === 'avis') {
      return 'image/avif';
    }
  }
  return null;
}

async function fetchSinglePortraitAttempt(
  initialUrl: string,
  userAgent: string,
): Promise<{ result: { buffer: Buffer; contentType: string } | null; retryable: boolean }> {
  try {
    let currentUrl: string | null = await validatePublicImageUrl(initialUrl);
    for (let hop = 0; hop <= 4 && currentUrl; hop += 1) {
      const response = await fetch(currentUrl, {
        redirect: 'manual',
        signal: AbortSignal.timeout(9000),
        headers: {
          Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.5',
          'User-Agent': userAgent,
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) return { result: null, retryable: false };
        const nextRaw = new URL(location, currentUrl).toString();
        currentUrl = await validatePublicImageUrl(nextRaw);
        continue;
      }
      if (!response.ok) {
        const retryable =
          response.status === 403 ||
          response.status === 408 ||
          response.status === 429 ||
          response.status >= 500;
        return { result: null, retryable };
      }
      const rawType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
      const isAllowedHeader = ALLOWED_IMAGE_MIME_TYPES.has(rawType);
      const isGenericHeader = GENERIC_BINARY_MIME_TYPES.has(rawType);
      if (!isAllowedHeader && !isGenericHeader) {
        return { result: null, retryable: false };
      }
      const contentLength = Number(response.headers.get('content-length') ?? 0);
      if (contentLength > MAX_PORTRAIT_BYTES) return { result: null, retryable: false };
      if (!response.body) return { result: null, retryable: true };

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > MAX_PORTRAIT_BYTES) {
            await reader.cancel().catch(() => undefined);
            return { result: null, retryable: false };
          }
          chunks.push(value);
        }
      }
      const buffer = Buffer.concat(chunks);
      if (buffer.byteLength === 0) return { result: null, retryable: true };

      const sniffed = sniffRasterImageMime(buffer);
      if (isGenericHeader) {
        if (!sniffed) return { result: null, retryable: false };
        return { result: { buffer, contentType: sniffed }, retryable: false };
      }
      const contentType = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
      return { result: { buffer, contentType: sniffed ?? contentType }, retryable: false };
    }
    return { result: null, retryable: false };
  } catch {
    return { result: null, retryable: true };
  }
}

async function fetchValidatedPortraitImage(
  initialUrl: string,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const now = Date.now();
  const cached = portraitCache.get(initialUrl);
  if (cached && cached.expiresAt > now) {
    portraitCache.delete(initialUrl);
    portraitCache.set(initialUrl, cached);
    return { buffer: cached.buffer, contentType: cached.contentType };
  }
  if (cached) {
    portraitCacheBytes -= cached.buffer.byteLength;
    portraitCache.delete(initialUrl);
  }

  const cooldownUntil = portraitFailCooldown.get(initialUrl);
  if (cooldownUntil && cooldownUntil > now) {
    return null;
  }

  for (let attempt = 0; attempt < PORTRAIT_USER_AGENTS.length; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    const { result, retryable } = await fetchSinglePortraitAttempt(
      initialUrl,
      PORTRAIT_USER_AGENTS[attempt],
    );
    if (result) {
      portraitFailCooldown.delete(initialUrl);
      evictPortraitCacheIfNeeded(result.buffer.byteLength);
      if (result.buffer.byteLength <= PORTRAIT_CACHE_MAX_BYTES) {
        portraitCache.set(initialUrl, {
          buffer: result.buffer,
          contentType: result.contentType,
          expiresAt: Date.now() + PORTRAIT_CACHE_TTL_MS,
        });
        portraitCacheBytes += result.buffer.byteLength;
      }
      return result;
    }
    if (!retryable) break;
  }

  if (portraitFailCooldown.size > 500) {
    portraitFailCooldown.clear();
  }
  portraitFailCooldown.set(initialUrl, Date.now() + PORTRAIT_ERROR_COOLDOWN_MS);
  return null;
}

async function resolveStoredOrRemotePortrait(
  imageUrl: string,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const localPath = parseSafeUploadedImagePath(imageUrl);
  if (localPath) {
    const imageId = localPath.slice('/api/images/'.length);
    const cacheKey = `uploaded:${imageId}`;
    const now = Date.now();
    const cached = portraitCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      portraitCache.delete(cacheKey);
      portraitCache.set(cacheKey, cached);
      return { buffer: cached.buffer, contentType: cached.contentType };
    }
    const stored = await getUploadedImageById(imageId);
    if (!stored) return null;
    const verifiedMime = sniffRasterImageMime(stored.buffer) ?? stored.mimeType;
    evictPortraitCacheIfNeeded(stored.buffer.byteLength);
    if (stored.buffer.byteLength <= PORTRAIT_CACHE_MAX_BYTES) {
      portraitCache.set(cacheKey, {
        buffer: stored.buffer,
        contentType: verifiedMime,
        expiresAt: now + PORTRAIT_CACHE_TTL_MS,
      });
      portraitCacheBytes += stored.buffer.byteLength;
    }
    return { buffer: stored.buffer, contentType: verifiedMime };
  }
  return fetchValidatedPortraitImage(imageUrl);
}

function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  const buckets = new Map<string, number[]>();
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, timestamps] of buckets) {
      const kept = timestamps.filter((ts) => ts > cutoff);
      if (kept.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, kept);
      }
    }
  }, options.windowMs);
  cleanupTimer.unref?.();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const existing = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);
    if (existing.length >= options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing[0] + options.windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: options.message });
      return;
    }
    existing.push(now);
    buckets.set(key, existing);
    next();
  };
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.set('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
    res.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  // 301 canonical host/protocol redirect in production (never redirects AI Studio previews or localhost)
  app.use((req, res, next) => {
    if (process.env.DISABLE_CANONICAL_REDIRECT === 'true') {
      next();
      return;
    }
    const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
    if (!isProd || (req.method !== 'GET' && req.method !== 'HEAD')) {
      next();
      return;
    }
    if (
      req.path.startsWith('/api/') ||
      req.path === '/api' ||
      req.path.startsWith('/__/auth/') ||
      /\.(js|css|mjs|map|png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf|eot|glb|gltf|json|txt|xml)$/i.test(
        req.path,
      )
    ) {
      next();
      return;
    }

    const canonicalOrigin = getServerCanonicalOrigin();
    const reqHostname = extractRequestHostname(req);
    if (!reqHostname || isAiStudioOrLocalHostname(reqHostname)) {
      next();
      return;
    }

    try {
      const canonicalUrl = new URL(canonicalOrigin);
      const canonicalHost = canonicalUrl.hostname.toLowerCase();
      const canonicalProto = canonicalUrl.protocol.replace(/:$/, '').toLowerCase();
      const reqProto = extractRequestProtocol(req);
      const stripWww = (h: string) => (h.startsWith('www.') ? h.slice(4) : h);
      const isSameDomainSibling = stripWww(reqHostname) === stripWww(canonicalHost);
      const explicitCanonical = Boolean(process.env.CANONICAL_ORIGIN?.trim());
      const hostMismatch = explicitCanonical
        ? reqHostname !== canonicalHost
        : !isSameDomainSibling;
      if (hostMismatch || (canonicalProto === 'https' && reqProto !== 'https')) {
        res.redirect(301, `${canonicalOrigin}${req.originalUrl || '/'}`);
        return;
      }
    } catch {
      // Ignore invalid origin
    }
    next();
  });

  const handleRobotsTxt = (_req: Request, res: Response) => {
    const canonicalOrigin = getServerCanonicalOrigin();
    res.set('Content-Type', 'text/plain; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.status(200).send(buildRobotsTxt(canonicalOrigin));
  };

  const handleSitemapXml = async (_req: Request, res: Response) => {
    try {
      if (isDatabaseConfigured()) {
        await ensureDatabaseSchema().catch(() => undefined);
      }
      const canonicalOrigin = getServerCanonicalOrigin();
      const xml = await buildDynamicSitemapXml(canonicalOrigin);
      res.set('Content-Type', 'application/xml; charset=utf-8');
      res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.status(200).send(xml);
    } catch (error) {
      console.error('[SITEMAP ERROR]:', error);
      const canonicalOrigin = getServerCanonicalOrigin();
      res.set('Content-Type', 'application/xml; charset=utf-8');
      res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${canonicalOrigin}/</loc></url>\n</urlset>\n`);
    }
  };

  app.get(['/robots.txt', '/api/robots'], handleRobotsTxt);
  app.get(['/sitemap.xml', '/api/sitemap'], handleSitemapXml);
  app.get('/api/index', (req, res, next) => {
    if (req.query.__route === 'robots') {
      handleRobotsTxt(req, res);
      return;
    }
    if (req.query.__route === 'sitemap') {
      void handleSitemapXml(req, res);
      return;
    }
    next();
  });

  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
    const requestHost = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;

    if (origin) {
      if (isOriginAllowed(origin, requestHost)) {
        res.set('Access-Control-Allow-Origin', origin);
        res.set('Vary', 'Origin');
        res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.set('Access-Control-Max-Age', '86400');
      } else if (req.method === 'OPTIONS') {
        res.status(403).json({ error: 'Origin not allowed' });
        return;
      }
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const defaultJsonParser = express.json({ limit: '150kb' });
  const writingSubmissionsJsonParser = express.json({ limit: '1mb' });
  const libraryContentJsonParser = express.json({ limit: '1mb' });
  const iconOverridesJsonParser = express.json({ limit: '1mb' });
  const studioJsonParser = express.json({ limit: '2mb' });
  const audioTranscriptJsonParser = express.json({ limit: '24mb' });
  app.use((req, res, next) => {
    const normalizedPath = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path;
    if (
      normalizedPath === '/api/admin/entries/import' ||
      normalizedPath === '/api/admin/library-content' ||
      normalizedPath === '/api/admin/icons' ||
      normalizedPath === '/api/writing-submissions' ||
      normalizedPath === '/api/video-transcript/transcribe-audio' ||
      normalizedPath === '/api/studio/decks' ||
      normalizedPath.startsWith('/api/studio/decks/') ||
      normalizedPath === '/api/studio/templates' ||
      normalizedPath.startsWith('/api/studio/templates/')
    ) {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  const generalApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 180,
    message: 'Too many requests. Please slow down and try again.',
  });
  const portraitLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 600,
    message: 'Too many portrait requests. Please wait a moment and try again.',
  });
  const submissionLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Too many typing requests submitted. Please wait a few minutes before sending another.',
  });
  const writingSubmissionLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Too many writing submissions sent. Please wait a few minutes before sending another.',
  });
  const adminWriteLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 30,
    message: 'Too many admin changes. Please wait a moment and try again.',
  });
  const publicUploadLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 12,
    message: 'Too many images uploaded. Please wait a few minutes and try again.',
  });
  const adminUploadLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 60,
    message: 'Too many image uploads. Please slow down and try again.',
  });

  function isPortraitRoute(reqPath: string, method: string): boolean {
    return (
      (method === 'GET' || method === 'HEAD') &&
      (/^\/(entries|typing-next|posts)\/[^/]+\/portrait$/.test(reqPath) ||
        /^\/images\/[^/]+$/.test(reqPath))
    );
  }

  app.use('/api', (req, res, next) => {
    if (!isPortraitRoute(req.path, req.method)) {
      res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
    }
    next();
  });

  app.use('/api', (req, res, next) => {
    if (isPortraitRoute(req.path, req.method)) {
      portraitLimiter(req, res, next);
      return;
    }
    generalApiLimiter(req, res, next);
  });

  app.use(['/api/admin', '/api/studio'], (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      adminWriteLimiter(req, res, next);
      return;
    }
    next();
  });

  app.get('/api/health', async (_req: Request, res: Response) => {
    const envStatus = validateServerEnv();
    let dbPingOk = false;
    let dbErrorCode: string | null = null;
    let dbTablesOk = false;
    let dbTableErrorCode: string | null = null;
    if (envStatus.databaseConfigured) {
      try {
        await pool.query('SELECT 1');
        dbPingOk = true;
        try {
          await ensureDatabaseSchema();
          await pool.query('SELECT 1 FROM site_settings LIMIT 1');
          dbTablesOk = true;
        } catch (tableErr) {
          const pgTableErr = tableErr as { code?: unknown; name?: unknown };
          dbTableErrorCode =
            typeof pgTableErr?.code === 'string' && pgTableErr.code
              ? pgTableErr.code
              : typeof pgTableErr?.name === 'string' && pgTableErr.name
                ? pgTableErr.name
                : 'unknown';
        }
      } catch (err) {
        const pgErr = err as { code?: unknown; name?: unknown };
        dbErrorCode =
          typeof pgErr?.code === 'string' && pgErr.code
            ? pgErr.code
            : typeof pgErr?.name === 'string' && pgErr.name
              ? pgErr.name
              : 'unknown';
      }
    }
    const allOk = envStatus.ok && dbPingOk && dbTablesOk;
    const dbSummary = getDatabaseConnectionSummary();
    res.status(allOk ? 200 : 503).json({
      ok: allOk,
      databaseConfigured: envStatus.databaseConfigured,
      databaseConnected: dbPingOk,
      databaseTablesReady: dbTablesOk,
      ...(dbSummary.envKey ? { dbEnvKey: dbSummary.envKey } : {}),
      ...(dbErrorCode ? { dbErrorCode } : {}),
      ...(dbTableErrorCode ? { dbTableErrorCode } : {}),
      firebaseConfigured: Boolean(envStatus.firebaseProjectId),
      vercelEnv: process.env.VERCEL_ENV ?? null,
    });
  });

  app.use('/api', async (req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/health') {
      next();
      return;
    }
    if (!isDatabaseConfigured()) {
      res.status(503).json({
        error: 'Database is not configured for this deployment.',
        code: 'db_not_configured',
      });
      return;
    }
    try {
      await ensureDatabaseSchema();
      next();
    } catch (error) {
      next(error);
    }
  });

  // Uploaded portrait images (stored in PostgreSQL)
  app.post(
    '/api/images',
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const roles = await resolveUserRoles(req.authUser);
        if (roles.isOwner || roles.isAdmin) {
          adminUploadLimiter(req, res, next);
          return;
        }
        const settings = await getSiteSettings();
        if (
          !settings.allowPublicImageUploads &&
          (!req.authUser || !req.authUser.emailVerified)
        ) {
          res.status(401).json({ error: 'Please sign in with Google before uploading images.' });
          return;
        }
        publicUploadLimiter(req, res, next);
      } catch (error) {
        next(error);
      }
    },
    express.raw({ type: () => true, limit: MAX_UPLOAD_IMAGE_BYTES }),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!Buffer.isBuffer(req.body) || req.body.byteLength === 0) {
          res.status(400).json({ error: 'Select an image file to upload.' });
          return;
        }
        const detectedMime = sniffRasterImageMime(req.body);
        if (!detectedMime || !ALLOWED_IMAGE_MIME_TYPES.has(detectedMime)) {
          res.status(400).json({ error: 'Only PNG, JPEG, WebP, GIF, or AVIF images are allowed.' });
          return;
        }
        const saved = await createUploadedImage({
          mimeType: detectedMime,
          buffer: req.body,
          createdBy: req.authUser?.uid ?? 'public',
        });
        res.status(201).json(saved);
      } catch (error) {
        next(error);
      }
    },
  );

  app.get('/api/images/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (typeof id !== 'string' || !UPLOADED_IMAGE_UUID_REGEX.test(id)) {
        res.status(400).json({ error: 'Invalid image ID' });
        return;
      }
      const image = await resolveStoredOrRemotePortrait(`/api/images/${id}`);
      if (!image) {
        res.status(404).json({ error: 'Image not found' });
        return;
      }
      res.set('Content-Type', image.contentType);
      res.set('Content-Disposition', 'inline');
      res.set('X-Content-Type-Options', 'nosniff');
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(image.buffer);
    } catch (error) {
      next(error);
    }
  });

  // Current user profile & role check
  app.get('/api/me', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const authUser = req.authUser!;
      if (authUser.email && authUser.emailVerified) {
        await upsertUserProfile({
          uid: authUser.uid,
          email: authUser.email,
          displayName: authUser.displayName,
          photoURL: authUser.photoURL,
        });
      }
      const roles = await resolveUserRoles(authUser);
      res.json({
        ...roles,
        emailVerified: authUser.emailVerified,
        uid: authUser.uid,
        email: authUser.email,
      });
    } catch (error) {
      next(error);
    }
  });

  // Catalog entries
  app.get('/api/entries', optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { isOwner, isAdmin } = await resolveUserRoles(req.authUser);
      const canEdit = isOwner || isAdmin;
      const items = await listEntries(canEdit);
      res.json({ entries: canEdit ? items : items.map(redactEntryForPublic) });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/entries/:id', optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid entry ID' });
        return;
      }
      const entry = await getEntryById(id);
      if (!entry) {
        res.status(404).json({ error: 'Entry not found' });
        return;
      }
      const { isOwner, isAdmin } = await resolveUserRoles(req.authUser);
      const canEdit = isOwner || isAdmin;
      if (entry.visibility !== 'published' && !canEdit) {
        res.status(404).json({ error: 'Entry not found' });
        return;
      }
      res.json({ entry: canEdit ? entry : redactEntryForPublic(entry) });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/entries/:id/portrait', optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid entry ID' });
        return;
      }
      const entry = await getEntryById(id);
      if (!entry) {
        res.status(404).json({ error: 'Entry not found' });
        return;
      }
      if (entry.visibility !== 'published') {
        const { isOwner, isAdmin } = await resolveUserRoles(req.authUser);
        if (!isOwner && !isAdmin) {
          res.status(404).json({ error: 'Entry not found' });
          return;
        }
      }
      if (!entry.imageUrl) {
        res.status(404).json({ error: 'No portrait configured' });
        return;
      }
      const fetched = await resolveStoredOrRemotePortrait(entry.imageUrl);
      if (!fetched) {
        res.status(502).json({ error: 'Could not load portrait image' });
        return;
      }
      res.set('Content-Type', fetched.contentType);
      res.set('Content-Disposition', 'inline');
      res.set('X-Content-Type-Options', 'nosniff');
      res.set(
        'Cache-Control',
        entry.visibility === 'published'
          ? 'public, max-age=3600, stale-while-revalidate=86400'
          : 'private, max-age=1800',
      );
      res.send(fetched.buffer);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/entries', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (
        req.body &&
        typeof req.body === 'object' &&
        (req.body as { videoVisibility?: unknown }).videoVisibility !== undefined &&
        !CONTENT_VISIBILITIES.includes((req.body as { videoVisibility?: unknown }).videoVisibility as ContentVisibility)
      ) {
        res.status(400).json({ error: 'Invalid video visibility value' });
        return;
      }
      const input = parseEntryBody(req.body);
      const validationErrors = validateEntryInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      let assignedOwnerUid = req.authUser!.uid;
      if (
        req.body &&
        typeof req.body === 'object' &&
        typeof (req.body as { assignedAdminUid?: unknown }).assignedAdminUid === 'string'
      ) {
        const candidate = (req.body as { assignedAdminUid: string }).assignedAdminUid.trim();
        if (candidate && candidate !== req.authUser!.uid && isValidId(candidate)) {
          const editorList = await listEditorSummaries();
          if (editorList.some((editor) => editor.uid === candidate)) {
            assignedOwnerUid = candidate;
          }
        }
      }
      const created = await createEntry(input, req.authUser!.uid, assignedOwnerUid);
      res.status(201).json({ entry: created });
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/entries/:id', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid entry ID' });
        return;
      }
      if (
        req.body &&
        typeof req.body === 'object' &&
        (req.body as { videoVisibility?: unknown }).videoVisibility !== undefined &&
        !CONTENT_VISIBILITIES.includes((req.body as { videoVisibility?: unknown }).videoVisibility as ContentVisibility)
      ) {
        res.status(400).json({ error: 'Invalid video visibility value' });
        return;
      }
      const input = parseEntryBody(req.body);
      const validationErrors = validateEntryInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const updated = await updateEntry(id, input, req.authUser!.uid);
      if (!updated) {
        res.status(404).json({ error: 'Entry not found' });
        return;
      }
      res.json({ entry: updated });
    } catch (error) {
      next(error);
    }
  });

  app.patch('/api/entries/:id/visibility', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid entry ID' });
        return;
      }
      const visibility = req.body?.visibility;
      if (!VISIBILITIES.includes(visibility as EntryVisibility)) {
        res.status(400).json({ error: 'Invalid visibility value' });
        return;
      }
      const updated = await setEntryVisibility(id, visibility as EntryVisibility, req.authUser!.uid);
      if (!updated) {
        res.status(404).json({ error: 'Entry not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  app.patch(
    '/api/entries/:id/video-visibility',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid entry ID' });
          return;
        }
        const videoVisibility = req.body?.videoVisibility;
        if (!CONTENT_VISIBILITIES.includes(videoVisibility as ContentVisibility)) {
          res.status(400).json({ error: 'Invalid video visibility value' });
          return;
        }
        const updated = await setEntryVideoVisibility(
          id,
          videoVisibility as ContentVisibility,
          req.authUser!.uid,
        );
        if (!updated) {
          res.status(404).json({ error: 'Entry not found' });
          return;
        }
        res.json({ ok: true, videoVisibility });
      } catch (error) {
        next(error);
      }
    },
  );

  app.post('/api/entries/batch-visibility', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawIds = req.body?.ids;
      const visibility = req.body?.visibility;
      if (
        !Array.isArray(rawIds) ||
        rawIds.length === 0 ||
        rawIds.length > 500 ||
        !rawIds.every(isValidId) ||
        !VISIBILITIES.includes(visibility as EntryVisibility)
      ) {
        res.status(400).json({ error: 'Invalid batch update request' });
        return;
      }
      const uniqueIds = [...new Set(rawIds)];
      const count = await batchSetEntryVisibility(
        uniqueIds,
        visibility as EntryVisibility,
        req.authUser!.uid,
      );
      res.json({ updated: count });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/entries/batch-delete', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawIds = req.body?.ids;
      if (
        !Array.isArray(rawIds) ||
        rawIds.length === 0 ||
        rawIds.length > 500 ||
        !rawIds.every(isValidId)
      ) {
        res.status(400).json({ error: 'Invalid batch delete request' });
        return;
      }
      const uniqueIds = [...new Set(rawIds)];
      const count = await batchDeleteEntries(uniqueIds);
      res.json({ deleted: count });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/entries/:id', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid entry ID' });
        return;
      }
      const deleted = await deleteEntry(id);
      if (!deleted) {
        res.status(404).json({ error: 'Entry not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  // Per-video note files attached to an entry
  async function handleUpsertVideoNote(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const entryId = req.params.id;
      if (!isValidId(entryId)) {
        res.status(400).json({ error: 'Invalid entry ID' });
        return;
      }
      const existingEntry = await getEntryById(entryId);
      if (!existingEntry) {
        res.status(404).json({ error: 'Entry not found' });
        return;
      }
      if (
        req.body &&
        typeof req.body === 'object' &&
        (req.body as { visibility?: unknown }).visibility !== undefined &&
        !CONTENT_VISIBILITIES.includes((req.body as { visibility?: unknown }).visibility as ContentVisibility)
      ) {
        res.status(400).json({ error: 'Invalid visibility value' });
        return;
      }
      const input = parseVideoNoteBody(req.body);
      const validationErrors = validateVideoNoteFileInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const actorName = (req.authUser?.displayName || req.authUser?.email || 'Editor').slice(0, 120);
      const videoNote = await upsertEntryVideoNote(entryId, input, req.authUser!.uid, actorName);
      res.status(req.method === 'POST' ? 201 : 200).json({ videoNote });
    } catch (error) {
      next(error);
    }
  }

  app.post('/api/entries/:id/video-notes', requireEditor, handleUpsertVideoNote);
  app.put('/api/entries/:id/video-notes', requireEditor, handleUpsertVideoNote);

  app.patch(
    '/api/entries/:id/video-notes/:noteId/visibility',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const entryId = req.params.id;
        const noteId = req.params.noteId;
        if (!isValidId(entryId) || !isValidId(noteId)) {
          res.status(400).json({ error: 'Invalid identifier' });
          return;
        }
        const visibility = req.body?.visibility;
        if (!CONTENT_VISIBILITIES.includes(visibility as ContentVisibility)) {
          res.status(400).json({ error: 'Invalid visibility value' });
          return;
        }
        const updated = await setVideoNoteVisibility(
          entryId,
          noteId,
          visibility as ContentVisibility,
          req.authUser!.uid,
        );
        if (!updated) {
          res.status(404).json({ error: 'Video note file not found' });
          return;
        }
        res.json({ videoNote: updated });
      } catch (error) {
        next(error);
      }
    },
  );

  app.delete(
    '/api/entries/:id/video-notes/:noteId',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const entryId = req.params.id;
        const noteId = req.params.noteId;
        if (!isValidId(entryId) || !isValidId(noteId)) {
          res.status(400).json({ error: 'Invalid identifier' });
          return;
        }
        const deleteResult = await deleteEntryVideoNote(
          entryId,
          noteId,
          req.authUser!.uid,
          isVerifiedOwner(req.authUser),
        );
        if (deleteResult === 'not_found') {
          res.status(404).json({ error: 'Video note file not found' });
          return;
        }
        if (deleteResult === 'forbidden') {
          res.status(403).json({ error: 'You can only delete your own video note files.' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },
  );

  // Video Transcript / Subtitles lookup & generation
  app.get(
    '/api/video-transcript',
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
        const safeUrl = parseSafeHttpUrl(rawUrl);
        if (!safeUrl) {
          res.status(400).json({ error: 'Provide a valid video or YouTube URL.' });
          return;
        }
        const videoKey = getVideoKey(safeUrl);
        if (!videoKey) {
          res.status(400).json({ error: 'Could not resolve video identifier.' });
          return;
        }
        const { isOwner, isAdmin } = await resolveUserRoles(req.authUser);
        const canEdit = isOwner || isAdmin;
        if (!canEdit) {
          const access = await getPublicVideoTranscriptAccess(videoKey);
          if (access === 'restricted') {
            res.status(403).json({ error: 'Transcript access is restricted to admins.' });
            return;
          }
        }
        const forceCaptionsRefresh = req.query.refresh === '1';

        if (!forceCaptionsRefresh) {
          const cached = await getVideoTranscriptByKey(videoKey);
          if (cached && cached.segments.length > 0) {
            res.json({
              status: 'ready',
              transcript: cached,
              canGenerate: isTranscriptGenerationAvailable(),
            });
            return;
          }
        }

        const existing = await tryFetchExistingCaptions(safeUrl);
        if (existing && existing.segments.length > 0) {
          const fullText = buildFullTranscriptText(existing.segments);
          const saved = await upsertVideoTranscript({
            videoKey,
            videoUrl: safeUrl,
            title: existing.title,
            source: 'captions',
            language: existing.language,
            segments: existing.segments,
            fullText,
            createdBy: 'captions',
          });
          res.json({
            status: 'ready',
            transcript: saved,
            canGenerate: isTranscriptGenerationAvailable(),
          });
          return;
        }

        const ytId = extractYouTubeId(safeUrl);
        const videoTitle = ytId ? await fetchYouTubeVideoTitle(ytId) : '';
        res.json({
          status: 'missing',
          videoKey,
          videoUrl: safeUrl,
          videoTitle,
          canGenerate: isTranscriptGenerationAvailable(),
        });
      } catch (error) {
        next(error);
      }
    },
  );

  app.post(
    '/api/video-transcript/generate',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
        const safeUrl = parseSafeHttpUrl(rawUrl);
        if (!safeUrl) {
          res.status(400).json({ error: 'Provide a valid video or YouTube URL.' });
          return;
        }
        const videoKey = getVideoKey(safeUrl);
        if (!videoKey) {
          res.status(400).json({ error: 'Could not resolve video identifier.' });
          return;
        }
        const forceRegenerate = Boolean(req.body?.force);
        if (!forceRegenerate) {
          const cached = await getVideoTranscriptByKey(videoKey);
          if (cached && cached.segments.length > 0) {
            res.json({ status: 'ready', transcript: cached, canGenerate: true });
            return;
          }
        }

        const generated = await generateTranscriptForVideoUrl(safeUrl);
        const fullText = buildFullTranscriptText(generated.segments);
        const saved = await upsertVideoTranscript({
          videoKey,
          videoUrl: safeUrl,
          title: generated.title,
          source: 'generated',
          language: generated.language,
          segments: generated.segments,
          fullText,
          createdBy: req.authUser!.uid,
        });
        res.json({
          status: 'ready',
          transcript: saved,
          canGenerate: true,
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : '';
        if (msg === 'TRANSCRIPT_AI_UNAVAILABLE') {
          res.status(503).json({
            error:
              'Gemini API key is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets (or your hosting environment) to create transcripts.',
          });
          return;
        }
        if (msg === 'TRANSCRIPT_API_KEY_INVALID') {
          res.status(403).json({
            error: 'The configured GEMINI_API_KEY was rejected. Check Settings > Secrets for a valid API key.',
          });
          return;
        }
        if (msg === 'TRANSCRIPT_PERMISSION_DENIED') {
          res.status(403).json({
            error:
              'Permission denied while accessing this video for transcription. Confirm the video is public, check your GEMINI_API_KEY in Settings > Secrets, or upload an audio clip / paste a transcript instead.',
          });
          return;
        }
        if (msg === 'TRANSCRIPT_QUOTA_EXCEEDED') {
          res.status(429).json({
            error: 'Gemini transcription quota is temporarily exhausted. Try again shortly or use a billed key.',
          });
          return;
        }
        if (msg === 'NO_SPEECH_DETECTED') {
          res.status(422).json({ error: 'No spoken dialogue could be extracted from this video.' });
          return;
        }
        next(error);
      }
    },
  );

  app.post(
    '/api/video-transcript/transcribe-audio',
    audioTranscriptJsonParser,
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
        const parsedSafe = parseSafeHttpUrl(rawUrl);
        const safeUrl = parsedSafe || `local:${req.authUser!.uid}`;
        const videoKey = (parsedSafe ? getVideoKey(parsedSafe) : null) || `local:${Date.now()}`;
        const base64Data = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
        const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
        const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 160) : '';
        if (!base64Data || !mimeType || !/^(audio|video)\/[a-z0-9.+-]+$/i.test(mimeType)) {
          res.status(400).json({ error: 'Provide valid audio or video file data to transcribe.' });
          return;
        }
        if (Buffer.byteLength(base64Data, 'base64') > 16 * 1024 * 1024) {
          res.status(413).json({ error: 'Audio/video clip exceeds 16 MB upload limit.' });
          return;
        }
        const result = await transcribeUploadedAudioBase64(base64Data, mimeType);
        const fullText = buildFullTranscriptText(result.segments);
        const saved = await upsertVideoTranscript({
          videoKey,
          videoUrl: safeUrl,
          title,
          source: 'audio',
          language: result.language,
          segments: result.segments,
          fullText,
          createdBy: req.authUser!.uid,
        });
        res.json({
          status: 'ready',
          transcript: saved,
          canGenerate: true,
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : '';
        if (msg === 'TRANSCRIPT_AI_UNAVAILABLE') {
          res.status(503).json({
            error:
              'Gemini API key is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets to transcribe uploaded clips.',
          });
          return;
        }
        if (msg === 'TRANSCRIPT_API_KEY_INVALID') {
          res.status(403).json({
            error: 'The configured GEMINI_API_KEY was rejected. Check Settings > Secrets for a valid API key.',
          });
          return;
        }
        if (msg === 'TRANSCRIPT_PERMISSION_DENIED') {
          res.status(403).json({
            error:
              'Permission denied for audio transcription. Check your GEMINI_API_KEY in Settings > Secrets.',
          });
          return;
        }
        if (msg === 'TRANSCRIPT_QUOTA_EXCEEDED') {
          res.status(429).json({
            error: 'Gemini transcription quota is temporarily exhausted. Try again shortly.',
          });
          return;
        }
        if (msg === 'NO_SPEECH_DETECTED') {
          res.status(422).json({ error: 'No spoken dialogue detected in that clip.' });
          return;
        }
        next(error);
      }
    },
  );

  // Site configuration (public read)
  app.get('/api/settings', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const settings = await getSiteSettings();
      res.json({ settings });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/icons', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await getSiteIconOverrides());
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/library-content', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const content = await getLibraryContent();
      res.json({ content });
    } catch (error) {
      next(error);
    }
  });

  // Community submissions
  app.post(
    '/api/submissions',
    optionalAuth,
    submissionLimiter,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const [settings, roles] = await Promise.all([
          getSiteSettings(),
          resolveUserRoles(req.authUser),
        ]);
        const isEditor = roles.isOwner || roles.isAdmin;
        if (!settings.submissionsOpen && !isEditor) {
          res.status(403).json({ error: 'Typing requests are currently paused.' });
          return;
        }
        if (
          settings.requireAuthForSubmissions &&
          !isEditor &&
          (!req.authUser || !req.authUser.emailVerified)
        ) {
          res
            .status(401)
            .json({ error: 'Please sign in with Google before submitting a typing request.' });
          return;
        }
        const input = parseSubmissionBody(req.body);
        const validationErrors = validateSubmissionInput(input);
        if (Object.keys(validationErrors).length > 0) {
          res.status(400).json({ error: 'Validation failed', details: validationErrors });
          return;
        }
        const id = await createSubmission(input);
        res.status(201).json({ id });
      } catch (error) {
        next(error);
      }
    },
  );

  app.get('/api/submissions', requireEditor, async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const items = await listSubmissions();
      res.json({ submissions: items });
    } catch (error) {
      next(error);
    }
  });

  app.patch('/api/submissions/:id', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid submission ID' });
        return;
      }
      const status = req.body?.status;
      if (!SUBMISSION_STATUSES.includes(status as SubmissionStatus)) {
        res.status(400).json({ error: 'Invalid submission status' });
        return;
      }
      const updated = await updateSubmissionStatus(id, status as SubmissionStatus);
      if (!updated) {
        res.status(404).json({ error: 'Submission not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/submissions/:id', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid submission ID' });
        return;
      }
      const deleted = await deleteSubmission(id);
      if (!deleted) {
        res.status(404).json({ error: 'Submission not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  // Get Featured writing submissions (Cloud SQL storage; public create, editor-only read/manage)
  app.post(
    '/api/writing-submissions',
    writingSubmissionsJsonParser,
    writingSubmissionLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
          res.status(400).json({ error: 'Submission body must be a JSON object.' });
          return;
        }
        const rawBody = req.body as Record<string, unknown>;
        const rawInput = {
          authorName: typeof rawBody.authorName === 'string' ? rawBody.authorName : '',
          email: typeof rawBody.email === 'string' ? rawBody.email : '',
          category: (rawBody.category === 'poetic' || rawBody.category === 'academic'
            ? rawBody.category
            : undefined) as 'academic' | 'poetic' | undefined,
          title: typeof rawBody.title === 'string' ? rawBody.title : '',
          body: typeof rawBody.body === 'string' ? rawBody.body : '',
          documentUrl: typeof rawBody.documentUrl === 'string' ? rawBody.documentUrl : '',
          authorBio: typeof rawBody.authorBio === 'string' ? rawBody.authorBio : '',
          socialHandle: typeof rawBody.socialHandle === 'string' ? rawBody.socialHandle : '',
        };
        const validationErrors = validateWritingSubmission(rawInput);
        if (Object.keys(validationErrors).length > 0) {
          res.status(400).json({ error: 'Validation failed', details: validationErrors });
          return;
        }
        const clean = sanitizeWritingSubmission(rawInput);
        const id = await createWritingSubmission(clean);
        res.status(201).json({ id });
      } catch (error) {
        next(error);
      }
    },
  );

  app.get(
    '/api/writing-submissions/featured',
    async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const pieces = await listFeaturedWritingSubmissions();
        res.json({ pieces });
      } catch (error) {
        next(error);
      }
    },
  );

  app.get(
    '/api/writing-submissions',
    requireEditor,
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const items = await listWritingSubmissions();
        res.json({ submissions: items });
      } catch (error) {
        next(error);
      }
    },
  );

  app.patch(
    '/api/writing-submissions/:id',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid submission ID' });
          return;
        }
        const rawStatus = req.body?.status;
        const rawNotes = req.body?.editorNotes;
        const hasStatus = rawStatus !== undefined;
        const hasNotes = rawNotes !== undefined;
        if (!hasStatus && !hasNotes) {
          res.status(400).json({ error: 'Provide a status or editor notes to update' });
          return;
        }
        let nextStatus: WritingSubmissionStatus | undefined;
        if (hasStatus) {
          if (!WRITING_SUBMISSION_STATUSES.includes(rawStatus as WritingSubmissionStatus)) {
            res.status(400).json({ error: 'Invalid submission status' });
            return;
          }
          nextStatus = rawStatus as WritingSubmissionStatus;
        }
        let nextNotes: string | undefined;
        if (hasNotes) {
          if (typeof rawNotes !== 'string') {
            res.status(400).json({ error: 'Editor notes must be text' });
            return;
          }
          nextNotes = rawNotes.trim().slice(0, WRITING_SUBMISSION_LIMITS.editorNotesMax);
        }
        const updated = await updateWritingSubmissionStatus(id, nextStatus, nextNotes);
        if (!updated) {
          res.status(404).json({ error: 'Submission not found' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },
  );

  app.delete(
    '/api/writing-submissions/:id',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid submission ID' });
          return;
        }
        const deleted = await deleteWritingSubmission(id);
        if (!deleted) {
          res.status(404).json({ error: 'Submission not found' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },
  );

  // Typing Next broadcast
  app.get('/api/typing-next', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await listTypingNext();
      res.json({ items });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/typing-next/:id/portrait', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid item ID' });
        return;
      }
      const item = await getTypingNextById(id);
      if (!item) {
        res.status(404).json({ error: 'Item not found' });
        return;
      }
      if (!item.imageUrl) {
        res.status(404).json({ error: 'No portrait configured' });
        return;
      }
      const fetched = await resolveStoredOrRemotePortrait(item.imageUrl);
      if (!fetched) {
        res.status(502).json({ error: 'Could not load portrait image' });
        return;
      }
      res.set('Content-Type', fetched.contentType);
      res.set('Content-Disposition', 'inline');
      res.set('X-Content-Type-Options', 'nosniff');
      res.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
      res.send(fetched.buffer);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/typing-next', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const input = parseTypingNextBody(req.body);
      const validationErrors = validateTypingNextInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const item = await createTypingNext(input, req.authUser!.uid);
      res.status(201).json({ item });
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/typing-next/:id', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid item ID' });
        return;
      }
      const input = parseTypingNextBody(req.body);
      const validationErrors = validateTypingNextInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const item = await updateTypingNext(id, input);
      if (!item) {
        res.status(404).json({ error: 'Item not found' });
        return;
      }
      res.json({ item });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/typing-next/:id', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid item ID' });
        return;
      }
      const deleted = await deleteTypingNext(id);
      if (!deleted) {
        res.status(404).json({ error: 'Item not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  // Owner-managed custom navigation sections & posts/articles
  app.get('/api/sections', optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const ownerView = isVerifiedOwner(req.authUser);
      const sections = await listCustomSections(ownerView);
      res.json({ sections });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/sections', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const input = parseCustomSectionBody(req.body);
      const validationErrors = validateSectionInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const section = await createCustomSection(input, req.authUser!.uid);
      res.status(201).json({ section });
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/sections/:id', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid section ID' });
        return;
      }
      const input = parseCustomSectionBody(req.body);
      const validationErrors = validateSectionInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const section = await updateCustomSection(id, input);
      if (!section) {
        res.status(404).json({ error: 'Section not found' });
        return;
      }
      res.json({ section });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/sections/:id', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid section ID' });
        return;
      }
      const deleted = await deleteCustomSection(id);
      if (!deleted) {
        res.status(404).json({ error: 'Section not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/sections/:id/posts', optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const sectionId = req.params.id;
      if (!isValidId(sectionId)) {
        res.status(400).json({ error: 'Invalid section ID' });
        return;
      }
      const section = await getCustomSectionById(sectionId);
      if (!section) {
        res.status(404).json({ error: 'Section not found' });
        return;
      }
      const ownerView = isVerifiedOwner(req.authUser);
      const posts = await listSectionPosts(sectionId, ownerView);
      res.json({ posts });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/sections/:id/posts', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const sectionId = req.params.id;
      if (!isValidId(sectionId)) {
        res.status(400).json({ error: 'Invalid section ID' });
        return;
      }
      const section = await getCustomSectionById(sectionId);
      if (!section) {
        res.status(404).json({ error: 'Section not found' });
        return;
      }
      const input = parseSectionPostBody(req.body);
      const validationErrors = validateSectionPostInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const post = await createSectionPost(sectionId, input, req.authUser!.uid);
      res.status(201).json({ post });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/posts/:id/portrait', optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid post ID' });
        return;
      }
      const post = await getSectionPostById(id);
      if (!post) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      if (post.visibility !== 'published' && !isVerifiedOwner(req.authUser)) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      if (!post.coverImageUrl) {
        res.status(404).json({ error: 'No cover image configured' });
        return;
      }
      const fetched = await resolveStoredOrRemotePortrait(post.coverImageUrl);
      if (!fetched) {
        res.status(502).json({ error: 'Could not load cover image' });
        return;
      }
      res.set('Content-Type', fetched.contentType);
      res.set('Content-Disposition', 'inline');
      res.set('X-Content-Type-Options', 'nosniff');
      res.set(
        'Cache-Control',
        post.visibility === 'published'
          ? 'public, max-age=3600, stale-while-revalidate=86400'
          : 'private, max-age=1800',
      );
      res.send(fetched.buffer);
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/posts/:id', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid post ID' });
        return;
      }
      const input = parseSectionPostBody(req.body);
      const validationErrors = validateSectionPostInput(input);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const post = await updateSectionPost(id, input, req.authUser!.uid);
      if (!post) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      res.json({ post });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/posts/:id', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid post ID' });
        return;
      }
      const deleted = await deleteSectionPost(id);
      if (!deleted) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  // Editor-safe directory (uid, displayName, photoURL, role — no private emails/invites)
  app.get('/api/editors', requireEditor, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const list = await listEditorSummaries();
      const map = new Map<string, { displayName: string; photoURL: string; role: 'owner' | 'admin' }>();
      for (const item of list) {
        if (item.uid) {
          map.set(item.uid, {
            displayName: item.displayName,
            photoURL: item.photoURL || '',
            role: item.role === 'owner' ? 'owner' : 'admin',
          });
        }
      }
      if (req.authUser?.uid) {
        const selfIsOwner = isVerifiedOwner(req.authUser);
        const existing = map.get(req.authUser.uid);
        if (!existing) {
          map.set(req.authUser.uid, {
            displayName:
              req.authUser.displayName?.trim() ||
              req.authUser.email?.split('@')[0] ||
              'Editor',
            photoURL: req.authUser.photoURL || '',
            role: selfIsOwner ? 'owner' : 'admin',
          });
        } else if (!existing.photoURL && req.authUser.photoURL) {
          existing.photoURL = req.authUser.photoURL;
        }
        if (existing && selfIsOwner) {
          existing.role = 'owner';
        }
      }
      const editors = [...map.entries()].map(([uid, info]) => ({
        uid,
        displayName: info.displayName,
        photoURL: info.photoURL,
        role: info.role,
      }));
      res.json({ editors });
    } catch (error) {
      next(error);
    }
  });

  // Owner-managed Admin directory
  app.get('/api/admin/directory', requireOwner, async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const [registeredUsers, adminList, inviteList] = await Promise.all([
        listRegisteredUsers(),
        listAdmins(),
        listAdminInvites(),
      ]);
      res.json({
        users: registeredUsers,
        admins: adminList,
        invites: inviteList,
      });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/admin/grants', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const targetUid = typeof req.body?.uid === 'string' ? req.body.uid.trim() : '';
      if (!isValidId(targetUid)) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }
      const grant = await grantAdminByUid(targetUid, req.authUser!.uid);
      if (!grant) {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      res.status(201).json({ admin: grant });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/admin/grants/:uid', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const targetUid = req.params.uid;
      if (!isValidId(targetUid)) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }
      const removed = await revokeAdmin(targetUid);
      if (!removed) {
        res.status(404).json({ error: 'Admin grant not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/admin/invites', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (
        rawEmail.length < FIELD_LIMITS.emailMin ||
        rawEmail.length > FIELD_LIMITS.emailMax ||
        !EMAIL_REGEX.test(rawEmail)
      ) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }
      if (rawEmail === getServerOwnerEmail().toLowerCase()) {
        res.status(400).json({ error: 'This email is already the owner.' });
        return;
      }
      const invite = await addAdminInvite(rawEmail, req.authUser!.uid);
      res.status(201).json({ invite });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/admin/invites/:emailHash', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const emailHash = req.params.emailHash;
      if (typeof emailHash !== 'string' || !EMAIL_HASH_REGEX.test(emailHash)) {
        res.status(400).json({ error: 'Invalid invite identifier' });
        return;
      }
      const removed = await removeAdminInvite(emailHash);
      if (!removed) {
        res.status(404).json({ error: 'Invite not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/admin/settings', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = parseSiteSettingsBody(req.body);
      const validationErrors = validateSiteSettingsInput(parsed);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const clean = sanitizeSiteSettingsInput(parsed);
      const updated = await updateSiteSettings(clean, req.authUser!.uid);
      res.json({ settings: updated });
    } catch (error) {
      next(error);
    }
  });

  app.put(
    '/api/admin/icons',
    iconOverridesJsonParser,
    requireOwner,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const overrides = req.body?.overrides;
        if (!isValidIconOverrides(overrides)) {
          res.status(400).json({ error: 'Invalid site icon overrides.' });
          return;
        }
        const updated = await updateSiteIconOverrides(overrides, req.authUser!.uid);
        res.json({ overrides: updated });
      } catch (error) {
        next(error);
      }
    },
  );

  app.put(
    '/api/admin/library-content',
    libraryContentJsonParser,
    requireOwner,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const content = sanitizeLibraryV2State(req.body);
        const updated = await updateLibraryContent(content, req.authUser!.uid);
        res.json({ content: updated });
      } catch (error) {
        next(error);
      }
    },
  );

  app.get('/api/admin/overview', requireOwner, async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const stats = await getAdminOverviewStats();
      res.json({ stats });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/admin/maintenance/prune-images', requireOwner, async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await pruneOrphanedUploadedImages();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  app.post(
    '/api/admin/entries/import',
    requireOwner,
    express.json({ limit: '2mb' }),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const rawEntries = Array.isArray(req.body?.entries) ? req.body.entries : null;
        if (!rawEntries || rawEntries.length === 0) {
          res.status(400).json({ error: 'Provide a non-empty entries array.' });
          return;
        }
        if (rawEntries.length > 1000) {
          res.status(400).json({ error: 'Maximum 1000 entries per import.' });
          return;
        }
        const prepared: Parameters<typeof importEntriesBackup>[0] = [];
        for (let i = 0; i < rawEntries.length; i += 1) {
          const rawItem = rawEntries[i] as Record<string, unknown>;
          const parsedInput = parseEntryBody(rawItem);
          const errs = validateEntryInput(parsedInput);
          if (Object.keys(errs).length > 0) {
            res.status(400).json({
              error: `Entry #${i + 1} (${parsedInput.name || 'unnamed'}) failed validation: ${Object.values(errs)[0]}`,
              details: errs,
            });
            return;
          }
          const rawId = typeof rawItem?.id === 'string' && isValidId(rawItem.id) ? rawItem.id : undefined;
          const rawNotes = Array.isArray(rawItem?.videoNotes)
            ? rawItem.videoNotes.map((n: unknown) => {
                const obj = (n && typeof n === 'object' ? n : {}) as Record<string, unknown>;
                return {
                  id: typeof obj.id === 'string' && isValidId(obj.id) ? obj.id : undefined,
                  ...parseVideoNoteBody(obj),
                  createdBy: typeof obj.createdBy === 'string' ? obj.createdBy : undefined,
                  createdByName: typeof obj.createdByName === 'string' ? obj.createdByName : undefined,
                  updatedBy: typeof obj.updatedBy === 'string' ? obj.updatedBy : undefined,
                  createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : null,
                  updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : null,
                };
              })
            : undefined;
          prepared.push({
            id: rawId,
            input: parsedInput,
            createdBy: typeof rawItem?.createdBy === 'string' ? rawItem.createdBy : undefined,
            updatedBy: typeof rawItem?.updatedBy === 'string' ? rawItem.updatedBy : undefined,
            createdAt: typeof rawItem?.createdAt === 'string' ? rawItem.createdAt : null,
            updatedAt: typeof rawItem?.updatedAt === 'string' ? rawItem.updatedAt : null,
            videoNotes: rawNotes,
          });
        }
        const result = await importEntriesBackup(prepared, req.authUser!.uid);
        res.json(result);
      } catch (error) {
        next(error);
      }
    },
  );

  // Historical Lineage & Author Contributions (read-only public/member, strictly owner-editable)
  app.get('/api/lineage', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const authors = await listLineageAuthors();
      res.json({ authors });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/admin/lineage', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const raw = parseLineageAuthorBody(req.body);
      const validationErrors = validateLineageAuthorInput(raw);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const author = await createLineageAuthor(sanitizeLineageAuthorInput(raw), req.authUser!.uid);
      res.status(201).json({ author });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/admin/lineage/reorder', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawIds = req.body?.orderedIds;
      if (
        !Array.isArray(rawIds) ||
        rawIds.length === 0 ||
        rawIds.length > FIELD_LIMITS.lineageMaxAuthors ||
        !rawIds.every(isValidId)
      ) {
        res.status(400).json({ error: 'Invalid author order payload' });
        return;
      }
      const authors = await reorderLineageAuthors(rawIds, req.authUser!.uid);
      res.json({ authors });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/admin/lineage/import', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawList = req.body?.authors;
      if (!Array.isArray(rawList) || rawList.length === 0) {
        res.status(400).json({ error: 'Provide a non-empty authors array to import.' });
        return;
      }
      if (rawList.length > FIELD_LIMITS.lineageMaxAuthors) {
        res
          .status(400)
          .json({ error: `Maximum ${FIELD_LIMITS.lineageMaxAuthors} authors allowed.` });
        return;
      }
      const cleaned: LineageAuthorInput[] = [];
      for (let i = 0; i < rawList.length; i += 1) {
        const parsed = parseLineageAuthorBody(rawList[i]);
        const errs = validateLineageAuthorInput(parsed);
        if (Object.keys(errs).length > 0) {
          res.status(400).json({
            error: `Entry #${i + 1} failed validation: ${Object.values(errs)[0]}`,
            details: errs,
          });
          return;
        }
        cleaned.push(sanitizeLineageAuthorInput(parsed));
      }
      const authors = await replaceLineageAuthors(cleaned, req.authUser!.uid);
      res.json({ authors });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/admin/lineage/reset', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const authors = await resetLineageAuthorsToSeed(req.authUser!.uid);
      res.json({ authors });
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/admin/lineage/:id', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid author ID' });
        return;
      }
      const raw = parseLineageAuthorBody(req.body);
      const validationErrors = validateLineageAuthorInput(raw);
      if (Object.keys(validationErrors).length > 0) {
        res.status(400).json({ error: 'Validation failed', details: validationErrors });
        return;
      }
      const updated = await updateLineageAuthor(
        id,
        sanitizeLineageAuthorInput(raw),
        req.authUser!.uid,
      );
      if (!updated) {
        res.status(404).json({ error: 'Author entry not found' });
        return;
      }
      res.json({ author: updated });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/admin/lineage/:id', requireOwner, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        res.status(400).json({ error: 'Invalid author ID' });
        return;
      }
      const deleted = await deleteLineageAuthor(id);
      if (!deleted) {
        res.status(404).json({ error: 'Author entry not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  // Format Studio Cloud Decks & Templates (Cloud SQL, owner/editor only)
  app.get(
    '/api/studio/decks',
    requireEditor,
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const decks = await listStudioDecks();
        res.json({ decks });
      } catch (error) {
        next(error);
      }
    },
  );

  app.post(
    '/api/studio/decks',
    studioJsonParser,
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const rawBody =
          req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
        const rawDeck = rawBody.deck;
        if (!rawDeck || typeof rawDeck !== 'object') {
          res.status(400).json({ error: 'Deck payload is required.' });
          return;
        }
        const rawSlides = (rawDeck as Record<string, unknown>).slides;
        if (!Array.isArray(rawSlides) || rawSlides.length < 1 || rawSlides.length > 20) {
          res.status(400).json({ error: 'Decks must contain between 1 and 20 slides.' });
          return;
        }
        const title = typeof rawBody.title === 'string' ? rawBody.title : undefined;
        const actorName = req.authUser?.displayName || req.authUser?.email || 'Editor';
        const deck = await createStudioDeck(rawDeck, title, req.authUser!.uid, actorName);
        res.status(201).json({ deck });
      } catch (error) {
        if (error instanceof Error && error.message === 'STUDIO_PAYLOAD_TOO_LARGE') {
          res.status(413).json({
            error: 'This deck exceeds the 1.5 MB cloud storage limit. Remove extra layers or split it into two decks.',
          });
          return;
        }
        next(error);
      }
    },
  );

  app.put(
    '/api/studio/decks/:id',
    studioJsonParser,
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid cloud deck ID' });
          return;
        }
        const rawBody =
          req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
        const rawDeck = rawBody.deck;
        if (!rawDeck || typeof rawDeck !== 'object') {
          res.status(400).json({ error: 'Deck payload is required.' });
          return;
        }
        const rawSlides = (rawDeck as Record<string, unknown>).slides;
        if (!Array.isArray(rawSlides) || rawSlides.length < 1 || rawSlides.length > 20) {
          res.status(400).json({ error: 'Decks must contain between 1 and 20 slides.' });
          return;
        }
        const title = typeof rawBody.title === 'string' ? rawBody.title : undefined;
        const deck = await updateStudioDeck(id, rawDeck, title, req.authUser!.uid);
        if (!deck) {
          res.status(404).json({ error: 'Cloud deck not found' });
          return;
        }
        res.json({ deck });
      } catch (error) {
        if (error instanceof Error && error.message === 'STUDIO_PAYLOAD_TOO_LARGE') {
          res.status(413).json({
            error: 'This deck exceeds the 1.5 MB cloud storage limit. Remove extra layers or split it into two decks.',
          });
          return;
        }
        next(error);
      }
    },
  );

  app.delete(
    '/api/studio/decks/:id',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid cloud deck ID' });
          return;
        }
        const deleted = await deleteStudioDeck(id);
        if (!deleted) {
          res.status(404).json({ error: 'Cloud deck not found' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },
  );

  app.get(
    '/api/studio/templates',
    requireEditor,
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const templates = await listStudioTemplates();
        res.json({ templates });
      } catch (error) {
        next(error);
      }
    },
  );

  app.post(
    '/api/studio/templates',
    studioJsonParser,
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const rawBody =
          req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
        const slide = rawBody.slide;
        if (!slide || typeof slide !== 'object') {
          res.status(400).json({ error: 'Slide payload is required.' });
          return;
        }
        const name = typeof rawBody.name === 'string' ? rawBody.name : '';
        const description = typeof rawBody.description === 'string' ? rawBody.description : '';
        const preset = typeof rawBody.preset === 'string' ? rawBody.preset : undefined;
        const theme = typeof rawBody.theme === 'string' ? rawBody.theme : undefined;
        const actorName = req.authUser?.displayName || req.authUser?.email || 'Editor';
        const template = await createStudioTemplate(
          { slide, name, description, preset, theme },
          req.authUser!.uid,
          actorName,
        );
        res.status(201).json({ template });
      } catch (error) {
        if (error instanceof Error && error.message === 'STUDIO_TEMPLATE_NAME_REQUIRED') {
          res.status(400).json({ error: 'Give the template a name before saving.' });
          return;
        }
        if (error instanceof Error && error.message === 'STUDIO_PAYLOAD_TOO_LARGE') {
          res.status(413).json({ error: 'This template exceeds the cloud storage limit.' });
          return;
        }
        next(error);
      }
    },
  );

  app.delete(
    '/api/studio/templates/:id',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!isValidId(id)) {
          res.status(400).json({ error: 'Invalid cloud template ID' });
          return;
        }
        const deleted = await deleteStudioTemplate(id);
        if (!deleted) {
          res.status(404).json({ error: 'Cloud template not found' });
          return;
        }
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },
  );

  // Shared Typing Sessions (Cloud SQL, unlisted team sharing links)
  const SHARED_SESSION_TOKEN_REGEX = /^[A-Za-z0-9_-]{12,48}$/;
  const MAX_SHARED_SESSION_BYTES = 250_000;
  const sharedSessionJsonParser = express.json({ limit: '300kb' });

  function redactSharedSessionForPublic<
    T extends { clipCount: number; sessionJson: string; visibility: ContentVisibility },
  >(record: T): T {
    try {
      const parsed = JSON.parse(record.sessionJson) as Record<string, unknown>;
      const rawVideo =
        parsed.video && typeof parsed.video === 'object'
          ? (parsed.video as Record<string, unknown>)
          : {};
      const nextVideo: Record<string, unknown> = { ...rawVideo };
      const topVideoVis = sanitizeContentVisibility(rawVideo.videoVisibility, 'admin_only');
      let anyRedacted = false;

      if (topVideoVis === 'admin_only') {
        if (typeof rawVideo.videoUrl === 'string' && rawVideo.videoUrl.trim()) {
          anyRedacted = true;
        }
        nextVideo.videoUrl = '';
        nextVideo.videoTitle = '';
        nextVideo.timestamps = [];
        nextVideo.videoVisibility = 'admin_only';
      }

      if (rawVideo.sessionsByKey && typeof rawVideo.sessionsByKey === 'object') {
        const filteredSessions: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rawVideo.sessionsByKey as Record<string, unknown>)) {
          if (!v || typeof v !== 'object') continue;
          const sess = v as Record<string, unknown>;
          const sessVis = sanitizeContentVisibility(sess.videoVisibility, 'admin_only');
          if (sessVis === 'public') {
            filteredSessions[k] = sess;
          } else {
            anyRedacted = true;
          }
        }
        nextVideo.sessionsByKey = filteredSessions;
        const activeKey = typeof rawVideo.activeVideoKey === 'string' ? rawVideo.activeVideoKey : '';
        if (activeKey && !filteredSessions[activeKey]) {
          nextVideo.activeVideoKey = '';
          anyRedacted = true;
        }
      }

      if (anyRedacted || topVideoVis === 'admin_only') {
        nextVideo.videoRestricted = true;
      }

      parsed.video = nextVideo;
      const nextClipCount = Array.isArray(nextVideo.timestamps) ? nextVideo.timestamps.length : 0;
      return {
        ...record,
        clipCount: nextClipCount,
        sessionJson: JSON.stringify(parsed),
      };
    } catch {
      return record;
    }
  }

  app.get(
    '/api/shared-sessions',
    requireEditor,
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const sessions = await listSharedTypingSessions(30);
        res.json({ sessions });
      } catch (error) {
        next(error);
      }
    },
  );

  app.get(
    '/api/shared-sessions/:id',
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (typeof id !== 'string' || !SHARED_SESSION_TOKEN_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid share link token.' });
          return;
        }
        const record = await getSharedTypingSessionById(id);
        if (!record) {
          res.status(404).json({ error: 'Shared session not found.' });
          return;
        }
        if (record.expiresAt) {
          const expMs = Date.parse(record.expiresAt);
          if (Number.isFinite(expMs) && expMs < Date.now()) {
            res.status(410).json({ error: 'This share link has expired.' });
            return;
          }
        }
        const { isOwner, isAdmin } = await resolveUserRoles(req.authUser);
        const canEdit = isOwner || isAdmin;
        if ((record.visibility ?? 'admin_only') === 'admin_only' && !canEdit) {
          res.status(403).json({
            error: 'This team share link is admin-only. Sign in with an editor account to view it.',
          });
          return;
        }
        res.json({
          session: canEdit ? record : redactSharedSessionForPublic(record),
        });
      } catch (error) {
        next(error);
      }
    },
  );

  app.post(
    '/api/shared-sessions',
    sharedSessionJsonParser,
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const body =
          req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
        if (
          body.visibility !== undefined &&
          !CONTENT_VISIBILITIES.includes(body.visibility as ContentVisibility)
        ) {
          res.status(400).json({ error: 'Invalid share link visibility value.' });
          return;
        }
        const rawPayload = body.session;
        if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
          res.status(400).json({ error: 'Session payload is required.' });
          return;
        }
        const sessionObj: Record<string, unknown> = {
          ...(rawPayload as Record<string, unknown>),
        };
        if (sessionObj.format !== 'enneagram-typing-session') {
          res.status(400).json({ error: 'Unsupported session format.' });
          return;
        }
        const visibility = sanitizeContentVisibility(
          body.visibility ?? sessionObj.visibility,
          'admin_only',
        );
        sessionObj.visibility = visibility;

        const sessionJson = JSON.stringify(sessionObj);
        if (Buffer.byteLength(sessionJson, 'utf8') > MAX_SHARED_SESSION_BYTES) {
          res.status(413).json({
            error: 'This session exceeds the 250 KB sharing limit. Trim long notes before sharing.',
          });
          return;
        }

        const summary =
          sessionObj.summary && typeof sessionObj.summary === 'object'
            ? (sessionObj.summary as Record<string, unknown>)
            : {};
        const video =
          sessionObj.video && typeof sessionObj.video === 'object'
            ? (sessionObj.video as Record<string, unknown>)
            : {};
        const rawSubject = typeof sessionObj.subject === 'string' ? sessionObj.subject : '';
        const rawTitle =
          typeof body.title === 'string' && body.title.trim()
            ? body.title
            : rawSubject || (typeof video.videoTitle === 'string' ? video.videoTitle : '') || 'Untitled Session';
        const clipCount = Array.isArray(video.timestamps) ? video.timestamps.length : 0;

        let expiresAt: string | null = null;
        if (typeof body.expiresInDays === 'number' && Number.isFinite(body.expiresInDays)) {
          const days = Math.max(1, Math.min(365, Math.round(body.expiresInDays)));
          expiresAt = new Date(Date.now() + days * 86_400_000).toISOString();
        }

        const id = crypto.randomBytes(12).toString('base64url');
        const actorName = req.authUser?.displayName || req.authUser?.email || 'Editor';

        const created = await createSharedTypingSession({
          id,
          title: rawTitle,
          subject: rawSubject,
          coreLabel: typeof summary.coreLabel === 'string' ? summary.coreLabel : '',
          trifix: typeof summary.trifix === 'string' ? summary.trifix : '',
          instincts: typeof summary.instincts === 'string' ? summary.instincts : '',
          wingsOfMovement:
            typeof summary.wingsOfMovement === 'string' ? summary.wingsOfMovement : '',
          fixationSteps: typeof summary.fixationSteps === 'string' ? summary.fixationSteps : '',
          clipCount,
          visibility,
          sessionJson,
          createdBy: req.authUser!.uid,
          createdByName: actorName,
          expiresAt,
        });

        res.status(201).json({ session: created });
      } catch (error) {
        next(error);
      }
    },
  );

  app.patch(
    '/api/shared-sessions/:id/visibility',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (typeof id !== 'string' || !SHARED_SESSION_TOKEN_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid share link token.' });
          return;
        }
        const visibility = req.body?.visibility;
        if (!CONTENT_VISIBILITIES.includes(visibility as ContentVisibility)) {
          res.status(400).json({ error: 'Invalid share link visibility value.' });
          return;
        }
        const updated = await setSharedTypingSessionVisibility(id, visibility as ContentVisibility);
        if (!updated) {
          res.status(404).json({ error: 'Shared session not found.' });
          return;
        }
        res.json({ session: updated });
      } catch (error) {
        next(error);
      }
    },
  );

  app.delete(
    '/api/shared-sessions/:id',
    requireEditor,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (typeof id !== 'string' || !SHARED_SESSION_TOKEN_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid share link token.' });
          return;
        }
        const existing = await getSharedTypingSessionById(id);
        if (!existing) {
          res.status(404).json({ error: 'Shared session not found.' });
          return;
        }
        const isOwnerUser = isVerifiedOwner(req.authUser);
        if (existing.createdBy !== req.authUser?.uid && !isOwnerUser) {
          res.status(403).json({ error: 'Only the link creator or site owner can remove this share link.' });
          return;
        }
        await deleteSharedTypingSession(id);
        res.json({ ok: true });
      } catch (error) {
        next(error);
      }
    },
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  app.use('/api', (err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err && typeof err === 'object') {
      const bodyErr = err as { type?: string; status?: number };
      if (bodyErr.type === 'entity.too.large' || bodyErr.status === 413) {
        res.status(413).json({ error: 'Request payload too large' });
        return;
      }
      if (bodyErr.type === 'entity.parse.failed' || (err instanceof SyntaxError && bodyErr.status === 400)) {
        res.status(400).json({ error: 'Invalid JSON payload' });
        return;
      }
    }

    const pgCode =
      err instanceof DbQueryError
        ? err.pgCode
        : err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
          ? (err as { code: string }).code
          : undefined;
    const transient =
      (err instanceof DbQueryError && err.isTransient) || isTransientPgError(err);

    if (pgCode === '22021' || pgCode === '22001' || pgCode === '23502') {
      console.warn(`[API INPUT ERROR] ${req.method} ${req.path} (pg=${pgCode})`);
      res.status(400).json({
        error: 'Submitted text contains unsupported characters or exceeds storage limits.',
        code: 'invalid_input',
      });
      return;
    }

    if (pgCode === '42P01' || pgCode === '42703') {
      console.error(`[API SCHEMA ERROR] ${req.method} ${req.path} (pg=${pgCode}):`, err);
      res.status(503).json({
        error: 'Database schema update is required before this feature can respond.',
        code: 'db_schema_outdated',
      });
      return;
    }

    if (transient) {
      console.error(`[API DB UNAVAILABLE] ${req.method} ${req.path} (pg=${pgCode ?? 'none'}):`, err);
      res.status(503).json({
        error: 'Database is temporarily unavailable. Please try again in a moment.',
        code: 'db_unavailable',
      });
      return;
    }

    console.error(`[API ERROR] ${req.method} ${req.path}:`, err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
