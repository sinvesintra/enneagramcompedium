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
  likelyCoreCode: CoreType | null;
  likelyCoreLabel: string;
  likelyCoreSubtitle: string;
  trifixCode: string | null;
  trifixStemLabel: string;
  trifixBreakdown: string;
  instinctSummary: string;
  wingsOfMovementLines: string[];
  fixationSteps: string;
  confidenceLabel: string;
  confidenceNote: string;
  selectionsCount: number;
  maxSelections: number;
  progressPct: number;
  matchSentence: string;
  isCoreLocked?: boolean;
  hasCoreMismatch?: boolean;
  cueSuggestedTrifix?: string | null;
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
    matchByType,
    exactCoreMatches,
    totalSelectionsCount,
    trifixDisplay,
    hasAnyInstinctSelection,
    compartmentalizedInstinct,
    wingsOfMovementLines = [],
    fixationSteps = '',
  } = args;

  const traits = extractSelectedTraits(state);
  const maxSelections = 12;
  const progressPct = Math.min(100, Math.round((totalSelectionsCount / maxSelections) * 100));

  const formatCueForMatch = (t: SelectedTraitChip): string => {
    if (t.kind === 'center') return `Type ${t.typeCode} (Centers)`;
    const optLabel = t.label.split(': ')[1] ?? t.label;
    return `${optLabel} (${t.axisTitle})`;
  };

  const formatCueWithType = (t: SelectedTraitChip): string => {
    if (t.kind === 'center') return `Type ${t.typeCode} (Centers)`;
    const optLabel = t.label.split(': ')[1] ?? t.label;
    return `${optLabel} (${t.axisTitle} → ${t.typeCode})`;
  };

  // Group exact matches by center so cross-center matches (e.g. 2, 7, 9) are never called "tied"
  const exactByCenter: Record<CenterId, CoreType[]> = {
    heart: [],
    head: [],
    gut: [],
  };
  for (const t of exactCoreMatches) {
    exactByCenter[CENTER_ID_FROM_NAME[getCenterForType(t)]].push(t);
  }
  const activeExactCenters = CENTER_ORDER.filter((c) => exactByCenter[c].length > 0);
  const hasSameCenterTie = activeExactCenters.some((c) => exactByCenter[c].length > 1);
  const crossCenterExactSummary = activeExactCenters
    .map((c) => `${CENTER_LABEL_BY_ID[c]} ${exactByCenter[c].join('/')}`)
    .join(' · ');

  // Detect cue-suggested trifix when each active center points to a single exact type
  const activeCenterWinners: Partial<Record<CenterId, CoreType>> = {};
  for (const c of CENTER_ORDER) {
    if (exactByCenter[c].length === 1) {
      activeCenterWinners[c] = exactByCenter[c][0];
    }
  }
  const includeTrifix = state.includeTrifix !== false;
  const activeOrder = resolveTrifixOrder(state.core, state.trifixOrder);
  const cueSuggestedTrifix =
    includeTrifix && activeCenterWinners.heart && activeCenterWinners.head && activeCenterWinners.gut
      ? activeOrder.map((c) => activeCenterWinners[c]).join('-')
      : null;

  // Check manual trifix alignment against unambiguous per-center cue winners
  const trifixMismatches: string[] = [];
  if (includeTrifix) {
    const manualFixByCenter: Record<CenterId, CoreType | ''> = {
      heart: state.heartFix,
      head: state.headFix,
      gut: state.gutFix,
    };
    for (const c of activeOrder) {
      const winner = activeCenterWinners[c];
      const manual = manualFixByCenter[c];
      if (winner && manual && winner !== manual) {
        trifixMismatches.push(`${CENTER_LABEL_BY_ID[c]} cues → ${winner} (set ${manual})`);
      }
    }
  }

  // Best-scoring fallback if no exact single match is selected yet
  const rankedTypes = (Object.keys(matchByType) as CoreType[])
    .filter((t) => matchByType[t].total > 0)
    .sort((a, b) => {
      const diff = matchByType[b].matched - matchByType[a].matched;
      if (diff !== 0) return diff;
      return Number(a) - Number(b);
    });

  const isCoreLocked = Boolean(state.core);
  const coreCenterId = state.core ? CENTER_ID_FROM_NAME[CORE_META[state.core].center] : null;
  const coreScore = state.core ? matchByType[state.core] : null;
  const coreMatchingTraits = state.core ? traits.filter((t) => t.typeCode === state.core) : [];
  const coreConflictingTraits =
    state.core && coreCenterId
      ? traits.filter((t) => t.center === coreCenterId && t.typeCode !== state.core)
      : [];
  const hasCoreMismatch = Boolean(
    state.core && coreScore && coreScore.total > 0 && coreScore.matched < coreScore.total,
  );

  // Best-scoring type(s) inside the locked core's center (for accurate mismatch reporting)
  const coreCenterTopSummary = (() => {
    if (!coreCenterId || !coreScore || coreScore.total === 0) return '';
    const typesInCenter = (Object.keys(matchByType) as CoreType[]).filter(
      (t) => CENTER_ID_FROM_NAME[getCenterForType(t)] === coreCenterId && matchByType[t].matched > 0,
    );
    if (typesInCenter.length === 0) return '';
    const maxMatched = Math.max(...typesInCenter.map((t) => matchByType[t].matched));
    const winners = typesInCenter.filter((t) => matchByType[t].matched === maxMatched);
    return winners.map((t) => `Type ${t}`).join(' / ');
  })();

  const bestCandidate: CoreType | null =
    state.core ||
    (exactCoreMatches.length === 1 ? exactCoreMatches[0] : null) ||
    (rankedTypes.length > 0 && matchByType[rankedTypes[0]].matched >= 2 ? rankedTypes[0] : null);

  let likelyCoreLabel = 'Not narrowed yet';
  let likelyCoreSubtitle = 'Pick 2 or 3 triad cues in Triads to see your strongest match.';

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
  } else if (exactCoreMatches.length > 1 && !hasSameCenterTie) {
    likelyCoreLabel = `Pick core (${exactCoreMatches.join(' / ')})`;
    likelyCoreSubtitle = `${crossCenterExactSummary} · 1 match per center`;
  } else if (exactCoreMatches.length > 1) {
    likelyCoreLabel = `Types ${exactCoreMatches.slice(0, 3).join(', ')}`;
    likelyCoreSubtitle = `${exactCoreMatches.length} tied matches · add a cue to break the tie`;
  } else if (bestCandidate) {
    const score = matchByType[bestCandidate];
    likelyCoreLabel = `Leaning Type ${bestCandidate}`;
    likelyCoreSubtitle = `${CORE_META[bestCandidate].name} · ${score.matched} of ${score.total} traits align`;
  }

  const hasCustomTrifix =
    includeTrifix &&
    (Boolean(state.core) ||
      Boolean(state.gutFix) ||
      Boolean(state.heartFix) ||
      Boolean(state.headFix));

  const builtCode =
    includeTrifix && bestCandidate
      ? buildTrifixCode(
          bestCandidate,
          state.gutFix,
          state.heartFix,
          state.headFix,
          state.trifixOrder,
        )
      : null;

  let trifixStemLabel = includeTrifix ? 'Build in Core & Trifix' : 'Core only';
  let trifixBreakdown = includeTrifix
    ? 'Assign one core point from Gut, Heart, and Head.'
    : 'Core-only profile (no trifix assigned).';

  if (!includeTrifix) {
    trifixStemLabel = 'Core only';
    trifixBreakdown = 'Core-only profile (no trifix assigned).';
  } else if (hasCustomTrifix && trifixDisplay && trifixDisplay !== '—') {
    trifixStemLabel = trifixDisplay;
    const labelByCenter: Record<'heart' | 'head' | 'gut', string> = {
      heart: state.heartFix ? `Heart ${formatCoreWing(state.heartFix, state.heartWing)}` : '',
      head: state.headFix ? `Head ${formatCoreWing(state.headFix, state.headWing)}` : '',
      gut: state.gutFix ? `Gut ${formatCoreWing(state.gutFix, state.gutWing)}` : '',
    };
    const parts = activeOrder.map((c) => labelByCenter[c]).filter(Boolean);
    trifixBreakdown = parts.length > 0 ? parts.join(' · ') : 'Combined three-center trifix';
  } else if (builtCode && builtCode.length === 3 && totalSelectionsCount >= 3) {
    trifixStemLabel = `${builtCode} (draft)`;
    trifixBreakdown = 'Auto-suggested from your triad cues; refine in Core & Trifix.';
  }

  // Confidence band — grounded in actual cue agreement, never blindly "High fit"
  let confidenceLabel = 'Ready to begin';
  let confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues chosen`;

  if (state.core && coreScore) {
    const coreCenterName = CORE_META[state.core].center;
    if (coreScore.total === 0) {
      confidenceLabel = 'Manual core';
      confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · no ${coreCenterName} cues yet`;
    } else if (coreScore.matched === coreScore.total) {
      confidenceLabel = coreScore.total >= 3 ? 'High fit' : 'Aligned';
      confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · ${coreScore.matched}/${coreScore.total} ${coreCenterName} match`;
    } else if (coreScore.matched > 0) {
      confidenceLabel = 'Partial match';
      confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · ${coreScore.matched}/${coreScore.total} ${coreCenterName} match`;
    } else {
      confidenceLabel = 'Cue mismatch';
      confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · 0/${coreScore.total} ${coreCenterName} match`;
    }
  } else if (totalSelectionsCount === 0) {
    confidenceNote = 'Start with 2 or 3 triad cues that stand out.';
  } else if (exactCoreMatches.length === 1) {
    const matched = matchByType[exactCoreMatches[0]];
    confidenceLabel = matched.total >= 3 ? 'High fit' : 'Aligned';
    confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · 1 exact match (${matched.matched}/${matched.total})`;
  } else if (exactCoreMatches.length > 1 && !hasSameCenterTie) {
    confidenceLabel = totalSelectionsCount >= 6 ? 'Clear trifix cues' : 'Center matches';
    confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · ${crossCenterExactSummary}`;
  } else if (exactCoreMatches.length > 1) {
    confidenceLabel = 'Tied cues';
    confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · ${exactCoreMatches.length} tied matches`;
  } else if (bestCandidate) {
    const score = matchByType[bestCandidate];
    confidenceLabel = totalSelectionsCount >= 6 ? 'Mixed signal' : 'Early signal';
    confidenceNote = `${totalSelectionsCount} of ${maxSelections} cues · top ${score.matched}/${score.total}`;
  } else {
    confidenceLabel = totalSelectionsCount >= 3 ? 'Moderate fit' : 'Early signal';
  }

  // Instinct summary
  let instinctSummary = 'Not selected';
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

  // Plain-language explanation strictly derived from actual matching vs non-matching cues
  let matchSentence = 'Select a few triad cues to generate an alignment summary.';
  const subjectName = state.subject.trim() || 'This profile';

  if (state.core && coreScore) {
    const formatted = formatCoreWing(state.core, state.wing);
    const meta = CORE_META[state.core];
    if (coreScore.total === 0) {
      if (crossCenterExactSummary) {
        matchSentence = `Locked to Type ${formatted} manually (no ${meta.center} cues yet). Other center cues: ${crossCenterExactSummary}.`;
      } else {
        matchSentence = `Locked Type ${formatted} (${meta.name}) in the ${meta.center} Center. Add ${meta.center} triad cues to verify fit.`;
      }
    } else if (coreScore.matched === coreScore.total) {
      const matchedList = coreMatchingTraits.map(formatCueForMatch).join(', ');
      matchSentence = `${subjectName} matches locked Type ${formatted} (${coreScore.matched}/${coreScore.total} ${meta.center} cues: ${matchedList}).`;
      if (trifixMismatches.length > 0) {
        matchSentence += ` Note: ${trifixMismatches.join('; ')}.`;
      }
    } else if (coreScore.matched > 0) {
      const matchedList = coreMatchingTraits.map(formatCueForMatch).join(', ');
      const conflictList = coreConflictingTraits.map(formatCueWithType).join(', ');
      matchSentence = `Locked Type ${formatted} matches ${coreScore.matched}/${coreScore.total} ${meta.center} cues (${matchedList}), but conflicts with ${conflictList}.`;
    } else {
      const conflictList = coreConflictingTraits.map(formatCueWithType).join(', ');
      const pointingTo = coreCenterTopSummary ? `point to ${coreCenterTopSummary}` : 'do not match it';
      matchSentence = `Cue mismatch: locked Type ${formatted} matches 0/${coreScore.total} ${meta.center} cues. Selected ${meta.center} cues ${pointingTo}: ${conflictList}.`;
    }
  } else if (traits.length > 0) {
    if (exactCoreMatches.length === 1) {
      const core = exactCoreMatches[0];
      const matchedList = traits
        .filter((t) => t.typeCode === core)
        .map(formatCueForMatch)
        .join(', ');
      const score = matchByType[core];
      matchSentence = `${subjectName} aligns cleanly with Type ${core} (${score.matched}/${score.total} ${CORE_META[core].center} cues: ${matchedList}).`;
    } else if (exactCoreMatches.length > 1 && !hasSameCenterTie) {
      matchSentence = `${subjectName}'s triad cues resolve cleanly across centers: ${crossCenterExactSummary}. Select a core type to lock it.`;
    } else if (exactCoreMatches.length > 1) {
      matchSentence = `Tied center matches (${crossCenterExactSummary}). Add another triad cue in the tied center to break the tie.`;
    } else if (bestCandidate) {
      const supporting = traits.filter((t) => t.typeCode === bestCandidate).map(formatCueForMatch);
      const score = matchByType[bestCandidate];
      matchSentence =
        supporting.length > 0
          ? `${subjectName} leans toward Type ${bestCandidate} (${score.matched}/${score.total} ${CORE_META[bestCandidate].center} cues: ${supporting.join(', ')}), with mixed signals in other cues.`
          : `Selected cues span multiple types: ${traits.slice(0, 4).map(formatCueWithType).join(', ')}.`;
    } else {
      matchSentence = `Selected cues so far: ${traits.slice(0, 4).map(formatCueWithType).join(', ')}.`;
    }
  }

  return {
    likelyCoreCode: bestCandidate,
    likelyCoreLabel,
    likelyCoreSubtitle,
    trifixCode: hasCustomTrifix && trifixDisplay !== '—' ? trifixDisplay : builtCode,
    trifixStemLabel,
    trifixBreakdown,
    instinctSummary,
    wingsOfMovementLines,
    fixationSteps,
    confidenceLabel,
    confidenceNote,
    selectionsCount: totalSelectionsCount,
    maxSelections,
    progressPct,
    matchSentence,
    isCoreLocked,
    hasCoreMismatch,
    cueSuggestedTrifix:
      cueSuggestedTrifix &&
      trifixMismatches.length > 0
        ? cueSuggestedTrifix
        : null,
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

export type ToolPaperTheme = 'light' | 'sepia' | 'dark';

export interface ToolPngVideoSummary {
  videoTitle?: string;
  videoUrl?: string;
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
  const hasObsTallies = Boolean(obsTallies && obsTallies.totalCount > 0);
  const shownTallies = (videoReport?.tallies ?? []).slice(0, 6);
  const shownClips = (videoReport?.clips ?? []).slice(0, 4);
  const hasVideoClipsOrTriads = shownTallies.length > 0 || shownClips.length > 0;
  const hasVideoSection = hasVideoClipsOrTriads;
  const hasMovementSection =
    readout.wingsOfMovementLines.length > 0 || Boolean(readout.fixationSteps.trim());
  const movementShift = hasMovementSection ? 168 : 0;

  const width = 1080;
  const height = hasVideoClipsOrTriads
    ? 1780 + movementShift + (hasObsTallies ? 132 : 0)
    : 1350 + (hasObsTallies && hasMovementSection ? 168 : 0);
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
  ctx.fillRect(48, 48, width - 96, 176);

  // Double archival hairline frame
  ctx.strokeStyle = palette.frameOuter;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, width - 124, height - 124);

  // Eyebrow
  ctx.fillStyle = palette.crimson;
  ctx.font = '600 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(
    hasVideoSection
      ? 'THE ENNEAGRAM COMPENDIUM  ·  VIDEO & TYPING SHEET'
      : 'THE ENNEAGRAM COMPENDIUM  ·  TYPING SUMMARY',
    92,
    114,
  );

  // Subject / Headline
  const displayName = subject.trim() || 'Untitled Typing Study';
  ctx.fillStyle = palette.ink;
  ctx.font = '700 54px Georgia, "Times New Roman", serif';
  const titleLines = wrapCanvasText(ctx, displayName, width - 184).slice(0, 2);
  let y = 178;
  for (const line of titleLines) {
    ctx.fillText(line, 92, y);
    y += 58;
  }

  // Crimson rule divider
  ctx.fillStyle = palette.crimson;
  ctx.fillRect(92, 246, width - 184, 3);

  // Primary Readout Grid (2 columns)
  const colLeftX = 92;
  const colRightX = 560;
  ctx.fillStyle = palette.inkMuted;
  ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('LIKELY CORE', colLeftX, 304);
  ctx.fillText('TRIFIX STEM', colRightX, 304);

  ctx.fillStyle = palette.crimson;
  ctx.font = '700 44px Georgia, "Times New Roman", serif';
  ctx.fillText(readout.likelyCoreLabel, colLeftX, 358);

  ctx.fillStyle = palette.ink;
  ctx.font = '700 38px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(readout.trifixStemLabel, colRightX, 356);

  ctx.fillStyle = palette.inkSecondary;
  ctx.font = '21px Georgia, "Times New Roman", serif';
  const coreSubLines = wrapCanvasText(ctx, readout.likelyCoreSubtitle, 430).slice(0, 2);
  coreSubLines.forEach((line, idx) => ctx.fillText(line, colLeftX, 396 + idx * 28));

  const trifixSubLines = wrapCanvasText(ctx, readout.trifixBreakdown, 430).slice(0, 2);
  trifixSubLines.forEach((line, idx) => ctx.fillText(line, colRightX, 396 + idx * 28));

  // Secondary divider
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(92, 466);
  ctx.lineTo(width - 92, 466);
  ctx.stroke();

  // Instincts & Confidence row
  ctx.fillStyle = palette.inkMuted;
  ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('INSTINCT STACKING', colLeftX, 514);
  ctx.fillText('CONFIDENCE / SELECTIONS', colRightX, 514);

  ctx.fillStyle = palette.ink;
  ctx.font = '600 28px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(readout.instinctSummary, colLeftX, 558);

  ctx.fillStyle = palette.crimson;
  ctx.font = '700 28px Georgia, "Times New Roman", serif';
  ctx.fillText(readout.confidenceLabel, colRightX, 558);

  ctx.fillStyle = palette.inkMuted;
  ctx.font = '18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(readout.confidenceNote, colRightX, 592);

  // Match Rationale box
  ctx.fillStyle = palette.card;
  ctx.fillRect(92, 636, width - 184, 150);
  ctx.strokeStyle = palette.frameOuter;
  ctx.lineWidth = 1;
  ctx.strokeRect(92, 636, width - 184, 150);

  ctx.fillStyle = palette.inkMuted;
  ctx.font = '600 15px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('WHY THESE TRIADS MATCH', 120, 674);

  ctx.fillStyle = palette.ink;
  ctx.font = 'italic 24px Georgia, "Times New Roman", serif';
  const rationaleLines = wrapCanvasText(ctx, readout.matchSentence, width - 240).slice(0, 3);
  rationaleLines.forEach((line, idx) => {
    ctx.fillText(line, 120, 712 + idx * 32);
  });

  if (hasMovementSection) {
    const my = 812;
    ctx.fillStyle = palette.band;
    ctx.fillRect(92, my, width - 184, 142);
    ctx.strokeStyle = palette.frameOuter;
    ctx.lineWidth = 1;
    ctx.strokeRect(92, my, width - 184, 142);

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText('WINGS OF MOVEMENT (WoM)', 120, my + 32);
    ctx.fillText('FIXATION STEPS', 580, my + 32);

    ctx.strokeStyle = palette.divider;
    ctx.beginPath();
    ctx.moveTo(552, my + 18);
    ctx.lineTo(552, my + 124);
    ctx.stroke();

    ctx.fillStyle = palette.ink;
    ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
    if (readout.wingsOfMovementLines.length > 0) {
      readout.wingsOfMovementLines.slice(0, 3).forEach((line, idx) => {
        ctx.fillText(line, 120, my + 66 + idx * 29);
      });
    } else {
      ctx.fillStyle = palette.inkMuted;
      ctx.font = 'italic 20px Georgia, "Times New Roman", serif';
      ctx.fillText('—', 120, my + 70);
    }

    ctx.fillStyle = palette.crimson;
    ctx.font = '700 24px "IBM Plex Mono", ui-monospace, monospace';
    const stepDisplay = readout.fixationSteps.trim() || '—';
    const stepLines = wrapCanvasText(ctx, stepDisplay, 380).slice(0, 2);
    stepLines.forEach((line, idx) => {
      ctx.fillText(line, 580, my + 68 + idx * 32);
    });

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '14px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText('x = 9 Attaching · y = 3 Asserting · z = 6 Reacting', 580, my + 124);
  }

  // Selected Triad Cues Index
  ctx.fillStyle = palette.inkMuted;
  ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(`SELECTED TRIAD CUES (${readout.traits.length})`, 92, 846 + movementShift);

  ctx.strokeStyle = palette.frameInner;
  ctx.beginPath();
  ctx.moveTo(92, 862 + movementShift);
  ctx.lineTo(width - 92, 862 + movementShift);
  ctx.stroke();

  const traitY = 906 + movementShift;
  if (readout.traits.length === 0) {
    ctx.fillStyle = palette.inkMuted;
    ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
    ctx.fillText('No individual triad cues selected yet.', 92, traitY);
  } else {
    const shown = readout.traits.slice(0, hasVideoSection ? 6 : hasObsTallies ? 4 : 8);
    shown.forEach((chip, idx) => {
      const colX = idx % 2 === 0 ? 92 : 558;
      const rowY = traitY + Math.floor(idx / 2) * 84;

      ctx.fillStyle = palette.crimson;
      ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(`${chip.axisTitle.toUpperCase()} · TYPE ${chip.typeCode}`, colX, rowY);

      ctx.fillStyle = palette.ink;
      ctx.font = '21px Georgia, "Times New Roman", serif';
      const labelLines = wrapCanvasText(ctx, chip.label, 420).slice(0, 2);
      labelLines.forEach((l, li) => ctx.fillText(l, colX, rowY + 28 + li * 25));
    });
  }

  // Video Studio Frequency Tally & Timestamped Contact Sheet
  if (hasVideoSection) {
    let vy = 1170 + movementShift;
    ctx.fillStyle = palette.crimson;
    ctx.fillRect(92, vy, width - 184, 2);
    vy += 34;

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText('VIDEO SESSION TALLY & LOGGED CLIPS', 92, vy);
    if (videoReport?.videoTitle?.trim()) {
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.inkSecondary;
      ctx.fillText(videoReport.videoTitle.trim().slice(0, 44).toUpperCase(), width - 92, vy);
      ctx.textAlign = 'left';
    }
    vy += 26;

    if (hasObsTallies && obsTallies) {
      const obsCells: Array<{ label: string; value: string }> = [
        {
          label: 'INSTINCTS',
          value:
            obsTallies.instincts.length > 0
              ? obsTallies.instincts
                  .slice(0, 3)
                  .map((i) => `${i.label} ×${i.count}`)
                  .join(' · ')
              : '0',
        },
        {
          label: 'STACKING',
          value:
            obsTallies.instinctStacking.length > 0
              ? obsTallies.instinctStacking
                  .slice(0, 2)
                  .map((i) => `${i.label} ×${i.count}`)
                  .join(' · ')
              : '0',
        },
        {
          label: 'WoM',
          value:
            obsTallies.wom.length > 0
              ? obsTallies.wom
                  .slice(0, 2)
                  .map((i) => `${i.detail || i.label} ×${i.count}`)
                  .join(' · ')
              : '0',
        },
        {
          label: 'STEPS',
          value:
            obsTallies.fixationSteps.length > 0
              ? obsTallies.fixationSteps
                  .slice(0, 2)
                  .map((i) => `${i.detail || i.label} ×${i.count}`)
                  .join(' · ')
              : '0',
        },
      ];

      ctx.fillStyle = palette.inkMuted;
      ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(`OBSERVATION TALLIES (${obsTallies.totalCount})`, 92, vy);
      vy += 12;

      obsCells.forEach((cell, idx) => {
        const colX = idx % 2 === 0 ? 92 : 558;
        const rowY = vy + Math.floor(idx / 2) * 42;
        ctx.fillStyle = palette.band;
        ctx.fillRect(colX, rowY, 430, 34);
        ctx.strokeStyle = palette.divider;
        ctx.strokeRect(colX, rowY, 430, 34);

        ctx.fillStyle = palette.inkMuted;
        ctx.font = '600 12px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillText(cell.label, colX + 10, rowY + 21);

        ctx.textAlign = 'right';
        ctx.fillStyle = cell.value === '0' ? palette.inkMuted : palette.crimson;
        ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillText(cell.value.slice(0, 28), colX + 418, rowY + 21);
        ctx.textAlign = 'left';
      });
      vy += 100;
    }

    if (shownTallies.length > 0) {
      shownTallies.forEach((item, idx) => {
        const colX = idx % 2 === 0 ? 92 : 558;
        const rowY = vy + Math.floor(idx / 2) * 44;
        ctx.fillStyle = palette.card;
        ctx.fillRect(colX, rowY, 430, 34);
        ctx.strokeStyle = palette.divider;
        ctx.strokeRect(colX, rowY, 430, 34);

        ctx.fillStyle = palette.ink;
        ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
        const tagLabel = item.typeCode ? `${item.tag} (T${item.typeCode})` : item.tag;
        ctx.fillText(tagLabel.slice(0, 32), colX + 12, rowY + 22);

        ctx.textAlign = 'right';
        ctx.fillStyle = palette.crimson;
        ctx.fillText(`×${item.totalCount}`, colX + 416, rowY + 22);
        ctx.textAlign = 'left';
      });
      vy += Math.ceil(shownTallies.length / 2) * 44 + 16;
    }

    for (const clip of shownClips) {
      ctx.strokeStyle = palette.divider;
      ctx.beginPath();
      ctx.moveTo(92, vy);
      ctx.lineTo(width - 92, vy);
      ctx.stroke();
      vy += 24;

      ctx.fillStyle = palette.crimson;
      ctx.font = '700 17px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(`[${clip.time}]`, 92, vy);

      ctx.fillStyle = palette.ink;
      ctx.font = '700 20px Georgia, "Times New Roman", serif';
      const behLines = wrapCanvasText(ctx, clip.behavior, width - 270).slice(0, 1);
      ctx.fillText(behLines[0] ?? clip.behavior, 196, vy);
      vy += 24;

      if (clip.triadPoints.length > 0) {
        ctx.fillStyle = palette.inkMuted;
        ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillText(clip.triadPoints.slice(0, 5).join(' · '), 196, vy);
        vy += 20;
      }

      if (clip.comment?.trim()) {
        ctx.fillStyle = palette.inkSecondary;
        ctx.font = '17px Georgia, "Times New Roman", serif';
        const noteLines = wrapCanvasText(ctx, clip.comment.trim(), width - 290).slice(0, 2);
        for (const nl of noteLines) {
          ctx.fillText(nl, 196, vy);
          vy += 22;
        }
      }
      vy += 8;
    }
  } else if (hasObsTallies && obsTallies) {
    // Compact Observation Tallies block inside the 1080x1350 summary card
    let oy = height - 262;
    ctx.fillStyle = palette.crimson;
    ctx.fillRect(92, oy, width - 184, 2);
    oy += 26;

    ctx.fillStyle = palette.inkMuted;
    ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(`OBSERVATION TALLIES (${obsTallies.totalCount})`, 92, oy);
    oy += 14;

    const obsCells: Array<{ label: string; value: string }> = [
      {
        label: 'INSTINCTS',
        value:
          obsTallies.instincts.length > 0
            ? obsTallies.instincts
                .slice(0, 3)
                .map((i) => `${i.label} ×${i.count}`)
                .join(' · ')
            : '0',
      },
      {
        label: 'STACKING',
        value:
          obsTallies.instinctStacking.length > 0
            ? obsTallies.instinctStacking
                .slice(0, 2)
                .map((i) => `${i.label} ×${i.count}`)
                .join(' · ')
            : '0',
      },
      {
        label: 'WoM',
        value:
          obsTallies.wom.length > 0
            ? obsTallies.wom
                .slice(0, 2)
                .map((i) => `${i.detail || i.label} ×${i.count}`)
                .join(' · ')
            : '0',
      },
      {
        label: 'STEPS',
        value:
          obsTallies.fixationSteps.length > 0
            ? obsTallies.fixationSteps
                .slice(0, 2)
                .map((i) => `${i.detail || i.label} ×${i.count}`)
                .join(' · ')
            : '0',
      },
    ];

    obsCells.forEach((cell, idx) => {
      const colX = idx % 2 === 0 ? 92 : 558;
      const rowY = oy + Math.floor(idx / 2) * 42;
      ctx.fillStyle = palette.band;
      ctx.fillRect(colX, rowY, 430, 34);
      ctx.strokeStyle = palette.divider;
      ctx.strokeRect(colX, rowY, 430, 34);

      ctx.fillStyle = palette.inkMuted;
      ctx.font = '600 12px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(cell.label, colX + 10, rowY + 21);

      ctx.textAlign = 'right';
      ctx.fillStyle = cell.value === '0' ? palette.inkMuted : palette.crimson;
      ctx.font = '600 14px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(cell.value.slice(0, 28), colX + 418, rowY + 21);
      ctx.textAlign = 'left';
    });
  }

  // Footer dateline
  ctx.strokeStyle = palette.divider;
  ctx.beginPath();
  ctx.moveTo(92, height - 122);
  ctx.lineTo(width - 92, height - 122);
  ctx.stroke();

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  ctx.fillStyle = palette.inkMuted;
  ctx.font = '16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(
    hasVideoSection ? 'VIDEO STUDIO DOSSIER SHEET' : 'GENERATED IN TYPING WORKBENCH',
    92,
    height - 86,
  );
  ctx.textAlign = 'right';
  ctx.fillText(dateLabel.toUpperCase(), width - 92, height - 86);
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
