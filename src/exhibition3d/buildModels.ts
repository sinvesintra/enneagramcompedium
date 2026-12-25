import * as THREE from 'three';
import type { CoreType } from '../types/enneagram';
import type { CenterName } from '../lib/libraryStore';
import {
  EXHIBITION_PALETTES,
  type EnneagramPointSpec,
  type ExhibitionThemeMode,
  HEXAD_SEQUENCE,
  HOURGLASS_CENTER_Y,
  HOURGLASS_HALF_HEIGHT,
  PLINTH_RADIUS,
  PLINTH_TOP_Y,
  STAGE_RADIUS,
  TRIANGLE_SEQUENCE,
  buildEnneagramPoints,
  createDiamondHourglassHalfGeometry,
  createExhibitionPlacardTexture,
  createLineTubeGeometry,
  createPlinthDialTexture,
  getPointByType,
} from './geometry3d';

export interface CoreNodeParts {
  spec: EnneagramPointSpec;
  group: THREE.Group;
  pedestalMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshStandardMaterial;
}

export interface ExhibitionModelBundle {
  root: THREE.Group;
  plinthGroup: THREE.Group;
  enneagramGroup: THREE.Group;
  hourglassGroup: THREE.Group;
  mediaFrameGroup: THREE.Group;
  points: EnneagramPointSpec[];
  nodeParts: Map<CoreType, CoreNodeParts>;
  hitTargets: THREE.Mesh[];
  materials: {
    plinthStoneMat: THREE.MeshStandardMaterial;
    plinthRimMat: THREE.MeshStandardMaterial;
    dialMat: THREE.MeshStandardMaterial;
    brassMat: THREE.MeshStandardMaterial;
    outerRingMat: THREE.MeshStandardMaterial;
    triangleMat: THREE.MeshStandardMaterial;
    hexadMat: THREE.MeshStandardMaterial;
    hourglassUpperMat: THREE.MeshPhysicalMaterial;
    hourglassLowerMat: THREE.MeshPhysicalMaterial;
    hourglassWireMat: THREE.LineBasicMaterial;
    mediaScreenMat: THREE.MeshStandardMaterial;
    frameMat: THREE.MeshStandardMaterial;
  };
  defaultDialTexture: THREE.CanvasTexture;
  defaultPlacardTexture: THREE.CanvasTexture;
  centerColorFor: (center: CenterName, theme: ExhibitionThemeMode) => number;
}

export function buildModels(
  theme: ExhibitionThemeMode,
  anisotropy = 4,
): ExhibitionModelBundle {
  const palette = EXHIBITION_PALETTES[theme];
  const root = new THREE.Group();
  root.name = 'sinvesintra-exhibition-models';

  const plinthGroup = new THREE.Group();
  plinthGroup.name = 'plinth-assembly';

  const enneagramGroup = new THREE.Group();
  enneagramGroup.name = 'planar-enneagram-assembly';

  const hourglassGroup = new THREE.Group();
  hourglassGroup.name = 'diamond-hourglass-assembly';

  const mediaFrameGroup = new THREE.Group();
  mediaFrameGroup.name = 'archival-placard-easel';

  // Shared materials
  const plinthStoneMat = new THREE.MeshStandardMaterial({
    color: palette.plinthStone,
    roughness: 0.84,
    metalness: 0.06,
  });

  const plinthRimMat = new THREE.MeshStandardMaterial({
    color: palette.plinthEdge,
    roughness: 0.56,
    metalness: 0.25,
  });

  const defaultDialTexture = createPlinthDialTexture(theme);
  defaultDialTexture.anisotropy = anisotropy;

  const dialMat = new THREE.MeshStandardMaterial({
    map: defaultDialTexture,
    roughness: 0.78,
    metalness: 0.05,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: palette.brass,
    roughness: 0.32,
    metalness: 0.84,
  });

  const outerRingMat = new THREE.MeshStandardMaterial({
    color: palette.brassBright,
    roughness: 0.34,
    metalness: 0.78,
  });

  const triangleMat = new THREE.MeshStandardMaterial({
    color: palette.crimson,
    roughness: 0.38,
    metalness: 0.42,
    emissive: palette.crimson,
    emissiveIntensity: 0.14,
  });

  const hexadMat = new THREE.MeshStandardMaterial({
    color: palette.brass,
    roughness: 0.4,
    metalness: 0.72,
  });

  const hourglassUpperMat = new THREE.MeshPhysicalMaterial({
    color: palette.crystal,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.62,
    emissive: palette.crystalEmissive,
    emissiveIntensity: 0.15,
    side: THREE.DoubleSide,
  });

  const hourglassLowerMat = new THREE.MeshPhysicalMaterial({
    color: palette.crystal,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.7,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.58,
    emissive: palette.crystalEmissive,
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide,
  });

  const hourglassWireMat = new THREE.LineBasicMaterial({
    color: palette.brassBright,
    transparent: true,
    opacity: 0.78,
  });

  const defaultPlacardTexture = createExhibitionPlacardTexture(theme);
  defaultPlacardTexture.anisotropy = anisotropy;

  const mediaScreenMat = new THREE.MeshStandardMaterial({
    map: defaultPlacardTexture,
    roughness: 0.62,
    metalness: 0.04,
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: palette.plinthEdge,
    roughness: 0.44,
    metalness: 0.55,
  });

  // 1. Plinth Assembly (multi-stepped base + engraved dial disc + brass chamfer torus)
  const lowerStepGeom = new THREE.CylinderGeometry(
    PLINTH_RADIUS * 1.05,
    PLINTH_RADIUS * 1.09,
    0.13,
    72,
  );
  const lowerStep = new THREE.Mesh(lowerStepGeom, plinthRimMat);
  lowerStep.position.y = 0.065;
  lowerStep.receiveShadow = true;
  lowerStep.castShadow = true;
  plinthGroup.add(lowerStep);

  const upperStepGeom = new THREE.CylinderGeometry(
    PLINTH_RADIUS * 0.99,
    PLINTH_RADIUS * 1.02,
    0.11,
    72,
  );
  const upperStep = new THREE.Mesh(upperStepGeom, plinthStoneMat);
  upperStep.position.y = 0.185;
  upperStep.receiveShadow = true;
  upperStep.castShadow = true;
  plinthGroup.add(upperStep);

  const dialPlateGeom = new THREE.CircleGeometry(PLINTH_RADIUS * 0.96, 72);
  dialPlateGeom.rotateX(-Math.PI / 2);
  const dialPlate = new THREE.Mesh(dialPlateGeom, dialMat);
  dialPlate.position.y = PLINTH_TOP_Y + 0.004;
  dialPlate.receiveShadow = true;
  plinthGroup.add(dialPlate);

  const bezelGeom = new THREE.TorusGeometry(PLINTH_RADIUS * 0.985, 0.032, 16, 84);
  bezelGeom.rotateX(Math.PI / 2);
  const bezelMesh = new THREE.Mesh(bezelGeom, brassMat);
  bezelMesh.position.y = PLINTH_TOP_Y;
  bezelMesh.castShadow = true;
  plinthGroup.add(bezelMesh);

  // 2. Planar Enneagram Geometry on Plinth Surface
  const points = buildEnneagramPoints(STAGE_RADIUS, PLINTH_TOP_Y + 0.055);

  const perimeterGeom = new THREE.TorusGeometry(STAGE_RADIUS, 0.038, 14, 96);
  perimeterGeom.rotateX(Math.PI / 2);
  const perimeterRing = new THREE.Mesh(perimeterGeom, outerRingMat);
  perimeterRing.position.y = PLINTH_TOP_Y + 0.04;
  perimeterRing.castShadow = true;
  enneagramGroup.add(perimeterRing);

  // Triangle 9 -> 3 -> 6 -> 9
  for (let i = 0; i < TRIANGLE_SEQUENCE.length; i++) {
    const a = getPointByType(points, TRIANGLE_SEQUENCE[i]);
    const b = getPointByType(
      points,
      TRIANGLE_SEQUENCE[(i + 1) % TRIANGLE_SEQUENCE.length],
    );
    const tubeGeom = createLineTubeGeometry(a.position, b.position, 0.032);
    const tubeMesh = new THREE.Mesh(tubeGeom, triangleMat);
    tubeMesh.castShadow = true;
    enneagramGroup.add(tubeMesh);
  }

  // Hexad 1 -> 4 -> 2 -> 8 -> 5 -> 7 -> 1
  for (let i = 0; i < HEXAD_SEQUENCE.length; i++) {
    const a = getPointByType(points, HEXAD_SEQUENCE[i]);
    const b = getPointByType(
      points,
      HEXAD_SEQUENCE[(i + 1) % HEXAD_SEQUENCE.length],
    );
    const tubeGeom = createLineTubeGeometry(a.position, b.position, 0.022);
    const tubeMesh = new THREE.Mesh(tubeGeom, hexadMat);
    tubeMesh.castShadow = true;
    enneagramGroup.add(tubeMesh);
  }

  // 3. Nine Core Point Beacons & Click Targets
  const nodeParts = new Map<CoreType, CoreNodeParts>();
  const hitTargets: THREE.Mesh[] = [];
  const pedestalGeom = new THREE.CylinderGeometry(0.11, 0.145, 0.16, 16);
  const triangleBeaconGeom = new THREE.OctahedronGeometry(0.155, 0);
  const hexadBeaconGeom = new THREE.CylinderGeometry(0.065, 0.105, 0.24, 6);
  const haloGeom = new THREE.RingGeometry(0.175, 0.23, 24);
  haloGeom.rotateX(-Math.PI / 2);
  const hitGeom = new THREE.SphereGeometry(0.32, 12, 12);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  for (const spec of points) {
    const nodeGroup = new THREE.Group();
    nodeGroup.name = `core-point-${spec.type}`;
    nodeGroup.position.set(spec.position.x, PLINTH_TOP_Y, spec.position.z);

    const pedMesh = new THREE.Mesh(pedestalGeom, brassMat);
    pedMesh.position.y = 0.08;
    pedMesh.castShadow = true;
    nodeGroup.add(pedMesh);

    const colorHex =
      spec.center === 'Gut'
        ? palette.gutColor
        : spec.center === 'Heart'
          ? palette.heartColor
          : palette.headColor;

    const beaconMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.28,
      metalness: 0.45,
      emissive: colorHex,
      emissiveIntensity: 0.16,
    });

    const beaconMesh = new THREE.Mesh(
      spec.isTriangle ? triangleBeaconGeom : hexadBeaconGeom,
      beaconMat,
    );
    beaconMesh.position.y = spec.isTriangle ? 0.34 : 0.29;
    beaconMesh.castShadow = true;
    nodeGroup.add(beaconMesh);

    const haloMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.4,
      metalness: 0.4,
      emissive: colorHex,
      emissiveIntensity: 0.12,
      side: THREE.DoubleSide,
    });
    const haloMesh = new THREE.Mesh(haloGeom, haloMat);
    haloMesh.position.y = 0.015;
    nodeGroup.add(haloMesh);

    const hitMesh = new THREE.Mesh(hitGeom, hitMat);
    hitMesh.position.y = 0.28;
    hitMesh.layers.set(1);
    hitMesh.userData = { coreType: spec.type, center: spec.center };
    nodeGroup.add(hitMesh);

    hitTargets.push(hitMesh);
    enneagramGroup.add(nodeGroup);

    nodeParts.set(spec.type, {
      spec,
      group: nodeGroup,
      pedestalMesh: pedMesh,
      beaconMesh,
      haloMesh,
      hitMesh,
      beaconMat,
      haloMat,
    });
  }

  // 4. Diamond Hourglass Sculptural Centerpiece (balanced over Point center axis)
  const axisHeight = HOURGLASS_HALF_HEIGHT * 2 + 0.32;
  const axisColGeom = new THREE.CylinderGeometry(0.026, 0.036, axisHeight, 12);
  const axisCol = new THREE.Mesh(axisColGeom, brassMat);
  axisCol.position.y = PLINTH_TOP_Y + axisHeight * 0.5;
  axisCol.castShadow = true;
  hourglassGroup.add(axisCol);

  const centerHubGeom = new THREE.CylinderGeometry(0.28, 0.34, 0.16, 18);
  const centerHub = new THREE.Mesh(centerHubGeom, brassMat);
  centerHub.position.y = PLINTH_TOP_Y + 0.08;
  centerHub.castShadow = true;
  hourglassGroup.add(centerHub);

  // Upper Diamond Cone (expands upward into broad faceted facet)
  const upperDiamondGeom = createDiamondHourglassHalfGeometry(
    HOURGLASS_HALF_HEIGHT,
    1.18,
    0.16,
  );
  const upperDiamond = new THREE.Mesh(upperDiamondGeom, hourglassUpperMat);
  upperDiamond.position.y = HOURGLASS_CENTER_Y;
  upperDiamond.castShadow = true;
  hourglassGroup.add(upperDiamond);

  const upperEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(upperDiamondGeom, 14),
    hourglassWireMat,
  );
  upperEdges.position.copy(upperDiamond.position);
  hourglassGroup.add(upperEdges);

  // Lower Inverted Diamond Cone (meets waist cleanly above plinth hub)
  const lowerDiamondGeom = createDiamondHourglassHalfGeometry(
    HOURGLASS_HALF_HEIGHT,
    1.18,
    0.16,
  );
  const lowerDiamond = new THREE.Mesh(lowerDiamondGeom, hourglassLowerMat);
  lowerDiamond.position.y = HOURGLASS_CENTER_Y;
  lowerDiamond.rotation.x = Math.PI;
  lowerDiamond.castShadow = true;
  hourglassGroup.add(lowerDiamond);

  const lowerEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(lowerDiamondGeom, 14),
    hourglassWireMat,
  );
  lowerEdges.position.copy(lowerDiamond.position);
  lowerEdges.rotation.x = Math.PI;
  hourglassGroup.add(lowerEdges);

  // Equatorial Waist Collar + Crown & Nadir Brass Rings
  const waistCollarGeom = new THREE.TorusGeometry(0.22, 0.036, 14, 48);
  waistCollarGeom.rotateX(Math.PI / 2);
  const waistCollar = new THREE.Mesh(waistCollarGeom, brassMat);
  waistCollar.position.y = HOURGLASS_CENTER_Y;
  hourglassGroup.add(waistCollar);

  const crownRingGeom = new THREE.TorusGeometry(1.19, 0.024, 12, 54);
  crownRingGeom.rotateX(Math.PI / 2);
  const upperCrownRing = new THREE.Mesh(crownRingGeom, triangleMat);
  upperCrownRing.position.y = HOURGLASS_CENTER_Y + HOURGLASS_HALF_HEIGHT * 0.72;
  hourglassGroup.add(upperCrownRing);

  const lowerCrownRing = new THREE.Mesh(crownRingGeom, brassMat);
  lowerCrownRing.position.y = HOURGLASS_CENTER_Y - HOURGLASS_HALF_HEIGHT * 0.72;
  hourglassGroup.add(lowerCrownRing);

  // 5. Archival Exhibit Display Plate (hosts default placard OR user's ephemeral image/video texture)
  mediaFrameGroup.position.set(0, PLINTH_TOP_Y, -(PLINTH_RADIUS + 1.05));
  mediaFrameGroup.rotation.x = -0.18;

  const standPostGeom = new THREE.CylinderGeometry(0.035, 0.05, 1.35, 12);
  const standPost = new THREE.Mesh(standPostGeom, brassMat);
  standPost.position.y = 0.65;
  mediaFrameGroup.add(standPost);

  const backingGeom = new THREE.BoxGeometry(2.58, 1.72, 0.07);
  const backingMesh = new THREE.Mesh(backingGeom, frameMat);
  backingMesh.position.y = 1.68;
  backingMesh.castShadow = true;
  mediaFrameGroup.add(backingMesh);

  const screenGeom = new THREE.PlaneGeometry(2.38, 1.54);
  const screenMesh = new THREE.Mesh(screenGeom, mediaScreenMat);
  screenMesh.position.set(0, 1.68, 0.04);
  screenMesh.name = 'exhibit-media-plane';
  mediaFrameGroup.add(screenMesh);

  root.add(plinthGroup, enneagramGroup, hourglassGroup, mediaFrameGroup);

  return {
    root,
    plinthGroup,
    enneagramGroup,
    hourglassGroup,
    mediaFrameGroup,
    points,
    nodeParts,
    hitTargets,
    materials: {
      plinthStoneMat,
      plinthRimMat,
      dialMat,
      brassMat,
      outerRingMat,
      triangleMat,
      hexadMat,
      hourglassUpperMat,
      hourglassLowerMat,
      hourglassWireMat,
      mediaScreenMat,
      frameMat,
    },
    defaultDialTexture,
    defaultPlacardTexture,
    centerColorFor: (center, activeTheme) => {
      const p = EXHIBITION_PALETTES[activeTheme];
      return center === 'Gut'
        ? p.gutColor
        : center === 'Heart'
          ? p.heartColor
          : p.headColor;
    },
  };
}
