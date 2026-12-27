import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { CoreType } from '../types/enneagram';
import {
  type ExhibitionGroupHierarchy,
  applyFocusToGroups,
  applyThemeToGroups,
  buildGroups,
  disposeObjectTree,
  isCoreTypeFocus,
} from './buildGroups';
import {
  EXHIBITION_PALETTES,
  type ExhibitionCameraPreset,
  type ExhibitionFocusId,
  type ExhibitionTriadSubgroupSelection,
  type ExhibitionTriadGroupingId,
  type ExhibitionThemeMode,
  ENNEAGRAM_SYMBOL_ASSET_RADIUS,
  ENNEAGRAM_SYMBOL_RADIUS,
  HOURGLASS_CENTER_Y,
  getPointByType,
} from './geometry3d';

export interface ModelStageOptions {
  container: HTMLElement;
  theme?: ExhibitionThemeMode;
  focus?: ExhibitionFocusId;
  triadGrouping?: ExhibitionTriadGroupingId;
  triadSubgroup?: ExhibitionTriadSubgroupSelection;
  cameraPreset?: ExhibitionCameraPreset;
  showGuides?: boolean;
  autoRotate?: boolean;
  interactive?: boolean;
  onSelectCore?: (core: CoreType) => void;
  onHoverCore?: (core: CoreType | null) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export interface WebGLCapabilityReport {
  supported: boolean;
  isSoftwareGl: boolean;
}

export function detectExhibitionWebGL(): WebGLCapabilityReport {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');

    if (!gl) {
      return { supported: false, isSoftwareGl: false };
    }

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

    const isSoftwareGl = /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render/i.test(
      rendererName,
    );

    try {
      const loseExt = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context');
      loseExt?.loseContext();
    } catch {
      // Ignore cleanup errors
    }

    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

export class ModelStage {
  private readonly container: HTMLElement;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls | null;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envTarget: THREE.WebGLRenderTarget;
  private readonly roomEnv: RoomEnvironment;
  private readonly hierarchy: ExhibitionGroupHierarchy;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly desiredCameraPos = new THREE.Vector3(4.8, HOURGLASS_CENTER_Y + 1.4, 5.4);
  private readonly desiredTarget = new THREE.Vector3(0, HOURGLASS_CENTER_Y, 0);
  private readonly isSoftwareGl: boolean;
  private readonly interactive: boolean;

  private theme: ExhibitionThemeMode;
  private focus: ExhibitionFocusId;
  private triadGrouping: ExhibitionTriadGroupingId;
  private triadSubgroup: ExhibitionTriadSubgroupSelection;
  private cameraPreset: ExhibitionCameraPreset;
  private showGuides: boolean;
  private autoRotate: boolean;
  private hoveredCore: CoreType | null = null;
  private cameraTransitionActive = false;

  private customMediaTexture: THREE.Texture | null = null;
  private customMediaVideo: HTMLVideoElement | null = null;

  private rafId = 0;
  private lastTickMs = performance.now();
  private lastHoverRaycastMs = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private disposed = false;
  private contextLost = false;
  private needsDraw = true;
  private resizeObserver: ResizeObserver | null = null;

  private readonly onSelectCore?: (core: CoreType) => void;
  private readonly onHoverCore?: (core: CoreType | null) => void;
  private readonly onContextLost?: () => void;
  private readonly onContextRestored?: () => void;

  constructor(options: ModelStageOptions) {
    this.container = options.container;
    this.theme = options.theme ?? 'light';
    this.focus = options.focus ?? 'hourglass';
    this.triadGrouping = options.triadGrouping ?? 'off';
    this.triadSubgroup = options.triadSubgroup ?? 'all';
    this.cameraPreset = options.cameraPreset ?? 'three-quarter';
    this.showGuides = options.showGuides ?? true;
    this.autoRotate = options.autoRotate ?? true;
    this.interactive = options.interactive ?? true;
    this.onSelectCore = options.onSelectCore;
    this.onHoverCore = options.onHoverCore;
    this.onContextLost = options.onContextLost;
    this.onContextRestored = options.onContextRestored;

    const cap = detectExhibitionWebGL();
    if (!cap.supported) {
      throw new Error('WebGL is unavailable in this browser.');
    }
    this.isSoftwareGl = cap.isSoftwareGl;

    const width = Math.max(120, this.container.clientWidth || 720);
    const height = Math.max(120, this.container.clientHeight || 480);

    const palette = EXHIBITION_PALETTES[this.theme];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(palette.background);
    this.scene.fog = new THREE.Fog(palette.fog, 13, 30);

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    this.computeCameraPresetTargets(this.cameraPreset, this.focus);
    this.camera.position.copy(this.desiredCameraPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.type = THREE.VSMShadowMap;
    }

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    this.container.appendChild(canvas);

    // PMREM Studio IBL Environment
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.roomEnv = new RoomEnvironment();
    this.envTarget = this.pmremGenerator.fromScene(this.roomEnv, 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.85;

    // 3-Point Warm Key + Cool Sky/Ground Fill + Subtle Rim Light
    this.hemiLight = new THREE.HemisphereLight(0xdfe7f2, 0x6b5c4c, 0.55);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4df, 1.55);
    this.keyLight.position.set(6.5, 9.5, 5.5);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 26;
      const d = 5.2;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.03;
      this.keyLight.shadow.radius = 4;
      this.keyLight.shadow.blurSamples = 8;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xc7d8ec, 0.62);
    this.rimLight.position.set(-5.5, 5.2, -6.2);
    this.scene.add(this.rimLight);

    const maxAniso = this.isSoftwareGl
      ? 1
      : Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    this.hierarchy = buildGroups(this.theme, maxAniso);
    this.scene.add(this.hierarchy.stageGroup);
    applyFocusToGroups(
      this.hierarchy,
      this.focus,
      null,
      this.showGuides,
      this.theme,
      this.triadGrouping,
      this.triadSubgroup,
    );
    this.loadEnneagramSymbol();

    // Raycast only clickable core beacons on layer 1
    this.raycaster.layers.set(1);

    if (this.interactive) {
      this.controls = new OrbitControls(this.camera, canvas);
      this.controls.enableDamping = !this.isSoftwareGl;
      this.controls.dampingFactor = 0.06;
      this.controls.target.copy(this.desiredTarget);
      this.controls.minDistance = 4.2;
      this.controls.maxDistance = 15.5;
      this.controls.minPolarAngle = Math.PI * 0.08;
      this.controls.maxPolarAngle = Math.PI * 0.92;
      this.controls.autoRotate = this.autoRotate && !this.isSoftwareGl;
      this.controls.autoRotateSpeed = 0.72;
      this.controls.addEventListener('start', this.handleControlsStart);
      this.controls.addEventListener('change', this.requestRender);

      canvas.addEventListener('pointerdown', this.handlePointerDown);
      canvas.addEventListener('pointermove', this.handlePointerMove);
      canvas.addEventListener('pointerup', this.handlePointerUp);
    } else {
      this.controls = null;
      this.camera.lookAt(this.desiredTarget);
    }

    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    this.renderNow();
    if (this.interactive) {
      this.scheduleNextTick();
    }
  }

  private loadEnneagramSymbol(): void {
    const loader = new GLTFLoader();
    loader.load(
      `${import.meta.env.BASE_URL}models/sinvesintra-dimension.glb`,
      (gltf) => {
        if (this.disposed) {
          disposeObjectTree(gltf.scene);
          return;
        }

        const symbolRoot = gltf.scene;
        symbolRoot.scale.setScalar(
          ENNEAGRAM_SYMBOL_RADIUS / ENNEAGRAM_SYMBOL_ASSET_RADIUS,
        );
        symbolRoot.position.y = HOURGLASS_CENTER_Y;
        this.hierarchy.models.hourglassGroup.add(symbolRoot);
        this.scene.updateMatrixWorld(true);

        const pointMeshes: THREE.Mesh[] = [];
        const internalLines: THREE.LineSegments[] = [];
        const perimeterLines: THREE.LineLoop[] = [];
        symbolRoot.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            pointMeshes.push(object);
          } else if (object instanceof THREE.LineLoop) {
            perimeterLines.push(object);
          } else if (object instanceof THREE.LineSegments) {
            internalLines.push(object);
          }
        });

        try {
          const perimeter = perimeterLines[0];
          if (
            pointMeshes.length !== 9 ||
            perimeterLines.length !== 1 ||
            !perimeter ||
            internalLines.length === 0
          ) {
            throw new Error('The Enneagram symbol asset has an unexpected scene structure.');
          }

          const usedMeshes = new Set<THREE.Mesh>();
          const pointAssignments = [...this.hierarchy.models.nodeParts].map(
            ([core, node]) => {
              const target = node.group.getWorldPosition(new THREE.Vector3());
              let nearest: THREE.Mesh | null = null;
              let nearestDistance = Number.POSITIVE_INFINITY;

              for (const mesh of pointMeshes) {
                if (usedMeshes.has(mesh)) continue;
                const position = mesh.getWorldPosition(new THREE.Vector3());
                const distance = position.distanceTo(target);
                if (distance < nearestDistance) {
                  nearest = mesh;
                  nearestDistance = distance;
                }
              }

              if (!nearest || nearestDistance > 0.02) {
                throw new Error(`Could not map imported point ${core} to the symbol asset.`);
              }
              const rawMaterial = nearest.material;
              if (
                Array.isArray(rawMaterial) ||
                (!(rawMaterial instanceof THREE.MeshStandardMaterial) &&
                  !(rawMaterial instanceof THREE.MeshBasicMaterial))
              ) {
                throw new Error(`Imported point ${core} has an unsupported material.`);
              }

              usedMeshes.add(nearest);
              return { core, node, mesh: nearest, rawMaterial };
            },
          );

          if (
            Array.isArray(perimeter.material) ||
            !(perimeter.material instanceof THREE.LineBasicMaterial)
          ) {
            throw new Error('The Enneagram symbol perimeter has an unsupported material.');
          }

          internalLines.forEach((line) => {
            line.visible = false;
          });
          perimeter.name = 'enneagram-symbol-perimeter';
          perimeter.material.color.set(EXHIBITION_PALETTES[this.theme].dialInk);
          this.hierarchy.models.symbolRingLine = perimeter;

          for (const { node, mesh, rawMaterial } of pointAssignments) {
            let material: THREE.MeshStandardMaterial;
            if (rawMaterial instanceof THREE.MeshStandardMaterial) {
              material = rawMaterial;
            } else {
              material = new THREE.MeshStandardMaterial({
                color: rawMaterial.color.clone(),
                map: rawMaterial.map,
                roughness: 0.28,
                metalness: 0.14,
                transparent: rawMaterial.transparent,
                opacity: rawMaterial.opacity,
                alphaTest: rawMaterial.alphaTest,
                side: rawMaterial.side,
              });
              mesh.material = material;
              rawMaterial.map = null;
              rawMaterial.dispose();
            }

            node.beaconMesh.visible = false;
            mesh.name = `enneagram-point-${node.spec.type}`;
            mesh.castShadow = !this.isSoftwareGl;
            node.beaconMesh = mesh;
            node.beaconMat = material;
          }
        } catch (error) {
          symbolRoot.removeFromParent();
          disposeObjectTree(symbolRoot);
          console.error(
            '[Exhibition model] Could not use the Enneagram symbol asset; keeping the procedural symbol.',
            error,
          );
          return;
        }

        applyFocusToGroups(
          this.hierarchy,
          this.focus,
          this.hoveredCore,
          this.showGuides,
          this.theme,
          this.triadGrouping,
          this.triadSubgroup,
        );
        this.requestRender();
        if (!this.interactive) this.renderNow();
      },
      undefined,
      (error) => {
        console.error(
          '[Exhibition model] Could not load the Enneagram symbol asset; keeping the procedural symbol.',
          error,
        );
      },
    );
  }

  private computeCameraPresetTargets(
    preset: ExhibitionCameraPreset,
    focus: ExhibitionFocusId,
  ): void {
    if (preset === 'front') {
      this.desiredCameraPos.set(0, HOURGLASS_CENTER_Y, 7);
      this.desiredTarget.set(0, HOURGLASS_CENTER_Y, 0);
      return;
    }

    if (preset === 'top') {
      this.desiredCameraPos.set(0.01, 8.6, 0.35);
      this.desiredTarget.set(0, HOURGLASS_CENTER_Y, 0);
      return;
    }

    if (preset === 'profile') {
      this.desiredCameraPos.set(6.6, HOURGLASS_CENTER_Y, 0.15);
      this.desiredTarget.set(0, HOURGLASS_CENTER_Y, 0);
      return;
    }

    if (preset === 'triad-tilt') {
      this.desiredCameraPos.set(3.8, HOURGLASS_CENTER_Y + 3.2, 4.4);
      this.desiredTarget.set(0, HOURGLASS_CENTER_Y, 0);
      return;
    }

    if (preset === 'node-focus') {
      const targetCore: CoreType | null = isCoreTypeFocus(focus)
        ? focus
        : focus === 'gut'
          ? '9'
          : focus === 'heart'
            ? '3'
            : focus === 'head'
              ? '6'
              : null;

      if (targetCore) {
        const pt = getPointByType(this.hierarchy?.models.points ?? [], targetCore);
        if (pt) {
          this.desiredCameraPos.set(
            pt.position.x * 0.4 + 2.8,
            pt.position.y + 0.6,
            pt.position.z + 4.2,
          );
          this.desiredTarget.set(pt.position.x, pt.position.y, pt.position.z);
          return;
        }
      }
      this.desiredCameraPos.set(4.8, HOURGLASS_CENTER_Y + 1.2, 5.2);
      this.desiredTarget.set(0, HOURGLASS_CENTER_Y, 0);
      return;
    }

    if (isCoreTypeFocus(focus)) {
      const pt = getPointByType(this.hierarchy?.models.points ?? [], focus);
      if (pt) {
        this.desiredCameraPos.set(
          pt.position.x * 0.5 + 2.6,
          pt.position.y + 0.5,
          pt.position.z + 4.6,
        );
        this.desiredTarget.set(pt.position.x, pt.position.y, pt.position.z);
        return;
      }
    }

    this.desiredCameraPos.set(6.2, HOURGLASS_CENTER_Y + 1.8, 7);
    this.desiredTarget.set(0, HOURGLASS_CENTER_Y, 0);
  }

  private readonly handleControlsStart = () => {
    this.cameraTransitionActive = false;
  };

  private readonly handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLost?.();
  };

  private readonly handleContextRestored = () => {
    this.contextLost = false;
    this.requestRender();
    this.onContextRestored?.();
  };

  private readonly handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private readonly handlePointerMove = (e: PointerEvent) => {
    if (this.disposed || this.contextLost) return;
    const now = performance.now();
    if (now - this.lastHoverRaycastMs < 48) return;
    this.lastHoverRaycastMs = now;

    const hitCore = this.pickCoreAtPointer(e);
    if (hitCore !== this.hoveredCore) {
      this.hoveredCore = hitCore;
      this.renderer.domElement.style.cursor = hitCore ? 'pointer' : 'grab';
      applyFocusToGroups(
        this.hierarchy,
        this.focus,
        this.hoveredCore,
        this.showGuides,
        this.theme,
        this.triadGrouping,
        this.triadSubgroup,
      );
      this.onHoverCore?.(hitCore);
      this.requestRender();
    }
  };

  private readonly handlePointerUp = (e: PointerEvent) => {
    if (this.disposed || this.contextLost) return;
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (dist > 6) return;
    const hitCore = this.pickCoreAtPointer(e);
    if (hitCore) {
      this.onSelectCore?.(hitCore);
    }
  };

  private pickCoreAtPointer(e: PointerEvent): CoreType | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hierarchy.models.hitTargets, false);
    if (hits.length === 0) return null;
    const core = hits[0].object.userData?.coreType as CoreType | undefined;
    return core ?? null;
  }

  public readonly requestRender = () => {
    this.needsDraw = true;
  };

  public setTheme(theme: ExhibitionThemeMode): void {
    if (this.theme === theme || this.disposed) return;
    this.theme = theme;
    const palette = EXHIBITION_PALETTES[theme];
    this.scene.background = new THREE.Color(palette.background);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(palette.fog);
    }
    const maxAniso = this.isSoftwareGl
      ? 1
      : Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    applyThemeToGroups(
      this.hierarchy,
      theme,
      this.customMediaTexture !== null,
      maxAniso,
    );
    applyFocusToGroups(
      this.hierarchy,
      this.focus,
      this.hoveredCore,
      this.showGuides,
      this.theme,
      this.triadGrouping,
      this.triadSubgroup,
    );
    this.requestRender();
    if (!this.interactive) this.renderNow();
  }

  public setFocus(focus: ExhibitionFocusId, animateCamera = true): void {
    if (this.disposed) return;
    this.focus = focus;
    applyFocusToGroups(
      this.hierarchy,
      this.focus,
      this.hoveredCore,
      this.showGuides,
      this.theme,
      this.triadGrouping,
      this.triadSubgroup,
    );
    if (animateCamera) {
      this.computeCameraPresetTargets(this.cameraPreset, this.focus);
      if (this.interactive && !this.isSoftwareGl) {
        this.cameraTransitionActive = true;
      } else {
        this.camera.position.copy(this.desiredCameraPos);
        if (this.controls) this.controls.target.copy(this.desiredTarget);
        this.camera.lookAt(this.desiredTarget);
      }
    }
    this.requestRender();
    if (!this.interactive) this.renderNow();
  }

  public setTriadGrouping(
    triadGrouping: ExhibitionTriadGroupingId,
    triadSubgroup: ExhibitionTriadSubgroupSelection = 'all',
  ): void {
    if (this.disposed) return;
    this.triadGrouping = triadGrouping;
    this.triadSubgroup = triadSubgroup;
    applyFocusToGroups(
      this.hierarchy,
      this.focus,
      this.hoveredCore,
      this.showGuides,
      this.theme,
      this.triadGrouping,
      this.triadSubgroup,
    );
    this.requestRender();
    if (!this.interactive) this.renderNow();
  }

  public setCameraPreset(preset: ExhibitionCameraPreset, immediate = false): void {
    if (this.disposed) return;
    this.cameraPreset = preset;
    this.computeCameraPresetTargets(preset, this.focus);
    if (immediate || !this.interactive || this.isSoftwareGl) {
      this.cameraTransitionActive = false;
      this.camera.position.copy(this.desiredCameraPos);
      if (this.controls) {
        this.controls.target.copy(this.desiredTarget);
        this.controls.update();
      } else {
        this.camera.lookAt(this.desiredTarget);
      }
    } else {
      this.cameraTransitionActive = true;
    }
    this.requestRender();
    if (!this.interactive) this.renderNow();
  }

  public setShowGuides(show: boolean): void {
    if (this.disposed) return;
    this.showGuides = show;
    applyFocusToGroups(
      this.hierarchy,
      this.focus,
      this.hoveredCore,
      this.showGuides,
      this.theme,
      this.triadGrouping,
      this.triadSubgroup,
    );
    this.requestRender();
    if (!this.interactive) this.renderNow();
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    if (this.controls) {
      this.controls.autoRotate = enabled && !this.isSoftwareGl;
    }
    this.requestRender();
  }

  public resetCamera(): void {
    this.setCameraPreset('three-quarter', !this.interactive);
  }

  public setMediaTexture(
    objectUrl: string | null,
    kind: 'image' | 'video' | null,
  ): void {
    if (this.disposed) return;

    this.clearCustomTextureOnly();

    if (!objectUrl || !kind) {
      this.hierarchy.models.materials.mediaScreenMat.map =
        this.hierarchy.models.defaultPlacardTexture;
      this.hierarchy.models.materials.mediaScreenMat.needsUpdate = true;
      this.requestRender();
      if (!this.interactive) this.renderNow();
      return;
    }

    if (kind === 'image') {
      const loader = new THREE.TextureLoader();
      loader.load(
        objectUrl,
        (tex) => {
          if (this.disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = this.isSoftwareGl ? 1 : 4;
          this.customMediaTexture = tex;
          this.hierarchy.models.materials.mediaScreenMat.map = tex;
          this.hierarchy.models.materials.mediaScreenMat.needsUpdate = true;
          this.requestRender();
          if (!this.interactive) this.renderNow();
        },
        undefined,
        () => {
          // Ignore malformed transient images; keep fallback placard
        },
      );
      return;
    }

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.crossOrigin = 'anonymous';
    video.src = objectUrl;
    void video.play().catch(() => {});

    const videoTex = new THREE.VideoTexture(video);
    videoTex.colorSpace = THREE.SRGBColorSpace;
    this.customMediaVideo = video;
    this.customMediaTexture = videoTex;
    this.hierarchy.models.materials.mediaScreenMat.map = videoTex;
    this.hierarchy.models.materials.mediaScreenMat.needsUpdate = true;
    this.requestRender();
    if (!this.interactive) this.renderNow();
  }

  private clearCustomTextureOnly(): void {
    if (this.customMediaVideo) {
      try {
        this.customMediaVideo.pause();
        this.customMediaVideo.removeAttribute('src');
        this.customMediaVideo.load();
      } catch {
        // Ignore cleanup errors
      }
      this.customMediaVideo = null;
    }
    if (this.customMediaTexture) {
      this.customMediaTexture.dispose();
      this.customMediaTexture = null;
    }
  }

  public setSize(width: number, height: number): void {
    if (this.disposed || this.contextLost) return;
    const w = Math.max(64, Math.round(width));
    const h = Math.max(64, Math.round(height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.requestRender();
  }

  public handleResize(): void {
    if (this.disposed || this.contextLost) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.setSize(w, h);
      this.renderNow();
    }
  }

  public setTurntableAngle(radians: number): void {
    if (this.disposed) return;
    this.hierarchy.models.root.rotation.y = radians;
    this.hierarchy.dimensions.root.rotation.y = radians;
    this.requestRender();
  }

  public applySlideMotionFrame(
    motion: 'none' | 'slow-orbit' | 'gentle-tilt' | 'node-drift',
    easedProgress01: number,
  ): void {
    if (this.disposed) return;
    const t = Math.max(0, Math.min(1, easedProgress01));

    if (motion === 'none') {
      this.hierarchy.models.root.rotation.y = 0;
      this.hierarchy.dimensions.root.rotation.y = 0;
      this.hierarchy.models.hourglassGroup.position.y = 0;
      this.camera.position.copy(this.desiredCameraPos);
      this.camera.lookAt(this.desiredTarget);
      this.requestRender();
      return;
    }

    if (motion === 'gentle-tilt') {
      this.hierarchy.models.root.rotation.y = t * 0.16;
      this.hierarchy.dimensions.root.rotation.y = t * 0.16;
      this.hierarchy.models.hourglassGroup.position.y = Math.sin(t * Math.PI) * 0.035;
      this.camera.position.set(
        this.desiredCameraPos.x,
        this.desiredCameraPos.y + Math.sin(t * Math.PI) * 0.52,
        this.desiredCameraPos.z,
      );
      this.camera.lookAt(this.desiredTarget);
      this.requestRender();
      return;
    }

    if (motion === 'node-drift') {
      this.hierarchy.models.root.rotation.y = t * 0.14;
      this.hierarchy.dimensions.root.rotation.y = t * 0.14;
      this.hierarchy.models.hourglassGroup.position.y = Math.sin(t * Math.PI) * 0.03;
      this.camera.position.copy(this.desiredCameraPos).lerp(this.desiredTarget, t * 0.13);
      this.camera.lookAt(this.desiredTarget);
      this.requestRender();
      return;
    }

    // Default 'slow-orbit'
    this.hierarchy.models.root.rotation.y = t * 0.34;
    this.hierarchy.dimensions.root.rotation.y = t * 0.34;
    this.hierarchy.models.hourglassGroup.position.y = Math.sin(t * Math.PI) * 0.035;
    this.camera.position.copy(this.desiredCameraPos);
    this.camera.lookAt(this.desiredTarget);
    this.requestRender();
  }

  public renderNow(): void {
    if (this.disposed || this.contextLost) return;
    this.controls?.update();
    this.renderer.render(this.scene, this.camera);
    this.needsDraw = false;
  }

  public getCanvasElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;

    if (!this.contextLost) {
      // A subtle vertical bob keeps the symbol from feeling static.
      const bobOffset = Math.sin(now * 0.0014) * 0.035;
      this.hierarchy.models.hourglassGroup.position.y = bobOffset;

      if (this.cameraTransitionActive && this.controls) {
        const lambda = 6.2;
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          this.desiredCameraPos.x,
          lambda,
          dt,
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          this.desiredCameraPos.y,
          lambda,
          dt,
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          this.desiredCameraPos.z,
          lambda,
          dt,
        );
        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.desiredTarget.x,
          lambda,
          dt,
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          this.desiredTarget.y,
          lambda,
          dt,
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          this.desiredTarget.z,
          lambda,
          dt,
        );

        if (
          this.camera.position.distanceToSquared(this.desiredCameraPos) < 0.002 &&
          this.controls.target.distanceToSquared(this.desiredTarget) < 0.001
        ) {
          this.cameraTransitionActive = false;
        }
        this.needsDraw = true;
      }

      if (this.customMediaVideo && !this.customMediaVideo.paused) {
        this.needsDraw = true;
      }

      if (this.autoRotate && !this.isSoftwareGl) {
        this.needsDraw = true;
      }

      if (this.controls) {
        this.controls.update();
      }

      if (this.needsDraw || (!this.isSoftwareGl && this.autoRotate)) {
        this.renderer.render(this.scene, this.camera);
        this.needsDraw = false;
      }
    }

    this.scheduleNextTick();
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    if (this.interactive) {
      canvas.removeEventListener('pointerdown', this.handlePointerDown);
      canvas.removeEventListener('pointermove', this.handlePointerMove);
      canvas.removeEventListener('pointerup', this.handlePointerUp);
    }

    if (this.controls) {
      this.controls.removeEventListener('start', this.handleControlsStart);
      this.controls.removeEventListener('change', this.requestRender);
      this.controls.dispose();
    }

    this.clearCustomTextureOnly();
    disposeObjectTree(this.hierarchy.stageGroup);
    this.envTarget.dispose();
    this.roomEnv.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}

export { HOURGLASS_CENTER_Y };
