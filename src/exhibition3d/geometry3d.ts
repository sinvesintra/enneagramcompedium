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
      { label: 'Positive Outlook', types: ['2', '7', '9'] },
      { label: 'Reactive', types: ['4', '6', '8'] },
      { label: 'Competency', types: ['1', '3', '5'] },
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
      { label: 'Assertive', types: ['3', '7', '8'] },
      { label: 'Compliant', types: ['1', '2', '6'] },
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

export const DIAMOND_HALF_HEIGHT = 1.95;
export const DIAMOND_HALF_WIDTH = 1.18;
export const DIAMOND_DEPTH = 0.52;

// Aliased for backward compatibility across modules
export const HOURGLASS_HALF_HEIGHT = DIAMOND_HALF_HEIGHT;
export const HOURGLASS_CENTER_Y = PLINTH_TOP_Y + DIAMOND_HALF_HEIGHT + 0.11; // 2.30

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

/**
 * Builds the 3D coordinates for all 9 Enneagram points based on the diamond
 * bipyramidal structural model:
 * - Point 1: Top apex (Gut)
 * - Point 8: Bottom nadir (Gut)
 * - Point 9: Center origin hub (Gut)
 * - Point 3 (Upper Left) & Point 7 (Upper Right)
 * - Point 5 (Equator Left) & Point 4 (Equator Right)
 * - Point 2 (Lower Left) & Point 6 (Lower Right)
 */
export function buildEnneagramPoints(
  yCenter = HOURGLASS_CENTER_Y,
  halfHeight = DIAMOND_HALF_HEIGHT,
  halfWidth = DIAMOND_HALF_WIDTH,
): EnneagramPointSpec[] {
  const actualYCenter =
    typeof yCenter === 'number' && yCenter > 1.0 ? yCenter : HOURGLASS_CENTER_Y;
  const H =
    typeof halfHeight === 'number' && halfHeight > 0.5
      ? halfHeight
      : DIAMOND_HALF_HEIGHT;
  const W =
    typeof halfWidth === 'number' && halfWidth > 0.5
      ? halfWidth
      : DIAMOND_HALF_WIDTH;

  return [
    {
      type: '1',
      number: 1,
      center: 'Gut',
      angleRad: -Math.PI / 2,
      position: new THREE.Vector3(0, actualYCenter + H, 0),
      isTriangle: false,
    },
    {
      type: '2',
      number: 2,
      center: 'Heart',
      angleRad: Math.PI * 0.72,
      position: new THREE.Vector3(-W * 0.512, actualYCenter - H * 0.495, 0),
      isTriangle: false,
    },
    {
      type: '3',
      number: 3,
      center: 'Heart',
      angleRad: -Math.PI * 0.75,
      position: new THREE.Vector3(-W * 0.518, actualYCenter + H * 0.515, 0),
      isTriangle: true,
    },
    {
      type: '4',
      number: 4,
      center: 'Heart',
      angleRad: 0,
      position: new THREE.Vector3(W, actualYCenter, 0),
      isTriangle: false,
    },
    {
      type: '5',
      number: 5,
      center: 'Head',
      angleRad: Math.PI,
      position: new THREE.Vector3(-W, actualYCenter, 0),
      isTriangle: false,
    },
    {
      type: '6',
      number: 6,
      center: 'Head',
      angleRad: Math.PI * 0.28,
      position: new THREE.Vector3(W * 0.512, actualYCenter - H * 0.495, 0),
      isTriangle: true,
    },
    {
      type: '7',
      number: 7,
      center: 'Head',
      angleRad: -Math.PI * 0.25,
      position: new THREE.Vector3(W * 0.518, actualYCenter + H * 0.515, 0),
      isTriangle: false,
    },
    {
      type: '8',
      number: 8,
      center: 'Gut',
      angleRad: Math.PI / 2,
      position: new THREE.Vector3(0, actualYCenter - H, 0),
      isTriangle: false,
    },
    {
      type: '9',
      number: 9,
      center: 'Gut',
      angleRad: 0,
      position: new THREE.Vector3(0, actualYCenter, 0),
      isTriangle: true,
    },
  ];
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
 * Creates the 3D faceted crystal mesh for the diamond bipyramid:
 * - Outer boundary points: 1 -> 7 -> 4 -> 6 -> 8 -> 2 -> 5 -> 3 -> 1
 * - Front and rear central crests with 4-pointed inner diamond star bevels around Point 9
 */
export function createDiamondFacetHullGeometry(
  yCenter = HOURGLASS_CENTER_Y,
  halfHeight = DIAMOND_HALF_HEIGHT,
  halfWidth = DIAMOND_HALF_WIDTH,
  depth = DIAMOND_DEPTH,
): THREE.BufferGeometry {
  const H = halfHeight;
  const W = halfWidth;
  const D = depth;

  const v1 = [0, yCenter + H, 0];
  const v8 = [0, yCenter - H, 0];
  const v5 = [-W, yCenter, 0];
  const v4 = [W, yCenter, 0];
  const v3 = [-W * 0.518, yCenter + H * 0.515, 0];
  const v7 = [W * 0.518, yCenter + H * 0.515, 0];
  const v2 = [-W * 0.512, yCenter - H * 0.495, 0];
  const v6 = [W * 0.512, yCenter - H * 0.495, 0];

  const D_inner = D * 0.88;
  const H_inner = H * 0.16;
  const W_inner = W * 0.22;

  // Front center crest & inner diamond star bevels
  const vFT = [0, yCenter + H_inner, D_inner];
  const vFB = [0, yCenter - H_inner, D_inner];
  const vFL = [-W_inner, yCenter, D_inner];
  const vFR = [W_inner, yCenter, D_inner];
  const vFC = [0, yCenter, D * 1.05];

  // Back center crest & inner diamond star bevels
  const vBT = [0, yCenter + H_inner, -D_inner];
  const vBB = [0, yCenter - H_inner, -D_inner];
  const vBL = [-W_inner, yCenter, -D_inner];
  const vBR = [W_inner, yCenter, -D_inner];
  const vBC = [0, yCenter, -D * 1.05];

  const positions: number[] = [];

  function addTri(a: number[], b: number[], c: number[]) {
    positions.push(...a, ...b, ...c);
  }

  // --- FRONT FACETS ---
  // Upper Left
  addTri(v1, v3, vFT);
  addTri(v3, vFL, vFT);
  addTri(v3, v5, vFL);

  // Lower Left
  addTri(v5, v2, vFL);
  addTri(v2, vFB, vFL);
  addTri(v2, v8, vFB);

  // Upper Right
  addTri(v1, vFT, v7);
  addTri(v7, vFT, vFR);
  addTri(v7, vFR, v4);

  // Lower Right
  addTri(v4, vFR, v6);
  addTri(v6, vFR, vFB);
  addTri(v6, vFB, v8);

  // Front Inner Diamond Star
  addTri(vFT, vFL, vFC);
  addTri(vFL, vFB, vFC);
  addTri(vFB, vFR, vFC);
  addTri(vFR, vFT, vFC);

  // --- BACK FACETS ---
  // Upper Left
  addTri(v1, vBT, v3);
  addTri(v3, vBT, vBL);
  addTri(v3, vBL, v5);

  // Lower Left
  addTri(v5, vBL, v2);
  addTri(v2, vBL, vBB);
  addTri(v2, vBB, v8);

  // Upper Right
  addTri(v1, v7, vBT);
  addTri(v7, vBR, vBT);
  addTri(v7, v4, vBR);

  // Lower Right
  addTri(v4, vBR, v6);
  addTri(v6, vBB, vBR);
  addTri(v6, v8, vBB);

  // Back Inner Diamond Star
  addTri(vBT, vBC, vBL);
  addTri(vBL, vBC, vBB);
  addTri(vBB, vBC, vBR);
  addTri(vBR, vBC, vBT);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.computeVertexNormals();
  return geom;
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

/**
 * Pixel-accurate relative placement offsets for the node numeral sprites
 * corresponding to the reference diagram:
 * - 1: centered above node
 * - 8: centered below node
 * - 9: centered on node
 * - 3: upper-left
 * - 7: upper-right
 * - 5: left
 * - 4: right
 * - 2: lower-left
 * - 6: lower-right
 */
export function getNodeSpriteOffset(type: CoreType): THREE.Vector3 {
  switch (type) {
    case '1':
      return new THREE.Vector3(0, 0.28, 0.02);
    case '8':
      return new THREE.Vector3(0, -0.28, 0.02);
    case '9':
      return new THREE.Vector3(0, 0, 0.06);
    case '3':
      return new THREE.Vector3(-0.25, 0.16, 0.02);
    case '7':
      return new THREE.Vector3(0.25, 0.16, 0.02);
    case '5':
      return new THREE.Vector3(-0.28, 0, 0.02);
    case '4':
      return new THREE.Vector3(0.28, 0, 0.02);
    case '2':
      return new THREE.Vector3(-0.25, -0.16, 0.02);
    case '6':
      return new THREE.Vector3(0.25, -0.16, 0.02);
    default:
      return new THREE.Vector3(0, 0, 0.02);
  }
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

  // Diamond bipyramid projection imprint on the plinth surface
  const w2d = outerR * 0.58;
  const h2d = outerR * 0.82;
  ctx.strokeStyle = palette.dialMuted;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h2d); // 1
  ctx.lineTo(cx + w2d * 0.52, cy - h2d * 0.51); // 7
  ctx.lineTo(cx + w2d, cy); // 4
  ctx.lineTo(cx + w2d * 0.51, cy + h2d * 0.5); // 6
  ctx.lineTo(cx, cy + h2d); // 8
  ctx.lineTo(cx - w2d * 0.51, cy + h2d * 0.5); // 2
  ctx.lineTo(cx - w2d, cy); // 5
  ctx.lineTo(cx - w2d * 0.52, cy - h2d * 0.51); // 3
  ctx.closePath();
  ctx.stroke();

  // Internal projection lines on plinth plate
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  // Vertical axis
  ctx.moveTo(cx, cy - h2d);
  ctx.lineTo(cx, cy + h2d);
  // Horizontal axis
  ctx.moveTo(cx - w2d, cy);
  ctx.lineTo(cx + w2d, cy);
  // Dashed ties
  ctx.stroke();

  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(cx - w2d * 0.52, cy - h2d * 0.51);
  ctx.lineTo(cx + w2d * 0.52, cy - h2d * 0.51);
  ctx.moveTo(cx - w2d * 0.51, cy + h2d * 0.5);
  ctx.lineTo(cx + w2d * 0.51, cy + h2d * 0.5);
  ctx.stroke();
  ctx.setLineDash([]);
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
  title = 'DIAMOND BIPYRAMID & STRUCTURAL AXIS',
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
    'THREE CENTERS · NINE POINTS · DIAMOND AXIS',
    canvas.width / 2,
    412,
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
