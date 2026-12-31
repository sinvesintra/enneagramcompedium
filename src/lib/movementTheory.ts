import type { CoreType, WingType } from '../types/enneagram';

export type FixationStepCode = 'x' | 'y' | 'z';

export interface WomSelection {
  firstWing: WingType;
  secondWing: WingType;
}

export interface FixationStepSelection {
  start: FixationStepCode | '';
  end: FixationStepCode | '';
}

export type WomByFixMap = Partial<Record<CoreType, WomSelection>>;
export type FixationStepsByFixMap = Partial<Record<CoreType, FixationStepSelection>>;

// Canonical movement lines: [integration/growth destination, disintegration/stress destination]
export const MOVEMENT_LINES: Record<CoreType, readonly [CoreType, CoreType]> = {
  '1': ['7', '4'],
  '2': ['4', '8'],
  '3': ['6', '9'],
  '4': ['1', '2'],
  '5': ['8', '7'],
  '6': ['9', '3'],
  '7': ['5', '1'],
  '8': ['2', '5'],
  '9': ['3', '6'],
};

export const FIXATION_STEP_CODES: readonly FixationStepCode[] = ['x', 'y', 'z'];

export const FIXATION_STEP_META: Record<
  FixationStepCode,
  { code: FixationStepCode; core: CoreType; name: string; shortLabel: string; summary: string }
> = {
  x: {
    code: 'x',
    core: '9',
    name: 'Attaching',
    shortLabel: 'x (9 · Attaching)',
    summary: 'Starts out in the Attaching core of 9.',
  },
  y: {
    code: 'y',
    core: '3',
    name: 'Asserting',
    shortLabel: 'y (3 · Asserting)',
    summary: 'Moves through the Asserting core of 3.',
  },
  z: {
    code: 'z',
    core: '6',
    name: 'Reacting',
    shortLabel: 'z (6 · Reacting)',
    summary: 'Finishes in the Reacting core of 6 before cycling back to 9.',
  },
};

export const WOM_THEORY_SUMMARY =
  'Expands the lines of movement by identifying which wing orientation expresses at each destination point — without adding extra fixes or redefining the core.';

export const FIXATION_STEPS_THEORY_SUMMARY =
  'Tracks where each fixation can get stuck in the three-step cycle: Attaching (x · 9) → Asserting (y · 3) → Reacting (z · 6).';

const VALID_CORES = new Set<CoreType>(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
const VALID_STEPS = new Set<FixationStepCode>(['x', 'y', 'z']);

export function getValidWingsForPoint(type: CoreType): [CoreType, CoreType] {
  const n = Number.parseInt(type, 10);
  const prev = (n === 1 ? 9 : n - 1).toString() as CoreType;
  const next = (n === 9 ? 1 : n + 1).toString() as CoreType;
  return [prev, next];
}

function formatPointWithWing(point: CoreType, wing: WingType): string {
  return wing ? `${point}w${wing}` : point;
}

export interface OrderedFixSpec {
  fix: CoreType;
  wing: WingType;
}

/**
 * Parses an ordered list of fixes + wings from trifix (e.g. "973") and optional trifixWings (e.g. "9w8-7w8-3w4").
 */
export function getOrderedFixesFromEntry(trifix: string, trifixWings?: string): OrderedFixSpec[] {
  const wingMap = new Map<CoreType, WingType>();
  const ordered: CoreType[] = [];

  const trimmedWings = (trifixWings ?? '').trim();
  if (trimmedWings) {
    for (const part of trimmedWings.split(/[\s-]+/).filter(Boolean)) {
      const m = part.match(/^([1-9])(?:w([1-9]))?$/i);
      if (!m) continue;
      const fix = m[1] as CoreType;
      const wing = (m[2] ?? '') as WingType;
      if (!ordered.includes(fix)) ordered.push(fix);
      if (wing && getValidWingsForPoint(fix).includes(wing)) {
        wingMap.set(fix, wing);
      }
    }
  }

  for (const ch of (trifix ?? '').trim()) {
    if (VALID_CORES.has(ch as CoreType) && !ordered.includes(ch as CoreType)) {
      ordered.push(ch as CoreType);
    }
  }

  return ordered.slice(0, 3).map((fix) => ({
    fix,
    wing: wingMap.get(fix) ?? '',
  }));
}

export function buildWomLineForFix(
  fix: CoreType,
  fixWing: WingType,
  selection: WomSelection | undefined,
): string {
  if (!selection || (!selection.firstWing && !selection.secondWing)) return '';
  const [firstDest, secondDest] = MOVEMENT_LINES[fix];
  const validFirst = selection.firstWing && getValidWingsForPoint(firstDest).includes(selection.firstWing)
    ? selection.firstWing
    : '';
  const validSecond = selection.secondWing && getValidWingsForPoint(secondDest).includes(selection.secondWing)
    ? selection.secondWing
    : '';
  if (!validFirst && !validSecond) return '';
  return `${formatPointWithWing(fix, fixWing)} > ${formatPointWithWing(firstDest, validFirst)} > ${formatPointWithWing(secondDest, validSecond)}`;
}

export function buildWingsOfMovementString(
  fixes: OrderedFixSpec[],
  womByFix: WomByFixMap,
): string {
  return fixes
    .map(({ fix, wing }) => buildWomLineForFix(fix, wing, womByFix[fix]))
    .filter(Boolean)
    .join('\n');
}

export function parseWingsOfMovement(raw: string | null | undefined): WomByFixMap {
  const result: WomByFixMap = {};
  if (!raw) return result;
  const lines = raw
    .split(/\r?\n|;|,/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const parts = line
      .split(/\s*(?:>|→|->)\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length < 2) continue;

    const originMatch = parts[0].match(/^([1-9])(?:w([1-9]))?$/i);
    if (!originMatch) continue;
    const fix = originMatch[1] as CoreType;
    const [firstDest, secondDest] = MOVEMENT_LINES[fix];

    let firstWing: WingType = '';
    let secondWing: WingType = '';

    for (const destPart of parts.slice(1)) {
      const dm = destPart.match(/^([1-9])(?:w([1-9]))?$/i);
      if (!dm) continue;
      const destType = dm[1] as CoreType;
      const destWing = (dm[2] ?? '') as WingType;
      if (destType === firstDest && destWing && getValidWingsForPoint(firstDest).includes(destWing)) {
        firstWing = destWing;
      } else if (
        destType === secondDest &&
        destWing &&
        getValidWingsForPoint(secondDest).includes(destWing)
      ) {
        secondWing = destWing;
      }
    }

    if (firstWing || secondWing) {
      result[fix] = { firstWing, secondWing };
    }
  }
  return result;
}

export function formatWingsOfMovementLines(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3);
}

export function buildFixationStepsString(
  fixes: OrderedFixSpec[],
  stepsByFix: FixationStepsByFixMap,
): string {
  const tokens: string[] = [];
  for (const { fix } of fixes) {
    const sel = stepsByFix[fix];
    if (!sel) continue;
    const start = sel.start && VALID_STEPS.has(sel.start) ? sel.start : '';
    const end = sel.end && VALID_STEPS.has(sel.end) ? sel.end : '';
    if (start && end) {
      tokens.push(`${fix}: ${start}-${end}`);
    } else if (start) {
      tokens.push(`${fix}: ${start}`);
    } else if (end) {
      tokens.push(`${fix}: ${end}`);
    }
  }
  return tokens.join(' ');
}

export function parseFixationSteps(raw: string | null | undefined): FixationStepsByFixMap {
  const result: FixationStepsByFixMap = {};
  if (!raw) return result;
  const regex = /([1-9])\s*:\s*([xyz])(?:\s*[-–—]\s*([xyz]))?/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    const fix = match[1] as CoreType;
    const start = match[2].toLowerCase() as FixationStepCode;
    const end = (match[3]?.toLowerCase() ?? '') as FixationStepCode | '';
    result[fix] = { start, end };
  }
  return result;
}

export function formatFixationStepTokens(
  raw: string | null | undefined,
): Array<{ fix: CoreType; display: string; start: FixationStepCode; end: FixationStepCode | '' }> {
  if (!raw) return [];
  const items: Array<{
    fix: CoreType;
    display: string;
    start: FixationStepCode;
    end: FixationStepCode | '';
  }> = [];
  const regex = /([1-9])\s*:\s*([xyz])(?:\s*[-–—]\s*([xyz]))?/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    const fix = match[1] as CoreType;
    const start = match[2].toLowerCase() as FixationStepCode;
    const end = (match[3]?.toLowerCase() ?? '') as FixationStepCode | '';
    items.push({
      fix,
      display: end ? `${start}-${end}` : start,
      start,
      end,
    });
    if (items.length >= 3) break;
  }
  return items;
}

export function normalizeWingsOfMovement(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 3)
    .join('\n')
    .slice(0, 120);
}

export function normalizeFixationSteps(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, 64);
}
