import {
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
} from '../data/typingToolData';
import { CORE_META, formatCoreWing } from './validation';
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
  likelyCoreCode: CoreType | null;
  likelyCoreLabel: string;
  likelyCoreSubtitle: string;
  trifixCode: string | null;
  trifixStemLabel: string;
  trifixBreakdown: string;
  instinctSummary: string;
  confidenceLabel: string;
  confidenceNote: string;
  selectionsCount: number;
  maxSelections: number;
  progressPct: number;
  matchSentence: string;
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
}): PlainLanguageReadout {
  const {
    state,
    matchByType,
    exactCoreMatches,
    totalSelectionsCount,
    trifixDisplay,
    hasAnyInstinctSelection,
    compartmentalizedInstinct,
  } = args;

  const traits = extractSelectedTraits(state);
  const maxSelections = 12;
  const progressPct = Math.min(100, Math.round((totalSelectionsCount / maxSelections) * 100));

  // Best-scoring fallback if no exact single match is selected yet
  const rankedTypes = (Object.keys(matchByType) as CoreType[])
    .filter((t) => matchByType[t].total > 0)
    .sort((a, b) => {
      const diff = matchByType[b].matched - matchByType[a].matched;
      if (diff !== 0) return diff;
      return Number(a) - Number(b);
    });

  const bestCandidate: CoreType | null =
    state.core ||
    (exactCoreMatches.length === 1 ? exactCoreMatches[0] : null) ||
    (rankedTypes.length > 0 && matchByType[rankedTypes[0]].matched >= 2 ? rankedTypes[0] : null);

  let likelyCoreLabel = 'Not narrowed yet';
  let likelyCoreSubtitle = 'Pick 2 or 3 traits in Step 1 to see your strongest match.';

  if (state.core) {
    const formatted = formatCoreWing(state.core, state.wing);
    const meta = CORE_META[state.core];
    likelyCoreLabel = `Type ${formatted}`;
    likelyCoreSubtitle = `${meta.name} · ${meta.center} Center`;
  } else if (exactCoreMatches.length === 1) {
    const core = exactCoreMatches[0];
    const meta = CORE_META[core];
    likelyCoreLabel = `Type ${core} (best fit)`;
    likelyCoreSubtitle = `${meta.name} · ${meta.center} Center`;
  } else if (exactCoreMatches.length > 1) {
    likelyCoreLabel = `Types ${exactCoreMatches.slice(0, 3).join(', ')}`;
    likelyCoreSubtitle = `${exactCoreMatches.length} tied matches · pick another triad to narrow`;
  } else if (bestCandidate) {
    const score = matchByType[bestCandidate];
    likelyCoreLabel = `Leaning Type ${bestCandidate}`;
    likelyCoreSubtitle = `${CORE_META[bestCandidate].name} · ${score.matched} of ${score.total} traits align`;
  }

  const hasCustomTrifix =
    Boolean(state.core) ||
    Boolean(state.gutFix) ||
    Boolean(state.heartFix) ||
    Boolean(state.headFix);

  const builtCode = bestCandidate
    ? buildTrifixCode(bestCandidate, state.gutFix, state.heartFix, state.headFix)
    : null;

  let trifixStemLabel = 'Build in Step 2';
  let trifixBreakdown = 'Assign one core point from Gut, Heart, and Head.';

  if (hasCustomTrifix && trifixDisplay && trifixDisplay !== '—') {
    trifixStemLabel = trifixDisplay;
    const parts: string[] = [];
    if (state.gutFix) parts.push(`Gut ${state.gutFix}`);
    if (state.heartFix) parts.push(`Heart ${state.heartFix}`);
    if (state.headFix) parts.push(`Head ${state.headFix}`);
    trifixBreakdown = parts.length > 0 ? parts.join(' · ') : 'Combined three-center pattern';
  } else if (builtCode && builtCode.length === 3 && totalSelectionsCount >= 3) {
    trifixStemLabel = `${builtCode} (draft)`;
    trifixBreakdown = 'Auto-suggested from your triad cues; refine in Step 2.';
  }

  // Confidence band
  let confidenceLabel = 'Ready to begin';
  let confidenceNote = `${totalSelectionsCount} of ${maxSelections} triad cues picked`;

  if (totalSelectionsCount >= 6 || (state.core && totalSelectionsCount >= 4)) {
    confidenceLabel = exactCoreMatches.length === 1 || state.core ? 'High fit' : 'Strong signal';
  } else if (totalSelectionsCount >= 3) {
    confidenceLabel = 'Moderate fit';
  } else if (totalSelectionsCount >= 1) {
    confidenceLabel = 'Early signal';
  }

  if (totalSelectionsCount === 0) {
    confidenceNote = 'Start with 2 or 3 cues that feel unmistakable.';
  } else if (exactCoreMatches.length === 1) {
    confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · 1 exact match`;
  } else if (exactCoreMatches.length > 1) {
    confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · ${exactCoreMatches.length} close matches`;
  } else if (bestCandidate) {
    const score = matchByType[bestCandidate];
    confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · top ${score.matched}/${score.total}`;
  }

  // Instinct summary
  let instinctSummary = 'Not selected';
  if (state.instincts) {
    instinctSummary = `${state.instincts}${
      compartmentalizedInstinct ? ` (${compartmentalizedInstinct} blind)` : ''
    }`;
  } else if (hasAnyInstinctSelection) {
    const parts = INSTINCT_CODES.flatMap((code) => {
      const role = state.instinctRoles[code];
      return role ? [`${code.toUpperCase()}: ${INSTINCT_ROLE_LABEL[role]}`] : [];
    });
    if (parts.length > 0) instinctSummary = parts.join(' · ');
  }

  // Plain-language 1-sentence explanation of WHY the triads match
  let matchSentence =
    'Select a few behavioral patterns across the four groups to generate a plain-language match summary.';

  if (traits.length > 0) {
    const concisePhrases = traits.slice(0, 4).map((t) => {
      const cleanLabel = t.label.split(': ')[1] ?? t.label;
      return `${cleanLabel} (${t.axisTitle})`;
    });
    const subjectName = state.subject.trim() || 'This profile';
    if (state.core) {
      matchSentence = `${subjectName} points to Type ${formatCoreWing(
        state.core,
        state.wing,
      )} because of ${concisePhrases.join(', ')}.`;
    } else if (exactCoreMatches.length === 1) {
      matchSentence = `${subjectName} aligns cleanly with Type ${exactCoreMatches[0]} based on ${concisePhrases.join(
        ', ',
      )}.`;
    } else if (exactCoreMatches.length > 1) {
      matchSentence = `${subjectName} matches ${exactCoreMatches
        .map((c) => `Type ${c}`)
        .join(' and ')} on ${concisePhrases.join(', ')}; add one more group to break the tie.`;
    } else if (bestCandidate) {
      matchSentence = `${subjectName} leans toward Type ${bestCandidate} through ${concisePhrases.join(
        ', ',
      )}, though selections span more than one core pattern.`;
    } else {
      matchSentence = `Selected cues so far: ${concisePhrases.join(', ')}.`;
    }
  } else if (state.core) {
    const meta = CORE_META[state.core];
    matchSentence = `Manually set to Type ${formatCoreWing(state.core, state.wing)} (${meta.name}) in the ${meta.center} Center.`;
  }

  return {
    likelyCoreCode: bestCandidate,
    likelyCoreLabel,
    likelyCoreSubtitle,
    trifixCode: hasCustomTrifix && trifixDisplay !== '—' ? trifixDisplay : builtCode,
    trifixStemLabel,
    trifixBreakdown,
    instinctSummary,
    confidenceLabel,
    confidenceNote,
    selectionsCount: totalSelectionsCount,
    maxSelections,
    progressPct,
    matchSentence,
    traits,
  };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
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

export function downloadToolSummaryPng(
  subject: string,
  readout: PlainLanguageReadout,
): void {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm archival paper background
  ctx.fillStyle = '#FAF7F0';
  ctx.fillRect(0, 0, width, height);

  // Subtle top paper band
  ctx.fillStyle = '#F1ECE1';
  ctx.fillRect(48, 48, width - 96, 176);

  // Double archival hairline frame
  ctx.strokeStyle = '#5E5649';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.strokeStyle = '#A89F91';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, width - 124, height - 124);

  // Eyebrow
  ctx.fillStyle = '#7B2929';
  ctx.font = '600 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('THE ENNEAGRAM COMPENDIUM  ·  TYPING SUMMARY', 92, 114);

  // Subject / Headline
  const displayName = subject.trim() || 'Untitled Typing Study';
  ctx.fillStyle = '#1D1914';
  ctx.font = '700 54px Georgia, "Times New Roman", serif';
  const titleLines = wrapCanvasText(ctx, displayName, width - 184).slice(0, 2);
  let y = 178;
  for (const line of titleLines) {
    ctx.fillText(line, 92, y);
    y += 58;
  }

  // Crimson rule divider
  ctx.fillStyle = '#7B2929';
  ctx.fillRect(92, 246, width - 184, 3);

  // Primary Readout Grid (2 columns)
  const colLeftX = 92;
  const colRightX = 560;
  ctx.fillStyle = '#62594F';
  ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('LIKELY CORE', colLeftX, 304);
  ctx.fillText('TRIFIX STEM', colRightX, 304);

  ctx.fillStyle = '#7B2929';
  ctx.font = '700 44px Georgia, "Times New Roman", serif';
  ctx.fillText(readout.likelyCoreLabel, colLeftX, 358);

  ctx.fillStyle = '#1D1914';
  ctx.font = '700 38px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(readout.trifixStemLabel, colRightX, 356);

  ctx.fillStyle = '#443B31';
  ctx.font = '21px Georgia, "Times New Roman", serif';
  const coreSubLines = wrapCanvasText(ctx, readout.likelyCoreSubtitle, 430).slice(0, 2);
  coreSubLines.forEach((line, idx) => ctx.fillText(line, colLeftX, 396 + idx * 28));

  const trifixSubLines = wrapCanvasText(ctx, readout.trifixBreakdown, 430).slice(0, 2);
  trifixSubLines.forEach((line, idx) => ctx.fillText(line, colRightX, 396 + idx * 28));

  // Secondary divider
  ctx.strokeStyle = '#C9C0B1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(92, 466);
  ctx.lineTo(width - 92, 466);
  ctx.stroke();

  // Instincts & Confidence row
  ctx.fillStyle = '#62594F';
  ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('INSTINCT STACKING', colLeftX, 514);
  ctx.fillText('CONFIDENCE / SELECTIONS', colRightX, 514);

  ctx.fillStyle = '#1D1914';
  ctx.font = '600 28px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(readout.instinctSummary, colLeftX, 558);

  ctx.fillStyle = '#7B2929';
  ctx.font = '700 28px Georgia, "Times New Roman", serif';
  ctx.fillText(readout.confidenceLabel, colRightX, 558);

  ctx.fillStyle = '#62594F';
  ctx.font = '18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(readout.confidenceNote, colRightX, 592);

  // Match Rationale box
  ctx.fillStyle = '#F3EFE4';
  ctx.fillRect(92, 636, width - 184, 150);
  ctx.strokeStyle = '#817565';
  ctx.lineWidth = 1;
  ctx.strokeRect(92, 636, width - 184, 150);

  ctx.fillStyle = '#62594F';
  ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('WHY THESE TRIADS MATCH', 120, 674);

  ctx.fillStyle = '#1D1914';
  ctx.font = 'italic 24px Georgia, "Times New Roman", serif';
  const rationaleLines = wrapCanvasText(ctx, readout.matchSentence, width - 240).slice(0, 3);
  rationaleLines.forEach((line, idx) => {
    ctx.fillText(line, 120, 712 + idx * 32);
  });

  // Selected Triad Cues Index
  ctx.fillStyle = '#62594F';
  ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(
    `SELECTED TRIAD CUES (${readout.traits.length})`,
    92,
    846,
  );

  ctx.strokeStyle = '#817565';
  ctx.beginPath();
  ctx.moveTo(92, 862);
  ctx.lineTo(width - 92, 862);
  ctx.stroke();

  let traitY = 906;
  if (readout.traits.length === 0) {
    ctx.fillStyle = '#62594F';
    ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
    ctx.fillText('No individual triad cues selected yet.', 92, traitY);
  } else {
    const shown = readout.traits.slice(0, 8);
    shown.forEach((chip, idx) => {
      const colX = idx % 2 === 0 ? 92 : 558;
      const rowY = traitY + Math.floor(idx / 2) * 86;

      ctx.fillStyle = '#7B2929';
      ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(`${chip.axisTitle.toUpperCase()} · TYPE ${chip.typeCode}`, colX, rowY);

      ctx.fillStyle = '#1D1914';
      ctx.font = '21px Georgia, "Times New Roman", serif';
      const labelLines = wrapCanvasText(ctx, chip.label, 420).slice(0, 2);
      labelLines.forEach((l, li) => ctx.fillText(l, colX, rowY + 28 + li * 25));
    });
  }

  // Footer dateline
  ctx.strokeStyle = '#C9C0B1';
  ctx.beginPath();
  ctx.moveTo(92, height - 122);
  ctx.lineTo(width - 92, height - 122);
  ctx.stroke();

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  ctx.fillStyle = '#62594F';
  ctx.font = '16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('GENERATED IN GUIDED TYPING MODE', 92, height - 86);
  ctx.textAlign = 'right';
  ctx.fillText(dateLabel.toUpperCase(), width - 92, height - 86);
  ctx.textAlign = 'left';

  const slug = (subject.trim() || 'summary')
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
