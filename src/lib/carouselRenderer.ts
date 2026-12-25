import {
  CAROUSEL_PALETTES,
  type CarouselDeckState,
  type CarouselPalette,
  getDeckDimensions,
  getExportFilenameBase,
} from './carouselStore';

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
}

const SERIF_STACK = '"Source Serif 4", "Newsreader", Georgia, "Times New Roman", serif';
const BODY_SERIF_STACK = '"Newsreader", "Source Serif 4", Georgia, "Times New Roman", serif';
const MONO_STACK = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
const SEPIA_FILTER = 'sepia(0.28) contrast(1.04) brightness(0.97)';

function formatSlideIndex(index: number, total: number): string {
  return `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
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
): void {
  if (w <= 0 || h <= 0) return;

  ctx.save();
  ctx.fillStyle = palette.mediaBg;
  ctx.fillRect(x, y, w, h);

  let source: CanvasImageSource | null = null;
  let sw = 0;
  let sh = 0;

  if (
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

    const targetRatio = w / h;
    const sourceRatio = sw / sh;
    let drawW = w;
    let drawH = h;
    let drawX = x;
    let drawY = y;

    if (sourceRatio > targetRatio) {
      drawH = h;
      drawW = h * sourceRatio;
      drawX = x - (drawW - w) / 2;
    } else {
      drawW = w;
      drawH = w / sourceRatio;
      drawY = y - (drawH - h) / 2;
    }

    if (sepiaTone && 'filter' in ctx) ctx.filter = SEPIA_FILTER;
    ctx.drawImage(source, drawX, drawY, drawW, drawH);
    if ('filter' in ctx) ctx.filter = 'none';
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
    ctx.font = `500 ${labelSize}px ${MONO_STACK}`;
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
): FrameGeometry {
  const isClassic = deck.preset === 'yt-classic';
  const isShort = deck.preset === 'yt-short';
  const isThumb = deck.preset === 'yt-thumb';
  const isWide = width > height;
  const scaleU = Math.min(width, height) / 1080;
  const chromeScale = Math.max(0.86, scaleU);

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
  ctx.font = `500 ${Math.round(16 * chromeScale)}px ${MONO_STACK}`;

  let headerRightLabel = '';
  if (deck.showSlideNumbers && deck.slides.length > 1 && !isThumb) {
    headerRightLabel = formatSlideIndex(slideIndex, deck.slides.length);
  } else if (isClassic) {
    headerRightLabel = '4:3 BROADCAST';
  } else if (isThumb) {
    headerRightLabel = 'THUMBNAIL';
  } else if (isShort) {
    headerRightLabel = '9:16 SHORT';
  }

  let rightHeaderW = 0;
  if (headerRightLabel) {
    const fittedRight = fitSingleLine(ctx, headerRightLabel, contentW * 0.36);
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
    (deck.editionHeader || 'The Enneagram Compendium').toUpperCase(),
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
  ctx.font = `400 ${Math.round(15 * chromeScale)}px ${MONO_STACK}`;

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

function drawSafeMarginOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  geom: FrameGeometry,
  deck: CarouselDeckState,
  palette: CarouselPalette,
): void {
  const { padX, topY, bottomY, contentW, chromeScale } = geom;
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.fillStyle = palette.accentText;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = Math.max(1.5, 1.5 * chromeScale);
  ctx.setLineDash([8, 6]);

  // Content safe box
  ctx.strokeRect(padX, topY, contentW, Math.max(0, bottomY - topY));

  ctx.font = `500 ${Math.round(13 * chromeScale)}px ${MONO_STACK}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('SAFE CONTENT ZONE', padX + contentW - 8, topY + 8);

  if (deck.preset === 'yt-short') {
    const shortTopY = 148;
    const shortBotY = height - 180;
    const shortRightX = width - 120;

    ctx.beginPath();
    ctx.moveTo(0, shortTopY);
    ctx.lineTo(width, shortTopY);
    ctx.moveTo(0, shortBotY);
    ctx.lineTo(width, shortBotY);
    ctx.moveTo(shortRightX, shortTopY);
    ctx.lineTo(shortRightX, shortBotY);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillText('SHORTS TOP CLEARANCE', 28, shortTopY - 22);
    ctx.fillText('SHORTS CAPTION / UI ZONE', 28, shortBotY + 10);
  } else if (deck.preset === 'yt-thumb') {
    const badgeW = 190;
    const badgeH = 68;
    const bx = width - badgeW - 24;
    const by = height - badgeH - 22;
    ctx.strokeRect(bx, by, badgeW, badgeH);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DURATION', bx + badgeW / 2, by + badgeH / 2);
  }

  ctx.restore();
}

export function renderCarouselSlideToCanvas(
  canvas: HTMLCanvasElement,
  deck: CarouselDeckState,
  slideIndex: number,
  mediaAsset: EphemeralMediaAsset | undefined,
  options: RenderSlideOptions = {},
): void {
  const { width, height } = getDeckDimensions(deck.preset, deck.aspect);
  const scale = options.scale ?? 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(scale, scale);

  const slide = deck.slides[slideIndex] ?? deck.slides[0];
  const palette = CAROUSEL_PALETTES[deck.theme] ?? CAROUSEL_PALETTES.light;
  const geom = drawFrameChrome(ctx, width, height, palette, deck, slideIndex);
  const { padX, topY, bottomY, contentW, scaleU, chromeScale } = geom;
  const availH = Math.max(120, bottomY - topY);
  const isWide = width > height;
  const isTall = height / width > 1.4;

  ctx.textBaseline = 'top';

  if (slide.template === 'cover') {
    const hasMedia = Boolean(mediaAsset) || deck.preset === 'yt-thumb';

    if (isWide && hasMedia) {
      const mediaW = Math.round(contentW * (deck.preset === 'yt-thumb' ? 0.42 : 0.44));
      const gap = Math.round(40 * chromeScale);
      const textW = contentW - mediaW - gap;
      const mediaH = availH - Math.round(8 * chromeScale);

      const eyebrowText = slide.eyebrow.trim();
      const eyebrowSize = Math.round(18 * chromeScale);
      const hSize = Math.round((deck.preset === 'yt-thumb' ? 68 : 66) * chromeScale);
      const sSize = Math.round(25 * chromeScale);

      ctx.font = `700 ${hSize}px ${SERIF_STACK}`;
      const hLines = wrapText(ctx, slide.headline || 'Untitled Dispatch', textW, 3);

      ctx.font = `400 ${sSize}px ${BODY_SERIF_STACK}`;
      const sLines = slide.subtitle.trim()
        ? wrapText(ctx, slide.subtitle, textW, 4)
        : [];

      const totalTextH =
        (eyebrowText ? Math.round(36 * chromeScale) : 0) +
        hLines.length * (hSize * 1.08) +
        (sLines.length > 0 ? Math.round(38 * chromeScale) + sLines.length * (sSize * 1.38) : 0);

      let y = topY + Math.max(0, Math.round((availH - totalTextH) / 2));

      if (eyebrowText) {
        ctx.font = `500 ${eyebrowSize}px ${MONO_STACK}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'left';
        ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), textW), padX, y);
        y += Math.round(36 * chromeScale);
      }

      ctx.font = `700 ${hSize}px ${SERIF_STACK}`;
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

        ctx.font = `400 ${sSize}px ${BODY_SERIF_STACK}`;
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
      );
    } else if (hasMedia) {
      const eyebrowText = slide.eyebrow.trim();
      const mediaH = Math.round(availH * (isTall ? 0.44 : 0.46));
      const hSize = Math.round((isTall ? 66 : 60) * scaleU);
      const sSize = Math.round((isTall ? 29 : 27) * scaleU);

      ctx.font = `700 ${hSize}px ${SERIF_STACK}`;
      const hLines = wrapText(ctx, slide.headline || 'Untitled Dispatch', contentW, 3);
      ctx.font = `400 ${sSize}px ${BODY_SERIF_STACK}`;
      const sLines = slide.subtitle.trim() ? wrapText(ctx, slide.subtitle, contentW, 3) : [];

      const totalH =
        (eyebrowText ? Math.round(36 * scaleU) : 0) +
        mediaH +
        Math.round(34 * scaleU) +
        hLines.length * (hSize * 1.08) +
        (sLines.length > 0 ? Math.round(20 * scaleU) + sLines.length * (sSize * 1.38) : 0);

      let y = topY + Math.max(0, Math.round((availH - totalH) / 2));

      if (eyebrowText) {
        ctx.font = `500 ${Math.round(18 * scaleU)}px ${MONO_STACK}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'left';
        ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), padX, y);
        y += Math.round(36 * scaleU);
      }

      drawCoverMedia(ctx, mediaAsset, padX, y, contentW, mediaH, palette, deck.sepiaTone);
      y += mediaH + Math.round(34 * scaleU);

      ctx.font = `700 ${hSize}px ${SERIF_STACK}`;
      ctx.fillStyle = palette.textPrimary;
      y = drawLines(ctx, hLines, padX, y, hSize * 1.08, 'left');

      if (sLines.length > 0 && y + sSize * 1.3 < bottomY) {
        y += Math.round(18 * scaleU);
        const maxSubLines = Math.max(1, Math.floor((bottomY - y) / (sSize * 1.38)));
        const fittedSub = sLines.slice(0, maxSubLines);
        ctx.font = `400 ${sSize}px ${BODY_SERIF_STACK}`;
        ctx.fillStyle = palette.textSecondary;
        drawLines(ctx, fittedSub, padX, y, sSize * 1.38, 'left');
      }
    } else {
      // Centered broadsheet cover without media: optically balanced vertically across 9:16, 4:5, 1:1, 4:3, 16:9
      const eyebrowText = slide.eyebrow.trim();
      const emblemR = Math.round((isWide ? 36 : isTall ? 54 : 44) * chromeScale);
      const hSize = Math.round((isWide ? 68 : isTall ? 92 : 82) * chromeScale);
      const sSize = Math.round((isWide ? 26 : isTall ? 32 : 28) * chromeScale);

      ctx.font = `700 ${hSize}px ${SERIF_STACK}`;
      const hLines = wrapText(
        ctx,
        slide.headline || 'Untitled Dispatch',
        contentW - Math.round(24 * chromeScale),
        isWide ? 2 : 4,
      );

      ctx.font = `400 ${sSize}px ${BODY_SERIF_STACK}`;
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
        ctx.font = `500 ${Math.round(19 * chromeScale)}px ${MONO_STACK}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'center';
        ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), width / 2, y);
        y += eyebrowBlockH;
      }

      drawCompendiumEmblem(ctx, width / 2, y + emblemR, emblemR, palette.accent);
      y += emblemBlockH;

      ctx.font = `700 ${hSize}px ${SERIF_STACK}`;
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

        ctx.font = `400 ${sSize}px ${BODY_SERIF_STACK}`;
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
      );

      let y = topY + Math.round(8 * chromeScale);
      if (slide.eyebrow.trim()) {
        ctx.font = `500 ${Math.round(17 * chromeScale)}px ${MONO_STACK}`;
        ctx.fillStyle = palette.accentText;
        ctx.textAlign = 'left';
        ctx.fillText(fitSingleLine(ctx, slide.eyebrow.toUpperCase(), textW), textX, y);
        y += Math.round(32 * chromeScale);
      }
      if (slide.typeLine.trim()) {
        ctx.font = `500 ${Math.round(18 * chromeScale)}px ${MONO_STACK}`;
        ctx.fillStyle = palette.accentText;
        const typeLines = wrapText(ctx, slide.typeLine.toUpperCase(), textW, 2);
        y = drawLines(ctx, typeLines, textX, y, Math.round(26 * chromeScale), 'left');
        y += Math.round(8 * chromeScale);
      }

      const tSize = Math.round(50 * chromeScale);
      ctx.font = `700 ${tSize}px ${SERIF_STACK}`;
      ctx.fillStyle = palette.textPrimary;
      const tLines = wrapText(ctx, slide.headline || 'Archival Record', textW, 2);
      y = drawLines(ctx, tLines, textX, y, tSize * 1.08, 'left');

      if (slide.subtitle.trim()) {
        y += Math.round(10 * chromeScale);
        ctx.font = `500 ${Math.round(19 * chromeScale)}px ${MONO_STACK}`;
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

        const bSize = Math.round(24 * chromeScale);
        const maxLines = Math.max(2, Math.floor((bottomY - y) / (bSize * 1.4)));
        ctx.font = `400 ${bSize}px ${BODY_SERIF_STACK}`;
        ctx.fillStyle = palette.textSecondary;
        const bLines = wrapText(ctx, slide.body, textW, maxLines);
        drawLines(ctx, bLines, textX, y, bSize * 1.4, 'left');
      }
    } else {
      const mediaH = Math.round(availH * (isTall ? 0.43 : 0.44));
      const eyebrowText = slide.eyebrow.trim();
      const tSize = Math.round((isTall ? 58 : 52) * scaleU);
      const bSize = Math.round((isTall ? 29 : 26) * scaleU);

      ctx.font = `500 ${Math.round(19 * scaleU)}px ${MONO_STACK}`;
      const typeLines = slide.typeLine.trim()
        ? wrapText(ctx, slide.typeLine.toUpperCase(), contentW, 2)
        : [];

      ctx.font = `700 ${tSize}px ${SERIF_STACK}`;
      const tLines = wrapText(ctx, slide.headline || 'Archival Record', contentW, 2);

      ctx.font = `500 ${Math.round(20 * scaleU)}px ${MONO_STACK}`;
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
      ctx.font = `400 ${bSize}px ${BODY_SERIF_STACK}`;
      const bLines = slide.body.trim()
        ? wrapText(ctx, slide.body, contentW, Math.min(isTall ? 6 : 4, maxBodyLines))
        : [];

      const totalBlockH =
        usedBeforeBody -
        (bLines.length === 0 ? Math.round(36 * scaleU) : 0) +
        bLines.length * (bSize * 1.42);

      let y = topY + Math.max(0, Math.round((availH - totalBlockH) / 2));

      if (eyebrowText) {
        ctx.font = `500 ${Math.round(18 * scaleU)}px ${MONO_STACK}`;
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
      );
      y += mediaH + Math.round(28 * scaleU);

      if (typeLines.length > 0) {
        ctx.font = `500 ${Math.round(19 * scaleU)}px ${MONO_STACK}`;
        ctx.fillStyle = palette.accentText;
        y = drawLines(ctx, typeLines, padX, y, Math.round(27 * scaleU), 'left');
        y += Math.round(10 * scaleU);
      }

      ctx.font = `700 ${tSize}px ${SERIF_STACK}`;
      ctx.fillStyle = palette.textPrimary;
      y = drawLines(ctx, tLines, padX, y, tSize * 1.08, 'left');

      if (subLines.length > 0) {
        y += Math.round(8 * scaleU);
        ctx.font = `500 ${Math.round(20 * scaleU)}px ${MONO_STACK}`;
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

        ctx.font = `400 ${bSize}px ${BODY_SERIF_STACK}`;
        ctx.fillStyle = palette.textSecondary;
        drawLines(ctx, bLines, padX, y, bSize * 1.42, 'left');
      }
    }
  } else if (slide.template === 'comparison') {
    const eyebrowText = slide.eyebrow.trim();
    const headSize = Math.round((isWide ? 48 : isTall ? 64 : 58) * chromeScale);
    ctx.font = `700 ${headSize}px ${SERIF_STACK}`;
    const hLines = wrapText(ctx, slide.headline || 'Side-by-Side Contrast', contentW, 2);

    const headerBlockH =
      (eyebrowText ? Math.round(36 * chromeScale) : 0) +
      hLines.length * (headSize * 1.08) +
      Math.round(24 * chromeScale);

    ctx.font = `400 ${Math.round(21 * chromeScale)}px ${BODY_SERIF_STACK}`;
    const noteLines = slide.body.trim() ? wrapText(ctx, slide.body, contentW, 2) : [];
    const noteBlockH =
      noteLines.length > 0 ? Math.round(22 * chromeScale) + noteLines.length * Math.round(28 * chromeScale) : 0;

    const maxAvailableBoxH = Math.max(200, availH - headerBlockH - noteBlockH);
    const colGap = Math.round(24 * chromeScale);
    const colW = (contentW - colGap) / 2;
    const innerPad = Math.round(28 * chromeScale);
    const innerW = colW - innerPad * 2;
    const chSize = Math.round((isWide ? 34 : 38) * chromeScale);
    const cbSize = Math.round((isWide ? 22 : 25) * chromeScale);

    const measureColHeight = (heading: string, body: string) => {
      ctx.font = `700 ${chSize}px ${SERIF_STACK}`;
      const ch = wrapText(ctx, heading || 'Heading', innerW, 2);
      ctx.font = `400 ${cbSize}px ${BODY_SERIF_STACK}`;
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
    const minCardH = isTall ? Math.round(availH * 0.44) : maxAvailableBoxH;
    const boxH = Math.min(maxAvailableBoxH, Math.max(minCardH, neededH));
    const totalGroupH = headerBlockH + boxH + noteBlockH;

    let y = topY + Math.max(0, Math.round((availH - totalGroupH) / 2));

    if (eyebrowText) {
      ctx.font = `500 ${Math.round(18 * chromeScale)}px ${MONO_STACK}`;
      ctx.fillStyle = palette.accentText;
      ctx.textAlign = 'left';
      ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), padX, y);
      y += Math.round(36 * chromeScale);
    }

    ctx.font = `700 ${headSize}px ${SERIF_STACK}`;
    ctx.fillStyle = palette.textPrimary;
    y = drawLines(ctx, hLines, padX, y, headSize * 1.08, 'left');
    y += Math.round(24 * chromeScale);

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

      ctx.font = `500 ${Math.round(17 * chromeScale)}px ${MONO_STACK}`;
      ctx.fillStyle = highlight ? palette.accentText : palette.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText(fitSingleLine(ctx, (label || 'Column').toUpperCase(), innerW), innerX, cy);
      cy += Math.round(36 * chromeScale);

      ctx.font = `700 ${chSize}px ${SERIF_STACK}`;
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
      ctx.font = `400 ${cbSize}px ${BODY_SERIF_STACK}`;
      ctx.fillStyle = palette.textSecondary;
      const cbLines = wrapText(ctx, body, innerW, maxLines);
      drawLines(ctx, cbLines, innerX, cy, cbSize * 1.44, 'left');
    };

    drawCol(padX, slide.leftLabel, slide.leftHeading, slide.leftBody, false);
    drawCol(padX + colW + colGap, slide.rightLabel, slide.rightHeading, slide.rightBody, true);

    if (noteLines.length > 0) {
      ctx.font = `400 ${Math.round(21 * chromeScale)}px ${BODY_SERIF_STACK}`;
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
        chromeScale,
    );
    const maxQuoteW = contentW - Math.round(56 * chromeScale);

    ctx.font = `italic 500 ${qSize}px ${BODY_SERIF_STACK}`;
    let qLines = wrapText(ctx, qText, maxQuoteW, isWide ? 5 : 8);

    ctx.font = `500 ${Math.round(20 * chromeScale)}px ${MONO_STACK}`;
    const attrLines = slide.attribution.trim()
      ? wrapText(ctx, slide.attribution.toUpperCase(), contentW - 40, 2)
      : [];

    const calcQuoteBlockH = () =>
      (eyebrowText ? Math.round(46 * chromeScale) : 0) +
      Math.round(68 * chromeScale) +
      qLines.length * (qSize * 1.32) +
      Math.round(30 * chromeScale) +
      attrLines.length * Math.round(28 * chromeScale);

    while (calcQuoteBlockH() > availH - 20 && qSize > Math.round(24 * chromeScale)) {
      qSize -= 3;
      ctx.font = `italic 500 ${qSize}px ${BODY_SERIF_STACK}`;
      qLines = wrapText(ctx, qText, maxQuoteW, isWide ? 5 : 9);
    }

    const totalH = calcQuoteBlockH();
    let y = topY + Math.max(Math.round(8 * chromeScale), Math.round((availH - totalH) / 2));

    if (eyebrowText) {
      ctx.font = `500 ${Math.round(18 * chromeScale)}px ${MONO_STACK}`;
      ctx.fillStyle = palette.accentText;
      ctx.textAlign = 'center';
      ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), width / 2, y);
      y += Math.round(46 * chromeScale);
    }

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - ruleW / 2, y);
    ctx.lineTo(width / 2 + ruleW / 2, y);
    ctx.stroke();

    ctx.font = `700 ${Math.round(52 * chromeScale)}px ${SERIF_STACK}`;
    ctx.fillStyle = palette.accentText;
    ctx.textAlign = 'center';
    ctx.fillText('\u201C', width / 2, y + Math.round(12 * chromeScale));

    y += Math.round(68 * chromeScale);

    ctx.font = `italic 500 ${qSize}px ${BODY_SERIF_STACK}`;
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
      ctx.font = `500 ${Math.round(20 * chromeScale)}px ${MONO_STACK}`;
      ctx.fillStyle = palette.textSecondary;
      drawLines(ctx, attrLines, width / 2, y, Math.round(28 * chromeScale), 'center');
    }
  } else {
    // Closing Card / Chapter Slate
    const hasMedia = Boolean(mediaAsset);
    const eyebrowText = slide.eyebrow.trim();
    const headSize = Math.round((isWide ? 54 : isTall ? 68 : 62) * chromeScale);
    const pSize = Math.round((isWide ? 24 : 26) * chromeScale);
    const mediaH = hasMedia ? Math.round(availH * (isWide ? 0.34 : 0.35)) : 0;
    const emblemR = Math.round((isWide ? 38 : isTall ? 54 : 46) * chromeScale);

    ctx.font = `700 ${headSize}px ${SERIF_STACK}`;
    const hLines = wrapText(
      ctx,
      slide.headline || 'Read the Full Record',
      contentW - Math.round(32 * chromeScale),
      2,
    );

    ctx.font = `400 ${pSize}px ${BODY_SERIF_STACK}`;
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
      drawCoverMedia(ctx, mediaAsset, (width - mediaW) / 2, y, mediaW, mediaH, palette, deck.sepiaTone);
      y += mediaH + Math.round(30 * chromeScale);
    } else {
      drawCompendiumEmblem(ctx, width / 2, y + emblemR, emblemR, palette.accent);
      y += emblemR * 2 + Math.round(38 * chromeScale);
    }

    if (eyebrowText) {
      ctx.font = `500 ${Math.round(18 * chromeScale)}px ${MONO_STACK}`;
      ctx.fillStyle = palette.accentText;
      ctx.textAlign = 'center';
      ctx.fillText(fitSingleLine(ctx, eyebrowText.toUpperCase(), contentW), width / 2, y);
      y += eyebrowH;
    }

    ctx.font = `700 ${headSize}px ${SERIF_STACK}`;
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
      ctx.font = `400 ${pSize}px ${BODY_SERIF_STACK}`;
      ctx.fillStyle = palette.textSecondary;
      y = drawLines(ctx, pLines, width / 2, y, pSize * 1.44, 'center');
      y += Math.round(22 * chromeScale);
    }

    const linkText =
      slide.footer.trim() || deck.handleFooter || 'theenneagramcompendium.com';
    ctx.font = `500 ${Math.round(20 * chromeScale)}px ${MONO_STACK}`;
    ctx.fillStyle = palette.accentText;
    ctx.textAlign = 'center';
    ctx.fillText(
      fitSingleLine(ctx, linkText, contentW - 40),
      width / 2,
      Math.min(bottomY - Math.round(24 * chromeScale), y),
    );
  }

  if (options.showSafeMargins) {
    drawSafeMarginOverlay(ctx, width, height, geom, deck, palette);
  }

  ctx.restore();
}

export const renderFormatSlideToCanvas = renderCarouselSlideToCanvas;

export async function waitForFonts(): Promise<void> {
  if ('fonts' in document && document.fonts) {
    try {
      await Promise.allSettled([
        document.fonts.load('700 48px "Source Serif 4"'),
        document.fonts.load('600 32px "Newsreader"'),
        document.fonts.load('italic 500 36px "Newsreader"'),
        document.fonts.load('400 24px "Newsreader"'),
        document.fonts.load('500 18px "IBM Plex Mono"'),
        document.fonts.load('400 16px "IBM Plex Mono"'),
      ]);
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }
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
): Promise<string> {
  await waitForFonts();
  const { width, height } = getDeckDimensions(deck.preset, deck.aspect);

  const hiCanvas = document.createElement('canvas');
  renderCarouselSlideToCanvas(hiCanvas, deck, slideIndex, mediaAsset, {
    scale: 2,
    showSafeMargins: false,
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

  const filename = `${getExportFilenameBase(deck.preset, slideIndex)}.png`;
  triggerBlobDownload(blob, filename);
  return filename;
}

export async function exportDeckAsPngs(
  deck: CarouselDeckState,
  mediaMap: Map<string, EphemeralMediaAsset>,
  onProgress?: (current: number, total: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  await waitForFonts();
  const total = deck.slides.length;
  for (let i = 0; i < total; i++) {
    if (signal?.aborted) break;
    onProgress?.(i + 1, total);
    await exportSlideAsPng(deck, i, mediaMap.get(deck.slides[i].id));
    if (i < total - 1) {
      await new Promise((r) => window.setTimeout(r, 260));
    }
  }
}

export interface VideoCodecSupport {
  supported: boolean;
  mimeType: string;
  extension: 'mp4' | 'webm';
  label: string;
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
): Promise<VideoCodecSupport> {
  const codec = detectVideoExportSupport();
  if (!codec.supported) {
    throw new Error(
      'Video export is not supported in this browser. Try Chrome, Edge, or Firefox, or export PNG files instead.',
    );
  }

  await waitForFonts();
  const { width, height } = getDeckDimensions(deck.preset, deck.aspect);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const stream = canvas.captureStream(30);
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: codec.mimeType,
    videoBitsPerSecond: 6_000_000,
  });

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
    return Math.max(1.5, Math.min(12, s.staticDurationSec || 3.5));
  });
  const totalSec = durations.reduce((acc, d) => acc + d, 0) || 1;
  let elapsedBefore = 0;

  recorder.start(250);

  try {
    for (let i = 0; i < slideIndices.length; i++) {
      if (signal?.aborted) break;
      const slideIdx = slideIndices[i];
      const slide = deck.slides[slideIdx];
      const asset = mediaMap.get(slide.id);
      const slideDurMs = durations[i] * 1000;

      if (asset?.kind === 'video' && asset.videoEl) {
        await seekVideoToStart(asset.videoEl);
        try {
          await asset.videoEl.play();
        } catch {
          // Ignore autoplay restriction
        }
      }

      const startTime = performance.now();
      await new Promise<void>((resolve) => {
        const tick = () => {
          if (signal?.aborted) {
            resolve();
            return;
          }
          const elapsed = performance.now() - startTime;
          renderCarouselSlideToCanvas(canvas, deck, slideIdx, asset, {
            scale: 1,
            showSafeMargins: false,
          });
          const pct = Math.min(
            99,
            Math.round(((elapsedBefore + elapsed / 1000) / totalSec) * 100),
          );
          onProgress?.(
            `Recording frame ${i + 1} of ${slideIndices.length} (${codec.label})`,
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

      if (asset?.kind === 'video' && asset.videoEl) asset.videoEl.pause();
      elapsedBefore += durations[i];
    }
  } finally {
    if (recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
  }

  if (signal?.aborted) return codec;
  onProgress?.('Finalizing video file...', 99);
  const blob = await stopPromise;
  triggerBlobDownload(blob, `${filenameBase}.${codec.extension}`);
  onProgress?.('Video downloaded.', 100);
  return codec;
}
