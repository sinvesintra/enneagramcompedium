import * as THREE from 'three';
import type { CoreType } from '../types/enneagram';
import type { CenterName } from '../lib/libraryStore';
import {
  DIAMOND_DEPTH,
  DIAMOND_HALF_HEIGHT,
  DIAMOND_HALF_WIDTH,
  EXHIBITION_PALETTES,
  type EnneagramPointSpec,
  type ExhibitionThemeMode,
  HEXAD_SEQUENCE,
  HOURGLASS_CENTER_Y,
  PLINTH_RADIUS,
  PLINTH_TOP_Y,
  TRIANGLE_SEQUENCE,
  buildEnneagramPoints,
  createDashedSegmentLine,
  createDiamondFacetHullGeometry,
  createExhibitionPlacardTexture,
  createNodeLabelTexture,
  createPlinthDialTexture,
  getNodeSpriteOffset,
  getPointByType,
} from './geometry3d';

export interface CoreNodeParts {
  spec: EnneagramPointSpec;
  group: THREE.Group;
  pedestalMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  sprite?: THREE.Sprite;
  beaconMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshStandardMaterial;
  outlineMat?: THREE.MeshBasicMaterial;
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
    perimeterLineMat: THREE.LineBasicMaterial;
    hexadLineMat: THREE.LineBasicMaterial;
    triangleLineMat: THREE.LineBasicMaterial;
    hourglassUpperMat: THREE.MeshPhysicalMaterial;
    hourglassLowerMat: THREE.MeshPhysicalMaterial;
    mediaScreenMat: THREE.MeshStandardMaterial;
    frameMat: THREE.MeshStandardMaterial;
    diamondFacetMat: THREE.MeshPhysicalMaterial;
    nodeSphereMat: THREE.MeshStandardMaterial;
    whiteBadgeMat: THREE.MeshStandardMaterial;
  };
  defaultDialTexture: THREE.CanvasTexture;
  defaultPlacardTexture: THREE.CanvasTexture;
  centerColorFor: (center: CenterName, theme: ExhibitionThemeMode) => number;
}

function createEditorialLineMaterial(
  color: THREE.ColorRepresentation,
  opacity: number,
): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

function createClosedSequenceLine(
  points: EnneagramPointSpec[],
  sequence: readonly CoreType[],
  material: THREE.LineBasicMaterial,
  name: string,
): THREE.Line {
  const linePoints = sequence.map(
    (type) => getPointByType(points, type).position,
  );
  linePoints.push(linePoints[0]);
  const geometry = new THREE.BufferGeometry().setFromPoints(linePoints);
  const line = new THREE.Line(geometry, material);
  line.name = name;
  line.renderOrder = 5;
  return line;
}

function createPerimeterLine(
  perimeter: EnneagramPointSpec[],
  material: THREE.LineBasicMaterial,
): THREE.LineSegments {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i];
    const b = perimeter[(i + 1) % perimeter.length];
    if (
      (a.type === '4' && b.type === '6') ||
      (a.type === '6' && b.type === '4')
    ) {
      continue;
    }
    points.push(a.position, b.position);
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.LineSegments(geometry, material);
  line.name = 'enneagram-outer-perimeter';
  line.renderOrder = 6;
  return line;
}

export function buildModels(
  theme: ExhibitionThemeMode,
  anisotropy = 4,
): ExhibitionModelBundle {
  const palette = EXHIBITION_PALETTES[theme];
  const root = new THREE.Group();
  root.name = 'sinvesintra-diamond-exhibition-models';

  const plinthGroup = new THREE.Group();
  plinthGroup.name = 'plinth-assembly';

  const enneagramGroup = new THREE.Group();
  enneagramGroup.name = 'diamond-framework-assembly';

  const hourglassGroup = new THREE.Group();
  hourglassGroup.name = 'diamond-crystal-assembly';

  const mediaFrameGroup = new THREE.Group();
  mediaFrameGroup.name = 'archival-placard-easel';

  // Shared Materials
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

  // Translucent diamond crystal facet material
  const diamondFacetMat = new THREE.MeshPhysicalMaterial({
    color: palette.crystal,
    roughness: 0.28,
    metalness: 0,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.34,
    transmission: 0.16,
    thickness: 0.34,
    ior: 1.28,
    attenuationColor: new THREE.Color(palette.crystal),
    attenuationDistance: 3.8,
    emissive: palette.crystalEmissive,
    emissiveIntensity: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Aliases for backward compatibility in group animators
  const hourglassUpperMat = diamondFacetMat;
  const hourglassLowerMat = diamondFacetMat;

  const perimeterLineMat = createEditorialLineMaterial(palette.dialInk, 0.92);
  const hexadLineMat = createEditorialLineMaterial(palette.brass, 0.74);
  const triangleLineMat = createEditorialLineMaterial(palette.crimson, 0.84);

  const nodeSphereMat = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? 0x222222 : 0x14110e,
    roughness: 0.28,
    metalness: 0.45,
  });

  const whiteBadgeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.08,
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

  // 1. Plinth Assembly (multi-stepped architectural plinth + dial disc + ground finial)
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

  const bezelGeom = new THREE.TorusGeometry(
    PLINTH_RADIUS * 0.985,
    0.032,
    16,
    84,
  );
  bezelGeom.rotateX(Math.PI / 2);
  const bezelMesh = new THREE.Mesh(bezelGeom, brassMat);
  bezelMesh.position.y = PLINTH_TOP_Y;
  bezelMesh.castShadow = true;
  plinthGroup.add(bezelMesh);

  // Sleek mounting spindle collar anchoring bottom nadir (Point 8) to the plinth
  const groundSpindleGeom = new THREE.CylinderGeometry(0.045, 0.13, 0.11, 24);
  const groundSpindle = new THREE.Mesh(groundSpindleGeom, brassMat);
  groundSpindle.position.y = PLINTH_TOP_Y + 0.055;
  groundSpindle.castShadow = true;
  plinthGroup.add(groundSpindle);

  // 2. Points & Coordinates for the 9 Nodes
  const points = buildEnneagramPoints(
    HOURGLASS_CENTER_Y,
    DIAMOND_HALF_HEIGHT,
    DIAMOND_HALF_WIDTH,
  );

  const pt1 = getPointByType(points, '1');
  const pt2 = getPointByType(points, '2');
  const pt3 = getPointByType(points, '3');
  const pt4 = getPointByType(points, '4');
  const pt5 = getPointByType(points, '5');
  const pt6 = getPointByType(points, '6');
  const pt7 = getPointByType(points, '7');
  const pt8 = getPointByType(points, '8');

  // 3. Diamond Bipyramid Sculptural Centerpiece (Translucent Faceted Hull)
  const hullGeom = createDiamondFacetHullGeometry(
    HOURGLASS_CENTER_Y,
    DIAMOND_HALF_HEIGHT,
    DIAMOND_HALF_WIDTH,
    DIAMOND_DEPTH,
  );
  const hullMesh = new THREE.Mesh(hullGeom, diamondFacetMat);
  hullMesh.castShadow = true;
  hourglassGroup.add(hullMesh);

  // 4. Structural Edges & Connecting Chords
  // Outer perimeter silhouette loop: 1 -> 7 -> 4 -> 6 -> 8 -> 2 -> 5 -> 3 -> 1
  const perimeterSequence: EnneagramPointSpec[] = [
    pt1,
    pt7,
    pt4,
    pt6,
    pt8,
    pt2,
    pt5,
    pt3,
  ];

  const perimeterLine = createPerimeterLine(
    perimeterSequence,
    perimeterLineMat,
  );
  enneagramGroup.add(perimeterLine);

  const hexadLine = createClosedSequenceLine(
    points,
    HEXAD_SEQUENCE,
    hexadLineMat,
    'enneagram-hexad-chords',
  );
  enneagramGroup.add(hexadLine);

  const triangleLine = createClosedSequenceLine(
    points,
    TRIANGLE_SEQUENCE,
    triangleLineMat,
    'enneagram-triangle-chords',
  );
  enneagramGroup.add(triangleLine);

  // Central vertical dashed axis: 1 down through 9 to 8
  const vertDashedAxis = createDashedSegmentLine(
    pt1.position,
    pt8.position,
    palette.dashLine,
    0.075,
    0.055,
  );
  vertDashedAxis.name = 'dashed-vertical-axis-1-8';
  enneagramGroup.add(vertDashedAxis);

  // Central equatorial horizontal dashed axis: 5 through 9 to 4
  const horizDashedAxis = createDashedSegmentLine(
    pt5.position,
    pt4.position,
    palette.dashLine,
    0.075,
    0.055,
  );
  horizDashedAxis.name = 'dashed-horizontal-axis-5-4';
  enneagramGroup.add(horizDashedAxis);

  // Horizontal dashed cross-ties:
  // Upper tier: Point 3 <-----> Point 7
  const upperDashedLine = createDashedSegmentLine(
    pt3.position,
    pt7.position,
    palette.dashLine,
    0.075,
    0.055,
  );
  upperDashedLine.name = 'dashed-cross-tie-3-7';
  enneagramGroup.add(upperDashedLine);

  // Lower tier: Point 2 <-----> Point 6
  const lowerDashedLine = createDashedSegmentLine(
    pt2.position,
    pt6.position,
    palette.dashLine,
    0.075,
    0.055,
  );
  lowerDashedLine.name = 'dashed-cross-tie-2-6';
  enneagramGroup.add(lowerDashedLine);

  // 5. Nine Core Point Beacons, Badges, Numeral Sprites & Click Targets
  const nodeParts = new Map<CoreType, CoreNodeParts>();
  const hitTargets: THREE.Mesh[] = [];

  const sphereBeaconGeom = new THREE.SphereGeometry(0.058, 32, 32);
  const haloGeom = new THREE.RingGeometry(0.12, 0.17, 24);
  haloGeom.rotateX(-Math.PI / 2);

  const badgeCoinGeom = new THREE.CylinderGeometry(0.16, 0.16, 0.025, 36);
  badgeCoinGeom.rotateX(Math.PI / 2);
  const badgeBezelGeom = new THREE.TorusGeometry(0.165, 0.01, 12, 36);

  const hitGeom = new THREE.SphereGeometry(0.32, 12, 12);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  for (const spec of points) {
    const nodeGroup = new THREE.Group();
    nodeGroup.name = `core-point-${spec.type}`;
    nodeGroup.position.copy(spec.position);

    const colorHex =
      spec.center === 'Gut'
        ? palette.gutColor
        : spec.center === 'Heart'
          ? palette.heartColor
          : palette.headColor;

    const beaconMat = new THREE.MeshPhysicalMaterial({
      color: spec.type === '9' ? 0xffffff : palette.dialInk,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      emissive: colorHex,
      emissiveIntensity: 0.1,
    });

    const haloMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.4,
      metalness: 0.3,
      emissive: colorHex,
      emissiveIntensity: 0.15,
      side: THREE.DoubleSide,
    });

    let beaconMesh: THREE.Mesh;
    let pedMesh: THREE.Mesh;
    let outlineMat: THREE.MeshBasicMaterial | undefined;

    if (spec.type === '9') {
      // Point 9: White circular badge disc in the exact center
      beaconMesh = new THREE.Mesh(badgeCoinGeom, whiteBadgeMat);
      beaconMesh.visible = false;
      nodeGroup.add(beaconMesh);

      const bezelMeshDisc = new THREE.Mesh(badgeBezelGeom, brassMat);
      bezelMeshDisc.visible = false;
      nodeGroup.add(bezelMeshDisc);

      pedMesh = bezelMeshDisc;
    } else {
      // Points 1 to 8: Clean dark vertex spheres
      beaconMesh = new THREE.Mesh(sphereBeaconGeom, beaconMat);
      beaconMesh.castShadow = true;
      outlineMat = new THREE.MeshBasicMaterial({
        color: palette.dialInk,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const outlineMesh = new THREE.Mesh(sphereBeaconGeom, outlineMat);
      outlineMesh.scale.setScalar(1.12);
      outlineMesh.renderOrder = 1;
      beaconMesh.add(outlineMesh);
      nodeGroup.add(beaconMesh);

      const miniCollarGeom = new THREE.TorusGeometry(0.088, 0.014, 12, 24);
      miniCollarGeom.rotateX(Math.PI / 2);
      pedMesh = new THREE.Mesh(miniCollarGeom, brassMat);
      pedMesh.visible = false;
      nodeGroup.add(pedMesh);
    }

    const haloMesh = new THREE.Mesh(haloGeom, haloMat);
    haloMesh.position.y = 0.01;
    haloMesh.visible = false;
    nodeGroup.add(haloMesh);

    // Procedural Broadsheet Numeral Sprite
    const labelTex = createNodeLabelTexture(spec.type, theme);
    labelTex.anisotropy = anisotropy;
    const spriteMat = new THREE.SpriteMaterial({
      map: labelTex,
      transparent: true,
      depthTest: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    const spriteScale = spec.type === '9' ? 0.46 : 0.42;
    sprite.scale.set(spriteScale, spriteScale, 1);
    const spriteOffset = getNodeSpriteOffset(spec.type);
    sprite.position.copy(spriteOffset);
    nodeGroup.add(sprite);

    // Click & hover raycast hit target on Layer 1
    const hitMesh = new THREE.Mesh(hitGeom, hitMat);
    hitMesh.position.set(0, 0, 0);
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
      sprite,
      beaconMat,
      haloMat,
      outlineMat,
    });
  }

  // 6. Archival Exhibit Display Plate (hosts default placard OR user's ephemeral texture)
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

  plinthGroup.visible = false;
  mediaFrameGroup.visible = false;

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
      perimeterLineMat,
      hexadLineMat,
      triangleLineMat,
      hourglassUpperMat,
      hourglassLowerMat,
      mediaScreenMat,
      frameMat,
      diamondFacetMat,
      nodeSphereMat,
      whiteBadgeMat,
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
