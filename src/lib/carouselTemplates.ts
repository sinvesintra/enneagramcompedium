import type { EnneagramEntry } from "../types/enneagram";
import { formatCoreWing, formatTrifix } from "./validation";
import { drawFeaturingAvatar } from "./carouselRenderer";
import type {
  CarouselEffectsConfig,
  CarouselPalette,
  CarouselSlideMeta,
  MediaFitMode,
} from './carouselStore';
import type { EphemeralMediaAsset } from './carouselRenderer';
import type { FontPairingDef } from './fontPairings';
import { getKineticReveal, type KineticRevealState } from './carouselEffects';

export interface TemplateRenderContext {
  ctx: CanvasRenderingContext2D;
  slide: CarouselSlideMeta;
  palette: CarouselPalette;
  fonts: FontPairingDef;
  monoFont: string;
  contentX: number;
  contentY: number;
  contentW: number;
  contentH: number;
  width: number;
  height: number;
  isLandscape: boolean;
  isShortLandscape: boolean;
  isTallVertical: boolean;
  mediaAsset?: EphemeralMediaAsset;
  sepiaTone: boolean;
  effects?: CarouselEffectsConfig;
  motionProgress01?: number;
  exhibitCanvas?: HTMLCanvasElement | null;
  fitSingleLine: (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => string;
  wrapText: (
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    maxLines: number,
  ) => string[];
  drawLines: (
    ctx: CanvasRenderingContext2D,
    lines: string[],
    x: number,
    startY: number,
    lineHeight: number,
    align?: CanvasTextAlign,
  ) => number;
  drawCoverMedia: (
    ctx: CanvasRenderingContext2D,
    asset: EphemeralMediaAsset | undefined,
    x: number,
    y: number,
    w: number,
    h: number,
    palette: CarouselPalette,
    sepiaTone: boolean,
    emptyLabel?: string,
    exhibitCanvas?: HTMLCanvasElement | null,
    monoFont?: string,
    crop?: {
      panX: number;
      panY: number;
      zoom: number;
      fit?: MediaFitMode;
    },
  ) => void;
}

function reveal(rc: TemplateRenderContext, idx: number): KineticRevealState {
  return getKineticReveal(rc.motionProgress01, rc.effects?.kineticType, idx);
}

function drawAccentRule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  color: string,
  progress = 1,
): void {
  if (progress <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, w * Math.min(1, progress)), 2.5);
}

export function drawFieldNoteSlide(rc: TemplateRenderContext): void {
  const { ctx, slide, palette, fonts, monoFont, contentX, contentY, contentW, contentH, isShortLandscape } = rc;
  const r0 = reveal(rc, 0);
  const r1 = reveal(rc, 1);
  const r2 = reveal(rc, 2);

  let y = contentY + (isShortLandscape ? 8 : 22);

  ctx.save();
  ctx.globalAlpha = r0.alpha;
  ctx.fillStyle = palette.accentText;
  ctx.font = `600 ${isShortLandscape ? 16 : 20}px ${monoFont}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    rc.fitSingleLine(ctx, (slide.eyebrow || 'FIELD NOTE').toUpperCase(), contentW),
    contentX,
    y + r0.offsetY,
  );
  ctx.restore();

  y += isShortLandscape ? 32 : 42;
  const headSize = isShortLandscape ? 46 : rc.isLandscape ? 54 : 62;
  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 ${headSize}px ${fonts.canvasDisplayStack}`;
  const headLines = rc.wrapText(ctx, slide.headline || 'Field Note', contentW, 2);
  y = rc.drawLines(ctx, headLines, contentX, y + r1.offsetY, headSize * 1.08);
  ctx.restore();

  y += 10;
  drawAccentRule(ctx, contentX, y, Math.min(contentW * 0.28, 180), palette.accent, r1.underlineProgress);
  y += 22;

  if (slide.subtitle) {
    ctx.save();
    ctx.globalAlpha = r1.alpha;
    ctx.fillStyle = palette.textSecondary;
    ctx.font = `italic ${isShortLandscape ? 22 : 27}px ${fonts.canvasBodyStack}`;
    const subLines = rc.wrapText(ctx, slide.subtitle, contentW, 2);
    y = rc.drawLines(ctx, subLines, contentX, y, isShortLandscape ? 30 : 37);
    ctx.restore();
    y += 16;
  }

  // Hairline rule above 2-column body
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(contentX + contentW, y);
  ctx.stroke();
  y += isShortLandscape ? 22 : 30;

  // Reserve bottom margin note band if present
  const marginNoteH = slide.marginNote ? (isShortLandscape ? 64 : 88) : 0;
  const bodyMaxH = Math.max(120, contentY + contentH - y - marginNoteH - 16);

  const rawBody = (slide.body || '').trim();
  const paragraphs = rawBody.split(/\n\s*\n/).filter(Boolean);
  const colGap = isShortLandscape ? 36 : 44;
  const useTwoCols = contentW >= 680 && paragraphs.length >= 2;

  ctx.save();
  ctx.globalAlpha = r2.alpha;
  ctx.fillStyle = palette.textSecondary;
  const bodySize = isShortLandscape ? 21 : 25;
  const bodyLH = isShortLandscape ? 32 : 39;
  ctx.font = `400 ${bodySize}px ${fonts.canvasBodyStack}`;
  const maxLines = Math.max(3, Math.floor(bodyMaxH / bodyLH));

  if (useTwoCols) {
    const colW = (contentW - colGap) / 2;
    const mid = Math.ceil(paragraphs.length / 2);
    const leftText = paragraphs.slice(0, mid).join('\n\n');
    const rightText = paragraphs.slice(mid).join('\n\n');

    const leftLines = rc.wrapText(ctx, leftText, colW, maxLines);
    const rightLines = rc.wrapText(ctx, rightText, colW, maxLines);
    rc.drawLines(ctx, leftLines, contentX, y + r2.offsetY, bodyLH);
    rc.drawLines(ctx, rightLines, contentX + colW + colGap, y + r2.offsetY, bodyLH);

    ctx.strokeStyle = palette.borderLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(contentX + colW + colGap / 2, y);
    ctx.lineTo(contentX + colW + colGap / 2, y + Math.max(leftLines.length, rightLines.length) * bodyLH);
    ctx.stroke();
  } else {
    const singleLines = rc.wrapText(ctx, rawBody, contentW, maxLines);
    rc.drawLines(ctx, singleLines, contentX, y + r2.offsetY, bodyLH);
  }
  ctx.restore();

  if (slide.marginNote) {
    const noteY = contentY + contentH - marginNoteH;
    ctx.save();
    ctx.fillStyle = palette.panelBg;
    ctx.fillRect(contentX, noteY, contentW, marginNoteH);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(contentX, noteY, 4, marginNoteH);
    ctx.strokeStyle = palette.borderLine;
    ctx.lineWidth = 1;
    ctx.strokeRect(contentX + 0.5, noteY + 0.5, contentW - 1, marginNoteH - 1);

    ctx.fillStyle = palette.accentText;
    ctx.font = `600 ${isShortLandscape ? 13 : 15}px ${monoFont}`;
    ctx.textBaseline = 'top';
    ctx.fillText('MARGIN NOTE', contentX + 22, noteY + 14);

    ctx.fillStyle = palette.textPrimary;
    ctx.font = `italic ${isShortLandscape ? 18 : 22}px ${fonts.canvasBodyStack}`;
    ctx.fillText(
      rc.fitSingleLine(ctx, slide.marginNote, contentW - 44),
      contentX + 22,
      noteY + (isShortLandscape ? 34 : 42),
    );
    ctx.restore();
  }
}

export function drawIndexChecklistSlide(rc: TemplateRenderContext): void {
  const { ctx, slide, palette, fonts, monoFont, contentX, contentY, contentW, contentH, isShortLandscape } = rc;
  const r0 = reveal(rc, 0);
  const r1 = reveal(rc, 1);

  let y = contentY + (isShortLandscape ? 8 : 22);

  ctx.save();
  ctx.globalAlpha = r0.alpha;
  ctx.fillStyle = palette.accentText;
  ctx.font = `600 ${isShortLandscape ? 16 : 20}px ${monoFont}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    rc.fitSingleLine(ctx, (slide.eyebrow || 'ARCHIVAL INDEX').toUpperCase(), contentW),
    contentX,
    y + r0.offsetY,
  );
  ctx.restore();

  y += isShortLandscape ? 32 : 40;
  const headSize = isShortLandscape ? 44 : rc.isLandscape ? 52 : 60;
  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 ${headSize}px ${fonts.canvasDisplayStack}`;
  const headLines = rc.wrapText(ctx, slide.headline || 'Checklist Index', contentW, 2);
  y = rc.drawLines(ctx, headLines, contentX, y + r1.offsetY, headSize * 1.08);
  ctx.restore();

  if (slide.subtitle) {
    y += 6;
    ctx.fillStyle = palette.textMuted;
    ctx.font = `400 ${isShortLandscape ? 20 : 24}px ${fonts.canvasBodyStack}`;
    ctx.fillText(rc.fitSingleLine(ctx, slide.subtitle, contentW), contentX, y);
    y += isShortLandscape ? 30 : 38;
  } else {
    y += 16;
  }

  const items = (slide.indexItems && slide.indexItems.length > 0
    ? slide.indexItems
    : [
        { heading: 'Core Attention', detail: 'Notice where focus goes automatically under mild pressure.' },
        { heading: 'Recurring Strategy', detail: 'Identify the reflex meant to restore control or belonging.' },
        { heading: 'Wing Cadence', detail: 'Separate stylistic pacing from the root structural defense.' },
        { heading: 'Restored Capacity', detail: 'Track what emerges once urgency softens into clarity.' },
      ]
  ).slice(0, 4);

  const availH = Math.max(220, contentY + contentH - y - 12);
  const rowH = Math.floor(availH / items.length);

  items.forEach((item, idx) => {
    const ry = y + idx * rowH;
    const ri = reveal(rc, idx + 1);

    ctx.strokeStyle = idx === 0 ? palette.borderStrong : palette.borderLine;
    ctx.lineWidth = idx === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(contentX, ry);
    ctx.lineTo(contentX + contentW, ry);
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = ri.alpha;
    const numColW = isShortLandscape ? 72 : 92;
    ctx.fillStyle = palette.accentText;
    ctx.font = `600 ${isShortLandscape ? 22 : 28}px ${monoFont}`;
    ctx.textBaseline = 'top';
    ctx.fillText(String(idx + 1).padStart(2, '0'), contentX, ry + Math.max(12, rowH * 0.16) + ri.offsetY);

    const textX = contentX + numColW;
    const textW = contentW - numColW;
    ctx.fillStyle = palette.textPrimary;
    ctx.font = `700 ${isShortLandscape ? 24 : 30}px ${fonts.canvasDisplayStack}`;
    ctx.fillText(
      rc.fitSingleLine(ctx, item.heading || `Marker ${idx + 1}`, textW),
      textX,
      ry + Math.max(10, rowH * 0.13) + ri.offsetY,
    );

    ctx.fillStyle = palette.textSecondary;
    ctx.font = `400 ${isShortLandscape ? 19 : 23}px ${fonts.canvasBodyStack}`;
    const detailLines = rc.wrapText(ctx, item.detail || '', textW, isShortLandscape ? 1 : 2);
    rc.drawLines(
      ctx,
      detailLines,
      textX,
      ry + Math.max(42, rowH * 0.44) + ri.offsetY,
      isShortLandscape ? 25 : 31,
    );
    ctx.restore();
  });

  // Bottom closing rule
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, y + items.length * rowH);
  ctx.lineTo(contentX + contentW, y + items.length * rowH);
  ctx.stroke();
}

export function drawTriadMatrixSlide(rc: TemplateRenderContext): void {
  const { ctx, slide, palette, fonts, monoFont, contentX, contentY, contentW, contentH, isLandscape, isShortLandscape } = rc;
  const r0 = reveal(rc, 0);
  const r1 = reveal(rc, 1);

  let y = contentY + (isShortLandscape ? 8 : 22);

  ctx.save();
  ctx.globalAlpha = r0.alpha;
  ctx.fillStyle = palette.accentText;
  ctx.font = `600 ${isShortLandscape ? 16 : 20}px ${monoFont}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    rc.fitSingleLine(ctx, (slide.eyebrow || 'TRIAD MATRIX').toUpperCase(), contentW),
    contentX,
    y + r0.offsetY,
  );
  ctx.restore();

  y += isShortLandscape ? 32 : 40;
  const headSize = isShortLandscape ? 42 : isLandscape ? 50 : 58;
  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 ${headSize}px ${fonts.canvasDisplayStack}`;
  const headLines = rc.wrapText(ctx, slide.headline || 'Triad Breakdown', contentW, 2);
  y = rc.drawLines(ctx, headLines, contentX, y + r1.offsetY, headSize * 1.08);
  ctx.restore();

  if (slide.subtitle) {
    y += 6;
    ctx.fillStyle = palette.textMuted;
    ctx.font = `400 ${isShortLandscape ? 19 : 23}px ${fonts.canvasBodyStack}`;
    ctx.fillText(rc.fitSingleLine(ctx, slide.subtitle, contentW), contentX, y);
    y += isShortLandscape ? 30 : 38;
  } else {
    y += 20;
  }

  const items = (slide.triadItems && slide.triadItems.length > 0
    ? slide.triadItems
    : [
        { label: 'Axis I', title: 'Gut', detail: 'Instinctive boundary, autonomy, and visceral steadiness.' },
        { label: 'Axis II', title: 'Heart', detail: 'Identity, mirror reflection, and emotional resonance.' },
        { label: 'Axis III', title: 'Head', detail: 'Orientation, certainty, and mental mapping.' },
      ]
  ).slice(0, 3);

  const availH = Math.max(220, contentY + contentH - y - 16);

  if (isLandscape) {
    const gap = 20;
    const colW = (contentW - gap * 2) / 3;
    items.forEach((item, idx) => {
      const cx = contentX + idx * (colW + gap);
      const ri = reveal(rc, idx + 1);
      ctx.save();
      ctx.globalAlpha = ri.alpha;
      ctx.fillStyle = palette.panelBg;
      ctx.fillRect(cx, y + ri.offsetY, colW, availH);
      ctx.strokeStyle = palette.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, y + ri.offsetY + 0.5, colW - 1, availH - 1);
      drawAccentRule(ctx, cx, y + ri.offsetY, colW, palette.accent, ri.underlineProgress);

      ctx.fillStyle = palette.accentText;
      ctx.font = `600 ${isShortLandscape ? 14 : 16}px ${monoFont}`;
      ctx.textBaseline = 'top';
      ctx.fillText(rc.fitSingleLine(ctx, (item.label || `AXIS ${idx + 1}`).toUpperCase(), colW - 36), cx + 18, y + ri.offsetY + 22);

      ctx.fillStyle = palette.textPrimary;
      ctx.font = `700 ${isShortLandscape ? 30 : 36}px ${fonts.canvasDisplayStack}`;
      const titleLines = rc.wrapText(ctx, item.title || '', colW - 36, 2);
      const nextY = rc.drawLines(ctx, titleLines, cx + 18, y + ri.offsetY + 54, isShortLandscape ? 36 : 42);

      ctx.fillStyle = palette.textSecondary;
      ctx.font = `400 ${isShortLandscape ? 19 : 22}px ${fonts.canvasBodyStack}`;
      const detailLines = rc.wrapText(ctx, item.detail || '', colW - 36, 6);
      rc.drawLines(ctx, detailLines, cx + 18, nextY + 14, isShortLandscape ? 28 : 32);
      ctx.restore();
    });
  } else {
    const gap = 18;
    const rowH = Math.floor((availH - gap * 2) / 3);
    items.forEach((item, idx) => {
      const ry = y + idx * (rowH + gap);
      const ri = reveal(rc, idx + 1);
      ctx.save();
      ctx.globalAlpha = ri.alpha;
      ctx.fillStyle = palette.panelBg;
      ctx.fillRect(contentX, ry + ri.offsetY, contentW, rowH);
      ctx.strokeStyle = palette.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(contentX + 0.5, ry + ri.offsetY + 0.5, contentW - 1, rowH - 1);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(contentX, ry + ri.offsetY, 4, rowH);

      ctx.fillStyle = palette.accentText;
      ctx.font = `600 17px ${monoFont}`;
      ctx.textBaseline = 'top';
      ctx.fillText(
        rc.fitSingleLine(ctx, (item.label || `AXIS ${idx + 1}`).toUpperCase(), contentW - 56),
        contentX + 28,
        ry + ri.offsetY + 22,
      );

      ctx.fillStyle = palette.textPrimary;
      ctx.font = `700 38px ${fonts.canvasDisplayStack}`;
      ctx.fillText(
        rc.fitSingleLine(ctx, item.title || '', contentW - 56),
        contentX + 28,
        ry + ri.offsetY + 50,
      );

      ctx.fillStyle = palette.textSecondary;
      ctx.font = `400 24px ${fonts.canvasBodyStack}`;
      const detailLines = rc.wrapText(ctx, item.detail || '', contentW - 56, 3);
      rc.drawLines(ctx, detailLines, contentX + 28, ry + ri.offsetY + 102, 33);
      ctx.restore();
    });
  }
}

export function drawBeforeAfterSlide(rc: TemplateRenderContext): void {
  const { ctx, slide, palette, fonts, monoFont, contentX, contentY, contentW, contentH, isShortLandscape } = rc;
  const r0 = reveal(rc, 0);
  const r1 = reveal(rc, 1);
  const r2 = reveal(rc, 2);

  let y = contentY + (isShortLandscape ? 8 : 22);

  ctx.save();
  ctx.globalAlpha = r0.alpha;
  ctx.fillStyle = palette.accentText;
  ctx.font = `600 ${isShortLandscape ? 16 : 20}px ${monoFont}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    rc.fitSingleLine(ctx, (slide.eyebrow || 'DEFENSE VS. RESTORATION').toUpperCase(), contentW),
    contentX,
    y + r0.offsetY,
  );
  ctx.restore();

  y += isShortLandscape ? 32 : 40;
  const headSize = isShortLandscape ? 42 : rc.isLandscape ? 50 : 58;
  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 ${headSize}px ${fonts.canvasDisplayStack}`;
  const headLines = rc.wrapText(ctx, slide.headline || 'Before & After', contentW, 2);
  y = rc.drawLines(ctx, headLines, contentX, y + r1.offsetY, headSize * 1.08);
  ctx.restore();

  y += 22;
  const panelH = Math.max(220, contentY + contentH - y - 16);
  const gap = isShortLandscape ? 16 : 24;
  const isHorizontalSplit = contentW >= 620;

  if (isHorizontalSplit) {
    const colW = (contentW - gap) / 2;

    // Left / Defense panel
    ctx.save();
    ctx.globalAlpha = r1.alpha;
    ctx.fillStyle = palette.panelBg;
    ctx.fillRect(contentX, y + r1.offsetY, colW, panelH);
    ctx.strokeStyle = palette.borderLine;
    ctx.lineWidth = 1;
    ctx.strokeRect(contentX + 0.5, y + r1.offsetY + 0.5, colW - 1, panelH - 1);
    ctx.fillStyle = palette.borderStrong;
    ctx.fillRect(contentX, y + r1.offsetY, colW, 5);

    ctx.fillStyle = palette.textMuted;
    ctx.font = `600 ${isShortLandscape ? 15 : 17}px ${monoFont}`;
    ctx.textBaseline = 'top';
    ctx.fillText(rc.fitSingleLine(ctx, (slide.leftLabel || 'DEFENSE').toUpperCase(), colW - 44), contentX + 22, y + r1.offsetY + 26);

    ctx.fillStyle = palette.textPrimary;
    ctx.font = `700 ${isShortLandscape ? 32 : 40}px ${fonts.canvasDisplayStack}`;
    const lhLines = rc.wrapText(ctx, slide.leftHeading || 'Contraction', colW - 44, 2);
    const lNextY = rc.drawLines(ctx, lhLines, contentX + 22, y + r1.offsetY + 60, isShortLandscape ? 38 : 46);

    ctx.fillStyle = palette.textSecondary;
    ctx.font = `400 ${isShortLandscape ? 20 : 25}px ${fonts.canvasBodyStack}`;
    const lbLines = rc.wrapText(ctx, slide.leftBody || '', colW - 44, 8);
    rc.drawLines(ctx, lbLines, contentX + 22, lNextY + 18, isShortLandscape ? 30 : 37);
    ctx.restore();

    // Right / Restoration panel
    const rx = contentX + colW + gap;
    ctx.save();
    ctx.globalAlpha = r2.alpha;
    ctx.fillStyle = palette.canvasBg;
    ctx.fillRect(rx, y + r2.offsetY, colW, panelH);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx + 0.5, y + r2.offsetY + 0.5, colW - 1, panelH - 1);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(rx, y + r2.offsetY, colW, 5);

    ctx.fillStyle = palette.accentText;
    ctx.font = `600 ${isShortLandscape ? 15 : 17}px ${monoFont}`;
    ctx.textBaseline = 'top';
    ctx.fillText(rc.fitSingleLine(ctx, (slide.rightLabel || 'RESTORATION').toUpperCase(), colW - 44), rx + 22, y + r2.offsetY + 26);

    ctx.fillStyle = palette.textPrimary;
    ctx.font = `700 ${isShortLandscape ? 32 : 40}px ${fonts.canvasDisplayStack}`;
    const rhLines = rc.wrapText(ctx, slide.rightHeading || 'Open Capacity', colW - 44, 2);
    const rNextY = rc.drawLines(ctx, rhLines, rx + 22, y + r2.offsetY + 60, isShortLandscape ? 38 : 46);

    ctx.fillStyle = palette.textSecondary;
    ctx.font = `400 ${isShortLandscape ? 20 : 25}px ${fonts.canvasBodyStack}`;
    const rbLines = rc.wrapText(ctx, slide.rightBody || '', colW - 44, 8);
    rc.drawLines(ctx, rbLines, rx + 22, rNextY + 18, isShortLandscape ? 30 : 37);
    ctx.restore();
  } else {
    const halfH = Math.floor((panelH - gap) / 2);
    [
      { label: slide.leftLabel || 'DEFENSE', heading: slide.leftHeading, body: slide.leftBody, accent: false, top: y, rev: r1 },
      { label: slide.rightLabel || 'RESTORATION', heading: slide.rightHeading, body: slide.rightBody, accent: true, top: y + halfH + gap, rev: r2 },
    ].forEach((panel) => {
      ctx.save();
      ctx.globalAlpha = panel.rev.alpha;
      ctx.fillStyle = panel.accent ? palette.canvasBg : palette.panelBg;
      ctx.fillRect(contentX, panel.top + panel.rev.offsetY, contentW, halfH);
      ctx.strokeStyle = panel.accent ? palette.accent : palette.borderLine;
      ctx.lineWidth = panel.accent ? 1.5 : 1;
      ctx.strokeRect(contentX + 0.5, panel.top + panel.rev.offsetY + 0.5, contentW - 1, halfH - 1);
      ctx.fillStyle = panel.accent ? palette.accent : palette.borderStrong;
      ctx.fillRect(contentX, panel.top + panel.rev.offsetY, 6, halfH);

      ctx.fillStyle = panel.accent ? palette.accentText : palette.textMuted;
      ctx.font = `600 17px ${monoFont}`;
      ctx.textBaseline = 'top';
      ctx.fillText(panel.label.toUpperCase(), contentX + 26, panel.top + panel.rev.offsetY + 22);

      ctx.fillStyle = palette.textPrimary;
      ctx.font = `700 36px ${fonts.canvasDisplayStack}`;
      ctx.fillText(rc.fitSingleLine(ctx, panel.heading || '', contentW - 52), contentX + 26, panel.top + panel.rev.offsetY + 52);

      ctx.fillStyle = palette.textSecondary;
      ctx.font = `400 23px ${fonts.canvasBodyStack}`;
      const lines = rc.wrapText(ctx, panel.body || '', contentW - 52, 4);
      rc.drawLines(ctx, lines, contentX + 26, panel.top + panel.rev.offsetY + 100, 32);
      ctx.restore();
    });
  }
}

export function drawPortraitFrameSlide(rc: TemplateRenderContext): void {
  const { ctx, slide, palette, fonts, monoFont, contentX, contentY, contentW, contentH, isLandscape, isShortLandscape } = rc;
  const r0 = reveal(rc, 0);
  const r1 = reveal(rc, 1);

  if (isLandscape) {
    const mediaW = Math.round(contentW * 0.48);
    const mediaH = contentH - 54;
    const mediaX = contentX;
    const mediaY = contentY + 8;

    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 1;
    ctx.strokeRect(mediaX - 6, mediaY - 6, mediaW + 12, mediaH + 12);
    rc.drawCoverMedia(
      ctx,
      rc.mediaAsset,
      mediaX,
      mediaY,
      mediaW,
      mediaH,
      palette,
      rc.sepiaTone,
      'Archive Portrait Slot',
      rc.exhibitCanvas,
      monoFont,
      {
        panX: slide.mediaPanX ?? 0,
        panY: slide.mediaPanY ?? 0,
        zoom: slide.mediaZoom ?? 1,
        fit: slide.mediaFitMode ?? 'cover',
      },
    );

    if (slide.mediaCaption) {
      ctx.fillStyle = palette.textMuted;
      ctx.font = `italic ${isShortLandscape ? 16 : 18}px ${fonts.canvasBodyStack}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(rc.fitSingleLine(ctx, slide.mediaCaption, mediaW), mediaX, mediaY + mediaH + 16);
    }

    const tx = mediaX + mediaW + 46;
    const tw = contentX + contentW - tx;
    let ty = contentY + 24;

    ctx.save();
    ctx.globalAlpha = r0.alpha;
    ctx.fillStyle = palette.accentText;
    ctx.font = `600 ${isShortLandscape ? 15 : 18}px ${monoFont}`;
    ctx.fillText(rc.fitSingleLine(ctx, (slide.eyebrow || 'ARCHIVE PLATE').toUpperCase(), tw), tx, ty + r0.offsetY);
    ctx.restore();

    ty += 38;
    ctx.save();
    ctx.globalAlpha = r1.alpha;
    ctx.fillStyle = palette.textPrimary;
    ctx.font = `700 ${isShortLandscape ? 42 : 52}px ${fonts.canvasDisplayStack}`;
    const hLines = rc.wrapText(ctx, slide.headline || 'Subject Title', tw, 2);
    ty = rc.drawLines(ctx, hLines, tx, ty + r1.offsetY, isShortLandscape ? 48 : 58);
    ctx.restore();

    ty += 14;
    drawAccentRule(ctx, tx, ty, Math.min(tw * 0.4, 140), palette.accent, r1.underlineProgress);
    ty += 22;

    if (slide.typeLine) {
      ctx.fillStyle = palette.textPrimary;
      ctx.font = `600 ${isShortLandscape ? 18 : 21}px ${monoFont}`;
      ctx.fillText(rc.fitSingleLine(ctx, slide.typeLine.toUpperCase(), tw), tx, ty);
      ty += 36;
    }

    if (slide.subtitle) {
      ctx.fillStyle = palette.textSecondary;
      ctx.font = `italic ${isShortLandscape ? 21 : 25}px ${fonts.canvasBodyStack}`;
      const sLines = rc.wrapText(ctx, slide.subtitle, tw, 3);
      ty = rc.drawLines(ctx, sLines, tx, ty, isShortLandscape ? 30 : 35);
      ty += 14;
    }

    if (slide.editionTag) {
      ctx.fillStyle = palette.textMuted;
      ctx.font = `500 ${isShortLandscape ? 14 : 16}px ${monoFont}`;
      ctx.fillText(rc.fitSingleLine(ctx, slide.editionTag.toUpperCase(), tw), tx, contentY + contentH - 36);
    }
    return;
  }

  // Portrait / square stack
  let y = contentY + 12;
  ctx.save();
  ctx.globalAlpha = r0.alpha;
  ctx.fillStyle = palette.accentText;
  ctx.font = `600 18px ${monoFont}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(rc.fitSingleLine(ctx, (slide.eyebrow || 'ARCHIVE PLATE').toUpperCase(), contentW), contentX, y + r0.offsetY);
  ctx.restore();

  y += 38;
  const mediaH = Math.round(contentH * (rc.isTallVertical ? 0.56 : 0.58));
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 1;
  ctx.strokeRect(contentX - 6, y - 6, contentW + 12, mediaH + 12);
  rc.drawCoverMedia(
    ctx,
    rc.mediaAsset,
    contentX,
    y,
    contentW,
    mediaH,
    palette,
    rc.sepiaTone,
    'Archive Portrait Slot',
    rc.exhibitCanvas,
    monoFont,
    {
      panX: slide.mediaPanX ?? 0,
      panY: slide.mediaPanY ?? 0,
      zoom: slide.mediaZoom ?? 1,
      fit: slide.mediaFitMode ?? 'cover',
    },
  );
  y += mediaH + 22;

  if (slide.mediaCaption) {
    ctx.fillStyle = palette.textMuted;
    ctx.font = `italic 20px ${fonts.canvasBodyStack}`;
    const cLines = rc.wrapText(ctx, slide.mediaCaption, contentW, 2);
    y = rc.drawLines(ctx, cLines, contentX, y, 27);
    y += 14;
  }

  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(contentX + contentW, y);
  ctx.stroke();
  y += 20;

  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 50px ${fonts.canvasDisplayStack}`;
  const hLines = rc.wrapText(ctx, slide.headline || 'Subject Title', contentW, 2);
  y = rc.drawLines(ctx, hLines, contentX, y + r1.offsetY, 56);
  ctx.restore();

  if (slide.typeLine) {
    y += 8;
    ctx.fillStyle = palette.accentText;
    ctx.font = `600 20px ${monoFont}`;
    ctx.fillText(rc.fitSingleLine(ctx, slide.typeLine.toUpperCase(), contentW), contentX, y);
    y += 32;
  }

  if (slide.subtitle) {
    ctx.fillStyle = palette.textSecondary;
    ctx.font = `italic 24px ${fonts.canvasBodyStack}`;
    const sLines = rc.wrapText(ctx, slide.subtitle, contentW, 2);
    rc.drawLines(ctx, sLines, contentX, y, 32);
  }
}

export function drawPullQuoteSlide(rc: TemplateRenderContext): void {
  const { ctx, slide, palette, fonts, monoFont, contentX, contentY, contentW, contentH, isShortLandscape } = rc;
  const r0 = reveal(rc, 0);
  const r1 = reveal(rc, 1);

  const centerX = contentX + contentW / 2;
  const ruleW = Math.min(contentW * 0.78, 720);

  // Top double hairline rule
  const topRuleY = contentY + Math.round(contentH * 0.14);
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX - ruleW / 2, topRuleY);
  ctx.lineTo(centerX + ruleW / 2, topRuleY);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = palette.borderLine;
  ctx.beginPath();
  ctx.moveTo(centerX - ruleW / 2, topRuleY + 7);
  ctx.lineTo(centerX + ruleW / 2, topRuleY + 7);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = r0.alpha;
  ctx.fillStyle = palette.accentText;
  ctx.font = `600 ${isShortLandscape ? 16 : 20}px ${monoFont}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    rc.fitSingleLine(ctx, (slide.eyebrow || 'PULL QUOTE').toUpperCase(), ruleW),
    centerX,
    topRuleY + 26 + r0.offsetY,
  );
  ctx.restore();

  // Oversized quote mark
  ctx.save();
  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = 0.25;
  ctx.font = `700 ${isShortLandscape ? 92 : 124}px ${fonts.canvasDisplayStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('“', centerX, topRuleY + (isShortLandscape ? 42 : 56));
  ctx.restore();

  // Quote body
  const quoteText = slide.quote || slide.headline || '';
  const quoteSize = isShortLandscape ? 40 : rc.isLandscape ? 48 : 54;
  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `italic 600 ${quoteSize}px ${fonts.canvasDisplayStack}`;
  const qLines = rc.wrapText(ctx, quoteText, contentW * 0.9, 6);
  const blockH = qLines.length * (quoteSize * 1.24);
  const quoteStartY = contentY + contentH * 0.5 - blockH * 0.5 + 10;
  const afterQuoteY = rc.drawLines(
    ctx,
    qLines,
    centerX,
    quoteStartY + r1.offsetY,
    quoteSize * 1.24,
    'center',
  );
  ctx.restore();

  // Accent bar + attribution
  const attrY = Math.min(contentY + contentH * 0.8, afterQuoteY + 28);
  drawAccentRule(ctx, centerX - 48, attrY, 96, palette.accent, r1.underlineProgress);

  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `600 ${isShortLandscape ? 18 : 22}px ${monoFont}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    rc.fitSingleLine(ctx, (slide.attribution || 'The Enneagram Movement Compendium').toUpperCase(), ruleW),
    centerX,
    attrY + 20,
  );

  if (slide.subtitle) {
    ctx.fillStyle = palette.textMuted;
    ctx.font = `italic ${isShortLandscape ? 18 : 21}px ${fonts.canvasBodyStack}`;
    ctx.fillText(
      rc.fitSingleLine(ctx, slide.subtitle, ruleW),
      centerX,
      attrY + (isShortLandscape ? 48 : 54),
    );
  }
  ctx.restore();

  // Bottom double hairline rule
  const bottomRuleY = contentY + Math.round(contentH * 0.88);
  ctx.strokeStyle = palette.borderLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(centerX - ruleW / 2, bottomRuleY - 7);
  ctx.lineTo(centerX + ruleW / 2, bottomRuleY - 7);
  ctx.stroke();
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX - ruleW / 2, bottomRuleY);
  ctx.lineTo(centerX + ruleW / 2, bottomRuleY);
  ctx.stroke();
}

export function drawWelcomeSlide(
  rc: TemplateRenderContext,
  featuredEntry?: EnneagramEntry,
  featuredPortrait?: HTMLImageElement | null,
): void {
  const {
    ctx,
    slide,
    palette,
    fonts,
    monoFont,
    contentX,
    contentY,
    contentW,
    contentH,
    width,
    height,
    isShortLandscape,
    isLandscape,
  } = rc;

  const unit = Math.min(width / 1080, height / 1920);
  const ss = (v: number) => v * unit;

  const r0 = reveal(rc, 0);
  const r1 = reveal(rc, 1);
  const r2 = reveal(rc, 2);

  // 1. Top Banner Headline: "WELCOME TO"
  const rawTop = slide.eyebrow?.trim();
  const topBannerText = (!rawTop || rawTop.toUpperCase().includes('NEW COMMUNITY') || rawTop.toUpperCase() === 'WELCOME')
    ? 'WELCOME TO'
    : rawTop.toUpperCase();
  const bannerHeadSize = Math.round(isShortLandscape ? 28 : isLandscape ? 36 : ss(52));

  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 ${bannerHeadSize}px ${fonts.canvasDisplayStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  const topBannerY = contentY + ss(12) + r1.offsetY;
  ctx.fillText(rc.fitSingleLine(ctx, topBannerText, contentW), width / 2, topBannerY);
  ctx.restore();

  // 2. Bottom Callout Bar: "enneagramcompendium.com"
  const calloutH = Math.round(isShortLandscape ? 34 : ss(46));
  const calloutY = contentY + contentH - calloutH - ss(6);
  const calloutW = Math.min(contentW, ss(780));
  const calloutX = (width - calloutW) / 2;

  ctx.save();
  ctx.fillStyle = palette.panelBg;
  ctx.fillRect(calloutX, calloutY, calloutW, calloutH);
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 1;
  ctx.strokeRect(calloutX, calloutY, calloutW, calloutH);

  // Vertical oxblood accent stripe on left of callout box
  const accentStripeW = Math.max(3, Math.round(ss(5)));
  ctx.fillStyle = palette.accent;
  ctx.fillRect(calloutX, calloutY, accentStripeW, calloutH);

  // Callout text
  const ctaText = slide.footer?.trim() || 'enneagramcompendium.com';
  ctx.font = `600 ${Math.round(isShortLandscape ? 12 : ss(15))}px ${monoFont}`;
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    rc.fitSingleLine(ctx, ctaText, calloutW - ss(32)),
    calloutX + accentStripeW + ss(14),
    calloutY + calloutH / 2,
  );
  ctx.restore();

  // 3. Bottom Banner Headline: "THE COMPENDIUM"
  const rawBot = slide.subtitle?.trim();
  const botBannerText = (!rawBot || rawBot.toUpperCase().includes('JOINED VIA') || rawBot.toUpperCase().includes('VERIFIED') || rawBot.toUpperCase().includes('CORE') || rawBot.toUpperCase() === 'COMPENDIUM')
    ? 'THE COMPENDIUM'
    : rawBot.toUpperCase();
  const botBannerY = calloutY - ss(18) - bannerHeadSize;

  ctx.save();
  ctx.globalAlpha = r1.alpha;
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 ${bannerHeadSize}px ${fonts.canvasDisplayStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(rc.fitSingleLine(ctx, botBannerText, contentW), width / 2, botBannerY);
  ctx.restore();

  // 4. Embedded Member Card (keeps portrait fit/crop inside card separate from text & frame)
  const cardAreaTop = topBannerY + bannerHeadSize + ss(16);
  const cardAreaBot = botBannerY - ss(16);
  const cardAvailH = Math.max(100, cardAreaBot - cardAreaTop);

  const cardW = Math.min(contentW, Math.round(isLandscape ? cardAvailH * 0.86 : ss(560)));
  const cardH = Math.min(cardAvailH, Math.round(ss(740)));
  const cardX = (width - cardW) / 2;
  const cardY = cardAreaTop + (cardAvailH - cardH) / 2;

  ctx.save();
  ctx.globalAlpha = r2.alpha;

  // Card background
  ctx.fillStyle = palette.canvasBg;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Outer hairline border (oxblood)
  ctx.strokeStyle = palette.id === 'dark' ? '#552824' : palette.borderStrong;
  ctx.lineWidth = Math.max(1.5, Math.round(ss(1.8)));
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  // Inner hairline border (inset 7px)
  const inset = Math.max(4, Math.round(ss(7)));
  ctx.strokeStyle = palette.id === 'dark' ? '#381c1e' : palette.borderLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(cardX + inset, cardY + inset, cardW - inset * 2, cardH - inset * 2);

  // Card Header: COMMUNITY / THE ENNEAGRAM COMPENDIUM
  const community = slide.featuredCommunityLabel?.trim() || 'COMMUNITY';
  const publication = slide.featuredPublicationLabel?.trim() || 'THE ENNEAGRAM MOVEMENT COMPENDIUM';

  ctx.font = `600 ${Math.max(9, Math.round(ss(10)))}px ${monoFont}`;
  ctx.fillStyle = palette.id === 'dark' ? '#c97a7e' : palette.accentText;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(rc.fitSingleLine(ctx, community.toUpperCase(), cardW * 0.42), cardX + inset + ss(12), cardY + inset + ss(16));
  ctx.textAlign = 'right';
  ctx.fillText(rc.fitSingleLine(ctx, publication.toUpperCase(), cardW * 0.48), cardX + cardW - inset - ss(12), cardY + inset + ss(16));

  // Portrait Plate inside Card (uses independent fit/crop controls)
  const photoSize = Math.round(Math.min(cardW - inset * 2 - ss(32), cardH * 0.46, ss(320)));
  const photoX = cardX + (cardW - photoSize) / 2;
  const photoY = cardY + inset + ss(30);
  const welcomePortraitImg =
    rc.mediaAsset?.kind === 'image' && rc.mediaAsset.imageEl
      ? rc.mediaAsset.imageEl
      : featuredPortrait;

  drawFeaturingAvatar(
    ctx,
    welcomePortraitImg,
    photoX,
    photoY,
    photoSize,
    palette,
    rc.sepiaTone,
    monoFont,
    palette.id === 'dark' ? '#8F2633' : palette.borderStrong,
    {
      panX: slide.mediaPanX ?? 0,
      panY: slide.mediaPanY ?? 0,
      zoom: slide.mediaZoom ?? 1,
      fit: slide.mediaFitMode ?? 'cover',
    },
  );

  // Member Name
  const memberName = slide.featuredName?.trim() || slide.headline?.trim() || featuredEntry?.name || 'Denny';
  const nameY = photoY + photoSize + ss(16);
  const nameSize = Math.max(18, Math.round(ss(25)));

  ctx.font = `700 ${nameSize}px ${fonts.canvasDisplayStack}`;
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(rc.fitSingleLine(ctx, memberName, cardW - inset * 2 - ss(20)), cardX + cardW / 2, nameY);

  // Hairline Rule below Member Name
  const ruleY = nameY + nameSize + ss(10);
  ctx.strokeStyle = palette.id === 'dark' ? '#4a181c' : palette.borderLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + inset + ss(14), ruleY);
  ctx.lineTo(cardX + cardW - inset - ss(14), ruleY);
  ctx.stroke();

  // 3-Column Data Boxes (CORE, TRIFIX, INSTINCTS)
  const core = slide.featuredCore?.trim() || (featuredEntry ? formatCoreWing(featuredEntry.core, featuredEntry.wing) : '9w8');
  const trifix = slide.featuredTrifix?.trim() || (featuredEntry ? formatTrifix(featuredEntry.trifix, featuredEntry.trifixWings) : '9w8-6w5-3w2');
  const instincts = slide.featuredInstincts?.trim() || featuredEntry?.instincts || 'sp/so';

  // Subtitles / details for boxes:
  const coreSub = slide.featuredSubtitle?.trim() || 'Receptivity / Inertia';
  const trifixSub = 'Adaptive Alignment /...';
  const instinctsSub = 'Stacking';

  const boxGap = Math.round(ss(8));
  const boxesW = cardW - inset * 2 - ss(24);
  const boxW = Math.floor((boxesW - boxGap * 2) / 3);
  const boxH = Math.max(38, Math.round(ss(48)));
  const boxY = ruleY + ss(12);

  const boxes = [
    { label: 'CORE', val: core, sub: coreSub, isCore: true },
    { label: 'TRIFIX', val: trifix, sub: trifixSub, isCore: false },
    { label: 'INSTINCTS', val: instincts, sub: instinctsSub, isCore: false },
  ];

  boxes.forEach((b, idx) => {
    const bx = cardX + inset + ss(12) + idx * (boxW + boxGap);

    if (b.isCore) {
      // Highlighted oxblood background fill
      ctx.fillStyle = palette.id === 'dark' ? 'rgba(154, 40, 40, 0.32)' : 'rgba(154, 40, 40, 0.12)';
      ctx.fillRect(bx, boxY, boxW, boxH);
      ctx.strokeStyle = palette.id === 'dark' ? '#8F2633' : palette.accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, boxY, boxW, boxH);
    } else {
      ctx.fillStyle = palette.panelBg;
      ctx.fillRect(bx, boxY, boxW, boxH);
      ctx.strokeStyle = palette.id === 'dark' ? '#381c1e' : palette.borderLine;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, boxY, boxW, boxH);
    }

    // Label
    ctx.font = `600 ${Math.max(7.5, Math.round(ss(8.5)))}px ${monoFont}`;
    ctx.fillStyle = b.isCore ? (palette.id === 'dark' ? '#e2888c' : palette.accentText) : palette.textMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(b.label, bx + ss(6), boxY + ss(5));

    // Value
    ctx.font = `700 ${Math.max(10, Math.round(ss(13)))}px ${monoFont}`;
    ctx.fillStyle = b.isCore ? (palette.id === 'dark' ? '#f59296' : palette.accentText) : palette.textPrimary;
    ctx.fillText(rc.fitSingleLine(ctx, b.val, boxW - ss(12)), bx + ss(6), boxY + ss(16));

    // Subtitle
    ctx.font = `400 ${Math.max(6.5, Math.round(ss(7.5)))}px ${monoFont}`;
    ctx.fillStyle = palette.textMuted;
    ctx.fillText(rc.fitSingleLine(ctx, b.sub, boxW - ss(12)), bx + ss(6), boxY + boxH - ss(11));
  });

  // Trait Vector Line at bottom of Card
  const formulaLine = slide.featuredFooterTags?.trim() || '[Receptivity / Inertia] → +Hyper-Vigilance → +Artifice';
  const formulaY = boxY + boxH + ss(12);

  ctx.font = `500 ${Math.max(8, Math.round(ss(9.5)))}px ${monoFont}`;
  ctx.fillStyle = palette.id === 'dark' ? '#a37175' : palette.textMuted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(rc.fitSingleLine(ctx, formulaLine, cardW - inset * 2 - ss(24)), cardX + inset + ss(12), formulaY);

  ctx.restore();
}
