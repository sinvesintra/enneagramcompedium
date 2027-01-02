import type { AppTheme, EnneagramEntry } from '../types/enneagram';
import { fetchEntryPortraitBlob } from './firebase';
import { findTritypeProfile, getOrderedTritypeBreakdown } from './tritypes';
import { formatWingsOfMovementLines } from './movementTheory';
import {
  CORE_META,
  formatCoreWing,
  formatTrifix,
  getInitials,
  getSafeImageSrc,
} from './validation';

const CARD_WIDTH = 960;
const CARD_HEIGHT = 1200;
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
  canvasBg: '#0E0A0B',
  border: '#3D1E24',
  portraitBg: '#160F11',
  portraitGrid: 'rgba(239, 230, 216, 0.08)',
  portraitRing: '#8F2633',
  textPrimary: '#EFE6D8',
  textSecondary: '#D6C7B2',
  textMuted: '#A89682',
  accent: '#DF9496',
  accentSoft: '#381217',
  accentBorder: '#8F2633',
  divider: '#3D1E24',
  statBg: '#160F11',
};

const LIGHT_PALETTE: CardPalette = {
  canvasBg: '#FCF9F2',
  border: '#5E5649',
  portraitBg: '#ECE6D8',
  portraitGrid: 'rgba(20, 17, 14, 0.08)',
  portraitRing: '#9A2828',
  textPrimary: '#14110E',
  textSecondary: '#2F2A24',
  textMuted: '#5C5449',
  accent: '#9A2828',
  accentSoft: 'rgba(154, 40, 40, 0.09)',
  accentBorder: '#9A2828',
  divider: 'rgba(154, 40, 40, 0.35)',
  statBg: '#F3EFE4',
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

  const womLines = formatWingsOfMovementLines(entry.wingsOfMovement);
  const fixationStepsText = (entry.fixationSteps ?? '').trim();
  const hasMovementPanel = womLines.length > 0 || Boolean(fixationStepsText);
  const cardHeight = hasMovementPanel ? CARD_HEIGHT + 164 : CARD_HEIGHT;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_WIDTH;
    canvas.height = cardHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    // Solid flat background
    ctx.fillStyle = palette.canvasBg;
    ctx.fillRect(0, 0, CARD_WIDTH, cardHeight);

    // Crisp outer card frame + inner broadsheet hairline frame
    drawRectPath(ctx, 20, 20, CARD_WIDTH - 40, cardHeight - 40);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawRectPath(ctx, 28, 28, CARD_WIDTH - 56, cardHeight - 56);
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
    ctx.fillText('THE ENNEAGRAM MOVEMENT COMPENDIUM', CARD_WIDTH - OUTER_PAD, headerY);
    ctx.textAlign = 'left';

    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(OUTER_PAD, 92);
    ctx.lineTo(CARD_WIDTH - OUTER_PAD, 92);
    ctx.stroke();

    // Portrait frame (square, clipped)
    const portraitY = 108;
    const portraitSize = 560;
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

    // Name (centered)
    const nameLineHeight = 58;

    ctx.font = '700 50px "Source Serif 4", "Newsreader", Georgia, serif';
    const nameLines = wrapTextLines(ctx, entry.name, INNER_WIDTH, 2);
    const totalTextHeight = nameLines.length * nameLineHeight;

    const portraitBottomY = portraitY + portraitSize;
    const dividerY = Math.max(portraitBottomY + totalTextHeight + 56, 850);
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
    const coreTitle = entry.core ? CORE_META[entry.core]?.name ?? '' : '';
    const trifixDisplay = formatTrifix(entry.trifix, entry.trifixWings);
    const tritypeProfile = findTritypeProfile(entry.trifix);
    const orderedTritype = getOrderedTritypeBreakdown(entry.trifix);
    const stats = [
      {
        label: 'CORE',
        value: coreWing,
        sub: coreTitle,
        accent: true,
      },
      {
        label: 'TRIFIX',
        value: trifixDisplay || 'CORE ONLY',
        sub:
          tritypeProfile?.title ??
          (entry.trifixWings.trim()
            ? `Base ${entry.trifix}`
            : !entry.trifix.trim()
              ? 'No trifix assigned'
              : entry.core
                ? `${CORE_META[entry.core]?.center ?? ''} Center`
                : ''),
        accent: false,
      },
      {
        label: 'INSTINCTS',
        value: entry.instincts ? entry.instincts.toUpperCase() : '—',
        sub: 'Stacking',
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

    if (hasMovementPanel) {
      const panelY = boxY + boxH + 18;
      const panelH = 148;
      const colSplitX = OUTER_PAD + INNER_WIDTH * 0.52;

      drawRectPath(ctx, OUTER_PAD, panelY, INNER_WIDTH, panelH);
      ctx.fillStyle = palette.statBg;
      ctx.fill();
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(colSplitX, panelY + 18);
      ctx.lineTo(colSplitX, panelY + panelH - 18);
      ctx.stroke();

      // Left column: Wings of Movement (WoM)
      ctx.font = '500 13px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.textMuted;
      ctx.fillText('WINGS OF MOVEMENT (WoM)', OUTER_PAD + 22, panelY + 32);

      if (womLines.length > 0) {
        ctx.font = '500 21px "IBM Plex Mono", monospace';
        ctx.fillStyle = palette.textPrimary;
        womLines.slice(0, 3).forEach((line, idx) => {
          ctx.fillText(
            truncateSingleLine(ctx, line, colSplitX - OUTER_PAD - 44),
            OUTER_PAD + 22,
            panelY + 66 + idx * 30,
          );
        });
      } else {
        ctx.font = '400 18px "Newsreader", Georgia, serif';
        ctx.fillStyle = palette.textMuted;
        ctx.fillText('—', OUTER_PAD + 22, panelY + 68);
      }

      // Right column: Fixation Steps
      const rightX = colSplitX + 24;
      const rightMaxW = OUTER_PAD + INNER_WIDTH - rightX - 20;
      ctx.font = '500 13px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.textMuted;
      ctx.fillText('FIXATION STEPS', rightX, panelY + 32);

      if (fixationStepsText) {
        ctx.font = '500 23px "IBM Plex Mono", monospace';
        ctx.fillStyle = palette.accent;
        const stepLines = wrapTextLines(ctx, fixationStepsText, rightMaxW, 2);
        stepLines.forEach((line, idx) => {
          ctx.fillText(line, rightX, panelY + 70 + idx * 32);
        });
      } else {
        ctx.font = '400 18px "Newsreader", Georgia, serif';
        ctx.fillStyle = palette.textMuted;
        ctx.fillText('—', rightX, panelY + 68);
      }

      ctx.font = '400 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.textMuted;
      ctx.fillText(
        truncateSingleLine(ctx, 'x=9 Attaching · y=3 Asserting · z=6 Reacting', rightMaxW),
        rightX,
        panelY + panelH - 22,
      );
    }

    // Formula footer row
    const footerY = cardHeight - 64;
    ctx.font = '400 15px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.textMuted;
    const footerFormula = orderedTritype?.formula
      ? orderedTritype.formula
      : entry.core
        ? `${CORE_META[entry.core]?.center ?? ''} · ${coreTitle}`
        : '';
    ctx.fillText(truncateSingleLine(ctx, footerFormula, INNER_WIDTH), OUTER_PAD, footerY);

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
