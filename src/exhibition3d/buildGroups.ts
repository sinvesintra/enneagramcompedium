import * as THREE from 'three';
import type { CoreType } from '../types/enneagram';
import {
  type ExhibitionDimensionBundle,
  buildDimension,
  positionSelectionBeacon,
} from './buildDimension';
import { type ExhibitionModelBundle, buildModels } from './buildModels';
import {
  CENTER_POINTS,
  EXHIBITION_PALETTES,
  type ExhibitionFocusId,
  type ExhibitionThemeMode,
  HEXAD_SEQUENCE,
  TRIANGLE_SEQUENCE,
  createExhibitionPlacardTexture,
  createNodeLabelTexture,
  createPlinthDialTexture,
  getCenterForType,
} from './geometry3d';

export interface ExhibitionGroupHierarchy {
  stageGroup: THREE.Group;
  models: ExhibitionModelBundle;
  dimensions: ExhibitionDimensionBundle;
  groundPlane: THREE.Mesh;
  groundMat: THREE.MeshStandardMaterial;
}

const VALID_CORE_TYPES = new Set<CoreType>([
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
]);

export function isCoreTypeFocus(focus: ExhibitionFocusId): focus is CoreType {
  return VALID_CORE_TYPES.has(focus as CoreType);
}

export function buildGroups(
  theme: ExhibitionThemeMode,
  anisotropy = 4,
): ExhibitionGroupHierarchy {
  const palette = EXHIBITION_PALETTES[theme];
  const stageGroup = new THREE.Group();
  stageGroup.name = 'sinvesintra-3d-exhibition-stage';

  const models = buildModels(theme, anisotropy);
  const dimensions = buildDimension(models.points, theme);

  // Subtle architectural ground receiver plane for soft contact shadow grounding
  const groundGeom = new THREE.CircleGeometry(14, 64);
  groundGeom.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    color: palette.background,
    roughness: 0.96,
    metalness: 0.0,
  });
  const groundPlane = new THREE.Mesh(groundGeom, groundMat);
  groundPlane.position.y = -0.005;
  groundPlane.receiveShadow = true;
  groundPlane.visible = false;
  groundPlane.name = 'exhibition-ground-plane';

  stageGroup.add(groundPlane, models.root, dimensions.root);

  return {
    stageGroup,
    models,
    dimensions,
    groundPlane,
    groundMat,
  };
}

export function applyThemeToGroups(
  hierarchy: ExhibitionGroupHierarchy,
  theme: ExhibitionThemeMode,
  hasCustomMediaTexture: boolean,
  anisotropy = 4,
): void {
  const palette = EXHIBITION_PALETTES[theme];
  const { models, dimensions, groundMat } = hierarchy;
  const { materials } = models;

  groundMat.color.setHex(palette.background);
  materials.plinthStoneMat.color.setHex(palette.plinthStone);
  materials.plinthRimMat.color.setHex(palette.plinthEdge);
  materials.brassMat.color.setHex(palette.brass);
  materials.outerRingMat.color.setHex(palette.brassBright);
  materials.triangleMat.color.setHex(palette.crimson);
  materials.triangleMat.emissive.setHex(palette.crimson);
  materials.hexadMat.color.setHex(palette.brass);
  materials.diamondFacetMat.color.setHex(palette.crystal);
  materials.diamondFacetMat.emissive.setHex(palette.crystalEmissive);
  materials.hourglassUpperMat.color.setHex(palette.crystal);
  materials.hourglassUpperMat.emissive.setHex(palette.crystalEmissive);
  materials.hourglassLowerMat.color.setHex(palette.crystal);
  materials.hourglassLowerMat.emissive.setHex(palette.crystalEmissive);
  materials.hourglassWireMat.color.set(palette.dialInk);
  materials.edgeStrutMat.color.set(palette.dialInk);
  materials.nodeSphereMat.color.setHex(theme === 'dark' ? 0x222222 : 0x14110e);
  materials.frameMat.color.setHex(palette.plinthEdge);

  // Refresh dial texture for current paper theme
  const nextDial = createPlinthDialTexture(theme);
  nextDial.anisotropy = anisotropy;
  const prevDial = models.defaultDialTexture;
  materials.dialMat.map = nextDial;
  materials.dialMat.needsUpdate = true;
  models.defaultDialTexture = nextDial;
  prevDial.dispose();

  // Refresh default placard texture if no ephemeral user image/video is mounted
  const nextPlacard = createExhibitionPlacardTexture(theme);
  nextPlacard.anisotropy = anisotropy;
  const prevPlacard = models.defaultPlacardTexture;
  models.defaultPlacardTexture = nextPlacard;
  if (!hasCustomMediaTexture) {
    materials.mediaScreenMat.map = nextPlacard;
    materials.mediaScreenMat.needsUpdate = true;
  }
  prevPlacard.dispose();

  dimensions.arcMaterials.Gut.color.setHex(palette.gutColor);
  dimensions.arcMaterials.Heart.color.setHex(palette.heartColor);
  dimensions.arcMaterials.Head.color.setHex(palette.headColor);
  dimensions.strutMat.color.setHex(palette.guideLine);
  dimensions.waistMat.color.setHex(palette.guideLine);
  dimensions.selectionRingMat.color.setHex(palette.crimsonBright);
  dimensions.selectionRingMat.emissive.setHex(palette.crimsonBright);
  dimensions.selectionBeamMat.color.setHex(palette.crimsonBright);

  for (const [, node] of models.nodeParts) {
    const colorHex = models.centerColorFor(node.spec.center, theme);
    node.beaconMat.emissive.setHex(colorHex);
    node.haloMat.color.setHex(colorHex);
    node.haloMat.emissive.setHex(colorHex);

    if (node.sprite) {
      const prevTex = node.sprite.material.map;
      const nextTex = createNodeLabelTexture(node.spec.type, theme);
      nextTex.anisotropy = anisotropy;
      node.sprite.material.map = nextTex;
      node.sprite.material.needsUpdate = true;
      prevTex?.dispose();
    }
  }
}

export function applyFocusToGroups(
  hierarchy: ExhibitionGroupHierarchy,
  focus: ExhibitionFocusId,
  hoveredCore: CoreType | null,
  showGuides: boolean,
): void {
  const { models, dimensions } = hierarchy;
  dimensions.root.visible = showGuides;

  const activeCore = isCoreTypeFocus(focus) ? focus : null;
  const activeCenter =
    focus === 'gut'
      ? 'Gut'
      : focus === 'heart'
        ? 'Heart'
        : focus === 'head'
          ? 'Head'
          : activeCore
            ? getCenterForType(activeCore)
            : null;

  positionSelectionBeacon(dimensions, models.points, activeCore);

  // Highlight node beacons matching active focus/hover
  for (const [core, node] of models.nodeParts) {
    let highlighted = false;
    let dimmed = false;

    if (activeCore) {
      highlighted = core === activeCore;
      dimmed = !highlighted;
    } else if (activeCenter) {
      highlighted = CENTER_POINTS[activeCenter].includes(core);
      dimmed = !highlighted;
    } else if (focus === 'triangle') {
      highlighted = TRIANGLE_SEQUENCE.includes(core);
      dimmed = !highlighted;
    } else if (focus === 'hexad') {
      highlighted = HEXAD_SEQUENCE.includes(core);
      dimmed = !highlighted;
    }

    const isHovered = hoveredCore === core;
    const targetScale = highlighted
      ? 1.34
      : isHovered
        ? 1.2
        : dimmed
          ? 0.88
          : 1;

    node.beaconMesh.scale.setScalar(targetScale);
    node.beaconMat.emissiveIntensity = highlighted
      ? 0.65
      : isHovered
        ? 0.42
        : dimmed
          ? 0.06
          : 0.16;
    node.haloMat.emissiveIntensity = highlighted
      ? 0.58
      : isHovered
        ? 0.36
        : 0.1;

    if (node.sprite) {
      const baseScale = core === '9' ? 0.46 : 0.42;
      const spriteScale = highlighted
        ? baseScale * 1.25
        : isHovered
          ? baseScale * 1.15
          : dimmed
            ? baseScale * 0.92
            : baseScale;
      node.sprite.scale.set(spriteScale, spriteScale, 1);
    }
  }

  // Highlight diamond crystal hull emphasis
  models.materials.diamondFacetMat.opacity =
    focus === 'hourglass'
      ? 0.66
      : focus === 'triangle' || focus === 'hexad'
        ? 0.46
        : 0.54;
  models.materials.hourglassWireMat.opacity =
    focus === 'hourglass' ? 0.9 : 0.68;

  // Highlight Center Triad Boundaries (hidden in default Diamond view to keep silhouette clean)
  (['Gut', 'Heart', 'Head'] as const).forEach((center) => {
    dimensions.centerArcs[center].visible = focus !== 'hourglass';
    const mat = dimensions.arcMaterials[center];
    mat.opacity = !activeCenter
      ? 0.65
      : activeCenter === center
        ? 0.98
        : 0.22;
  });
}

export function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const withGeom = obj as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (withGeom.geometry) {
      geometries.add(withGeom.geometry);
    }
    if (withGeom.material) {
      if (Array.isArray(withGeom.material)) {
        withGeom.material.forEach((m) => materials.add(m));
      } else {
        materials.add(withGeom.material);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    const matRecord = m as unknown as Record<string, unknown>;
    const mapKeys = [
      'map',
      'normalMap',
      'roughnessMap',
      'metalnessMap',
      'aoMap',
      'emissiveMap',
      'alphaMap',
      'envMap',
    ];
    for (const key of mapKeys) {
      const tex = matRecord[key];
      if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
        (tex as THREE.Texture).dispose();
      }
    }
    m.dispose();
  });
}
