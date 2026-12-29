import { auth, authFetch } from './firebase';
import {
  type CarouselAspect,
  type CarouselDeckState,
  type CarouselSlideMeta,
  type CarouselTemplateId,
  type CarouselThemeId,
  type FormatPresetId,
  sanitizeCarouselDeck,
} from './carouselStore';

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

type Unsubscribe = () => void;

const syncListeners = new Set<(snap: StudioSyncSnapshot) => void>();
const deckListeners = new Set<(decks: CloudStudioDeck[]) => void>();
const templateListeners = new Set<(templates: CloudStudioTemplate[]) => void>();
const deckErrorListeners = new Set<(err: Error) => void>();
const templateErrorListeners = new Set<(err: Error) => void>();

let browserOnlineState = typeof navigator !== 'undefined' ? navigator.onLine : true;
let activeWriteCount = 0;
let networkEventsAttached = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let broadcastChannel: BroadcastChannel | null = null;

let cachedDecks: CloudStudioDeck[] = [];
let cachedTemplates: CloudStudioTemplate[] = [];
let inFlightDecksFetch: Promise<CloudStudioDeck[]> | null = null;
let inFlightTemplatesFetch: Promise<CloudStudioTemplate[]> | null = null;

const MAX_CLOUD_BYTES = 1_500_000;
const POLL_INTERVAL_MS = 45_000;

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

function estimateJsonBytes(payload: unknown): number {
  try {
    return new Blob([JSON.stringify(payload)]).size;
  } catch {
    return 0;
  }
}

function requireVerifiedUser(): void {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in to save decks and templates to the cloud.');
  }
  if (!user.emailVerified) {
    throw new Error('Verify your account email before saving to the cloud.');
  }
}

function normalizeDeckRecord(raw: unknown): CloudStudioDeck | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id) return null;
  const deckData = sanitizeCarouselDeck(r.deckData);
  return {
    id: r.id,
    title: typeof r.title === 'string' && r.title.trim() ? r.title.trim() : deckData.deckTitle,
    preset: normalizePreset(r.preset ?? deckData.preset),
    aspect: normalizeAspect(r.aspect ?? deckData.aspect),
    theme: normalizeTheme(r.theme ?? deckData.theme),
    slideCount: deckData.slides.length,
    deckData,
    createdBy: typeof r.createdBy === 'string' ? r.createdBy : '',
    createdByName: typeof r.createdByName === 'string' ? r.createdByName : 'Editor',
    updatedBy: typeof r.updatedBy === 'string' ? r.updatedBy : '',
    createdAtMs: typeof r.createdAtMs === 'number' && Number.isFinite(r.createdAtMs) ? r.createdAtMs : Date.now(),
    updatedAtMs: typeof r.updatedAtMs === 'number' && Number.isFinite(r.updatedAtMs) ? r.updatedAtMs : Date.now(),
  };
}

function normalizeTemplateRecord(raw: unknown): CloudStudioTemplate | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id) return null;
  const wrapped = sanitizeCarouselDeck({
    slides: [r.slideData],
    preset: r.preset,
    theme: r.theme,
  });
  const slideData = wrapped.slides[0];
  if (!slideData) return null;
  return {
    id: r.id,
    name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : 'Saved Template',
    category: normalizeCategory(r.category ?? slideData.template),
    description: typeof r.description === 'string' ? r.description : '',
    preset: normalizePreset(r.preset),
    theme: normalizeTheme(r.theme),
    slideData,
    createdBy: typeof r.createdBy === 'string' ? r.createdBy : '',
    createdByName: typeof r.createdByName === 'string' ? r.createdByName : 'Editor',
    updatedBy: typeof r.updatedBy === 'string' ? r.updatedBy : '',
    createdAtMs: typeof r.createdAtMs === 'number' && Number.isFinite(r.createdAtMs) ? r.createdAtMs : Date.now(),
    updatedAtMs: typeof r.updatedAtMs === 'number' && Number.isFinite(r.updatedAtMs) ? r.updatedAtMs : Date.now(),
  };
}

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
    subscribed: deckListeners.size > 0 || templateListeners.size > 0,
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

function notifyDeckListeners(): void {
  const snapshot = [...cachedDecks];
  for (const listener of deckListeners) {
    try {
      listener(snapshot);
    } catch {
      // Ignore subscriber errors
    }
  }
}

function notifyTemplateListeners(): void {
  const snapshot = [...cachedTemplates];
  for (const listener of templateListeners) {
    try {
      listener(snapshot);
    } catch {
      // Ignore subscriber errors
    }
  }
}

function notifyCrossTabSync(kind: 'decks' | 'templates'): void {
  try {
    broadcastChannel?.postMessage({ type: kind, ts: Date.now() });
  } catch {
    // Ignore BroadcastChannel errors
  }
}

function ensureNetworkEvents(): void {
  if (networkEventsAttached || typeof window === 'undefined') return;
  networkEventsAttached = true;

  window.addEventListener('online', () => {
    browserOnlineState = true;
    emitStudioSync();
    if (auth.currentUser) {
      void refreshStudioCloudSync();
    }
  });
  window.addEventListener('offline', () => {
    browserOnlineState = false;
    syncDecksState.status = cachedDecks.length > 0 ? 'offline' : 'offline';
    syncTemplatesState.status = 'offline';
    emitStudioSync();
  });
  window.addEventListener('focus', () => {
    if (auth.currentUser && (deckListeners.size > 0 || templateListeners.size > 0)) {
      void refreshStudioCloudSync();
    }
  });

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      broadcastChannel = new BroadcastChannel('enneagram-studio-sync');
      broadcastChannel.addEventListener('message', (event) => {
        if (!auth.currentUser) return;
        const msg = event.data as { type?: string } | null;
        if (msg?.type === 'decks') {
          void fetchStudioDecks();
        } else if (msg?.type === 'templates') {
          void fetchStudioTemplates();
        }
      });
    } catch {
      broadcastChannel = null;
    }
  }
}

function syncPollingLifecycle(): void {
  const hasSubscribers = deckListeners.size > 0 || templateListeners.size > 0;
  if (hasSubscribers && !pollTimer && typeof window !== 'undefined') {
    pollTimer = setInterval(() => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        return;
      }
      if (browserOnlineState && auth.currentUser) {
        void refreshStudioCloudSync();
      }
    }, POLL_INTERVAL_MS);
  } else if (!hasSubscribers && pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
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
): Unsubscribe {
  ensureNetworkEvents();
  syncListeners.add(listener);
  listener(getStudioSyncSnapshot());
  return () => {
    syncListeners.delete(listener);
  };
}

async function fetchStudioDecks(): Promise<CloudStudioDeck[]> {
  if (!auth.currentUser) return cachedDecks;
  if (!browserOnlineState) {
    syncDecksState.status = 'offline';
    syncDecksState.fromCache = cachedDecks.length > 0;
    emitStudioSync();
    return cachedDecks;
  }
  if (inFlightDecksFetch) return inFlightDecksFetch;

  syncDecksState.status = 'syncing';
  syncDecksState.error = null;
  emitStudioSync();

  inFlightDecksFetch = (async () => {
    try {
      const data = await authFetch<{ decks?: unknown[] }>('/api/studio/decks');
      const items = (Array.isArray(data.decks) ? data.decks : [])
        .map(normalizeDeckRecord)
        .filter((item): item is CloudStudioDeck => item !== null)
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);

      cachedDecks = items;
      syncDecksState.count = items.length;
      syncDecksState.fromCache = false;
      syncDecksState.hasPendingWrites = false;
      syncDecksState.status = 'synced';
      syncDecksState.lastSyncedAtMs = Date.now();
      syncDecksState.error = null;
      emitStudioSync();
      notifyDeckListeners();
      return items;
    } catch (error) {
      const errObj = error instanceof Error ? error : new Error(String(error));
      syncDecksState.status = browserOnlineState ? 'error' : 'offline';
      syncDecksState.error = errObj.message;
      emitStudioSync();
      for (const listener of deckErrorListeners) {
        try {
          listener(errObj);
        } catch {
          // Ignore
        }
      }
      throw errObj;
    } finally {
      inFlightDecksFetch = null;
    }
  })();

  return inFlightDecksFetch;
}

async function fetchStudioTemplates(): Promise<CloudStudioTemplate[]> {
  if (!auth.currentUser) return cachedTemplates;
  if (!browserOnlineState) {
    syncTemplatesState.status = 'offline';
    syncTemplatesState.fromCache = cachedTemplates.length > 0;
    emitStudioSync();
    return cachedTemplates;
  }
  if (inFlightTemplatesFetch) return inFlightTemplatesFetch;

  syncTemplatesState.status = 'syncing';
  syncTemplatesState.error = null;
  emitStudioSync();

  inFlightTemplatesFetch = (async () => {
    try {
      const data = await authFetch<{ templates?: unknown[] }>('/api/studio/templates');
      const items = (Array.isArray(data.templates) ? data.templates : [])
        .map(normalizeTemplateRecord)
        .filter((item): item is CloudStudioTemplate => item !== null)
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);

      cachedTemplates = items;
      syncTemplatesState.count = items.length;
      syncTemplatesState.fromCache = false;
      syncTemplatesState.hasPendingWrites = false;
      syncTemplatesState.status = 'synced';
      syncTemplatesState.lastSyncedAtMs = Date.now();
      syncTemplatesState.error = null;
      emitStudioSync();
      notifyTemplateListeners();
      return items;
    } catch (error) {
      const errObj = error instanceof Error ? error : new Error(String(error));
      syncTemplatesState.status = browserOnlineState ? 'error' : 'offline';
      syncTemplatesState.error = errObj.message;
      emitStudioSync();
      for (const listener of templateErrorListeners) {
        try {
          listener(errObj);
        } catch {
          // Ignore
        }
      }
      throw errObj;
    } finally {
      inFlightTemplatesFetch = null;
    }
  })();

  return inFlightTemplatesFetch;
}

export async function refreshStudioCloudSync(): Promise<void> {
  if (!auth.currentUser) return;
  await Promise.allSettled([fetchStudioDecks(), fetchStudioTemplates()]);
}

export function subscribeStudioDecks(
  onData: (decks: CloudStudioDeck[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  ensureNetworkEvents();
  if (!auth.currentUser) {
    return () => {};
  }

  deckListeners.add(onData);
  if (onError) deckErrorListeners.add(onError);
  syncPollingLifecycle();

  if (syncDecksState.lastSyncedAtMs !== null) {
    onData([...cachedDecks]);
  }
  void fetchStudioDecks().catch(() => {
    // Error already dispatched to deckErrorListeners
  });

  return () => {
    deckListeners.delete(onData);
    if (onError) deckErrorListeners.delete(onError);
    syncPollingLifecycle();
    emitStudioSync();
  };
}

export async function saveStudioDeckToCloud(
  deck: CarouselDeckState,
  options: { existingId?: string | null; title?: string } = {},
): Promise<CloudStudioDeck> {
  requireVerifiedUser();
  const sanitized = sanitizeCarouselDeck(deck);
  const title =
    (options.title ?? sanitized.deckTitle ?? 'Untitled Deck').trim().slice(0, 120) ||
    'Untitled Deck';
  const normalizedDeck = stripUndefinedDeep({
    ...sanitized,
    deckTitle: title,
  });

  if (normalizedDeck.slides.length < 1 || normalizedDeck.slides.length > 20) {
    throw new Error('Decks must contain between 1 and 20 slides to save to the cloud.');
  }

  if (estimateJsonBytes(normalizedDeck) > MAX_CLOUD_BYTES) {
    throw new Error(
      'This deck is too large for cloud sync (limit ~1.5 MB). Remove extra text layers or split it into two decks.',
    );
  }

  const hasValidExistingId =
    Boolean(options.existingId) && /^[a-zA-Z0-9_-]{1,128}$/.test(options.existingId!);

  beginStudioWrite();
  syncDecksState.hasPendingWrites = true;
  emitStudioSync();

  try {
    const data = hasValidExistingId
      ? await authFetch<{ deck: unknown }>(
          `/api/studio/decks/${encodeURIComponent(options.existingId!)}`,
          {
            method: 'PUT',
            body: JSON.stringify({ deck: normalizedDeck, title }),
          },
        )
      : await authFetch<{ deck: unknown }>('/api/studio/decks', {
          method: 'POST',
          body: JSON.stringify({ deck: normalizedDeck, title }),
        });

    const saved = normalizeDeckRecord(data.deck);
    if (!saved) {
      throw new Error('Invalid deck response from cloud server.');
    }

    cachedDecks = [saved, ...cachedDecks.filter((item) => item.id !== saved.id)].sort(
      (a, b) => b.updatedAtMs - a.updatedAtMs,
    );
    syncDecksState.count = cachedDecks.length;
    syncDecksState.fromCache = false;
    syncDecksState.hasPendingWrites = false;
    syncDecksState.status = 'synced';
    syncDecksState.lastSyncedAtMs = Date.now();
    syncDecksState.error = null;
    notifyDeckListeners();
    notifyCrossTabSync('decks');
    return saved;
  } catch (error) {
    syncDecksState.hasPendingWrites = false;
    syncDecksState.status = browserOnlineState ? 'error' : 'offline';
    syncDecksState.error = error instanceof Error ? error.message : String(error);
    throw error;
  } finally {
    endStudioWrite();
  }
}

export async function deleteStudioDeckFromCloud(deckId: string): Promise<void> {
  requireVerifiedUser();
  if (!deckId || !/^[a-zA-Z0-9_-]{1,128}$/.test(deckId)) {
    throw new Error('Invalid cloud deck ID.');
  }

  beginStudioWrite();
  syncDecksState.hasPendingWrites = true;
  emitStudioSync();

  try {
    await authFetch<{ ok: boolean }>(`/api/studio/decks/${encodeURIComponent(deckId)}`, {
      method: 'DELETE',
    });

    cachedDecks = cachedDecks.filter((item) => item.id !== deckId);
    syncDecksState.count = cachedDecks.length;
    syncDecksState.fromCache = false;
    syncDecksState.hasPendingWrites = false;
    syncDecksState.status = 'synced';
    syncDecksState.lastSyncedAtMs = Date.now();
    syncDecksState.error = null;
    notifyDeckListeners();
    notifyCrossTabSync('decks');
  } catch (error) {
    syncDecksState.hasPendingWrites = false;
    syncDecksState.status = browserOnlineState ? 'error' : 'offline';
    syncDecksState.error = error instanceof Error ? error.message : String(error);
    throw error;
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

  templateListeners.add(onData);
  if (onError) templateErrorListeners.add(onError);
  syncPollingLifecycle();

  if (syncTemplatesState.lastSyncedAtMs !== null) {
    onData([...cachedTemplates]);
  }
  void fetchStudioTemplates().catch(() => {
    // Error already dispatched to templateErrorListeners
  });

  return () => {
    templateListeners.delete(onData);
    if (onError) templateErrorListeners.delete(onError);
    syncPollingLifecycle();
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
  requireVerifiedUser();
  const cleanName = meta.name.trim().slice(0, 80);
  if (!cleanName) {
    throw new Error('Give the template a name before saving.');
  }
  const description = (meta.description ?? '').trim().slice(0, 240);
  const sanitizedDeck = sanitizeCarouselDeck({
    slides: [slide],
    preset: meta.preset,
    theme: meta.theme,
  });
  const slideData = stripUndefinedDeep(sanitizedDeck.slides[0]);
  const preset = normalizePreset(meta.preset);
  const theme = normalizeTheme(meta.theme);

  if (estimateJsonBytes(slideData) > MAX_CLOUD_BYTES) {
    throw new Error('This template is too large to save to the cloud.');
  }

  beginStudioWrite();
  syncTemplatesState.hasPendingWrites = true;
  emitStudioSync();

  try {
    const data = await authFetch<{ template: unknown }>('/api/studio/templates', {
      method: 'POST',
      body: JSON.stringify({
        slide: slideData,
        name: cleanName,
        description,
        preset,
        theme,
      }),
    });

    const saved = normalizeTemplateRecord(data.template);
    if (!saved) {
      throw new Error('Invalid template response from cloud server.');
    }

    cachedTemplates = [
      saved,
      ...cachedTemplates.filter((item) => item.id !== saved.id),
    ].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    syncTemplatesState.count = cachedTemplates.length;
    syncTemplatesState.fromCache = false;
    syncTemplatesState.hasPendingWrites = false;
    syncTemplatesState.status = 'synced';
    syncTemplatesState.lastSyncedAtMs = Date.now();
    syncTemplatesState.error = null;
    notifyTemplateListeners();
    notifyCrossTabSync('templates');
    return saved;
  } catch (error) {
    syncTemplatesState.hasPendingWrites = false;
    syncTemplatesState.status = browserOnlineState ? 'error' : 'offline';
    syncTemplatesState.error = error instanceof Error ? error.message : String(error);
    throw error;
  } finally {
    endStudioWrite();
  }
}

export async function deleteStudioTemplateFromCloud(templateId: string): Promise<void> {
  requireVerifiedUser();
  if (!templateId || !/^[a-zA-Z0-9_-]{1,128}$/.test(templateId)) {
    throw new Error('Invalid cloud template ID.');
  }

  beginStudioWrite();
  syncTemplatesState.hasPendingWrites = true;
  emitStudioSync();

  try {
    await authFetch<{ ok: boolean }>(`/api/studio/templates/${encodeURIComponent(templateId)}`, {
      method: 'DELETE',
    });

    cachedTemplates = cachedTemplates.filter((item) => item.id !== templateId);
    syncTemplatesState.count = cachedTemplates.length;
    syncTemplatesState.fromCache = false;
    syncTemplatesState.hasPendingWrites = false;
    syncTemplatesState.status = 'synced';
    syncTemplatesState.lastSyncedAtMs = Date.now();
    syncTemplatesState.error = null;
    notifyTemplateListeners();
    notifyCrossTabSync('templates');
  } catch (error) {
    syncTemplatesState.hasPendingWrites = false;
    syncTemplatesState.status = browserOnlineState ? 'error' : 'offline';
    syncTemplatesState.error = error instanceof Error ? error.message : String(error);
    throw error;
  } finally {
    endStudioWrite();
  }
}
