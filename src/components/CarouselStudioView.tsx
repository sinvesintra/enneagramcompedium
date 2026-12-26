import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Copy,
  Download,
  Film,
  GripVertical,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  type ChangeEvent,
  type DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type EphemeralMediaAsset,
  detectVideoExportSupport,
  exportContactSheetPng,
  exportDeckAsPngs,
  exportSlideAsPng,
  exportSlidesAsVideo,
  renderCarouselSlideToCanvas,
  waitForFonts,
  type RenderSlideOptions,
} from '../lib/carouselRenderer';
import {
  BATCH_POPULATE_OPTIONS,
  CAROUSEL_PALETTES,
  CAROUSEL_TEMPLATES,
  FORMAT_PRESETS,
  STARTER_DECK_PRESETS,
  type CarouselAspect,
  type CarouselDeckState,
  type CarouselSlideMeta,
  type CarouselTemplateId,
  type CarouselThemeId,
  type ExhibitMotionPreset,
  type FormatPresetId,
  type SafeZoneOverlayId,
  type StarterDeckPresetId,
  buildBatchPopulatedSlides,
  buildCarouselExportPayload,
  buildStarterDeck,
  clearCarouselDeck,
  createSlideForTemplate,
  duplicateSlide,
  estimateWrappedLines,
  getDeckDimensions,
  getDefaultSafeOverlaysForPreset,
  getExportFilenameBase,
  getFormatPresetMeta,
  getPresetCopyLimits,
  loadCarouselDeck,
  parseCarouselImportPayload,
  saveCarouselDeck,
} from '../lib/carouselStore';
import { loadLibraryV2State } from '../lib/libraryStore';
import {
  FONT_PAIRINGS,
  FONT_PAIRING_MAP,
  getFontPairingDef,
  loadFontPairingFonts,
  sanitizeStudioFontPairingId,
  usePublicationFontPairing,
  type StudioFontPairingId,
} from '../lib/fontPairings';
import { formatCoreWing, formatTrifix } from '../lib/validation';
import type { CoreType, EnneagramEntry } from '../types/enneagram';
import type {
  ExhibitionCameraPreset,
  ExhibitionFocusId,
} from '../exhibition3d/geometry3d';
import type { ModelStage } from '../exhibition3d/ModelStage';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialPageHeader } from './EditorialHeader';

interface CarouselStudioViewProps {
  entries: EnneagramEntry[];
  onBackToDesk?: () => void;
}

type PopulateSource = 'entry' | 'core' | 'wing' | 'instinct';
type InspectorTab = 'copy' | 'template' | 'framing';

const SAFE_ZONE_OPTIONS: Array<{ id: SafeZoneOverlayId; label: string }> = [
  { id: 'margin', label: 'Margin' },
  { id: 'ig-indicators', label: 'IG UI' },
  { id: 'yt-shorts', label: 'Shorts UI' },
  { id: 'yt-timestamp', label: 'YT Time' },
];

function formatBytesShort(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function revokeAsset(asset: EphemeralMediaAsset | undefined): void {
  if (!asset) return;
  try {
    if (asset.videoEl) {
      asset.videoEl.pause();
      asset.videoEl.removeAttribute('src');
      asset.videoEl.load();
    }
    if (asset.imageEl) {
      asset.imageEl.removeAttribute('src');
    }
    URL.revokeObjectURL(asset.objectUrl);
  } catch {
    // Ignore revoke errors
  }
}

export function CarouselStudioView({ entries, onBackToDesk }: CarouselStudioViewProps) {
  const [deck, setDeck] = useState<CarouselDeckState>(() => loadCarouselDeck());
  const [activeSlideId, setActiveSlideId] = useState<string>(
    () => deck.slides[0]?.id ?? '',
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('copy');
  const [showSafeMargins, setShowSafeMargins] = useState(false);
  const [safeZoneOverlays, setSafeZoneOverlays] = useState<SafeZoneOverlayId[]>(() =>
    getDefaultSafeOverlaysForPreset(deck.preset),
  );

  const [showWorkflowPresets, setShowWorkflowPresets] = useState(false);
  const [starterPresetId, setStarterPresetId] = useState<StarterDeckPresetId>(
    'core-type-breakdown',
  );
  const [batchOptionId, setBatchOptionId] = useState<string>(
    BATCH_POPULATE_OPTIONS[0]?.id ?? 'center:Gut',
  );
  const [newSlideTemplate, setNewSlideTemplate] = useState<CarouselTemplateId>('single');
  const [featuredSearch, setFeaturedSearch] = useState('');

  const [populateSource, setPopulateSource] = useState<PopulateSource>('entry');
  const [selectedPopulateId, setSelectedPopulateId] = useState<string>('');
  const [showPopulate, setShowPopulate] = useState(false);

  // Drag-and-drop slide reordering
  const [dragSlideId, setDragSlideId] = useState<string | null>(null);
  const [dragOverSlideId, setDragOverSlideId] = useState<string | null>(null);

  // Ephemeral media map held strictly in browser memory (never persisted or exported)
  const mediaMapRef = useRef<Map<string, EphemeralMediaAsset>>(new Map());
  const [mediaRevision, setMediaRevision] = useState(0);
  const featuredPortraitsRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const featuredPortraitLoadsRef = useRef<Map<string, Promise<HTMLImageElement | null>>>(new Map());
  const featuredPortraitCancelsRef = useRef<Map<string, () => void>>(new Map());
  const failedPortraitUrlsRef = useRef<Set<string>>(new Set());

  // Lazy-loaded offscreen 3D Exhibit Stage (instantiated ONLY if any slide enables include3dExhibit)
  const exhibitStageRef = useRef<ModelStage | null>(null);
  const exhibitHostRef = useRef<HTMLDivElement | null>(null);
  const lastAppliedExhibitTextureRef = useRef<string | null>(null);
  const [exhibitReadyRev, setExhibitReadyRev] = useState(0);
  const [exhibitUnavailable, setExhibitUnavailable] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewProgressPct, setPreviewProgressPct] = useState(0);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportLabel, setExportLabel] = useState<string | null>(null);
  const [exportPercent, setExportPercent] = useState<number>(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  const libraryData = useMemo(() => loadLibraryV2State().content, []);
  const videoCodec = useMemo(() => detectVideoExportSupport(), []);
  const publicationFontPairing = usePublicationFontPairing();

  const activeIndex = useMemo(() => {
    const idx = deck.slides.findIndex((s) => s.id === activeSlideId);
    return idx >= 0 ? idx : 0;
  }, [deck.slides, activeSlideId]);

  const activeSlide = deck.slides[activeIndex] ?? deck.slides[0];
  const activeMedia = activeSlide ? mediaMapRef.current.get(activeSlide.id) : undefined;
  const activeTemplateMeta = CAROUSEL_TEMPLATES.find((t) => t.id === activeSlide?.template);
  const getFeaturedEntry = useCallback(
    (slide: CarouselSlideMeta) => entries.find((entry) => entry.id === slide.featuredEntryId),
    [entries],
  );
  const getFeaturedPortraitUrl = useCallback(
    (slide: CarouselSlideMeta) =>
      slide.template === 'featuring'
        ? slide.featuredPortraitUrl?.trim() || getFeaturedEntry(slide)?.imageUrl.trim() || ''
        : '',
    [getFeaturedEntry],
  );
  const ensureFeaturedPortrait = useCallback((url: string) => {
    if (!url || failedPortraitUrlsRef.current.has(url)) return Promise.resolve(null);
    const pending = featuredPortraitLoadsRef.current.get(url);
    if (pending) return pending;

    const cached = featuredPortraitsRef.current.get(url);
    if (cached?.complete) {
      return Promise.resolve(cached.naturalWidth > 0 ? cached : null);
    }

    if (featuredPortraitsRef.current.size >= 24) {
      const oldestUrl = featuredPortraitsRef.current.keys().next().value;
      if (oldestUrl) {
        featuredPortraitCancelsRef.current.get(oldestUrl)?.();
        const oldestImage = featuredPortraitsRef.current.get(oldestUrl);
        if (oldestImage) {
          oldestImage.onload = null;
          oldestImage.onerror = null;
          oldestImage.src = '';
        }
        featuredPortraitsRef.current.delete(oldestUrl);
        failedPortraitUrlsRef.current.delete(oldestUrl);
      }
    }

    const image = new Image();
    image.crossOrigin = 'anonymous';
    featuredPortraitsRef.current.set(url, image);
    let resolveImage: (value: HTMLImageElement | null) => void = () => {};
    let settled = false;
    const promise = new Promise<HTMLImageElement | null>((resolve) => {
      resolveImage = resolve;
    });
    const finish = (value: HTMLImageElement | null, failed = false) => {
      if (settled) return;
      settled = true;
      image.onload = null;
      image.onerror = null;
      featuredPortraitLoadsRef.current.delete(url);
      featuredPortraitCancelsRef.current.delete(url);
      if (failed) {
        failedPortraitUrlsRef.current.add(url);
        setError(
          'The selected profile portrait blocks cross-origin export. A safe placeholder will be used instead.',
        );
      }
      resolveImage(value);
    };
    featuredPortraitCancelsRef.current.set(url, () => finish(null));
    image.onload = () => finish(image);
    image.onerror = () => finish(null, true);
    featuredPortraitLoadsRef.current.set(url, promise);
    image.src = url;
    return promise;
  }, []);
  const getFeaturedRenderOptions = useCallback(
    (slide: CarouselSlideMeta): RenderSlideOptions => {
      const featuredEntry = getFeaturedEntry(slide);
      const portraitUrl =
        slide.featuredPortraitUrl?.trim() || featuredEntry?.imageUrl.trim() || '';
      return {
        featuredEntry,
        featuredPortrait: portraitUrl
          ? featuredPortraitsRef.current.get(portraitUrl) ?? null
          : null,
      };
    },
    [getFeaturedEntry],
  );
  const loadFeaturedRenderOptions = useCallback(
    async (slide: CarouselSlideMeta): Promise<RenderSlideOptions> => {
      const portraitUrl = getFeaturedPortraitUrl(slide);
      if (portraitUrl) await ensureFeaturedPortrait(portraitUrl);
      return getFeaturedRenderOptions(slide);
    },
    [ensureFeaturedPortrait, getFeaturedPortraitUrl, getFeaturedRenderOptions],
  );
  const activeFeaturedPortraitUrl = activeSlide
    ? getFeaturedPortraitUrl(activeSlide)
    : '';
  const activeFeaturedEntry = activeSlide ? getFeaturedEntry(activeSlide) : undefined;
  const featuredMatches = useMemo(() => {
    const query = featuredSearch.trim().toLowerCase();
    return entries
      .filter((entry) => {
        if (!query) return true;
        const searchable = [
          entry.name,
          entry.core,
          formatCoreWing(entry.core, entry.wing),
          entry.trifix,
          formatTrifix(entry.trifix, entry.trifixWings),
          entry.instincts,
        ]
          .join(' ')
          .toLowerCase();
        return searchable.includes(query);
      })
      .slice(0, 80);
  }, [entries, featuredSearch]);
  const activeResolvedPairing = useMemo(
    () => getFontPairingDef(activeSlide?.fontPairing ?? deck.fontPairing),
    [activeSlide?.fontPairing, deck.fontPairing, publicationFontPairing],
  );
  const anySlideHas3D = useMemo(
    () => deck.slides.some((s) => Boolean(s.include3dExhibit)),
    [deck.slides],
  );

  // Persist lightweight metadata only (zero media/blob/base64).
  useEffect(() => {
    saveCarouselDeck(deck);
  }, [deck]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      waitForFonts([activeResolvedPairing.id]),
      loadFontPairingFonts(activeResolvedPairing.id),
    ]).then(() => {
      if (!cancelled) setFontsLoaded((rev) => !rev);
    });
    return () => {
      cancelled = true;
    };
  }, [activeResolvedPairing.id]);

  const disposeExhibitStage = useCallback(() => {
    if (exhibitStageRef.current) {
      exhibitStageRef.current.dispose();
      exhibitStageRef.current = null;
    }
    if (exhibitHostRef.current && exhibitHostRef.current.parentNode) {
      exhibitHostRef.current.parentNode.removeChild(exhibitHostRef.current);
      exhibitHostRef.current = null;
    }
    lastAppliedExhibitTextureRef.current = null;
  }, []);

  const ensureExhibitStage = useCallback(async (): Promise<ModelStage | null> => {
    if (exhibitStageRef.current) return exhibitStageRef.current;
    try {
      const mod = await import('../exhibition3d/ModelStage');
      if (!mod.detectExhibitionWebGL().supported) {
        setExhibitUnavailable(true);
        return null;
      }
      if (exhibitStageRef.current) return exhibitStageRef.current;

      const host = document.createElement('div');
      host.style.position = 'fixed';
      host.style.left = '-9999px';
      host.style.top = '-9999px';
      host.style.width = '960px';
      host.style.height = '720px';
      host.style.pointerEvents = 'none';
      host.setAttribute('aria-hidden', 'true');
      document.body.appendChild(host);
      exhibitHostRef.current = host;

      const stage = new mod.ModelStage({
        container: host,
        theme: deck.theme,
        focus: activeSlide?.exhibitFocus ?? 'hourglass',
        cameraPreset: activeSlide?.exhibitAngle ?? 'three-quarter',
        showGuides: activeSlide?.exhibitGuides ?? true,
        autoRotate: false,
        interactive: false,
        onContextLost: () => setExhibitUnavailable(true),
      });
      exhibitStageRef.current = stage;
      setExhibitUnavailable(false);
      setExhibitReadyRev((r) => r + 1);
      return stage;
    } catch {
      setExhibitUnavailable(true);
      return null;
    }
  }, [activeSlide?.exhibitAngle, activeSlide?.exhibitFocus, activeSlide?.exhibitGuides, deck.theme]);

  // Instantiate lazy 3D exhibit stage ONLY when needed, and dispose cleanly when disabled
  useEffect(() => {
    if (!anySlideHas3D) {
      disposeExhibitStage();
      return;
    }
    let cancelled = false;
    void ensureExhibitStage().then((stage) => {
      if (cancelled && stage && !anySlideHas3D) {
        disposeExhibitStage();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [anySlideHas3D, disposeExhibitStage, ensureExhibitStage]);

  // Revoke every ephemeral object URL and dispose 3D stage when leaving Format Studio.
  useEffect(() => {
    const mapAtMount = mediaMapRef.current;
    const portraitsAtMount = featuredPortraitsRef.current;
    return () => {
      exportAbortRef.current?.abort();
      disposeExhibitStage();
      mapAtMount.forEach((asset) => revokeAsset(asset));
      mapAtMount.clear();
      featuredPortraitCancelsRef.current.forEach((cancel) => cancel());
      portraitsAtMount.forEach((image) => {
        image.onload = null;
        image.onerror = null;
        image.src = '';
      });
      portraitsAtMount.clear();
      featuredPortraitLoadsRef.current.clear();
      featuredPortraitCancelsRef.current.clear();
      failedPortraitUrlsRef.current.clear();
    };
  }, [disposeExhibitStage]);

  // Ensure activeSlideId always points to a valid slide.
  useEffect(() => {
    if (!deck.slides.some((s) => s.id === activeSlideId) && deck.slides[0]) {
      setActiveSlideId(deck.slides[0].id);
    }
  }, [deck.slides, activeSlideId]);

  useEffect(() => {
    if (!activeFeaturedPortraitUrl) return;
    let cancelled = false;
    void ensureFeaturedPortrait(activeFeaturedPortraitUrl).then(() => {
      if (!cancelled) setMediaRevision((revision) => revision + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [activeFeaturedPortraitUrl, ensureFeaturedPortrait]);

  const syncExhibitStageForSlide = useCallback(
    (
      slide: CarouselSlideMeta,
      asset: EphemeralMediaAsset | undefined,
      motionProgress01 = 0,
    ): HTMLCanvasElement | null => {
      const stage = exhibitStageRef.current;
      if (!stage || !slide.include3dExhibit) return null;

      stage.setTheme(deck.theme);
      stage.setFocus(slide.exhibitFocus ?? 'hourglass', true);
      stage.setCameraPreset(slide.exhibitAngle ?? 'three-quarter', true);
      stage.setShowGuides(slide.exhibitGuides ?? true);
      stage.applySlideMotionFrame(slide.exhibitMotion ?? 'slow-orbit', motionProgress01);

      const texKey = asset ? `${asset.objectUrl}:${asset.kind}` : '';
      if (lastAppliedExhibitTextureRef.current !== texKey) {
        lastAppliedExhibitTextureRef.current = texKey;
        stage.setMediaTexture(asset?.objectUrl ?? null, asset?.kind ?? null);
      }

      stage.renderNow();
      return stage.getCanvasElement();
    },
    [deck.theme],
  );

  const renderCurrentFrame = useCallback(
    (motionProgress01 = 0) => {
      const canvas = previewCanvasRef.current;
      if (!canvas || !activeSlide) return;
      const asset = mediaMapRef.current.get(activeSlide.id);
      const exhibitCanvas = activeSlide.include3dExhibit
        ? syncExhibitStageForSlide(activeSlide, asset, motionProgress01)
        : null;

      renderCarouselSlideToCanvas(canvas, deck, activeIndex, asset, {
        ...getFeaturedRenderOptions(activeSlide),
        scale: 1,
        showSafeMargins,
        safeZoneOverlays: showSafeMargins ? safeZoneOverlays : [],
        exhibitCanvas,
      });
    },
    [
      deck,
      activeIndex,
      activeSlide,
      showSafeMargins,
      safeZoneOverlays,
      syncExhibitStageForSlide,
      getFeaturedRenderOptions,
    ],
  );

  // Re-render live canvas whenever deck, slide, fonts, safe margins, 3D stage, or ephemeral media updates.
  useEffect(() => {
    renderCurrentFrame(0);
  }, [renderCurrentFrame, mediaRevision, fontsLoaded, exhibitReadyRev]);

  // Animate canvas continuously when active slide has a playing video or deck preview is active.
  useEffect(() => {
    const asset = activeSlide ? mediaMapRef.current.get(activeSlide.id) : undefined;
    const isVideo = asset?.kind === 'video' && asset.videoEl;

    if (!isPlayingPreview && !isVideo) {
      return;
    }

    let rafId = 0;
    let cancelled = false;
    const slideDurMs =
      isVideo &&
      asset?.videoEl &&
      Number.isFinite(asset.videoEl.duration) &&
      asset.videoEl.duration > 0
        ? Math.min(30, Math.max(1.5, asset.videoEl.duration)) * 1000
        : Math.max(1.5, Math.min(12, activeSlide?.staticDurationSec || 3.5)) * 1000;
    const edgeHoldMs = Math.min(
      Math.max(0, Math.min(1500, Math.round((deck.videoHoldEdgeSec ?? 0.5) * 1000))),
      slideDurMs * 0.28,
    );

    if (isVideo && asset?.videoEl) {
      asset.videoEl.muted = true;
      asset.videoEl.playsInline = true;
      asset.videoEl.loop = !isPlayingPreview;
      if (isPlayingPreview) {
        try {
          asset.videoEl.currentTime = 0;
        } catch {
          // Ignore seek errors
        }
      }
      void asset.videoEl.play().catch(() => {});
    }

    const startTime = performance.now();

    const loop = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startTime;
      let motionProgress = 0;
      if (isPlayingPreview && activeSlide?.include3dExhibit) {
        if (elapsed <= edgeHoldMs) {
          motionProgress = 0;
        } else if (elapsed >= slideDurMs - edgeHoldMs) {
          motionProgress = 1;
        } else {
          const span = Math.max(1, slideDurMs - edgeHoldMs * 2);
          const linear = Math.max(0, Math.min(1, (elapsed - edgeHoldMs) / span));
          motionProgress = 0.5 - 0.5 * Math.cos(Math.PI * linear);
        }
      }
      renderCurrentFrame(motionProgress);

      if (isPlayingPreview) {
        const pct = Math.min(100, Math.round((elapsed / slideDurMs) * 100));
        setPreviewProgressPct(pct);

        if (elapsed >= slideDurMs) {
          if (activeIndex < deck.slides.length - 1) {
            setActiveSlideId(deck.slides[activeIndex + 1].id);
            setPreviewProgressPct(0);
            return;
          } else {
            setIsPlayingPreview(false);
            setPreviewProgressPct(100);
            if (isVideo && asset?.videoEl) asset.videoEl.pause();
            return;
          }
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (isVideo && asset?.videoEl && !isPlayingPreview) {
        asset.videoEl.pause();
      }
    };
  }, [
    activeIndex,
    activeSlide,
    deck.slides,
    deck.videoHoldEdgeSec,
    isPlayingPreview,
    mediaRevision,
    renderCurrentFrame,
  ]);

  function flashNotice(message: string) {
    setError(null);
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3500);
  }

  function updateActiveSlide(patch: Partial<CarouselSlideMeta>) {
    if (!activeSlide) return;
    setDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s) =>
        s.id === activeSlide.id ? { ...s, ...patch } : s,
      ),
    }));
  }

  function handleAddSlide(template: CarouselTemplateId = 'single') {
    if (deck.slides.length >= 20) {
      setError('Maximum 20 slides per Format Studio deck.');
      return;
    }
    const created = createSlideForTemplate(template, {
      footer: deck.handleFooter,
    });
    setDeck((prev) => {
      const next = [...prev.slides];
      next.splice(activeIndex + 1, 0, created);
      return { ...prev, slides: next };
    });
    setActiveSlideId(created.id);
    if (template === 'featuring') setInspectorTab('template');
    flashNotice(`Added ${CAROUSEL_TEMPLATES.find((t) => t.id === template)?.name ?? 'slide'}.`);
  }

  function handleDuplicateSlide() {
    if (!activeSlide || deck.slides.length >= 20) return;
    const copy = duplicateSlide(activeSlide);
    setDeck((prev) => {
      const next = [...prev.slides];
      next.splice(activeIndex + 1, 0, copy);
      return { ...prev, slides: next };
    });
    setActiveSlideId(copy.id);
    flashNotice('Duplicated slide text and layout. Upload media separately if needed.');
  }

  function handleMoveSlide(delta: -1 | 1) {
    const target = activeIndex + delta;
    if (target < 0 || target >= deck.slides.length) return;
    setDeck((prev) => {
      const next = [...prev.slides];
      const [moved] = next.splice(activeIndex, 1);
      next.splice(target, 0, moved);
      return { ...prev, slides: next };
    });
  }

  function handleReorderByDrop(targetSlideId: string) {
    if (!dragSlideId || dragSlideId === targetSlideId) {
      setDragSlideId(null);
      setDragOverSlideId(null);
      return;
    }
    setDeck((prev) => {
      const fromIdx = prev.slides.findIndex((s) => s.id === dragSlideId);
      const toIdx = prev.slides.findIndex((s) => s.id === targetSlideId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const next = [...prev.slides];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, slides: next };
    });
    setDragSlideId(null);
    setDragOverSlideId(null);
  }

  function handleDeleteSlide(slideId: string) {
    if (deck.slides.length <= 1) {
      setError('A deck requires at least one slide.');
      return;
    }
    const existing = mediaMapRef.current.get(slideId);
    if (existing) {
      revokeAsset(existing);
      mediaMapRef.current.delete(slideId);
      setMediaRevision((r) => r + 1);
    }

    const idx = deck.slides.findIndex((s) => s.id === slideId);
    const nextSlides = deck.slides.filter((s) => s.id !== slideId);
    setDeck((prev) => ({ ...prev, slides: nextSlides }));
    if (activeSlideId === slideId) {
      const fallback = nextSlides[Math.max(0, idx - 1)] ?? nextSlides[0];
      if (fallback) setActiveSlideId(fallback.id);
    }
  }

  function handleUploadMedia(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !activeSlide) return;

    const isImg = file.type.startsWith('image/');
    const isVid = file.type.startsWith('video/');
    if (!isImg && !isVid) {
      setError('Please choose a valid image or video file.');
      return;
    }

    const previous = mediaMapRef.current.get(activeSlide.id);
    if (previous) revokeAsset(previous);

    const objectUrl = URL.createObjectURL(file);

    if (isImg) {
      const img = new Image();
      img.onload = () => {
        setMediaRevision((r) => r + 1);
      };
      img.onerror = () => {
        setError('Could not read the selected image file.');
      };
      img.src = objectUrl;

      mediaMapRef.current.set(activeSlide.id, {
        slideId: activeSlide.id,
        kind: 'image',
        objectUrl,
        fileName: `${file.name} (${formatBytesShort(file.size)})`,
        mimeType: file.type,
        imageEl: img,
      });
      setMediaRevision((r) => r + 1);
      flashNotice('Image loaded in session memory only.');
      return;
    }

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onloadedmetadata = () => {
      const entry = mediaMapRef.current.get(activeSlide.id);
      if (entry && entry.objectUrl === objectUrl) {
        entry.durationSec = Number.isFinite(video.duration) ? video.duration : undefined;
      }
      setMediaRevision((r) => r + 1);
    };
    video.onloadeddata = () => {
      try {
        video.currentTime = Math.min(0.1, video.duration || 0);
      } catch {
        // Ignore seek errors
      }
      setMediaRevision((r) => r + 1);
    };
    video.onerror = () => {
      setError('Could not decode the selected video file in this browser.');
    };
    video.src = objectUrl;

    mediaMapRef.current.set(activeSlide.id, {
      slideId: activeSlide.id,
      kind: 'video',
      objectUrl,
      fileName: `${file.name} (${formatBytesShort(file.size)})`,
      mimeType: file.type,
      videoEl: video,
    });
    setMediaRevision((r) => r + 1);
    flashNotice('Video loaded in session memory only.');
  }

  function handleRemoveMedia() {
    if (!activeSlide) return;
    const asset = mediaMapRef.current.get(activeSlide.id);
    if (!asset) return;
    revokeAsset(asset);
    mediaMapRef.current.delete(activeSlide.id);
    setMediaRevision((r) => r + 1);
    flashNotice('Removed session media and freed browser memory.');
  }

  function handleApplyQuickPopulate() {
    if (!activeSlide || !selectedPopulateId) return;

    if (populateSource === 'entry') {
      const entry = entries.find((e) => e.id === selectedPopulateId);
      if (!entry) return;
      const coreWing = formatCoreWing(entry.core, entry.wing);
      const trifix = formatTrifix(entry.trifix, entry.trifixWings);
      const summary =
        entry.coreEvidence.trim() ||
        entry.notes.trim() ||
        entry.subtypeNotes.trim() ||
        entry.subtitle.trim();
      updateActiveSlide({
        eyebrow: entry.category || 'Catalog Record',
        headline: entry.name,
        typeLine: `Core ${coreWing} · ${trifix} · ${entry.instincts}`,
        subtitle: entry.subtitle || `${entry.category} entry`,
        body: summary.slice(0, 280),
        quote: summary.slice(0, 260),
        attribution: entry.sourceCredit || 'The Enneagram Compendium',
      });
      flashNotice(`Populated fields from ${entry.name}.`);
      return;
    }

    if (populateSource === 'core') {
      const core = libraryData.coreTypes.find((c) => c.type === selectedPopulateId);
      if (!core) return;
      updateActiveSlide({
        eyebrow: `Core Type · ${core.center} Center`,
        headline: `Point ${core.type}: ${core.label}`,
        typeLine: `Fixation: ${core.coreFixation} · Virtue: ${core.virtue}`,
        subtitle: core.epithet,
        body: core.houseSummary.slice(0, 290),
        leftLabel: 'Core Fixation',
        leftHeading: core.coreFixation,
        leftBody: `Passion: ${core.passion}. Defense: ${core.defenseMechanism}.`,
        rightLabel: 'Restored Virtue',
        rightHeading: core.virtue,
        rightBody: core.arrowNote.slice(0, 240),
        quote: core.houseSummary.slice(0, 240),
        attribution: core.attribution || 'Compendium Editorial Desk',
      });
      flashNotice(`Populated fields from Point ${core.type}.`);
      return;
    }

    if (populateSource === 'wing') {
      const wing = libraryData.wings.find((w) => w.code === selectedPopulateId);
      if (!wing) return;
      updateActiveSlide({
        eyebrow: `Wing Pair · ${wing.center} Center`,
        headline: `${wing.code}: ${wing.title}`,
        typeLine: `Core ${wing.core} tilted by ${wing.wing}`,
        subtitle: wing.pacing,
        body: wing.expressionShift.slice(0, 290),
        leftLabel: 'Tone & Pacing',
        leftHeading: wing.title,
        leftBody: `${wing.pacing} ${wing.tone}`.slice(0, 240),
        rightLabel: 'Unchanged Core',
        rightHeading: `Core ${wing.core} Structure`,
        rightBody: wing.unchangedCore.slice(0, 240),
        quote: wing.expressionShift.slice(0, 240),
        attribution: wing.attribution || 'Compendium Editorial Desk',
      });
      flashNotice(`Populated fields from ${wing.code}.`);
      return;
    }

    const drive = libraryData.instincts.find((d) => d.id === selectedPopulateId);
    if (!drive) return;
    updateActiveSlide({
      eyebrow: `Instinctual Drive · ${drive.code}`,
      headline: drive.name,
      typeLine: drive.primaryArena,
      subtitle: 'Stacking & Counter-Type Mechanics',
      body: drive.houseThesis.slice(0, 290),
      leftLabel: 'Stacking Mechanics',
      leftHeading: `${drive.code} Dominant`,
      leftBody: drive.stackingMechanics.slice(0, 240),
      rightLabel: 'Counter-Type Tension',
      rightHeading: 'Primary Cost',
      rightBody: drive.counterTypeTension.slice(0, 240),
      quote: drive.houseThesis.slice(0, 240),
      attribution: 'Compendium Editorial Desk',
    });
    flashNotice(`Populated fields from ${drive.name}.`);
  }

  function handleLoadStarterDeck() {
    mediaMapRef.current.forEach((asset) => revokeAsset(asset));
    mediaMapRef.current.clear();
    setMediaRevision((r) => r + 1);
    const nextDeck = buildStarterDeck(starterPresetId, libraryData, deck);
    setDeck(nextDeck);
    setActiveSlideId(nextDeck.slides[0]?.id ?? '');
    setSafeZoneOverlays(getDefaultSafeOverlaysForPreset(nextDeck.preset));
    setIsPlayingPreview(false);
    setPreviewProgressPct(0);
    const presetInfo = STARTER_DECK_PRESETS.find((p) => p.id === starterPresetId);
    flashNotice(`Loaded ${presetInfo?.name ?? 'starter deck'} (${nextDeck.slides.length} slides).`);
  }

  function handleBatchPopulateDeck() {
    mediaMapRef.current.forEach((asset) => revokeAsset(asset));
    mediaMapRef.current.clear();
    setMediaRevision((r) => r + 1);
    const populated = buildBatchPopulatedSlides(
      batchOptionId,
      libraryData,
      deck.handleFooter,
      deck.issueStamp,
    );
    setDeck((prev) => ({
      ...prev,
      deckTitle: populated.deckTitle,
      slides: populated.slides,
    }));
    setActiveSlideId(populated.slides[0]?.id ?? '');
    setIsPlayingPreview(false);
    setPreviewProgressPct(0);
    flashNotice(`Populated ${populated.slides.length} slides for ${populated.deckTitle}.`);
  }

  function handleToggleSafeOverlay(overlayId: SafeZoneOverlayId) {
    setShowSafeMargins(true);
    setSafeZoneOverlays((prev) =>
      prev.includes(overlayId)
        ? prev.filter((item) => item !== overlayId)
        : [...prev, overlayId],
    );
  }

  function handleApplyDefaultFooterToAll() {
    setDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((s) => ({
        ...s,
        footer: prev.handleFooter,
      })),
    }));
    flashNotice('Applied default footer handle across all slides in deck.');
  }

  function handleExportDeckJson() {
    try {
      const payload = buildCarouselExportPayload(deck);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${getExportFilenameBase(deck.preset, undefined, deck.deckTitle)}-metadata-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      flashNotice('Exported text, preset, and template metadata JSON (no uploaded media included).');
    } catch {
      setError('Could not export Format Studio metadata JSON.');
    }
  }

  async function handleImportDeckJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseCarouselImportPayload(text);
      mediaMapRef.current.forEach((asset) => revokeAsset(asset));
      mediaMapRef.current.clear();
      setMediaRevision((r) => r + 1);
      setDeck(imported);
      setActiveSlideId(imported.slides[0]?.id ?? '');
      flashNotice('Imported Format Studio metadata. Re-attach any session images or videos locally.');
    } catch {
      setError('Import failed. Please choose a valid Format Studio JSON backup.');
    }
  }

  function handleRestoreDefaults() {
    mediaMapRef.current.forEach((asset) => revokeAsset(asset));
    mediaMapRef.current.clear();
    setMediaRevision((r) => r + 1);
    const fresh = clearCarouselDeck();
    setDeck(fresh);
    setActiveSlideId(fresh.slides[0]?.id ?? '');
    setConfirmResetOpen(false);
    flashNotice('Restored default Format Studio deck.');
  }

  async function handleExportSinglePng() {
    if (!activeSlide || exportBusy) return;
    setError(null);
    setExportBusy(true);
    setExportLabel(`Rendering slide ${String(activeIndex + 1).padStart(2, '0')} PNG...`);
    setExportPercent(40);
    try {
      const asset = mediaMapRef.current.get(activeSlide.id);
      if (activeSlide.include3dExhibit) {
        await ensureExhibitStage();
      }
      const exhibitCanvas = activeSlide.include3dExhibit
        ? syncExhibitStageForSlide(activeSlide, asset, 0)
        : null;
      const renderOptions = await loadFeaturedRenderOptions(activeSlide);
      const filename = await exportSlideAsPng(
        deck,
        activeIndex,
        asset,
        exhibitCanvas,
        renderOptions,
      );
      setExportPercent(100);
      flashNotice(`Downloaded ${filename}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PNG export failed.');
    } finally {
      setExportBusy(false);
      setExportLabel(null);
      setExportPercent(0);
    }
  }

  async function handleExportAllPngs() {
    if (exportBusy) return;
    setError(null);
    setExportBusy(true);
    const controller = new AbortController();
    exportAbortRef.current = controller;
    try {
      if (anySlideHas3D) {
        await ensureExhibitStage();
      }
      await exportDeckAsPngs(
        deck,
        mediaMapRef.current,
        (current, total) => {
          setExportLabel(`Exporting PNG ${current} of ${total}...`);
          setExportPercent(Math.round((current / total) * 100));
        },
        controller.signal,
        (slide) =>
          slide.include3dExhibit
            ? syncExhibitStageForSlide(slide, mediaMapRef.current.get(slide.id), 0)
            : null,
        loadFeaturedRenderOptions,
      );
      if (!controller.signal.aborted) {
        flashNotice(`Downloaded ${deck.slides.length} PNG slides in sequence.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deck PNG export failed.');
    } finally {
      exportAbortRef.current = null;
      setExportBusy(false);
      setExportLabel(null);
      setExportPercent(0);
    }
  }

  async function handleExportContactSheet() {
    if (exportBusy) return;
    setError(null);
    setExportBusy(true);
    setExportLabel('Rendering broadsheet contact sheet...');
    setExportPercent(45);
    try {
      if (anySlideHas3D) {
        await ensureExhibitStage();
      }
      const filename = await exportContactSheetPng(
        deck,
        mediaMapRef.current,
        (slide) =>
          slide.include3dExhibit
            ? syncExhibitStageForSlide(slide, mediaMapRef.current.get(slide.id), 0)
            : null,
        loadFeaturedRenderOptions,
      );
      setExportPercent(100);
      flashNotice(`Downloaded ${filename}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Contact sheet export failed.');
    } finally {
      setExportBusy(false);
      setExportLabel(null);
      setExportPercent(0);
    }
  }

  async function handleExportVideo(mode: 'slide' | 'deck') {
    if (exportBusy) return;
    if (!videoCodec.supported) {
      setError(
        'Video export is unavailable in this browser. Use PNG export instead or open Studio in Chrome, Edge, or Firefox.',
      );
      return;
    }

    setError(null);
    setIsPlayingPreview(false);
    setExportBusy(true);
    const controller = new AbortController();
    exportAbortRef.current = controller;

    const indices =
      mode === 'slide' ? [activeIndex] : deck.slides.map((_, idx) => idx);
    const filenameBase =
      mode === 'slide'
        ? getExportFilenameBase(deck.preset, activeIndex, deck.deckTitle)
        : getExportFilenameBase(deck.preset, undefined, deck.deckTitle);

    try {
      const needs3d = indices.some((idx) => Boolean(deck.slides[idx]?.include3dExhibit));
      if (needs3d) {
        await ensureExhibitStage();
      }

      const codec = await exportSlidesAsVideo(
        deck,
        indices,
        mediaMapRef.current,
        filenameBase,
        (status, percent) => {
          setExportLabel(status);
          setExportPercent(percent);
        },
        controller.signal,
        (slide, asset, _elapsedMs, _slideDurMs, motionProgress01) =>
          slide.include3dExhibit
            ? syncExhibitStageForSlide(slide, asset, motionProgress01)
            : null,
        loadFeaturedRenderOptions,
      );
      if (!controller.signal.aborted) {
        flashNotice(`Downloaded ${filenameBase}.${codec.extension}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video export failed.');
    } finally {
      exportAbortRef.current = null;
      setExportBusy(false);
      setExportLabel(null);
      setExportPercent(0);
    }
  }

  const presetMeta = getFormatPresetMeta(deck.preset);
  const dims = getDeckDimensions(deck.preset, deck.aspect);
  const currentThemePalette = CAROUSEL_PALETTES[deck.theme];
  const anySlideHasVideo = deck.slides.some(
    (s) => mediaMapRef.current.get(s.id)?.kind === 'video',
  );
  const copyLimits = getPresetCopyLimits(deck.preset, activeSlide?.template ?? 'cover');
  const activeStarterMeta =
    STARTER_DECK_PRESETS.find((p) => p.id === starterPresetId) ?? STARTER_DECK_PRESETS[0];
  const singlePngPreviewFilename = `${getExportFilenameBase(deck.preset, activeIndex, deck.deckTitle)}.png`;

  // Proportional preview fit so portrait (9:16, 4:5) and landscape (16:9, 4:3) stay crisp above the fold
  const canvasRatio = dims.width / dims.height;
  const maxStageWidth = canvasRatio > 1.1 ? 660 : 480;
  const maxStageHeight = 500;
  const fitHeight = Math.min(maxStageHeight, Math.round(maxStageWidth / canvasRatio));
  const fitWidth = Math.round(fitHeight * canvasRatio);

  return (
    <section className="max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 sm:py-7">
      <EditorialPageHeader
        kicker="Editorial Desk · Format Studio"
        title="Format Studio"
        description="Compose Instagram carousels and Stories, YouTube Classic (4:3), Thumbnails, Shorts, and Chapter Slates. Uploaded media stays strictly in browser memory."
        actions={
          <>
            {onBackToDesk && (
              <button
                type="button"
                onClick={onBackToDesk}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Desk
              </button>
            )}
            <button
              type="button"
              onClick={handleExportDeckJson}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleImportDeckJson(e)}
            />
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Defaults
            </button>
          </>
        }
      />

      {/* Feedback Banner */}
      {(notice || error) && (
        <div
          className={`mt-4 px-4 py-2.5 border text-xs flex items-center justify-between gap-3 ${
            error
              ? 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
              : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {!error && <Check className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />}
            {error || notice}
          </span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => {
              setError(null);
              setNotice(null);
            }}
            className="p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Slide Rail */}
      <div className="mt-4 border border-[var(--border-line)] bg-[var(--bg-bar)]/70 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-line)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] whitespace-nowrap">
              Slide Rail
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--accent-text)] font-medium">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(deck.slides.length).padStart(2, '0')}
            </span>
            <span className="hidden md:inline font-mono text-[11px] text-[var(--text-muted)]">
              Drag cards or use arrows to reorder
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowWorkflowPresets((prev) => !prev)}
              aria-expanded={showWorkflowPresets}
              className={`h-8 px-2.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border cursor-pointer whitespace-nowrap ${
                showWorkflowPresets
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                  : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Starter Decks &amp; Batch
            </button>
            <button
              type="button"
              onClick={() => handleAddSlide(newSlideTemplate)}
              className="h-8 px-2.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Slide
            </button>
            <select
              aria-label="New slide template"
              value={newSlideTemplate}
              onChange={(event) =>
                setNewSlideTemplate(event.target.value as CarouselTemplateId)
              }
              className="h-8 max-w-32 px-1.5 bg-[var(--bg-surface)] border border-[var(--border-line)] text-[11px] text-[var(--text-primary)]"
            >
              {CAROUSEL_TEMPLATES.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.shortName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleDuplicateSlide}
              title="Duplicate active slide"
              className="h-8 px-2.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => handleMoveSlide(-1)}
              disabled={activeIndex === 0}
              aria-label="Move slide left"
              title="Move slide left"
              className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleMoveSlide(1)}
              disabled={activeIndex >= deck.slides.length - 1}
              aria-label="Move slide right"
              title="Move slide right"
              className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => activeSlide && handleDeleteSlide(activeSlide.id)}
              disabled={deck.slides.length <= 1}
              aria-label="Delete active slide"
              title="Delete active slide"
              className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (isPlayingPreview) {
                  setIsPlayingPreview(false);
                } else {
                  setActiveSlideId(deck.slides[0]?.id ?? activeSlideId);
                  setPreviewProgressPct(0);
                  setIsPlayingPreview(true);
                }
              }}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] cursor-pointer whitespace-nowrap"
            >
              {isPlayingPreview ? (
                <>
                  <Pause className="w-3 h-3" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  Preview Deck
                </>
              )}
            </button>
          </div>
        </div>

        {showWorkflowPresets && (
          <div className="mt-2.5 pt-2.5 pb-1 border-b border-[var(--border-line)] grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-3 border border-[var(--border-line)] bg-[var(--bg-surface)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--accent-text)]">
                  Starter Deck Presets
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {activeStarterMeta.slideCountLabel}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Starter deck preset"
                  value={starterPresetId}
                  onChange={(e) => setStarterPresetId(e.target.value as StarterDeckPresetId)}
                  className="flex-1 h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                >
                  {STARTER_DECK_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name} ({preset.slideCountLabel})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleLoadStarterDeck}
                  className="h-9 px-3 font-mono text-[11px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
                >
                  Load Starter
                </button>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-snug">
                {activeStarterMeta.description}
              </p>
            </div>

            <div className="p-3 border border-[var(--border-line)] bg-[var(--bg-surface)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--accent-text)]">
                  Batch Populate Sequence
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  Triads · Centers · Wings
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Batch populate sequence"
                  value={batchOptionId}
                  onChange={(e) => setBatchOptionId(e.target.value)}
                  className="flex-1 h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                >
                  {(['Center', 'Triad', 'Wing Set', 'Instinct Trio'] as const).map((group) => (
                    <optgroup key={group} label={group}>
                      {BATCH_POPULATE_OPTIONS.filter((opt) => opt.group === group).map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleBatchPopulateDeck}
                  className="h-9 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-bar)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer whitespace-nowrap"
                >
                  Populate Sequence
                </button>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-snug">
                Generates a complete multi-slide deck from Compendium Library records; every headline and body field remains editable inline.
              </p>
            </div>
          </div>
        )}

        <div className="mt-2.5 flex items-stretch gap-2 overflow-x-auto pb-0.5">
          {deck.slides.map((slide, idx) => {
            const isSelected = slide.id === activeSlide?.id;
            const isDropTarget = dragOverSlideId === slide.id && dragSlideId !== slide.id;
            const meta = CAROUSEL_TEMPLATES.find((t) => t.id === slide.template);
            const media = mediaMapRef.current.get(slide.id);
            const label =
              slide.headline.trim() ||
              slide.quote.trim() ||
              meta?.name ||
              `Slide ${idx + 1}`;

            return (
              <button
                key={slide.id}
                type="button"
                draggable
                onDragStart={(e: DragEvent<HTMLButtonElement>) => {
                  setDragSlideId(slide.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e: DragEvent<HTMLButtonElement>) => {
                  e.preventDefault();
                  if (dragOverSlideId !== slide.id) setDragOverSlideId(slide.id);
                }}
                onDrop={(e: DragEvent<HTMLButtonElement>) => {
                  e.preventDefault();
                  handleReorderByDrop(slide.id);
                }}
                onDragEnd={() => {
                  setDragSlideId(null);
                  setDragOverSlideId(null);
                }}
                onClick={() => {
                  setIsPlayingPreview(false);
                  setPreviewProgressPct(0);
                  setActiveSlideId(slide.id);
                }}
                className={`group w-36 shrink-0 text-left px-2.5 py-2 border transition-colors cursor-pointer ${
                  isDropTarget
                    ? 'border-dashed border-[var(--accent)] bg-[var(--accent-soft)]'
                    : isSelected
                      ? 'border-[var(--accent)] bg-[var(--bg-surface)] shadow-[2px_2px_0_var(--accent)]'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)]/80 hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[11px] uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1">
                    <GripVertical className="w-3 h-3 text-[var(--text-muted)] opacity-60 group-hover:opacity-100" />
                    <span
                      className={`tabular-nums ${
                        isSelected
                          ? 'text-[var(--accent-text)] font-medium'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                    {slide.include3dExhibit && (
                      <Box className="w-3 h-3 text-[var(--accent-text)]" aria-label="3D Exhibit enabled" />
                    )}
                    {media?.kind === 'video' && (
                      <Film className="w-3 h-3 text-[var(--accent-text)]" aria-label="Has video" />
                    )}
                    {media?.kind === 'image' && (
                      <ImageIcon className="w-3 h-3 text-[var(--accent-text)]" aria-label="Has image" />
                    )}
                    <span>{meta?.shortName}</span>
                  </span>
                </div>
                <p className="mt-1 font-serif text-xs font-medium text-[var(--text-primary)] truncate">
                  {label}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Studio Workspace */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_420px] gap-5 items-start">
        {/* LEFT COLUMN: Focused Preview Stage + Export Bar */}
        <div className="space-y-4 min-w-0">
          {/* Stage Controls Bar: Presets + Paper Mode + Safe Zones */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-3 space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-1.5">
              {FORMAT_PRESETS.map((preset) => {
                const active = deck.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      const nextPreset = preset.id as FormatPresetId;
                      setDeck((prev) => ({
                        ...prev,
                        preset: nextPreset,
                      }));
                      setSafeZoneOverlays(getDefaultSafeOverlaysForPreset(nextPreset));
                    }}
                    className={`text-left px-2.5 py-2 border transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div
                      className={`font-serif text-xs font-semibold leading-tight truncate ${
                        active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {preset.shortName}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                      {preset.ratioLabel}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {/* Paper Mode Toggle */}
                <div className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
                  {(['light', 'sepia', 'dark'] as CarouselThemeId[]).map((tid) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setDeck((prev) => ({ ...prev, theme: tid }))}
                      className={`h-8 px-2.5 font-mono text-[11px] uppercase tracking-wider cursor-pointer ${
                        deck.theme === tid
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tid}
                    </button>
                  ))}
                </div>

                {/* IG Aspect Toggle */}
                {deck.preset === 'ig-carousel' && (
                  <div className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
                    {(['4:5', '1:1'] as CarouselAspect[]).map((asp) => (
                      <button
                        key={asp}
                        type="button"
                        onClick={() => setDeck((prev) => ({ ...prev, aspect: asp }))}
                        className={`h-8 px-2.5 font-mono text-[11px] uppercase tracking-wider cursor-pointer tabular-nums ${
                          deck.aspect === asp
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {asp}
                      </button>
                    ))}
                  </div>
                )}

                {/* Safe-Zone Guide Master Toggle (Preview-only) */}
                <button
                  type="button"
                  onClick={() => setShowSafeMargins((prev) => !prev)}
                  aria-pressed={showSafeMargins}
                  className={`h-8 px-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border cursor-pointer whitespace-nowrap ${
                    showSafeMargins
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Safe Zones
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {deck.preset === 'yt-classic' && (
                  <label className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={deck.classicPillarbox}
                      onChange={(e) =>
                        setDeck((prev) => ({ ...prev, classicPillarbox: e.target.checked }))
                      }
                      className="accent-[var(--accent)] w-3.5 h-3.5"
                    />
                    4:3 Matte
                  </label>
                )}

                <label className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={deck.sepiaTone}
                    onChange={(e) =>
                      setDeck((prev) => ({ ...prev, sepiaTone: e.target.checked }))
                    }
                    className="accent-[var(--accent)] w-3.5 h-3.5"
                  />
                  Sepia media
                </label>

                <label className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={deck.showSlideNumbers}
                    onChange={(e) =>
                      setDeck((prev) => ({ ...prev, showSlideNumbers: e.target.checked }))
                    }
                    className="accent-[var(--accent)] w-3.5 h-3.5"
                  />
                  Numbers
                </label>
              </div>
            </div>

            {showSafeMargins && (
              <div className="pt-2 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Preview overlays (never exported):
                </span>
                <div className="inline-flex flex-wrap border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
                  {SAFE_ZONE_OPTIONS.map((opt) => {
                    const active = safeZoneOverlays.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleToggleSafeOverlay(opt.id)}
                        className={`h-7 px-2.5 font-mono text-[11px] uppercase tracking-wider cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                            : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Live Preview Stage Well */}
          <div className="border border-[var(--border-strong)] bg-[var(--bg-bar)] p-4 sm:p-5 flex flex-col items-center justify-center">
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3 font-mono text-[11px] text-[var(--text-muted)]">
              <span className="tabular-nums">
                {presetMeta.name} · {dims.width} x {dims.height} px · {currentThemePalette.label}
              </span>
              <span className="inline-flex items-center gap-2">
                {activeMedia?.kind === 'video' && (
                  <span className="text-[var(--accent-text)]">
                    Video ready{activeMedia.durationSec ? ` (${activeMedia.durationSec.toFixed(1)}s)` : ''}
                  </span>
                )}
                <span>{activeTemplateMeta?.name}</span>
              </span>
            </div>

            {isPlayingPreview && (
              <div
                style={{ maxWidth: `${fitWidth}px` }}
                className="w-full h-1 bg-[var(--border-line)] mb-3 overflow-hidden"
              >
                <div
                  className="h-full bg-[var(--accent)] transition-all duration-100"
                  style={{ width: `${previewProgressPct}%` }}
                />
              </div>
            )}

            <div
              className="w-full shadow-[6px_6px_0_rgba(0,0,0,0.22)] border border-[var(--border-strong)] overflow-hidden"
              style={{
                maxWidth: `${fitWidth}px`,
                aspectRatio: `${dims.width} / ${dims.height}`,
              }}
            >
              <canvas
                ref={previewCanvasRef}
                className="w-full h-full block"
                aria-label={`Live preview of slide ${activeIndex + 1}`}
              />
            </div>

            <p className="mt-3 text-[11px] font-mono text-[var(--text-muted)] text-center">
              {showSafeMargins
                ? 'Safe-margin guides shown in preview only and omitted from PNG and video exports.'
                : `${presetMeta.description} Exports at exact ${dims.width}x${dims.height} px.`}
            </p>
          </div>

          {/* Primary Export Bar */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                  Export Studio Output
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {videoCodec.supported
                    ? `Video encoder ready (${videoCodec.label}). PNG files export at 2x supersampled crispness.`
                    : 'Video codec unavailable in this browser. PNG exports remain fully available.'}
                </p>
              </div>
              {exportBusy && (
                <button
                  type="button"
                  onClick={() => exportAbortRef.current?.abort()}
                  className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            {exportBusy && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-text)]">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {exportLabel || 'Rendering...'}
                  </span>
                  <span className="tabular-nums">{exportPercent}%</span>
                </div>
                <div className="w-full h-1.5 bg-[var(--bg-bar)] border border-[var(--border-line)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-150"
                    style={{ width: `${exportPercent}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2 pt-0.5">
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleExportSinglePng()}
                className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-mono uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Slide PNG
              </button>
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleExportAllPngs()}
                className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                All PNGs ({deck.slides.length})
              </button>
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleExportContactSheet()}
                className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Contact Sheet
              </button>
              <button
                type="button"
                disabled={exportBusy || !videoCodec.supported}
                onClick={() => void handleExportVideo('slide')}
                className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-bar)]/70 text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <Video className="w-3.5 h-3.5" />
                Slide Video
              </button>
              <button
                type="button"
                disabled={exportBusy || !videoCodec.supported}
                onClick={() => void handleExportVideo('deck')}
                className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-bar)]/70 text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5" />
                {anySlideHasVideo ? 'Stitched Video' : 'Deck Video'}
              </button>
            </div>

            <div className="pt-1 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-muted)]">
              <span className="truncate">
                Next file: <span className="text-[var(--text-secondary)]">{singlePngPreviewFilename}</span>
              </span>
              {deck.issueStamp.trim() && (
                <span className="text-[var(--accent-text)] uppercase">
                  Stamp: {deck.issueStamp.trim()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Tabbed Inspector */}
        {activeSlide && (
          <aside className="lg:sticky lg:top-4 border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
            {/* Inspector Tabs */}
            <div
              role="tablist"
              aria-label="Slide inspector tabs"
              className="grid grid-cols-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/75 divide-x divide-[var(--border-line)]"
            >
              {(
                [
                  { id: 'copy', label: 'Slide Copy' },
                  { id: 'template', label: 'Template & Media' },
                  { id: 'framing', label: 'Deck Framing' },
                ] as const
              ).map((tab) => {
                const selected = inspectorTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setInspectorTab(tab.id)}
                    className={`relative h-10 px-2 font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap truncate ${
                      selected
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] font-medium'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--accent)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: SLIDE COPY */}
            {inspectorTab === 'copy' && (
              <div className="p-4 space-y-3.5">
                {/* Quick Populate */}
                <div className="border border-[var(--border-line)] bg-[var(--bg-bar)]/45 p-3">
                  <button
                    type="button"
                    onClick={() => setShowPopulate((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--accent-text)] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Quick Populate from Archive
                    </span>
                    <span>{showPopulate ? 'Hide' : 'Open'}</span>
                  </button>

                  {showPopulate && (
                    <div className="mt-2.5 pt-2.5 border-t border-[var(--border-line)] space-y-2.5">
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          [
                            { id: 'entry', label: 'Catalog' },
                            { id: 'core', label: 'Core' },
                            { id: 'wing', label: 'Wing' },
                            { id: 'instinct', label: 'Drive' },
                          ] as const
                        ).map((src) => (
                          <button
                            key={src.id}
                            type="button"
                            onClick={() => {
                              setPopulateSource(src.id);
                              setSelectedPopulateId('');
                            }}
                            className={`h-8 font-mono text-[11px] uppercase tracking-wider border cursor-pointer ${
                              populateSource === src.id
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-[var(--bg-input)] border-[var(--border-line)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {src.label}
                          </button>
                        ))}
                      </div>

                      <select
                        aria-label="Choose record to populate"
                        value={selectedPopulateId}
                        onChange={(e) => setSelectedPopulateId(e.target.value)}
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                      >
                        <option value="">Select source record...</option>
                        {populateSource === 'entry' &&
                          entries.map((entry) => (
                            <option key={entry.id} value={entry.id}>
                              {entry.name} ({formatCoreWing(entry.core, entry.wing)} · {entry.instincts})
                            </option>
                          ))}
                        {populateSource === 'core' &&
                          libraryData.coreTypes.map((c) => (
                            <option key={c.type} value={c.type}>
                              Point {c.type}: {c.label} ({c.coreFixation} / {c.virtue})
                            </option>
                          ))}
                        {populateSource === 'wing' &&
                          libraryData.wings.map((w) => (
                            <option key={w.code} value={w.code}>
                              {w.code}: {w.title}
                            </option>
                          ))}
                        {populateSource === 'instinct' &&
                          libraryData.instincts.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.code}: {d.name}
                            </option>
                          ))}
                      </select>

                      <button
                        type="button"
                        disabled={!selectedPopulateId}
                        onClick={handleApplyQuickPopulate}
                        className="w-full h-8 font-mono text-[11px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 cursor-pointer"
                      >
                        Apply to Slide Fields
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    {activeTemplateMeta?.name} Fields
                  </span>
                  <label className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                    <span>Hold</span>
                    <input
                      type="number"
                      min={1.5}
                      max={12}
                      step={0.5}
                      value={activeSlide.staticDurationSec}
                      onChange={(e) => {
                        const val = Number.parseFloat(e.target.value);
                        if (Number.isFinite(val)) {
                          updateActiveSlide({
                            staticDurationSec: Math.max(1.5, Math.min(12, val)),
                          });
                        }
                      }}
                      className="w-14 h-7 px-1.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-center tabular-nums text-[var(--text-primary)]"
                    />
                    <span>s</span>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Eyebrow
                  </span>
                  <input
                    type="text"
                    value={activeSlide.eyebrow}
                    onChange={(e) => updateActiveSlide({ eyebrow: e.target.value })}
                    className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  />
                </label>

                {activeSlide.template !== 'quote' && (() => {
                  const hLen = activeSlide.headline.trim().length;
                  const hEstLines = estimateWrappedLines(
                    activeSlide.headline,
                    copyLimits.headlineCharsPerLine,
                  );
                  const overChars = hLen > copyLimits.headlineChars;
                  const overLines = hEstLines > copyLimits.headlineLines;
                  return (
                    <label className="block space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          {activeSlide.template === 'single' ? 'Name / Title' : 'Headline'}
                        </span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            overChars || overLines
                              ? 'text-[var(--accent-text)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {hLen}/{copyLimits.headlineChars} ch · ~{hEstLines}/{copyLimits.headlineLines} ln
                        </span>
                      </div>
                      <input
                        type="text"
                        value={activeSlide.headline}
                        onChange={(e) => updateActiveSlide({ headline: e.target.value })}
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-sm font-serif text-[var(--text-primary)]"
                      />
                    </label>
                  );
                })()}

                {activeSlide.template === 'single' && (
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Core / Wing / Instinct stack
                    </span>
                    <input
                      type="text"
                      value={activeSlide.typeLine}
                      onChange={(e) => updateActiveSlide({ typeLine: e.target.value })}
                      className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs font-mono text-[var(--text-primary)]"
                    />
                  </label>
                )}

                {(activeSlide.template === 'cover' || activeSlide.template === 'single') && (
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Subtitle
                    </span>
                    <textarea
                      rows={2}
                      value={activeSlide.subtitle}
                      onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
                      className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)] leading-relaxed"
                    />
                  </label>
                )}

                {(activeSlide.template === 'single' || activeSlide.template === 'comparison') && (
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      {activeSlide.template === 'comparison' ? 'Bottom note (optional)' : 'Note'}
                    </span>
                    <textarea
                      rows={3}
                      value={activeSlide.body}
                      onChange={(e) => updateActiveSlide({ body: e.target.value })}
                      className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)] leading-relaxed"
                    />
                  </label>
                )}

                {activeSlide.template === 'comparison' && (
                  <div className="pt-2 border-t border-[var(--border-line)] space-y-3">
                    <div className="space-y-1.5">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Left column
                      </span>
                      <input
                        type="text"
                        placeholder="Label"
                        value={activeSlide.leftLabel}
                        onChange={(e) => updateActiveSlide({ leftLabel: e.target.value })}
                        className="w-full h-8 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                      <input
                        type="text"
                        placeholder="Heading"
                        value={activeSlide.leftHeading}
                        onChange={(e) => updateActiveSlide({ leftHeading: e.target.value })}
                        className="w-full h-8 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-sm font-serif text-[var(--text-primary)]"
                      />
                      <textarea
                        rows={2}
                        placeholder="Contrast note"
                        value={activeSlide.leftBody}
                        onChange={(e) => updateActiveSlide({ leftBody: e.target.value })}
                        className="w-full p-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                        Right column (accented)
                      </span>
                      <input
                        type="text"
                        placeholder="Label"
                        value={activeSlide.rightLabel}
                        onChange={(e) => updateActiveSlide({ rightLabel: e.target.value })}
                        className="w-full h-8 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                      <input
                        type="text"
                        placeholder="Heading"
                        value={activeSlide.rightHeading}
                        onChange={(e) => updateActiveSlide({ rightHeading: e.target.value })}
                        className="w-full h-8 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-sm font-serif text-[var(--text-primary)]"
                      />
                      <textarea
                        rows={2}
                        placeholder="Contrast note"
                        value={activeSlide.rightBody}
                        onChange={(e) => updateActiveSlide({ rightBody: e.target.value })}
                        className="w-full p-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                )}

                {activeSlide.template === 'quote' && (() => {
                  const qLen = activeSlide.quote.trim().length;
                  const qEstLines = estimateWrappedLines(
                    activeSlide.quote,
                    copyLimits.quoteCharsPerLine,
                  );
                  const overChars = qLen > copyLimits.quoteChars;
                  const overLines = qEstLines > copyLimits.quoteLines;
                  return (
                    <>
                      <label className="block space-y-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Quote / Thesis
                          </span>
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              overChars || overLines
                                ? 'text-[var(--accent-text)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {qLen}/{copyLimits.quoteChars} ch · ~{qEstLines}/{copyLimits.quoteLines} ln
                          </span>
                        </div>
                        <textarea
                          rows={4}
                          value={activeSlide.quote}
                          onChange={(e) => updateActiveSlide({ quote: e.target.value })}
                          className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-sm font-serif italic text-[var(--text-primary)] leading-relaxed"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Attribution
                        </span>
                        <input
                          type="text"
                          value={activeSlide.attribution}
                          onChange={(e) => updateActiveSlide({ attribution: e.target.value })}
                          className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                        />
                      </label>
                    </>
                  );
                })()}

                <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                  {copyLimits.hint}
                </p>

                {activeSlide.template === 'closing' && (
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Reading prompt
                    </span>
                    <textarea
                      rows={3}
                      value={activeSlide.prompt}
                      onChange={(e) => updateActiveSlide({ prompt: e.target.value })}
                      className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)] leading-relaxed"
                    />
                  </label>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-line)]">
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Edition tag
                    </span>
                    <input
                      type="text"
                      value={activeSlide.editionTag}
                      onChange={(e) => updateActiveSlide({ editionTag: e.target.value })}
                      className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Slide footer
                    </span>
                    <input
                      type="text"
                      value={activeSlide.footer}
                      onChange={(e) => updateActiveSlide({ footer: e.target.value })}
                      className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB 2: TEMPLATE & MEDIA */}
            {inspectorTab === 'template' && (
              <div className="p-4 space-y-4">
                <div className="space-y-2">
                  <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Slide Template
                  </h2>
                  <div className="grid grid-cols-1 gap-1.5">
                    {CAROUSEL_TEMPLATES.map((tpl) => {
                      const selected = activeSlide.template === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => updateActiveSlide({ template: tpl.id })}
                          className={`text-left px-3 py-2.5 border transition-colors cursor-pointer ${
                            selected
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-serif text-sm font-medium text-[var(--text-primary)]">
                              {tpl.name}
                            </span>
                            {tpl.supportsMedia && (
                              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                                Media
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--text-muted)] leading-snug">
                            {tpl.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeSlide.template === 'featuring' && (
                  <div className="pt-3 border-t border-[var(--border-line)] space-y-3">
                    <div className="space-y-2">
                      <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                        Featured Profile / Type Card
                      </h2>
                      <input
                        type="search"
                        aria-label="Search featured profiles"
                        placeholder="Search name, core, trifix, or instincts..."
                        value={featuredSearch}
                        onChange={(event) => setFeaturedSearch(event.target.value)}
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                      <select
                        aria-label="Featured profile"
                        value={activeSlide.featuredEntryId ?? ''}
                        onChange={(event) => {
                          const entry = entries.find((item) => item.id === event.target.value);
                          if (!entry) {
                            updateActiveSlide({ featuredEntryId: '' });
                            return;
                          }
                          setError(null);
                          updateActiveSlide({
                            featuredEntryId: entry.id,
                            headline: entry.name,
                            featuredCommunityLabel: entry.category.toUpperCase(),
                            featuredName: entry.name,
                            featuredSubtitle: entry.subtitle,
                            featuredCore: formatCoreWing(entry.core, entry.wing),
                            featuredTrifix: formatTrifix(entry.trifix, entry.trifixWings),
                            featuredInstincts: entry.instincts,
                            featuredFooterTags: [entry.category, entry.subtitle]
                              .filter(Boolean)
                              .join(' · '),
                            featuredPortraitUrl: '',
                          });
                        }}
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      >
                        <option value="">No database profile selected</option>
                        {featuredMatches.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.name} · {formatCoreWing(entry.core, entry.wing)} ·{' '}
                            {formatTrifix(entry.trifix, entry.trifixWings)} · {entry.instincts}
                          </option>
                        ))}
                      </select>
                      {featuredSearch.trim() && featuredMatches.length === 0 && (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          No profiles match that search.
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Card label
                        </span>
                        <input
                          type="text"
                          value={activeSlide.featuredCommunityLabel ?? ''}
                          onChange={(event) =>
                            updateActiveSlide({ featuredCommunityLabel: event.target.value })
                          }
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Publication
                        </span>
                        <input
                          type="text"
                          value={activeSlide.featuredPublicationLabel ?? ''}
                          onChange={(event) =>
                            updateActiveSlide({ featuredPublicationLabel: event.target.value })
                          }
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Display name
                        </span>
                        <input
                          type="text"
                          value={activeSlide.featuredName ?? ''}
                          onChange={(event) =>
                            updateActiveSlide({ featuredName: event.target.value })
                          }
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Subtitle
                        </span>
                        <input
                          type="text"
                          value={activeSlide.featuredSubtitle ?? ''}
                          onChange={(event) =>
                            updateActiveSlide({ featuredSubtitle: event.target.value })
                          }
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Core
                        </span>
                        <input
                          type="text"
                          value={activeSlide.featuredCore ?? ''}
                          onChange={(event) =>
                            updateActiveSlide({ featuredCore: event.target.value })
                          }
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Trifix
                        </span>
                        <input
                          type="text"
                          value={activeSlide.featuredTrifix ?? ''}
                          onChange={(event) =>
                            updateActiveSlide({ featuredTrifix: event.target.value })
                          }
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Instincts
                        </span>
                        <input
                          type="text"
                          value={activeSlide.featuredInstincts ?? ''}
                          onChange={(event) =>
                            updateActiveSlide({ featuredInstincts: event.target.value })
                          }
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          Footer tags
                        </span>
                        <input
                          type="text"
                          value={activeSlide.featuredFooterTags ?? ''}
                          onChange={(event) =>
                            updateActiveSlide({ featuredFooterTags: event.target.value })
                          }
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        />
                      </label>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="featured-portrait-url"
                          className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]"
                        >
                          Portrait URL override
                        </label>
                        {activeSlide.featuredPortraitUrl && activeFeaturedEntry && (
                          <button
                            type="button"
                            onClick={() => updateActiveSlide({ featuredPortraitUrl: '' })}
                            className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                          >
                            Use database portrait
                          </button>
                        )}
                      </div>
                      <input
                        id="featured-portrait-url"
                        type="url"
                        value={activeSlide.featuredPortraitUrl ?? ''}
                        onChange={(event) =>
                          updateActiveSlide({ featuredPortraitUrl: event.target.value })
                        }
                        placeholder={activeFeaturedEntry?.imageUrl || 'https://…'}
                        className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Database portraits are loaded anonymously for safe canvas export. Uploaded art below stays session-only.
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[var(--border-line)] space-y-2">
                      <h3 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Uploaded Art Crop
                      </h3>
                      {([
                        ['mediaPanX', 'Horizontal pan', -1, 1, 0],
                        ['mediaPanY', 'Vertical pan', -1, 1, 0],
                        ['mediaZoom', 'Zoom', 1, 2.5, 1],
                      ] as const).map(([key, label, min, max, fallback]) => (
                        <label key={key} className="grid grid-cols-[92px_1fr_42px] items-center gap-2">
                          <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                            {label}
                          </span>
                          <input
                            type="range"
                            min={min}
                            max={max}
                            step={key === 'mediaZoom' ? 0.05 : 0.01}
                            value={activeSlide[key] ?? fallback}
                            onChange={(event) =>
                              updateActiveSlide({ [key]: Number(event.target.value) })
                            }
                            aria-label={label}
                            className="w-full accent-[var(--accent)]"
                          />
                          <span className="font-mono text-[11px] text-right tabular-nums text-[var(--text-muted)]">
                            {(activeSlide[key] ?? fallback).toFixed(2)}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Per-Slide Font Pairing Override */}
                <div className="pt-3 border-t border-[var(--border-line)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      Slide Typography Override
                    </span>
                    <span className="font-mono text-[11px] text-[var(--accent-text)]">
                      {activeResolvedPairing.name}
                    </span>
                  </div>
                  <select
                    aria-label="Slide typography pairing override"
                    value={activeSlide.fontPairing ?? 'inherit-deck'}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateActiveSlide({
                        fontPairing:
                          val === 'inherit-deck'
                            ? undefined
                            : sanitizeStudioFontPairingId(val),
                      });
                    }}
                    className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  >
                    <option value="inherit-deck">
                      Inherit Deck ({getFontPairingDef(deck.fontPairing).name})
                    </option>
                    <option value="publication">
                      Publication Default ({FONT_PAIRING_MAP[publicationFontPairing].name})
                    </option>
                    {FONT_PAIRINGS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.displayLabel} + {p.bodyLabel})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optional 3D Exhibit Stage Toggle (Off by default) */}
                <div className="pt-3 border-t border-[var(--border-line)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      <Box className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      3D Exhibit Stage (Optional)
                    </span>
                    <label className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-primary)] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(activeSlide.include3dExhibit)}
                        onChange={(e) =>
                          updateActiveSlide({ include3dExhibit: e.target.checked })
                        }
                        className="accent-[var(--accent)] w-3.5 h-3.5"
                      />
                      Include 3D Exhibit Stage
                    </label>
                  </div>

                  {activeSlide.include3dExhibit ? (
                    <div className="p-3 border border-[var(--accent-border)] bg-[var(--bg-bar)]/65 space-y-2.5">
                      {exhibitUnavailable && (
                        <p className="text-xs text-[var(--danger-text)]">
                          WebGL 3D stage is unavailable in this browser. Standard 2D frame content remains intact.
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <label className="block space-y-1">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Structure
                          </span>
                          <select
                            value={activeSlide.exhibitFocus ?? 'hourglass'}
                            onChange={(e) =>
                              updateActiveSlide({
                                exhibitFocus: e.target.value as ExhibitionFocusId,
                              })
                            }
                            className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                          >
                            <option value="hourglass">Diamond Bipyramid</option>
                            <option value="triangle">Inner Triangle (9-3-6)</option>
                            <option value="hexad">Hexad Sequence</option>
                            <option value="gut">Gut Center (8-9-1)</option>
                            <option value="heart">Heart Center (2-3-4)</option>
                            <option value="head">Head Center (5-6-7)</option>
                            {(['1', '2', '3', '4', '5', '6', '7', '8', '9'] as CoreType[]).map(
                              (pt) => (
                                <option key={pt} value={pt}>
                                  Point {pt}
                                </option>
                              ),
                            )}
                          </select>
                        </label>

                        <label className="block space-y-1">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Camera Framing
                          </span>
                          <select
                            value={activeSlide.exhibitAngle ?? 'three-quarter'}
                            onChange={(e) =>
                              updateActiveSlide({
                                exhibitAngle: e.target.value as ExhibitionCameraPreset,
                              })
                            }
                            className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                          >
                            <option value="three-quarter">3/4 Exhibition</option>
                            <option value="top">Ring Overview</option>
                            <option value="triad-tilt">Triad Tilt</option>
                            <option value="node-focus">Node Focus</option>
                            <option value="profile">Profile Elevation</option>
                          </select>
                        </label>

                        <label className="block space-y-1">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Video Motion
                          </span>
                          <select
                            value={activeSlide.exhibitMotion ?? 'slow-orbit'}
                            onChange={(e) =>
                              updateActiveSlide({
                                exhibitMotion: e.target.value as ExhibitMotionPreset,
                              })
                            }
                            className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                          >
                            <option value="slow-orbit">Slow Orbit</option>
                            <option value="gentle-tilt">Gentle Tilt</option>
                            <option value="node-drift">Node Drift</option>
                            <option value="none">Static Camera</option>
                          </select>
                        </label>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <label className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={activeSlide.exhibitGuides ?? true}
                            onChange={(e) =>
                              updateActiveSlide({ exhibitGuides: e.target.checked })
                            }
                            className="accent-[var(--accent)] w-3.5 h-3.5"
                          />
                          Structural guides
                        </label>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          Clean edge holds in video
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)] leading-snug">
                      Off by default. Toggle on to place the interactive 3D Enneagram and diamond hourglass stage into Cover Dispatch, Single Record, or Closing Card exports.
                    </p>
                  )}
                </div>

                {/* Ephemeral Media Upload */}
                <div className="pt-3 border-t border-[var(--border-line)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      {activeSlide.include3dExhibit
                        ? '3D Placard Texture / Video Map (In-Memory)'
                        : 'Session Media (In-Memory Only)'}
                    </h2>
                    {activeMedia && (
                      <button
                        type="button"
                        onClick={handleRemoveMedia}
                        className="font-mono text-[11px] uppercase tracking-wider text-[var(--danger-text)] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="p-2.5 border border-[var(--accent-border)]/60 bg-[var(--accent-soft)] text-xs leading-relaxed text-[var(--text-secondary)]">
                    {activeSlide.include3dExhibit
                      ? 'Session-only 3D map: uploaded images and videos project onto the 3D placard surface in browser memory only and are never saved to the database, localStorage, or JSON backups.'
                      : 'Session-only media: uploaded images and videos stay strictly in browser memory and are never saved to the database, localStorage, or JSON backups.'}
                  </div>

                  {!activeTemplateMeta?.supportsMedia && !activeSlide.include3dExhibit && (
                    <div className="p-2.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/60 text-xs text-[var(--text-muted)] space-y-2">
                      <p>
                        {activeTemplateMeta?.name} is typographic-only. Switch to Single Record or Cover Dispatch to render uploaded media on this slide.
                      </p>
                      <button
                        type="button"
                        onClick={() => updateActiveSlide({ template: 'single' })}
                        className="h-8 px-2.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Switch to Single Record
                      </button>
                    </div>
                  )}

                  <input
                    ref={mediaInputRef}
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={handleUploadMedia}
                  />

                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    className="w-full h-9 inline-flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {activeMedia
                      ? activeSlide.include3dExhibit
                        ? 'Replace 3D Texture / Video'
                        : 'Replace Image / Video'
                      : activeSlide.include3dExhibit
                        ? 'Upload 3D Texture / Video Map'
                        : 'Upload Image / Video'}
                  </button>

                  {activeMedia && (
                    <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                      {activeMedia.kind === 'video' ? 'Video: ' : 'Image: '}
                      {activeMedia.fileName}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: DECK FRAMING */}
            {inspectorTab === 'framing' && (
              <div className="p-4 space-y-3.5">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Deck Framing &amp; Masthead
                </h2>

                <label className="block space-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Deck title
                  </span>
                  <input
                    type="text"
                    value={deck.deckTitle}
                    onChange={(e) =>
                      setDeck((prev) => ({ ...prev, deckTitle: e.target.value }))
                    }
                    className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Edition header
                  </span>
                  <input
                    type="text"
                    value={deck.editionHeader}
                    onChange={(e) =>
                      setDeck((prev) => ({ ...prev, editionHeader: e.target.value }))
                    }
                    className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Deck typography pairing
                    </span>
                    <span className="font-mono text-[11px] text-[var(--accent-text)]">
                      {getFontPairingDef(deck.fontPairing).name}
                    </span>
                  </div>
                  <select
                    aria-label="Deck typography pairing"
                    value={deck.fontPairing}
                    onChange={(e) =>
                      setDeck((prev) => ({
                        ...prev,
                        fontPairing: sanitizeStudioFontPairingId(
                          e.target.value as StudioFontPairingId,
                        ),
                      }))
                    }
                    className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  >
                    <option value="publication">
                      Publication Default ({FONT_PAIRING_MAP[publicationFontPairing].name})
                    </option>
                    {FONT_PAIRINGS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.displayLabel} + {p.bodyLabel})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Issue stamp (optional)
                    </span>
                    <input
                      type="text"
                      placeholder="VOL. I / NO. 01"
                      value={deck.issueStamp}
                      onChange={(e) =>
                        setDeck((prev) => ({ ...prev, issueStamp: e.target.value }))
                      }
                      className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs font-mono text-[var(--text-primary)]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Video edge hold
                    </span>
                    <select
                      aria-label="Video first and last frame hold"
                      value={String(deck.videoHoldEdgeSec)}
                      onChange={(e) =>
                        setDeck((prev) => ({
                          ...prev,
                          videoHoldEdgeSec: Number.parseFloat(e.target.value) || 0,
                        }))
                      }
                      className="w-full h-9 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs font-mono text-[var(--text-primary)]"
                    >
                      <option value="0">0s (immediate motion)</option>
                      <option value="0.5">0.5s clean edge hold</option>
                      <option value="1">1.0s clean edge hold</option>
                      <option value="1.5">1.5s clean edge hold</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Default handle / footer
                  </span>
                  <input
                    type="text"
                    value={deck.handleFooter}
                    onChange={(e) =>
                      setDeck((prev) => ({ ...prev, handleFooter: e.target.value }))
                    }
                    className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleApplyDefaultFooterToAll}
                  className="w-full h-9 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-bar)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Apply Default Footer to All Slides
                </button>

                <div className="pt-3 border-t border-[var(--border-line)] space-y-1.5 text-xs text-[var(--text-muted)]">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span>Active preset</span>
                    <span className="text-[var(--text-primary)]">{presetMeta.shortName}</span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span>Output canvas</span>
                    <span className="text-[var(--text-primary)] tabular-nums">
                      {dims.width} x {dims.height} px
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span>Filename</span>
                    <span className="text-[var(--text-primary)] truncate">
                      {singlePngPreviewFilename}
                    </span>
                  </div>
                  <p className="pt-1 leading-relaxed">
                    Text, preset, and slide order auto-save in your browser and can be exported as lightweight JSON. Uploaded media stays strictly session-only.
                  </p>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {confirmResetOpen && (
        <ConfirmDialog
          title="Restore default Format Studio deck?"
          description="This resets slide copy, template order, and clears any session-only uploaded media from browser memory."
          confirmLabel="Restore Defaults"
          onCancel={() => setConfirmResetOpen(false)}
          onConfirm={handleRestoreDefaults}
        />
      )}
    </section>
  );
}

export const FormatStudioView = CarouselStudioView;
