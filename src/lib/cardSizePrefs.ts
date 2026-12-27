export type CardSizePreset = 'compact' | 'standard' | 'large' | 'custom';
export type CardAspectOption = '4/5' | '3/4' | '1/1' | '4/3' | '16/9';
export type CardGridColumns = 2 | 3 | 4 | 5 | 6;

export interface CardSizePreferences {
  size: CardSizePreset;
  aspect: CardAspectOption;
  customCols: CardGridColumns;
}

export const CARD_SIZE_STORAGE_KEY = 'compendium-card-size-v1';

export const DEFAULT_CARD_SIZE_PREFS: CardSizePreferences = {
  size: 'standard',
  aspect: '4/5',
  customCols: 4,
};

export const CARD_ASPECT_OPTIONS: Array<{ value: CardAspectOption; label: string; cssClass: string }> = [
  { value: '4/5', label: '4:5 Portrait', cssClass: 'aspect-[4/5]' },
  { value: '3/4', label: '3:4 Tall', cssClass: 'aspect-[3/4]' },
  { value: '1/1', label: '1:1 Square', cssClass: 'aspect-square' },
  { value: '4/3', label: '4:3 Classic', cssClass: 'aspect-[4/3]' },
  { value: '16/9', label: '16:9 Wide', cssClass: 'aspect-video' },
];

export function sanitizeCardSizePrefs(raw: unknown): CardSizePreferences {
  if (!raw || typeof raw !== 'object') return DEFAULT_CARD_SIZE_PREFS;
  const obj = raw as Record<string, unknown>;
  const size: CardSizePreset =
    obj.size === 'compact' || obj.size === 'standard' || obj.size === 'large' || obj.size === 'custom'
      ? obj.size
      : 'standard';
  const aspect: CardAspectOption =
    obj.aspect === '4/5' ||
    obj.aspect === '3/4' ||
    obj.aspect === '1/1' ||
    obj.aspect === '4/3' ||
    obj.aspect === '16/9'
      ? obj.aspect
      : '4/5';
  const colsNum = typeof obj.customCols === 'number' ? Math.round(obj.customCols) : 4;
  const customCols: CardGridColumns =
    colsNum === 2 || colsNum === 3 || colsNum === 4 || colsNum === 5 || colsNum === 6
      ? colsNum
      : 4;
  return { size, aspect, customCols };
}

export function loadCardSizePrefs(): CardSizePreferences {
  if (typeof window === 'undefined') return DEFAULT_CARD_SIZE_PREFS;
  try {
    const raw = window.localStorage.getItem(CARD_SIZE_STORAGE_KEY);
    if (!raw) return DEFAULT_CARD_SIZE_PREFS;
    return sanitizeCardSizePrefs(JSON.parse(raw));
  } catch {
    return DEFAULT_CARD_SIZE_PREFS;
  }
}

export function saveCardSizePrefs(prefs: CardSizePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CARD_SIZE_STORAGE_KEY, JSON.stringify(sanitizeCardSizePrefs(prefs)));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getCardGridClass(
  prefs: CardSizePreferences,
  context: 'catalog' | 'entertainment' = 'catalog',
): string {
  if (prefs.size === 'compact') {
    return context === 'entertainment'
      ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3'
      : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3';
  }
  if (prefs.size === 'large') {
    return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5';
  }
  if (prefs.size === 'custom') {
    const byCols: Record<CardGridColumns, string> = {
      2: 'grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5',
      3: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5',
      4: 'grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4',
      5: 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-3.5',
      6: 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3',
    };
    return byCols[prefs.customCols];
  }
  // Standard (preserves original grid densities)
  return context === 'entertainment'
    ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4'
    : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4';
}

export function getCardAspectClass(prefs: CardSizePreferences): string {
  if (prefs.size === 'compact') return 'aspect-square';
  if (prefs.size === 'large') return 'aspect-[4/5]';
  if (prefs.size === 'custom') {
    return CARD_ASPECT_OPTIONS.find((o) => o.value === prefs.aspect)?.cssClass ?? 'aspect-[4/5]';
  }
  return 'aspect-[4/5]';
}

export function getCardDensity(prefs: CardSizePreferences): 'compact' | 'standard' | 'large' {
  if (prefs.size === 'compact') return 'compact';
  if (prefs.size === 'large') return 'large';
  if (prefs.size === 'custom') {
    if (prefs.customCols >= 6) return 'compact';
    if (prefs.customCols <= 3) return 'large';
  }
  return 'standard';
}
