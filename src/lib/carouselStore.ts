export const FORMAT_STUDIO_STORAGE_KEY = 'enneagram-format-studio-v1';

export type CarouselTemplateId =
  | 'cover'
  | 'single'
  | 'comparison'
  | 'quote'
  | 'closing';

export type FormatPresetId =
  | 'ig-carousel'
  | 'yt-classic'
  | 'yt-thumb'
  | 'yt-short'
  | 'yt-endcard';

export type CarouselAspect = '4:5' | '1:1';
export type CarouselThemeId = 'light' | 'sepia' | 'dark';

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
}

export interface CarouselDeckState {
  version: 1;
  deckTitle: string;
  preset: FormatPresetId;
  aspect: CarouselAspect;
  theme: CarouselThemeId;
  sepiaTone: boolean;
  classicPillarbox: boolean;
  showSlideNumbers: boolean;
  editionHeader: string;
  handleFooter: string;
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
  'yt-classic',
  'yt-thumb',
  'yt-short',
  'yt-endcard',
]);

const VALID_TEMPLATES = new Set<CarouselTemplateId>([
  'cover',
  'single',
  'comparison',
  'quote',
  'closing',
]);

const VALID_ASPECTS = new Set<CarouselAspect>(['4:5', '1:1']);
const VALID_THEMES = new Set<CarouselThemeId>(['light', 'sepia', 'dark']);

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
    attribution: 'The Enneagram Compendium',
    prompt: 'Continue reading in the full index.',
    footer: 'theenneagramcompendium.com',
    staticDurationSec: 3.5,
  };

  if (template === 'cover') {
    return {
      ...base,
      eyebrow: 'Section II · Reading Notes',
      headline: 'Attention Before Behavior',
      subtitle: 'How core fixations shape perception long before habit or personality becomes visible.',
      editionTag: 'Issue 01 · House Framework',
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
      eyebrow: 'House Thesis',
      quote: 'A wing alters pacing, tone, and outward style, yet the core fixation and defense remain intact.',
      attribution: 'Compendium Editorial Desk',
      editionTag: 'Structural Note',
      ...overrides,
    };
  }

  return {
    ...base,
    eyebrow: 'End of Dispatch',
    headline: 'Read the Full Record',
    prompt: 'Browse Core Types, Wings, Instinctual Drives, and catalog comparisons inside The Enneagram Compendium.',
    footer: 'theenneagramcompendium.com',
    editionTag: 'Save for Reference',
    ...overrides,
  };
}

export function getDefaultCarouselDeck(): CarouselDeckState {
  return {
    version: 1,
    deckTitle: 'Fixation & Virtue Dispatch',
    preset: 'ig-carousel',
    aspect: '4:5',
    theme: 'light',
    sepiaTone: true,
    classicPillarbox: true,
    showSlideNumbers: true,
    editionHeader: 'The Enneagram Compendium',
    handleFooter: 'theenneagramcompendium.com',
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
        eyebrow: 'House Note',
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
    .map((item, idx) => {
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
      } satisfies CarouselSlideMeta;
    })
    .filter((s): s is CarouselSlideMeta => s !== null);

  return {
    version: 1,
    deckTitle: cleanText(raw.deckTitle, defaults.deckTitle, 100) || defaults.deckTitle,
    preset,
    aspect,
    theme,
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
    handleFooter: cleanText(raw.handleFooter, defaults.handleFooter, 90),
    slides: sanitizedSlides.length > 0 ? sanitizedSlides : defaults.slides,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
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
  };
}

export function getFormatPresetMeta(preset: FormatPresetId): FormatPresetMeta {
  return FORMAT_PRESETS.find((p) => p.id === preset) ?? FORMAT_PRESETS[0];
}

export function getDeckDimensions(
  preset: FormatPresetId,
  aspect: CarouselAspect,
): { width: number; height: number } {
  if (preset === 'ig-carousel') {
    return aspect === '1:1'
      ? { width: 1080, height: 1080 }
      : { width: 1080, height: 1350 };
  }
  const meta = getFormatPresetMeta(preset);
  return { width: meta.width, height: meta.height };
}

export function getExportFilenameBase(
  preset: FormatPresetId,
  slideIndex?: number,
): string {
  const meta = getFormatPresetMeta(preset);
  if (typeof slideIndex === 'number') {
    return `${meta.filePrefix}-${String(slideIndex + 1).padStart(2, '0')}`;
  }
  return meta.filePrefix;
}
