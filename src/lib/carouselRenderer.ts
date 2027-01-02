import {
  CAROUSEL_PALETTES,
  DEFAULT_FEATURING_BACKGROUND_COLOR,
  type CarouselDeckState,
  type CarouselEffectsConfig,
  type CarouselPalette,
  type CarouselSlideMeta,
  type MediaFitMode,
  type SafeZoneOverlayId,
  type SlideMediaTransform,
  formatAspectRatioLabel,
  getDeckDimensions,
  getDefaultSafeOverlaysForPreset,
  getExportFilenameBase,
  getFormatPresetMeta,
} from './carouselStore';
import {
  type FontPairingDef,
  type FontPairingId,
  getFontPairingDef,
  loadFontPairingFonts,
  loadPublicationFontPairing,
} from './fontPairings';
import { formatCoreWing, formatTrifix } from './validation';
import type { EnneagramEntry } from '../types/enneagram';
import {
  applyMediaTintAndFeather,
  applyPaperTextureOverlay,
  getKenBurnsCrop,
  getMediaFilterString,
  renderTransitionBlend,
  resolveEffectiveMediaTreatment,
} from './carouselEffects';
import {
  drawBeforeAfterSlide,
  drawWelcomeSlide,
  drawFieldNoteSlide,
  drawIndexChecklistSlide,
  drawPortraitFrameSlide,
  drawPullQuoteSlide,
  drawTriadMatrixSlide,
  type TemplateRenderContext,
} from './carouselTemplates';
import {
  computeEffectiveSlideDurationSec,
  decodeAudioBufferForBlob,
  detectAudioMuxSupport,
  scheduleVoiceoverSlice,
  type EphemeralVoiceoverAsset,
} from './carouselAudio';
import {
  createCanvasTextTracker,
  drawTextLayerBox,
  type MeasuredTextSlot,
} from './carouselTextLayer';

export type EphemeralMediaKind = 'image' | 'video';

export interface EphemeralMediaAsset {
  slideId: string;
  kind: EphemeralMediaKind;
  objectUrl: string;
  fileName: string;
  mimeType: string;
  durationSec?: number;
  imageEl?: HTMLImageElement;
  videoEl?: HTMLVideoElement;
}

export interface RenderSlideOptions {
  scale?: number;
  showSafeMargins?: boolean;
  safeZoneOverlays?: SafeZoneOverlayId[];
  exhibitCanvas?: HTMLCanvasElement | null;
  featuredEntry?: EnneagramEntry;
  featuredPortrait?: HTMLImageElement | null;
  motionProgress01?: number;
  slideElapsedMs?: number;
  slideDurationMs?: number;
  isVideoPlayback?: boolean;
  onTextSlotsMeasured?: (slots: MeasuredTextSlot[]) => void;
}

const DEFAULT_MONO_STACK = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

export function resolveSlideFontPairing(
  deck: CarouselDeckState,
  slide?: CarouselSlideMeta,
): FontPairingDef {
  return getFontPairingDef(slide?.fontPairing ?? deck.fontPairing);
}

function collectDeckFontPairingIds(
  deck: CarouselDeckState,
  slideIndices?: number[],
): FontPairingId[] {
  const seen = new Set<FontPairingId>();
  seen.add(getFontPairingDef(deck.fontPairing).id);
  const list = slideIndices
    ? slideIndices.map((idx) => deck.slides[idx]).filter(Boolean)
    : deck.slides;
  for (const s of list) {
    seen.add(resolveSlideFontPairing(deck, s).id);
  }
  return Array.from(seen);
}

function formatSlideIndex(index: number, total: number): string {
  return `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
}

export function getFeaturingBackgroundTones(color: string): {
  primary: string;
  muted: string;
  accent: string;
  borderStrong: string;
  borderLine: string;
} {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1] ?? '000000';
  const channels = [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const luminance = channels
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);

  return luminance > 0.42
    ? {
        primary: '#29231D',
        muted: '#62584B',
        accent: '#762D2A',
        borderStrong: '#71614D',
        borderLine: '#AA9C87',
      }
    : {
        primary: '#F1E8D5',
        muted: '#C4B89F',
        accent: '#DCA49A',
        borderStrong: '#D9CCB7',
        borderLine: '#817767',
      };
}

function fitSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean || maxWidth <= 0) return '';
  if (ctx.measureText(clean).width <= maxWidth) return clean;

  let trimmed = clean;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trimEnd()}...`;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.trim();
  if (!clean || maxWidth <= 0 || maxLines <= 0) return [];

  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];
  let truncated = false;

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const trimmedPara = paragraphs[pIdx].trim();
    if (!trimmedPara) {
      if (lines.length > 0 && lines.length < maxLines) lines.push('');
      continue;
    }

    const words = trimmedPara.split(/\s+/);
    let current = '';

    for (let wIdx = 0; wIdx < words.length; wIdx++) {
      const word = words[wIdx];
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = word;
        } else {
          lines.push(fitSingleLine(ctx, word, maxWidth));
          current = '';
        }
        if (lines.length === maxLines) {
          if (current || wIdx < words.length - 1 || pIdx < paragraphs.length - 1) {
            truncated = true;
          }
          break;
        }
      }
    }

    if (lines.length === maxLines) break;
    if (current && lines.length < maxLines) {
      lines.push(current);
      if (lines.length === maxLines && pIdx < paragraphs.length - 1) {
        truncated = true;
        break;
      }
    }
  }

  if (truncated && lines.length > 0) {
    const lastIdx = lines.length - 1;
    let last = lines[lastIdx].replace(/\.+$/, '').trimEnd();
    while (last.length > 1 && ctx.measureText(`${last}...`).width > maxWidth) {
      const spaceIdx = last.lastIndexOf(' ');
      if (spaceIdx > 0) {
        last = last.slice(0, spaceIdx).trimEnd();
      } else {
        last = last.slice(0, -1);
      }
    }
    lines[lastIdx] = `${last}...`;
  }

  return lines;
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  startY: number,
  lineHeight: number,
  align: CanvasTextAlign = 'left',
): number {
  ctx.textAlign = align;
  let y = startY;
  for (const line of lines) {
    if (line) ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

// Synchronous render guard so template media slots don't double-draw when a freeform layer overrides position/size.
let skipTemplateMediaDraw = false;

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  asset: EphemeralMediaAsset | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: CarouselPalette,
  sepiaTone: boolean,
  emptyLabel = 'Session media slot',
  exhibitCanvas?: HTMLCanvasElement | null,
  monoFont: string = DEFAULT_MONO_STACK,
  crop?: {
    panX: number;
    panY: number;
    zoom: number;
    fit?: MediaFitMode;
  },
  effects?: CarouselEffectsConfig,
  motionProgress01?: number,
): void {
  if (w <= 0 || h <= 0) return;
  if (skipTemplateMediaDraw) return;

  ctx.save();
  ctx.fillStyle = palette.mediaBg;
  ctx.fillRect(x, y, w, h);

  let source: CanvasImageSource | null = null;
  let sw = 0;
  let sh = 0;

  if (exhibitCanvas && exhibitCanvas.width > 0 && exhibitCanvas.height > 0) {
    source = exhibitCanvas;
    sw = exhibitCanvas.width;
    sh = exhibitCanvas.height;
  } else if (
    asset?.kind === 'image' &&
    asset.imageEl &&
    asset.imageEl.complete &&
    asset.imageEl.naturalWidth > 0
  ) {
    source = asset.imageEl;
    sw = asset.imageEl.naturalWidth;
    sh = asset.imageEl.naturalHeight;
  } else if (
    asset?.kind === 'video' &&
    asset.videoEl &&
    asset.videoEl.readyState >= 2 &&
    asset.videoEl.videoWidth > 0
  ) {
    source = asset.videoEl;
    sw = asset.videoEl.videoWidth;
    sh = asset.videoEl.videoHeight;
  }

  if (source && sw > 0 && sh > 0) {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const kbActive =
      effects?.transition === 'ken-burns' &&
      asset?.kind !== 'video' &&
      motionProgress01 !== undefined;
    const kbCrop = getKenBurnsCrop(
      crop?.panX ?? 0,
      crop?.panY ?? 0,
      crop?.zoom ?? 1,
      motionProgress01,
      kbActive,
    );

    const fitMode: MediaFitMode = crop?.fit ?? 'cover';
    const treatment = resolveEffectiveMediaTreatment(effects, sepiaTone);
    const filterStr = getMediaFilterString(treatment);
    if (filterStr !== 'none' && 'filter' in ctx) ctx.filter = filterStr;

    if (fitMode === 'fill') {
      ctx.drawImage(source, x, y, w, h);
    } else {
      const coverScale =
        fitMode === 'contain'
          ? Math.min(w / sw, h / sh)
          : Math.max(w / sw, h / sh);
      const zoom = Math.max(1, Math.min(5, kbCrop.zoom));
      const drawW = sw * coverScale * zoom;
      const drawH = sh * coverScale * zoom;
      const extraW = drawW - w;
      const extraH = drawH - h;
      const drawX =
        x -
        extraW / 2 -
        Math.max(0, extraW) * Math.max(-1, Math.min(1, kbCrop.panX)) / 2;
      const drawY =
        y -
        extraH / 2 -
        Math.max(0, extraH) * Math.max(-1, Math.min(1, kbCrop.panY)) / 2;
      ctx.drawImage(source, drawX, drawY, drawW, drawH);
    }
    if ('filter' in ctx) ctx.filter = 'none';
    applyMediaTintAndFeather(ctx, x, y, w, h, effects, sepiaTone, palette);
  } else {
    const innerPad = Math.max(10, Math.min(18, Math.round(Math.min(w, h) * 0.045)));
    ctx.strokeStyle = palette.borderLine;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      x + innerPad,
      y + innerPad,
      Math.max(0, w - innerPad * 2),
      Math.max(0, h - innerPad * 2),
    );

    const r = Math.min(34, Math.min(w, h) * 0.14);
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2 - r * 0.42, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = palette.textMuted;
    const labelSize = Math.max(13, Math.min(18, Math.round(w * 0.03)));
    ctx.font = `500 ${labelSize}px ${monoFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      fitSingleLine(ctx, emptyLabel.toUpperCase(), w - innerPad * 4),
      x + w / 2,
      y + h / 2 + r * 1.15,
    );
  }

  ctx.restore();
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawCompendiumEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.8, radius * 0.045);

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 9; i++) {
    const angle = (-90 + i * 40) * (Math.PI / 180);
    pts.push({
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    });
  }

  ctx.lineWidth = Math.max(1.4, radius * 0.034);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(pts[3].x, pts[3].y);
  ctx.lineTo(pts[6].x, pts[6].y);
  ctx.closePath();
  ctx.stroke();

  ctx.lineWidth = Math.max(1.2, radius * 0.028);
  ctx.beginPath();
  const order = [1, 4, 2, 8, 5, 7];
  ctx.moveTo(pts[order[0]].x, pts[order[0]].y);
  for (let i = 1; i < order.length; i++) {
    ctx.lineTo(pts[order[i]].x, pts[order[i]].y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

interface FrameGeometry {
  padX: number;
  topY: number;
  bottomY: number;
  contentW: number;
  scaleU: number;
  chromeScale: number;
  insetX: number;
  insetY: number;
}

function drawFrameChrome(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: CarouselPalette,
  deck: CarouselDeckState,
  slideIndex: number,
  monoFont: string,
): FrameGeometry {
  const isClassic = deck.preset === 'yt-classic';
  const isShort = deck.preset === 'yt-short';
  const isThumb = deck.preset === 'yt-thumb';
  const isWide = width > height;
  const scaleU = Math.min(width, height) / 1080;
  const chromeScale = Math.max(0.86, scaleU);

  if (deck.slides[slideIndex]?.template === 'featuring') {
    const featuringColor =
      deck.slides[slideIndex]?.featuringBackgroundColor ??
      DEFAULT_FEATURING_BACKGROUND_COLOR;
    const tones = getFeaturingBackgroundTones(featuringColor);
    ctx.fillStyle = featuringColor;
    ctx.fillRect(0, 0, width, height);
    const outerM = Math.round(28 * chromeScale);
    const innerM = Math.round(38 * chromeScale);
    ctx.strokeStyle = tones.borderStrong;
    ctx.lineWidth = Math.max(1.5, 2 * chromeScale);
    ctx.strokeRect(outerM, outerM, width - outerM * 2, height - outerM * 2);
    ctx.strokeStyle = tones.borderLine;
    ctx.lineWidth = 1;
    ctx.strokeRect(innerM, innerM, width - innerM * 2, height - innerM * 2);
    const padX = Math.round(52 * chromeScale);
    return {
      padX,
      topY: Math.round(164 * chromeScale),
      bottomY: height - Math.round(236 * chromeScale),
      contentW: width - padX * 2,
      scaleU: Math.min(width / 1080, height / 1920),
      chromeScale,
      insetX: 0,
      insetY: 0,
    };
  }

  ctx.fillStyle = isClassic && deck.classicPillarbox ? palette.outerBg : palette.canvasBg;
  ctx.fillRect(0, 0, width, height);

  // Classic 4:3 subtle broadcast pillarbox matte & restraint
  const insetX = isClassic && deck.classicPillarbox ? 44 : 0;
  const insetY = isClassic && deck.classicPillarbox ? 18 : 0;

  if (insetX > 0 || insetY > 0) {
    ctx.fillStyle = palette.canvasBg;
    ctx.fillRect(insetX, insetY, width - insetX * 2, height - insetY * 2);

    ctx.save();
    ctx.strokeStyle =
      deck.theme === 'dark' ? 'rgba(237,230,217,0.024)' : 'rgba(20,17,14,0.024)';
    ctx.lineWidth = 1;
    for (let sy = insetY; sy < height - insetY; sy += 6) {
      ctx.beginPath();
      ctx.moveTo(insetX, sy);
      ctx.lineTo(width - insetX, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Top crimson accent bar
  ctx.fillStyle = palette.accent;
  ctx.fillRect(insetX, insetY, width - insetX * 2, Math.round(9 * chromeScale));

  const outerM = Math.round(28 * chromeScale);
  const innerM = Math.round(38 * chromeScale);
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = Math.max(1.5, 2 * chromeScale);
  ctx.strokeRect(
    insetX + outerM,
    insetY + outerM,
    width - (insetX + outerM) * 2,
    height - (insetY + outerM) * 2,
  );
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(
    insetX + innerM,
    insetY + innerM,
    width - (insetX + innerM) * 2,
    height - (insetY + innerM) * 2,
  );

  // Platform safe clearances for YouTube Shorts (9:16) and YouTube Thumbnail (16:9)
  const safeTopExtra = isShort ? 128 : isThumb ? 12 : 0;
  const safeBotExtra = isShort ? 152 : isThumb ? 12 : 0;

  const padX = insetX + Math.round((isWide ? 68 : 74) * chromeScale);
  const contentW = width - padX * 2;
  const headerY = insetY + safeTopExtra + Math.round(74 * chromeScale);

  // Header metadata row (width-budgeted so left and right never collide)
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${Math.round(16 * chromeScale)}px ${monoFont}`;

  const stampText = deck.issueStamp?.trim() ? deck.issueStamp.trim().toUpperCase() : '';
  let headerRightLabel = '';
  if (deck.showSlideNumbers && deck.slides.length > 1 && !isThumb) {
    const idxText = formatSlideIndex(slideIndex, deck.slides.length);
    headerRightLabel = stampText ? `${stampText} · ${idxText}` : idxText;
  } else if (stampText) {
    headerRightLabel = stampText;
  } else if (isClassic) {
    headerRightLabel = '4:3 BROADCAST';
  } else if (isThumb) {
    headerRightLabel = 'THUMBNAIL';
  } else if (isShort) {
    headerRightLabel = '9:16 SHORT';
  }

  let rightHeaderW = 0;
  if (headerRightLabel) {
    const fittedRight = fitSingleLine(ctx, headerRightLabel, contentW * 0.46);
    rightHeaderW = ctx.measureText(fittedRight).width;
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.accentText;
    ctx.fillText(fittedRight, width - padX, headerY);
  }

  const leftHeaderMaxW = Math.max(
    120,
    contentW - (rightHeaderW > 0 ? rightHeaderW + Math.round(28 * chromeScale) : 0),
  );
  const headerLeftText = fitSingleLine(
    ctx,
    (deck.editionHeader || 'The Enneagram Movement Compendium').toUpperCase(),
    leftHeaderMaxW,
  );
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.textMuted;
  ctx.fillText(headerLeftText, padX, headerY);

  const ruleY = headerY + Math.round(24 * chromeScale);
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = Math.max(1.5, 2 * chromeScale);
  ctx.beginPath();
  ctx.moveTo(padX, ruleY);
  ctx.lineTo(width - padX, ruleY);
  ctx.stroke();

  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, ruleY + 5);
  ctx.lineTo(width - padX, ruleY + 5);
  ctx.stroke();

  // Footer hairline & non-overlapping footer labels
  const footerLineY = height - insetY - safeBotExtra - Math.round(80 * chromeScale);
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerLineY);
  ctx.lineTo(width - padX, footerLineY);
  ctx.stroke();

  const slide = deck.slides[slideIndex];
  const footerY = footerLineY + Math.round(26 * chromeScale);
  ctx.font = `400 ${Math.round(15 * chromeScale)}px ${monoFont}`;

  let rightFooterW = 0;
  if (slide?.editionTag?.trim()) {
    const fittedTag = fitSingleLine(
      ctx,
      slide.editionTag.toUpperCase(),
      contentW * 0.42,
    );
    rightFooterW = ctx.measureText(fittedTag).width;
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.textSecondary;
    ctx.fillText(fittedTag, width - padX, footerY);
  }

  const footerLeftRaw =
    slide?.footer?.trim() || deck.handleFooter || 'theenneagramcompendium.com';
  const leftFooterMaxW = Math.max(
    120,
    contentW - (rightFooterW > 0 ? rightFooterW + Math.round(28 * chromeScale) : 0),
  );
  const fittedFooterLeft = fitSingleLine(ctx, footerLeftRaw, leftFooterMaxW);
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.textMuted;
  ctx.fillText(fittedFooterLeft, padX, footerY);

  return {
    padX,
    topY: ruleY + Math.round(28 * chromeScale),
    bottomY: footerLineY - Math.round(24 * chromeScale),
    contentW,
    scaleU,
    chromeScale,
    insetX,
    insetY,
  };
}

export function drawFeaturingAvatar(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null | undefined,
  x: number,
  y: number,
  size: number,
  palette: CarouselPalette,
  sepiaTone: boolean,
  monoFont: string,
  borderColor: string = palette.borderStrong,
  crop?: {
    panX?: number;
    panY?: number;
    zoom?: number;
    fit?: MediaFitMode;
  },
): void {
  ctx.save();
  ctx.fillStyle = palette.mediaBg;
  ctx.fillRect(x, y, size, size);
  if (image?.complete && image.naturalWidth > 0 && image.naturalHeight > 0) {
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.clip();
    const fit = crop?.fit ?? 'cover';
    const zoom = Math.max(1, Math.min(5, crop?.zoom ?? 1));
    const panX = Math.max(-1, Math.min(1, crop?.panX ?? 0));
    const panY = Math.max(-1, Math.min(1, crop?.panY ?? 0));
    let drawW: number;
    let drawH: number;
    if (fit === 'fill') {
      drawW = size * zoom;
      drawH = size * zoom;
    } else if (fit === 'contain') {
      const containScale = Math.min(size / image.naturalWidth, size / image.naturalHeight) * zoom;
      drawW = image.naturalWidth * containScale;
      drawH = image.naturalHeight * containScale;
    } else {
      const coverScale = Math.max(size / image.naturalWidth, size / image.naturalHeight) * zoom;
      drawW = image.naturalWidth * coverScale;
      drawH = image.naturalHeight * coverScale;
    }
    const slackX = Math.max(0, (drawW - size) / 2);
    const slackY = Math.max(0, (drawH - size) / 2);
    const drawX = x + (size - drawW) / 2 - panX * slackX;
    const drawY = y + (size - drawH) / 2 - panY * slackY;
    if (sepiaTone && 'filter' in ctx) ctx.filter = getMediaFilterString('sepia');
    ctx.drawImage(image, drawX, drawY, drawW, drawH);
    if ('filter' in ctx) ctx.filter = 'none';
  } else {
    ctx.strokeStyle = palette.borderLine;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 8, y + 8, size - 16, size - 16);
    drawCompendiumEmblem(ctx, x + size / 2, y + size / 2, size * 0.2, palette.accent);
    ctx.font = `500 9px ${monoFont}`;
    ctx.fillStyle = palette.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('PORTRAIT', x + size / 2, y + size - 10);
  }
  ctx.restore();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, size, size);
}

function drawFeaturingSlide(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  deck: CarouselDeckState,
  slideIndex: number,
  slide: CarouselSlideMeta,
  mediaAsset: EphemeralMediaAsset | undefined,
  palette: CarouselPalette,
  displayFont: string,
  bodyFont: string,
  monoFont: string,
  featuredEntry?: EnneagramEntry,
  featuredPortrait?: HTMLImageElement | null,
): void {
  const unit = Math.min(width / 1080, height / 1920);
  const originX = (width - 1080 * unit) / 2;
  const originY = (height - 1920 * unit) / 2;
  const sx = (value: number) => originX + value * unit;
  const sy = (value: number) => originY + value * unit;
  const ss = (value: number) => value * unit;
  const featuringColor =
    slide.featuringBackgroundColor ?? DEFAULT_FEATURING_BACKGROUND_COLOR;
  const surroundTones = getFeaturingBackgroundTones(featuringColor);

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${ss(13)}px ${monoFont}`;
  ctx.fillStyle = surroundTones.muted;
  ctx.textAlign = 'left';
  ctx.fillText('FORMAT STUDIO · FEATURING', sx(76), sy(72));
  if (deck.showSlideNumbers && deck.slides.length > 1) {
    ctx.textAlign = 'right';
    ctx.fillStyle = surroundTones.accent;
    ctx.fillText(formatSlideIndex(slideIndex, deck.slides.length), sx(1004), sy(72));
  }

  const mediaX = sx(76);
  const mediaY = sy(128);
  const mediaW = ss(652);
  const mediaH = ss(1110);
  drawCoverMedia(
    ctx,
    mediaAsset,
    mediaX,
    mediaY,
    mediaW,
    mediaH,
    palette,
    deck.sepiaTone,
    'UPLOAD FEATURED ART',
    undefined,
    monoFont,
    {
      panX: slide.mediaPanX ?? 0,
      panY: slide.mediaPanY ?? 0,
      zoom: slide.mediaZoom ?? 1,
      fit: slide.mediaFitMode ?? 'cover',
    },
  );

  if (slide.featuringRailVisible !== false) {
    const railX = sx(slide.featuringRailX ?? 790);
    const railY = sy(slide.featuringRailY ?? 204);
    ctx.strokeStyle = surroundTones.borderLine;
    ctx.lineWidth = Math.max(1, ss(1));
    ctx.beginPath();
    ctx.moveTo(railX + ss(24), railY - ss(34));
    ctx.lineTo(railX + ss(24), railY + ss(382));
    ctx.stroke();
    ctx.font = `600 ${ss(17)}px ${monoFont}`;
    ctx.fillStyle = surroundTones.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [index, letter] of 'FEATURING'.split('').entries()) {
      ctx.fillText(letter, railX, railY + index * ss(42));
    }
    ctx.font = `500 ${ss(10)}px ${monoFont}`;
    ctx.fillStyle = surroundTones.muted;
    ctx.textAlign = 'left';
    ctx.fillText(fitSingleLine(ctx, 'ARCHIVE PROFILE', ss(188)), railX + ss(48), railY + ss(375));
  }

  // Exact 4:5 Type Card (560 x 700 on 1080 x 1920 artboard) matching exported Compendium cards
  const cardX = sx(444);
  const cardY = sy(1144);
  const cardW = ss(560);
  const cardH = ss(700);
  ctx.fillStyle = palette.canvasBg;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = Math.max(1.5, ss(2));
  ctx.strokeRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = Math.max(1, ss(1));
  ctx.strokeRect(cardX + ss(8), cardY + ss(8), cardW - ss(16), cardH - ss(16));

  const community =
    slide.featuredCommunityLabel?.trim() ||
    featuredEntry?.category.toUpperCase() ||
    'COMMUNITY';
  const publication =
    slide.featuredPublicationLabel?.trim() || 'THE ENNEAGRAM MOVEMENT COMPENDIUM';
  const name = slide.featuredName?.trim() || featuredEntry?.name || '';
  const subtitle = slide.featuredSubtitle?.trim() || featuredEntry?.subtitle || '';
  const core =
    slide.featuredCore?.trim() ||
    (featuredEntry ? formatCoreWing(featuredEntry.core, featuredEntry.wing) : '');
  const trifix =
    slide.featuredTrifix?.trim() ||
    (featuredEntry ? formatTrifix(featuredEntry.trifix, featuredEntry.trifixWings) : '');
  const instincts = slide.featuredInstincts?.trim() || featuredEntry?.instincts || '';
  const footerTags =
    slide.featuredFooterTags?.trim() ||
    [featuredEntry?.category, featuredEntry?.subtitle].filter(Boolean).join(' · ') ||
    'FEATURED PROFILE';

  // Header row inside 4:5 Type Card
  ctx.font = `600 ${ss(11)}px ${monoFont}`;
  ctx.fillStyle = palette.textMuted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(fitSingleLine(ctx, community.toUpperCase(), ss(190)), cardX + ss(24), cardY + ss(30));
  ctx.font = `500 ${ss(10)}px ${monoFont}`;
  ctx.fillStyle = palette.accentText;
  ctx.textAlign = 'right';
  ctx.fillText(
    fitSingleLine(ctx, publication.toUpperCase(), ss(296)),
    cardX + cardW - ss(24),
    cardY + ss(30),
  );
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = Math.max(1, ss(1));
  ctx.beginPath();
  ctx.moveTo(cardX + ss(24), cardY + ss(50));
  ctx.lineTo(cardX + cardW - ss(24), cardY + ss(50));
  ctx.stroke();

  // Centered square portrait frame
  const avatarSize = ss(276);
  const avatarX = cardX + (cardW - avatarSize) / 2;
  const avatarY = cardY + ss(66);
  drawFeaturingAvatar(
    ctx,
    featuredPortrait,
    avatarX,
    avatarY,
    avatarSize,
    palette,
    deck.sepiaTone,
    monoFont,
    palette.accent,
  );

  // Centered Display Name & Subtitle
  const cardCenterX = cardX + cardW / 2;
  const innerTextW = cardW - ss(48);
  ctx.font = `700 ${ss(name.length > 24 ? 25 : 31)}px ${displayFont}`;
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const nameLines = wrapText(ctx, name || 'Choose a database profile', innerTextW, 2);
  const nameStartY = nameLines.length > 1 ? cardY + ss(350) : cardY + ss(356);
  const nameLineH = nameLines.length > 1 ? ss(30) : ss(36);
  drawLines(ctx, nameLines, cardCenterX, nameStartY, nameLineH, 'center');

  const subtitleText = subtitle || (!featuredEntry ? 'Select a profile to populate this Type Card.' : '');
  if (subtitleText) {
    ctx.font = `400 ${ss(13)}px ${bodyFont}`;
    ctx.fillStyle = palette.textSecondary;
    const subStartY = nameLines.length > 1 ? cardY + ss(414) : cardY + ss(398);
    const subtitleLines = wrapText(ctx, subtitleText, innerTextW, nameLines.length > 1 ? 1 : 2);
    drawLines(ctx, subtitleLines, cardCenterX, subStartY, ss(18), 'center');
  }

  // Divider above typology stats
  const statDividerY = cardY + ss(446);
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = Math.max(1, ss(1));
  ctx.beginPath();
  ctx.moveTo(cardX + ss(24), statDividerY);
  ctx.lineTo(cardX + cardW - ss(24), statDividerY);
  ctx.stroke();

  // 3-column Typology Stat Boxes (Core accented, Trifix, Instincts)
  const fields = [
    { label: 'CORE', value: core || '—', accent: true },
    { label: 'TRIFIX', value: trifix || '—', accent: false },
    { label: 'INSTINCTS', value: instincts || '—', accent: false },
  ];
  const fieldY = cardY + ss(464);
  const fieldH = ss(126);
  const gap = ss(10);
  const fieldW = (cardW - ss(48) - gap * 2) / 3;
  fields.forEach((field, index) => {
    const fieldX = cardX + ss(24) + index * (fieldW + gap);
    ctx.fillStyle = field.accent ? palette.accentSoft : palette.panelBg;
    ctx.fillRect(fieldX, fieldY, fieldW, fieldH);
    ctx.strokeStyle = field.accent ? palette.accent : palette.borderLine;
    ctx.lineWidth = Math.max(1, ss(field.accent ? 1.5 : 1));
    ctx.strokeRect(fieldX, fieldY, fieldW, fieldH);

    ctx.font = `600 ${ss(10)}px ${monoFont}`;
    ctx.fillStyle = palette.textMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(field.label, fieldX + ss(14), fieldY + ss(14));

    const valFontSize = field.label === 'TRIFIX' && field.value.length > 7 ? 17 : 19;
    ctx.font = `600 ${ss(valFontSize)}px ${monoFont}`;
    ctx.fillStyle = field.accent ? palette.accentText : palette.textPrimary;
    const valueLines = wrapText(ctx, field.value, fieldW - ss(28), 3);
    drawLines(ctx, valueLines, fieldX + ss(14), fieldY + ss(42), ss(24), 'left');
  });

  // Footer section
  const footerY = cardY + ss(608);
  ctx.font = `600 ${ss(9)}px ${monoFont}`;
  ctx.fillStyle = palette.textMuted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('FOOTER TAGS', cardX + ss(24), footerY);
  ctx.font = `500 ${ss(12)}px ${monoFont}`;
  ctx.fillStyle = palette.accentText;
  const tagLines = wrapText(ctx, footerTags.toUpperCase(), cardW - ss(48), 2);
  drawLines(ctx, tagLines, cardX + ss(24), footerY + ss(18), ss(17), 'left');
  ctx.restore();
}

function drawSafeMarginOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  geom: FrameGeometry,
  _deck: CarouselDeckState,
  palette: CarouselPalette,
  overlays: SafeZoneOverlayId[],
  monoFont: string,
): void {
  if (overlays.length === 0) return;
  const { padX, topY, bottomY, contentW, chromeScale } = geom;
  const labelFont = `500 ${Math.round(13 * chromeScale)}px ${monoFont}`;

  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.fillStyle = palette.accentText;
  ctx.lineWidth = Math.max(1.5, 1.5 * chromeScale);
  ctx.font = labelFont;

  if (overlays.includes('margin')) {
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(padX, topY, contentW, Math.max(0, bottomY - topY));
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('SAFE CONTENT ZONE', padX + contentW - 8, topY + 8);
    ctx.restore();
  }

  if (overlays.includes('ig-indicators')) {
    ctx.save();
    const topBarH = Math.round(height * 0.085);
    const botBarY = Math.round(height * 0.875);

    ctx.fillStyle = palette.accentSoft;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(0, 0, width, topBarH);
    ctx.fillRect(0, botBarY, width, height - botBarY);

    ctx.globalAlpha = 0.78;
    ctx.strokeStyle = palette.accent;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(0, topBarH);
    ctx.lineTo(width, topBarH);
    ctx.moveTo(0, botBarY);
    ctx.lineTo(width, botBarY);
    ctx.stroke();

    // Pagination dots preview bar centered near bottom
    ctx.setLineDash([]);
    const dotY = botBarY + Math.round((height - botBarY) * 0.38);
    const dotRadius = Math.max(4, Math.round(5 * chromeScale));
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(width / 2 + i * dotRadius * 3.2, dotY, i === 0 ? dotRadius * 1.15 : dotRadius * 0.85, 0, Math.PI * 2);
      if (i === 0) {
        ctx.fillStyle = palette.accentText;
        ctx.fill();
      } else {
        ctx.strokeStyle = palette.accent;
        ctx.stroke();
      }
    }

    ctx.fillStyle = palette.accentText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('IG HEADER CLEARANCE', 28, topBarH / 2);
    ctx.fillText('IG DOTS & ACTION BAR', 28, botBarY + 22);
    ctx.restore();
  }

  if (overlays.includes('yt-shorts')) {
    ctx.save();
    const shortTopY = Math.round(height * 0.11);
    const shortBotY = Math.round(height * 0.79);
    const shortRightX = Math.max(width - 144, Math.round(width * 0.86));

    ctx.fillStyle = palette.accentSoft;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(0, 0, width, shortTopY);
    ctx.fillRect(0, shortBotY, width, height - shortBotY);
    ctx.fillRect(shortRightX, shortTopY, width - shortRightX, shortBotY - shortTopY);

    ctx.globalAlpha = 0.8;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(0, shortTopY);
    ctx.lineTo(width, shortTopY);
    ctx.moveTo(0, shortBotY);
    ctx.lineTo(width, shortBotY);
    ctx.moveTo(shortRightX, shortTopY);
    ctx.lineTo(shortRightX, shortBotY);
    ctx.stroke();

    ctx.fillStyle = palette.accentText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('SHORTS TOP SEARCH UI', 28, shortTopY - 24);
    ctx.fillText('SHORTS CAPTION / CHANNEL ZONE', 28, shortBotY + 12);

    // Action column guides
    ctx.setLineDash([]);
    const iconCenterX = shortRightX + (width - shortRightX) / 2;
    const baseIconY = shortBotY - 240;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(iconCenterX, baseIconY + i * 56, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (overlays.includes('yt-timestamp')) {
    ctx.save();
    const badgeW = Math.round(196 * chromeScale);
    const badgeH = Math.round(64 * chromeScale);
    const bx = width - badgeW - Math.round(24 * chromeScale);
    const by = height - badgeH - Math.round(22 * chromeScale);

    ctx.fillStyle = palette.accentSoft;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(bx, by, badgeW, badgeH);
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(bx, by, badgeW, badgeH);

    ctx.fillStyle = palette.accentText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DURATION OCCLUSION', bx + badgeW / 2, by + badgeH / 2);

    // Subtle lower-left end-card / watermark corner cue on wide frames
    if (width > height) {
      const leftW = Math.round(156 * chromeScale);
      const leftH = Math.round(44 * chromeScale);
      const lx = Math.round(24 * chromeScale);
      const ly = height - leftH - Math.round(22 * chromeScale);
      ctx.strokeRect(lx, ly, leftW, leftH);
      ctx.fillText('CORNER SAFE', lx + leftW / 2, ly + leftH / 2);
    }
    ctx.restore();
  }

  ctx.restore();
}

export function getDefaultMediaRect(
  deck: CarouselDeckState,
  slideIndex: number,
  mediaNaturalAspect?: number,
): SlideMediaTransform {
  const slide = deck.slides[slideIndex] ?? deck.slides[0];
  const { width, height } = getDeckDimensions(deck.preset, deck.aspect, {
    customWidth: deck.customWidth,
    customHeight: deck.customHeight,
    slide,
  });

  if (slide?.template === 'featuring') {
    const unit = Math.min(width / 1080, height / 1920);
    const originX = (width - 1080 * unit) / 2;
    const originY = (height - 1920 * unit) / 2;
    return {
      x: Math.round(originX + 76 * unit),
      y: Math.round(originY + 128 * unit),
      width: Math.round(652 * unit),
      height: Math.round(1110 * unit),
      rotation: 0,
      lockAspect: true,
    };
  }

  const ratio = mediaNaturalAspect && Number.isFinite(mediaNaturalAspect) && mediaNaturalAspect > 0
    ? Math.max(0.35, Math.min(3.5, mediaNaturalAspect))
    : 4 / 5;
  const maxW = width * 0.64;
  const maxH = height * 0.56;
  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }
  return {
    x: Math.round((width - w) / 2),
    y: Math.round((height - h) / 2),
    width: Math.max(80, Math.round(w)),
    height: Math.max(80, Math.round(h)),
    rotation: 0,
    lockAspect: true,
  };
}

function drawFreeformMediaLayer(
  ctx: CanvasRenderingContext2D,
  transform: SlideMediaTransform,
  asset: EphemeralMediaAsset | undefined,
  palette: CarouselPalette,
  sepiaTone: boolean,
  slide: CarouselSlideMeta,
  monoFont: string,
  exhibitCanvas?: HTMLCanvasElement | null,
  effects?: CarouselEffectsConfig,
  motionProgress01?: number,
): void {
  const { x, y, width: w, height: h, rotation } = transform;
  if (w <= 0 || h <= 0) return;
  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  if (rotation) {
    ctx.rotate((rotation * Math.PI) / 180);
  }
  drawCoverMedia(
    ctx,
    asset,
    -w / 2,
    -h / 2,
    w,
    h,
    palette,
    sepiaTone,
    'UPLOAD MEDIA',
    exhibitCanvas,
    monoFont,
    {
      panX: slide.mediaPanX ?? 0,
      panY: slide.mediaPanY ?? 0,
      zoom: slide.mediaZoom ?? 1,
      fit: slide.mediaFitMode ?? 'cover',
    },
    effects,
    motionProgress01,
  );
  ctx.restore();
}

export function renderCarouselSlideToCanvas(
  canvas: HTMLCanvasElement,
  deck: CarouselDeckState,
  slideIndex: number,
  mediaAsset: EphemeralMediaAsset | undefined,
  options: RenderSlideOptions = {},
): void {
  const slide = deck.slides[slideIndex] ?? deck.slides[0];
  const { width, height } = getDeckDimensions(deck.preset, deck.aspect, {
    customWidth: deck.customWidth,
    customHeight: deck.customHeight,
    slide,
  });
  const scale = options.scale ?? 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(scale, scale);

  const palette = CAROUSEL_PALETTES[deck.theme] ?? CAROUSEL_PALETTES.light;
  const pairing = resolveSlideFontPairing(deck, slide);
  const displayFont = pairing.canvasDisplayStack;
  const bodyFont = pairing.canvasBodyStack;
  const monoFont = pairing.canvasMonoStack;
  const dScale = pairing.displayScale;
  const bScale = pairing.bodyScale;

  const geom = drawFrameChrome(ctx, width, height, palette, deck, slideIndex, monoFont);
  const { padX, topY, bottomY, contentW, scaleU, chromeScale } = geom;
  const availH = Math.max(120, bottomY - topY);
  const isWide = width > height;
  const isTall = height / width > 1.4;

  ctx.textBaseline = 'top';
  const exhibitCanvas = slide.include3dExhibit ? options.exhibitCanvas ?? null : null;

  const hasFreeformMedia = Boolean(
    slide.template !== 'welcome' &&
      slide.mediaTransform &&
      (mediaAsset || options.exhibitCanvas),
  );
  const prevSkip = skipTemplateMediaDraw;
  skipTemplateMediaDraw = hasFreeformMedia;

  const suppressTextKeys = new Set<string>(
    slide.textOverrides ? Object.keys(slide.textOverrides) : [],
  );
  const textTracker = createCanvasTextTracker(
    ctx,
    slide,
    pairing,
    monoFont,
    scale,
    suppressTextKeys,
    options.featuredEntry,
    deck.handleFooter,
    Boolean(options.onTextSlotsMeasured || suppressTextKeys.size > 0),
  );
  let measuredSlots: MeasuredTextSlot[] = [];

  try {
  const tplCtx: TemplateRenderContext = {
    ctx,
    slide,
    palette,
    fonts: pairing,
    monoFont,
    contentX: padX,
    contentY: topY,
    contentW,
    contentH: availH,
    width,
    height,
    isLandscape: isWide,
    isShortLandscape: isWide && height <= 800,
    isTallVertical: isTall,
    mediaAsset,
    sepiaTone: deck.sepiaTone,
    effects: deck.effects,
    motionProgress01: options.motionProgress01,
    exhibitCanvas,
    fitSingleLine,
    wrapText,
    drawLines,
    drawCoverMedia: (c, a, mx, my, mw, mh, p, sep, lbl, ex, mf, cr) =>
      drawCoverMedia(c, a, mx, my, mw, mh, p, sep, lbl, ex, mf, cr, deck.effects, options.motionProgress01),
  };

  if (slide.template === 'featuring') {
    drawFeaturingSlide(
      ctx,
      width,
      height,
      deck,
      slideIndex,
      slide,
      mediaAsset,
      palette,
      displayFont,
      bodyFont,
      monoFont,
      options.featuredEntry,
      options.featuredPortrait,
    );
  } else if (slide.template === 'welcome') {
    drawWelcomeSlide(tplCtx, options.featuredEntry, options.featuredPortrait);
  } else if (slide.template === 'field-note') {
    drawFieldNoteSlide(tplCtx);
  } else if (slide.template === 'index-checklist') {
    drawIndexChecklistSlide(tplCtx);
  } else if (slide.template === 'triad-matrix') {
    drawTriadMatrixSlide(tplCtx);
  } else if (slide.template === 'before-after') {
    drawBeforeAfterSlide(tplCtx);
  } else if (slide.template === 'portrait-frame') {
    drawPortraitFrameSlide(tplCtx);
  } else if (slide.template === 'pull-quote') {
    drawPullQuoteSlide(tplCtx);
  } else if (slide.template === 'cover') {
    const hasMedia =
      Boolean(mediaAsset) || Boolean(exhibitCanvas) || deck.preset === 'yt-thumb';

    if (isWide && hasMedia) {
      const mediaW = Math.round(contentW * (deck.preset === 'yt-thumb' ? 0.42 : 0.44));
      const gap = Math.round(40 * chromeScale);
      const textW = contentW - mediaW - gap;
      const mediaH = availH - Math.round(8 * chromeScale);

      const eyebrowText = slide.eyebrow.trim();
      const eyebrowSize = Math.round(18 * chromeScale);
      const hSize = Math.round((deck.preset === 'yt-thumb' ? 68 : 66) * chromeScale * dScale);
      const sSize = Math.round(25 * chromeScale * bScale);

      ctx.font = `700 ${hSize}px ${displayFont}`;
      const hLines = wrapText(ctx, slide.headline || 'Untitled Dispatch', textW, 3);

      ctx.font = `400 ${sSize}px ${bodyFont}`;
      const sLines = slide.subtitle.trim()
        ? wrapText(ctx, slide.subtitle, textW, 4)
        : [];

      const totalTextH =
        (eyebrowText ? Math.round(36 * chromeScale) : 0) +
        hLines.length * (hSize * 1.08) +
        (sLines.length > 0 ? Math.round(38 * chromeScale) + sLines.length * (sSize * 1.38) : 0);

      let y = topY + Math.max(0, Math.round((availH - totalTextH) / 2));

      if (eyebrowText) {
        ctx.font = `500 ${eyebrowSize}px ${monoFont}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'left';
        ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), textW), padX, y);
        y += Math.round(36 * chromeScale);
      }

      ctx.font = `700 ${hSize}px ${displayFont}`;
      ctx.fillStyle = palette.textPrimary;
      y = drawLines(ctx, hLines, padX, y, hSize * 1.08, 'left');

      if (sLines.length > 0) {
        y += Math.round(18 * chromeScale);
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(padX + Math.round(80 * chromeScale), y);
        ctx.stroke();
        y += Math.round(20 * chromeScale);

        ctx.font = `400 ${sSize}px ${bodyFont}`;
        ctx.fillStyle = palette.textSecondary;
        drawLines(ctx, sLines, padX, y, sSize * 1.38, 'left');
      }

      drawCoverMedia(
        ctx,
        mediaAsset,
        padX + textW + gap,
        topY + Math.round(4 * chromeScale),
        mediaW,
        mediaH,
        palette,
        deck.sepiaTone,
        deck.preset === 'yt-thumb' ? 'Portrait slot' : 'Session media',
        exhibitCanvas,
        monoFont,
      );
    } else if (hasMedia) {
      const eyebrowText = slide.eyebrow.trim();
      const mediaH = Math.round(availH * (isTall ? 0.44 : 0.46));
      const hSize = Math.round((isTall ? 66 : 60) * scaleU * dScale);
      const sSize = Math.round((isTall ? 29 : 27) * scaleU * bScale);

      ctx.font = `700 ${hSize}px ${displayFont}`;
      const hLines = wrapText(ctx, slide.headline || 'Untitled Dispatch', contentW, 3);
      ctx.font = `400 ${sSize}px ${bodyFont}`;
      const sLines = slide.subtitle.trim() ? wrapText(ctx, slide.subtitle, contentW, 3) : [];

      const totalH =
        (eyebrowText ? Math.round(36 * scaleU) : 0) +
        mediaH +
        Math.round(34 * scaleU) +
        hLines.length * (hSize * 1.08) +
        (sLines.length > 0 ? Math.round(20 * scaleU) + sLines.length * (sSize * 1.38) : 0);

      let y = topY + Math.max(0, Math.round((availH - totalH) / 2));

      if (eyebrowText) {
        ctx.font = `500 ${Math.round(18 * scaleU)}px ${monoFont}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'left';
        ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), padX, y);
        y += Math.round(36 * scaleU);
      }

      drawCoverMedia(
        ctx,
        mediaAsset,
        padX,
        y,
        contentW,
        mediaH,
        palette,
        deck.sepiaTone,
        'Session media slot',
        exhibitCanvas,
        monoFont,
      );
      y += mediaH + Math.round(34 * scaleU);

      ctx.font = `700 ${hSize}px ${displayFont}`;
      ctx.fillStyle = palette.textPrimary;
      y = drawLines(ctx, hLines, padX, y, hSize * 1.08, 'left');

      if (sLines.length > 0 && y + sSize * 1.3 < bottomY) {
        y += Math.round(18 * scaleU);
        const maxSubLines = Math.max(1, Math.floor((bottomY - y) / (sSize * 1.38)));
        const fittedSub = sLines.slice(0, maxSubLines);
        ctx.font = `400 ${sSize}px ${bodyFont}`;
        ctx.fillStyle = palette.textSecondary;
        drawLines(ctx, fittedSub, padX, y, sSize * 1.38, 'left');
      }
    } else {
      // Centered broadsheet cover without media
      const eyebrowText = slide.eyebrow.trim();
      const emblemR = Math.round((isWide ? 36 : isTall ? 54 : 44) * chromeScale);
      const hSize = Math.round((isWide ? 68 : isTall ? 92 : 82) * chromeScale * dScale);
      const sSize = Math.round((isWide ? 26 : isTall ? 32 : 28) * chromeScale * bScale);

      ctx.font = `700 ${hSize}px ${displayFont}`;
      const hLines = wrapText(
        ctx,
        slide.headline || 'Untitled Dispatch',
        contentW - Math.round(24 * chromeScale),
        isWide ? 2 : 4,
      );

      ctx.font = `400 ${sSize}px ${bodyFont}`;
      const sLines = slide.subtitle.trim()
        ? wrapText(ctx, slide.subtitle, contentW - Math.round(80 * chromeScale), isTall ? 4 : 3)
        : [];

      const eyebrowBlockH = eyebrowText ? Math.round(44 * chromeScale) : 0;
      const emblemBlockH = emblemR * 2 + Math.round(38 * chromeScale);
      const headlineBlockH = hLines.length * (hSize * 1.08);
      const subBlockH =
        sLines.length > 0 ? Math.round(48 * chromeScale) + sLines.length * (sSize * 1.42) : 0;
      const totalH = eyebrowBlockH + emblemBlockH + headlineBlockH + subBlockH;

      let y = topY + Math.max(Math.round(12 * chromeScale), Math.round((availH - totalH) / 2));

      if (eyebrowText) {
        ctx.font = `500 ${Math.round(19 * chromeScale)}px ${monoFont}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'center';
        ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), width / 2, y);
        y += eyebrowBlockH;
      }

      drawCompendiumEmblem(ctx, width / 2, y + emblemR, emblemR, palette.accent);
      y += emblemBlockH;

      ctx.font = `700 ${hSize}px ${displayFont}`;
      ctx.fillStyle = palette.textPrimary;
      y = drawLines(ctx, hLines, width / 2, y, hSize * 1.08, 'center');

      if (sLines.length > 0) {
        y += Math.round(22 * chromeScale);
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(width / 2 - Math.round(52 * chromeScale), y);
        ctx.lineTo(width / 2 + Math.round(52 * chromeScale), y);
        ctx.stroke();
        y += Math.round(26 * chromeScale);

        ctx.font = `400 ${sSize}px ${bodyFont}`;
        ctx.fillStyle = palette.textSecondary;
        drawLines(ctx, sLines, width / 2, y, sSize * 1.42, 'center');
      }
    }
  } else if (slide.template === 'single') {
    if (isWide) {
      const mediaW = Math.round(contentW * 0.43);
      const gap = Math.round(40 * chromeScale);
      const textX = padX + mediaW + gap;
      const textW = contentW - mediaW - gap;

      drawCoverMedia(
        ctx,
        mediaAsset,
        padX,
        topY,
        mediaW,
        availH,
        palette,
        deck.sepiaTone,
        'Upload portrait / video',
        exhibitCanvas,
        monoFont,
      );

      let y = topY + Math.round(8 * chromeScale);
      if (slide.eyebrow.trim()) {
        ctx.font = `500 ${Math.round(17 * chromeScale)}px ${monoFont}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'left';
        ctx.fillText(fitSingleLine(ctx, slide.eyebrow.toUpperCase(), textW), textX, y);
        y += Math.round(32 * chromeScale);
      }
      if (slide.typeLine.trim()) {
        ctx.font = `500 ${Math.round(18 * chromeScale)}px ${monoFont}`;
        ctx.fillStyle = palette.accentText;
        const typeLines = wrapText(ctx, slide.typeLine.toUpperCase(), textW, 2);
        y = drawLines(ctx, typeLines, textX, y, Math.round(26 * chromeScale), 'left');
        y += Math.round(8 * chromeScale);
      }

      const tSize = Math.round(50 * chromeScale * dScale);
      ctx.font = `700 ${tSize}px ${displayFont}`;
      ctx.fillStyle = palette.textPrimary;
      const tLines = wrapText(ctx, slide.headline || 'Archival Record', textW, 2);
      y = drawLines(ctx, tLines, textX, y, tSize * 1.08, 'left');

      if (slide.subtitle.trim()) {
        y += Math.round(10 * chromeScale);
        ctx.font = `500 ${Math.round(19 * chromeScale)}px ${monoFont}`;
        ctx.fillStyle = palette.textMuted;
        const subLines = wrapText(ctx, slide.subtitle, textW, 2);
        y = drawLines(ctx, subLines, textX, y, Math.round(27 * chromeScale), 'left');
      }

      if (slide.body.trim() && y + Math.round(60 * chromeScale) < bottomY) {
        y += Math.round(16 * chromeScale);
        ctx.strokeStyle = palette.borderLine;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(textX, y);
        ctx.lineTo(width - padX, y);
        ctx.stroke();
        y += Math.round(20 * chromeScale);

        const bSize = Math.round(24 * chromeScale * bScale);
        const maxLines = Math.max(2, Math.floor((bottomY - y) / (bSize * 1.4)));
        ctx.font = `400 ${bSize}px ${bodyFont}`;
        ctx.fillStyle = palette.textSecondary;
        const bLines = wrapText(ctx, slide.body, textW, maxLines);
        drawLines(ctx, bLines, textX, y, bSize * 1.4, 'left');
      }
    } else {
      const mediaH = Math.round(availH * (isTall ? 0.43 : 0.44));
      const eyebrowText = slide.eyebrow.trim();
      const tSize = Math.round((isTall ? 58 : 52) * scaleU * dScale);
      const bSize = Math.round((isTall ? 29 : 26) * scaleU * bScale);

      ctx.font = `500 ${Math.round(19 * scaleU)}px ${monoFont}`;
      const typeLines = slide.typeLine.trim()
        ? wrapText(ctx, slide.typeLine.toUpperCase(), contentW, 2)
        : [];

      ctx.font = `700 ${tSize}px ${displayFont}`;
      const tLines = wrapText(ctx, slide.headline || 'Archival Record', contentW, 2);

      ctx.font = `500 ${Math.round(20 * scaleU)}px ${monoFont}`;
      const subLines = slide.subtitle.trim() ? wrapText(ctx, slide.subtitle, contentW, 2) : [];

      const textEstH =
        (typeLines.length > 0 ? typeLines.length * Math.round(27 * scaleU) + Math.round(10 * scaleU) : 0) +
        tLines.length * (tSize * 1.08) +
        (subLines.length > 0 ? Math.round(8 * scaleU) + subLines.length * Math.round(28 * scaleU) : 0);

      const usedBeforeBody =
        (eyebrowText ? Math.round(34 * scaleU) : 0) +
        mediaH +
        Math.round(28 * scaleU) +
        textEstH +
        Math.round(36 * scaleU);

      const remainingH = Math.max(0, availH - usedBeforeBody);
      const maxBodyLines = Math.max(2, Math.floor(remainingH / (bSize * 1.42)));
      ctx.font = `400 ${bSize}px ${bodyFont}`;
      const bLines = slide.body.trim()
        ? wrapText(ctx, slide.body, contentW, Math.min(isTall ? 6 : 4, maxBodyLines))
        : [];

      const totalBlockH =
        usedBeforeBody -
        (bLines.length === 0 ? Math.round(36 * scaleU) : 0) +
        bLines.length * (bSize * 1.42);

      let y = topY + Math.max(0, Math.round((availH - totalBlockH) / 2));

      if (eyebrowText) {
        ctx.font = `500 ${Math.round(18 * scaleU)}px ${monoFont}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'left';
        ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), padX, y);
        y += Math.round(34 * scaleU);
      }

      drawCoverMedia(
        ctx,
        mediaAsset,
        padX,
        y,
        contentW,
        mediaH,
        palette,
        deck.sepiaTone,
        'Upload portrait / video',
        exhibitCanvas,
        monoFont,
      );
      y += mediaH + Math.round(28 * scaleU);

      if (typeLines.length > 0) {
        ctx.font = `500 ${Math.round(19 * scaleU)}px ${monoFont}`;
        ctx.fillStyle = palette.accentText;
        y = drawLines(ctx, typeLines, padX, y, Math.round(27 * scaleU), 'left');
        y += Math.round(10 * scaleU);
      }

      ctx.font = `700 ${tSize}px ${displayFont}`;
      ctx.fillStyle = palette.textPrimary;
      y = drawLines(ctx, tLines, padX, y, tSize * 1.08, 'left');

      if (subLines.length > 0) {
        y += Math.round(8 * scaleU);
        ctx.font = `500 ${Math.round(20 * scaleU)}px ${monoFont}`;
        ctx.fillStyle = palette.textMuted;
        y = drawLines(ctx, subLines, padX, y, Math.round(28 * scaleU), 'left');
      }

      if (bLines.length > 0) {
        y += Math.round(16 * scaleU);
        ctx.strokeStyle = palette.borderLine;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(width - padX, y);
        ctx.stroke();
        y += Math.round(20 * scaleU);

        ctx.font = `400 ${bSize}px ${bodyFont}`;
        ctx.fillStyle = palette.textSecondary;
        drawLines(ctx, bLines, padX, y, bSize * 1.42, 'left');
      }
    }
  } else if (slide.template === 'comparison') {
    const eyebrowText = slide.eyebrow.trim();
    const headSize = Math.round((isWide ? 48 : isTall ? 64 : 58) * chromeScale * dScale);
    ctx.font = `700 ${headSize}px ${displayFont}`;
    const hLines = wrapText(ctx, slide.headline || 'Side-by-Side Contrast', contentW, 2);

    const headerBlockH =
      (eyebrowText ? Math.round(36 * chromeScale) : 0) +
      hLines.length * (headSize * 1.08) +
      Math.round(24 * chromeScale);

    const noteSize = Math.round(21 * chromeScale * bScale);
    ctx.font = `400 ${noteSize}px ${bodyFont}`;
    const noteLines = slide.body.trim() ? wrapText(ctx, slide.body, contentW, 2) : [];
    const noteBlockH =
      noteLines.length > 0 ? Math.round(22 * chromeScale) + noteLines.length * Math.round(28 * chromeScale) : 0;

    const exhibitBandH = exhibitCanvas
      ? Math.round(availH * (isWide ? 0.3 : 0.28))
      : 0;
    const exhibitBandGap = exhibitCanvas ? Math.round(22 * chromeScale) : 0;

    const maxAvailableBoxH = Math.max(
      170,
      availH - headerBlockH - noteBlockH - exhibitBandH - exhibitBandGap,
    );
    const colGap = Math.round(24 * chromeScale);
    const colW = (contentW - colGap) / 2;
    const innerPad = Math.round(28 * chromeScale);
    const innerW = colW - innerPad * 2;
    const chSize = Math.round((isWide ? 34 : 38) * chromeScale * dScale);
    const cbSize = Math.round((isWide ? 22 : 25) * chromeScale * bScale);

    const measureColHeight = (heading: string, body: string) => {
      ctx.font = `700 ${chSize}px ${displayFont}`;
      const ch = wrapText(ctx, heading || 'Heading', innerW, 2);
      ctx.font = `400 ${cbSize}px ${bodyFont}`;
      const maxBodyLines = Math.max(2, Math.floor((maxAvailableBoxH - Math.round(170 * chromeScale)) / (cbSize * 1.44)));
      const cb = wrapText(ctx, body, innerW, maxBodyLines);
      return (
        Math.round(32 * chromeScale) +
        Math.round(36 * chromeScale) +
        ch.length * (chSize * 1.12) +
        Math.round(36 * chromeScale) +
        cb.length * (cbSize * 1.44) +
        Math.round(32 * chromeScale)
      );
    };

    const neededH = Math.max(
      measureColHeight(slide.leftHeading, slide.leftBody),
      measureColHeight(slide.rightHeading, slide.rightBody),
    );
    const minCardH = isTall && !exhibitCanvas ? Math.round(availH * 0.44) : maxAvailableBoxH;
    const boxH = Math.min(maxAvailableBoxH, Math.max(minCardH, neededH));
    const totalGroupH = headerBlockH + exhibitBandH + exhibitBandGap + boxH + noteBlockH;

    let y = topY + Math.max(0, Math.round((availH - totalGroupH) / 2));

    if (eyebrowText) {
      ctx.font = `500 ${Math.round(18 * chromeScale)}px ${monoFont}`;
      ctx.fillStyle = palette.accentText;
      ctx.textAlign = 'left';
      ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), padX, y);
      y += Math.round(36 * chromeScale);
    }

    ctx.font = `700 ${headSize}px ${displayFont}`;
    ctx.fillStyle = palette.textPrimary;
    y = drawLines(ctx, hLines, padX, y, headSize * 1.08, 'left');
    y += Math.round(24 * chromeScale);

    if (exhibitCanvas && exhibitBandH > 0) {
      drawCoverMedia(
        ctx,
        undefined,
        padX,
        y,
        contentW,
        exhibitBandH,
        palette,
        deck.sepiaTone,
        '3D Exhibit Stage',
        exhibitCanvas,
        monoFont,
      );
      y += exhibitBandH + exhibitBandGap;
    }

    const boxTop = y;

    const drawCol = (
      cx: number,
      label: string,
      heading: string,
      body: string,
      highlight: boolean,
    ) => {
      ctx.fillStyle = highlight ? palette.accentSoft : palette.panelBg;
      ctx.fillRect(cx, boxTop, colW, boxH);
      ctx.strokeStyle = highlight ? palette.accent : palette.borderStrong;
      ctx.lineWidth = highlight ? 2.5 : 1.5;
      ctx.strokeRect(cx, boxTop, colW, boxH);

      const innerX = cx + innerPad;
      let cy = boxTop + Math.round(32 * chromeScale);

      ctx.font = `500 ${Math.round(17 * chromeScale)}px ${monoFont}`;
      ctx.fillStyle = highlight ? palette.accentText : palette.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText(fitSingleLine(ctx, (label || 'Column').toUpperCase(), innerW), innerX, cy);
      cy += Math.round(36 * chromeScale);

      ctx.font = `700 ${chSize}px ${displayFont}`;
      ctx.fillStyle = palette.textPrimary;
      const chLines = wrapText(ctx, heading || 'Heading', innerW, 2);
      cy = drawLines(ctx, chLines, innerX, cy, chSize * 1.12, 'left');

      cy += Math.round(14 * chromeScale);
      ctx.strokeStyle = highlight ? palette.accent : palette.borderLine;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(innerX, cy);
      ctx.lineTo(innerX + Math.round(60 * chromeScale), cy);
      ctx.stroke();
      cy += Math.round(20 * chromeScale);

      const maxLines = Math.max(
        2,
        Math.floor((boxTop + boxH - Math.round(22 * chromeScale) - cy) / (cbSize * 1.44)),
      );
      ctx.font = `400 ${cbSize}px ${bodyFont}`;
      ctx.fillStyle = palette.textSecondary;
      const cbLines = wrapText(ctx, body, innerW, maxLines);
      drawLines(ctx, cbLines, innerX, cy, cbSize * 1.44, 'left');
    };

    drawCol(padX, slide.leftLabel, slide.leftHeading, slide.leftBody, false);
    drawCol(padX + colW + colGap, slide.rightLabel, slide.rightHeading, slide.rightBody, true);

    if (noteLines.length > 0) {
      ctx.font = `400 ${noteSize}px ${bodyFont}`;
      ctx.fillStyle = palette.textMuted;
      drawLines(
        ctx,
        noteLines,
        padX,
        boxTop + boxH + Math.round(20 * chromeScale),
        Math.round(28 * chromeScale),
        'left',
      );
    }
  } else if (slide.template === 'quote') {
    const ruleW = Math.round(200 * chromeScale);
    const eyebrowText = slide.eyebrow.trim();
    const qText = slide.quote.trim() || 'Add a thesis statement or archival excerpt.';

    let qSize = Math.round(
      (qText.length > 200 ? 36 : qText.length > 120 ? 44 : isWide ? 48 : isTall ? 60 : 54) *
        chromeScale *
        bScale,
    );
    const maxQuoteW = contentW - Math.round(56 * chromeScale);

    ctx.font = `italic 500 ${qSize}px ${bodyFont}`;
    let qLines = wrapText(ctx, qText, maxQuoteW, isWide ? 5 : 8);

    ctx.font = `500 ${Math.round(20 * chromeScale)}px ${monoFont}`;
    const attrLines = slide.attribution.trim()
      ? wrapText(ctx, slide.attribution.toUpperCase(), contentW - 40, 2)
      : [];

    const exhibitBoxH = exhibitCanvas ? Math.round(availH * (isWide ? 0.34 : 0.3)) : 0;
    const exhibitBoxW = exhibitCanvas ? Math.round(isWide ? contentW * 0.56 : contentW * 0.78) : 0;
    const exhibitGap = exhibitCanvas ? Math.round(24 * chromeScale) : 0;

    const calcQuoteBlockH = () =>
      (eyebrowText ? Math.round(46 * chromeScale) : 0) +
      (exhibitCanvas ? exhibitBoxH + exhibitGap : 0) +
      Math.round(68 * chromeScale) +
      qLines.length * (qSize * 1.32) +
      Math.round(30 * chromeScale) +
      attrLines.length * Math.round(28 * chromeScale);

    while (calcQuoteBlockH() > availH - 20 && qSize > Math.round(22 * chromeScale)) {
      qSize -= 3;
      ctx.font = `italic 500 ${qSize}px ${bodyFont}`;
      qLines = wrapText(ctx, qText, maxQuoteW, isWide ? 4 : 8);
    }

    const totalH = calcQuoteBlockH();
    let y = topY + Math.max(Math.round(8 * chromeScale), Math.round((availH - totalH) / 2));

    if (eyebrowText) {
      ctx.font = `500 ${Math.round(18 * chromeScale)}px ${monoFont}`;
      ctx.fillStyle = palette.accentText;
      ctx.textAlign = 'center';
      ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), width / 2, y);
      y += Math.round(46 * chromeScale);
    }

    if (exhibitCanvas && exhibitBoxH > 0) {
      drawCoverMedia(
        ctx,
        undefined,
        Math.round((width - exhibitBoxW) / 2),
        y,
        exhibitBoxW,
        exhibitBoxH,
        palette,
        deck.sepiaTone,
        '3D Exhibit Stage',
        exhibitCanvas,
        monoFont,
      );
      y += exhibitBoxH + exhibitGap;
    }

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - ruleW / 2, y);
    ctx.lineTo(width / 2 + ruleW / 2, y);
    ctx.stroke();

    ctx.font = `700 ${Math.round(52 * chromeScale * dScale)}px ${displayFont}`;
    ctx.fillStyle = palette.accentText;
    ctx.textAlign = 'center';
    ctx.fillText('\u201C', width / 2, y + Math.round(12 * chromeScale));

    y += Math.round(68 * chromeScale);

    ctx.font = `italic 500 ${qSize}px ${bodyFont}`;
    ctx.fillStyle = palette.textPrimary;
    y = drawLines(ctx, qLines, width / 2, y, qSize * 1.32, 'center');

    y += Math.round(20 * chromeScale);
    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - ruleW / 2, y);
    ctx.lineTo(width / 2 + ruleW / 2, y);
    ctx.stroke();
    y += Math.round(24 * chromeScale);

    if (attrLines.length > 0) {
      ctx.font = `500 ${Math.round(20 * chromeScale)}px ${monoFont}`;
      ctx.fillStyle = palette.textSecondary;
      drawLines(ctx, attrLines, width / 2, y, Math.round(28 * chromeScale), 'center');
    }
  } else {
    // Closing Card / Chapter Slate
    const hasMedia = Boolean(mediaAsset) || Boolean(exhibitCanvas);
    const eyebrowText = slide.eyebrow.trim();
    const headSize = Math.round((isWide ? 54 : isTall ? 68 : 62) * chromeScale * dScale);
    const pSize = Math.round((isWide ? 24 : 26) * chromeScale * bScale);
    const mediaH = hasMedia ? Math.round(availH * (isWide ? 0.34 : 0.35)) : 0;
    const emblemR = Math.round((isWide ? 38 : isTall ? 54 : 46) * chromeScale);

    ctx.font = `700 ${headSize}px ${displayFont}`;
    const hLines = wrapText(
      ctx,
      slide.headline || 'Read the Full Record',
      contentW - Math.round(32 * chromeScale),
      2,
    );

    ctx.font = `400 ${pSize}px ${bodyFont}`;
    const pLines = slide.prompt.trim()
      ? wrapText(ctx, slide.prompt, contentW - Math.round(80 * chromeScale), 4)
      : [];

    const topGraphicH = hasMedia
      ? mediaH + Math.round(30 * chromeScale)
      : emblemR * 2 + Math.round(38 * chromeScale);
    const eyebrowH = eyebrowText ? Math.round(36 * chromeScale) : 0;
    const headH = hLines.length * (headSize * 1.1);
    const dividerH = Math.round(42 * chromeScale);
    const promptH = pLines.length > 0 ? pLines.length * (pSize * 1.44) + Math.round(26 * chromeScale) : 0;
    const linkH = Math.round(28 * chromeScale);

    const totalH = topGraphicH + eyebrowH + headH + dividerH + promptH + linkH;
    let y = topY + Math.max(Math.round(6 * chromeScale), Math.round((availH - totalH) / 2));

    if (hasMedia) {
      const mediaW = Math.round(isWide ? contentW * 0.45 : contentW - 140 * scaleU);
      drawCoverMedia(
        ctx,
        mediaAsset,
        (width - mediaW) / 2,
        y,
        mediaW,
        mediaH,
        palette,
        deck.sepiaTone,
        'Session media slot',
        exhibitCanvas,
        monoFont,
      );
      y += mediaH + Math.round(30 * chromeScale);
    } else {
      drawCompendiumEmblem(ctx, width / 2, y + emblemR, emblemR, palette.accent);
      y += emblemR * 2 + Math.round(38 * chromeScale);
    }

    if (eyebrowText) {
      ctx.font = `500 ${Math.round(18 * chromeScale)}px ${monoFont}`;
      ctx.fillStyle = palette.accentText;
      ctx.textAlign = 'center';
      ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), width / 2, y);
      y += eyebrowH;
    }

    ctx.font = `700 ${headSize}px ${displayFont}`;
    ctx.fillStyle = palette.textPrimary;
    y = drawLines(ctx, hLines, width / 2, y, headSize * 1.1, 'center');

    y += Math.round(18 * chromeScale);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - Math.round(54 * chromeScale), y);
    ctx.lineTo(width / 2 + Math.round(54 * chromeScale), y);
    ctx.stroke();
    y += Math.round(24 * chromeScale);

    if (pLines.length > 0) {
      ctx.font = `400 ${pSize}px ${bodyFont}`;
      ctx.fillStyle = palette.textSecondary;
      y = drawLines(ctx, pLines, width / 2, y, pSize * 1.44, 'center');
      y += Math.round(22 * chromeScale);
    }

    const linkText =
      slide.footer.trim() || deck.handleFooter || 'theenneagramcompendium.com';
    ctx.font = `500 ${Math.round(20 * chromeScale)}px ${monoFont}`;
    ctx.fillStyle = palette.accentText;
    ctx.textAlign = 'center';
    ctx.fillText(
      fitSingleLine(ctx, linkText, contentW - 40),
      width / 2,
      Math.min(bottomY - Math.round(24 * chromeScale), y),
    );
  }

  } finally {
    measuredSlots = textTracker.getMeasuredSlots();
    textTracker.restore();
    skipTemplateMediaDraw = prevSkip;
  }

  // Render freeform positioned/resized/rotated photo or video layer above template layout
  if (hasFreeformMedia && slide.mediaTransform) {
    drawFreeformMediaLayer(
      ctx,
      slide.mediaTransform,
      mediaAsset,
      palette,
      deck.sepiaTone,
      slide,
      monoFont,
      exhibitCanvas,
      deck.effects,
      options.motionProgress01,
    );
  }

  // Render overridden template text slots (moved/resized/restyled)
  for (const slot of measuredSlots) {
    if (!slot.isCustom && slot.isOverridden && !slot.hidden) {
      drawTextLayerBox(
        ctx,
        {
          id: slot.slotKey,
          text: slot.text,
          x: slot.x,
          y: slot.y,
          width: slot.width,
          height: slot.height,
          rotation: slot.rotation,
          hidden: slot.hidden,
          ...slot.style,
        },
        pairing,
        monoFont,
      );
    }
  }

  // Render extra custom text boxes on top
  if (slide.customTextBoxes && slide.customTextBoxes.length > 0) {
    for (const box of slide.customTextBoxes) {
      drawTextLayerBox(ctx, box, pairing, monoFont);
    }
  }

  if (options.onTextSlotsMeasured) {
    options.onTextSlotsMeasured(measuredSlots);
  }

  // Apply archival paper/print effects across slide content, strictly before safe zones
  applyPaperTextureOverlay(ctx, width, height, deck.effects, palette);

  const activeOverlays =
    options.safeZoneOverlays && options.safeZoneOverlays.length > 0
      ? options.safeZoneOverlays
      : options.showSafeMargins
        ? getDefaultSafeOverlaysForPreset(deck.preset)
        : [];

  if (activeOverlays.length > 0 && options.showSafeMargins !== false) {
    drawSafeMarginOverlay(ctx, width, height, geom, deck, palette, activeOverlays, monoFont);
  }

  ctx.restore();
}

export const renderFormatSlideToCanvas = renderCarouselSlideToCanvas;

export async function waitForFonts(pairingIds?: FontPairingId[]): Promise<void> {
  const uniqueIds = Array.from(
    new Set<FontPairingId>([loadPublicationFontPairing(), ...(pairingIds ?? [])]),
  );
  await Promise.allSettled(uniqueIds.map((id) => loadFontPairingFonts(id)));
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function exportSlideAsPng(
  deck: CarouselDeckState,
  slideIndex: number,
  mediaAsset: EphemeralMediaAsset | undefined,
  exhibitCanvas?: HTMLCanvasElement | null,
  renderOptions: RenderSlideOptions = {},
): Promise<string> {
  await waitForFonts(collectDeckFontPairingIds(deck, [slideIndex]));
  const slide = deck.slides[slideIndex] ?? deck.slides[0];
  const { width, height } = getDeckDimensions(deck.preset, deck.aspect, {
    customWidth: deck.customWidth,
    customHeight: deck.customHeight,
    slide,
  });

  const hiCanvas = document.createElement('canvas');
  renderCarouselSlideToCanvas(hiCanvas, deck, slideIndex, mediaAsset, {
    ...renderOptions,
    scale: 2,
    showSafeMargins: false,
    exhibitCanvas,
  });

  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Canvas 2D rendering is unavailable in this browser.');

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(hiCanvas, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    outCanvas.toBlob(resolve, 'image/png', 1),
  );
  if (!blob) throw new Error('Could not encode PNG image.');

  const filename = `${getExportFilenameBase(deck.preset, slideIndex, deck.deckTitle)}.png`;
  triggerBlobDownload(blob, filename);
  return filename;
}

export async function exportDeckAsPngs(
  deck: CarouselDeckState,
  mediaMap: Map<string, EphemeralMediaAsset>,
  onProgress?: (current: number, total: number) => void,
  signal?: AbortSignal,
  getExhibitCanvas?: (slide: CarouselSlideMeta) => Promise<HTMLCanvasElement | null> | HTMLCanvasElement | null,
  getSlideRenderOptions?: (
    slide: CarouselSlideMeta,
  ) => Promise<RenderSlideOptions> | RenderSlideOptions,
): Promise<void> {
  await waitForFonts(collectDeckFontPairingIds(deck));
  const total = deck.slides.length;
  for (let i = 0; i < total; i++) {
    if (signal?.aborted) break;
    onProgress?.(i + 1, total);
    const slide = deck.slides[i];
    const exhibitCanvas = slide.include3dExhibit && getExhibitCanvas ? await getExhibitCanvas(slide) : null;
    const renderOptions = getSlideRenderOptions ? await getSlideRenderOptions(slide) : {};
    await exportSlideAsPng(deck, i, mediaMap.get(slide.id), exhibitCanvas, renderOptions);
    if (i < total - 1) {
      await new Promise((r) => window.setTimeout(r, 260));
    }
  }
}

export async function exportContactSheetPng(
  deck: CarouselDeckState,
  mediaMap: Map<string, EphemeralMediaAsset>,
  getExhibitCanvas?: (slide: CarouselSlideMeta) => Promise<HTMLCanvasElement | null> | HTMLCanvasElement | null,
  getSlideRenderOptions?: (
    slide: CarouselSlideMeta,
  ) => Promise<RenderSlideOptions> | RenderSlideOptions,
): Promise<string> {
  await waitForFonts(collectDeckFontPairingIds(deck));

  const total = Math.max(1, deck.slides.length);
  const cols = total === 1 ? 1 : total === 2 ? 2 : total <= 6 ? 3 : 4;
  const rows = Math.ceil(total / cols);
  const { width: slideW, height: slideH } = getDeckDimensions(deck.preset, deck.aspect, {
    customWidth: deck.customWidth,
    customHeight: deck.customHeight,
  });
  const ratio = slideW / slideH;

  const sheetW = 2400;
  const padX = 88;
  const gapX = 40;
  const gapY = 48;
  const captionH = 54;
  const headerH = 196;
  const footerH = 92;

  const cellW = Math.floor((sheetW - padX * 2 - gapX * (cols - 1)) / cols);
  const cellH = Math.round(cellW / ratio);
  const sheetH = headerH + rows * (cellH + captionH) + Math.max(0, rows - 1) * gapY + footerH + 40;

  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = sheetW;
  sheetCanvas.height = sheetH;
  const ctx = sheetCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D rendering is unavailable in this browser.');

  const palette = CAROUSEL_PALETTES[deck.theme] ?? CAROUSEL_PALETTES.light;
  const presetMeta = getFormatPresetMeta(deck.preset);
  const deckPairing = resolveSlideFontPairing(deck);

  ctx.fillStyle = palette.canvasBg;
  ctx.fillRect(0, 0, sheetW, sheetH);

  // Top crimson rule & double archival border
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 0, sheetW, 10);

  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, sheetW - 56, sheetH - 56);
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(38, 38, sheetW - 76, sheetH - 76);

  // Contact sheet masthead
  ctx.textBaseline = 'top';
  ctx.font = `500 20px ${deckPairing.canvasMonoStack}`;
  ctx.fillStyle = palette.accentText;
  ctx.textAlign = 'left';
  ctx.fillText('FORMAT STUDIO · ARCHIVAL CONTACT SHEET', padX, 70);

  const rightMeta = [
    deck.issueStamp?.trim() ? deck.issueStamp.trim().toUpperCase() : '',
    `${presetMeta.shortName.toUpperCase()} (${slideW}x${slideH})`,
    `${total} ${total === 1 ? 'FRAME' : 'FRAMES'}`,
  ]
    .filter(Boolean)
    .join(' · ');
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.textMuted;
  ctx.fillText(fitSingleLine(ctx, rightMeta, sheetW * 0.45), sheetW - padX, 70);

  ctx.textAlign = 'left';
  ctx.font = `700 ${Math.round(44 * deckPairing.displayScale)}px ${deckPairing.canvasDisplayStack}`;
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(fitSingleLine(ctx, deck.deckTitle || 'Compendium Deck', sheetW - padX * 2), padX, 106);

  const headerRuleY = 166;
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, headerRuleY);
  ctx.lineTo(sheetW - padX, headerRuleY);
  ctx.stroke();

  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, headerRuleY + 5);
  ctx.lineTo(sheetW - padX, headerRuleY + 5);
  ctx.stroke();

  // Render each slide cleanly onto a scratch canvas and composite into the grid
  const scratchCanvas = document.createElement('canvas');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  for (let i = 0; i < deck.slides.length; i++) {
    const slide = deck.slides[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padX + col * (cellW + gapX);
    const y = headerH + row * (cellH + captionH + gapY);

    const exhibitCanvas =
      slide.include3dExhibit && getExhibitCanvas ? await getExhibitCanvas(slide) : null;
    const renderOptions = getSlideRenderOptions ? await getSlideRenderOptions(slide) : {};
    renderCarouselSlideToCanvas(scratchCanvas, deck, i, mediaMap.get(slide.id), {
      ...renderOptions,
      scale: 1,
      showSafeMargins: false,
      safeZoneOverlays: [],
      exhibitCanvas,
    });

    const slideDims = getDeckDimensions(deck.preset, deck.aspect, {
      customWidth: deck.customWidth,
      customHeight: deck.customHeight,
      slide,
    });
    const fitScale = Math.min(cellW / scratchCanvas.width, cellH / scratchCanvas.height);
    const drawW = Math.round(scratchCanvas.width * fitScale);
    const drawH = Math.round(scratchCanvas.height * fitScale);
    const drawX = x + Math.round((cellW - drawW) / 2);
    const drawY = y + Math.round((cellH - drawH) / 2);

    ctx.fillStyle = palette.panelBg;
    ctx.fillRect(x, y, cellW, cellH);
    ctx.drawImage(scratchCanvas, drawX, drawY, drawW, drawH);

    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 2;
    ctx.strokeRect(drawX, drawY, drawW, drawH);

    const capY = y + cellH + 14;
    ctx.font = `500 18px ${deckPairing.canvasMonoStack}`;
    ctx.fillStyle = palette.accentText;
    ctx.textAlign = 'left';
    const numLabel = String(i + 1).padStart(2, '0');
    const tplLabel = slide.template.toUpperCase();
    const sizeTag = slide.useCustomSlideSize
      ? ` · ${slideDims.width}×${slideDims.height} (${formatAspectRatioLabel(slideDims.width, slideDims.height)})`
      : '';
    ctx.fillText(fitSingleLine(ctx, `${numLabel} · ${tplLabel}${sizeTag}`, cellW), x, capY);

    const slidePairing = resolveSlideFontPairing(deck, slide);
    ctx.font = `600 ${Math.round(18 * slidePairing.displayScale)}px ${slidePairing.canvasDisplayStack}`;
    ctx.fillStyle = palette.textPrimary;
    const titleSnippet =
      slide.headline.trim() || slide.quote.trim() || `Frame ${i + 1}`;
    ctx.fillText(fitSingleLine(ctx, titleSnippet, cellW), x, capY + 24);
  }

  // Footer
  const footerRuleY = sheetH - footerH + 10;
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerRuleY);
  ctx.lineTo(sheetW - padX, footerRuleY);
  ctx.stroke();

  ctx.font = `400 18px ${deckPairing.canvasMonoStack}`;
  ctx.fillStyle = palette.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText(
    fitSingleLine(ctx, deck.editionHeader || 'The Enneagram Movement Compendium', sheetW * 0.55),
    padX,
    footerRuleY + 20,
  );
  ctx.textAlign = 'right';
  ctx.fillText(
    fitSingleLine(ctx, deck.handleFooter || 'theenneagramcompendium.com', sheetW * 0.35),
    sheetW - padX,
    footerRuleY + 20,
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    sheetCanvas.toBlob(resolve, 'image/png', 1),
  );
  if (!blob) throw new Error('Could not encode contact sheet PNG.');

  const filename = `${getExportFilenameBase(deck.preset, undefined, deck.deckTitle, 'contact-sheet')}.png`;
  triggerBlobDownload(blob, filename);
  return filename;
}

export interface VideoCodecSupport {
  supported: boolean;
  mimeType: string;
  extension: 'mp4' | 'webm';
  label: string;
  audioMuxed?: boolean;
  audioFallbackReason?: string;
}

export function detectVideoExportSupport(): VideoCodecSupport {
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement === 'undefined' ||
    !('captureStream' in HTMLCanvasElement.prototype)
  ) {
    return {
      supported: false,
      mimeType: '',
      extension: 'webm',
      label: 'Unavailable in this browser',
    };
  }

  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm'; label: string }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4', label: 'MP4 (H.264)' },
    { mimeType: 'video/mp4', extension: 'mp4', label: 'MP4' },
    { mimeType: 'video/webm;codecs=vp9', extension: 'webm', label: 'WebM (VP9)' },
    { mimeType: 'video/webm;codecs=vp8', extension: 'webm', label: 'WebM (VP8)' },
    { mimeType: 'video/webm', extension: 'webm', label: 'WebM' },
  ];

  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return { supported: true, ...c };
    }
  }

  return {
    supported: false,
    mimeType: '',
    extension: 'webm',
    label: 'No supported video codec found',
  };
}

async function seekVideoToStart(video: HTMLVideoElement): Promise<void> {
  video.muted = true;
  video.playsInline = true;
  video.loop = false;
  if (video.readyState < 1) {
    await new Promise<void>((resolve) => {
      const done = () => resolve();
      video.addEventListener('loadedmetadata', done, { once: true });
      video.addEventListener('error', done, { once: true });
      window.setTimeout(done, 2500);
    });
  }
  try {
    video.currentTime = 0;
    await new Promise<void>((resolve) => {
      const done = () => resolve();
      video.addEventListener('seeked', done, { once: true });
      window.setTimeout(done, 350);
    });
  } catch {
    // Ignore seek failures
  }
}

export async function exportSlidesAsVideo(
  deck: CarouselDeckState,
  slideIndices: number[],
  mediaMap: Map<string, EphemeralMediaAsset>,
  filenameBase: string,
  onProgress?: (status: string, percent: number) => void,
  signal?: AbortSignal,
  renderExhibitFrame?: (
    slide: CarouselSlideMeta,
    asset: EphemeralMediaAsset | undefined,
    elapsedMs: number,
    slideDurMs: number,
    motionProgress01: number,
  ) => HTMLCanvasElement | null,
  getSlideRenderOptions?: (
    slide: CarouselSlideMeta,
  ) => Promise<RenderSlideOptions> | RenderSlideOptions,
  voiceoverMap?: Map<string, EphemeralVoiceoverAsset>,
  syncDeckToAudio?: boolean,
): Promise<VideoCodecSupport> {
  const codec = detectVideoExportSupport();
  if (!codec.supported) {
    throw new Error(
      'Video export is not supported in this browser. Try Chrome, Edge, or Firefox, or export PNG files instead.',
    );
  }

  await waitForFonts(collectDeckFontPairingIds(deck, slideIndices));
  const { width, height } = getDeckDimensions(deck.preset, deck.aspect, {
    customWidth: deck.customWidth,
    customHeight: deck.customHeight,
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const videoRenderScale =
    deck.preset === 'ig-story' ||
    slideIndices.some((idx) => deck.slides[idx]?.template === 'featuring')
      ? 2
      : 1;
  const renderCanvas =
    videoRenderScale > 1 ? document.createElement('canvas') : canvas;
  const prevSnapshotCanvas = document.createElement('canvas');
  prevSnapshotCanvas.width = width;
  prevSnapshotCanvas.height = height;
  const prevSnapshotCtx = prevSnapshotCanvas.getContext('2d');

  const curScaledCanvas = document.createElement('canvas');
  curScaledCanvas.width = width;
  curScaledCanvas.height = height;
  const curScaledCtx = curScaledCanvas.getContext('2d');

  const targetCtx = canvas.getContext('2d');
  if (!targetCtx) throw new Error('Canvas 2D rendering is unavailable in this browser.');
  targetCtx.imageSmoothingEnabled = true;
  targetCtx.imageSmoothingQuality = 'high';

  const hasAnyVoiceover = Boolean(
    voiceoverMap && slideIndices.some((idx) => voiceoverMap.has(deck.slides[idx]?.id ?? '')),
  );

  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let audioMuxed = false;
  let audioFallbackReason: string | undefined;

  const stream = canvas.captureStream(30);

  if (hasAnyVoiceover) {
    const muxInfo = detectAudioMuxSupport();
    if (muxInfo.supported) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          audioCtx = new AudioCtx();
          if (audioCtx.state === 'suspended') {
            await audioCtx.resume().catch(() => {});
          }
          audioDest = audioCtx.createMediaStreamDestination();
          audioDest.stream.getAudioTracks().forEach((track) => {
            stream.addTrack(track);
          });
          audioMuxed = audioDest.stream.getAudioTracks().length > 0;
        }
      } catch {
        audioMuxed = false;
        audioFallbackReason = 'Audio muxing failed in this browser; exported silent video.';
      }
    } else {
      audioFallbackReason = muxInfo.reason || 'Audio muxing unavailable; exported silent video.';
    }
  }

  // Pick recorder with fallback if muxed audio track is rejected by codec
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType: codec.mimeType,
      videoBitsPerSecond: 6_000_000,
    });
  } catch {
    if (audioMuxed) {
      stream.getAudioTracks().forEach((t) => stream.removeTrack(t));
      audioMuxed = false;
      audioFallbackReason =
        'Selected video codec rejected embedded audio; exported silent video instead.';
    }
    recorder = new MediaRecorder(stream, {
      mimeType: codec.mimeType,
      videoBitsPerSecond: 6_000_000,
    });
  }

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: codec.mimeType }));
    recorder.onerror = () => reject(new Error('Video recording failed during encoding.'));
  });

  const durations = slideIndices.map((idx) => {
    const s = deck.slides[idx];
    const asset = mediaMap.get(s.id);
    if (
      asset?.kind === 'video' &&
      asset.videoEl &&
      Number.isFinite(asset.videoEl.duration) &&
      asset.videoEl.duration > 0
    ) {
      return Math.min(30, Math.max(1.5, asset.videoEl.duration));
    }
    const vo = voiceoverMap?.get(s.id);
    const shouldSync = Boolean(syncDeckToAudio || s.syncHoldToAudio);
    return computeEffectiveSlideDurationSec(
      Math.min(12, s.staticDurationSec || 3.5),
      vo,
      shouldSync,
    );
  });

  const totalSec = durations.reduce((acc, d) => acc + d, 0) || 1;
  const edgeHoldMs = Math.max(0, Math.min(1500, Math.round((deck.videoHoldEdgeSec ?? 0.5) * 1000)));
  const transition = deck.effects?.transition ?? 'cut';
  const transitionDurMs = Math.round((deck.effects?.transitionDurationSec ?? 0.45) * 1000);
  let elapsedBefore = 0;

  // Pre-decode voiceover buffers cleanly before recording begins
  const decodedBuffers = new Map<string, AudioBuffer>();
  if (audioMuxed && voiceoverMap) {
    for (const idx of slideIndices) {
      const s = deck.slides[idx];
      const vo = voiceoverMap.get(s.id);
      if (vo) {
        const res = await decodeAudioBufferForBlob(vo.blob);
        if (res) decodedBuffers.set(s.id, res.buffer);
      }
    }
  }

  recorder.start(250);

  try {
    for (let i = 0; i < slideIndices.length; i++) {
      if (signal?.aborted) break;
      const slideIdx = slideIndices[i];
      const slide = deck.slides[slideIdx];
      const asset = mediaMap.get(slide.id);
      const renderOptions = getSlideRenderOptions ? await getSlideRenderOptions(slide) : {};
      const slideDurMs = durations[i] * 1000;
      const effectiveHoldMs = Math.min(edgeHoldMs, slideDurMs * 0.28);

      if (audioMuxed && audioCtx && audioDest) {
        const vo = voiceoverMap?.get(slide.id);
        const buf = decodedBuffers.get(slide.id);
        if (vo && buf) {
          scheduleVoiceoverSlice(audioCtx, audioDest, buf, vo, audioCtx.currentTime + 0.04);
        }
      }

      if (asset?.kind === 'video' && asset.videoEl) {
        await seekVideoToStart(asset.videoEl);
        try {
          await asset.videoEl.play();
        } catch {
          // Ignore autoplay restriction
        }
      }

      const computeMotionProgress = (elapsed: number): number => {
        if (elapsed <= effectiveHoldMs) return 0;
        if (elapsed >= slideDurMs - effectiveHoldMs) return 1;
        const activeSpan = Math.max(1, slideDurMs - effectiveHoldMs * 2);
        const linear = Math.max(0, Math.min(1, (elapsed - effectiveHoldMs) / activeSpan));
        return 0.5 - 0.5 * Math.cos(Math.PI * linear);
      };

      const startTime = performance.now();
      const applyTransition =
        i > 0 && (transition === 'cross-dissolve' || transition === 'slide-pan');

      await new Promise<void>((resolve) => {
        const tick = () => {
          if (signal?.aborted) {
            resolve();
            return;
          }
          const elapsed = performance.now() - startTime;
          const clampedElapsed = Math.min(slideDurMs, elapsed);
          const motionProgress = computeMotionProgress(clampedElapsed);
          const exhibitCanvas =
            slide.include3dExhibit && renderExhibitFrame
              ? renderExhibitFrame(slide, asset, clampedElapsed, slideDurMs, motionProgress)
              : null;

          renderCarouselSlideToCanvas(renderCanvas, deck, slideIdx, asset, {
            ...renderOptions,
            scale: videoRenderScale,
            showSafeMargins: false,
            safeZoneOverlays: [],
            exhibitCanvas,
            motionProgress01: motionProgress,
            slideElapsedMs: clampedElapsed,
            slideDurationMs: slideDurMs,
            isVideoPlayback: true,
          });

          if (applyTransition && clampedElapsed < transitionDurMs && prevSnapshotCtx && curScaledCtx) {
            curScaledCtx.fillStyle = CAROUSEL_PALETTES[deck.theme]?.canvasBg ?? '#0A0A0A';
            curScaledCtx.fillRect(0, 0, width, height);
            const tScale = Math.min(width / renderCanvas.width, height / renderCanvas.height);
            const tW = renderCanvas.width * tScale;
            const tH = renderCanvas.height * tScale;
            curScaledCtx.drawImage(renderCanvas, (width - tW) / 2, (height - tH) / 2, tW, tH);
            renderTransitionBlend(
              targetCtx,
              prevSnapshotCanvas,
              curScaledCanvas,
              width,
              height,
              clampedElapsed / Math.max(1, transitionDurMs),
              transition,
            );
          } else {
            if (
              videoRenderScale > 1 ||
              renderCanvas.width !== width ||
              renderCanvas.height !== height
            ) {
              targetCtx.fillStyle = CAROUSEL_PALETTES[deck.theme]?.canvasBg ?? '#0A0A0A';
              targetCtx.fillRect(0, 0, width, height);
              const fScale = Math.min(width / renderCanvas.width, height / renderCanvas.height);
              const fW = renderCanvas.width * fScale;
              const fH = renderCanvas.height * fScale;
              targetCtx.drawImage(renderCanvas, (width - fW) / 2, (height - fH) / 2, fW, fH);
            }
          }

          const pct = Math.min(
            99,
            Math.round(((elapsedBefore + clampedElapsed / 1000) / totalSec) * 100),
          );
          onProgress?.(
            `Recording frame ${i + 1} of ${slideIndices.length} (${codec.label}${audioMuxed ? ' + voice' : ''})`,
            pct,
          );

          if (elapsed >= slideDurMs) {
            resolve();
            return;
          }
          window.requestAnimationFrame(tick);
        };
        tick();
      });

      if (prevSnapshotCtx) {
        prevSnapshotCtx.clearRect(0, 0, width, height);
        prevSnapshotCtx.drawImage(canvas, 0, 0, width, height);
      }

      if (asset?.kind === 'video' && asset.videoEl) asset.videoEl.pause();
      elapsedBefore += durations[i];
    }
  } finally {
    if (recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
    if (audioCtx) audioCtx.close().catch(() => {});
  }

  if (signal?.aborted) {
    return { ...codec, audioMuxed, audioFallbackReason };
  }
  onProgress?.('Finalizing video file...', 99);
  const blob = await stopPromise;
  triggerBlobDownload(blob, `${filenameBase}.${codec.extension}`);
  onProgress?.(
    audioMuxed ? 'Video with voiceover downloaded.' : 'Video downloaded.',
    100,
  );
  return { ...codec, audioMuxed, audioFallbackReason };
}
