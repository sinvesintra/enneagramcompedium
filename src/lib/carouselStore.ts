import type {
  ExhibitionCameraPreset,
  ExhibitionFocusId,
} from '../exhibition3d/geometry3d';
import type { CoreType } from '../types/enneagram';
import { sanitizeStudioFontPairingId, type StudioFontPairingId } from './fontPairings';
import type { LibraryV2State } from './libraryStore';

export const FORMAT_STUDIO_STORAGE_KEY = 'enneagram-format-studio-v1';
export const DEFAULT_FEATURING_BACKGROUND_COLOR = '#000000';

export type ExhibitMotionPreset = 'none' | 'slow-orbit' | 'gentle-tilt' | 'node-drift';

export type SafeZoneOverlayId =
  | 'margin'
  | 'ig-indicators'
  | 'yt-shorts'
  | 'yt-timestamp';

export type CarouselTemplateId =
  | 'cover'
  | 'single'
  | 'featuring'
  | 'comparison'
  | 'quote'
  | 'closing'
  | 'field-note'
  | 'index-checklist'
  | 'triad-matrix'
  | 'before-after'
  | 'portrait-frame'
  | 'pull-quote'
  | 'welcome';

export type CarouselTransitionId = 'cut' | 'cross-dissolve' | 'slide-pan' | 'ken-burns';
export type CarouselKineticTypeId = 'none' | 'line-reveal' | 'underline-wipe';
export type CarouselMediaTreatmentId = 'none' | 'sepia' | 'duotone' | 'ink-tint';

export interface CarouselEffectsConfig {
  paperGrain: boolean;
  vignette: boolean;
  folioHairlines: boolean;
  mediaTreatment: CarouselMediaTreatmentId;
  edgeFeather: boolean;
  transition: CarouselTransitionId;
  transitionDurationSec: number;
  kineticType: CarouselKineticTypeId;
}

export interface CarouselIndexItem {
  heading: string;
  detail: string;
}

export interface CarouselTriadItem {
  label: string;
  title: string;
  detail: string;
}

export const DEFAULT_CAROUSEL_EFFECTS: CarouselEffectsConfig = {
  paperGrain: false,
  vignette: false,
  folioHairlines: false,
  mediaTreatment: 'sepia',
  edgeFeather: false,
  transition: 'cut',
  transitionDurationSec: 0.45,
  kineticType: 'none',
};

export type FormatPresetId =
  | 'ig-carousel'
  | 'ig-story'
  | 'yt-classic'
  | 'yt-thumb'
  | 'yt-short'
  | 'yt-endcard'
  | 'custom';

export type CarouselAspect = '4:5' | '1:1';
export type CarouselThemeId = 'light' | 'sepia' | 'dark';
export type MediaFitMode = 'cover' | 'contain' | 'fill' | 'crop';

export interface SlideMediaTransform {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  lockAspect: boolean;
}

export type TextFontRole = 'display' | 'body' | 'mono';
export type TextAlignMode = 'left' | 'center' | 'right';

export interface SlideTextBoxStyle {
  fontRole: TextFontRole;
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700;
  italic: boolean;
  uppercase: boolean;
  color: string;
  align: TextAlignMode;
  tracking: number;
  lineHeight: number;
  bgColor?: string;
  borderColor?: string;
  paddingX?: number;
  paddingY?: number;
}

export interface SlideTextLayer extends SlideTextBoxStyle {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  hidden?: boolean;
}

export interface SlideTextOverride extends Partial<SlideTextBoxStyle> {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  hidden?: boolean;
}

export interface CustomSizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
  ratio: string;
}

export const CUSTOM_SIZE_PRESETS: CustomSizePreset[] = [
  { id: 'editorial-4x5', label: 'Editorial Portrait', width: 1080, height: 1350, ratio: '4:5' },
  { id: 'ig-3x4', label: 'Instagram Portrait', width: 1080, height: 1440, ratio: '3:4' },
  { id: 'square-1x1', label: 'Square Post', width: 1080, height: 1080, ratio: '1:1' },
  { id: 'hd-16x9', label: 'Landscape Full HD', width: 1920, height: 1080, ratio: '16:9' },
  { id: 'vertical-9x16', label: 'Vertical Story / Reel', width: 1080, height: 1920, ratio: '9:16' },
  { id: 'x-post', label: 'X / Twitter Post', width: 1600, height: 900, ratio: '16:9' },
  { id: 'linkedin', label: 'LinkedIn Share Card', width: 1200, height: 627, ratio: '1.91:1' },
  { id: 'pinterest', label: 'Pinterest Pin', width: 1000, height: 1500, ratio: '2:3' },
  { id: 'broadsheet', label: 'Broadsheet Page', width: 1200, height: 1600, ratio: '3:4' },
  { id: 'cinema-21x9', label: 'Ultrawide Cinema', width: 2520, height: 1080, ratio: '21:9' },
  { id: 'banner-3x1', label: 'Header Banner', width: 1500, height: 500, ratio: '3:1' },
];

export const SLIDE_DIM_MIN = 240;
export const SLIDE_DIM_MAX = 4096;

export interface FormatPresetMeta {
  id: FormatPresetId;
  name: string;
  shortName: string;
  ratioLabel: string;
  width: number;
  height: number;
  description: string;
  multiSlide: boolean;
  filePrefix: string;
}

export const FORMAT_PRESETS: FormatPresetMeta[] = [
  {
    id: 'ig-carousel',
    name: 'Instagram Carousel',
    shortName: 'IG Carousel',
    ratioLabel: '4:5 / 1:1',
    width: 1080,
    height: 1350,
    description: '1080x1350 default with 1080x1080 toggle and multi-slide rail.',
    multiSlide: true,
    filePrefix: 'compendium-dispatch',
  },
  {
    id: 'ig-story',
    name: 'Instagram Story',
    shortName: 'IG Story',
    ratioLabel: '9:16',
    width: 1080,
    height: 1920,
    description: '1080x1920 vertical story frame with Instagram UI safe zones.',
    multiSlide: true,
    filePrefix: 'compendium-ig-story',
  },
  {
    id: 'yt-classic',
    name: 'YouTube Classic',
    shortName: 'YT Classic',
    ratioLabel: '4:3',
    width: 1440,
    height: 1080,
    description: 'Archival broadcast framing with optional subtle pillarbox restraint.',
    multiSlide: true,
    filePrefix: 'compendium-yt-classic',
  },
  {
    id: 'yt-thumb',
    name: 'YouTube Thumbnail',
    shortName: 'YT Thumb',
    ratioLabel: '16:9',
    width: 1280,
    height: 720,
    description: 'Broadsheet display headline with safe corners and portrait slot.',
    multiSlide: false,
    filePrefix: 'compendium-yt-thumb',
  },
  {
    id: 'yt-short',
    name: 'YouTube Short',
    shortName: 'YT Short',
    ratioLabel: '9:16',
    width: 1080,
    height: 1920,
    description: 'Vertical frame with generous top and bottom platform safe zones.',
    multiSlide: true,
    filePrefix: 'compendium-yt-short',
  },
  {
    id: 'yt-endcard',
    name: 'YouTube End Card / Chapter Slate',
    shortName: 'YT End Card',
    ratioLabel: '16:9',
    width: 1920,
    height: 1080,
    description: 'Full HD title cards, chapter markers, and closing slates.',
    multiSlide: true,
    filePrefix: 'compendium-yt-endcard',
  },
  {
    id: 'custom',
    name: 'Custom Dimensions',
    shortName: 'Custom',
    ratioLabel: 'W×H',
    width: 1080,
    height: 1350,
    description: 'Exact custom width and height for slides, cards, or editorial plates.',
    multiSlide: true,
    filePrefix: 'compendium-custom',
  },
];

export interface CarouselPalette {
  id: CarouselThemeId;
  label: string;
  outerBg: string;
  canvasBg: string;
  panelBg: string;
  borderStrong: string;
  borderLine: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  mediaBg: string;
}

export const CAROUSEL_PALETTES: Record<CarouselThemeId, CarouselPalette> = {
  light: {
    id: 'light',
    label: 'Light Paper',
    outerBg: '#E8E2D5',
    canvasBg: '#FCF9F2',
    panelBg: '#F3EFE4',
    borderStrong: '#5E5649',
    borderLine: '#C7BFA9',
    textPrimary: '#14110E',
    textSecondary: '#2F2A24',
    textMuted: '#5C5449',
    accent: '#9A2828',
    accentText: '#9A2828',
    accentSoft: 'rgba(154, 40, 40, 0.08)',
    mediaBg: '#ECE6D8',
  },
  sepia: {
    id: 'sepia',
    label: 'Sepia Paper',
    outerBg: '#DDD1B8',
    canvasBg: '#F1E8D5',
    panelBg: '#E7DAC0',
    borderStrong: '#6E5D47',
    borderLine: '#C2B193',
    textPrimary: '#211A13',
    textSecondary: '#3E3225',
    textMuted: '#685845',
    accent: '#872A24',
    accentText: '#872A24',
    accentSoft: 'rgba(135, 42, 36, 0.1)',
    mediaBg: '#E2D4B7',
  },
  dark: {
    id: 'dark',
    label: 'True Black',
    outerBg: '#000000',
    canvasBg: '#0A0A0A',
    panelBg: '#111111',
    borderStrong: '#333333',
    borderLine: '#242424',
    textPrimary: '#EDE6D9',
    textSecondary: '#B8AEA0',
    textMuted: '#8F8578',
    accent: '#A63A3A',
    accentText: '#B84A42',
    accentSoft: 'rgba(166, 58, 58, 0.16)',
    mediaBg: '#000000',
  },
};

export interface CarouselTemplateMeta {
  id: CarouselTemplateId;
  name: string;
  shortName: string;
  description: string;
  supportsMedia: boolean;
}

export const CAROUSEL_TEMPLATES: CarouselTemplateMeta[] = [
  {
    id: 'cover',
    name: 'Cover Dispatch',
    shortName: 'Cover',
    description: 'Eyebrow, display headline, deck subtitle, and edition line.',
    supportsMedia: true,
  },
  {
    id: 'single',
    name: 'Single Record',
    shortName: 'Record',
    description: 'Portrait or video slot, name, type stack, and concise note.',
    supportsMedia: true,
  },
  {
    id: 'featuring',
    name: 'Featuring',
    shortName: 'Featuring',
    description: 'Spotlight media plate with a database-backed Enneagram Type Card.',
    supportsMedia: true,
  },
  {
    id: 'comparison',
    name: 'Two-Column Comparison',
    shortName: 'Compare',
    description: 'Side-by-side labels for virtue vs. fixation or structural contrast.',
    supportsMedia: false,
  },
  {
    id: 'quote',
    name: 'Thesis / Quote',
    shortName: 'Quote',
    description: 'Centered serif statement with hairline rules and attribution.',
    supportsMedia: false,
  },
  {
    id: 'closing',
    name: 'Closing Card',
    shortName: 'Closing',
    description: 'Compendium mark, reading prompt, and archive footer.',
    supportsMedia: true,
  },
  {
    id: 'field-note',
    name: 'Field Note / Essay',
    shortName: 'Field Note',
    description: 'Eyebrow, headline, 2-column ruled essay body, and margin note.',
    supportsMedia: false,
  },
  {
    id: 'index-checklist',
    name: 'Index / Checklist',
    shortName: 'Index',
    description: 'Numbered archival rows (01-04) with concise definitions.',
    supportsMedia: false,
  },
  {
    id: 'triad-matrix',
    name: 'Triad / Axis Matrix',
    shortName: 'Triad Matrix',
    description: 'Three-part hairline-divided structural breakdown.',
    supportsMedia: false,
  },
  {
    id: 'before-after',
    name: 'Defense vs. Restoration',
    shortName: 'Before/After',
    description: 'Split-panel comparison contrasting before/after or defense/restoration.',
    supportsMedia: false,
  },
  {
    id: 'portrait-frame',
    name: 'Portrait / Archive Frame',
    shortName: 'Portrait',
    description: 'Ruled media plate with caption, edition tag, and catalog metadata.',
    supportsMedia: true,
  },
  {
    id: 'pull-quote',
    name: 'Pull Quote + Attribution',
    shortName: 'Pull Quote',
    description: 'Oversized editorial pull quote with double hairline rules and credit.',
    supportsMedia: false,
  },
  {
    id: 'welcome',
    name: 'Welcome Member Card',
    shortName: 'Welcome',
    description: 'Member greeting headline, framed member card, and community URL footer strip.',
    supportsMedia: true,
  },
];

export interface CarouselSlideMeta {
  id: string;
  template: CarouselTemplateId;
  eyebrow: string;
  headline: string;
  subtitle: string;
  editionTag: string;
  typeLine: string;
  body: string;
  leftLabel: string;
  leftHeading: string;
  leftBody: string;
  rightLabel: string;
  rightHeading: string;
  rightBody: string;
  quote: string;
  attribution: string;
  prompt: string;
  footer: string;
  staticDurationSec: number;
  featuredEntryId?: string;
  featuredCommunityLabel?: string;
  featuredPublicationLabel?: string;
  featuredName?: string;
  featuredSubtitle?: string;
  featuredCore?: string;
  featuredTrifix?: string;
  featuredInstincts?: string;
  featuredFooterTags?: string;
  featuredPortraitUrl?: string;
  mediaPanX?: number;
  mediaPanY?: number;
  mediaZoom?: number;
  mediaFitMode?: MediaFitMode;
  mediaTransform?: SlideMediaTransform;
  useCustomSlideSize?: boolean;
  slideWidth?: number;
  slideHeight?: number;
  featuringRailVisible?: boolean;
  featuringRailX?: number;
  featuringRailY?: number;
  featuringBackgroundColor?: string;
  fontPairing?: StudioFontPairingId;
  include3dExhibit?: boolean;
  exhibitFocus?: ExhibitionFocusId;
  exhibitAngle?: ExhibitionCameraPreset;
  exhibitMotion?: ExhibitMotionPreset;
  exhibitGuides?: boolean;
  marginNote?: string;
  indexItems?: CarouselIndexItem[];
  triadItems?: CarouselTriadItem[];
  mediaCaption?: string;
  readerCue?: string;
  syncHoldToAudio?: boolean;
  textOverrides?: Record<string, SlideTextOverride>;
  customTextBoxes?: SlideTextLayer[];
}

export interface CarouselDeckState {
  version: 1;
  deckTitle: string;
  preset: FormatPresetId;
  aspect: CarouselAspect;
  customWidth?: number;
  customHeight?: number;
  theme: CarouselThemeId;
  fontPairing: StudioFontPairingId;
  sepiaTone: boolean;
  classicPillarbox: boolean;
  showSlideNumbers: boolean;
  editionHeader: string;
  issueStamp: string;
  handleFooter: string;
  videoHoldEdgeSec: number;
  effects: CarouselEffectsConfig;
  syncDeckToAudio: boolean;
  slides: CarouselSlideMeta[];
  updatedAt: string | null;
}

export interface CarouselExportPayload {
  schema: 'compendium-format-studio-deck';
  version: 1;
  exportedAt: string;
  deck: CarouselDeckState;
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

const VALID_MEDIA_FIT_MODES = new Set<MediaFitMode>(['cover', 'contain', 'fill', 'crop']);

function clampSlideDim(raw: unknown, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(SLIDE_DIM_MIN, Math.min(SLIDE_DIM_MAX, Math.round(raw)));
}

function sanitizeMediaTransform(raw: unknown): SlideMediaTransform | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const t = raw as Record<string, unknown>;
  const width = typeof t.width === 'number' && Number.isFinite(t.width) ? Math.max(32, Math.min(SLIDE_DIM_MAX, Math.round(t.width))) : null;
  const height = typeof t.height === 'number' && Number.isFinite(t.height) ? Math.max(32, Math.min(SLIDE_DIM_MAX, Math.round(t.height))) : null;
  if (width === null || height === null) return undefined;
  const x = typeof t.x === 'number' && Number.isFinite(t.x) ? Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(t.x))) : 0;
  const y = typeof t.y === 'number' && Number.isFinite(t.y) ? Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(t.y))) : 0;
  const rotationRaw = typeof t.rotation === 'number' && Number.isFinite(t.rotation) ? t.rotation : 0;
  const rotation = ((Math.round(rotationRaw * 10) / 10) % 360 + 360) % 360;
  return {
    x,
    y,
    width,
    height,
    rotation,
    lockAspect: typeof t.lockAspect === 'boolean' ? t.lockAspect : true,
  };
}

const VALID_FONT_ROLES = new Set<TextFontRole>(['display', 'body', 'mono']);
const VALID_TEXT_ALIGNS = new Set<TextAlignMode>(['left', 'center', 'right']);
const VALID_FONT_WEIGHTS = new Set<number>([400, 500, 600, 700]);

function sanitizeHexOrColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (/^rgba?\(\s*[\d.\s,%]+\)$/.test(trimmed)) return trimmed;
  return undefined;
}

function sanitizeTextOverride(raw: unknown): SlideTextOverride | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const out: SlideTextOverride = {};
  if (typeof o.fontRole === 'string' && VALID_FONT_ROLES.has(o.fontRole as TextFontRole)) {
    out.fontRole = o.fontRole as TextFontRole;
  }
  if (typeof o.fontSize === 'number' && Number.isFinite(o.fontSize)) {
    out.fontSize = Math.max(8, Math.min(280, Math.round(o.fontSize * 2) / 2));
  }
  if (typeof o.fontWeight === 'number' && VALID_FONT_WEIGHTS.has(o.fontWeight)) {
    out.fontWeight = o.fontWeight as 400 | 500 | 600 | 700;
  }
  if (typeof o.italic === 'boolean') out.italic = o.italic;
  if (typeof o.uppercase === 'boolean') out.uppercase = o.uppercase;
  const color = sanitizeHexOrColor(o.color);
  if (color !== undefined && color !== '') out.color = color;
  if (typeof o.align === 'string' && VALID_TEXT_ALIGNS.has(o.align as TextAlignMode)) {
    out.align = o.align as TextAlignMode;
  }
  if (typeof o.tracking === 'number' && Number.isFinite(o.tracking)) {
    out.tracking = Math.max(-4, Math.min(32, Math.round(o.tracking * 2) / 2));
  }
  if (typeof o.lineHeight === 'number' && Number.isFinite(o.lineHeight)) {
    out.lineHeight = Math.max(0.8, Math.min(2.6, Math.round(o.lineHeight * 100) / 100));
  }
  const bgColor = sanitizeHexOrColor(o.bgColor);
  if (bgColor !== undefined) out.bgColor = bgColor;
  const borderColor = sanitizeHexOrColor(o.borderColor);
  if (borderColor !== undefined) out.borderColor = borderColor;
  if (typeof o.paddingX === 'number' && Number.isFinite(o.paddingX)) {
    out.paddingX = Math.max(0, Math.min(80, Math.round(o.paddingX)));
  }
  if (typeof o.paddingY === 'number' && Number.isFinite(o.paddingY)) {
    out.paddingY = Math.max(0, Math.min(80, Math.round(o.paddingY)));
  }
  if (typeof o.x === 'number' && Number.isFinite(o.x)) {
    out.x = Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(o.x)));
  }
  if (typeof o.y === 'number' && Number.isFinite(o.y)) {
    out.y = Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(o.y)));
  }
  if (typeof o.width === 'number' && Number.isFinite(o.width)) {
    out.width = Math.max(24, Math.min(SLIDE_DIM_MAX, Math.round(o.width)));
  }
  if (typeof o.height === 'number' && Number.isFinite(o.height)) {
    out.height = Math.max(16, Math.min(SLIDE_DIM_MAX, Math.round(o.height)));
  }
  if (typeof o.rotation === 'number' && Number.isFinite(o.rotation)) {
    let r = Math.round(o.rotation * 10) / 10;
    while (r > 180) r -= 360;
    while (r <= -180) r += 360;
    out.rotation = r;
  }
  if (typeof o.hidden === 'boolean') out.hidden = o.hidden;
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeTextOverrides(
  raw: unknown,
): Record<string, SlideTextOverride> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const src = raw as Record<string, unknown>;
  const out: Record<string, SlideTextOverride> = {};
  for (const key of Object.keys(src).slice(0, 48)) {
    const cleanKey = cleanText(key, '', 64);
    if (!cleanKey) continue;
    const cleaned = sanitizeTextOverride(src[key]);
    if (cleaned) out[cleanKey] = cleaned;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeCustomTextBoxes(raw: unknown): SlideTextLayer[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items: SlideTextLayer[] = [];
  for (const entry of raw.slice(0, 24)) {
    if (!entry || typeof entry !== 'object') continue;
    const t = entry as Record<string, unknown>;
    const id = cleanText(t.id, '', 64);
    if (!id) continue;
    const fontRole: TextFontRole =
      typeof t.fontRole === 'string' && VALID_FONT_ROLES.has(t.fontRole as TextFontRole)
        ? (t.fontRole as TextFontRole)
        : 'display';
    const align: TextAlignMode =
      typeof t.align === 'string' && VALID_TEXT_ALIGNS.has(t.align as TextAlignMode)
        ? (t.align as TextAlignMode)
        : 'center';
    const fontWeight: 400 | 500 | 600 | 700 =
      typeof t.fontWeight === 'number' && VALID_FONT_WEIGHTS.has(t.fontWeight)
        ? (t.fontWeight as 400 | 500 | 600 | 700)
        : 600;
    const rotationRaw = typeof t.rotation === 'number' && Number.isFinite(t.rotation) ? t.rotation : 0;
    let rotation = Math.round(rotationRaw * 10) / 10;
    while (rotation > 180) rotation -= 360;
    while (rotation <= -180) rotation += 360;

    items.push({
      id,
      text: typeof t.text === 'string' ? t.text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, 600) : 'Custom Text',
      x: typeof t.x === 'number' && Number.isFinite(t.x) ? Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(t.x))) : 120,
      y: typeof t.y === 'number' && Number.isFinite(t.y) ? Math.max(-SLIDE_DIM_MAX, Math.min(SLIDE_DIM_MAX, Math.round(t.y))) : 120,
      width: typeof t.width === 'number' && Number.isFinite(t.width) ? Math.max(24, Math.min(SLIDE_DIM_MAX, Math.round(t.width))) : 420,
      height: typeof t.height === 'number' && Number.isFinite(t.height) ? Math.max(16, Math.min(SLIDE_DIM_MAX, Math.round(t.height))) : 64,
      rotation,
      hidden: typeof t.hidden === 'boolean' ? t.hidden : false,
      fontRole,
      fontSize: typeof t.fontSize === 'number' && Number.isFinite(t.fontSize) ? Math.max(8, Math.min(280, Math.round(t.fontSize * 2) / 2)) : 36,
      fontWeight,
      italic: typeof t.italic === 'boolean' ? t.italic : false,
      uppercase: typeof t.uppercase === 'boolean' ? t.uppercase : false,
      color: sanitizeHexOrColor(t.color) || '#FCF9F2',
      align,
      tracking: typeof t.tracking === 'number' && Number.isFinite(t.tracking) ? Math.max(-4, Math.min(32, Math.round(t.tracking * 2) / 2)) : 0,
      lineHeight: typeof t.lineHeight === 'number' && Number.isFinite(t.lineHeight) ? Math.max(0.8, Math.min(2.6, Math.round(t.lineHeight * 100) / 100)) : 1.18,
      bgColor: sanitizeHexOrColor(t.bgColor) ?? '',
      borderColor: sanitizeHexOrColor(t.borderColor) ?? '',
      paddingX: typeof t.paddingX === 'number' && Number.isFinite(t.paddingX) ? Math.max(0, Math.min(80, Math.round(t.paddingX))) : 8,
      paddingY: typeof t.paddingY === 'number' && Number.isFinite(t.paddingY) ? Math.max(0, Math.min(80, Math.round(t.paddingY))) : 4,
    });
  }
  return items.length > 0 ? items : undefined;
}

export function createCustomTextLayer(
  slideWidth: number,
  slideHeight: number,
  theme: CarouselThemeId,
  overrides: Partial<SlideTextLayer> = {},
): SlideTextLayer {
  const palette = CAROUSEL_PALETTES[theme] ?? CAROUSEL_PALETTES.light;
  const w = Math.round(Math.max(200, Math.min(slideWidth * 0.65, 560)));
  const fontSize = Math.round(Math.max(24, Math.min(54, Math.min(slideWidth, slideHeight) * 0.042)));
  const h = Math.round(fontSize * 1.6);
  return {
    id: `txt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    text: 'New Text',
    x: Math.round((slideWidth - w) / 2),
    y: Math.round((slideHeight - h) / 2),
    width: w,
    height: h,
    rotation: 0,
    hidden: false,
    fontRole: 'display',
    fontSize,
    fontWeight: 700,
    italic: false,
    uppercase: false,
    color: palette.textPrimary,
    align: 'center',
    tracking: 0,
    lineHeight: 1.15,
    bgColor: '',
    borderColor: '',
    paddingX: 8,
    paddingY: 4,
    ...overrides,
  };
}

const VALID_TEMPLATES = new Set<CarouselTemplateId>([
  'cover',
  'single',
  'featuring',
  'comparison',
  'quote',
  'closing',
  'field-note',
  'index-checklist',
  'triad-matrix',
  'before-after',
  'portrait-frame',
  'pull-quote',
  'welcome',
]);

const VALID_TRANSITIONS = new Set<CarouselTransitionId>([
  'cut',
  'cross-dissolve',
  'slide-pan',
  'ken-burns',
]);
const VALID_KINETIC_TYPES = new Set<CarouselKineticTypeId>([
  'none',
  'line-reveal',
  'underline-wipe',
]);
const VALID_MEDIA_TREATMENTS = new Set<CarouselMediaTreatmentId>([
  'none',
  'sepia',
  'duotone',
  'ink-tint',
]);

const VALID_ASPECTS = new Set<CarouselAspect>(['4:5', '1:1']);
const VALID_THEMES = new Set<CarouselThemeId>(['light', 'sepia', 'dark']);
const VALID_3D_FOCUS = new Set<ExhibitionFocusId>([
  'hourglass',
  'triangle',
  'hexad',
  'gut',
  'heart',
  'head',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
]);
const VALID_3D_ANGLES = new Set<ExhibitionCameraPreset>([
  'three-quarter',
  'top',
  'triad-tilt',
  'node-focus',
  'profile',
]);
const VALID_3D_MOTION = new Set<ExhibitMotionPreset>([
  'none',
  'slow-orbit',
  'gentle-tilt',
  'node-drift',
]);

function cleanText(value: unknown, fallback = '', maxLen = 600): string {
  if (typeof value !== 'string') return fallback;
  return value
    .replace(/\u2014/g, ', ')
    .replace(/\u2013/g, '-')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function makeSlideId(): string {
  return `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createSlideForTemplate(
  template: CarouselTemplateId,
  overrides: Partial<CarouselSlideMeta> = {},
): CarouselSlideMeta {
  const base: CarouselSlideMeta = {
    id: makeSlideId(),
    template,
    eyebrow: 'Archival Dispatch',
    headline: '',
    subtitle: '',
    editionTag: 'Vol. I · Archival Edition',
    typeLine: '',
    body: '',
    leftLabel: 'Fixation',
    leftHeading: '',
    leftBody: '',
    rightLabel: 'Virtue',
    rightHeading: '',
    rightBody: '',
    quote: '',
    attribution: 'The Enneagram Movement Compendium',
    prompt: 'Continue reading in the full index.',
    footer: 'theenneagramcompendium.com',
    staticDurationSec: 3.5,
    featuredEntryId: '',
    featuredCommunityLabel: 'COMMUNITY',
    featuredPublicationLabel: 'THE ENNEAGRAM MOVEMENT COMPENDIUM',
    featuredName: '',
    featuredSubtitle: '',
    featuredCore: '',
    featuredTrifix: '',
    featuredInstincts: '',
    featuredFooterTags: '',
    featuredPortraitUrl: '',
    mediaPanX: 0,
    mediaPanY: 0,
    mediaZoom: 1,
    mediaFitMode: 'cover',
    featuringRailVisible: true,
    featuringRailX: 790,
    featuringRailY: 204,
    featuringBackgroundColor: DEFAULT_FEATURING_BACKGROUND_COLOR,
    include3dExhibit: false,
    exhibitFocus: 'hourglass',
    exhibitAngle: 'three-quarter',
    exhibitMotion: 'slow-orbit',
    exhibitGuides: true,
    marginNote: '',
    indexItems: [
      { heading: 'Core Attention', detail: 'Notice where focus goes automatically under mild pressure.' },
      { heading: 'Recurring Strategy', detail: 'Identify the reflex meant to restore control or belonging.' },
      { heading: 'Wing Cadence', detail: 'Separate stylistic pacing from the root structural defense.' },
      { heading: 'Restored Capacity', detail: 'Track what emerges once urgency softens into clarity.' },
    ],
    triadItems: [
      { label: 'Axis I', title: 'Gut', detail: 'Instinctive boundary, autonomy, and visceral steadiness.' },
      { label: 'Axis II', title: 'Heart', detail: 'Identity, mirror reflection, and emotional resonance.' },
      { label: 'Axis III', title: 'Head', detail: 'Orientation, certainty, and mental mapping.' },
    ],
    mediaCaption: '',
    readerCue: '',
    syncHoldToAudio: false,
  };

  if (template === 'welcome') {
    return {
      ...base,
      eyebrow: 'WELCOME TO',
      headline: 'Denny',
      subtitle: 'THE COMPENDIUM',
      footer: 'enneagramcompendium.com',
      featuredCommunityLabel: 'COMMUNITY',
      featuredPublicationLabel: 'THE ENNEAGRAM MOVEMENT COMPENDIUM',
      featuredName: 'Denny',
      featuredSubtitle: 'Receptivity / Inertia',
      featuredCore: '9w8',
      featuredTrifix: '9w8-6w5-3w2',
      featuredInstincts: 'sp/so',
      featuredFooterTags: '[Receptivity / Inertia] → +Hyper-Vigilance → +Artifice',
      featuredPortraitUrl: '/assets/aistudio/denny-portrait.png',
      ...overrides,
    };
  }

  if (template === 'cover') {
    return {
      ...base,
      eyebrow: 'Section II · Reading Notes',
      headline: 'Attention Before Behavior',
      subtitle: 'How core fixations shape perception long before habit or personality becomes visible.',
      editionTag: 'Issue 01 · Compendium Framework',
      ...overrides,
    };
  }

  if (template === 'single') {
    return {
      ...base,
      eyebrow: 'Archival Record',
      headline: 'Record Title',
      typeLine: 'Core 4w5 · 459 · sx/sp',
      subtitle: 'Brief characterization or role',
      body: 'Add a concise observation on core fixation, wing tilt, and dominant instinctual arena.',
      ...overrides,
    };
  }

  if (template === 'featuring') {
    return {
      ...base,
      eyebrow: 'Featuring',
      headline: 'Select a profile',
      featuredCommunityLabel: 'COMMUNITY',
      featuredPublicationLabel: 'THE ENNEAGRAM MOVEMENT COMPENDIUM',
      featuredFooterTags: 'FEATURED PROFILE',
      ...overrides,
    };
  }

  if (template === 'comparison') {
    return {
      ...base,
      eyebrow: 'Structural Contrast',
      headline: 'Fixation vs. Virtue',
      leftLabel: 'Fixation',
      leftHeading: 'Resentment',
      leftBody: 'Measuring every present moment against an inner ideal of how things ought to stand.',
      rightLabel: 'Virtue',
      rightHeading: 'Serenity',
      rightBody: 'Steady presence that sees imperfection clearly without turning discernment into grievance.',
      ...overrides,
    };
  }

  if (template === 'quote') {
    return {
      ...base,
      eyebrow: 'Compendium Thesis',
      quote: 'A wing alters pacing, tone, and outward style, yet the core fixation and defense remain intact.',
      attribution: 'Compendium Editorial Desk',
      editionTag: 'Structural Note',
      ...overrides,
    };
  }

  if (template === 'field-note') {
    return {
      ...base,
      eyebrow: 'Field Note · Archival Essay',
      headline: 'How Habit Hardens Into Frame',
      subtitle: 'Notes on separating surface temperament from structural fixation.',
      body: 'Observation begins before interpretation. When tension rises, attention narrows toward one familiar problem—imperfection, rejection, uncertainty—and builds a coherent rationale around it.\n\nReading a profile well means tracking that narrowing reflex across calm and pressured rooms alike. Style shifts freely; the underlying lens holds steady.',
      marginNote: 'Key distinction: defense precedes narrative.',
      editionTag: 'Essay · Vol. I',
      ...overrides,
    };
  }

  if (template === 'index-checklist') {
    return {
      ...base,
      eyebrow: 'Archival Index · Checklist',
      headline: 'Four Diagnostic Markers',
      subtitle: 'Read the pattern across motivation, defense, and steadiness.',
      editionTag: 'Index 01-04',
      ...overrides,
    };
  }

  if (template === 'triad-matrix') {
    return {
      ...base,
      eyebrow: 'Triad / Axis Matrix',
      headline: 'Three Centers of Attention',
      subtitle: 'Each center organizes perception around a distinct baseline question.',
      editionTag: 'Structural Map',
      ...overrides,
    };
  }

  if (template === 'before-after') {
    return {
      ...base,
      eyebrow: 'Defense vs. Restoration',
      headline: 'Before & After Awareness',
      leftLabel: 'Defense',
      leftHeading: 'Contraction',
      leftBody: 'Attention locks onto the perceived shortage, repeating the familiar protective stance under stress.',
      rightLabel: 'Restoration',
      rightHeading: 'Open Capacity',
      rightBody: 'The signal is noticed without obeying it immediately, freeing room for measured response.',
      editionTag: 'Split Study',
      ...overrides,
    };
  }

  if (template === 'portrait-frame') {
    return {
      ...base,
      eyebrow: 'Archive Plate · Portrait',
      headline: 'Subject Title',
      typeLine: 'Core 4w5 · 459 · sx/sp',
      subtitle: 'Historical or contemporary archival frame',
      mediaCaption: 'Plate I · Archival study reproduced for editorial reference.',
      editionTag: 'Vol. I · Plate',
      ...overrides,
    };
  }

  if (template === 'pull-quote') {
    return {
      ...base,
      eyebrow: 'Pull Quote',
      quote: 'Temperament describes the instrument; fixation describes the song it refuses to stop playing.',
      attribution: 'The Enneagram Movement Compendium',
      subtitle: 'Editorial Notes · Section II',
      editionTag: 'Vol. I · Excerpt',
      ...overrides,
    };
  }

  return {
    ...base,
    eyebrow: 'End of Dispatch',
    headline: 'Read the Full Record',
    prompt: 'Browse Core Types, Wings, Instinctual Drives, and catalog comparisons inside The Enneagram Movement Compendium.',
    footer: 'theenneagramcompendium.com',
    editionTag: 'Save for Reference',
    ...overrides,
  };
}

export function switchSlideTemplateNonDestructive(
  slide: CarouselSlideMeta,
  nextTemplate: CarouselTemplateId,
): CarouselSlideMeta {
  const fresh = createSlideForTemplate(nextTemplate);
  const existingIndex =
    Array.isArray(slide.indexItems) && slide.indexItems.length > 0
      ? slide.indexItems
      : fresh.indexItems;
  const existingTriad =
    Array.isArray(slide.triadItems) && slide.triadItems.length > 0
      ? slide.triadItems
      : fresh.triadItems;

  const isWelcome = nextTemplate === 'welcome';

  return {
    ...slide,
    template: nextTemplate,
    eyebrow: isWelcome ? fresh.eyebrow : (slide.eyebrow || fresh.eyebrow),
    headline: isWelcome ? (slide.featuredName || fresh.headline) : (slide.headline || fresh.headline),
    subtitle: isWelcome ? fresh.subtitle : (slide.subtitle || fresh.subtitle),
    body: slide.body || fresh.body,
    quote: slide.quote || fresh.quote,
    attribution: slide.attribution || fresh.attribution,
    leftLabel: slide.leftLabel || fresh.leftLabel,
    leftHeading: slide.leftHeading || fresh.leftHeading,
    leftBody: slide.leftBody || fresh.leftBody,
    rightLabel: slide.rightLabel || fresh.rightLabel,
    rightHeading: slide.rightHeading || fresh.rightHeading,
    rightBody: slide.rightBody || fresh.rightBody,
    marginNote: slide.marginNote || fresh.marginNote,
    mediaCaption: slide.mediaCaption || fresh.mediaCaption,
    indexItems: existingIndex,
    triadItems: existingTriad,
    featuredCommunityLabel: slide.featuredCommunityLabel || fresh.featuredCommunityLabel,
    featuredPublicationLabel: slide.featuredPublicationLabel || fresh.featuredPublicationLabel,
    featuredName: slide.featuredName || fresh.featuredName,
    featuredSubtitle: slide.featuredSubtitle || fresh.featuredSubtitle,
    featuredCore: slide.featuredCore || fresh.featuredCore,
    featuredTrifix: slide.featuredTrifix || fresh.featuredTrifix,
    featuredInstincts: slide.featuredInstincts || fresh.featuredInstincts,
    featuredFooterTags: slide.featuredFooterTags || fresh.featuredFooterTags,
    featuredPortraitUrl: slide.featuredPortraitUrl || fresh.featuredPortraitUrl,
    textOverrides: undefined,
  };
}

export function getDefaultCarouselDeck(): CarouselDeckState {
  return {
    version: 1,
    deckTitle: 'Fixation & Virtue Dispatch',
    preset: 'ig-carousel',
    aspect: '4:5',
    theme: 'light',
    fontPairing: 'publication',
    sepiaTone: true,
    classicPillarbox: true,
    showSlideNumbers: true,
    editionHeader: 'The Enneagram Movement Compendium',
    issueStamp: 'VOL. I / NO. 01',
    handleFooter: 'theenneagramcompendium.com',
    videoHoldEdgeSec: 0.5,
    effects: { ...DEFAULT_CAROUSEL_EFFECTS },
    syncDeckToAudio: false,
    slides: [
      createSlideForTemplate('cover', {
        id: 'default-01',
        eyebrow: 'Broadsheet Dispatch',
        headline: 'Nine Fixations, Nine Virtues',
        subtitle: 'A structured archival reading on what each core type defends and what steady awareness restores.',
        editionTag: 'Vol. I · Editorial Notes',
      }),
      createSlideForTemplate('single', {
        id: 'default-02',
        eyebrow: 'Featured Study',
        headline: 'Point One: The Idealist Frame',
        typeLine: 'Core 1 · Gut Center · 1w9 / 1w2',
        subtitle: 'Fixation: Resentment · Virtue: Serenity',
        body: 'The eye catches misalignment before rest feels permitted. What looks like strictness is often quiet bracing against disorder.',
      }),
      createSlideForTemplate('comparison', {
        id: 'default-03',
        eyebrow: 'Point 1 Contrast',
        headline: 'Habit vs. Restoration',
        leftLabel: 'Core Fixation',
        leftHeading: 'Resentment',
        leftBody: 'Quiet irritation when reality falls short of an unspoken standard, driving continual correction.',
        rightLabel: 'Restored Virtue',
        rightHeading: 'Serenity',
        rightBody: 'Clear judgment held without tension, allowing reform to emerge from steadiness rather than grievance.',
      }),
      createSlideForTemplate('quote', {
        id: 'default-04',
        eyebrow: 'Compendium Note',
        quote: 'Wings tilt tempo and manner, never the root defense underneath the character structure.',
        attribution: 'Compendium Editorial Desk',
        editionTag: 'Section II · Library',
      }),
      createSlideForTemplate('closing', {
        id: 'default-05',
        eyebrow: 'Further Reading',
        headline: 'Explore the Full Index',
        prompt: 'Open the Library for Core Types, all 18 wing pairs, Instinctual Drives, and side-by-side catalog comparisons.',
        footer: 'theenneagramcompendium.com',
        editionTag: 'Archival Edition',
      }),
    ],
    updatedAt: null,
  };
}

export function sanitizeCarouselDeck(input: unknown): CarouselDeckState {
  const defaults = getDefaultCarouselDeck();
  if (!input || typeof input !== 'object') return defaults;
  const raw = input as Record<string, unknown>;

  const preset: FormatPresetId =
    typeof raw.preset === 'string' && VALID_PRESETS.has(raw.preset as FormatPresetId)
      ? (raw.preset as FormatPresetId)
      : defaults.preset;

  const aspect: CarouselAspect =
    typeof raw.aspect === 'string' && VALID_ASPECTS.has(raw.aspect as CarouselAspect)
      ? (raw.aspect as CarouselAspect)
      : defaults.aspect;

  const theme: CarouselThemeId =
    typeof raw.theme === 'string' && VALID_THEMES.has(raw.theme as CarouselThemeId)
      ? (raw.theme as CarouselThemeId)
      : defaults.theme;

  const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
  const sanitizedSlides: CarouselSlideMeta[] = rawSlides
    .slice(0, 20)
    .map((item, idx): CarouselSlideMeta | null => {
      if (!item || typeof item !== 'object') return null;
      const s = item as Record<string, unknown>;
      const template: CarouselTemplateId =
        typeof s.template === 'string' &&
        VALID_TEMPLATES.has(s.template as CarouselTemplateId)
          ? (s.template as CarouselTemplateId)
          : 'single';
      const durationRaw =
        typeof s.staticDurationSec === 'number' && Number.isFinite(s.staticDurationSec)
          ? Math.max(1.5, Math.min(12, s.staticDurationSec))
          : 3.5;

      return {
        id: cleanText(s.id, `slide-${idx + 1}`, 64) || `slide-${idx + 1}`,
        template,
        eyebrow: cleanText(s.eyebrow, '', 90),
        headline: cleanText(s.headline, '', 160),
        subtitle: cleanText(s.subtitle, '', 260),
        editionTag: cleanText(s.editionTag, '', 90),
        typeLine: cleanText(s.typeLine, '', 120),
        body: cleanText(s.body, '', 520),
        leftLabel: cleanText(s.leftLabel, 'Left', 60),
        leftHeading: cleanText(s.leftHeading, '', 90),
        leftBody: cleanText(s.leftBody, '', 360),
        rightLabel: cleanText(s.rightLabel, 'Right', 60),
        rightHeading: cleanText(s.rightHeading, '', 90),
        rightBody: cleanText(s.rightBody, '', 360),
        quote: cleanText(s.quote, '', 420),
        attribution: cleanText(s.attribution, '', 120),
        prompt: cleanText(s.prompt, '', 280),
        footer: cleanText(s.footer, '', 120),
        staticDurationSec: durationRaw,
        featuredEntryId: cleanText(s.featuredEntryId, '', 120),
        featuredCommunityLabel: cleanText(s.featuredCommunityLabel, 'COMMUNITY', 60),
        featuredPublicationLabel: cleanText(
          s.featuredPublicationLabel,
          'THE ENNEAGRAM MOVEMENT COMPENDIUM',
          80,
        ),
        featuredName: cleanText(s.featuredName, '', 100),
        featuredSubtitle: cleanText(s.featuredSubtitle, '', 180),
        featuredCore: cleanText(s.featuredCore, '', 40),
        featuredTrifix: cleanText(s.featuredTrifix, '', 40),
        featuredInstincts: cleanText(s.featuredInstincts, '', 40),
        featuredFooterTags: cleanText(s.featuredFooterTags, '', 120),
        featuredPortraitUrl: cleanText(s.featuredPortraitUrl, '', 1000),
        mediaPanX:
          typeof s.mediaPanX === 'number' && Number.isFinite(s.mediaPanX)
            ? Math.max(-1, Math.min(1, s.mediaPanX))
            : 0,
        mediaPanY:
          typeof s.mediaPanY === 'number' && Number.isFinite(s.mediaPanY)
            ? Math.max(-1, Math.min(1, s.mediaPanY))
            : 0,
        mediaZoom:
          typeof s.mediaZoom === 'number' && Number.isFinite(s.mediaZoom)
            ? Math.max(1, Math.min(5, s.mediaZoom))
            : 1,
        mediaFitMode:
          typeof s.mediaFitMode === 'string' &&
          VALID_MEDIA_FIT_MODES.has(s.mediaFitMode as MediaFitMode)
            ? (s.mediaFitMode as MediaFitMode)
            : 'cover',
        mediaTransform: sanitizeMediaTransform(s.mediaTransform),
        useCustomSlideSize:
          typeof s.useCustomSlideSize === 'boolean' ? s.useCustomSlideSize : false,
        slideWidth:
          typeof s.slideWidth === 'number' && Number.isFinite(s.slideWidth)
            ? clampSlideDim(s.slideWidth, 1080)
            : undefined,
        slideHeight:
          typeof s.slideHeight === 'number' && Number.isFinite(s.slideHeight)
            ? clampSlideDim(s.slideHeight, 1350)
            : undefined,
        featuringRailVisible:
          typeof s.featuringRailVisible === 'boolean' ? s.featuringRailVisible : true,
        featuringRailX:
          typeof s.featuringRailX === 'number' && Number.isFinite(s.featuringRailX)
            ? Math.max(100, Math.min(820, s.featuringRailX))
            : 790,
        featuringRailY:
          typeof s.featuringRailY === 'number' && Number.isFinite(s.featuringRailY)
            ? Math.max(100, Math.min(1200, s.featuringRailY))
            : 204,
        featuringBackgroundColor:
          typeof s.featuringBackgroundColor === 'string' &&
          /^#[0-9a-fA-F]{6}$/.test(s.featuringBackgroundColor)
            ? s.featuringBackgroundColor.toUpperCase()
            : DEFAULT_FEATURING_BACKGROUND_COLOR,
        fontPairing:
          typeof s.fontPairing === 'string' && s.fontPairing.trim() !== ''
            ? sanitizeStudioFontPairingId(s.fontPairing)
            : undefined,
        include3dExhibit: typeof s.include3dExhibit === 'boolean' ? s.include3dExhibit : false,
        exhibitFocus:
          typeof s.exhibitFocus === 'string' &&
          VALID_3D_FOCUS.has(s.exhibitFocus as ExhibitionFocusId)
            ? (s.exhibitFocus as ExhibitionFocusId)
            : 'hourglass',
        exhibitAngle:
          typeof s.exhibitAngle === 'string' &&
          VALID_3D_ANGLES.has(s.exhibitAngle as ExhibitionCameraPreset)
            ? (s.exhibitAngle as ExhibitionCameraPreset)
            : 'three-quarter',
        exhibitMotion:
          typeof s.exhibitMotion === 'string' &&
          VALID_3D_MOTION.has(s.exhibitMotion as ExhibitMotionPreset)
            ? (s.exhibitMotion as ExhibitMotionPreset)
            : 'slow-orbit',
        exhibitGuides: typeof s.exhibitGuides === 'boolean' ? s.exhibitGuides : true,
        marginNote: cleanText(s.marginNote, '', 200),
        indexItems: sanitizeIndexItems(s.indexItems),
        triadItems: sanitizeTriadItems(s.triadItems),
        mediaCaption: cleanText(s.mediaCaption, '', 220),
        readerCue: cleanText(s.readerCue, '', 500),
        syncHoldToAudio: typeof s.syncHoldToAudio === 'boolean' ? s.syncHoldToAudio : false,
        textOverrides: sanitizeTextOverrides(s.textOverrides),
        customTextBoxes: sanitizeCustomTextBoxes(s.customTextBoxes),
      } satisfies CarouselSlideMeta;
    })
    .filter((s): s is CarouselSlideMeta => s !== null);

  const edgeHoldRaw =
    typeof raw.videoHoldEdgeSec === 'number' && Number.isFinite(raw.videoHoldEdgeSec)
      ? Math.max(0, Math.min(1.5, Math.round(raw.videoHoldEdgeSec * 4) / 4))
      : defaults.videoHoldEdgeSec;

  return {
    version: 1,
    deckTitle: cleanText(raw.deckTitle, defaults.deckTitle, 100) || defaults.deckTitle,
    preset,
    aspect,
    customWidth: clampSlideDim(raw.customWidth, 1080),
    customHeight: clampSlideDim(raw.customHeight, 1350),
    theme,
    fontPairing: sanitizeStudioFontPairingId(raw.fontPairing),
    sepiaTone: typeof raw.sepiaTone === 'boolean' ? raw.sepiaTone : defaults.sepiaTone,
    classicPillarbox:
      typeof raw.classicPillarbox === 'boolean'
        ? raw.classicPillarbox
        : defaults.classicPillarbox,
    showSlideNumbers:
      typeof raw.showSlideNumbers === 'boolean'
        ? raw.showSlideNumbers
        : defaults.showSlideNumbers,
    editionHeader: cleanText(raw.editionHeader, defaults.editionHeader, 90),
    issueStamp: cleanText(raw.issueStamp, '', 40),
    handleFooter: cleanText(raw.handleFooter, defaults.handleFooter, 90),
    videoHoldEdgeSec: edgeHoldRaw,
    effects: sanitizeEffectsConfig(raw.effects, typeof raw.sepiaTone === 'boolean' ? raw.sepiaTone : defaults.sepiaTone),
    syncDeckToAudio: typeof raw.syncDeckToAudio === 'boolean' ? raw.syncDeckToAudio : false,
    slides: sanitizedSlides.length > 0 ? sanitizedSlides : defaults.slides,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
  };
}

function sanitizeIndexItems(raw: unknown): CarouselIndexItem[] {
  const fallback: CarouselIndexItem[] = [
    { heading: 'Core Attention', detail: 'Notice where focus goes automatically under mild pressure.' },
    { heading: 'Recurring Strategy', detail: 'Identify the reflex meant to restore control or belonging.' },
    { heading: 'Wing Cadence', detail: 'Separate stylistic pacing from the root structural defense.' },
    { heading: 'Restored Capacity', detail: 'Track what emerges once urgency softens into clarity.' },
  ];
  if (!Array.isArray(raw)) return fallback;
  const items = raw
    .slice(0, 4)
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      return {
        heading: cleanText(obj.heading, '', 80),
        detail: cleanText(obj.detail, '', 180),
      };
    })
    .filter((item): item is CarouselIndexItem => item !== null);
  return items.length > 0 ? items : fallback;
}

function sanitizeTriadItems(raw: unknown): CarouselTriadItem[] {
  const fallback: CarouselTriadItem[] = [
    { label: 'Axis I', title: 'Gut', detail: 'Instinctive boundary, autonomy, and visceral steadiness.' },
    { label: 'Axis II', title: 'Heart', detail: 'Identity, mirror reflection, and emotional resonance.' },
    { label: 'Axis III', title: 'Head', detail: 'Orientation, certainty, and mental mapping.' },
  ];
  if (!Array.isArray(raw)) return fallback;
  const items = raw
    .slice(0, 3)
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      return {
        label: cleanText(obj.label, '', 40),
        title: cleanText(obj.title, '', 70),
        detail: cleanText(obj.detail, '', 200),
      };
    })
    .filter((item): item is CarouselTriadItem => item !== null);
  return items.length > 0 ? items : fallback;
}

function sanitizeEffectsConfig(raw: unknown, legacySepia: boolean): CarouselEffectsConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_CAROUSEL_EFFECTS,
      mediaTreatment: legacySepia ? 'sepia' : 'none',
    };
  }
  const obj = raw as Record<string, unknown>;
  const mediaTreatment: CarouselMediaTreatmentId =
    typeof obj.mediaTreatment === 'string' &&
    VALID_MEDIA_TREATMENTS.has(obj.mediaTreatment as CarouselMediaTreatmentId)
      ? (obj.mediaTreatment as CarouselMediaTreatmentId)
      : legacySepia
        ? 'sepia'
        : 'none';
  const transition: CarouselTransitionId =
    typeof obj.transition === 'string' &&
    VALID_TRANSITIONS.has(obj.transition as CarouselTransitionId)
      ? (obj.transition as CarouselTransitionId)
      : 'cut';
  const kineticType: CarouselKineticTypeId =
    typeof obj.kineticType === 'string' &&
    VALID_KINETIC_TYPES.has(obj.kineticType as CarouselKineticTypeId)
      ? (obj.kineticType as CarouselKineticTypeId)
      : 'none';
  const transitionDurationSec =
    typeof obj.transitionDurationSec === 'number' && Number.isFinite(obj.transitionDurationSec)
      ? Math.max(0.2, Math.min(1.2, Math.round(obj.transitionDurationSec * 20) / 20))
      : DEFAULT_CAROUSEL_EFFECTS.transitionDurationSec;
  return {
    paperGrain: typeof obj.paperGrain === 'boolean' ? obj.paperGrain : false,
    vignette: typeof obj.vignette === 'boolean' ? obj.vignette : false,
    folioHairlines: typeof obj.folioHairlines === 'boolean' ? obj.folioHairlines : false,
    mediaTreatment,
    edgeFeather: typeof obj.edgeFeather === 'boolean' ? obj.edgeFeather : false,
    transition,
    transitionDurationSec,
    kineticType,
  };
}

export function loadCarouselDeck(): CarouselDeckState {
  try {
    const raw = window.localStorage.getItem(FORMAT_STUDIO_STORAGE_KEY);
    if (!raw) return getDefaultCarouselDeck();
    return sanitizeCarouselDeck(JSON.parse(raw));
  } catch {
    return getDefaultCarouselDeck();
  }
}

export function saveCarouselDeck(deck: CarouselDeckState): void {
  try {
    const clean = sanitizeCarouselDeck({
      ...deck,
      updatedAt: new Date().toISOString(),
    });
    window.localStorage.setItem(FORMAT_STUDIO_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage errors
  }
}

export function clearCarouselDeck(): CarouselDeckState {
  try {
    window.localStorage.removeItem(FORMAT_STUDIO_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return getDefaultCarouselDeck();
}

export function buildCarouselExportPayload(
  deck: CarouselDeckState,
): CarouselExportPayload {
  return {
    schema: 'compendium-format-studio-deck',
    version: 1,
    exportedAt: new Date().toISOString(),
    deck: sanitizeCarouselDeck(deck),
  };
}

export function parseCarouselImportPayload(rawText: string): CarouselDeckState {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  if (parsed && typeof parsed === 'object' && 'deck' in parsed) {
    return sanitizeCarouselDeck(parsed.deck);
  }
  return sanitizeCarouselDeck(parsed);
}

export function duplicateSlide(slide: CarouselSlideMeta): CarouselSlideMeta {
  return {
    ...slide,
    id: makeSlideId(),
    textOverrides: slide.textOverrides
      ? Object.fromEntries(
          Object.entries(slide.textOverrides).map(([k, v]) => [k, { ...v }]),
        )
      : undefined,
    customTextBoxes: slide.customTextBoxes
      ? slide.customTextBoxes.map((box) => ({
          ...box,
          id: `txt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        }))
      : undefined,
  };
}

export function slugifyDeckTitle(title: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!clean) return '';
  if (clean.length <= 28) return clean;
  const cut = clean.slice(0, 28);
  const lastDash = cut.lastIndexOf('-');
  return (lastDash > 10 ? cut.slice(0, lastDash) : cut).replace(/-+$/g, '');
}

export function getExportFilenameBase(
  preset: FormatPresetId,
  slideIndex?: number,
  deckTitle?: string,
  suffix?: string,
): string {
  const meta = getFormatPresetMeta(preset);
  const slug = deckTitle ? slugifyDeckTitle(deckTitle) : '';
  const parts = [meta.filePrefix];
  if (slug) parts.push(slug);
  if (typeof slideIndex === 'number') {
    parts.push(String(slideIndex + 1).padStart(2, '0'));
  }
  if (suffix) parts.push(suffix);
  return parts.join('-');
}

export interface PresetCopyLimits {
  headlineChars: number;
  headlineCharsPerLine: number;
  headlineLines: number;
  quoteChars: number;
  quoteCharsPerLine: number;
  quoteLines: number;
  hint: string;
}

export function getPresetCopyLimits(
  preset: FormatPresetId,
  template: CarouselTemplateId,
): PresetCopyLimits {
  if (preset === 'yt-thumb') {
    return {
      headlineChars: 42,
      headlineCharsPerLine: 20,
      headlineLines: 2,
      quoteChars: 110,
      quoteCharsPerLine: 34,
      quoteLines: 3,
      hint: '16:9 Thumbnails work best at <= 42 headline chars (1 to 2 lines) so text holds on small feeds.',
    };
  }
  if (preset === 'yt-short' || preset === 'ig-story') {
    return {
      headlineChars: 54,
      headlineCharsPerLine: 18,
      headlineLines: 3,
      quoteChars: 165,
      quoteCharsPerLine: 30,
      quoteLines: 5,
      hint:
        preset === 'ig-story'
          ? '9:16 Stories reserve top and bottom interface areas; keep headlines concise and within safe zones.'
          : '9:16 Shorts reserve top and bottom chrome; aim for <= 54 headline chars across 3 lines.',
    };
  }
  if (preset === 'yt-classic') {
    return {
      headlineChars: template === 'cover' ? 56 : 62,
      headlineCharsPerLine: 28,
      headlineLines: 2,
      quoteChars: 195,
      quoteCharsPerLine: 44,
      quoteLines: 4,
      hint: '4:3 Classic broadcast framing reads cleanest at <= 2 headline lines.',
    };
  }
  if (preset === 'yt-endcard') {
    return {
      headlineChars: 58,
      headlineCharsPerLine: 29,
      headlineLines: 2,
      quoteChars: 185,
      quoteCharsPerLine: 44,
      quoteLines: 4,
      hint: '16:9 End Cards favor <= 2 headline lines with open lower corners.',
    };
  }
  return {
    headlineChars: 64,
    headlineCharsPerLine: 22,
    headlineLines: 3,
    quoteChars: 210,
    quoteCharsPerLine: 34,
    quoteLines: 6,
    hint: 'Carousels read smoothly with <= 3 headline lines and concise swipe pacing.',
  };
}

export function estimateWrappedLines(text: string, charsPerLine: number): number {
  const clean = text.trim();
  if (!clean) return 0;
  const paragraphs = clean.split(/\r?\n/);
  let lines = 0;
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines += 1;
      continue;
    }
    const words = trimmed.split(/\s+/);
    let currentLen = 0;
    let paraLines = 1;
    for (const word of words) {
      if (currentLen === 0) {
        currentLen = word.length;
      } else if (currentLen + 1 + word.length <= charsPerLine) {
        currentLen += 1 + word.length;
      } else {
        paraLines += 1;
        currentLen = word.length;
      }
    }
    lines += paraLines;
  }
  return lines;
}

export function getDefaultSafeOverlaysForPreset(
  preset: FormatPresetId,
): SafeZoneOverlayId[] {
  if (preset === 'ig-carousel') return ['margin', 'ig-indicators'];
  if (preset === 'ig-story') return ['margin', 'ig-indicators'];
  if (preset === 'yt-short') return ['margin', 'yt-shorts'];
  if (preset === 'yt-thumb') return ['margin', 'yt-timestamp'];
  return ['margin'];
}

export type StarterDeckPresetId =
  | 'welcome-member-card'
  | 'core-type-breakdown'
  | 'wing-contrast'
  | 'yt-episode-kit'
  | 'shorts-vertical-brief'
  | 'featuring-story'
  | 'triad-architecture'
  | 'field-essay-carousel'
  | 'triad-matrix-brief'
  | 'before-after-study';

export interface StarterDeckPresetMeta {
  id: StarterDeckPresetId;
  name: string;
  slideCountLabel: string;
  recommendedPreset: FormatPresetId;
  description: string;
}

export const STARTER_DECK_PRESETS: StarterDeckPresetMeta[] = [
  {
    id: 'welcome-member-card',
    name: 'Instagram Story · Welcome Card',
    slideCountLabel: '1 slide',
    recommendedPreset: 'ig-story',
    description: 'Full vertical 9:16 welcome card with Denny portrait, Core oxblood badge, bracketing WELCOME TO THE COMPENDIUM headers, and community footer.',
  },
  {
    id: 'core-type-breakdown',
    name: '5-Slide Core Type Breakdown',
    slideCountLabel: '5 slides',
    recommendedPreset: 'ig-carousel',
    description: 'Cover dispatch, point record, fixation vs. virtue contrast, thesis quote, and closing index card.',
  },
  {
    id: 'wing-contrast',
    name: '3-Card Wing Contrast',
    slideCountLabel: '3 slides',
    recommendedPreset: 'ig-carousel',
    description: 'Side-by-side comparison of two wings on the same core plus a closing structural thesis.',
  },
  {
    id: 'yt-episode-kit',
    name: 'YouTube Episode Launch Kit',
    slideCountLabel: '4 slides',
    recommendedPreset: 'yt-endcard',
    description: 'Thumbnail hook, subject slate, core thesis frame, and 16:9 chapter closing card.',
  },
  {
    id: 'shorts-vertical-brief',
    name: 'YouTube Shorts Vertical Brief',
    slideCountLabel: '3 slides',
    recommendedPreset: 'yt-short',
    description: 'Three 9:16 vertical frames calibrated for Shorts safe zones and 3.5s pacing.',
  },
  {
    id: 'featuring-story',
    name: 'Instagram Story · Featuring',
    slideCountLabel: '1 slide',
    recommendedPreset: 'ig-story',
    description: 'A ready-to-edit spotlight plate with media and Type Card placeholders.',
  },
  {
    id: 'triad-architecture',
    name: 'Triad Study (3 Points)',
    slideCountLabel: '5 slides',
    recommendedPreset: 'ig-carousel',
    description: 'Cover + three sequential point cards + closing card with 3D triangle framing ready.',
  },
  {
    id: 'field-essay-carousel',
    name: 'Editorial Field Essay',
    slideCountLabel: '5 slides',
    recommendedPreset: 'ig-carousel',
    description: 'Cover, 2-column field note, 01-04 diagnostic index, pull quote, and closing card.',
  },
  {
    id: 'triad-matrix-brief',
    name: 'Three Centers Matrix Brief',
    slideCountLabel: '4 slides',
    recommendedPreset: 'ig-carousel',
    description: 'Cover, hairline-divided Triad Matrix, Portrait plate, and pull quote.',
  },
  {
    id: 'before-after-study',
    name: 'Defense vs. Restoration Study',
    slideCountLabel: '4 slides',
    recommendedPreset: 'ig-carousel',
    description: 'Cover, split Defense vs. Restoration panel, checklist index, and closing card.',
  },
];

export function buildStarterDeck(
  starterId: StarterDeckPresetId,
  libraryData: LibraryV2State,
  current: CarouselDeckState,
): CarouselDeckState {
  const footer = current.handleFooter || 'theenneagramcompendium.com';
  const issueStamp = current.issueStamp || 'VOL. I / NO. 01';
  const p4 = libraryData.coreTypes.find((c) => c.type === '4') ?? libraryData.coreTypes[0];
  const p1 = libraryData.coreTypes.find((c) => c.type === '1') ?? libraryData.coreTypes[0];
  const w43 = libraryData.wings.find((w) => w.code === '4w3') ?? libraryData.wings[0];
  const w45 = libraryData.wings.find((w) => w.code === '4w5') ?? libraryData.wings[1];

  if (starterId === 'field-essay-carousel') {
    return {
      ...current,
      deckTitle: 'Editorial Field Essay',
      preset: 'ig-carousel',
      aspect: '4:5',
      issueStamp,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: 'Broadsheet Essay · Vol. I',
          headline: 'Reading Attention Before Style',
          subtitle: 'A quiet method for distinguishing durable fixation from temporary mood.',
          editionTag: issueStamp,
          footer,
          staticDurationSec: 4,
        }),
        createSlideForTemplate('field-note', {
          eyebrow: 'Field Note · Method',
          headline: 'What Stays Fixed Under Strain',
          subtitle: 'Observe the recurring question, not the loudest behavior.',
          body: 'Most typing errors begin with surface traits. Assertiveness, poise, or warmth shift easily across rooms and life stages.\n\nFixation is quieter and steadier: it decides which loss feels intolerable, which rule seems non-negotiable, and where effort returns when tired.',
          marginNote: 'Look at stress recovery rather than first impressions.',
          editionTag: 'Essay · 02',
          footer,
          staticDurationSec: 6,
        }),
        createSlideForTemplate('index-checklist', {
          eyebrow: 'Diagnostic Index',
          headline: 'Four Questions for Typing',
          subtitle: 'Keep notes brief and anchored in repeated patterns.',
          indexItems: [
            { heading: 'Primary Fear', detail: 'Which disruption triggers immediate bracing?' },
            { heading: 'Default Move', detail: 'Withdraw, comply, or assert when friction appears?' },
            { heading: 'Wing Cadence', detail: 'Which neighboring tone colors delivery and tempo?' },
            { heading: 'Instinct Arena', detail: 'Where does daily vigilance spend the most energy?' },
          ],
          editionTag: 'Checklist 01-04',
          footer,
          staticDurationSec: 5.5,
        }),
        createSlideForTemplate('pull-quote', {
          eyebrow: 'Editorial Note',
          quote: 'Behavior writes the headline; attention quietly sets the entire page.',
          attribution: 'The Enneagram Movement Compendium',
          subtitle: 'Section II · Reading Notes',
          editionTag: issueStamp,
          footer,
          staticDurationSec: 4.5,
        }),
        createSlideForTemplate('closing', {
          eyebrow: 'Further Reading',
          headline: 'Inspect the Full Index',
          prompt: 'Open the Compendium Library for core notes, wing contrasts, and annotated records.',
          editionTag: issueStamp,
          footer,
          staticDurationSec: 4,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  if (starterId === 'triad-matrix-brief') {
    return {
      ...current,
      deckTitle: 'Three Centers Matrix Brief',
      preset: 'ig-carousel',
      aspect: '4:5',
      issueStamp,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: 'Structural Overview',
          headline: 'Three Centers of Intelligence',
          subtitle: 'Gut, Heart, and Head describe where perception anchors first.',
          editionTag: issueStamp,
          footer,
          staticDurationSec: 3.5,
        }),
        createSlideForTemplate('triad-matrix', {
          eyebrow: 'Axis Matrix · 9 Points',
          headline: 'Centers Breakdown',
          subtitle: 'Compare the primary concern across all three centers.',
          triadItems: [
            { label: 'Gut · 8, 9, 1', title: 'Boundary & Agency', detail: 'Autonomy, visceral resistance, and rightness of action.' },
            { label: 'Heart · 2, 3, 4', title: 'Identity & Signal', detail: 'Connection, recognition, and emotional authenticity.' },
            { label: 'Head · 5, 6, 7', title: 'Orientation & Map', detail: 'Preparedness, certainty, and navigable possibility.' },
          ],
          editionTag: 'Centers Matrix',
          footer,
          staticDurationSec: 6,
        }),
        createSlideForTemplate('portrait-frame', {
          eyebrow: 'Archive Plate',
          headline: `Point ${p4.type}: ${p4.label}`,
          typeLine: `${p4.center} Center · ${p4.coreFixation}`,
          subtitle: p4.epithet,
          mediaCaption: `Plate I · ${p4.label} archival study with center placement notes.`,
          editionTag: `Point ${p4.type}`,
          footer,
          staticDurationSec: 4.5,
        }),
        createSlideForTemplate('pull-quote', {
          eyebrow: 'Structural Principle',
          quote: 'Every center is always active; fixation simply insists one center must speak first.',
          attribution: 'Compendium Editorial Desk',
          editionTag: issueStamp,
          footer,
          staticDurationSec: 4.5,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  if (starterId === 'before-after-study') {
    return {
      ...current,
      deckTitle: `Point ${p1.type}: Defense vs. Restoration`,
      preset: 'ig-carousel',
      aspect: '4:5',
      issueStamp,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: `Study · Point ${p1.type}`,
          headline: `${p1.coreFixation} to ${p1.virtue}`,
          subtitle: `Tracking the shift between protective defense and steady capacity in Point ${p1.type}.`,
          editionTag: issueStamp,
          footer,
          staticDurationSec: 3.5,
        }),
        createSlideForTemplate('before-after', {
          eyebrow: 'Defense vs. Restoration',
          headline: `${p1.coreFixation} vs. ${p1.virtue}`,
          leftLabel: 'Defense',
          leftHeading: p1.coreFixation,
          leftBody: `Passion: ${p1.passion}. Tightening around standards until imperfection feels like a personal fault.`,
          rightLabel: 'Restoration',
          rightHeading: p1.virtue,
          rightBody: p1.arrowNote.slice(0, 210),
          editionTag: `Point ${p1.type} Split`,
          footer,
          staticDurationSec: 5.5,
        }),
        createSlideForTemplate('index-checklist', {
          eyebrow: 'Practice Notes',
          headline: 'Signals of Loosening',
          subtitle: 'Quiet shifts visible before big life changes.',
          indexItems: [
            { heading: 'Notice the Tightening', detail: 'Spot inner correction before it turns into tone.' },
            { heading: 'Name the Tradeoff', detail: 'Distinguish useful standards from rigid strain.' },
            { heading: 'Keep Proportion', detail: 'Allow imperfect work to remain serviceable.' },
            { heading: 'Return to Presence', detail: 'Act from steady clarity rather than quiet irritation.' },
          ],
          editionTag: 'Field Index',
          footer,
          staticDurationSec: 5.5,
        }),
        createSlideForTemplate('closing', {
          eyebrow: 'Compendium Library',
          headline: `Read Point ${p1.type} Full Note`,
          prompt: 'Explore all nine fixations, virtues, and arrow notes inside the archive.',
          editionTag: issueStamp,
          footer,
          staticDurationSec: 4,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  if (starterId === 'welcome-member-card') {
    return {
      ...current,
      deckTitle: 'Welcome to the Compendium · Denny',
      preset: 'ig-story',
      theme: 'dark',
      issueStamp: 'VOL. I / NO. 01',
      slides: [
        createSlideForTemplate('welcome', {
          eyebrow: 'WELCOME TO',
          headline: 'Denny',
          subtitle: 'THE COMPENDIUM',
          footer: 'enneagramcompendium.com',
          featuredCommunityLabel: 'COMMUNITY',
          featuredPublicationLabel: 'THE ENNEAGRAM MOVEMENT COMPENDIUM',
          featuredName: 'Denny',
          featuredSubtitle: 'Receptivity / Inertia',
          featuredCore: '9w8',
          featuredTrifix: '9w8-6w5-3w2',
          featuredInstincts: 'sp/so',
          featuredFooterTags: '[Receptivity / Inertia] → +Hyper-Vigilance → +Artifice',
          featuredPortraitUrl: '/assets/aistudio/denny-portrait.png',
          staticDurationSec: 5,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  if (starterId === 'featuring-story') {
    return {
      ...current,
      deckTitle: 'Instagram Story · Featuring',
      preset: 'ig-story',
      issueStamp: '',
      slides: [
        createSlideForTemplate('featuring', {
          eyebrow: 'Featuring',
          headline: 'Select a profile',
          footer,
          staticDurationSec: 5,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  if (starterId === 'wing-contrast') {
    return {
      ...current,
      deckTitle: `${w43.code} vs ${w45.code} Wing Contrast`,
      preset: 'ig-carousel',
      aspect: '4:5',
      issueStamp,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: `Wing Study · ${p4.center} Center`,
          headline: `${w43.code} vs. ${w45.code}`,
          subtitle: `How neighboring wings alter outward tempo without replacing Core ${p4.type} ${p4.coreFixation}.`,
          editionTag: issueStamp,
          footer,
        }),
        createSlideForTemplate('comparison', {
          eyebrow: 'Side-by-Side Wing Tilt',
          headline: `${w43.title} vs. ${w45.title}`,
          leftLabel: w43.code,
          leftHeading: w43.title,
          leftBody: `${w43.pacing}. ${w43.expressionShift}`.slice(0, 230),
          rightLabel: w45.code,
          rightHeading: w45.title,
          rightBody: `${w45.pacing}. ${w45.expressionShift}`.slice(0, 230),
          body: w43.unchangedCore.slice(0, 140),
          editionTag: 'Wings · 18 Pairs',
          footer,
        }),
        createSlideForTemplate('quote', {
          eyebrow: 'Structural Principle',
          quote: 'A wing colors tone, cadence, and presentation, while the core fixation and defense remain intact.',
          attribution: 'Compendium Editorial Desk',
          editionTag: issueStamp,
          footer,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  if (starterId === 'yt-episode-kit') {
    return {
      ...current,
      deckTitle: 'YouTube Episode Launch Kit',
      preset: 'yt-endcard',
      issueStamp,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: 'Episode Hook',
          headline: 'Attention Before Behavior',
          subtitle: 'Why outward habits mislead and where core fixations actually begin.',
          editionTag: '16:9 Launch Slate',
          footer,
          include3dExhibit: true,
          exhibitFocus: 'hourglass',
          exhibitAngle: 'three-quarter',
          exhibitMotion: 'slow-orbit',
        }),
        createSlideForTemplate('single', {
          eyebrow: 'Featured Subject',
          headline: `Point ${p4.type}: ${p4.label}`,
          typeLine: `${p4.center} Center · ${p4.coreFixation} / ${p4.virtue}`,
          subtitle: p4.epithet,
          body: p4.houseSummary.slice(0, 260),
          editionTag: 'Chapter I',
          footer,
        }),
        createSlideForTemplate('quote', {
          eyebrow: 'Chapter Break',
          quote: 'Every point carries a functional virtue alongside a structural fixation.',
          attribution: 'Enneagram of Ideas',
          editionTag: 'Chapter II',
          footer,
        }),
        createSlideForTemplate('closing', {
          eyebrow: 'Next in the Index',
          headline: 'Explore All Nine Points',
          prompt: 'Continue reading Core Types, 18 Wing Pairs, and side-by-side catalog entries.',
          editionTag: issueStamp,
          footer,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  if (starterId === 'shorts-vertical-brief') {
    return {
      ...current,
      deckTitle: 'Shorts Vertical Dispatch',
      preset: 'yt-short',
      issueStamp,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: '9:16 Compendium Brief',
          headline: `Point ${p4.type}: ${p4.virtue}`,
          subtitle: p4.epithet,
          editionTag: issueStamp,
          footer,
          staticDurationSec: 3.5,
        }),
        createSlideForTemplate('comparison', {
          eyebrow: 'Core Polarity',
          headline: `${p4.coreFixation} vs. ${p4.virtue}`,
          leftLabel: 'Fixation',
          leftHeading: p4.coreFixation,
          leftBody: `Passion: ${p4.passion}. Defense: ${p4.defenseMechanism}.`,
          rightLabel: 'Virtue',
          rightHeading: p4.virtue,
          rightBody: p4.arrowNote.slice(0, 175),
          editionTag: 'Point 4',
          footer,
          staticDurationSec: 4,
        }),
        createSlideForTemplate('closing', {
          eyebrow: 'Full Archive',
          headline: 'Read Point 4 Notes',
          prompt: 'Open Section II Library inside The Enneagram Movement Compendium.',
          editionTag: issueStamp,
          footer,
          staticDurationSec: 3.5,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  if (starterId === 'triad-architecture') {
    const triadTypes = (['9', '3', '6'] as CoreType[]).map(
      (t) => libraryData.coreTypes.find((c) => c.type === t) ?? libraryData.coreTypes[0],
    );
    return {
      ...current,
      deckTitle: 'Inner Triangle 9-3-6 Study',
      preset: 'ig-carousel',
      aspect: '4:5',
      issueStamp,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: 'Object Relations · Attachment',
          headline: 'The Inner Triangle (9-3-6)',
          subtitle: 'Three primary attachment strategies spanning Gut, Heart, and Head centers.',
          editionTag: issueStamp,
          footer,
          include3dExhibit: true,
          exhibitFocus: 'triangle',
          exhibitAngle: 'triad-tilt',
          exhibitMotion: 'slow-orbit',
        }),
        ...triadTypes.map((core) =>
          createSlideForTemplate('single', {
            eyebrow: `${core.center} Center · Attachment`,
            headline: `Point ${core.type}: ${core.label}`,
            typeLine: `Fixation: ${core.coreFixation} · Virtue: ${core.virtue}`,
            subtitle: core.epithet,
            body: core.houseSummary.slice(0, 260),
            editionTag: `Point ${core.type}`,
            footer,
            include3dExhibit: true,
            exhibitFocus: core.type,
            exhibitAngle: 'node-focus',
            exhibitMotion: 'node-drift',
          }),
        ),
        createSlideForTemplate('closing', {
          eyebrow: 'Section II · Library',
          headline: 'Compare the Triad',
          prompt: 'Open Core Types and the 3D Enneagram of Ideas inside the Library.',
          editionTag: issueStamp,
          footer,
        }),
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  // Default: 'core-type-breakdown'
  return {
    ...current,
    deckTitle: `Point ${p4.type} Core Type Breakdown`,
    preset: 'ig-carousel',
    aspect: '4:5',
    issueStamp,
    slides: [
      createSlideForTemplate('cover', {
        eyebrow: `Core Type · ${p4.center} Center`,
        headline: `Point ${p4.type}: ${p4.epithet}`,
        subtitle: p4.houseSummary.slice(0, 145),
        editionTag: issueStamp,
        footer,
      }),
      createSlideForTemplate('single', {
        eyebrow: 'Structural Profile',
        headline: p4.label,
        typeLine: `Passion: ${p4.passion} · Defense: ${p4.defenseMechanism}`,
        subtitle: `Stress -> ${p4.arrowStress} · Growth -> ${p4.arrowGrowth}`,
        body: p4.houseSummary.slice(0, 260),
        editionTag: `Point ${p4.type}`,
        footer,
      }),
      createSlideForTemplate('comparison', {
        eyebrow: 'Paired Polarity',
        headline: `${p4.coreFixation} vs. ${p4.virtue}`,
        leftLabel: 'Fixation',
        leftHeading: p4.coreFixation,
        leftBody: `Passion: ${p4.passion}. Defense: ${p4.defenseMechanism}.`,
        rightLabel: 'Virtue',
        rightHeading: p4.virtue,
        rightBody: p4.arrowNote.slice(0, 220),
        editionTag: 'Compendium Glossary',
        footer,
      }),
      createSlideForTemplate('quote', {
        eyebrow: 'School Footnote',
        quote: p4.schoolFootnote.slice(0, 210),
        attribution: p4.attribution || 'Compendium Editorial Desk',
        editionTag: 'Lineage Note',
        footer,
      }),
      createSlideForTemplate('closing', {
        eyebrow: 'Further Reading',
        headline: 'Explore Point 4 Records',
        prompt: 'Inspect Point 4 entries, 4w3 and 4w5 wing notes, and catalog comparisons in the Compendium.',
        editionTag: issueStamp,
        footer,
      }),
    ],
    updatedAt: new Date().toISOString(),
  };
}

export interface BatchPopulateOption {
  id: string;
  group: 'Center' | 'Triad' | 'Wing Set' | 'Instinct Trio';
  label: string;
  subtitle: string;
}

export const BATCH_POPULATE_OPTIONS: BatchPopulateOption[] = [
  { id: 'center:Gut', group: 'Center', label: 'Gut Center (8, 9, 1)', subtitle: 'Cover + 3 core slides + closing' },
  { id: 'center:Heart', group: 'Center', label: 'Heart Center (2, 3, 4)', subtitle: 'Cover + 3 core slides + closing' },
  { id: 'center:Head', group: 'Center', label: 'Head Center (5, 6, 7)', subtitle: 'Cover + 3 core slides + closing' },
  { id: 'triad:attachment', group: 'Triad', label: 'Attachment Triad (9, 3, 6)', subtitle: 'Object-relations triad sequence' },
  { id: 'triad:frustration', group: 'Triad', label: 'Frustration Triad (1, 4, 7)', subtitle: 'Object-relations triad sequence' },
  { id: 'triad:rejection', group: 'Triad', label: 'Rejection Triad (2, 5, 8)', subtitle: 'Object-relations triad sequence' },
  { id: 'triad:assertive', group: 'Triad', label: 'Assertive Triad (3, 7, 8)', subtitle: 'Hornevian triad sequence' },
  { id: 'triad:compliant', group: 'Triad', label: 'Compliant Triad (1, 2, 6)', subtitle: 'Hornevian triad sequence' },
  { id: 'triad:withdrawn', group: 'Triad', label: 'Withdrawn Triad (4, 5, 9)', subtitle: 'Hornevian triad sequence' },
  { id: 'triad:positive', group: 'Triad', label: 'Positive Triad (2, 7, 9)', subtitle: 'Harmonic triad sequence' },
  { id: 'triad:reactive', group: 'Triad', label: 'Reactive Triad (4, 6, 8)', subtitle: 'Harmonic triad sequence' },
  { id: 'triad:competency', group: 'Triad', label: 'Competency Triad (1, 3, 5)', subtitle: 'Harmonic triad sequence' },
  ...(['1', '2', '3', '4', '5', '6', '7', '8', '9'] as CoreType[]).map((core) => ({
    id: `wings:${core}`,
    group: 'Wing Set' as const,
    label: `Point ${core} Wing Set`,
    subtitle: `Both wings + side-by-side contrast`,
  })),
  { id: 'instinct:trio', group: 'Instinct Trio', label: 'Instinctual Drives (SP, SO, SX)', subtitle: 'Cover + 3 instinct slides + closing' },
];

const TRIAD_POINTS_MAP: Record<
  string,
  { title: string; family: string; types: CoreType[]; summary: string }
> = {
  attachment: {
    title: 'Attachment Triad (9, 3, 6)',
    family: 'Object-Relations',
    types: ['9', '3', '6'],
    summary: 'Adapting attention around shared expectations, calibration, and relational anchors.',
  },
  frustration: {
    title: 'Frustration Triad (1, 4, 7)',
    family: 'Object-Relations',
    types: ['1', '4', '7'],
    summary: 'Tracking the gap between present reality and an inner standard of ideal fulfillment.',
  },
  rejection: {
    title: 'Rejection Triad (2, 5, 8)',
    family: 'Object-Relations',
    types: ['2', '5', '8'],
    summary: 'Preempting dependency by offering indispensable capability, distance, or self-sufficiency.',
  },
  assertive: {
    title: 'Assertive Triad (3, 7, 8)',
    family: 'Hornevian Stance',
    types: ['3', '7', '8'],
    summary: 'Moving directly against resistance to claim momentum, agency, and scope.',
  },
  compliant: {
    title: 'Compliant Triad (1, 2, 6)',
    family: 'Hornevian Stance',
    types: ['1', '2', '6'],
    summary: 'Aligning with duty, reciprocal obligation, and shared rules to earn steadiness.',
  },
  withdrawn: {
    title: 'Withdrawn Triad (4, 5, 9)',
    family: 'Hornevian Stance',
    types: ['4', '5', '9'],
    summary: 'Stepping back into interior space to conserve autonomy, depth, or equilibrium.',
  },
  positive: {
    title: 'Positive Triad (2, 7, 9)',
    family: 'Harmonic Group',
    types: ['2', '7', '9'],
    summary: 'Reframing friction toward warmth, possibility, or peaceful continuity.',
  },
  reactive: {
    title: 'Reactive Triad (4, 6, 8)',
    family: 'Harmonic Group',
    types: ['4', '6', '8'],
    summary: 'Demanding immediate emotional candor and clear boundaries when stability breaks.',
  },
  competency: {
    title: 'Competency Triad (1, 3, 5)',
    family: 'Harmonic Group',
    types: ['1', '3', '5'],
    summary: 'Containing feeling behind procedure, measurement, and objective analysis under stress.',
  },
};

export function buildBatchPopulatedSlides(
  optionId: string,
  libraryData: LibraryV2State,
  handleFooter: string,
  issueStamp: string,
): { deckTitle: string; slides: CarouselSlideMeta[] } {
  const footer = handleFooter || 'theenneagramcompendium.com';
  const tag = issueStamp || 'Vol. I · Archival Edition';

  if (optionId.startsWith('center:')) {
    const centerName = optionId.replace('center:', '') as 'Gut' | 'Heart' | 'Head';
    const cores = libraryData.coreTypes.filter((c) => c.center === centerName);
    const title = `${centerName} Center (${cores.map((c) => c.type).join('-')})`;
    const focusId: ExhibitionFocusId =
      centerName === 'Gut' ? 'gut' : centerName === 'Heart' ? 'heart' : 'head';

    return {
      deckTitle: title,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: 'Three Centers · Structural Group',
          headline: `${centerName} Center`,
          subtitle: `Points ${cores.map((c) => c.type).join(', ')}: distinct defenses anchored in the ${centerName.toLowerCase()} intelligence.`,
          editionTag: tag,
          footer,
          exhibitFocus: focusId,
        }),
        ...cores.map((core) =>
          createSlideForTemplate('single', {
            eyebrow: `${centerName} Center · Point ${core.type}`,
            headline: `Point ${core.type}: ${core.label}`,
            typeLine: `Fixation: ${core.coreFixation} · Virtue: ${core.virtue}`,
            subtitle: core.epithet,
            body: core.houseSummary.slice(0, 265),
            editionTag: `Passion: ${core.passion}`,
            footer,
            exhibitFocus: core.type,
          }),
        ),
        createSlideForTemplate('closing', {
          eyebrow: 'Section II · Library',
          headline: `Study the ${centerName} Center`,
          prompt: `Compare Points ${cores.map((c) => c.type).join(', ')} side by side inside Core Types and the Catalog.`,
          editionTag: tag,
          footer,
        }),
      ],
    };
  }

  if (optionId.startsWith('triad:')) {
    const triadKey = optionId.replace('triad:', '');
    const spec = TRIAD_POINTS_MAP[triadKey] ?? TRIAD_POINTS_MAP.attachment;
    const cores = spec.types
      .map((t) => libraryData.coreTypes.find((c) => c.type === t))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    return {
      deckTitle: spec.title,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: `${spec.family} Triad`,
          headline: spec.title,
          subtitle: spec.summary,
          editionTag: tag,
          footer,
          exhibitFocus: triadKey === 'attachment' ? 'triangle' : 'hourglass',
        }),
        ...cores.map((core) =>
          createSlideForTemplate('single', {
            eyebrow: `${spec.family} · ${core.center} Center`,
            headline: `Point ${core.type}: ${core.label}`,
            typeLine: `Fixation: ${core.coreFixation} · Virtue: ${core.virtue}`,
            subtitle: core.epithet,
            body: core.houseSummary.slice(0, 265),
            editionTag: `Arrows: ${core.arrowStress} / ${core.arrowGrowth}`,
            footer,
            exhibitFocus: core.type,
          }),
        ),
        createSlideForTemplate('closing', {
          eyebrow: 'Triad Reference',
          headline: 'Compare Triad Mechanics',
          prompt: 'Open the Compendium Library to review how object relations, Hornevian, and harmonic stances intersect.',
          editionTag: tag,
          footer,
        }),
      ],
    };
  }

  if (optionId.startsWith('wings:')) {
    const coreId = optionId.replace('wings:', '') as CoreType;
    const core = libraryData.coreTypes.find((c) => c.type === coreId) ?? libraryData.coreTypes[0];
    const wings = libraryData.wings.filter((w) => w.core === core.type);
    const wA = wings[0] ?? libraryData.wings[0];
    const wB = wings[1] ?? libraryData.wings[1];

    return {
      deckTitle: `Point ${core.type} Wings (${wA.code} & ${wB.code})`,
      slides: [
        createSlideForTemplate('cover', {
          eyebrow: `Wing Set · ${core.center} Center`,
          headline: `Point ${core.type} Wing Polarity`,
          subtitle: `${wA.code} (${wA.title}) vs. ${wB.code} (${wB.title}) around Core ${core.coreFixation}.`,
          editionTag: tag,
          footer,
          exhibitFocus: core.type,
        }),
        ...[wA, wB].map((w) =>
          createSlideForTemplate('single', {
            eyebrow: `Wing Tilt · ${w.center} Center`,
            headline: `${w.code}: ${w.title}`,
            typeLine: `Core ${w.core} tilted by ${w.wing}`,
            subtitle: w.pacing,
            body: `${w.expressionShift} ${w.unchangedCore}`.slice(0, 270),
            editionTag: w.code,
            footer,
            exhibitFocus: core.type,
          }),
        ),
        createSlideForTemplate('comparison', {
          eyebrow: 'Wing Contrast',
          headline: `${wA.code} vs. ${wB.code}`,
          leftLabel: wA.code,
          leftHeading: wA.title,
          leftBody: `${wA.pacing}. ${wA.tone}`.slice(0, 220),
          rightLabel: wB.code,
          rightHeading: wB.title,
          rightBody: `${wB.pacing}. ${wB.tone}`.slice(0, 220),
          body: wA.unchangedCore.slice(0, 145),
          editionTag: `Point ${core.type} Wings`,
          footer,
        }),
        createSlideForTemplate('closing', {
          eyebrow: 'Wings Archive',
          headline: `Browse ${wA.code} & ${wB.code} Records`,
          prompt: 'Filter the Catalog by wing tilt or compare records side by side.',
          editionTag: tag,
          footer,
        }),
      ],
    };
  }

  // Instinctual Trio
  return {
    deckTitle: 'Instinctual Drives (SP / SO / SX)',
    slides: [
      createSlideForTemplate('cover', {
        eyebrow: 'Section II · Instinctual Drives',
        headline: 'Three Instinctual Arenas',
        subtitle: 'Self-Preservation, Social, and Sexual drives redirect where core fixation concentrates energy.',
        editionTag: tag,
        footer,
      }),
      ...libraryData.instincts.map((drive) =>
        createSlideForTemplate('single', {
          eyebrow: `Instinctual Drive · ${drive.code}`,
          headline: drive.name,
          typeLine: drive.primaryArena,
          subtitle: 'Stacking & Instinctual Dynamics',
          body: drive.houseThesis.slice(0, 265),
          editionTag: `${drive.code} Dominant`,
          footer,
        }),
      ),
      createSlideForTemplate('closing', {
        eyebrow: 'Instinct Reference',
        headline: 'Explore Stacking Mechanics',
        prompt: 'Read blind-spot costs and stacking variations inside Instinctual Drives.',
        editionTag: tag,
        footer,
      }),
    ],
  };
}

export function getFormatPresetMeta(preset: FormatPresetId): FormatPresetMeta {
  return FORMAT_PRESETS.find((p) => p.id === preset) ?? FORMAT_PRESETS[0];
}

export function getDeckDimensions(
  preset: FormatPresetId,
  aspect: CarouselAspect,
  overrides?: {
    customWidth?: number;
    customHeight?: number;
    slide?: Pick<CarouselSlideMeta, 'useCustomSlideSize' | 'slideWidth' | 'slideHeight'> | null;
  },
): { width: number; height: number } {
  if (
    overrides?.slide?.useCustomSlideSize &&
    typeof overrides.slide.slideWidth === 'number' &&
    typeof overrides.slide.slideHeight === 'number'
  ) {
    return {
      width: clampSlideDim(overrides.slide.slideWidth, 1080),
      height: clampSlideDim(overrides.slide.slideHeight, 1350),
    };
  }
  if (preset === 'custom') {
    return {
      width: clampSlideDim(overrides?.customWidth, 1080),
      height: clampSlideDim(overrides?.customHeight, 1350),
    };
  }
  if (preset === 'ig-carousel') {
    return aspect === '1:1'
      ? { width: 1080, height: 1080 }
      : { width: 1080, height: 1350 };
  }
  const meta = getFormatPresetMeta(preset);
  return { width: meta.width, height: meta.height };
}

export function formatAspectRatioLabel(width: number, height: number): string {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(w, h);
  const rw = w / d;
  const rh = h / d;
  if (rw <= 25 && rh <= 25) return `${rw}:${rh}`;
  const dec = w / h;
  return dec >= 1 ? `${dec.toFixed(2)}:1` : `1:${(1 / dec).toFixed(2)}`;
}
