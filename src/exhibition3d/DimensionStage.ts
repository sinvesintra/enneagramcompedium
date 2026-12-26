import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import type { CoreType } from '../types/enneagram';
import {
  DIAMOND_APEX_DEPTH,
  DIAMOND_DASHED_EDGES,
  DIAMOND_INTERNAL_EDGES,
  DIAMOND_LABEL_OFFSET,
  DIAMOND_OUTER_EDGES,
  DIAMOND_POSITIONS,
  DIAMOND_SHELL_RING,
  DIMENSION_CORE_ORDER,
  DIMENSION_PALETTES,
  type DimensionSubgroupSelection,
  type DimensionTriadMode,
  ENNEAGRAM_CIRCLE_RADIUS,
  ENNEAGRAM_HEXAD_LOOP,
  ENNEAGRAM_LABEL_OFFSET,
  ENNEAGRAM_POSITIONS,
  ENNEAGRAM_TRIANGLE_LOOP,
  createDimensionLabelTexture,
  easeInOutSine,
  getDimensionTriadModeSpec,
  getTypeColorForMode,
} from './dimensionGeometry';
import { type ExhibitionThemeMode } from './geometry3d';

export interface DimensionStageOptions {
  container: HTMLElement;
  theme?: ExhibitionThemeMode;
  initialMorph?: number;
  initialPlaying?: boolean;
  initialTriadMode?: DimensionTriadMode;
  initialSubgroup?: DimensionSubgroupSelection;
  initialSelectedNode?: CoreType | null;
  onSelectNode?: (core: CoreType | null) => void;
  onHoverNode?: (core: CoreType | null) => void;
  onMorphPercentChange?: (percent: number) => void;
  onContextLost?: () => void;
}

interface NodeVisual {
  type: CoreType;
  sphere: THREE.Mesh;
  sphereMat: THREE.MeshStandardMaterial;
  hitProxy: THREE.Mesh;
  axisStem: THREE.Line;
  axisStemMat: THREE.LineBasicMaterial;
  selectRing: THREE.Mesh;
  selectRingMat: THREE.MeshBasicMaterial;
  labelSprite: THREE.Sprite;
  labelMat: THREE.SpriteMaterial;
  basePos: THREE.Vector3;
  finalPos: THREE.Vector3;
  axisDir: THREE.Vector3;
  extendAmount: number;
}

interface TriadOverlayVisual {
  fillMesh: THREE.Mesh;
  fillMat: THREE.MeshBasicMaterial;
  fillPositions: Float32Array;
  borderLine: THREE.LineLoop;
  borderMat: THREE.LineBasicMaterial;
  borderPositions: Float32Array;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 0, 7.6);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);
const DASH_COUNT_PER_CHORD = 18;
const CIRCLE_SEGMENTS = 72;
const SHELL_TRIANGLES = DIAMOND_SHELL_RING.length * 2; // front + back fan

// Reusable module-scope math scratchpads (zero GC in render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vOffset = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _colorScratch = new THREE.Color();

export function detectDimensionWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl2') ||
      probe.getContext('webgl') ||
      probe.getContext('experimental-webgl');
    if (!gl) return { supported: false, isSoftwareGl: false };

    let rendererName = '';
    try {
      const ext = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        rendererName = String(
          (gl as WebGLRenderingContext).getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '',
        );
      }
    } catch {
      rendererName = '';
    }

    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
    try {
      (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore cleanup errors
    }
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export class DimensionStage {
  private readonly container: HTMLElement;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envTarget: THREE.WebGLRenderTarget;
  private readonly roomEnv: RoomEnvironment;
  private readonly isSoftwareGl: boolean;

  private readonly modelRoot = new THREE.Group();
  private readonly exportGroup = new THREE.Group();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly hitTargets: THREE.Mesh[] = [];
  private readonly nodes: Record<CoreType, NodeVisual>;

  // Morphable core geometry objects
  private readonly shellMesh: THREE.Mesh;
  private readonly shellMat: THREE.MeshPhysicalMaterial;
  private readonly shellPositions: Float32Array;

  private readonly outerDiamondLine: THREE.LineSegments;
  private readonly outerDiamondMat: THREE.LineBasicMaterial;
  private readonly outerDiamondPositions: Float32Array;

  private readonly internalDiamondLine: THREE.LineSegments;
  private readonly internalDiamondMat: THREE.LineBasicMaterial;
  private readonly internalDiamondPositions: Float32Array;

  private readonly dashedChordsLine: THREE.LineSegments;
  private readonly dashedChordsMat: THREE.LineBasicMaterial;
  private readonly dashedChordsPositions: Float32Array;

  private readonly circleLoop: THREE.LineLoop;
  private readonly circleMat: THREE.LineBasicMaterial;

  private readonly triangleLoop: THREE.LineLoop;
  private readonly triangleMat: THREE.LineBasicMaterial;
  private readonly trianglePositions: Float32Array;

  private readonly hexadLoop: THREE.LineLoop;
  private readonly hexadMat: THREE.LineBasicMaterial;
  private readonly hexadPositions: Float32Array;

  private readonly node9DiscSprite: THREE.Sprite;
  private readonly node9DiscMat: THREE.SpriteMaterial;

  private readonly triadOverlays: TriadOverlayVisual[] = [];

  private readonly desiredCameraPos = DEFAULT_CAMERA_POS.clone();
  private readonly desiredTarget = DEFAULT_TARGET.clone();

  private theme: ExhibitionThemeMode;
  private triadMode: DimensionTriadMode;
  private subgroup: DimensionSubgroupSelection;
  private selectedNode: CoreType | null;
  private hoveredNode: CoreType | null = null;

  private morph = 0; // 0 = Diamond, 1 = Enneagram
  private targetMorph = 0;
  private isPlaying = false;
  private oscPhase = 0; // drives smooth back-and-forth oscillation
  private lastReportedPercent = -1;
  private cameraTransitionActive = false;

  private resizeObserver: ResizeObserver | null = null;
  private frameId = 0;
  private lastTickMs = performance.now();
  private lastHoverMs = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private disposed = false;
  private contextLost = false;
  private renderBusy = false;
  private renderDirty = false;
  private loopActive = false;

  private readonly onSelectNode?: (core: CoreType | null) => void;
  private readonly onHoverNode?: (core: CoreType | null) => void;
  private readonly onMorphPercentChange?: (percent: number) => void;
  private readonly onContextLost?: () => void;

  constructor(options: DimensionStageOptions) {
    this.container = options.container;
    this.theme = options.theme ?? 'light';
    this.morph = Math.max(0, Math.min(1, options.initialMorph ?? 0));
    this.targetMorph = this.morph;
    this.oscPhase = Math.acos(1 - 2 * this.morph) || 0;
    this.isPlaying = options.initialPlaying ?? false;
    this.triadMode = options.initialTriadMode ?? 'off';
    this.subgroup = options.initialSubgroup ?? 'all';
    this.selectedNode = options.initialSelectedNode ?? null;
    this.onSelectNode = options.onSelectNode;
    this.onHoverNode = options.onHoverNode;
    this.onMorphPercentChange = options.onMorphPercentChange;
    this.onContextLost = options.onContextLost;

    const cap = detectDimensionWebGL();
    if (!cap.supported) {
      throw new Error('WebGL unavailable');
    }
    this.isSoftwareGl = cap.isSoftwareGl;

    const width = Math.max(120, this.container.clientWidth || 720);
    const height = Math.max(120, this.container.clientHeight || 520);
    const palette = DIMENSION_PALETTES[this.theme];

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(palette.canvasBgHex);
    this.scene.fog = new THREE.Fog(palette.fogHex, 14, 34);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    this.camera.position.copy(DEFAULT_CAMERA_POS);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'grab';
    this.container.appendChild(canvas);

    // Procedural studio reflection environment for subtle translucent sheen
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.roomEnv = new RoomEnvironment();
    this.envTarget = this.pmremGenerator.fromScene(this.roomEnv, 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.72;

    // Warm key + cool hemisphere fill + crisp rim light
    const hemi = new THREE.HemisphereLight(0xeef3f9, 0x766959, 0.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff6e8, 1.5);
    key.position.set(5.2, 6.4, 7.0);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xd2e0f0, 0.75);
    rim.position.set(-5.0, -3.5, -5.8);
    this.scene.add(rim);

    this.modelRoot.name = 'DimensionRoot';
    this.exportGroup.name = 'DimensionExport';
    this.modelRoot.add(this.exportGroup);
    this.scene.add(this.modelRoot);

    // 1. Translucent sculpted Diamond Shell (front & back 8-triangle fans)
    this.shellPositions = new Float32Array(SHELL_TRIANGLES * 3 * 3);
    const shellGeom = new THREE.BufferGeometry();
    shellGeom.setAttribute('position', new THREE.BufferAttribute(this.shellPositions, 3));
    this.shellMat = new THREE.MeshPhysicalMaterial({
      color: palette.shellFillHex,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.52,
      clearcoatRoughness: 0.28,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.shellMesh = new THREE.Mesh(shellGeom, this.shellMat);
    this.shellMesh.name = 'DimensionShell';
    this.shellMesh.renderOrder = 1;
    this.exportGroup.add(this.shellMesh);

    // 2. Diamond Outer Frame Lines
    this.outerDiamondPositions = new Float32Array(DIAMOND_OUTER_EDGES.length * 2 * 3);
    const outerGeom = new THREE.BufferGeometry();
    outerGeom.setAttribute('position', new THREE.BufferAttribute(this.outerDiamondPositions, 3));
    this.outerDiamondMat = new THREE.LineBasicMaterial({
      color: palette.inkHex,
      transparent: true,
      opacity: 0.92,
    });
    this.outerDiamondLine = new THREE.LineSegments(outerGeom, this.outerDiamondMat);
    this.outerDiamondLine.name = 'DiamondOuterEdges';
    this.outerDiamondLine.renderOrder = 3;
    this.exportGroup.add(this.outerDiamondLine);

    // 3. Diamond Internal Spine & Diagonals converging to 9
    this.internalDiamondPositions = new Float32Array(DIAMOND_INTERNAL_EDGES.length * 2 * 3);
    const internalGeom = new THREE.BufferGeometry();
    internalGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(this.internalDiamondPositions, 3),
    );
    this.internalDiamondMat = new THREE.LineBasicMaterial({
      color: palette.shellEdgeHex,
      transparent: true,
      opacity: 0.65,
    });
    this.internalDiamondLine = new THREE.LineSegments(internalGeom, this.internalDiamondMat);
    this.internalDiamondLine.name = 'DiamondInternalEdges';
    this.internalDiamondLine.renderOrder = 2;
    this.exportGroup.add(this.internalDiamondLine);

    // 4. Horizontal Dashed Lines (3-7 and 2-6) built as explicit morphable segments
    this.dashedChordsPositions = new Float32Array(
      DIAMOND_DASHED_EDGES.length * DASH_COUNT_PER_CHORD * 2 * 3,
    );
    const dashedGeom = new THREE.BufferGeometry();
    dashedGeom.setAttribute('position', new THREE.BufferAttribute(this.dashedChordsPositions, 3));
    this.dashedChordsMat = new THREE.LineBasicMaterial({
      color: palette.dashedHex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.dashedChordsLine = new THREE.LineSegments(dashedGeom, this.dashedChordsMat);
    this.dashedChordsLine.name = 'DiamondDashedChords';
    this.dashedChordsLine.renderOrder = 4;
    this.exportGroup.add(this.dashedChordsLine);

    // 5. Enneagram Outer Circle Ring
    const circlePts = new Float32Array(CIRCLE_SEGMENTS * 3);
    for (let i = 0; i < CIRCLE_SEGMENTS; i += 1) {
      const a = (i / CIRCLE_SEGMENTS) * Math.PI * 2;
      circlePts[i * 3] = Math.cos(a) * ENNEAGRAM_CIRCLE_RADIUS;
      circlePts[i * 3 + 1] = Math.sin(a) * ENNEAGRAM_CIRCLE_RADIUS;
      circlePts[i * 3 + 2] = 0;
    }
    const circleGeom = new THREE.BufferGeometry();
    circleGeom.setAttribute('position', new THREE.BufferAttribute(circlePts, 3));
    this.circleMat = new THREE.LineBasicMaterial({
      color: palette.inkHex,
      transparent: true,
      opacity: 0,
    });
    this.circleLoop = new THREE.LineLoop(circleGeom, this.circleMat);
    this.circleLoop.name = 'EnneagramOuterCircle';
    this.circleLoop.renderOrder = 3;
    this.exportGroup.add(this.circleLoop);

    // 6. Enneagram Inner 3-6-9 Triangle
    this.trianglePositions = new Float32Array(ENNEAGRAM_TRIANGLE_LOOP.length * 3);
    const triGeom = new THREE.BufferGeometry();
    triGeom.setAttribute('position', new THREE.BufferAttribute(this.trianglePositions, 3));
    this.triangleMat = new THREE.LineBasicMaterial({
      color: palette.inkHex,
      transparent: true,
      opacity: 0,
    });
    this.triangleLoop = new THREE.LineLoop(triGeom, this.triangleMat);
    this.triangleLoop.name = 'EnneagramTriangle369';
    this.triangleLoop.renderOrder = 4;
    this.exportGroup.add(this.triangleLoop);

    // 7. Enneagram Inner 1-4-2-8-5-7 Hexad
    this.hexadPositions = new Float32Array(ENNEAGRAM_HEXAD_LOOP.length * 3);
    const hexGeom = new THREE.BufferGeometry();
    hexGeom.setAttribute('position', new THREE.BufferAttribute(this.hexadPositions, 3));
    this.hexadMat = new THREE.LineBasicMaterial({
      color: palette.inkHex,
      transparent: true,
      opacity: 0,
    });
    this.hexadLoop = new THREE.LineLoop(hexGeom, this.hexadMat);
    this.hexadLoop.name = 'EnneagramHexad';
    this.hexadLoop.renderOrder = 4;
    this.exportGroup.add(this.hexadLoop);

    // 8. Three Reusable Triad Highlight Overlays (morphing triangles + tinted fills)
    for (let i = 0; i < 3; i += 1) {
      const fillPositions = new Float32Array(3 * 3);
      const fillGeom = new THREE.BufferGeometry();
      fillGeom.setAttribute('position', new THREE.BufferAttribute(fillPositions, 3));
      const fillMat = new THREE.MeshBasicMaterial({
        color: palette.inkHex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const fillMesh = new THREE.Mesh(fillGeom, fillMat);
      fillMesh.name = `TriadOverlayFill_${i}`;
      fillMesh.visible = false;
      fillMesh.renderOrder = 2;
      this.exportGroup.add(fillMesh);

      const borderPositions = new Float32Array(3 * 3);
      const borderGeom = new THREE.BufferGeometry();
      borderGeom.setAttribute('position', new THREE.BufferAttribute(borderPositions, 3));
      const borderMat = new THREE.LineBasicMaterial({
        color: palette.inkHex,
        transparent: true,
        opacity: 0,
      });
      const borderLine = new THREE.LineLoop(borderGeom, borderMat);
      borderLine.name = `TriadOverlayBorder_${i}`;
      borderLine.visible = false;
      borderLine.renderOrder = 5;
      this.exportGroup.add(borderLine);

      this.triadOverlays.push({
        fillMesh,
        fillMat,
        fillPositions,
        borderLine,
        borderMat,
        borderPositions,
      });
    }

    // 9. Interactive Numbered Nodes (1-9) + Extension Stems + Serif Labels
    const sphereGeom = new THREE.SphereGeometry(0.088, 24, 24);
    const hitGeom = new THREE.SphereGeometry(0.28, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const ringGeom = new THREE.RingGeometry(0.14, 0.185, 32);

    const nodesRecord = {} as Record<CoreType, NodeVisual>;
    for (const type of DIMENSION_CORE_ORDER) {
      const sphereMat = new THREE.MeshStandardMaterial({
        color: palette.inkHex,
        roughness: 0.42,
        metalness: 0.12,
      });
      const sphere = new THREE.Mesh(sphereGeom, sphereMat);
      sphere.name = `Node_${type}`;
      sphere.renderOrder = 6;
      this.exportGroup.add(sphere);

      const hitProxy = new THREE.Mesh(hitGeom, hitMat);
      hitProxy.layers.set(1);
      hitProxy.userData = { coreType: type };
      this.modelRoot.add(hitProxy);
      this.hitTargets.push(hitProxy);

      const stemGeom = new THREE.BufferGeometry();
      stemGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const axisStemMat = new THREE.LineBasicMaterial({
        color: palette.accentNavyHex,
        transparent: true,
        opacity: 0,
      });
      const axisStem = new THREE.Line(stemGeom, axisStemMat);
      axisStem.visible = false;
      axisStem.renderOrder = 5;
      this.modelRoot.add(axisStem);

      const selectRingMat = new THREE.MeshBasicMaterial({
        color: palette.accentNavyHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const selectRing = new THREE.Mesh(ringGeom, selectRingMat);
      selectRing.visible = false;
      selectRing.renderOrder = 7;
      this.modelRoot.add(selectRing);

      const labelTex = createDimensionLabelTexture(type, this.theme, false);
      const labelMat = new THREE.SpriteMaterial({
        map: labelTex,
        transparent: true,
        depthTest: false,
      });
      const labelSprite = new THREE.Sprite(labelMat);
      labelSprite.scale.set(0.46, 0.46, 1);
      labelSprite.renderOrder = 9;
      this.modelRoot.add(labelSprite);

      nodesRecord[type] = {
        type,
        sphere,
        sphereMat,
        hitProxy,
        axisStem,
        axisStemMat,
        selectRing,
        selectRingMat,
        labelSprite,
        labelMat,
        basePos: new THREE.Vector3(),
        finalPos: new THREE.Vector3(),
        axisDir: new THREE.Vector3(),
        extendAmount: type === this.selectedNode ? 1 : 0,
      };
    }
    this.nodes = nodesRecord;

    // Special white circular center disc badge for Node 9 in Diamond State (matches reference)
    const badge9Tex = createDimensionLabelTexture('9', this.theme, true);
    this.node9DiscMat = new THREE.SpriteMaterial({
      map: badge9Tex,
      transparent: true,
      depthTest: false,
    });
    this.node9DiscSprite = new THREE.Sprite(this.node9DiscMat);
    this.node9DiscSprite.scale.set(0.56, 0.56, 1);
    this.node9DiscSprite.renderOrder = 10;
    this.modelRoot.add(this.node9DiscSprite);

    // Raycast only layer 1 (hit proxy spheres)
    this.raycaster.layers.set(1);

    // OrbitControls setup
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.target.copy(DEFAULT_TARGET);
    this.controls.minDistance = 3.8;
    this.controls.maxDistance = 15.0;
    this.controls.addEventListener('start', this.handleControlsStart);
    this.controls.addEventListener('change', this.handleControlsChange);

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    // Apply initial morph + triad colors immediately
    this.updateGeometryForMorph(this.morph);
    this.applyTriadStyling();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.reportMorphPercent();
    this.requestRender();
    this.ensureLoop();
  }

  private readonly handleControlsStart = () => {
    this.cameraTransitionActive = false;
    this.renderer.domElement.style.cursor = this.hoveredNode ? 'pointer' : 'grabbing';
  };

  private readonly handleControlsChange = () => {
    this.requestRender();
  };

  private readonly handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private readonly handlePointerLeave = () => {
    if (this.hoveredNode !== null) {
      this.hoveredNode = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.onHoverNode?.(null);
      this.applyTriadStyling();
      this.requestRender();
    }
  };

  private readonly handlePointerMove = (e: PointerEvent) => {
    if (this.disposed || this.contextLost) return;
    const now = performance.now();
    if (now - this.lastHoverMs < 40) return;
    this.lastHoverMs = now;

    const hit = this.pickNode(e);
    if (hit !== this.hoveredNode) {
      this.hoveredNode = hit;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      this.onHoverNode?.(hit);
      this.applyTriadStyling();
      this.requestRender();
    }
  };

  private readonly handlePointerUp = (e: PointerEvent) => {
    if (this.disposed || this.contextLost) return;
    this.renderer.domElement.style.cursor = this.hoveredNode ? 'pointer' : 'grab';
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (dist > 6) return;

    const hit = this.pickNode(e);
    if (hit) {
      const next = this.selectedNode === hit ? null : hit;
      this.selectedNode = next;
      this.onSelectNode?.(next);
      this.applyTriadStyling();
      this.ensureLoop();
      this.requestRender();
    }
  };

  private readonly handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLost?.();
  };

  private pickNode(e: PointerEvent): CoreType | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitTargets, false);
    if (hits.length === 0) return null;
    return (hits[0].object.userData?.coreType as CoreType | undefined) ?? null;
  }

  public setTheme(theme: ExhibitionThemeMode): void {
    if (this.theme === theme || this.disposed) return;
    this.theme = theme;
    const palette = DIMENSION_PALETTES[theme];
    this.scene.background = new THREE.Color(palette.canvasBgHex);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(palette.fogHex);
    }

    this.shellMat.color.setHex(palette.shellFillHex);
    this.outerDiamondMat.color.setHex(palette.inkHex);
    this.internalDiamondMat.color.setHex(palette.shellEdgeHex);
    this.dashedChordsMat.color.setHex(palette.dashedHex);
    this.circleMat.color.setHex(palette.inkHex);
    this.triangleMat.color.setHex(palette.inkHex);
    this.hexadMat.color.setHex(palette.inkHex);

    // Regenerate serif numeral textures for ink contrast
    for (const type of DIMENSION_CORE_ORDER) {
      const node = this.nodes[type];
      node.labelMat.map?.dispose();
      node.labelMat.map = createDimensionLabelTexture(type, theme, false);
      node.labelMat.needsUpdate = true;
      node.axisStemMat.color.setHex(palette.accentNavyHex);
      node.selectRingMat.color.setHex(palette.accentNavyHex);
    }
    this.node9DiscMat.map?.dispose();
    this.node9DiscMat.map = createDimensionLabelTexture('9', theme, true);
    this.node9DiscMat.needsUpdate = true;

    this.applyTriadStyling();
    this.requestRender();
  }

  public setMorphImmediate(value01: number): void {
    const clamped = Math.max(0, Math.min(1, value01));
    this.morph = clamped;
    this.targetMorph = clamped;
    this.oscPhase = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * clamped)));
    this.updateGeometryForMorph(this.morph);
    this.reportMorphPercent();
    this.requestRender();
  }

  public setPlaying(playing: boolean): void {
    if (this.isPlaying === playing || this.disposed) return;
    this.isPlaying = playing;
    if (playing) {
      this.oscPhase = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * this.morph)));
      this.lastTickMs = performance.now();
      this.ensureLoop();
    }
    this.requestRender();
  }

  public setTriadMode(
    mode: DimensionTriadMode,
    subgroup: DimensionSubgroupSelection = 'all',
  ): void {
    if (this.disposed) return;
    this.triadMode = mode;
    this.subgroup = subgroup;
    this.applyTriadStyling();
    this.updateTriadOverlays();
    this.requestRender();
  }

  public setSelectedNode(core: CoreType | null): void {
    if (this.disposed || this.selectedNode === core) return;
    this.selectedNode = core;
    this.applyTriadStyling();
    this.ensureLoop();
    this.requestRender();
  }

  public resetView(): void {
    if (this.disposed) return;
    this.selectedNode = null;
    this.desiredCameraPos.copy(DEFAULT_CAMERA_POS);
    this.desiredTarget.copy(DEFAULT_TARGET);
    if (this.isSoftwareGl) {
      this.camera.position.copy(DEFAULT_CAMERA_POS);
      this.controls.target.copy(DEFAULT_TARGET);
      this.controls.update();
      this.cameraTransitionActive = false;
    } else {
      this.cameraTransitionActive = true;
    }
    this.applyTriadStyling();
    this.ensureLoop();
    this.requestRender();
  }

  private reportMorphPercent(): void {
    const pct = Math.round(this.morph * 100);
    if (pct !== this.lastReportedPercent) {
      this.lastReportedPercent = pct;
      this.onMorphPercentChange?.(pct);
    }
  }

  private applyTriadStyling(): void {
    const palette = DIMENSION_PALETTES[this.theme];
    const spec = getDimensionTriadModeSpec(this.triadMode);
    const hasTriad = this.triadMode !== 'off' && spec.groups.length > 0;

    for (const type of DIMENSION_CORE_ORDER) {
      const node = this.nodes[type];
      const isSelected = this.selectedNode === type;
      const isHovered = this.hoveredNode === type;
      const info = getTypeColorForMode(type, this.triadMode, this.subgroup, palette);

      _colorScratch.setHex(
        isSelected ? palette.accentNavyHex : info.hex,
      );
      node.sphereMat.color.copy(_colorScratch);
      node.sphereMat.emissive.setHex(
        isSelected || isHovered ? _colorScratch.getHex() : 0x000000,
      );
      node.sphereMat.emissiveIntensity = isSelected ? 0.35 : isHovered ? 0.2 : 0;

      const targetScale = isSelected ? 1.38 : isHovered ? 1.24 : info.dimmed ? 0.85 : 1.0;
      node.sphere.scale.setScalar(targetScale);

      node.labelMat.opacity =
        type === '9'
          ? Math.max(0, (this.morph - 0.35) / 0.65) * (info.dimmed ? 0.45 : 1)
          : info.dimmed
            ? 0.42
            : 1;
    }

    // Update triad overlay visibility & colors
    for (let i = 0; i < 3; i += 1) {
      const overlay = this.triadOverlays[i];
      if (!hasTriad || !spec.groups[i]) {
        overlay.fillMesh.visible = false;
        overlay.borderLine.visible = false;
        continue;
      }
      const group = spec.groups[i];
      const hex = palette.triadHex[group.colorKey];
      const isActiveSubgroup = this.subgroup === 'all' || this.subgroup === i;
      overlay.fillMesh.visible = true;
      overlay.borderLine.visible = true;
      overlay.fillMat.color.setHex(hex);
      overlay.fillMat.opacity = isActiveSubgroup ? 0.14 : 0.03;
      overlay.borderMat.color.setHex(hex);
      overlay.borderMat.opacity = isActiveSubgroup ? 0.92 : 0.18;
    }

    // Slightly soften base neutral lines when triad colors are active
    if (hasTriad) {
      this.shellMat.opacity = Math.max(0, (1 - this.morph * 1.15) * 0.24);
      this.outerDiamondMat.opacity = Math.max(0, (1 - this.morph * 1.08) * 0.42);
      this.internalDiamondMat.opacity = Math.max(0, (1 - this.morph * 1.12) * 0.28);
    } else {
      this.shellMat.opacity = Math.max(0, (1 - this.morph * 1.15) * 0.46);
      this.outerDiamondMat.opacity = Math.max(0, (1 - this.morph * 1.08) * 0.92);
      this.internalDiamondMat.opacity = Math.max(0, (1 - this.morph * 1.12) * 0.65);
    }
  }

  private updateGeometryForMorph(t: number): void {
    const invT = 1 - t;
    const palette = DIMENSION_PALETTES[this.theme];
    const hasTriad = this.triadMode !== 'off';

    // 1. Update each node's base + extended 3D coordinates & labels
    for (const type of DIMENSION_CORE_ORDER) {
      const node = this.nodes[type];
      node.basePos.lerpVectors(DIAMOND_POSITIONS[type], ENNEAGRAM_POSITIONS[type], t);

      // Compute outward extension axis
      if (type === '9') {
        // Forward +Z in Diamond state -> straight +Y radial in Enneagram state
        _vAxis.set(0, t, 1 - t * 0.65).normalize();
      } else {
        _vAxis.set(node.basePos.x, node.basePos.y, 0.35 * invT + 0.42 * t).normalize();
      }
      node.axisDir.copy(_vAxis);

      const extDist = node.extendAmount * (type === '9' ? 1.32 : 1.08);
      node.finalPos.copy(node.basePos).addScaledVector(node.axisDir, extDist);

      node.sphere.position.copy(node.finalPos);
      node.hitProxy.position.copy(node.finalPos);

      // Axis stem from resting basePos to extended finalPos
      if (node.extendAmount > 0.01) {
        node.axisStem.visible = true;
        const posAttr = node.axisStem.geometry.getAttribute('position') as THREE.BufferAttribute;
        posAttr.setXYZ(0, node.basePos.x, node.basePos.y, node.basePos.z);
        posAttr.setXYZ(1, node.finalPos.x, node.finalPos.y, node.finalPos.z);
        posAttr.needsUpdate = true;
        node.axisStemMat.opacity = Math.min(0.9, node.extendAmount * 0.95);

        node.selectRing.visible = true;
        node.selectRing.position.copy(node.finalPos);
        node.selectRing.quaternion.copy(this.camera.quaternion);
        node.selectRingMat.opacity = Math.min(0.92, node.extendAmount);
      } else {
        node.axisStem.visible = false;
        node.selectRing.visible = false;
      }

      // Label placement smoothly lerps from Diamond margin -> Enneagram radial margin
      _vOffset.lerpVectors(DIAMOND_LABEL_OFFSET[type], ENNEAGRAM_LABEL_OFFSET[type], t);
      node.labelSprite.position.copy(node.finalPos).add(_vOffset);
    }

    // Center white badge for 9 in Diamond state smoothly fades out as t -> 0.55
    const node9 = this.nodes['9'];
    const discAlpha = Math.max(0, 1 - t / 0.55);
    this.node9DiscSprite.visible = discAlpha > 0.02;
    this.node9DiscSprite.position.set(
      node9.finalPos.x,
      node9.finalPos.y,
      node9.finalPos.z + 0.08,
    );
    this.node9DiscMat.opacity = discAlpha;
    node9.labelMat.opacity = Math.max(0, (t - 0.35) / 0.65);

    // 2. Sculpted translucent Diamond shell (front apex + back apex at point 9)
    const apexZ = DIAMOND_APEX_DEPTH * Math.max(0, 1 - t * 0.85);
    const center = node9.finalPos;
    let si = 0;
    for (let i = 0; i < DIAMOND_SHELL_RING.length; i += 1) {
      const a = this.nodes[DIAMOND_SHELL_RING[i]].finalPos;
      const b = this.nodes[DIAMOND_SHELL_RING[(i + 1) % DIAMOND_SHELL_RING.length]].finalPos;

      // Front face triangle
      this.shellPositions[si++] = center.x;
      this.shellPositions[si++] = center.y;
      this.shellPositions[si++] = center.z + apexZ;
      this.shellPositions[si++] = a.x;
      this.shellPositions[si++] = a.y;
      this.shellPositions[si++] = a.z;
      this.shellPositions[si++] = b.x;
      this.shellPositions[si++] = b.y;
      this.shellPositions[si++] = b.z;

      // Back face triangle
      this.shellPositions[si++] = center.x;
      this.shellPositions[si++] = center.y;
      this.shellPositions[si++] = center.z - apexZ;
      this.shellPositions[si++] = b.x;
      this.shellPositions[si++] = b.y;
      this.shellPositions[si++] = b.z;
      this.shellPositions[si++] = a.x;
      this.shellPositions[si++] = a.y;
      this.shellPositions[si++] = a.z;
    }
    const shellAttr = this.shellMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    shellAttr.needsUpdate = true;
    this.shellMesh.geometry.computeVertexNormals();
    this.shellMat.opacity = Math.max(0, (1 - t * 1.15) * (hasTriad ? 0.24 : 0.46));
    this.shellMesh.visible = this.shellMat.opacity > 0.01;

    // 3. Outer Diamond perimeter edges
    let oi = 0;
    for (const [aId, bId] of DIAMOND_OUTER_EDGES) {
      const a = this.nodes[aId].finalPos;
      const b = this.nodes[bId].finalPos;
      this.outerDiamondPositions[oi++] = a.x;
      this.outerDiamondPositions[oi++] = a.y;
      this.outerDiamondPositions[oi++] = a.z;
      this.outerDiamondPositions[oi++] = b.x;
      this.outerDiamondPositions[oi++] = b.y;
      this.outerDiamondPositions[oi++] = b.z;
    }
    (this.outerDiamondLine.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate =
      true;
    this.outerDiamondMat.opacity = Math.max(0, (1 - t * 1.08) * (hasTriad ? 0.42 : 0.92));
    this.outerDiamondLine.visible = this.outerDiamondMat.opacity > 0.01;

    // 4. Internal Diamond spine & diagonal spokes
    let ii = 0;
    for (const [aId, bId] of DIAMOND_INTERNAL_EDGES) {
      const a = this.nodes[aId].finalPos;
      const b = this.nodes[bId].finalPos;
      this.internalDiamondPositions[ii++] = a.x;
      this.internalDiamondPositions[ii++] = a.y;
      this.internalDiamondPositions[ii++] = a.z;
      this.internalDiamondPositions[ii++] = b.x;
      this.internalDiamondPositions[ii++] = b.y;
      this.internalDiamondPositions[ii++] = b.z;
    }
    (
      this.internalDiamondLine.geometry.getAttribute('position') as THREE.BufferAttribute
    ).needsUpdate = true;
    this.internalDiamondMat.opacity = Math.max(0, (1 - t * 1.12) * (hasTriad ? 0.28 : 0.65));
    this.internalDiamondLine.visible = this.internalDiamondMat.opacity > 0.01;

    // 5. Horizontal Dashed Chords (3-7 and 2-6)
    let di = 0;
    for (const [aId, bId] of DIAMOND_DASHED_EDGES) {
      const a = this.nodes[aId].finalPos;
      const b = this.nodes[bId].finalPos;
      for (let s = 0; s < DASH_COUNT_PER_CHORD; s += 1) {
        const f0 = s / DASH_COUNT_PER_CHORD;
        const f1 = (s + 0.56) / DASH_COUNT_PER_CHORD;
        _vA.lerpVectors(a, b, f0);
        _vB.lerpVectors(a, b, f1);
        this.dashedChordsPositions[di++] = _vA.x;
        this.dashedChordsPositions[di++] = _vA.y;
        this.dashedChordsPositions[di++] = _vA.z + 0.02;
        this.dashedChordsPositions[di++] = _vB.x;
        this.dashedChordsPositions[di++] = _vB.y;
        this.dashedChordsPositions[di++] = _vB.z + 0.02;
      }
    }
    (this.dashedChordsLine.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate =
      true;
    this.dashedChordsMat.opacity = Math.max(0, (1 - t * 1.35) * 0.92);
    this.dashedChordsLine.visible = this.dashedChordsMat.opacity > 0.01;

    // 6. Enneagram Outer Circle
    this.circleMat.opacity = Math.min(0.92, Math.max(0, (t - 0.14) / 0.78) * (hasTriad ? 0.52 : 0.92));
    this.circleLoop.visible = this.circleMat.opacity > 0.01;

    // 7. Enneagram Inner Triangle (9-3-6)
    let ti = 0;
    for (const id of ENNEAGRAM_TRIANGLE_LOOP) {
      const p = this.nodes[id].finalPos;
      this.trianglePositions[ti++] = p.x;
      this.trianglePositions[ti++] = p.y;
      this.trianglePositions[ti++] = p.z;
    }
    (this.triangleLoop.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate =
      true;
    this.triangleMat.color.setHex(palette.inkHex);
    this.triangleMat.opacity = Math.max(0, (t - 0.18) / 0.72) * (hasTriad ? 0.35 : 0.88);
    this.triangleLoop.visible = this.triangleMat.opacity > 0.01;

    // 8. Enneagram Inner Hexad (1-4-2-8-5-7)
    let hi = 0;
    for (const id of ENNEAGRAM_HEXAD_LOOP) {
      const p = this.nodes[id].finalPos;
      this.hexadPositions[hi++] = p.x;
      this.hexadPositions[hi++] = p.y;
      this.hexadPositions[hi++] = p.z;
    }
    (this.hexadLoop.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    this.hexadMat.color.setHex(palette.inkHex);
    this.hexadMat.opacity = Math.max(0, (t - 0.22) / 0.68) * (hasTriad ? 0.3 : 0.82);
    this.hexadLoop.visible = this.hexadMat.opacity > 0.01;

    // 9. Triad Overlays
    this.updateTriadOverlays();
  }

  private updateTriadOverlays(): void {
    const spec = getDimensionTriadModeSpec(this.triadMode);
    if (this.triadMode === 'off' || spec.groups.length === 0) return;

    for (let i = 0; i < spec.groups.length; i += 1) {
      const overlay = this.triadOverlays[i];
      if (!overlay) continue;
      const [idA, idB, idC] = spec.groups[i].types;
      const pA = this.nodes[idA].finalPos;
      const pB = this.nodes[idB].finalPos;
      const pC = this.nodes[idC].finalPos;

      const zLift = (i + 1) * 0.008;
      overlay.fillPositions[0] = pA.x;
      overlay.fillPositions[1] = pA.y;
      overlay.fillPositions[2] = pA.z + zLift;
      overlay.fillPositions[3] = pB.x;
      overlay.fillPositions[4] = pB.y;
      overlay.fillPositions[5] = pB.z + zLift;
      overlay.fillPositions[6] = pC.x;
      overlay.fillPositions[7] = pC.y;
      overlay.fillPositions[8] = pC.z + zLift;
      (overlay.fillMesh.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate =
        true;

      overlay.borderPositions[0] = pA.x;
      overlay.borderPositions[1] = pA.y;
      overlay.borderPositions[2] = pA.z + zLift + 0.004;
      overlay.borderPositions[3] = pB.x;
      overlay.borderPositions[4] = pB.y;
      overlay.borderPositions[5] = pB.z + zLift + 0.004;
      overlay.borderPositions[6] = pC.x;
      overlay.borderPositions[7] = pC.y;
      overlay.borderPositions[8] = pC.z + zLift + 0.004;
      (overlay.borderLine.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate =
        true;
    }
  }

  public handleResize(): void {
    if (this.disposed || this.contextLost) return;
    const width = Math.max(120, this.container.clientWidth);
    const height = Math.max(120, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.requestRender();
  }

  private hasActiveMotion(): boolean {
    if (this.isPlaying || this.cameraTransitionActive) return true;
    for (const type of DIMENSION_CORE_ORDER) {
      const target = this.selectedNode === type ? 1 : 0;
      if (Math.abs(this.nodes[type].extendAmount - target) > 0.004) {
        return true;
      }
    }
    return false;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private requestRender(): void {
    if (this.disposed || this.contextLost) return;
    if (this.loopActive) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = window.requestAnimationFrame(() => {
      if (this.disposed || this.contextLost) {
        this.renderBusy = false;
        return;
      }
      this.renderDirty = false;
      this.controls.update();
      // Keep selection rings facing the camera
      for (const type of DIMENSION_CORE_ORDER) {
        const node = this.nodes[type];
        if (node.selectRing.visible) {
          node.selectRing.quaternion.copy(this.camera.quaternion);
        }
      }
      this.renderer.render(this.scene, this.camera);
      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty && !this.disposed) {
          this.requestRender();
        }
      };
      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  private ensureLoop(): void {
    if (this.loopActive || this.disposed) return;
    if (!this.hasActiveMotion()) return;
    this.loopActive = true;
    this.lastTickMs = performance.now();
    this.frameId = window.requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    if (this.disposed || this.contextLost) {
      this.loopActive = false;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;

    // 1. Auto-oscillating morph motion (0 <-> 1)
    if (this.isPlaying) {
      this.oscPhase += dt * 0.62;
      const raw = (1 - Math.cos(this.oscPhase)) * 0.5;
      this.morph = easeInOutSine(raw);
      this.targetMorph = this.morph;
      this.reportMorphPercent();
    }

    // 2. Smooth damping for clicked/extended node axis extrusions
    for (const type of DIMENSION_CORE_ORDER) {
      const node = this.nodes[type];
      const goal = this.selectedNode === type ? 1 : 0;
      if (Math.abs(node.extendAmount - goal) > 0.002) {
        node.extendAmount = THREE.MathUtils.damp(node.extendAmount, goal, 7.5, dt);
      } else {
        node.extendAmount = goal;
      }
    }

    // 3. Smooth camera reset damping
    if (this.cameraTransitionActive) {
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.desiredCameraPos.x,
        6.5,
        dt,
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.desiredCameraPos.y,
        6.5,
        dt,
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.desiredCameraPos.z,
        6.5,
        dt,
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.desiredTarget.x,
        6.5,
        dt,
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.desiredTarget.y,
        6.5,
        dt,
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.desiredTarget.z,
        6.5,
        dt,
      );

      if (
        this.camera.position.distanceToSquared(this.desiredCameraPos) < 0.001 &&
        this.controls.target.distanceToSquared(this.desiredTarget) < 0.001
      ) {
        this.camera.position.copy(this.desiredCameraPos);
        this.controls.target.copy(this.desiredTarget);
        this.cameraTransitionActive = false;
      }
    }

    this.updateGeometryForMorph(this.morph);
    this.controls.update();

    for (const type of DIMENSION_CORE_ORDER) {
      const node = this.nodes[type];
      if (node.selectRing.visible) {
        node.selectRing.quaternion.copy(this.camera.quaternion);
      }
    }

    this.renderer.render(this.scene, this.camera);

    const keepGoing = this.hasActiveMotion();
    if (!keepGoing) {
      this.loopActive = false;
      return;
    }

    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed && this.loopActive) {
          this.frameId = window.requestAnimationFrame(this.tick);
        }
      });
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  };

  // --- Exporters ---
  public exportPNG(filename = 'dimension-enneagram.png'): void {
    if (this.disposed || this.contextLost) return;
    // Render synchronously right before capturing the drawing buffer
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  public exportGLB(filename = 'dimension-enneagram.glb'): void {
    if (this.disposed) return;
    const exporter = new GLTFExporter();
    exporter.parse(
      this.exportGroup,
      (result) => {
        if (result instanceof ArrayBuffer) {
          triggerBlobDownload(
            new Blob([result], { type: 'model/gltf-binary' }),
            filename,
          );
        } else {
          const json = JSON.stringify(result, null, 2);
          triggerBlobDownload(
            new Blob([json], { type: 'application/json' }),
            filename.replace(/\.glb$/i, '.gltf'),
          );
        }
      },
      (err) => {
        console.error('[Dimension export GLB failed]', err);
      },
      { binary: true },
    );
  }

  public exportOBJ(filename = 'dimension-enneagram.obj'): void {
    if (this.disposed) return;
    const exporter = new OBJExporter();
    const text = exporter.parse(this.exportGroup);
    triggerBlobDownload(new Blob([text], { type: 'text/plain;charset=utf-8' }), filename);
  }

  public exportSTL(filename = 'dimension-enneagram.stl'): void {
    if (this.disposed) return;
    const exporter = new STLExporter();
    const result = exporter.parse(this.exportGroup, { binary: true });
    const blob =
      result instanceof DataView
        ? new Blob([result.buffer as ArrayBuffer], { type: 'application/octet-stream' })
        : new Blob([result], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, filename);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.loopActive = false;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);

    this.controls.removeEventListener('start', this.handleControlsStart);
    this.controls.removeEventListener('change', this.handleControlsChange);
    this.controls.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Sprite) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat && 'map' in mat && mat.map instanceof THREE.Texture) {
            mat.map.dispose();
          }
          mat?.dispose();
        }
      }
    });

    this.envTarget.dispose();
    this.roomEnv.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
