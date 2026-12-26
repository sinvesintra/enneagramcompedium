import * as THREE from 'three';
import type { CenterName } from '../lib/libraryStore';
import type { CoreType } from '../types/enneagram';
import {
  CENTER_POINTS,
  EXHIBITION_PALETTES,
  type EnneagramPointSpec,
  type ExhibitionThemeMode,
  HOURGLASS_CENTER_Y,
  PLINTH_RADIUS,
  PLINTH_TOP_Y,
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

function createCenterTriadBoundaryLines(
  points: EnneagramPointSpec[],
  center: CenterName,
  color: number,
): { line: THREE.Line; material: THREE.LineBasicMaterial } {
  const types = CENTER_POINTS[center];
  const pts = types.map((t) => getPointByType(points, t).position);
  // Create closed triangle connecting the 3 center points
  const linePoints = [...pts, pts[0]];
  const geometry = new THREE.BufferGeometry().setFromPoints(linePoints);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.65,
  });
  const line = new THREE.Line(geometry, material);
  line.name = `center-triad-${center.toLowerCase()}`;
  return { line, material };
}

export function buildDimension(
  points: EnneagramPointSpec[],
  theme: ExhibitionThemeMode,
): ExhibitionDimensionBundle {
  const palette = EXHIBITION_PALETTES[theme];
  const root = new THREE.Group();
  root.name = 'sinvesintra-exhibition-dimensions';

  // 1. Center Triad Geometric Linkages (Gut: 8-9-1 vertical spine; Heart: 2-3-4; Head: 5-6-7)
  const gutTriad = createCenterTriadBoundaryLines(points, 'Gut', palette.gutColor);
  const heartTriad = createCenterTriadBoundaryLines(points, 'Heart', palette.heartColor);
  const headTriad = createCenterTriadBoundaryLines(points, 'Head', palette.headColor);

  root.add(gutTriad.line, heartTriad.line, headTriad.line);

  // 2. Plumb Line Projections from each 3D Node down to the Plinth Surface
  const strutCoords: number[] = [];
  for (const pt of points) {
    // Vertical drop line from node down to plinth floor
    strutCoords.push(
      pt.position.x,
      pt.position.y,
      pt.position.z,
      pt.position.x,
      PLINTH_TOP_Y + 0.01,
      pt.position.z,
    );
  }

  const strutGeometry = new THREE.BufferGeometry();
  strutGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(strutCoords, 3),
  );
  const strutMat = new THREE.LineBasicMaterial({
    color: palette.guideLine,
    transparent: true,
    opacity: 0.38,
  });
  const hourglassStruts = new THREE.LineSegments(strutGeometry, strutMat);
  hourglassStruts.name = 'enneagram-structure-guides';
  hourglassStruts.visible = false;
  root.add(hourglassStruts);

  // 3. Equatorial Reference Circle at the center elevation (y = HOURGLASS_CENTER_Y)
  const waistPts: THREE.Vector3[] = [];
  const waistR = PLINTH_RADIUS * 0.96;
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    waistPts.push(
      new THREE.Vector3(
        Math.cos(a) * waistR,
        HOURGLASS_CENTER_Y,
        Math.sin(a) * waistR,
      ),
    );
  }
  const waistGeom = new THREE.BufferGeometry().setFromPoints(waistPts);
  const waistMat = new THREE.LineBasicMaterial({
    color: palette.guideLine,
    transparent: true,
    opacity: 0.3,
  });
  const waistGuideRing = new THREE.Line(waistGeom, waistMat);
  waistGuideRing.name = 'equatorial-reference-ring';
  waistGuideRing.visible = false;
  root.add(waistGuideRing);

  // 4. Selection Focus Ring + Indicator Plumb Line (positioned on active node)
  const selectionBeacon = new THREE.Group();
  selectionBeacon.name = 'active-type-beacon';
  selectionBeacon.visible = false;

  const selRingGeom = new THREE.RingGeometry(0.24, 0.3, 32);
  const selectionRingMat = new THREE.MeshStandardMaterial({
    color: palette.crimsonBright,
    emissive: palette.crimsonBright,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.3,
    side: THREE.DoubleSide,
  });
  const selRingMesh = new THREE.Mesh(selRingGeom, selectionRingMat);
  selectionBeacon.add(selRingMesh);

  const selBeamGeom = new THREE.CylinderGeometry(0.01, 0.01, 1.2, 8);
  const selectionBeamMat = new THREE.MeshBasicMaterial({
    color: palette.crimsonBright,
    transparent: true,
    opacity: 0.6,
  });
  const selBeamMesh = new THREE.Mesh(selBeamGeom, selectionBeamMat);
  selBeamMesh.position.y = 0.6;
  selectionBeacon.add(selBeamMesh);

  root.add(selectionBeacon);

  return {
    root,
    centerArcs: {
      Gut: gutTriad.line,
      Heart: heartTriad.line,
      Head: headTriad.line,
    },
    hourglassStruts,
    waistGuideRing,
    selectionBeacon,
    selectionRingMat,
    selectionBeamMat,
    arcMaterials: {
      Gut: gutTriad.material,
      Heart: heartTriad.material,
      Head: headTriad.material,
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
  bundle.selectionBeacon.position.copy(spec.position);
}
