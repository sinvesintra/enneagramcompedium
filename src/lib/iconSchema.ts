export const ICON_SLOT_IDS = [
  'masthead.emblem',
  'library.house',
  'library.core-types',
  'library.triads',
  'library.tritypes',
  'library.wings',
  'library.instincts',
  'library.perspectives',
  'library.glossary',
  'topbar.themeDark',
  'topbar.themeLight',
  'topbar.mobileMenu',
  'catalog.search',
  'catalog.grid',
  'catalog.table',
  'catalog.download',
  'catalog.compare',
] as const;

export const ICON_PRESET_IDS = [
  'geom-hexad',
  'geom-circle-triangle',
  'geom-diamond',
  'geom-vesica',
  'geom-rings',
  'geom-axis',
  'hexagon',
  'triangle',
  'diamond',
  'orbit',
  'star',
  'sparkles',
  'lightbulb',
  'compass',
  'eye',
  'hourglass',
  'key',
  'landmark',
  'crown',
  'globe',
  'map',
  'target',
  'grid-3x3',
  'layout-grid',
  'layers',
  'arrow-left-right',
  'scale',
  'git-branch',
  'network',
  'waypoints',
  'link-2',
  'hash',
  'flame',
  'zap',
  'wind',
  'heart',
  'shield',
  'sun',
  'moon',
  'book-open',
  'book-marked',
  'bookmark',
  'library',
  'scroll-text',
  'file-text',
  'feather',
  'pen-tool',
  'archive',
  'history',
  'folder-open',
  'palette',
  'users',
  'search',
  'menu',
  'list',
  'table-2',
  'download',
  'edit-3',
] as const;

export type SiteIconSlotId = (typeof ICON_SLOT_IDS)[number];
export type IconPresetId = (typeof ICON_PRESET_IDS)[number];
export type IconValue =
  | { kind: 'preset'; id: IconPresetId }
  | { kind: 'image'; src: string; name?: string };
export type IconOverridesMap = Partial<Record<SiteIconSlotId, IconValue>>;

const iconSlotIds = new Set<string>(ICON_SLOT_IDS);
const iconPresetIds = new Set<string>(ICON_PRESET_IDS);
const MAX_ICON_SRC_LENGTH = 800_000;

export function isSafeCustomIconSrc(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_ICON_SRC_LENGTH) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeIconValue(value: unknown): IconValue | null {
  if (!value || typeof value !== 'object') return null;
  const obj = value as Record<string, unknown>;
  if (
    obj.kind === 'preset' &&
    typeof obj.id === 'string' &&
    iconPresetIds.has(obj.id)
  ) {
    return { kind: 'preset', id: obj.id as IconPresetId };
  }
  if (
    obj.kind === 'image' &&
    typeof obj.src === 'string' &&
    isSafeCustomIconSrc(obj.src)
  ) {
    return {
      kind: 'image',
      src: obj.src.trim(),
      name: typeof obj.name === 'string' ? obj.name.slice(0, 60) : undefined,
    };
  }
  return null;
}

export function sanitizeIconOverrides(value: unknown): IconOverridesMap {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const source = value as Record<string, unknown>;
  const overrides: IconOverridesMap = {};
  for (const slotId of ICON_SLOT_IDS) {
    const safe = sanitizeIconValue(source[slotId]);
    if (safe) overrides[slotId] = safe;
  }
  return overrides;
}

export function isValidIconOverrides(value: unknown): value is IconOverridesMap {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const source = value as Record<string, unknown>;
  return Object.entries(source).every(
    ([slotId, icon]) => iconSlotIds.has(slotId) && sanitizeIconValue(icon) !== null,
  );
}
