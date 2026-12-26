import type {
  CarouselEffectsConfig,
  CarouselPalette,
  CarouselTransitionId,
  CarouselKineticTypeId,
  CarouselMediaTreatmentId,
} from './carouselStore';

let lightGrainPatternCanvas: HTMLCanvasElement | null = null;
let darkGrainPatternCanvas: HTMLCanvasElement | null = null;

function createSeededNoiseCanvas(isDark: boolean): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  let seed = isDark ? 987654321 : 123456789;
  const nextRand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < data.length; i += 4) {
    const r = nextRand();
    const isSpeck = r > 0.72;
    const isFiber = !isSpeck && r < 0.04;
    if (isDark) {
      const val = isFiber ? 235 : 210;
      data[i] = val;
      data[i + 1] = val - 6;
      data[i + 2] = val - 16;
      data[i + 3] = isSpeck ? Math.floor((r - 0.72) * 52) : isFiber ? 16 : 0;
    } else {
      const val = isFiber ? 75 : 42;
      data[i] = val;
      data[i + 1] = val - 5;
      data[i + 2] = val - 12;
      data[i + 3] = isSpeck ? Math.floor((r - 0.72) * 46) : isFiber ? 14 : 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function getGrainPatternCanvas(isDark: boolean): HTMLCanvasElement {
  if (isDark) {
    if (!darkGrainPatternCanvas) darkGrainPatternCanvas = createSeededNoiseCanvas(true);
    return darkGrainPatternCanvas;
  }
  if (!lightGrainPatternCanvas) lightGrainPatternCanvas = createSeededNoiseCanvas(false);
  return lightGrainPatternCanvas;
}

export function resolveEffectiveMediaTreatment(
  effects: CarouselEffectsConfig | undefined,
  legacySepia: boolean,
): CarouselMediaTreatmentId {
  if (effects?.mediaTreatment) return effects.mediaTreatment;
  return legacySepia ? 'sepia' : 'none';
}

export function getMediaFilterString(
  treatment: CarouselMediaTreatmentId,
): string {
  if (treatment === 'sepia') {
    return 'sepia(0.32) contrast(1.04) brightness(0.97)';
  }
  if (treatment === 'duotone') {
    return 'grayscale(1) contrast(1.12) brightness(0.97)';
  }
  if (treatment === 'ink-tint') {
    return 'grayscale(0.72) contrast(1.08) brightness(0.96)';
  }
  return 'none';
}

export function applyMediaTintAndFeather(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  effects: CarouselEffectsConfig | undefined,
  legacySepia: boolean,
  palette: CarouselPalette,
): void {
  const treatment = resolveEffectiveMediaTreatment(effects, legacySepia);

  if (treatment === 'duotone') {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = palette.id === 'dark' ? '#C7B8A0' : '#D9CCB4';
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = palette.id === 'dark' ? 'rgba(135, 42, 36, 0.14)' : 'rgba(92, 45, 36, 0.09)';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  } else if (treatment === 'ink-tint') {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = palette.id === 'dark' ? 'rgba(182, 168, 146, 0.25)' : 'rgba(54, 62, 68, 0.14)';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  if (effects?.edgeFeather) {
    ctx.save();
    const cx = x + w / 2;
    const cy = y + h / 2;
    const outerR = Math.max(w, h) * 0.72;
    const innerR = Math.min(w, h) * 0.34;
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, palette.mediaBg);
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
}

export function applyPaperTextureOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effects: CarouselEffectsConfig | undefined,
  palette: CarouselPalette,
): void {
  if (!effects) return;
  const isDark = palette.id === 'dark';

  if (effects.paperGrain) {
    const grainCanvas = getGrainPatternCanvas(isDark);
    const pattern = ctx.createPattern(grainCanvas, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = isDark ? 0.55 : 0.75;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  if (effects.vignette) {
    ctx.save();
    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.hypot(width, height) * 0.56;
    const innerR = Math.min(width, height) * 0.34;
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(
      1,
      isDark ? 'rgba(0, 0, 0, 0.38)' : 'rgba(56, 42, 24, 0.14)',
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (effects.folioHairlines) {
    const inset = Math.round(Math.min(width, height) * 0.028);
    ctx.save();
    ctx.strokeStyle = palette.borderLine;
    ctx.globalAlpha = isDark ? 0.45 : 0.55;
    ctx.lineWidth = 1;
    ctx.strokeRect(inset + 0.5, inset + 0.5, width - inset * 2 - 1, height - inset * 2 - 1);

    const tick = Math.round(Math.min(width, height) * 0.014);
    ctx.strokeStyle = palette.borderStrong;
    ctx.globalAlpha = isDark ? 0.55 : 0.65;
    // Corner registration ticks
    ctx.beginPath();
    ctx.moveTo(inset - tick * 0.5, inset + 0.5);
    ctx.lineTo(inset + tick * 0.5, inset + 0.5);
    ctx.moveTo(inset + 0.5, inset - tick * 0.5);
    ctx.lineTo(inset + 0.5, inset + tick * 0.5);

    ctx.moveTo(width - inset - tick * 0.5, inset + 0.5);
    ctx.lineTo(width - inset + tick * 0.5, inset + 0.5);
    ctx.moveTo(width - inset - 0.5, inset - tick * 0.5);
    ctx.lineTo(width - inset - 0.5, inset + tick * 0.5);

    ctx.moveTo(inset - tick * 0.5, height - inset - 0.5);
    ctx.lineTo(inset + tick * 0.5, height - inset - 0.5);
    ctx.moveTo(inset + 0.5, height - inset - tick * 0.5);
    ctx.lineTo(inset + 0.5, height - inset + tick * 0.5);

    ctx.moveTo(width - inset - tick * 0.5, height - inset - 0.5);
    ctx.lineTo(width - inset + tick * 0.5, height - inset - 0.5);
    ctx.moveTo(width - inset - 0.5, height - inset - tick * 0.5);
    ctx.lineTo(width - inset - 0.5, height - inset + tick * 0.5);
    ctx.stroke();
    ctx.restore();
  }
}

export interface KineticRevealState {
  alpha: number;
  offsetY: number;
  underlineProgress: number;
}

export function getKineticReveal(
  motionProgress01: number | undefined,
  kineticType: CarouselKineticTypeId | undefined,
  elementIndex = 0,
): KineticRevealState {
  if (
    motionProgress01 === undefined ||
    !kineticType ||
    kineticType === 'none'
  ) {
    return { alpha: 1, offsetY: 0, underlineProgress: 1 };
  }

  const delay = Math.min(0.32, elementIndex * 0.08);
  const windowLen = 0.24;
  const raw = Math.max(0, Math.min(1, (motionProgress01 - delay) / windowLen));
  const eased = 1 - (1 - raw) ** 3;

  if (kineticType === 'line-reveal') {
    return {
      alpha: 0.12 + 0.88 * eased,
      offsetY: (1 - eased) * 18,
      underlineProgress: eased,
    };
  }

  // underline-wipe
  return {
    alpha: 0.35 + 0.65 * Math.min(1, eased * 1.4),
    offsetY: 0,
    underlineProgress: eased,
  };
}

export function getKenBurnsCrop(
  basePanX: number,
  basePanY: number,
  baseZoom: number,
  motionProgress01: number | undefined,
  active: boolean,
): { panX: number; panY: number; zoom: number } {
  if (!active || motionProgress01 === undefined) {
    return { panX: basePanX, panY: basePanY, zoom: baseZoom };
  }
  const t = Math.max(0, Math.min(1, motionProgress01));
  const eased = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
  return {
    panX: Math.max(-1, Math.min(1, basePanX + (eased - 0.5) * 0.08)),
    panY: Math.max(-1, Math.min(1, basePanY + (0.5 - eased) * 0.04)),
    zoom: Math.max(1, Math.min(3, baseZoom * (1 + eased * 0.075))),
  };
}

export function renderTransitionBlend(
  targetCtx: CanvasRenderingContext2D,
  fromCanvas: HTMLCanvasElement,
  toCanvas: HTMLCanvasElement,
  width: number,
  height: number,
  t01: number,
  transition: CarouselTransitionId,
): void {
  const t = Math.max(0, Math.min(1, t01));
  const eased = t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;

  if (transition === 'cross-dissolve') {
    targetCtx.save();
    targetCtx.globalAlpha = 1;
    targetCtx.drawImage(fromCanvas, 0, 0, width, height);
    targetCtx.globalAlpha = eased;
    targetCtx.drawImage(toCanvas, 0, 0, width, height);
    targetCtx.restore();
    return;
  }

  if (transition === 'slide-pan') {
    const offset = Math.round(eased * width);
    targetCtx.save();
    targetCtx.drawImage(fromCanvas, -offset, 0, width, height);
    targetCtx.drawImage(toCanvas, width - offset, 0, width, height);
    targetCtx.restore();
    return;
  }

  // 'cut' or 'ken-burns' snap
  targetCtx.drawImage(t < 0.5 ? fromCanvas : toCanvas, 0, 0, width, height);
}
