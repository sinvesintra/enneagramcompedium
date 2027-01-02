import type { EnneagramEntry } from '../types/enneagram';
import type {
  CarouselSlideMeta,
  SlideTextBoxStyle,
  SlideTextLayer,
  SlideTextOverride,
  TextAlignMode,
  TextFontRole,
} from './carouselStore';
import type { FontPairingDef } from './fontPairings';
import { formatCoreWing, formatTrifix } from './validation';

export type EditableTextSlotKey =
  | 'eyebrow'
  | 'headline'
  | 'subtitle'
  | 'editionTag'
  | 'typeLine'
  | 'body'
  | 'leftLabel'
  | 'leftHeading'
  | 'leftBody'
  | 'rightLabel'
  | 'rightHeading'
  | 'rightBody'
  | 'quote'
  | 'attribution'
  | 'prompt'
  | 'footer'
  | 'marginNote'
  | 'mediaCaption'
  | 'readerCue'
  | 'featuredCommunityLabel'
  | 'featuredPublicationLabel'
  | 'featuredName'
  | 'featuredSubtitle'
  | 'featuredCore'
  | 'featuredTrifix'
  | 'featuredInstincts'
  | 'featuredFooterTags';

export interface MeasuredTextSlot {
  slotKey: string;
  label: string;
  isCustom: boolean;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  style: SlideTextBoxStyle;
  isOverridden: boolean;
  hidden: boolean;
}

const SLOT_LABELS: Record<EditableTextSlotKey, string> = {
  eyebrow: 'Top Label / Eyebrow',
  headline: 'Headline',
  subtitle: 'Subtitle / Bottom Banner',
  editionTag: 'Edition Tag',
  typeLine: 'Type Line',
  body: 'Body Copy',
  leftLabel: 'Left Label',
  leftHeading: 'Left Heading',
  leftBody: 'Left Body',
  rightLabel: 'Right Label',
  rightHeading: 'Right Heading',
  rightBody: 'Right Body',
  quote: 'Quote',
  attribution: 'Attribution',
  prompt: 'Prompt / CTA',
  footer: 'Footer / URL',
  marginNote: 'Margin Note',
  mediaCaption: 'Media Caption',
  readerCue: 'Reader Cue',
  featuredCommunityLabel: 'Card Top Left',
  featuredPublicationLabel: 'Card Publication',
  featuredName: 'Member Name',
  featuredSubtitle: 'Card Subtitle',
  featuredCore: 'Core Value',
  featuredTrifix: 'Trifix Value',
  featuredInstincts: 'Instincts Value',
  featuredFooterTags: 'Card Formula Line',
};

export function getTextSlotLabel(slotKey: string, template?: string): string {
  if (template === 'welcome') {
    if (slotKey === 'eyebrow') return 'Top Banner';
    if (slotKey === 'subtitle') return 'Bottom Banner';
    if (slotKey === 'headline') return 'Member Name';
    if (slotKey === 'footer') return 'Community Callout';
  }
  return SLOT_LABELS[slotKey as EditableTextSlotKey] ?? 'Text';
}

export function resolveTextFontStack(
  role: TextFontRole,
  fonts: FontPairingDef,
  monoFont: string,
): string {
  if (role === 'mono') return monoFont;
  if (role === 'body') return fonts.canvasBodyStack;
  return fonts.canvasDisplayStack;
}

export function buildCanvasFont(
  style: Pick<SlideTextBoxStyle, 'fontRole' | 'fontSize' | 'fontWeight' | 'italic'>,
  fonts: FontPairingDef,
  monoFont: string,
): string {
  const italicPrefix = style.italic ? 'italic ' : '';
  const stack = resolveTextFontStack(style.fontRole, fonts, monoFont);
  return `${italicPrefix}${style.fontWeight} ${Math.max(8, style.fontSize)}px ${stack}`;
}

export function parseCanvasFont(
  fontStr: string,
  fonts: FontPairingDef,
  monoFont: string,
): Pick<SlideTextBoxStyle, 'fontRole' | 'fontWeight' | 'italic' | 'fontSize'> {
  const italic = /\bitalic\b/i.test(fontStr);
  const sizeMatch = fontStr.match(/(\d+(?:\.\d+)?)px/i);
  const fontSize = sizeMatch ? Math.max(8, Math.min(280, Math.round(Number(sizeMatch[1]) * 2) / 2)) : 24;

  let fontWeight: 400 | 500 | 600 | 700 = 400;
  if (/\bbold\b/i.test(fontStr) || /\b[789]00\b/.test(fontStr)) fontWeight = 700;
  else if (/\b600\b/.test(fontStr)) fontWeight = 600;
  else if (/\b500\b/.test(fontStr)) fontWeight = 500;

  const lower = fontStr.toLowerCase();
  const monoFirst = monoFont.split(',')[0]?.replace(/['"]/g, '').trim().toLowerCase() || 'mono';
  const bodyFirst = fonts.canvasBodyStack.split(',')[0]?.replace(/['"]/g, '').trim().toLowerCase() || '';

  let fontRole: TextFontRole = 'display';
  if (lower.includes('mono') || (monoFirst && lower.includes(monoFirst))) {
    fontRole = 'mono';
  } else if (bodyFirst && lower.includes(bodyFirst)) {
    fontRole = 'body';
  }

  return { fontRole, fontWeight, italic, fontSize };
}

function normalizeForMatch(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u2018\u2019'"“”`]/g, '')
    .replace(/[\u2013\u2014]+/g, ' ')
    .replace(/\.\.\.$|\u2026$/g, '')
    .replace(/^\s*[-·•|]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyUppercase(rendered: string): boolean {
  const letters = rendered.replace(/[^a-zA-Z]/g, '');
  if (letters.length < 2) return false;
  return letters === letters.toUpperCase();
}

function rgbOrHexToHex(raw: string): string {
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const m = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (m) {
    const hex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
    return `#${hex(m[1])}${hex(m[2])}${hex(m[3])}`.toUpperCase();
  }
  return '#FCF9F2';
}

export function measureTextWithTracking(
  ctx: CanvasRenderingContext2D,
  text: string,
  tracking: number,
): number {
  if (!text) return 0;
  if (!tracking) return ctx.measureText(text).width;
  let total = 0;
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i += 1) {
    total += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) total += tracking;
  }
  return Math.max(0, total);
}

export function drawTextWithTracking(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: TextAlignMode,
  tracking: number,
): void {
  if (!text) return;
  if (!tracking) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const width = measureTextWithTracking(ctx, text, tracking);
  let cursorX = x;
  if (align === 'center') cursorX = x - width / 2;
  else if (align === 'right') cursorX = x - width;
  ctx.textAlign = 'left';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + tracking;
  }
}

export function wrapTextWithTracking(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  tracking: number,
): string[] {
  const safeMax = Math.max(24, maxWidth);
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter((w) => w.length > 0);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (measureTextWithTracking(ctx, candidate, tracking) <= safeMax) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

export function drawTextLayerBox(
  ctx: CanvasRenderingContext2D,
  layer: SlideTextLayer,
  fonts: FontPairingDef,
  monoFont: string,
): void {
  if (layer.hidden) return;
  const rawText = layer.text ?? '';
  if (!rawText.trim()) return;
  const displayText = layer.uppercase ? rawText.toUpperCase() : rawText;

  const padX = layer.paddingX ?? 0;
  const padY = layer.paddingY ?? 0;
  const cx = layer.x + layer.width / 2;
  const cy = layer.y + layer.height / 2;

  ctx.save();
  ctx.translate(cx, cy);
  if (layer.rotation) {
    ctx.rotate((layer.rotation * Math.PI) / 180);
  }

  const localLeft = -layer.width / 2;
  const localTop = -layer.height / 2;

  if (layer.bgColor) {
    ctx.fillStyle = layer.bgColor;
    ctx.fillRect(localLeft, localTop, layer.width, layer.height);
  }
  if (layer.borderColor) {
    ctx.strokeStyle = layer.borderColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(localLeft, localTop, layer.width, layer.height);
  }

  ctx.font = buildCanvasFont(layer, fonts, monoFont);
  ctx.fillStyle = layer.color || '#FCF9F2';
  ctx.textBaseline = 'top';

  const innerW = Math.max(24, layer.width - padX * 2);
  const lines = wrapTextWithTracking(ctx, displayText, innerW, layer.tracking || 0);
  const lineH = layer.fontSize * (layer.lineHeight || 1.15);

  let anchorX = localLeft + padX;
  if (layer.align === 'center') anchorX = 0;
  else if (layer.align === 'right') anchorX = localLeft + layer.width - padX;

  let curY = localTop + padY;
  for (const line of lines) {
    drawTextWithTracking(ctx, line, anchorX, curY, layer.align, layer.tracking || 0);
    curY += lineH;
  }

  ctx.restore();
}

export function getSlideSlotText(
  slide: CarouselSlideMeta,
  slotKey: string,
  featuredEntry?: EnneagramEntry,
): string {
  switch (slotKey as EditableTextSlotKey) {
    case 'eyebrow':
      return slide.eyebrow || (slide.template === 'welcome' ? 'WELCOME TO' : '');
    case 'headline':
      return slide.headline || (slide.template === 'welcome' ? featuredEntry?.name || 'Denny' : '');
    case 'subtitle':
      return slide.subtitle || (slide.template === 'welcome' ? 'THE COMPENDIUM' : '');
    case 'editionTag':
      return slide.editionTag || '';
    case 'typeLine':
      return slide.typeLine || '';
    case 'body':
      return slide.body || '';
    case 'leftLabel':
      return slide.leftLabel || '';
    case 'leftHeading':
      return slide.leftHeading || '';
    case 'leftBody':
      return slide.leftBody || '';
    case 'rightLabel':
      return slide.rightLabel || '';
    case 'rightHeading':
      return slide.rightHeading || '';
    case 'rightBody':
      return slide.rightBody || '';
    case 'quote':
      return slide.quote || '';
    case 'attribution':
      return slide.attribution || '';
    case 'prompt':
      return slide.prompt || '';
    case 'footer':
      return slide.footer || (slide.template === 'welcome' ? 'enneagramcompendium.com' : '');
    case 'marginNote':
      return slide.marginNote || '';
    case 'mediaCaption':
      return slide.mediaCaption || '';
    case 'readerCue':
      return slide.readerCue || '';
    case 'featuredCommunityLabel':
      return slide.featuredCommunityLabel || 'COMMUNITY';
    case 'featuredPublicationLabel':
      return slide.featuredPublicationLabel || 'THE ENNEAGRAM MOVEMENT COMPENDIUM';
    case 'featuredName':
      return slide.featuredName || (slide.template === 'welcome' ? slide.headline || featuredEntry?.name || 'Denny' : featuredEntry?.name || '');
    case 'featuredSubtitle':
      return slide.featuredSubtitle || featuredEntry?.subtitle || (slide.template === 'welcome' ? 'Receptivity / Inertia' : '');
    case 'featuredCore':
      return slide.featuredCore || (featuredEntry ? formatCoreWing(featuredEntry.core, featuredEntry.wing) : slide.template === 'welcome' ? '9w8' : '');
    case 'featuredTrifix':
      return slide.featuredTrifix || (featuredEntry ? formatTrifix(featuredEntry.trifix, featuredEntry.trifixWings) : slide.template === 'welcome' ? '9w8-6w5-3w2' : '');
    case 'featuredInstincts':
      return slide.featuredInstincts || featuredEntry?.instincts || (slide.template === 'welcome' ? 'sp/so' : '');
    case 'featuredFooterTags':
      return slide.featuredFooterTags || (slide.template === 'welcome' ? '[Receptivity / Inertia] → +Hyper-Vigilance → +Artifice' : '');
    default:
      return '';
  }
}

interface CandidateSlot {
  key: EditableTextSlotKey;
  normalized: string;
  priority: number;
}

function buildCandidates(
  slide: CarouselSlideMeta,
  featuredEntry?: EnneagramEntry,
  deckHandleFooter?: string,
): CandidateSlot[] {
  const keys: EditableTextSlotKey[] =
    slide.template === 'welcome'
      ? [
          'eyebrow',
          'subtitle',
          'featuredCommunityLabel',
          'featuredPublicationLabel',
          'featuredName',
          'featuredSubtitle',
          'featuredCore',
          'featuredTrifix',
          'featuredInstincts',
          'featuredFooterTags',
          'footer',
        ]
      : slide.template === 'featuring'
        ? [
            'featuredCommunityLabel',
            'featuredPublicationLabel',
            'featuredName',
            'featuredSubtitle',
            'featuredCore',
            'featuredTrifix',
            'featuredInstincts',
            'featuredFooterTags',
            'eyebrow',
            'headline',
          ]
        : [
            'eyebrow',
            'headline',
            'subtitle',
            'typeLine',
            'body',
            'leftLabel',
            'leftHeading',
            'leftBody',
            'rightLabel',
            'rightHeading',
            'rightBody',
            'quote',
            'attribution',
            'prompt',
            'footer',
            'marginNote',
            'mediaCaption',
            'editionTag',
          ];

  const out: CandidateSlot[] = [];
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    let raw = getSlideSlotText(slide, key, featuredEntry);
    if (!raw && key === 'footer' && deckHandleFooter) raw = deckHandleFooter;
    const normalized = normalizeForMatch(raw);
    if (!normalized) continue;
    out.push({ key, normalized, priority: i });
  }
  return out;
}

function matchTextToSlot(
  renderedText: string,
  candidates: CandidateSlot[],
  lastMatchedKey: EditableTextSlotKey | null,
): EditableTextSlotKey | null {
  const needle = normalizeForMatch(renderedText);
  if (!needle) return null;

  // 1. Exact match (prefer shorter/earlier priority if ambiguous)
  let bestExact: CandidateSlot | null = null;
  for (const c of candidates) {
    if (c.normalized === needle) {
      if (!bestExact || c.priority < bestExact.priority) bestExact = c;
    }
  }
  if (bestExact) return bestExact.key;

  // 2. If continuing a wrapped multi-line block, prefer matching the same slot first
  if (lastMatchedKey) {
    const prev = candidates.find((c) => c.key === lastMatchedKey);
    if (prev && needle.length >= 2 && prev.normalized.includes(needle)) {
      return prev.key;
    }
  }

  // 3. Substring match for wrapped/truncated lines (pick tightest matching candidate)
  let bestPartial: CandidateSlot | null = null;
  let bestDiff = Infinity;
  for (const c of candidates) {
    if (needle.length >= 3 && (c.normalized.includes(needle) || needle.includes(c.normalized))) {
      const diff = Math.abs(c.normalized.length - needle.length);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestPartial = c;
      }
    }
  }
  return bestPartial ? bestPartial.key : null;
}

export interface ActiveTextTracker {
  getMeasuredSlots: () => MeasuredTextSlot[];
  restore: () => void;
}

export function createCanvasTextTracker(
  ctx: CanvasRenderingContext2D,
  slide: CarouselSlideMeta,
  fonts: FontPairingDef,
  monoFont: string,
  renderScale: number,
  suppressKeys: Set<string>,
  featuredEntry?: EnneagramEntry,
  deckHandleFooter?: string,
  captureSlots = true,
): ActiveTextTracker {
  const originalFillText = ctx.fillText.bind(ctx);
  const candidates = buildCandidates(slide, featuredEntry, deckHandleFooter);
  const measuredMap = new Map<
    string,
    {
      minX: number;
      minY: number;
      maxX: number;
      maxY: number;
      lineCount: number;
      style: SlideTextBoxStyle;
      rotation: number;
    }
  >();

  let lastMatchedKey: EditableTextSlotKey | null = null;

  const wrappedFillText = function (
    text: string,
    x: number,
    y: number,
    maxWidth?: number,
  ): void {
    const matched = matchTextToSlot(String(text), candidates, lastMatchedKey);
    if (matched) {
      lastMatchedKey = matched;
      if (captureSlots && !measuredMap.has('__skip_' + matched)) {
        const parsed = parseCanvasFont(ctx.font, fonts, monoFont);
        const metrics = ctx.measureText(String(text));
        const textW = Math.max(24, maxWidth ? Math.min(metrics.width, maxWidth) : metrics.width);
        const textH = Math.max(parsed.fontSize * 1.18, 16);

        let localX = x;
        if (ctx.textAlign === 'center') localX = x - textW / 2;
        else if (ctx.textAlign === 'right' || ctx.textAlign === 'end') localX = x - textW;

        let localY = y;
        if (ctx.textBaseline === 'middle') localY = y - textH / 2;
        else if (ctx.textBaseline === 'bottom' || ctx.textBaseline === 'alphabetic') {
          localY = y - textH * 0.85;
        }

        // Convert to logical slide coordinates accounting for ctx.scale(renderScale, renderScale) and any translate
        const m = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
        const scaleX = renderScale || 1;
        let worldX = localX;
        let worldY = localY;
        let rotation = 0;
        if (m) {
          const tx = (m.a * localX + m.c * localY + m.e) / scaleX;
          const ty = (m.b * localX + m.d * localY + m.f) / scaleX;
          worldX = tx;
          worldY = ty;
          const rotRad = Math.atan2(m.b, m.a);
          if (Math.abs(rotRad) > 0.005) {
            rotation = Math.round(((rotRad * 180) / Math.PI) * 10) / 10;
          }
        }

        const existing = measuredMap.get(matched);
        const align: TextAlignMode =
          ctx.textAlign === 'center'
            ? 'center'
            : ctx.textAlign === 'right' || ctx.textAlign === 'end'
              ? 'right'
              : 'left';

        if (!existing) {
          const rawColor = typeof ctx.fillStyle === 'string' ? ctx.fillStyle : '#FCF9F2';
          measuredMap.set(matched, {
            minX: worldX,
            minY: worldY,
            maxX: worldX + textW,
            maxY: worldY + textH,
            lineCount: 1,
            rotation,
            style: {
              fontRole: parsed.fontRole,
              fontSize: parsed.fontSize,
              fontWeight: parsed.fontWeight,
              italic: parsed.italic,
              uppercase: isLikelyUppercase(String(text)),
              color: rgbOrHexToHex(rawColor),
              align,
              tracking: 0,
              lineHeight: 1.15,
              bgColor: '',
              borderColor: '',
              paddingX: 0,
              paddingY: 0,
            },
          });
        } else {
          // Only merge consecutive lines if they sit reasonably close vertically
          const verticalGap = Math.abs(worldY - existing.maxY);
          if (verticalGap < existing.style.fontSize * 3.5) {
            existing.minX = Math.min(existing.minX, worldX);
            existing.minY = Math.min(existing.minY, worldY);
            existing.maxX = Math.max(existing.maxX, worldX + textW);
            existing.maxY = Math.max(existing.maxY, worldY + textH);
            existing.lineCount += 1;
            if (existing.lineCount > 1) {
              const approxLineH = (existing.maxY - existing.minY) / existing.lineCount;
              existing.style.lineHeight = Math.max(
                0.9,
                Math.min(2.2, Math.round((approxLineH / Math.max(8, existing.style.fontSize)) * 100) / 100),
              );
            }
          }
        }
      }

      if (suppressKeys.has(matched)) {
        return;
      }
    }

    if (maxWidth !== undefined) {
      originalFillText(text, x, y, maxWidth);
    } else {
      originalFillText(text, x, y);
    }
  };

  ctx.fillText = wrappedFillText as typeof ctx.fillText;

  return {
    getMeasuredSlots: () => {
      const list: MeasuredTextSlot[] = [];
      for (const [key, entry] of measuredMap.entries()) {
        const override: SlideTextOverride | undefined = slide.textOverrides?.[key];
        const baseW = Math.max(48, Math.round(entry.maxX - entry.minX + 12));
        const baseH = Math.max(20, Math.round(entry.maxY - entry.minY + 4));
        const baseX = Math.round(entry.minX - 6);
        const baseY = Math.round(entry.minY - 2);
        const mergedStyle: SlideTextBoxStyle = {
          fontRole: override?.fontRole ?? entry.style.fontRole,
          fontSize: override?.fontSize ?? entry.style.fontSize,
          fontWeight: override?.fontWeight ?? entry.style.fontWeight,
          italic: override?.italic ?? entry.style.italic,
          uppercase: override?.uppercase ?? entry.style.uppercase,
          color: override?.color ?? entry.style.color,
          align: override?.align ?? entry.style.align,
          tracking: override?.tracking ?? entry.style.tracking,
          lineHeight: override?.lineHeight ?? entry.style.lineHeight,
          bgColor: override?.bgColor ?? entry.style.bgColor ?? '',
          borderColor: override?.borderColor ?? entry.style.borderColor ?? '',
          paddingX: override?.paddingX ?? entry.style.paddingX ?? 0,
          paddingY: override?.paddingY ?? entry.style.paddingY ?? 0,
        };
        list.push({
          slotKey: key,
          label: getTextSlotLabel(key, slide.template),
          isCustom: false,
          text: getSlideSlotText(slide, key, featuredEntry),
          x: override?.x ?? baseX,
          y: override?.y ?? baseY,
          width: override?.width ?? baseW,
          height: override?.height ?? baseH,
          rotation: override?.rotation ?? entry.rotation,
          style: mergedStyle,
          isOverridden: Boolean(override),
          hidden: Boolean(override?.hidden),
        });
      }

      // Append custom text boxes on top
      if (slide.customTextBoxes && slide.customTextBoxes.length > 0) {
        for (const box of slide.customTextBoxes) {
          list.push({
            slotKey: box.id,
            label: box.text.trim().slice(0, 20) || 'Custom Text',
            isCustom: true,
            text: box.text,
            x: box.x,
            y: box.y,
            width: box.width,
            height: box.height,
            rotation: box.rotation,
            style: {
              fontRole: box.fontRole,
              fontSize: box.fontSize,
              fontWeight: box.fontWeight,
              italic: box.italic,
              uppercase: box.uppercase,
              color: box.color,
              align: box.align,
              tracking: box.tracking,
              lineHeight: box.lineHeight,
              bgColor: box.bgColor ?? '',
              borderColor: box.borderColor ?? '',
              paddingX: box.paddingX ?? 8,
              paddingY: box.paddingY ?? 4,
            },
            isOverridden: true,
            hidden: Boolean(box.hidden),
          });
        }
      }

      return list;
    },
    restore: () => {
      ctx.fillText = originalFillText;
    },
  };
}
