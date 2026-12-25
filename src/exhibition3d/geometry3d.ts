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

export type ExhibitionCameraPreset =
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
  contactShadow: number;
}

export const EXHIBITION_PALETTES: Record<ExhibitionThemeMode, ExhibitionThemePalette> = {
  light: {
    background: 0xe8e2d5,
    fog: 0xe8e2d5,
    plinthStone: 0xf4efe4,
    plinthEdge: 0x5e5649,
    dialPaper: '#FCF9F2',
    dialInk: '#14110E',
    dialMuted: '#5C5449',
    brass: 0x9b7a42,
    brassBright: 0xc29b56,
    crimson: 0x9a2828,
    crimsonBright: 0xb83838,
    crystal: 0xf5efe2,
    crystalEmissive: 0x3b1814,
    gutColor: 0x9a2828,
    heartColor: 0x8c5c2e,
    headColor: 0x3e5663,
    guideLine: 0x7d7262,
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
    crystal: 0xeedfc4,
    crystalEmissive: 0x381912,
    gutColor: 0x872a24,
    heartColor: 0x7c5328,
    headColor: 0x3c4f58,
    guideLine: 0x6e5d47,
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
    crystal: 0xd8cfc0,
    crystalEmissive: 0x2d0d0d,
    gutColor: 0xb84a42,
    heartColor: 0xc29356,
    headColor: 0x6a8696,
    guideLine: 0x3a3a3a,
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
export const HOURGLASS_HALF_HEIGHT = 1.85;
export const HOURGLASS_CENTER_Y = PLINTH_TOP_Y + 2.02;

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

export function buildEnneagramPoints(
  radius = STAGE_RADIUS,
  y = PLINTH_TOP_Y + 0.04,
): EnneagramPointSpec[] {
  return ENNEAGRAM_SEQUENCE.map((type, idx) => {
    // Place Point 9 at back-top (-Z in Three.js) and proceed clockwise around +Y
    const theta = (idx * 2 * Math.PI) / 9;
    const x = Math.sin(theta) * radius;
    const z = -Math.cos(theta) * radius;
    return {
      type,
      number: Number(type),
      center: getCenterForType(type),
      angleRad: theta,
      position: new THREE.Vector3(x, y, z),
      isTriangle: type === '3' || type === '6' || type === '9',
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
  return new THREE.TubeGeometry(curve, 16, radius, radialSegments, false);
}

export function createDiamondHourglassHalfGeometry(
  halfHeight: number,
  rimRadius: number,
  waistRadius: number,
  tipRadius = 0.03,
): THREE.LatheGeometry {
  // Stepped architectural diamond profile from waist (y = 0) up to crown/apex (y = halfHeight)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(waistRadius, 0),
    new THREE.Vector2(waistRadius * 1.38, halfHeight * 0.14),
    new THREE.Vector2(rimRadius * 0.86, halfHeight * 0.56),
    new THREE.Vector2(rimRadius, halfHeight * 0.72),
    new THREE.Vector2(rimRadius * 0.58, halfHeight * 0.88),
    new THREE.Vector2(tipRadius, halfHeight),
  ];
  const geom = new THREE.LatheGeometry(profile, 9);
  geom.computeVertexNormals();
  return geom;
}

export function createPlinthDialTexture(theme: ExhibitionThemeMode): THREE.CanvasTexture {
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
  const ringRatio = STAGE_RADIUS / PLINTH_RADIUS;
  const enneagramR = outerR * ringRatio;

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

  // Center triad radial partitions (between 1/2, 4/5, 7/8)
  const sectorDividers = [20, 140, 260];
  ctx.strokeStyle = palette.dialMuted;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  for (const deg of sectorDividers) {
    const rad = (deg - 90) * (Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * (outerR * 0.24), cy + Math.sin(rad) * (outerR * 0.24));
    ctx.lineTo(cx + Math.cos(rad) * outerR * 0.9, cy + Math.sin(rad) * outerR * 0.9);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Engraved planar Enneagram lines on the plinth plate
  const pts2d = ENNEAGRAM_SEQUENCE.map((type, idx) => {
    const rad = (idx * 40 - 90) * (Math.PI / 180);
    return {
      type,
      x: cx + Math.cos(rad) * enneagramR,
      y: cy + Math.sin(rad) * enneagramR,
      rad,
    };
  });

  const get2d = (t: CoreType) => pts2d.find((p) => p.type === t) ?? pts2d[0];

  // Outer perimeter circle
  ctx.strokeStyle = palette.dialInk;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, enneagramR, 0, Math.PI * 2);
  ctx.stroke();

  // Inner triangle 9-3-6
  ctx.strokeStyle = theme === 'dark' ? '#B84A42' : '#9A2828';
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  TRIANGLE_SEQUENCE.forEach((t, i) => {
    const p = get2d(t);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.stroke();

  // Inner hexad 1-4-2-8-5-7
  ctx.strokeStyle = palette.dialInk;
  ctx.globalAlpha = 0.44;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  HEXAD_SEQUENCE.forEach((t, i) => {
    const p = get2d(t);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Type numerals outside perimeter
  ctx.fillStyle = palette.dialInk;
  ctx.font = '600 32px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pt of pts2d) {
    const labelR = enneagramR + size * 0.052;
    const lx = cx + Math.cos(pt.rad) * labelR;
    const ly = cy + Math.sin(pt.rad) * labelR;
    ctx.fillText(pt.type, lx, ly);
  }

  // Center labels along subtle radial band
  const centerLabels: Array<{ label: string; deg: number }> = [
    { label: 'GUT', deg: 0 },
    { label: 'HEART', deg: 120 },
    { label: 'HEAD', deg: 240 },
  ];
  ctx.font = '500 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = palette.dialMuted;
  for (const item of centerLabels) {
    const rad = (item.deg - 90) * (Math.PI / 180);
    const rx = cx + Math.cos(rad) * (enneagramR * 0.62);
    const ry = cy + Math.sin(rad) * (enneagramR * 0.62);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rad + Math.PI / 2);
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
  title = 'PLANAR ENNEAGRAM & DIAMOND HOURGLASS',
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
  ctx.fillText('THREE CENTERS · NINE POINTS · DIAMOND AXIS', canvas.width / 2, 412);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
