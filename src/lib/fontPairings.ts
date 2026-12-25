import { useEffect, useState } from 'react';

export const PUBLICATION_FONT_STORAGE_KEY = 'compendium_publication_font_v1';
export const PUBLICATION_FONT_EVENT = 'compendium-publication-font-changed';

export type FontPairingId =
  | 'compendium-default'
  | 'broadsheet-chronicle'
  | 'morning-dispatch'
  | 'ledger-wire'
  | 'continental-folio';

export type StudioFontPairingId = 'publication' | FontPairingId;

export interface FontPairingDef {
  id: FontPairingId;
  name: string;
  tagline: string;
  displayLabel: string;
  bodyLabel: string;
  monoLabel: string;
  displayCss: string;
  bodyCss: string;
  monoCss: string;
  /** Font families passed to Canvas 2D ctx.font */
  canvasDisplayStack: string;
  canvasBodyStack: string;
  canvasMonoStack: string;
  /** Display family + size adjustment multiplier so headlines balance cleanly across faces */
  displayScale: number;
  bodyScale: number;
  /** Active pairing Google Fonts stylesheet URL (null when already bundled in index.html) */
  googleFontsUrl: string | null;
  /** Family names to await via document.fonts.load */
  displayFamilyName: string;
  bodyFamilyName: string;
}

const MONO_CSS = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
const DEFAULT_GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&display=swap';

export const FONT_PAIRINGS: readonly FontPairingDef[] = [
  {
    id: 'compendium-default',
    name: 'Compendium Classic',
    tagline: 'Original broadsheet serif pairing with crisp technical mono metadata.',
    displayLabel: 'Newsreader',
    bodyLabel: 'Source Serif 4',
    monoLabel: 'IBM Plex Mono',
    displayCss: '"Newsreader", "Source Serif 4", Georgia, "Times New Roman", serif',
    bodyCss: '"Source Serif 4", "Newsreader", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"Newsreader", "Source Serif 4", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Source Serif 4", "Newsreader", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 1,
    bodyScale: 1,
    googleFontsUrl: DEFAULT_GOOGLE_FONTS_URL,
    displayFamilyName: 'Newsreader',
    bodyFamilyName: 'Source Serif 4',
  },
  {
    id: 'broadsheet-chronicle',
    name: 'Broadsheet Chronicle',
    tagline: 'Literary editorial headline with warm calligraphic Lora text.',
    displayLabel: 'Newsreader',
    bodyLabel: 'Lora',
    monoLabel: 'IBM Plex Mono',
    displayCss: '"Newsreader", "Lora", Georgia, "Times New Roman", serif',
    bodyCss: '"Lora", "Newsreader", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"Newsreader", "Lora", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Lora", "Newsreader", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 1,
    bodyScale: 0.98,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Lora:ital,wght@0,400..700;1,400..600&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap',
    displayFamilyName: 'Newsreader',
    bodyFamilyName: 'Lora',
  },
  {
    id: 'morning-dispatch',
    name: 'Morning Dispatch',
    tagline: 'High-contrast 18th-century display titling paired with grounded Source Serif.',
    displayLabel: 'Playfair Display',
    bodyLabel: 'Source Serif 4',
    monoLabel: 'IBM Plex Mono',
    displayCss: '"Playfair Display", "Source Serif 4", Georgia, "Times New Roman", serif',
    bodyCss: '"Source Serif 4", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"Playfair Display", "Source Serif 4", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Source Serif 4", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 0.96,
    bodyScale: 1,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,500..700;1,500..700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&display=swap',
    displayFamilyName: 'Playfair Display',
    bodyFamilyName: 'Source Serif 4',
  },
  {
    id: 'ledger-wire',
    name: 'Ledger & Wire',
    tagline: 'Structured slab-leaning IBM Plex Serif headings with crisp Newsreader body.',
    displayLabel: 'IBM Plex Serif',
    bodyLabel: 'Newsreader',
    monoLabel: 'IBM Plex Mono',
    displayCss: '"IBM Plex Serif", "Newsreader", Georgia, "Times New Roman", serif',
    bodyCss: '"Newsreader", "IBM Plex Serif", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"IBM Plex Serif", "Newsreader", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Newsreader", "IBM Plex Serif", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 0.94,
    bodyScale: 1.02,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Serif:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap',
    displayFamilyName: 'IBM Plex Serif',
    bodyFamilyName: 'Newsreader',
  },
  {
    id: 'continental-folio',
    name: 'Continental Folio',
    tagline: 'Refined archival Garamond display set over sturdy Libre Baskerville copy.',
    displayLabel: 'Cormorant Garamond',
    bodyLabel: 'Libre Baskerville',
    monoLabel: 'IBM Plex Mono',
    displayCss: '"Cormorant Garamond", "Libre Baskerville", Georgia, "Times New Roman", serif',
    bodyCss: '"Libre Baskerville", "Source Serif 4", Georgia, "Times New Roman", serif',
    monoCss: MONO_CSS,
    canvasDisplayStack: '"Cormorant Garamond", "Libre Baskerville", Georgia, "Times New Roman", serif',
    canvasBodyStack: '"Libre Baskerville", "Source Serif 4", Georgia, "Times New Roman", serif',
    canvasMonoStack: MONO_CSS,
    displayScale: 1.06,
    bodyScale: 0.92,
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=IBM+Plex+Mono:wght@400;500&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&display=swap',
    displayFamilyName: 'Cormorant Garamond',
    bodyFamilyName: 'Libre Baskerville',
  },
];

export const FONT_PAIRING_MAP: Record<FontPairingId, FontPairingDef> = Object.fromEntries(
  FONT_PAIRINGS.map((p) => [p.id, p]),
) as Record<FontPairingId, FontPairingDef>;

export const DEFAULT_FONT_PAIRING_ID: FontPairingId = 'compendium-default';

const LINK_ELEMENT_ID = 'compendium-active-font-pairing';

export function isFontPairingId(val: unknown): val is FontPairingId {
  return typeof val === 'string' && val in FONT_PAIRING_MAP;
}

export function sanitizeFontPairingId(
  val: unknown,
  fallback: FontPairingId = DEFAULT_FONT_PAIRING_ID,
): FontPairingId {
  return isFontPairingId(val) ? val : fallback;
}

export function sanitizeStudioFontPairingId(val: unknown): StudioFontPairingId {
  if (val === 'publication') return 'publication';
  return isFontPairingId(val) ? val : 'publication';
}

export function getFontPairingDef(id: FontPairingId | StudioFontPairingId | undefined): FontPairingDef {
  if (!id || id === 'publication') {
    return FONT_PAIRING_MAP[loadPublicationFontPairing()];
  }
  return FONT_PAIRING_MAP[id] ?? FONT_PAIRING_MAP[DEFAULT_FONT_PAIRING_ID];
}

export function ensureFontPairingStylesheet(id: FontPairingId): void {
  if (typeof document === 'undefined') return;
  const def = FONT_PAIRING_MAP[id] ?? FONT_PAIRING_MAP[DEFAULT_FONT_PAIRING_ID];
  if (!def.googleFontsUrl) return;

  let link = document.getElementById(LINK_ELEMENT_ID) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = LINK_ELEMENT_ID;
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  if (link.getAttribute('href') !== def.googleFontsUrl) {
    link.setAttribute('href', def.googleFontsUrl);
  }
}

const STUDIO_LINK_ELEMENT_ID = 'compendium-studio-font-pairing';

export async function loadFontPairingFonts(id: FontPairingId): Promise<void> {
  const def = FONT_PAIRING_MAP[id] ?? FONT_PAIRING_MAP[DEFAULT_FONT_PAIRING_ID];
  if (typeof document === 'undefined') return;
  const activePub = loadPublicationFontPairing();
  if (def.id === activePub) {
    ensureFontPairingStylesheet(def.id);
  } else if (def.googleFontsUrl) {
    const linkId = `${STUDIO_LINK_ELEMENT_ID}-${def.id}`;
    let link = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = def.googleFontsUrl;
      document.head.appendChild(link);
    }
  }
  if (!('fonts' in document)) return;

  try {
    await Promise.all([
      document.fonts.load(`600 40px "${def.displayFamilyName}"`),
      document.fonts.load(`700 48px "${def.displayFamilyName}"`),
      document.fonts.load(`400 24px "${def.bodyFamilyName}"`),
      document.fonts.load(`500 24px "${def.bodyFamilyName}"`),
      document.fonts.load(`italic 500 36px "${def.bodyFamilyName}"`),
      document.fonts.load('500 18px "IBM Plex Mono"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Font faces unavailable offline; fallback serifs remain valid
  }
}

const PREVIEW_LINK_ELEMENT_ID = 'compendium-preview-font-pairing';

export async function preloadPreviewFontPairing(id: FontPairingId): Promise<void> {
  const def = FONT_PAIRING_MAP[id] ?? FONT_PAIRING_MAP[DEFAULT_FONT_PAIRING_ID];
  if (typeof document === 'undefined') return;
  if (def.googleFontsUrl) {
    let link = document.getElementById(PREVIEW_LINK_ELEMENT_ID) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = PREVIEW_LINK_ELEMENT_ID;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== def.googleFontsUrl) {
      link.setAttribute('href', def.googleFontsUrl);
    }
  }
  if (!('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load(`600 40px "${def.displayFamilyName}"`),
      document.fonts.load(`700 48px "${def.displayFamilyName}"`),
      document.fonts.load(`400 24px "${def.bodyFamilyName}"`),
      document.fonts.load(`500 24px "${def.bodyFamilyName}"`),
      document.fonts.load(`italic 500 36px "${def.bodyFamilyName}"`),
      document.fonts.load('500 18px "IBM Plex Mono"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Fallback serifs remain valid
  }
}

export function clearPreviewFontPairing(): void {
  if (typeof document === 'undefined') return;
  const link = document.getElementById(PREVIEW_LINK_ELEMENT_ID);
  if (link?.parentNode) link.parentNode.removeChild(link);
}

export function applyFontPairingToDocument(id: FontPairingId): void {
  if (typeof document === 'undefined') return;
  const def = FONT_PAIRING_MAP[id] ?? FONT_PAIRING_MAP[DEFAULT_FONT_PAIRING_ID];
  ensureFontPairingStylesheet(def.id);
  const root = document.documentElement;
  root.style.setProperty('--font-masthead', def.displayCss);
  root.style.setProperty('--font-serif', def.bodyCss);
  root.style.setProperty('--font-sans', def.bodyCss);
  root.style.setProperty('--font-mono', def.monoCss);
  root.dataset.fontPairing = def.id;
}

export function loadPublicationFontPairing(): FontPairingId {
  if (typeof window === 'undefined') return DEFAULT_FONT_PAIRING_ID;
  try {
    const raw = window.localStorage.getItem(PUBLICATION_FONT_STORAGE_KEY);
    return sanitizeFontPairingId(raw);
  } catch {
    return DEFAULT_FONT_PAIRING_ID;
  }
}

export function savePublicationFontPairing(id: FontPairingId): FontPairingId {
  const safe = sanitizeFontPairingId(id);
  try {
    if (safe === DEFAULT_FONT_PAIRING_ID) {
      window.localStorage.removeItem(PUBLICATION_FONT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PUBLICATION_FONT_STORAGE_KEY, safe);
    }
  } catch {
    // Ignore storage quota errors
  }
  applyFontPairingToDocument(safe);
  try {
    window.dispatchEvent(new CustomEvent(PUBLICATION_FONT_EVENT, { detail: safe }));
  } catch {
    // Ignore event dispatch errors
  }
  return safe;
}

export function resetPublicationFontPairing(): FontPairingId {
  return savePublicationFontPairing(DEFAULT_FONT_PAIRING_ID);
}

export function usePublicationFontPairing(): FontPairingId {
  const [pairingId, setPairingId] = useState<FontPairingId>(() => loadPublicationFontPairing());

  useEffect(() => {
    applyFontPairingToDocument(pairingId);
  }, [pairingId]);

  useEffect(() => {
    const sync = () => setPairingId(loadPublicationFontPairing());
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === PUBLICATION_FONT_STORAGE_KEY) sync();
    };
    window.addEventListener(PUBLICATION_FONT_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PUBLICATION_FONT_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return pairingId;
}
