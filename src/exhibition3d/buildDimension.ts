import * as THREE from 'three';
import type { CenterName } from '../lib/libraryStore';
import type { CoreType } from '../types/enneagram';
import {
  CENTER_POINTS,
  EXHIBITION_PALETTES,
  type EnneagramPointSpec,
  type ExhibitionThemeMode,
  HOURGLASS_CENTER_Y,
  HOURGLASS_HALF_HEIGHT,
  PLINTH_RADIUS,
  PLINTH_TOP_Y,
  STAGE_RADIUS,
  TRIANGLE_SEQUENCE,
  getPointByType,
} from './geometry3d';

export interface ExhibitionDimensionBundle {
  root: THREE.Group;
  centerArcs: Record<CenterName, THREE.Line>;
  hourglassStruts: THREE.LineSegments;
  waistGuideRing: THREE.Line;
  selectionBeacon: THREE.Group;
  selectionRingMat: THREE.MeshStandardMaterial;
  selectionBeamMat: THREE.MeshBasicMaterial;
  arcMaterials: Record<CenterName, THREE.LineBasicMaterial>;
  strutMat: THREE.LineBasicMaterial;
  waistMat: THREE.LineBasicMaterial;
}

function createCenterSectorArc(
  points: EnneagramPointSpec[],
  center: CenterName,
  color: number,
  radius: number,
  y: number,
): { line: THREE.Line; material: THREE.LineBasicMaterial } {
  const types = CENTER_POINTS[center];
  const angles = types.map((t) => getPointByType(points, t).angleRad);
  // Normalize Gut arc across 0 rad (8 -> 9 -> 1)
  const sortedAngles =
    center === 'Gut'
      ? [-Math.PI * (2 / 9), 0, Math.PI * (2 / 9)]
      : [...angles].sort((a, b) => a - b);

  const startAngle = sortedAngles[0] - 0.14;
  const endAngle = sortedAngles[sortedAngles.length - 1] + 0.14;
  const steps = 28;
  const arcVertices: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const theta = THREE.MathUtils.lerp(startAngle, endAngle, i / steps);
    arcVertices.push(
      new THREE.Vector3(Math.sin(theta) * radius, y, -Math.cos(theta) * radius),
    );
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(arcVertices);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.72,
  });
  const line = new THREE.Line(geometry, material);
  line.name = `center-arc-${center.toLowerCase()}`;
  return { line, material };
}

export function buildDimension(
  points: EnneagramPointSpec[],
  theme: ExhibitionThemeMode,
): ExhibitionDimensionBundle {
  const palette = EXHIBITION_PALETTES[theme];
  const root = new THREE.Group();
  root.name = 'sinvesintra-exhibition-dimensions';

  // 1. Center Triad Arcs slightly elevated above the plinth rim
  const arcRadius = STAGE_RADIUS + 0.34;
  const arcY = PLINTH_TOP_Y + 0.11;

  const gutArc = createCenterSectorArc(points, 'Gut', palette.gutColor, arcRadius, arcY);
  const heartArc = createCenterSectorArc(points, 'Heart', palette.heartColor, arcRadius, arcY);
  const headArc = createCenterSectorArc(points, 'Head', palette.headColor, arcRadius, arcY);

  root.add(gutArc.line, heartArc.line, headArc.line);

  // 2. Diamond Hourglass Structural Projection Lines (connecting points 1..9 to waist & crowns)
  const topCrownY = HOURGLASS_CENTER_Y + HOURGLASS_HALF_HEIGHT * 0.72;
  const botCrownY = HOURGLASS_CENTER_Y - HOURGLASS_HALF_HEIGHT * 0.72;
  const strutCoords: number[] = [];

  for (const pt of points) {
    const base = pt.position;
    // Project triangle points to crown vertices; hexad points to equatorial waist
    const isTri = TRIANGLE_SEQUENCE.includes(pt.type);
    const targetUpperY = isTri ? topCrownY : HOURGLASS_CENTER_Y;
    const crownRadius = isTri ? 1.19 : 0.22;
    const ux = Math.sin(pt.angleRad) * crownRadius;
    const uz = -Math.cos(pt.angleRad) * crownRadius;

    strutCoords.push(base.x, base.y + 0.18, base.z, ux, targetUpperY, uz);

    if (isTri) {
      strutCoords.push(base.x, base.y + 0.18, base.z, ux, botCrownY, uz);
    }
  }

  const strutGeometry = new THREE.BufferGeometry();
  strutGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(strutCoords, 3),
  );
  const strutMat = new THREE.LineBasicMaterial({
    color: palette.guideLine,
    transparent: true,
    opacity: 0.45,
  });
  const hourglassStruts = new THREE.LineSegments(strutGeometry, strutMat);
  hourglassStruts.name = 'hourglass-projection-struts';
  root.add(hourglassStruts);

  // 3. Outer Elevation Equatorial Reference Circle
  const waistPts: THREE.Vector3[] = [];
  const waistR = PLINTH_RADIUS * 1.04;
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    waistPts.push(new THREE.Vector3(Math.cos(a) * waistR, HOURGLASS_CENTER_Y, Math.sin(a) * waistR));
  }
  const waistGeom = new THREE.BufferGeometry().setFromPoints(waistPts);
  const waistMat = new THREE.LineBasicMaterial({
    color: palette.guideLine,
    transparent: true,
    opacity: 0.34,
  });
  const waistGuideRing = new THREE.Line(waistGeom, waistMat);
  waistGuideRing.name = 'equatorial-reference-ring';
  root.add(waistGuideRing);

  // 4. Selection Focus Ring + Vertical Plumb Line (hidden until a specific CoreType is active)
  const selectionBeacon = new THREE.Group();
  selectionBeacon.name = 'active-type-beacon';
  selectionBeacon.visible = false;

  const selRingGeom = new THREE.RingGeometry(0.28, 0.34, 32);
  selRingGeom.rotateX(-Math.PI / 2);
  const selectionRingMat = new THREE.MeshStandardMaterial({
    color: palette.crimsonBright,
    emissive: palette.crimsonBright,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.3,
    side: THREE.DoubleSide,
  });
  const selRingMesh = new THREE.Mesh(selRingGeom, selectionRingMat);
  selRingMesh.position.y = 0.025;
  selectionBeacon.add(selRingMesh);

  const selBeamGeom = new THREE.CylinderGeometry(0.012, 0.012, 1.35, 8);
  const selectionBeamMat = new THREE.MeshBasicMaterial({
    color: palette.crimsonBright,
    transparent: true,
    opacity: 0.55,
  });
  const selBeamMesh = new THREE.Mesh(selBeamGeom, selectionBeamMat);
  selBeamMesh.position.y = 0.72;
  selectionBeacon.add(selBeamMesh);

  root.add(selectionBeacon);

  return {
    root,
    centerArcs: {
      Gut: gutArc.line,
      Heart: heartArc.line,
      Head: headArc.line,
    },
    hourglassStruts,
    waistGuideRing,
    selectionBeacon,
    selectionRingMat,
    selectionBeamMat,
    arcMaterials: {
      Gut: gutArc.material,
      Heart: heartArc.material,
      Head: headArc.material,
    },
    strutMat,
    waistMat,
  };
}

export function positionSelectionBeacon(
  bundle: ExhibitionDimensionBundle,
  points: EnneagramPointSpec[],
  coreType: CoreType | null,
): void {
  if (!coreType) {
    bundle.selectionBeacon.visible = false;
    return;
  }
  const spec = getPointByType(points, coreType);
  bundle.selectionBeacon.visible = true;
  bundle.selectionBeacon.position.set(
    spec.position.x,
    PLINTH_TOP_Y,
    spec.position.z,
  );
}
