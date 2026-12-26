import * as THREE from 'three';
import type { CoreType } from '../types/enneagram';
import type { ExhibitionThemeMode } from './geometry3d';

export type DimensionTriadMode =
  | 'off'
  | 'harmonic'
  | 'object-relations'
  | 'hornevian'
  | 'centers-of-intelligence';

export type DimensionSubgroupSelection = 'all' | number;

export interface DimensionTriadGroup {
  label: string;
  types: readonly CoreType[];
  colorKey: 'a' | 'b' | 'c';
}

export interface DimensionTriadModeSpec {
  id: DimensionTriadMode;
  label: string;
  groups: readonly DimensionTriadGroup[];
}

export interface DimensionTypeInfo {
  type: CoreType;
  name: string;
  epithet: string;
  center: 'Gut' | 'Heart' | 'Head';
  summary: string;
  harmonic: string;
  objectRelations: string;
  hornevian: string;
}

export interface DimensionThemePalette {
  canvasBg: string;
  canvasBgHex: number;
  panelBg: string;
  surfaceBg: string;
  borderLine: string;
  borderStrong: string;
  ink: string;
  inkHex: number;
  muted: string;
  accentNavy: string;
  accentNavyHex: number;
  dashedHex: number;
  shellFillHex: number;
  shellEdgeHex: number;
  triadColors: {
    a: string;
    b: string;
    c: string;
  };
  triadHex: {
    a: number;
    b: number;
    c: number;
  };
  badge9Bg: string;
  badge9Ink: string;
  fogHex: number;
}

export const DIMENSION_PALETTES: Record<ExhibitionThemeMode, DimensionThemePalette> = {
  light: {
    canvasBg: '#F7F5F0',
    canvasBgHex: 0xf7f5f0,
    panelBg: '#FCFBF7',
    surfaceBg: '#F2EFE8',
    borderLine: '#D8D4CC',
    borderStrong: '#B9B2A5',
    ink: '#1C1C1C',
    inkHex: 0x1c1c1c,
    muted: '#666057',
    accentNavy: '#1D3C6A',
    accentNavyHex: 0x1d3c6a,
    dashedHex: 0x4f7178,
    shellFillHex: 0xb7ada0,
    shellEdgeHex: 0x46423c,
    triadColors: {
      a: '#9A2828',
      b: '#1D3C6A',
      c: '#8C6226',
    },
    triadHex: {
      a: 0x9a2828,
      b: 0x1d3c6a,
      c: 0x8c6226,
    },
    badge9Bg: '#FFFFFF',
    badge9Ink: '#1C1C1C',
    fogHex: 0xf7f5f0,
  },
  sepia: {
    canvasBg: '#EDE4D1',
    canvasBgHex: 0xede4d1,
    panelBg: '#F4ECDC',
    surfaceBg: '#E4D8C1',
    borderLine: '#C9B99F',
    borderStrong: '#9E8C72',
    ink: '#211A13',
    inkHex: 0x211a13,
    muted: '#685845',
    accentNavy: '#214063',
    accentNavyHex: 0x214063,
    dashedHex: 0x426167,
    shellFillHex: 0xaa9980,
    shellEdgeHex: 0x4a3f32,
    triadColors: {
      a: '#8A2B24',
      b: '#214063',
      c: '#7D5524',
    },
    triadHex: {
      a: 0x8a2b24,
      b: 0x214063,
      c: 0x7d5524,
    },
    badge9Bg: '#FAF5EA',
    badge9Ink: '#211A13',
    fogHex: 0xede4d1,
  },
  dark: {
    canvasBg: '#090909',
    canvasBgHex: 0x090909,
    panelBg: '#101010',
    surfaceBg: '#181818',
    borderLine: '#2B2926',
    borderStrong: '#4A4640',
    ink: '#EDE6D9',
    inkHex: 0xede6d9,
    muted: '#9D9589',
    accentNavy: '#7BA4D9',
    accentNavyHex: 0x7ba4d9,
    dashedHex: 0x6f9aa3,
    shellFillHex: 0x4f4a43,
    shellEdgeHex: 0xb7afa2,
    triadColors: {
      a: '#D4665E',
      b: '#7BA4D9',
      c: '#D1A45B',
    },
    triadHex: {
      a: 0xd4665e,
      b: 0x7ba4d9,
      c: 0xd1a45b,
    },
    badge9Bg: '#1A1917',
    badge9Ink: '#EDE6D9',
    fogHex: 0x090909,
  },
};

export const DIMENSION_TRIAD_MODES: readonly DimensionTriadModeSpec[] = [
  { id: 'off', label: 'OFF', groups: [] },
  {
    id: 'harmonic',
    label: 'HARMONIC',
    groups: [
      { label: 'Positive Outlook', types: ['2', '7', '9'], colorKey: 'c' },
      { label: 'Competency', types: ['1', '3', '5'], colorKey: 'b' },
      { label: 'Reactive', types: ['4', '6', '8'], colorKey: 'a' },
    ],
  },
  {
    id: 'object-relations',
    label: 'OBJECT RELATIONS',
    groups: [
      { label: 'Attachment', types: ['3', '6', '9'], colorKey: 'b' },
      { label: 'Frustration', types: ['1', '4', '7'], colorKey: 'a' },
      { label: 'Rejection', types: ['2', '5', '8'], colorKey: 'c' },
    ],
  },
  {
    id: 'hornevian',
    label: 'HORNEVIAN',
    groups: [
      { label: 'Assertive', types: ['3', '7', '8'], colorKey: 'a' },
      { label: 'Compliant', types: ['1', '2', '6'], colorKey: 'b' },
      { label: 'Withdrawn', types: ['4', '5', '9'], colorKey: 'c' },
    ],
  },
  {
    id: 'centers-of-intelligence',
    label: 'CENTERS OF INTELLIGENCE',
    groups: [
      { label: 'Gut / Instinct', types: ['8', '9', '1'], colorKey: 'a' },
      { label: 'Heart / Feeling', types: ['2', '3', '4'], colorKey: 'c' },
      { label: 'Head / Thinking', types: ['5', '6', '7'], colorKey: 'b' },
    ],
  },
];

export const DIMENSION_CORE_ORDER: readonly CoreType[] = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
];

export const DIMENSION_TYPE_INFO: Record<CoreType, DimensionTypeInfo> = {
  '1': {
    type: '1',
    name: 'Type One',
    epithet: 'The Reformer',
    center: 'Gut',
    summary: 'Principled, discerning, and oriented toward integrity and right alignment.',
    harmonic: 'Competency',
    objectRelations: 'Frustration',
    hornevian: 'Compliant',
  },
  '2': {
    type: '2',
    name: 'Type Two',
    epithet: 'The Helper',
    center: 'Heart',
    summary: 'Warm, attentive, and tuned to relational care, closeness, and appreciation.',
    harmonic: 'Positive Outlook',
    objectRelations: 'Rejection',
    hornevian: 'Compliant',
  },
  '3': {
    type: '3',
    name: 'Type Three',
    epithet: 'The Achiever',
    center: 'Heart',
    summary: 'Driven, adaptable, and focused on visible mastery, competence, and image.',
    harmonic: 'Competency',
    objectRelations: 'Attachment',
    hornevian: 'Assertive',
  },
  '4': {
    type: '4',
    name: 'Type Four',
    epithet: 'The Individualist',
    center: 'Heart',
    summary: 'Introspective, expressive, and anchored in personal authenticity and depth.',
    harmonic: 'Reactive',
    objectRelations: 'Frustration',
    hornevian: 'Withdrawn',
  },
  '5': {
    type: '5',
    name: 'Type Five',
    epithet: 'The Investigator',
    center: 'Head',
    summary: 'Perceptive, contained, and dedicated to understanding systems from a clear distance.',
    harmonic: 'Competency',
    objectRelations: 'Rejection',
    hornevian: 'Withdrawn',
  },
  '6': {
    type: '6',
    name: 'Type Six',
    epithet: 'The Loyalist',
    center: 'Head',
    summary: 'Vigilant, questioning, and committed to trustworthy structures and guidance.',
    harmonic: 'Reactive',
    objectRelations: 'Attachment',
    hornevian: 'Compliant',
  },
  '7': {
    type: '7',
    name: 'Type Seven',
    epithet: 'The Enthusiast',
    center: 'Head',
    summary: 'Quick, inventive, and drawn toward possibility, synthesis, and forward motion.',
    harmonic: 'Positive Outlook',
    objectRelations: 'Frustration',
    hornevian: 'Assertive',
  },
  '8': {
    type: '8',
    name: 'Type Eight',
    epithet: 'The Challenger',
    center: 'Gut',
    summary: 'Direct, forceful, and protective of autonomy, truth, and vitality.',
    harmonic: 'Reactive',
    objectRelations: 'Rejection',
    hornevian: 'Assertive',
  },
  '9': {
    type: '9',
    name: 'Type Nine',
    epithet: 'The Peacemaker',
    center: 'Gut',
    summary: 'Receptive, grounding, and oriented toward harmony at the center of the wheel.',
    harmonic: 'Positive Outlook',
    objectRelations: 'Attachment',
    hornevian: 'Withdrawn',
  },
};

export const DIAMOND_HALF_HEIGHT = 2.48;
export const DIAMOND_HALF_WIDTH = 1.56;
export const DIAMOND_APEX_DEPTH = 0.44;
export const ENNEAGRAM_CIRCLE_RADIUS = 2.02;

/**
 * Exact Diamond State (0%) vertices matching the archival Dimension diagram:
 * 1 top peak, 8 bottom peak, 5 far left, 4 far right, 9 center origin,
 * 3 & 7 on upper diagonal edges, 2 & 6 on lower diagonal edges.
 */
export const DIAMOND_POSITIONS: Record<CoreType, THREE.Vector3> = {
  '1': new THREE.Vector3(0, DIAMOND_HALF_HEIGHT, 0),
  '8': new THREE.Vector3(0, -DIAMOND_HALF_HEIGHT, 0),
  '5': new THREE.Vector3(-DIAMOND_HALF_WIDTH, 0, 0),
  '4': new THREE.Vector3(DIAMOND_HALF_WIDTH, 0, 0),
  '9': new THREE.Vector3(0, 0, 0),
  '3': new THREE.Vector3(-DIAMOND_HALF_WIDTH * 0.5, DIAMOND_HALF_HEIGHT * 0.5, 0),
  '7': new THREE.Vector3(DIAMOND_HALF_WIDTH * 0.5, DIAMOND_HALF_HEIGHT * 0.5, 0),
  '2': new THREE.Vector3(-DIAMOND_HALF_WIDTH * 0.5, -DIAMOND_HALF_HEIGHT * 0.5, 0),
  '6': new THREE.Vector3(DIAMOND_HALF_WIDTH * 0.5, -DIAMOND_HALF_HEIGHT * 0.5, 0),
};

/**
 * Canonical circular Enneagram State (100%): 9 at top, 1-8 clockwise.
 */
export const ENNEAGRAM_POSITIONS: Record<CoreType, THREE.Vector3> = (() => {
  const map = {} as Record<CoreType, THREE.Vector3>;
  for (const type of DIMENSION_CORE_ORDER) {
    const angle = Math.PI / 2 - (Number(type) % 9) * ((Math.PI * 2) / 9);
    map[type] = new THREE.Vector3(
      Math.cos(angle) * ENNEAGRAM_CIRCLE_RADIUS,
      Math.sin(angle) * ENNEAGRAM_CIRCLE_RADIUS,
      0,
    );
  }
  return map;
})();

/** Outward label direction offsets in Diamond state (matches screenshot placement). */
export const DIAMOND_LABEL_OFFSET: Record<CoreType, THREE.Vector3> = {
  '1': new THREE.Vector3(0, 0.34, 0),
  '8': new THREE.Vector3(0, -0.34, 0),
  '5': new THREE.Vector3(-0.32, 0, 0),
  '4': new THREE.Vector3(0.32, 0, 0),
  '9': new THREE.Vector3(0, 0, 0.08),
  '3': new THREE.Vector3(-0.27, 0.14, 0),
  '7': new THREE.Vector3(0.27, 0.14, 0),
  '2': new THREE.Vector3(-0.27, -0.14, 0),
  '6': new THREE.Vector3(0.27, -0.14, 0),
};

/** Outward radial label offsets in Enneagram circular state. */
export const ENNEAGRAM_LABEL_OFFSET: Record<CoreType, THREE.Vector3> = (() => {
  const map = {} as Record<CoreType, THREE.Vector3>;
  for (const type of DIMENSION_CORE_ORDER) {
    const angle = Math.PI / 2 - (Number(type) % 9) * ((Math.PI * 2) / 9);
    map[type] = new THREE.Vector3(Math.cos(angle) * 0.33, Math.sin(angle) * 0.33, 0);
  }
  return map;
})();

/** Structural edge pairs in Diamond state. */
export const DIAMOND_OUTER_EDGES: readonly [CoreType, CoreType][] = [
  ['1', '7'],
  ['7', '4'],
  ['4', '6'],
  ['6', '8'],
  ['8', '2'],
  ['2', '5'],
  ['5', '3'],
  ['3', '1'],
];

export const DIAMOND_INTERNAL_EDGES: readonly [CoreType, CoreType][] = [
  ['1', '9'],
  ['9', '8'],
  ['5', '9'],
  ['9', '4'],
  ['3', '9'],
  ['7', '9'],
  ['2', '9'],
  ['6', '9'],
];

export const DIAMOND_DASHED_EDGES: readonly [CoreType, CoreType][] = [
  ['3', '7'],
  ['2', '6'],
];

/** Canonical Enneagram inner geometry sequences. */
export const ENNEAGRAM_TRIANGLE_LOOP: readonly CoreType[] = ['9', '3', '6'];
export const ENNEAGRAM_HEXAD_LOOP: readonly CoreType[] = ['1', '4', '2', '8', '5', '7'];

/**
 * Facet triangles connecting the perimeter diamond loop to the front/back
 * apex at point 9, creating subtle sculptural 3D volume around the origin.
 */
export const DIAMOND_SHELL_RING: readonly CoreType[] = ['1', '7', '4', '6', '8', '2', '5', '3'];

export function getDimensionTriadModeSpec(mode: DimensionTriadMode): DimensionTriadModeSpec {
  return DIMENSION_TRIAD_MODES.find((item) => item.id === mode) ?? DIMENSION_TRIAD_MODES[0];
}

export function getTypeColorForMode(
  type: CoreType,
  mode: DimensionTriadMode,
  subgroup: DimensionSubgroupSelection,
  palette: DimensionThemePalette,
): { hex: number; dimmed: boolean } {
  if (mode === 'off') {
    return { hex: palette.inkHex, dimmed: false };
  }
  const spec = getDimensionTriadModeSpec(mode);
  for (let i = 0; i < spec.groups.length; i += 1) {
    const group = spec.groups[i];
    if (group.types.includes(type)) {
      const dimmed = subgroup !== 'all' && subgroup !== i;
      return { hex: palette.triadHex[group.colorKey], dimmed };
    }
  }
  return { hex: palette.inkHex, dimmed: false };
}

/**
 * Generates crisp serif broadsheet numerals as high-res CanvasTextures.
 * When `asCenterDisc` is true (used for node 9 in Diamond state), draws a
 * clean circular white/paper disc backing matching the reference artwork.
 */
export function createDimensionLabelTexture(
  type: CoreType,
  theme: ExhibitionThemeMode,
  asCenterDisc = false,
): THREE.CanvasTexture {
  const palette = DIMENSION_PALETTES[theme];
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    return fallback;
  }

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  if (asCenterDisc) {
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = palette.badge9Bg;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = palette.borderLine;
    ctx.stroke();

    ctx.fillStyle = palette.badge9Ink;
    ctx.font = '700 116px "Source Serif 4", Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type, cx, cy + 5);
  } else {
    ctx.fillStyle = palette.ink;
    ctx.font = '700 144px "Source Serif 4", Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type, cx, cy + 4);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Smooth easing curve used for auto-oscillation near 0% and 100%. */
export function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * Math.max(0, Math.min(1, x))) - 1) / 2;
}
