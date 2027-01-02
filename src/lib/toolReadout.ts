import {
  CENTER_ID_FROM_NAME,
  CENTER_LABEL_BY_ID,
  CENTER_OPTIONS,
  CENTER_ORDER,
  type CenterId,
  type CenterTriadSystemId,
  INSTINCT_CODES,
  INSTINCT_ROLE_LABEL,
  TRIAD_SYSTEMS,
  type TypingToolState,
  buildTrifixCode,
  resolveTrifixOrder,
} from '../data/typingToolData';
import { CORE_META, formatCoreWing, getCenterForType } from './validation';
import type { ObservationTallySummary } from '../data/typingToolData';
import type { CoreType } from '../types/enneagram';

export interface SelectedTraitChip {
  key: string;
  kind: 'center' | 'triad';
  systemId: 'centers' | CenterTriadSystemId;
  center: CenterId;
  axisTitle: string;
  label: string;
  typeCode: CoreType;
  summary: string;
}

export interface PlainLanguageReadout {
  finalCoreCode: CoreType | null;
  finalCoreLabel: string;
  finalCoreSubtitle: string;
  wingLabel: string;
  trifixCode: string | null;
  trifixStemLabel: string;
  trifixBreakdown: string;
  instinctSummary: string;
  wingsOfMovementLines: string[];
  fixationSteps: string;
  resultStatusLabel: string;
  selectionsCount: number;
  traits: SelectedTraitChip[];
}

function getSystemShortName(systemId: 'centers' | CenterTriadSystemId): string {
  if (systemId === 'centers') return 'Centers';
  if (systemId === 'objectRelations') return 'Object-Rel.';
  if (systemId === 'hornevian') return 'Hornevian';
  return 'Harmonic';
}

export function extractSelectedTraits(state: TypingToolState): SelectedTraitChip[] {
  const chips: SelectedTraitChip[] = [];

  for (const center of CENTER_ORDER) {
    const pickedType = state.centersByCenter[center];
    if (!pickedType) continue;
    const centerOpt = CENTER_OPTIONS.find((opt) => opt.id === center);
    const expr = centerOpt?.expressions.find((item) => item.type === pickedType);
    if (!centerOpt || !expr) continue;
    chips.push({
      key: `centers:${center}:${pickedType}`,
      kind: 'center',
      systemId: 'centers',
      center,
      axisTitle: getSystemShortName('centers'),
      label: `${centerOpt.label}: ${expr.label}`,
      typeCode: pickedType,
      summary: centerOpt.summary,
    });
  }

  for (const system of TRIAD_SYSTEMS) {
    for (const center of CENTER_ORDER) {
      const pickedId = state.triadsByCenter[system.id][center];
      if (!pickedId) continue;
      const opt = system.options.find((item) => item.id === pickedId);
      if (!opt) continue;
      chips.push({
        key: `${system.id}:${center}:${pickedId}`,
        kind: 'triad',
        systemId: system.id,
        center,
        axisTitle: getSystemShortName(system.id),
        label: `${CENTER_LABEL_BY_ID[center]}: ${opt.label}`,
        typeCode: opt.byCenter[center],
        summary: opt.summary,
      });
    }
  }

  return chips;
}

export function buildPlainLanguageReadout(args: {
  state: TypingToolState;
  matchByType: Record<CoreType, { matched: number; total: number; isExact: boolean }>;
  exactCoreMatches: CoreType[];
  totalSelectionsCount: number;
  trifixDisplay: string;
  hasAnyFixWing: boolean;
  hasAnyInstinctSelection: boolean;
  compartmentalizedInstinct: string | null;
  wingsOfMovementLines?: string[];
  fixationSteps?: string;
}): PlainLanguageReadout {
  const {
    state,
    totalSelectionsCount,
    trifixDisplay,
    hasAnyInstinctSelection,
    compartmentalizedInstinct,
    wingsOfMovementLines = [],
    fixationSteps = '',
  } = args;

  const traits = extractSelectedTraits(state);
  const includeTrifix = state.includeTrifix !== false;
  const activeOrder = resolveTrifixOrder(state.core, state.trifixOrder);

  const finalCoreCode: CoreType | null = state.core || null;
  let finalCoreLabel = 'Unset';
  let finalCoreSubtitle = '';
  let wingLabel = '';

  if (state.core) {
    const formatted = formatCoreWing(state.core, state.wing);
    const meta = CORE_META[state.core];
    finalCoreLabel = `Type ${formatted}`;
    finalCoreSubtitle = `${meta.name} · ${meta.center} Center`;
    wingLabel = state.wing ? formatted : '';
  }

  const cleanTrifixDisplay =
    trifixDisplay && trifixDisplay !== '—' && trifixDisplay !== '-' ? trifixDisplay.trim() : '';

  let trifixCode: string | null = null;
  let trifixStemLabel = 'Unset';
  let trifixBreakdown = '';

  if (!includeTrifix) {
    trifixStemLabel = 'Core only';
    trifixBreakdown = '';
  } else if (cleanTrifixDisplay) {
    trifixCode = cleanTrifixDisplay;
    trifixStemLabel = cleanTrifixDisplay;
    const labelByCenter: Record<'heart' | 'head' | 'gut', string> = {
      heart: state.heartFix ? `Heart ${formatCoreWing(state.heartFix, state.heartWing)}` : '',
      head: state.headFix ? `Head ${formatCoreWing(state.headFix, state.headWing)}` : '',
      gut: state.gutFix ? `Gut ${formatCoreWing(state.gutFix, state.gutWing)}` : '',
    };
    const parts = activeOrder.map((c) => labelByCenter[c]).filter(Boolean);
    trifixBreakdown = parts.join(' · ');
  }

  let instinctSummary = 'Unset';
  if (state.instincts) {
    instinctSummary = `${state.instincts.toUpperCase()}${
      compartmentalizedInstinct ? ` (${compartmentalizedInstinct.toUpperCase()} blind)` : ''
    }`;
  } else if (hasAnyInstinctSelection) {
    const parts = INSTINCT_CODES.flatMap((code) => {
      const role = state.instinctRoles[code];
      return role ? [`${code.toUpperCase()}: ${INSTINCT_ROLE_LABEL[role]}`] : [];
    });
    if (parts.length > 0) instinctSummary = parts.join(' · ');
  }

  const hasCore = Boolean(state.core);
  const hasInstincts = Boolean(state.instincts);
  const resultStatusLabel =
    hasCore && hasInstincts
      ? 'Final Result Set'
      : hasCore || hasInstincts || wingsOfMovementLines.length > 0 || Boolean(fixationSteps.trim())
        ? 'Partial Result'
        : 'Draft';

  return {
    finalCoreCode,
    finalCoreLabel,
    finalCoreSubtitle,
    wingLabel,
    trifixCode,
    trifixStemLabel,
    trifixBreakdown,
    instinctSummary,
    wingsOfMovementLines,
    fixationSteps: fixationSteps.trim(),
    resultStatusLabel,
    selectionsCount: totalSelectionsCount,
    traits,
  };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.replace(/\u2014/g, '-').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function cleanPngText(text: string): string {
  return (text || '').replace(/\u2014/g, '-').trim();
}

export type ToolPaperTheme = 'light' | 'sepia' | 'dark';

export interface ToolPngVideoSummary {
  videoTitle?: string;
  videoUrl?: string;
  authorName?: string;
  visibilityLabel?: string;
  tallies?: Array<{ tag: string; totalCount: number; typeCode?: string }>;
  observationTallies?: ObservationTallySummary;
  clips?: Array<{ time: string; behavior: string; triadPoints: string[]; comment?: string }>;
}

export function resolveActivePaperTheme(): ToolPaperTheme {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.dataset.theme === 'dark' || root.classList.contains('dark')) return 'dark';
  if (root.dataset.theme === 'sepia' || root.classList.contains('sepia')) return 'sepia';
  return 'light';
}

interface ToolPngPalette {
  paper: string;
  band: string;
  card: string;
  frameOuter: string;
  frameInner: string;
  divider: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  crimson: string;
}

const TOOL_PNG_PALETTES: Record<ToolPaperTheme, ToolPngPalette> = {
  light: {
    paper: '#FAF7F0',
    band: '#F1ECE1',
    card: '#F3EFE4',
    frameOuter: '#5E5649',
    frameInner: '#A89F91',
    divider: '#C9C0B1',
    ink: '#1D1914',
    inkSecondary: '#443B31',
    inkMuted: '#62594F',
    crimson: '#7B2929',
  },
  sepia: {
    paper: '#F4ECD8',
    band: '#EADFC5',
    card: '#EFE5CD',
    frameOuter: '#6A5B47',
    frameInner: '#A89476',
    divider: '#C4B398',
    ink: '#211A13',
    inkSecondary: '#46392C',
    inkMuted: '#6B5A48',
    crimson: '#7B2929',
  },
  dark: {
    paper: '#0E0A0B',
    band: '#160F11',
    card: '#221418',
    frameOuter: '#5E2B34',
    frameInner: '#8F2633',
    divider: '#3D1E24',
    ink: '#EFE6D8',
    inkSecondary: '#D6C7B2',
    inkMuted: '#A89682',
    crimson: '#DF9496',
  },
};

export function renderToolSummaryCanvas(
  subject: string,
  readout: PlainLanguageReadout,
  options?: {
    theme?: ToolPaperTheme;
    videoReport?: ToolPngVideoSummary;
  },
): HTMLCanvasElement | null {
  const theme = options?.theme ?? resolveActivePaperTheme();
  const palette = TOOL_PNG_PALETTES[theme];
  const videoReport = options?.videoReport;
  const obsTallies = videoReport?.observationTallies;

  const obsRows: Array<{ label: string; value: string }> = [];
  if (obsTallies && obsTallies.totalCount > 0) {
    if (obsTallies.instincts.length > 0) {
      obsRows.push({
        label: 'INSTINCTS',
        value: obsTallies.instincts
          .slice(0, 3)
          .map((i) => `${i.label} ×${i.count}`)
          .join(' · '),
      });
    }
    if (obsTallies.instinctStacking.length > 0) {
      obsRows.push({
        label: 'STACKING',
        value: obsTallies.instinctStacking
          .slice(0, 2)
          .map((i) => `${i.label} ×${i.count}`)
          .join(' · '),
      });
    }
    if (obsTallies.wom.length > 0) {
      obsRows.push({
        label: 'WoM',
        value: obsTallies.wom
          .slice(0, 2)
          .map((i) => `${i.detail || i.label} ×${i.count}`)
          .join(' · '),
      });
    }
    if (obsTallies.fixationSteps.length > 0) {
      obsRows.push({
        label: 'STEPS',
        value: obsTallies.fixationSteps
          .slice(0, 2)
          .map((i) => `${i.detail || i.label} ×${i.count}`)
          .join(' · '),
      });
    }
  }

  const shownTallies = (videoReport?.tallies ?? []).slice(0, 6);
  const shownClips = (videoReport?.clips ?? []).slice(0, 5);
  const shownTraits = readout.traits.slice(0, shownClips.length > 0 ? 4 : 6);
  const hasWom = readout.wingsOfMovementLines.length > 0;
  const hasSteps = Boolean(readout.fixationSteps.trim());
  const hasMovementSection = hasWom || hasSteps;
  const hasVideoSource = Boolean(videoReport?.videoUrl?.trim() || videoReport?.videoTitle?.trim());

  const width = 1080;
  // Measure dynamic layout height so removing empty sections keeps layout tight
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) return null;

  const displayName = cleanPngText(subject) || 'Untitled Typing Study';
  mctx.font = '700 52px Georgia, "Times New Roman", serif';
  const titleLines = wrapCanvasText(mctx, displayName, width - 184).slice(0, 2);

  const metaItems: string[] = [];
  if (videoReport?.authorName?.trim()) metaItems.push(`Editor: ${cleanPngText(videoReport.authorName)}`);
  if (videoReport?.visibilityLabel?.trim()) {
    metaItems.push(`Status: ${cleanPngText(videoReport.visibilityLabel)}`);
  }
  if (videoReport?.videoTitle?.trim()) metaItems.push(`File: ${cleanPngText(videoReport.videoTitle)}`);

  let estimatedY = 112 + titleLines.length * 56 + 34;
  if (metaItems.length > 0) estimatedY += 28;
  if (videoReport?.videoUrl?.trim()) estimatedY += 26;
  estimatedY += 18 + 150 + 26 + 96; // Final Core/Trifix + Instincts/Status
  if (hasMovementSection) {
    const movLines = Math.max(
      readout.wingsOfMovementLines.slice(0, 3).length,
      hasSteps ? 1 : 0,
    );
    estimatedY += 32 + 56 + movLines * 30 + 28;
  }
  if (obsRows.length > 0) {
    estimatedY += 32 + 34 + Math.ceil(obsRows.length / 2) * 44;
  }
  if (shownTallies.length > 0) {
    estimatedY += 30 + Math.ceil(shownTallies.length / 2) * 44;
  }
  if (shownTraits.length > 0) {
    estimatedY += 36 + Math.ceil(shownTraits.length / 2) * 76;
  }
  if (shownClips.length > 0) {
    estimatedY += 42;
    for (const clip of shownClips) {
      estimatedY += 56;
      if (clip.triadPoints.length > 0) estimatedY += 22;
      if (clip.comment?.trim()) estimatedY += 44;
    }
  }
  const height = Math.max(1350, estimatedY + 130);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Archival paper background
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, width, height);

  // Subtle top paper band
  ctx.fillStyle = palette.band;
  ctx.fillRect(48, 48, width - 96, 160);

  // Double archival hairline frame
  ctx.strokeStyle = palette.frameOuter;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, width - 124, height - 124);

  // Eyebrow (no em dash)
  ctx.fillStyle = palette.crimson;
  ctx.font = '600 17px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('THE ENNEAGRAM MOVEMENT COMPENDIUM | TYPING REPORT', 92, 108);

  // Subject / Headline
  ctx.fillStyle = palette.ink;
  ctx.font = '700 52px Georgia, "Times New Roman", serif';
  let y = 170;
  for (const line of titleLines) {
    ctx.fillText(line, 92, y);
    y += 56;
  }

  // Crimson rule divider
  y = Math.max(y - 8, 224);
  ctx.fillStyle = palette.crimson;
  ctx.fillRect(92, y, width - 184, 3);
  y += 28;

  // Core metadata line (admin, status, video source) if present
  if (metaItems.length > 0) {
    ctx.fillStyle = palette.inkMuted;
    ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(metaItems.join(' | ').slice(0, 86), 92, y);
    y += 26;
  }
  if (hasVideoSource && videoReport?.videoUrl?.trim()) {
    ctx.fillStyle = palette.crimson;
    ctx.font = '15px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(`VIDEO: ${cleanPngText(videoReport.videoUrl).slice(0, 78)}`, 92, y);
    y += 28;
  }

  y += 14;

  // Final Result Grid (2 columns)
  const colLeftX = 92;
  const colRightX = 560;
  ctx.fillStyle = palette.inkMuted;
  ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('FINAL CORE', colLeftX, y);
  ctx.fillText('TRIFIX', colRightX, y);
  y += 52;

  ctx.fillStyle = palette.crimson;
  ctx.font = '700 42px Georgia, "Times New Roman", serif';
  ctx.fillText(cleanPngText(readout.finalCoreLabel), colLeftX, y);

  ctx.fillStyle = palette.ink;
  ctx.font = '700 36px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(cleanPngText(readout.trifixStemLabel), colRightX, y - 2);

  y += 34;
  ctx.fillStyle = palette.inkSecondary;
  ctx.font = '20px Georgia, "Times New Roman", serif';
  const coreSubLines = readout.finalCoreSubtitle
    ? wrapCanvasText(ctx, readout.finalCoreSubtitle, 430).slice(0, 2)
    : [];
  coreSubLines.forEach((line, idx) => ctx.fillText(line, colLeftX, y + idx * 26));

  const trifixSubLines = readout.trifixBreakdown
    ? wrapCanvasText(ctx, readout.trifixBreakdown, 430).slice(0, 2)
    : [];
  trifixSubLines.forEach((line, idx) => ctx.fillText(line, colRightX, y + idx * 26));

  const subRowLines = Math.max(coreSubLines.length, trifixSubLines.length);
  y += subRowLines > 0 ? subRowLines * 26 + 22 : 14;

  // Divider
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(92, y);
  ctx.lineTo(width - 92, y);
  ctx.stroke();
  y += 36;

  // Instinct Stacking & Report Status
  ctx.fillStyle = palette.inkMuted;
  ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('INSTINCT STACKING', colLeftX, y);
  ctx.fillText('RESULT STATUS', colRightX, y);
  y += 40;

  ctx.fillStyle = palette.ink;
  ctx.font = '600 28px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(cleanPngText(readout.instinctSummary), colLeftX, y);

  ctx.fillStyle = palette.crimson;
  ctx.font = '700 26px Georgia, "Times New Roman", serif';
  ctx.fillText(
    cleanPngText(videoReport?.visibilityLabel || readout.resultStatusLabel),
    colRightX,
    y,
  );
  y += 36;

  // Final Result Movement Lines (WoM & Fixation Steps)
  if (hasMovementSection) {
    const movLines = Math.max(
      readout.wingsOfMovementLines.slice(0, 3).length,
      hasSteps ? wrapCanvasText(ctx, cleanPngText(readout.fixationSteps), 380).slice(0, 2).length : 0,
    );
    const boxH = 62 + Math.max(1, movLines) * 30;
    ctx.fillStyle = palette.band;
    ctx.fillRect(92, y, width - 184, boxH);
    ctx.strokeStyle = palette.frameOuter;
    ctx.lineWidth = 1;
    ctx.strokeRect(92, y, width - 184, boxH);

    if (hasWom && hasSteps) {
      ctx.strokeStyle = palette.divider;
      ctx.beginPath();
      ctx.moveTo(552, y + 16);
      ctx.lineTo(552, y + boxH - 16);
      ctx.stroke();
    }

    if (hasWom) {
      ctx.fillStyle = palette.inkMuted;
      ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText('WINGS OF MOVEMENT (WoM)', 118, y + 32);

      ctx.fillStyle = palette.ink;
      ctx.font = '600 21px "IBM Plex Mono", ui-monospace, monospace';
      readout.wingsOfMovementLines.slice(0, 3).forEach((line, idx) => {
        ctx.fillText(cleanPngText(line), 118, y + 66 + idx * 29);
      });
    }

    if (hasSteps) {
      const stepsX = hasWom ? 580 : 118;
      ctx.fillStyle = palette.inkMuted;
      ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText('FIXATION STEPS', stepsX, y + 32);

      ctx.fillStyle = palette.crimson;
      ctx.font = '700 23px "IBM Plex Mono", ui-monospace, monospace';
      const stepLines = wrapCanvasText(ctx, cleanPngText(readout.fixationSteps), 380).slice(0, 2);
      stepLines.forEach((line, idx) => {
        ctx.fillText(line, stepsX, y + 66 + idx * 30);
      });
    }

    y += boxH + 28;
  }

  // Raw Observation Tallies (non-zero sections only)
  if (obsRows.length > 0 && obsTallies) {
    ctx.fillStyle = palette.crimson;
    ctx.fillRect(92, y, width - 184, 2);
    y += 28;

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(`OBSERVATION TALLIES (${obsTallies.totalCount})`, 92, y);
    y += 16;

    obsRows.forEach((cell, idx) => {
      const colX = idx % 2 === 0 ? 92 : 558;
      const rowY = y + Math.floor(idx / 2) * 44;
      ctx.fillStyle = palette.band;
      ctx.fillRect(colX, rowY, 430, 36);
      ctx.strokeStyle = palette.divider;
      ctx.strokeRect(colX, rowY, 430, 36);

      ctx.fillStyle = palette.inkMuted;
      ctx.font = '600 12px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(cell.label, colX + 10, rowY + 22);

      ctx.textAlign = 'right';
      ctx.fillStyle = palette.crimson;
      ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(cleanPngText(cell.value).slice(0, 28), colX + 418, rowY + 22);
      ctx.textAlign = 'left';
    });

    y += Math.ceil(obsRows.length / 2) * 44 + 24;
  }

  // Video Triad Clip Tallies (non-empty only)
  if (shownTallies.length > 0) {
    ctx.fillStyle = palette.inkMuted;
    ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(`CLIP TRIAD TALLIES (${shownTallies.length})`, 92, y);
    y += 16;

    shownTallies.forEach((item, idx) => {
      const colX = idx % 2 === 0 ? 92 : 558;
      const rowY = y + Math.floor(idx / 2) * 44;
      ctx.fillStyle = palette.card;
      ctx.fillRect(colX, rowY, 430, 36);
      ctx.strokeStyle = palette.divider;
      ctx.strokeRect(colX, rowY, 430, 36);

      ctx.fillStyle = palette.ink;
      ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
      const tagLabel = item.typeCode ? `${item.tag} (T${item.typeCode})` : item.tag;
      ctx.fillText(cleanPngText(tagLabel).slice(0, 32), colX + 12, rowY + 23);

      ctx.textAlign = 'right';
      ctx.fillStyle = palette.crimson;
      ctx.fillText(`×${item.totalCount}`, colX + 416, rowY + 23);
      ctx.textAlign = 'left';
    });

    y += Math.ceil(shownTallies.length / 2) * 44 + 24;
  }

  // Selected Triad Cues (only if selected)
  if (shownTraits.length > 0) {
    ctx.fillStyle = palette.inkMuted;
    ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(`TRIAD SELECTIONS (${readout.traits.length})`, 92, y);
    y += 14;

    ctx.strokeStyle = palette.frameInner;
    ctx.beginPath();
    ctx.moveTo(92, y);
    ctx.lineTo(width - 92, y);
    ctx.stroke();
    y += 30;

    shownTraits.forEach((chip, idx) => {
      const colX = idx % 2 === 0 ? 92 : 558;
      const rowY = y + Math.floor(idx / 2) * 76;

      ctx.fillStyle = palette.crimson;
      ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(`${chip.axisTitle.toUpperCase()} | TYPE ${chip.typeCode}`, colX, rowY);

      ctx.fillStyle = palette.ink;
      ctx.font = '19px Georgia, "Times New Roman", serif';
      const labelLines = wrapCanvasText(ctx, chip.label, 420).slice(0, 2);
      labelLines.forEach((l, li) => ctx.fillText(l, colX, rowY + 25 + li * 23));
    });

    y += Math.ceil(shownTraits.length / 2) * 76 + 18;
  }

  // Timestamped Clips (only if logged)
  if (shownClips.length > 0) {
    ctx.fillStyle = palette.crimson;
    ctx.fillRect(92, y, width - 184, 2);
    y += 28;

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(`TIMESTAMPED CLIPS (${videoReport?.clips?.length ?? shownClips.length})`, 92, y);
    y += 18;

    for (const clip of shownClips) {
      if (y + 92 > height - 135) break;
      ctx.strokeStyle = palette.divider;
      ctx.beginPath();
      ctx.moveTo(92, y);
      ctx.lineTo(width - 92, y);
      ctx.stroke();
      y += 24;

      ctx.fillStyle = palette.crimson;
      ctx.font = '700 16px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(`[${cleanPngText(clip.time)}]`, 92, y);

      ctx.fillStyle = palette.ink;
      ctx.font = '700 19px Georgia, "Times New Roman", serif';
      const behLines = wrapCanvasText(ctx, clip.behavior, width - 270).slice(0, 1);
      ctx.fillText(behLines[0] ?? cleanPngText(clip.behavior), 196, y);
      y += 24;

      if (clip.triadPoints.length > 0) {
        ctx.fillStyle = palette.inkMuted;
        ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillText(clip.triadPoints.slice(0, 5).join(' · '), 196, y);
        y += 20;
      }

      if (clip.comment?.trim()) {
        ctx.fillStyle = palette.inkSecondary;
        ctx.font = '16px Georgia, "Times New Roman", serif';
        const noteLines = wrapCanvasText(ctx, clip.comment.trim(), width - 290).slice(0, 2);
        for (const nl of noteLines) {
          ctx.fillText(nl, 196, y);
          y += 21;
        }
      }
      y += 8;
    }
  }

  // Minimal Footer Dateline
  ctx.strokeStyle = palette.divider;
  ctx.beginPath();
  ctx.moveTo(92, height - 110);
  ctx.lineTo(width - 92, height - 110);
  ctx.stroke();

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  ctx.fillStyle = palette.inkMuted;
  ctx.font = '15px "IBM Plex Mono", ui-monospace, monospace';
  if (videoReport?.videoTitle?.trim()) {
    ctx.fillText(cleanPngText(videoReport.videoTitle).slice(0, 44).toUpperCase(), 92, height - 80);
  }
  ctx.textAlign = 'right';
  ctx.fillText(dateLabel.toUpperCase(), width - 92, height - 80);
  ctx.textAlign = 'left';

  return canvas;
}

export function downloadToolSummaryPng(
  subject: string,
  readout: PlainLanguageReadout,
  options?: {
    theme?: ToolPaperTheme;
    videoReport?: ToolPngVideoSummary;
  },
): void {
  const canvas = renderToolSummaryCanvas(subject, readout, options);
  if (!canvas) return;

  const slug =
    (subject.trim() || 'summary')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'summary';

  const link = document.createElement('a');
  link.download = `enneagram-${slug}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

