import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { app, auth } from './firebase';
import {
  type CarouselAspect,
  type CarouselDeckState,
  type CarouselSlideMeta,
  type CarouselTemplateId,
  type CarouselThemeId,
  type FormatPresetId,
  sanitizeCarouselDeck,
} from './carouselStore';

export const studioDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testStudioFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(studioDb, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export interface CloudStudioDeck {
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

export type SyncConnectionState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface StudioCollectionSyncState {
  status: SyncConnectionState;
  count: number;
  fromCache: boolean;
  hasPendingWrites: boolean;
  lastSyncedAtMs: number | null;
  error: string | null;
}

export interface StudioSyncSnapshot {
  overall: SyncConnectionState;
  browserOnline: boolean;
  subscribed: boolean;
  activeWrites: number;
  decks: StudioCollectionSyncState;
  templates: StudioCollectionSyncState;
  lastSyncedAtMs: number | null;
}

const syncListeners = new Set<(snap: StudioSyncSnapshot) => void>();

let browserOnlineState = typeof navigator !== 'undefined' ? navigator.onLine : true;
let activeDeckListeners = 0;
let activeTemplateListeners = 0;
let activeWriteCount = 0;
let networkEventsAttached = false;

const syncDecksState: StudioCollectionSyncState = {
  status: 'idle',
  count: 0,
  fromCache: false,
  hasPendingWrites: false,
  lastSyncedAtMs: null,
  error: null,
};

const syncTemplatesState: StudioCollectionSyncState = {
  status: 'idle',
  count: 0,
  fromCache: false,
  hasPendingWrites: false,
  lastSyncedAtMs: null,
  error: null,
};

function computeOverallSyncState(): SyncConnectionState {
  if (!browserOnlineState) return 'offline';
  if (activeWriteCount > 0) return 'syncing';
  if (syncDecksState.status === 'error' || syncTemplatesState.status === 'error') return 'error';
  if (syncDecksState.status === 'syncing' || syncTemplatesState.status === 'syncing') return 'syncing';
  if (syncDecksState.status === 'offline' || syncTemplatesState.status === 'offline') return 'offline';
  if (syncDecksState.status === 'synced' || syncTemplatesState.status === 'synced') return 'synced';
  return 'idle';
}

export function getStudioSyncSnapshot(): StudioSyncSnapshot {
  const lastDeck = syncDecksState.lastSyncedAtMs ?? 0;
  const lastTpl = syncTemplatesState.lastSyncedAtMs ?? 0;
  const latest = Math.max(lastDeck, lastTpl);
  return {
    overall: computeOverallSyncState(),
    browserOnline: browserOnlineState,
    subscribed: activeDeckListeners > 0 || activeTemplateListeners > 0,
    activeWrites: activeWriteCount,
    decks: { ...syncDecksState },
    templates: { ...syncTemplatesState },
    lastSyncedAtMs: latest > 0 ? latest : null,
  };
}

function emitStudioSync(): void {
  const snap = getStudioSyncSnapshot();
  for (const listener of syncListeners) {
    try {
      listener(snap);
    } catch {
      // Ignore subscriber errors
    }
  }
}

function ensureNetworkEvents(): void {
  if (networkEventsAttached || typeof window === 'undefined') return;
  networkEventsAttached = true;
  window.addEventListener('online', () => {
    browserOnlineState = true;
    emitStudioSync();
  });
  window.addEventListener('offline', () => {
    browserOnlineState = false;
    emitStudioSync();
  });
}

function beginStudioWrite(): void {
  activeWriteCount += 1;
  emitStudioSync();
}

function endStudioWrite(): void {
  activeWriteCount = Math.max(0, activeWriteCount - 1);
  emitStudioSync();
}

export function subscribeStudioSyncState(
  listener: (snap: StudioSyncSnapshot) => void,
): () => void {
  ensureNetworkEvents();
  syncListeners.add(listener);
  listener(getStudioSyncSnapshot());
  return () => {
    syncListeners.delete(listener);
  };
}

export interface CloudStudioTemplate {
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

const VALID_PRESETS = new Set<FormatPresetId>([
  'ig-carousel',
  'ig-story',
  'yt-classic',
  'yt-thumb',
  'yt-short',
  'yt-endcard',
  'custom',
]);

const VALID_ASPECTS = new Set<CarouselAspect>(['4:5', '1:1']);
const VALID_THEMES = new Set<CarouselThemeId>(['light', 'sepia', 'dark']);
const VALID_CATEGORIES = new Set<CarouselTemplateId>([
  'cover',
  'single',
  'featuring',
  'welcome',
  'comparison',
  'quote',
  'closing',
  'field-note',
  'index-checklist',
  'triad-matrix',
  'before-after',
  'portrait-frame',
  'pull-quote',
]);

const DECKS_COLLECTION = 'studioDecks';
const TEMPLATES_COLLECTION = 'studioTemplates';
const MAX_DOC_BYTES = 850_000;

function makeDocId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'doc';
  const rand = Math.random().toString(36).slice(2, 9);
  return `${safePrefix}-${Date.now().toString(36)}-${rand}`.slice(0, 128);
}

function getCreatorDisplayName(): string {
  const raw = auth.currentUser?.displayName?.trim() || 'Editor';
  return raw.slice(0, 120);
}

function requireVerifiedUid(): string {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in to save decks and templates to the cloud.');
  }
  if (!user.emailVerified) {
    throw new Error('Verify your account email before saving to the cloud.');
  }
  return user.uid;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefinedDeep(val);
      }
    }
    return out as T;
  }
  return value;
}

function toMs(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return Date.now();
}

function normalizePreset(value: unknown): FormatPresetId {
  return typeof value === 'string' && VALID_PRESETS.has(value as FormatPresetId)
    ? (value as FormatPresetId)
    : 'ig-carousel';
}

function normalizeAspect(value: unknown): CarouselAspect {
  return typeof value === 'string' && VALID_ASPECTS.has(value as CarouselAspect)
    ? (value as CarouselAspect)
    : '4:5';
}

function normalizeTheme(value: unknown): CarouselThemeId {
  return typeof value === 'string' && VALID_THEMES.has(value as CarouselThemeId)
    ? (value as CarouselThemeId)
    : 'light';
}

function normalizeCategory(value: unknown): CarouselTemplateId {
  return typeof value === 'string' && VALID_CATEGORIES.has(value as CarouselTemplateId)
    ? (value as CarouselTemplateId)
    : 'single';
}

function estimateJsonBytes(payload: unknown): number {
  try {
    return new Blob([JSON.stringify(payload)]).size;
  } catch {
    return 0;
  }
}

export function subscribeStudioDecks(
  onData: (decks: CloudStudioDeck[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  ensureNetworkEvents();
  if (!auth.currentUser) {
    return () => {};
  }
  activeDeckListeners += 1;
  syncDecksState.status = browserOnlineState ? 'syncing' : 'offline';
  syncDecksState.error = null;
  emitStudioSync();

  void testStudioFirestoreConnection();
  const q = query(
    collection(studioDb, DECKS_COLLECTION),
    orderBy('updatedAt', 'desc'),
    limit(50),
  );
  const unsub = onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const decks: CloudStudioDeck[] = [];
      for (const docSnap of snapshot.docs) {
        const raw = docSnap.data({ serverTimestamps: 'estimate' }) as Record<string, unknown>;
        const rawDeck = raw.deckData;
        if (!rawDeck || typeof rawDeck !== 'object') continue;
        const deckData = sanitizeCarouselDeck(rawDeck);
        decks.push({
          id: docSnap.id,
          title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : deckData.deckTitle,
          preset: normalizePreset(raw.preset ?? deckData.preset),
          aspect: normalizeAspect(raw.aspect ?? deckData.aspect),
          theme: normalizeTheme(raw.theme ?? deckData.theme),
          slideCount: deckData.slides.length,
          deckData,
          createdBy: typeof raw.createdBy === 'string' ? raw.createdBy : '',
          createdByName: typeof raw.createdByName === 'string' ? raw.createdByName : 'Editor',
          updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : '',
          createdAtMs: toMs(raw.createdAt),
          updatedAtMs: toMs(raw.updatedAt),
        });
      }
      const { fromCache, hasPendingWrites } = snapshot.metadata;
      syncDecksState.count = decks.length;
      syncDecksState.fromCache = fromCache;
      syncDecksState.hasPendingWrites = hasPendingWrites;
      syncDecksState.error = null;
      if (!browserOnlineState || (fromCache && !hasPendingWrites)) {
        syncDecksState.status = 'offline';
      } else if (hasPendingWrites) {
        syncDecksState.status = 'syncing';
      } else {
        syncDecksState.status = 'synced';
        syncDecksState.lastSyncedAtMs = Date.now();
      }
      emitStudioSync();
      onData(decks);
    },
    (error) => {
      const message = error instanceof Error ? error.message : String(error);
      syncDecksState.status = browserOnlineState ? 'error' : 'offline';
      syncDecksState.error = message;
      emitStudioSync();
      try {
        handleFirestoreError(error, OperationType.LIST, DECKS_COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
  return () => {
    activeDeckListeners = Math.max(0, activeDeckListeners - 1);
    unsub();
    emitStudioSync();
  };
}

export async function saveStudioDeckToCloud(
  deck: CarouselDeckState,
  options: { existingId?: string | null; title?: string } = {},
): Promise<CloudStudioDeck> {
  const uid = requireVerifiedUid();
  const sanitized = sanitizeCarouselDeck(deck);
  const title = (options.title ?? sanitized.deckTitle ?? 'Untitled Deck').trim().slice(0, 120) || 'Untitled Deck';
  const normalizedDeck = stripUndefinedDeep({
    ...sanitized,
    deckTitle: title,
  });

  if (normalizedDeck.slides.length < 1 || normalizedDeck.slides.length > 20) {
    throw new Error('Decks must contain between 1 and 20 slides to save to the cloud.');
  }

  const sizeBytes = estimateJsonBytes(normalizedDeck);
  if (sizeBytes > MAX_DOC_BYTES) {
    throw new Error('This deck is too large for cloud sync (limit ~850 KB). Remove extra text layers or split it into two decks.');
  }

  const preset = normalizePreset(normalizedDeck.preset);
  const aspect = normalizeAspect(normalizedDeck.aspect);
  const theme = normalizeTheme(normalizedDeck.theme);
  const slideCount = normalizedDeck.slides.length;
  const targetId =
    options.existingId && /^[a-zA-Z0-9_-]{1,128}$/.test(options.existingId)
      ? options.existingId
      : makeDocId('deck');
  const path = `${DECKS_COLLECTION}/${targetId}`;
  const docRef = doc(studioDb, DECKS_COLLECTION, targetId);

  beginStudioWrite();
  try {
    if (options.existingId) {
      await updateDoc(docRef, {
        title,
        preset,
        aspect,
        theme,
        slideCount,
        deckData: normalizedDeck,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id: targetId,
        title,
        preset,
        aspect,
        theme,
        slideCount,
        deckData: normalizedDeck,
        createdBy: uid,
        createdByName: getCreatorDisplayName(),
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    syncDecksState.lastSyncedAtMs = Date.now();
    syncDecksState.error = null;
  } catch (error) {
    syncDecksState.status = browserOnlineState ? 'error' : 'offline';
    syncDecksState.error = error instanceof Error ? error.message : String(error);
    handleFirestoreError(
      error,
      options.existingId ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  } finally {
    endStudioWrite();
  }

  const now = Date.now();
  return {
    id: targetId,
    title,
    preset,
    aspect,
    theme,
    slideCount,
    deckData: normalizedDeck,
    createdBy: uid,
    createdByName: getCreatorDisplayName(),
    updatedBy: uid,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export async function deleteStudioDeckFromCloud(deckId: string): Promise<void> {
  requireVerifiedUid();
  if (!deckId || !/^[a-zA-Z0-9_-]{1,128}$/.test(deckId)) {
    throw new Error('Invalid cloud deck ID.');
  }
  const path = `${DECKS_COLLECTION}/${deckId}`;
  beginStudioWrite();
  try {
    await deleteDoc(doc(studioDb, DECKS_COLLECTION, deckId));
    syncDecksState.lastSyncedAtMs = Date.now();
    syncDecksState.error = null;
  } catch (error) {
    syncDecksState.status = browserOnlineState ? 'error' : 'offline';
    syncDecksState.error = error instanceof Error ? error.message : String(error);
    handleFirestoreError(error, OperationType.DELETE, path);
  } finally {
    endStudioWrite();
  }
}

export function subscribeStudioTemplates(
  onData: (templates: CloudStudioTemplate[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  ensureNetworkEvents();
  if (!auth.currentUser) {
    return () => {};
  }
  activeTemplateListeners += 1;
  syncTemplatesState.status = browserOnlineState ? 'syncing' : 'offline';
  syncTemplatesState.error = null;
  emitStudioSync();

  void testStudioFirestoreConnection();
  const q = query(
    collection(studioDb, TEMPLATES_COLLECTION),
    orderBy('updatedAt', 'desc'),
    limit(50),
  );
  const unsub = onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const items: CloudStudioTemplate[] = [];
      for (const docSnap of snapshot.docs) {
        const raw = docSnap.data({ serverTimestamps: 'estimate' }) as Record<string, unknown>;
        const rawSlide = raw.slideData;
        if (!rawSlide || typeof rawSlide !== 'object') continue;
        const wrapped = sanitizeCarouselDeck({ slides: [rawSlide] });
        const slideData = wrapped.slides[0];
        if (!slideData) continue;
        items.push({
          id: docSnap.id,
          name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Saved Template',
          category: normalizeCategory(raw.category ?? slideData.template),
          description: typeof raw.description === 'string' ? raw.description : '',
          preset: normalizePreset(raw.preset),
          theme: normalizeTheme(raw.theme),
          slideData,
          createdBy: typeof raw.createdBy === 'string' ? raw.createdBy : '',
          createdByName: typeof raw.createdByName === 'string' ? raw.createdByName : 'Editor',
          updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : '',
          createdAtMs: toMs(raw.createdAt),
          updatedAtMs: toMs(raw.updatedAt),
        });
      }
      const { fromCache, hasPendingWrites } = snapshot.metadata;
      syncTemplatesState.count = items.length;
      syncTemplatesState.fromCache = fromCache;
      syncTemplatesState.hasPendingWrites = hasPendingWrites;
      syncTemplatesState.error = null;
      if (!browserOnlineState || (fromCache && !hasPendingWrites)) {
        syncTemplatesState.status = 'offline';
      } else if (hasPendingWrites) {
        syncTemplatesState.status = 'syncing';
      } else {
        syncTemplatesState.status = 'synced';
        syncTemplatesState.lastSyncedAtMs = Date.now();
      }
      emitStudioSync();
      onData(items);
    },
    (error) => {
      const message = error instanceof Error ? error.message : String(error);
      syncTemplatesState.status = browserOnlineState ? 'error' : 'offline';
      syncTemplatesState.error = message;
      emitStudioSync();
      try {
        handleFirestoreError(error, OperationType.LIST, TEMPLATES_COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
  return () => {
    activeTemplateListeners = Math.max(0, activeTemplateListeners - 1);
    unsub();
    emitStudioSync();
  };
}

export async function saveStudioTemplateToCloud(
  slide: CarouselSlideMeta,
  meta: {
    name: string;
    description?: string;
    preset: FormatPresetId;
    theme: CarouselThemeId;
  },
): Promise<CloudStudioTemplate> {
  const uid = requireVerifiedUid();
  const cleanName = meta.name.trim().slice(0, 80);
  if (!cleanName) {
    throw new Error('Give the template a name before saving.');
  }
  const description = (meta.description ?? '').trim().slice(0, 240);
  const sanitizedDeck = sanitizeCarouselDeck({ slides: [slide], preset: meta.preset, theme: meta.theme });
  const slideData = stripUndefinedDeep(sanitizedDeck.slides[0]);
  const category = normalizeCategory(slideData.template);
  const preset = normalizePreset(meta.preset);
  const theme = normalizeTheme(meta.theme);

  if (estimateJsonBytes(slideData) > MAX_DOC_BYTES) {
    throw new Error('This template is too large to save to the cloud.');
  }

  const targetId = makeDocId('tpl');
  const path = `${TEMPLATES_COLLECTION}/${targetId}`;

  beginStudioWrite();
  try {
    await setDoc(doc(studioDb, TEMPLATES_COLLECTION, targetId), {
      id: targetId,
      name: cleanName,
      category,
      description,
      preset,
      theme,
      slideData,
      createdBy: uid,
      createdByName: getCreatorDisplayName(),
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    syncTemplatesState.lastSyncedAtMs = Date.now();
    syncTemplatesState.error = null;
  } catch (error) {
    syncTemplatesState.status = browserOnlineState ? 'error' : 'offline';
    syncTemplatesState.error = error instanceof Error ? error.message : String(error);
    handleFirestoreError(error, OperationType.CREATE, path);
  } finally {
    endStudioWrite();
  }

  const now = Date.now();
  return {
    id: targetId,
    name: cleanName,
    category,
    description,
    preset,
    theme,
    slideData,
    createdBy: uid,
    createdByName: getCreatorDisplayName(),
    updatedBy: uid,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export async function deleteStudioTemplateFromCloud(templateId: string): Promise<void> {
  requireVerifiedUid();
  if (!templateId || !/^[a-zA-Z0-9_-]{1,128}$/.test(templateId)) {
    throw new Error('Invalid cloud template ID.');
  }
  const path = `${TEMPLATES_COLLECTION}/${templateId}`;
  beginStudioWrite();
  try {
    await deleteDoc(doc(studioDb, TEMPLATES_COLLECTION, templateId));
    syncTemplatesState.lastSyncedAtMs = Date.now();
    syncTemplatesState.error = null;
  } catch (error) {
    syncTemplatesState.status = browserOnlineState ? 'error' : 'offline';
    syncTemplatesState.error = error instanceof Error ? error.message : String(error);
    handleFirestoreError(error, OperationType.DELETE, path);
  } finally {
    endStudioWrite();
  }
}
