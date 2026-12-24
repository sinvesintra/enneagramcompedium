import type { AppTheme, EnneagramEntry } from '../types/enneagram';
import { fetchEntryPortraitBlob } from './firebase';
import { findTritypeProfile, getOrderedTritypeBreakdown } from './tritypes';
import {
  CORE_META,
  formatCoreWing,
  formatExpandedInstinctDetail,
  formatTrifix,
  getInitials,
  getSafeImageSrc,
} from './validation';

const CARD_WIDTH = 960;
const CARD_HEIGHT = 1320;
const OUTER_PAD = 56;
const INNER_WIDTH = CARD_WIDTH - OUTER_PAD * 2;

interface CardPalette {
  canvasBg: string;
  border: string;
  portraitBg: string;
  portraitGrid: string;
  portraitRing: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  divider: string;
  statBg: string;
}

const DARK_PALETTE: CardPalette = {
  canvasBg: '#11141A',
  border: '#4A5568',
  portraitBg: '#0D1015',
  portraitGrid: 'rgba(200, 208, 220, 0.12)',
  portraitRing: '#C82829',
  textPrimary: '#F1F3F6',
  textSecondary: '#C8D0DC',
  textMuted: '#8E98A8',
  accent: '#F87171',
  accentSoft: 'rgba(200, 40, 41, 0.16)',
  accentBorder: '#DC3E3E',
  divider: 'rgba(74, 85, 104, 0.65)',
  statBg: '#1A1F28',
};

const LIGHT_PALETTE: CardPalette = {
  canvasBg: '#FFFFFF',
  border: '#DC2626',
  portraitBg: '#EEF1F6',
  portraitGrid: 'rgba(9, 9, 11, 0.08)',
  portraitRing: '#DC2626',
  textPrimary: '#09090B',
  textSecondary: '#27272A',
  textMuted: '#52525B',
  accent: '#DC2626',
  accentSoft: '#FEE2E2',
  accentBorder: '#DC2626',
  divider: 'rgba(220, 38, 38, 0.45)',
  statBg: '#F8FAFC',
};

function sanitizeCardFilename(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${slug || 'enneagram-entry'}-card.png`;
}

function drawRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Hard break very long single token
        let slice = word;
        while (slice.length > 1 && ctx.measureText(`${slice}…`).width > maxWidth) {
          slice = slice.slice(0, -1);
        }
        lines.push(`${slice}…`);
        current = '';
      }
      if (lines.length === maxLines) {
        break;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  if (lines.length === maxLines) {
    const lastIdx = maxLines - 1;
    let last = lines[lastIdx];
    const consumedWords = lines.join(' ').split(/\s+/).length;
    const hasMoreWords = words.length > consumedWords;
    if (hasMoreWords || ctx.measureText(last).width > maxWidth) {
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[lastIdx] = `${last}…`;
    }
  }

  return lines;
}

function truncateSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (ctx.measureText(trimmed).width <= maxWidth) return trimmed;
  let result = trimmed;
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  const lastSpace = result.lastIndexOf(' ');
  if (lastSpace > 1) {
    result = result.slice(0, lastSpace).trimEnd();
  }
  return `${result}…`;
}

function loadImageFromUrl(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function resolveExportablePortrait(
  entry: EnneagramEntry,
): Promise<{ image: HTMLImageElement; cleanup: () => void } | null> {
  const safeSrc = getSafeImageSrc(entry.imageUrl);
  if (!safeSrc) return null;

  try {
    const parsed = new URL(safeSrc, window.location.origin);
    if (parsed.origin === window.location.origin) {
      const img = await loadImageFromUrl(parsed.toString());
      if (img) return { image: img, cleanup: () => undefined };
    }
  } catch {
    return null;
  }

  try {
    const blob = await fetchEntryPortraitBlob(entry.id);
    if (!blob) return null;
    const objectUrl = URL.createObjectURL(blob);
    const img = await loadImageFromUrl(objectUrl);
    if (!img) {
      URL.revokeObjectURL(objectUrl);
      return null;
    }
    return {
      image: img,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch {
    return null;
  }
}

function drawMonogramFallback(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  name: string,
  palette: CardPalette,
): void {
  ctx.fillStyle = palette.portraitBg;
  ctx.fillRect(x, y, size, size);

  ctx.strokeStyle = palette.portraitGrid;
  ctx.lineWidth = 1;
  const step = 36;
  ctx.beginPath();
  for (let gx = x + step; gx < x + size; gx += step) {
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + size);
  }
  for (let gy = y + step; gy < y + size; gy += step) {
    ctx.moveTo(x, gy);
    ctx.lineTo(x + size, gy);
  }
  ctx.stroke();

  ctx.fillStyle = palette.textSecondary;
  ctx.font = '700 160px "Source Serif 4", "Newsreader", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(getInitials(name), x + size / 2, y + size / 2 + 6);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const targetRatio = width / height;
  const sourceRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (sourceRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else if (sourceRatio < targetRatio) {
    sh = iw / targetRatio;
    sy = (ih - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, width, height);
}

export async function exportEntryCardAsImage(
  entry: EnneagramEntry,
  theme: AppTheme,
): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const palette = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const portraitResource = await resolveExportablePortrait(entry);

  try {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    // Solid flat background
    ctx.fillStyle = palette.canvasBg;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    // Crisp outer card frame + inner broadsheet hairline frame
    drawRectPath(ctx, 20, 20, CARD_WIDTH - 40, CARD_HEIGHT - 40);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawRectPath(ctx, 28, 28, CARD_WIDTH - 56, CARD_HEIGHT - 56);
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Header bar
    const headerY = 70;
    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.textMuted;
    ctx.textBaseline = 'middle';
    ctx.fillText(entry.category.toUpperCase(), OUTER_PAD, headerY);

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.accent;
    ctx.fillText('THE ENNEAGRAM COMPENDIUM', CARD_WIDTH - OUTER_PAD, headerY);
    ctx.textAlign = 'left';

    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(OUTER_PAD, 92);
    ctx.lineTo(CARD_WIDTH - OUTER_PAD, 92);
    ctx.stroke();

    // Portrait frame (square, clipped)
    const portraitY = 108;
    const portraitSize = 680;
    const portraitX = (CARD_WIDTH - portraitSize) / 2;

    ctx.save();
    drawRectPath(ctx, portraitX, portraitY, portraitSize, portraitSize);
    ctx.clip();
    if (portraitResource) {
      drawCoverImage(
        ctx,
        portraitResource.image,
        portraitX,
        portraitY,
        portraitSize,
        portraitSize,
      );
    } else {
      drawMonogramFallback(
        ctx,
        portraitX,
        portraitY,
        portraitSize,
        entry.name,
        palette,
      );
    }
    ctx.restore();

    drawRectPath(ctx, portraitX, portraitY, portraitSize, portraitSize);
    ctx.strokeStyle = palette.portraitRing;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Status badge if draft or archived
    if (entry.visibility !== 'published') {
      const label = entry.visibility.toUpperCase();
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      const badgeW = ctx.measureText(label).width + 26;
      drawRectPath(ctx, portraitX + 18, portraitY + 18, badgeW, 34);
      ctx.fillStyle = 'rgba(13, 2, 4, 0.88)';
      ctx.fill();
      ctx.strokeStyle = palette.accentBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#F8FBFF';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, portraitX + 31, portraitY + 35);
    }

    // Name & Subtitle (centered)
    const nameLineHeight = 58;
    const hasSubtitle = entry.subtitle.trim().length > 0;
    const subtitleGap = hasSubtitle ? 10 : 0;
    const subtitleHeight = hasSubtitle ? 34 : 0;

    ctx.font = '700 50px "Source Serif 4", "Newsreader", Georgia, serif';
    const nameLines = wrapTextLines(ctx, entry.name, INNER_WIDTH, 2);
    const totalTextHeight =
      nameLines.length * nameLineHeight + subtitleGap + subtitleHeight;

    const portraitBottomY = portraitY + portraitSize;
    const dividerY = Math.max(portraitBottomY + totalTextHeight + 56, 996);
    const bandCenterY = (portraitBottomY + dividerY) / 2;
    const blockTopY = bandCenterY - totalTextHeight / 2;
    const centerX = CARD_WIDTH / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette.textPrimary;
    let cursorY = blockTopY + nameLineHeight / 2;
    for (const line of nameLines) {
      ctx.fillText(line, centerX, cursorY);
      cursorY += nameLineHeight;
    }

    if (hasSubtitle) {
      ctx.font = '400 22px "Newsreader", "Source Serif 4", Georgia, serif';
      ctx.fillStyle = palette.textSecondary;
      const subtitleLine = truncateSingleLine(ctx, entry.subtitle, INNER_WIDTH);
      const subtitleCenterY =
        blockTopY + nameLines.length * nameLineHeight + subtitleGap + subtitleHeight / 2;
      ctx.fillText(subtitleLine, centerX, subtitleCenterY);
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Divider above typology stats
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(OUTER_PAD, dividerY);
    ctx.lineTo(CARD_WIDTH - OUTER_PAD, dividerY);
    ctx.stroke();

    // 3-column Typology Stat Boxes (Core, Trifix, Instincts)
    const boxY = dividerY + 26;
    const boxGap = 18;
    const boxW = (INNER_WIDTH - boxGap * 2) / 3;
    const boxH = 128;

    const coreWing = formatCoreWing(entry.core, entry.wing);
    const coreTitle = CORE_META[entry.core]?.name ?? '';
    const trifixDisplay = formatTrifix(entry.trifix, entry.trifixWings);
    const tritypeProfile = findTritypeProfile(entry.trifix);
    const orderedTritype = getOrderedTritypeBreakdown(entry.trifix);
    const expandedSummary = entry.expandedInstincts.trim();
    const expandedDetail = expandedSummary
      ? formatExpandedInstinctDetail(expandedSummary)
      : '';

    const stats = [
      {
        label: 'CORE',
        value: coreWing,
        sub: coreTitle,
        accent: true,
      },
      {
        label: 'TRIFIX',
        value: trifixDisplay,
        sub:
          tritypeProfile?.title ??
          (entry.trifixWings.trim()
            ? `Base ${entry.trifix}`
            : `${CORE_META[entry.core]?.center ?? ''} Center`),
        accent: false,
      },
      {
        label: 'INSTINCTS',
        value: entry.instincts,
        sub: expandedSummary || 'Stacking',
        accent: false,
      },
    ];

    stats.forEach((stat, idx) => {
      const bx = OUTER_PAD + idx * (boxW + boxGap);
      drawRectPath(ctx, bx, boxY, boxW, boxH);
      ctx.fillStyle = stat.accent ? palette.accentSoft : palette.statBg;
      ctx.fill();
      ctx.strokeStyle = stat.accent ? palette.accentBorder : palette.divider;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '500 14px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.textMuted;
      ctx.fillText(stat.label, bx + 20, boxY + 32);

      ctx.font = '500 32px "IBM Plex Mono", monospace';
      ctx.fillStyle = stat.accent ? palette.accent : palette.textPrimary;
      const fittedValue = truncateSingleLine(ctx, stat.value, boxW - 40);
      ctx.fillText(fittedValue, bx + 20, boxY + 76);

      ctx.font = '400 15px "Newsreader", "Source Serif 4", Georgia, serif';
      ctx.fillStyle = palette.textSecondary;
      ctx.fillText(truncateSingleLine(ctx, stat.sub, boxW - 40), bx + 20, boxY + 106);
    });

    // Optional Expanded Instincts / Source Credit footer row
    const footerY = CARD_HEIGHT - 64;
    ctx.font = '400 16px "Newsreader", "Source Serif 4", Georgia, serif';
    ctx.fillStyle = palette.textMuted;
    const footerLeft = expandedDetail
      ? expandedDetail
      : entry.sourceCredit.trim()
        ? `Source: ${entry.sourceCredit.trim()}`
        : '';
    if (footerLeft) {
      ctx.fillText(truncateSingleLine(ctx, footerLeft, INNER_WIDTH * 0.68), OUTER_PAD, footerY);
    }

    if (entry.sourceCredit.trim() && expandedDetail) {
      ctx.textAlign = 'right';
      ctx.fillText(
        truncateSingleLine(ctx, `Source: ${entry.sourceCredit.trim()}`, INNER_WIDTH * 0.3),
        CARD_WIDTH - OUTER_PAD,
        footerY,
      );
      ctx.textAlign = 'left';
    } else if (!footerLeft) {
      ctx.font = '400 15px "IBM Plex Mono", monospace';
      const fallbackFooter = orderedTritype?.formula
        ? orderedTritype.formula
        : `${CORE_META[entry.core]?.center ?? ''} · ${coreTitle}`;
      ctx.fillText(truncateSingleLine(ctx, fallbackFooter, INNER_WIDTH), OUTER_PAD, footerY);
    }

    // Trigger PNG download
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), 'image/png'),
    );
    if (!blob) {
      throw new Error('Could not encode card image');
    }

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = sanitizeCardFilename(entry.name);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
  } finally {
    portraitResource?.cleanup();
  }
}
