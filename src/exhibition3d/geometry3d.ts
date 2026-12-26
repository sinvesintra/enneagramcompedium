import * as THREE from 'three';
import type { CoreType } from '../types/enneagram';
import type { CenterName } from '../lib/libraryStore';

export type ExhibitionThemeMode = 'light' | 'sepia' | 'dark';

export type ExhibitionFocusId =
  | 'hourglass'
  | 'triangle'
  | 'hexad'
  | 'gut'
  | 'heart'
  | 'head'
  | CoreType;

export type ExhibitionTriadGroupingId =
  | 'off'
  | 'harmonic'
  | 'object-relations'
  | 'hornevian'
  | 'centers-of-intelligence';

export type ExhibitionTriadSubgroupSelection = 'all' | number;

export interface ExhibitionTriadGroup {
  label: string;
  types: readonly CoreType[];
}

export interface ExhibitionTriadGroupingOption {
  id: ExhibitionTriadGroupingId;
  label: string;
  groups: readonly ExhibitionTriadGroup[];
}

export const TRIAD_GROUPING_OPTIONS: readonly ExhibitionTriadGroupingOption[] = [
  { id: 'off', label: 'Off', groups: [] },
  {
    id: 'harmonic',
    label: 'Harmonic',
    groups: [
      { label: 'Competency', types: ['1', '3', '5'] },
      { label: 'Positive Outlook', types: ['2', '7', '9'] },
      { label: 'Reactive', types: ['4', '6', '8'] },
    ],
  },
  {
    id: 'object-relations',
    label: 'Object Relations',
    groups: [
      { label: 'Attachment', types: ['3', '6', '9'] },
      { label: 'Frustration', types: ['1', '4', '7'] },
      { label: 'Rejection', types: ['2', '5', '8'] },
    ],
  },
  {
    id: 'hornevian',
    label: 'Hornevian',
    groups: [
      { label: 'Compliant / Dutiful', types: ['1', '2', '6'] },
      { label: 'Assertive', types: ['3', '7', '8'] },
      { label: 'Withdrawn', types: ['4', '5', '9'] },
    ],
  },
  {
    id: 'centers-of-intelligence',
    label: 'Centers of Intelligence',
    groups: [
      { label: 'Gut', types: ['8', '9', '1'] },
      { label: 'Heart', types: ['2', '3', '4'] },
      { label: 'Head', types: ['5', '6', '7'] },
    ],
  },
];

export type ExhibitionCameraPreset =
  | 'front'
  | 'three-quarter'
  | 'top'
  | 'triad-tilt'
  | 'node-focus'
  | 'profile';

export interface ExhibitionThemePalette {
  background: number;
  fog: number;
  plinthStone: number;
  plinthEdge: number;
  dialPaper: string;
  dialInk: string;
  dialMuted: string;
  brass: number;
  brassBright: number;
  crimson: number;
  crimsonBright: number;
  crystal: number;
  crystalEmissive: number;
  gutColor: number;
  heartColor: number;
  headColor: number;
  guideLine: number;
  dashLine: number;
  contactShadow: number;
}

export const EXHIBITION_PALETTES: Record<ExhibitionThemeMode, ExhibitionThemePalette> = {
  light: {
    background: 0xf4f1ea,
    fog: 0xf4f1ea,
    plinthStone: 0xf4efe4,
    plinthEdge: 0x5e5649,
    dialPaper: '#FCF9F2',
    dialInk: '#14110E',
    dialMuted: '#5C5449',
    brass: 0x9b7a42,
    brassBright: 0xc29b56,
    crimson: 0x9a2828,
    crimsonBright: 0xb83838,
    crystal: 0xb2aaa0,
    crystalEmissive: 0x1a1714,
    gutColor: 0x9a2828,
    heartColor: 0x8c5c2e,
    headColor: 0x3e5663,
    guideLine: 0x7d7262,
    dashLine: 0x456973,
    contactShadow: 0x14110e,
  },
  sepia: {
    background: 0xddd1b8,
    fog: 0xddd1b8,
    plinthStone: 0xebdfc7,
    plinthEdge: 0x6e5d47,
    dialPaper: '#F1E8D5',
    dialInk: '#211A13',
    dialMuted: '#685845',
    brass: 0x8f6b36,
    brassBright: 0xb58d4d,
    crimson: 0x872a24,
    crimsonBright: 0xa63a32,
    crystal: 0xd2c4ad,
    crystalEmissive: 0x261d15,
    gutColor: 0x872a24,
    heartColor: 0x7c5328,
    headColor: 0x3c4f58,
    guideLine: 0x6e5d47,
    dashLine: 0x3c4f58,
    contactShadow: 0x211a13,
  },
  dark: {
    background: 0x000000,
    fog: 0x000000,
    plinthStone: 0x0d0d0d,
    plinthEdge: 0x2e2e2e,
    dialPaper: '#0A0A0A',
    dialInk: '#EDE6D9',
    dialMuted: '#8F8578',
    brass: 0xa7874f,
    brassBright: 0xd0ac6c,
    crimson: 0xa63a3a,
    crimsonBright: 0xc84f47,
    crystal: 0x2a2824,
    crystalEmissive: 0x141210,
    gutColor: 0xb84a42,
    heartColor: 0xc29356,
    headColor: 0x6a8696,
    guideLine: 0x4a4a4a,
    dashLine: 0x588b9e,
    contactShadow: 0x000000,
  },
};

export interface EnneagramPointSpec {
  type: CoreType;
  number: number;
  center: CenterName;
  angleRad: number;
  position: THREE.Vector3;
  isTriangle: boolean;
}

export const STAGE_RADIUS = 2.65;
export const PLINTH_RADIUS = 3.35;
export const PLINTH_TOP_Y = 0.24;

export const ENNEAGRAM_SYMBOL_RADIUS = 1.95;
export const ENNEAGRAM_SYMBOL_ASSET_RADIUS = 2.5;

export const HOURGLASS_CENTER_Y = PLINTH_TOP_Y + ENNEAGRAM_SYMBOL_RADIUS + 0.11;

export const ENNEAGRAM_SEQUENCE: readonly CoreType[] = [
  '9',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
];

export const TRIANGLE_SEQUENCE: readonly CoreType[] = ['9', '3', '6'];
export const HEXAD_SEQUENCE: readonly CoreType[] = ['1', '4', '2', '8', '5', '7'];

export const CENTER_POINTS: Record<CenterName, readonly CoreType[]> = {
  Gut: ['8', '9', '1'],
  Heart: ['2', '3', '4'],
  Head: ['5', '6', '7'],
};

export function getCenterForType(core: CoreType): CenterName {
  if (core === '8' || core === '9' || core === '1') return 'Gut';
  if (core === '2' || core === '3' || core === '4') return 'Heart';
  return 'Head';
}

/** Places the nine points around the canonical Enneagram circumference. */
export function buildEnneagramPoints(
  yCenter = HOURGLASS_CENTER_Y,
  radius = ENNEAGRAM_SYMBOL_RADIUS,
): EnneagramPointSpec[] {
  const actualYCenter =
    typeof yCenter === 'number' && yCenter > 1.0 ? yCenter : HOURGLASS_CENTER_Y;
  const symbolRadius =
    typeof radius === 'number' && radius > 0.5
      ? radius
      : ENNEAGRAM_SYMBOL_RADIUS;

  return ENNEAGRAM_SEQUENCE.map((type) => {
    const angleRad =
      Math.PI / 2 - (Number(type) % 9) * (Math.PI * 2 / 9);
    return {
      type,
      number: Number(type),
      center: getCenterForType(type),
      angleRad,
      position: new THREE.Vector3(
        Math.cos(angleRad) * symbolRadius,
        actualYCenter + Math.sin(angleRad) * symbolRadius,
        0,
      ),
      isTriangle: TRIANGLE_SEQUENCE.includes(type),
    };
  });
}

export function getPointByType(
  points: EnneagramPointSpec[],
  type: CoreType,
): EnneagramPointSpec {
  const found = points.find((p) => p.type === type);
  return found ?? points[0];
}

export function createLineTubeGeometry(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  radialSegments = 10,
): THREE.TubeGeometry {
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const curve = new THREE.CatmullRomCurve3([start.clone(), mid, end.clone()]);
  return new THREE.TubeGeometry(curve, 12, radius, radialSegments, false);
}

/**
 * Creates explicit dashed line segments that render cleanly and consistently
 * across all WebGL contexts without relying on shader derivative limits.
 */
export function createDashedSegmentLine(
  start: THREE.Vector3,
  end: THREE.Vector3,
  color: number,
  dashLen = 0.08,
  gapLen = 0.05,
): THREE.LineSegments {
  const dir = new THREE.Vector3().subVectors(end, start);
  const totalDist = dir.length();
  if (totalDist < 0.001) {
    const emptyGeom = new THREE.BufferGeometry();
    return new THREE.LineSegments(
      emptyGeom,
      new THREE.LineBasicMaterial({ color }),
    );
  }
  dir.normalize();
  const points: THREE.Vector3[] = [];
  let current = 0;
  while (current < totalDist) {
    const segStart = current;
    const segEnd = Math.min(current + dashLen, totalDist);
    points.push(
      new THREE.Vector3().copy(start).addScaledVector(dir, segStart),
      new THREE.Vector3().copy(start).addScaledVector(dir, segEnd),
    );
    current += dashLen + gapLen;
  }
  const geom = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.88,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const line = new THREE.LineSegments(geom, mat);
  line.renderOrder = 4;
  return line;
}

/**
 * Creates high-resolution procedural textures for the node numerals:
 * - For Node 9: Crisp circular white badge with dark rim and bold '9'
 * - For Nodes 1 to 8: Bold broadsheet serif numeral in theme ink
 */
export function createNodeLabelTexture(
  type: CoreType,
  theme: ExhibitionThemeMode,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    return fallback;
  }

  const cx = size / 2;
  const cy = size / 2;

  if (type === '9') {
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.fillStyle = '#14110E';
    ctx.font = '700 288px "Source Serif 4", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('9', cx, cy + 4);
  } else {
    const inkColor =
      theme === 'dark' ? '#EDE6D9' : theme === 'sepia' ? '#211A13' : '#14110E';
    ctx.fillStyle = inkColor;
    ctx.font = '700 288px "Source Serif 4", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type, cx, cy);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Offsets each numeral radially outward from its point on the symbol. */
export function getNodeSpriteOffset(type: CoreType): THREE.Vector3 {
  if (type === '9') return new THREE.Vector3(0, 0, 0.06);
  const angle = Math.PI / 2 - (Number(type) % 9) * (Math.PI * 2 / 9);
  return new THREE.Vector3(
    Math.cos(angle) * 0.28,
    Math.sin(angle) * 0.28,
    0.02,
  );
}

export function createPlinthDialTexture(
  theme: ExhibitionThemeMode,
): THREE.CanvasTexture {
  const palette = EXHIBITION_PALETTES[theme];
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    return fallback;
  }

  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = palette.dialPaper;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric broadsheet engraving rings
  const outerR = size * 0.46;

  ctx.strokeStyle = palette.dialMuted;
  ctx.globalAlpha = 0.38;
  for (let r = 0.18; r <= 0.96; r += 0.13) {
    ctx.lineWidth = r > 0.9 ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Degree tick marks around the perimeter
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg - 90) * (Math.PI / 180);
    const isMajor = deg % 40 === 0;
    const isMid = deg % 20 === 0;
    const inner = outerR * (isMajor ? 0.9 : isMid ? 0.93 : 0.955);
    const outer = outerR * 0.98;
    ctx.strokeStyle = isMajor ? palette.dialInk : palette.dialMuted;
    ctx.globalAlpha = isMajor ? 0.85 : 0.42;
    ctx.lineWidth = isMajor ? 2.6 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
    ctx.lineTo(cx + Math.cos(rad) * outer, cy + Math.sin(rad) * outer);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Center triad radial partitions (between Gut, Heart, Head)
  const sectorDividers = [20, 140, 260];
  ctx.strokeStyle = palette.dialMuted;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  for (const deg of sectorDividers) {
    const rad = (deg - 90) * (Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(
      cx + Math.cos(rad) * (outerR * 0.24),
      cy + Math.sin(rad) * (outerR * 0.24),
    );
    ctx.lineTo(
      cx + Math.cos(rad) * outerR * 0.9,
      cy + Math.sin(rad) * outerR * 0.9,
    );
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Engrave the same circumference and internal paths as the 3D symbol.
  const symbolRadius = outerR * 0.78;
  const symbolPoints = new Map<CoreType, THREE.Vector2>();
  for (const type of ENNEAGRAM_SEQUENCE) {
    const angle = Math.PI / 2 - (Number(type) % 9) * (Math.PI * 2 / 9);
    symbolPoints.set(
      type,
      new THREE.Vector2(
        cx + Math.cos(angle) * symbolRadius,
        cy - Math.sin(angle) * symbolRadius,
      ),
    );
  }

  const tracePath = (sequence: readonly CoreType[]) => {
    const first = symbolPoints.get(sequence[0]);
    if (!first) return;
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (const type of sequence.slice(1)) {
      const point = symbolPoints.get(type);
      if (point) ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    ctx.stroke();
  };

  ctx.strokeStyle = palette.dialMuted;
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 2;
  tracePath(ENNEAGRAM_SEQUENCE);
  ctx.lineWidth = 1.8;
  tracePath(HEXAD_SEQUENCE);
  tracePath(TRIANGLE_SEQUENCE);
  ctx.globalAlpha = 1;

  // Center labels along subtle radial band
  const centerLabels: Array<{ label: string; deg: number }> = [
    { label: 'GUT CENTER (8 · 9 · 1)', deg: 0 },
    { label: 'HEART CENTER (2 · 3 · 4)', deg: 120 },
    { label: 'HEAD CENTER (5 · 6 · 7)', deg: 240 },
  ];
  ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = palette.dialMuted;
  for (const item of centerLabels) {
    const rad = (item.deg - 90) * (Math.PI / 180);
    const rx = cx + Math.cos(rad) * (outerR * 0.65);
    const ry = cy + Math.sin(rad) * (outerR * 0.65);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rad + Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, 0, 0);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createExhibitionPlacardTexture(
  theme: ExhibitionThemeMode,
  title = 'ENNEAGRAM SYMBOL & INNER PATHS',
  subtitle = 'SINVESINTRA STRUCTURAL MODEL',
): THREE.CanvasTexture {
  const palette = EXHIBITION_PALETTES[theme];
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    return fallback;
  }

  ctx.fillStyle = palette.dialPaper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = palette.dialInk;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.strokeStyle = palette.dialMuted;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  ctx.fillStyle = theme === 'dark' ? '#B84A42' : '#9A2828';
  ctx.fillRect(36, 36, canvas.width - 72, 10);

  ctx.fillStyle = palette.dialMuted;
  ctx.font = '500 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(subtitle, canvas.width / 2, 140);

  ctx.fillStyle = palette.dialInk;
  ctx.font = '700 34px "Source Serif 4", Georgia, serif';
  ctx.fillText('Enneagram of Ideas', canvas.width / 2, 235);

  ctx.fillStyle = palette.dialMuted;
  ctx.font = '400 20px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(title, canvas.width / 2, 315);

  ctx.fillStyle = theme === 'dark' ? '#B84A42' : '#9A2828';
  ctx.fillRect(canvas.width / 2 - 70, 368, 140, 2);

  ctx.fillStyle = palette.dialMuted;
  ctx.font = '400 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(
    'THREE CENTERS · NINE POINTS · SYMBOL CYCLE',
    canvas.width / 2,
    412,
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
