import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Box,
  Check,
  Cloud,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  GripVertical,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  type EphemeralMediaAsset,
  detectVideoExportSupport,
  exportContactSheetPng,
  exportDeckAsPngs,
  exportSlideAsPng,
  exportSlidesAsVideo,
  getDefaultMediaRect,
  getFeaturingBackgroundTones,
  renderCarouselSlideToCanvas,
  waitForFonts,
  type RenderSlideOptions,
} from '../lib/carouselRenderer';
import {
  BATCH_POPULATE_OPTIONS,
  CAROUSEL_PALETTES,
  CAROUSEL_TEMPLATES,
  CUSTOM_SIZE_PRESETS,
  FORMAT_PRESETS,
  SLIDE_DIM_MAX,
  SLIDE_DIM_MIN,
  STARTER_DECK_PRESETS,
  type CarouselAspect,
  type CarouselDeckState,
  type CarouselEffectsConfig,
  type CarouselSlideMeta,
  type CarouselTemplateId,
  type CarouselThemeId,
  type ExhibitMotionPreset,
  type FormatPresetId,
  type MediaFitMode,
  type SafeZoneOverlayId,
  type SlideMediaTransform,
  type SlideTextBoxStyle,
  type SlideTextLayer,
  type SlideTextOverride,
  type StarterDeckPresetId,
  DEFAULT_CAROUSEL_EFFECTS,
  DEFAULT_FEATURING_BACKGROUND_COLOR,
  buildBatchPopulatedSlides,
  buildCarouselExportPayload,
  buildStarterDeck,
  clearCarouselDeck,
  createCustomTextLayer,
  createSlideForTemplate,
  duplicateSlide,
  estimateWrappedLines,
  formatAspectRatioLabel,
  getDeckDimensions,
  getDefaultSafeOverlaysForPreset,
  getExportFilenameBase,
  getFormatPresetMeta,
  getPresetCopyLimits,
  loadCarouselDeck,
  parseCarouselImportPayload,
  saveCarouselDeck,
  switchSlideTemplateNonDestructive,
} from '../lib/carouselStore';
import {
  type EphemeralVoiceoverAsset,
  computeEffectiveSlideDurationSec,
  computeTrimmedDuration,
  decodeAudioBufferForBlob,
  formatAudioTime,
  revokeVoiceoverAsset,
  scheduleVoiceoverSlice,
} from '../lib/carouselAudio';
import { renderTransitionBlend } from '../lib/carouselEffects';
import { EffectsControlPanel } from './studio/EffectsControlPanel';
import { FreeformMediaOverlay } from './studio/FreeformMediaOverlay';
import { LiveTextOverlay } from './studio/LiveTextOverlay';
import { MediaLayerInspector } from './studio/MediaLayerInspector';
import { StudioCloudPanel } from './studio/StudioCloudPanel';
import { TextLayerInspector } from './studio/TextLayerInspector';
import { VoiceoverInspectorTab } from './studio/VoiceoverInspectorTab';
import {
  deleteStudioDeckFromCloud,
  deleteStudioTemplateFromCloud,
  saveStudioDeckToCloud,
  saveStudioTemplateToCloud,
  subscribeStudioDecks,
  subscribeStudioTemplates,
  type CloudStudioDeck,
  type CloudStudioTemplate,
} from '../lib/studioCloudStore';
import type { MeasuredTextSlot } from '../lib/carouselTextLayer';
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
type InspectorTab = 'copy' | 'text' | 'template' | 'voiceover' | 'framing';
type FeaturedEditorSlot = 'media' | 'rail' | null;
const STUDIO_MONO_FONT = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
type FeaturedTextFieldKey =
  | 'featuredCommunityLabel'
  | 'featuredPublicationLabel'
  | 'featuredName'
  | 'featuredSubtitle'
  | 'featuredCore'
  | 'featuredTrifix'
  | 'featuredInstincts'
  | 'featuredFooterTags';

const FEATURING_BACKGROUND_SWATCHES = [
  { name: 'Obsidian', color: '#000000' },
  { name: 'Ink', color: '#24211D' },
  { name: 'Parchment', color: '#EDE7D8' },
  { name: 'Forest', color: '#344436' },
  { name: 'Oxblood', color: '#552824' },
] as const;
type PointerPoint = { x: number; y: number };

type MediaGesture =
  | {
      mode: 'pan';
      slideId: string;
      pointerId: number;
      startX: number;
      startY: number;
      panX: number;
      panY: number;
      zoom: number;
    }
  | {
      mode: 'pinch';
      slideId: string;
      pointerIds: [number, number];
      startDistance: number;
      zoom: number;
    };

const FEATURED_ART_PLATE = { x: 76, y: 128, width: 652, height: 1110 } as const;

type FeaturedFitMode = MediaFitMode;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function snapRailCoordinate(value: number, anchors: number[]): number {
  const nearest = anchors.reduce(
    (current, anchor) =>
      Math.abs(anchor - value) < Math.abs(current - value) ? anchor : current,
    anchors[0] ?? value,
  );
  return Math.abs(nearest - value) <= 18 ? nearest : Math.round(value / 8) * 8;
}

function artboardBox(left: number, top: number, width: number, height: number): CSSProperties {
  return {
    left: `${(left / 1080) * 100}%`,
    top: `${(top / 1920) * 100}%`,
    width: `${(width / 1080) * 100}%`,
    height: `${(height / 1920) * 100}%`,
  };
}

function getFeaturedMediaDrawSize(
  sourceWidth: number,
  sourceHeight: number,
  zoom: number,
  fit: FeaturedFitMode,
): { width: number; height: number } {
  const { width, height } = FEATURED_ART_PLATE;
  const scale =
    fit === 'contain'
      ? Math.min(width / sourceWidth, height / sourceHeight)
      : Math.max(width / sourceWidth, height / sourceHeight);
  return {
    width: sourceWidth * scale * zoom,
    height: sourceHeight * scale * zoom,
  };
}

function applyFeaturedMediaTransform(
  element: HTMLImageElement | HTMLVideoElement,
  sourceWidth: number,
  sourceHeight: number,
  panX: number,
  panY: number,
  zoom: number,
  fit: FeaturedFitMode,
  sepiaTone: boolean,
): void {
  const drawSize = getFeaturedMediaDrawSize(sourceWidth, sourceHeight, 1, fit);
  const baseWidthRatio = drawSize.width / FEATURED_ART_PLATE.width;
  const baseHeightRatio = drawSize.height / FEATURED_ART_PLATE.height;
  const xOffset =
    baseWidthRatio > 0
      ? (-clamp(panX, -1, 1) *
          Math.max(0, baseWidthRatio * zoom - 1) *
          50) /
        baseWidthRatio
      : 0;
  const yOffset =
    baseHeightRatio > 0
      ? (-clamp(panY, -1, 1) *
          Math.max(0, baseHeightRatio * zoom - 1) *
          50) /
        baseHeightRatio
      : 0;

  Object.assign(element.style, {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: `${baseWidthRatio * 100}%`,
    height: `${baseHeightRatio * 100}%`,
    maxWidth: 'none',
    maxHeight: 'none',
    objectFit: 'fill',
    transformOrigin: 'center center',
    transform: `translate3d(${-50 + xOffset}%, ${-50 + yOffset}%, 0) scale(${zoom})`,
    filter: sepiaTone ? 'sepia(0.28) contrast(1.04) brightness(0.97)' : 'none',
    pointerEvents: 'none',
  });
}

interface InlineCanvasEditorProps {
  label: string;
  value: string;
  left: number;
  top: number;
  width: number;
  height: number;
  fontSize: number;
  color: string;
  background: string;
  fontFamily: string;
  textAlign?: 'left' | 'center' | 'right';
  uppercase?: boolean;
  multiline?: boolean;
  onValueChange: (value: string) => void;
}

function InlineCanvasEditor({
  label,
  value,
  left,
  top,
  width,
  height,
  fontSize,
  color,
  background,
  fontFamily,
  textAlign = 'left',
  uppercase = false,
  multiline = false,
  onValueChange,
}: InlineCanvasEditorProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const originalValueRef = useRef(value);
  const boxStyle: CSSProperties = {
    left: `${(left / 1080) * 100}%`,
    top: `${(top / 1920) * 100}%`,
    width: `${(width / 1080) * 100}%`,
    height: `${(height / 1920) * 100}%`,
  };
  const textStyle: CSSProperties = {
    fontSize: `${(fontSize / 1080) * 100}cqw`,
    color,
    fontFamily,
    textAlign,
    textTransform: uppercase ? 'uppercase' : 'none',
  };

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const beginEditing = () => {
    originalValueRef.current = value;
    setDraft(value);
    setEditing(true);
  };

  const handleKeyDown = (
    event: ReactKeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      setEditing(false);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      const original = originalValueRef.current;
      setDraft(original);
      onValueChange(original);
      setEditing(false);
    }
  };

  return (
    <div
      className="absolute pointer-events-auto"
      style={boxStyle}
    >
      {editing ? (
        multiline ? (
          <textarea
            autoFocus
            aria-label={`Edit ${label}`}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              onValueChange(event.target.value);
            }}
            onKeyDown={handleKeyDown}
            onBlur={() => setEditing(false)}
            className="h-full w-full resize-none border border-[var(--accent)] px-1 py-0.5 leading-[1.2] focus:outline-none"
            style={{ ...textStyle, backgroundColor: background }}
          />
        ) : (
          <input
            autoFocus
            aria-label={`Edit ${label}`}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              onValueChange(event.target.value);
            }}
            onKeyDown={handleKeyDown}
            onBlur={() => setEditing(false)}
            className="h-full w-full border border-[var(--accent)] px-1 focus:outline-none"
            style={{ ...textStyle, backgroundColor: background }}
          />
        )
      ) : (
        <button
          type="button"
          aria-label={`Edit ${label}`}
          title={`Click to edit ${label}`}
          onClick={beginEditing}
          className="h-full w-full cursor-text bg-transparent hover:outline hover:outline-1 hover:outline-dashed hover:outline-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        />
      )}
    </div>
  );
}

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
  const [selectedEditorSlot, setSelectedEditorSlot] = useState<FeaturedEditorSlot>(null);
  const [mediaLayerSelected, setMediaLayerSelected] = useState(false);
  const [measuredTextSlots, setMeasuredTextSlots] = useState<MeasuredTextSlot[]>([]);
  const measuredSlotsSigRef = useRef<string>('');
  const [selectedTextKey, setSelectedTextKey] = useState<string | null>(null);
  const [editingTextKey, setEditingTextKey] = useState<string | null>(null);
  const [showTextHandles, setShowTextHandles] = useState(true);
  const [railPreviewPosition, setRailPreviewPosition] = useState<{ x: number; y: number } | null>(
    null,
  );
  const railPreviewPositionRef = useRef<{ x: number; y: number } | null>(null);
  const [snapGuidePosition, setSnapGuidePosition] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [isMediaDropTarget, setIsMediaDropTarget] = useState(false);

  const [populateSource, setPopulateSource] = useState<PopulateSource>('entry');
  const [selectedPopulateId, setSelectedPopulateId] = useState<string>('');
  const [showPopulate, setShowPopulate] = useState(false);

  // Drag-and-drop slide reordering
  const [dragSlideId, setDragSlideId] = useState<string | null>(null);
  const [dragOverSlideId, setDragOverSlideId] = useState<string | null>(null);

  // Ephemeral media map held strictly in browser memory (never persisted or exported)
  const mediaMapRef = useRef<Map<string, EphemeralMediaAsset>>(new Map());
  const [mediaRevision, setMediaRevision] = useState(0);
  // Ephemeral voiceover map held strictly in browser memory (never persisted to DB/localStorage)
  const voiceoverMapRef = useRef<Map<string, EphemeralVoiceoverAsset>>(new Map());
  const [voiceoverRevision, setVoiceoverRevision] = useState(0);
  const [playWithVoice, setPlayWithVoice] = useState(false);
  const [lastVideoExportMode, setLastVideoExportMode] = useState<'slide' | 'deck' | null>(null);
  const [exportFallbackNotice, setExportFallbackNotice] = useState<string | null>(null);
  const playbackAudioCtxRef = useRef<AudioContext | null>(null);
  const prevTransitionCanvasRef = useRef<HTMLCanvasElement | null>(null);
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
  const stageMediaInputRef = useRef<HTMLInputElement | null>(null);
  const editorOverlayRef = useRef<HTMLDivElement | null>(null);
  const mediaPreviewHostRef = useRef<HTMLDivElement | null>(null);
  const mediaPreviewNodeRef = useRef<HTMLImageElement | HTMLVideoElement | null>(null);
  const mediaPointersRef = useRef<Map<number, PointerPoint>>(new Map());
  const mediaGestureRef = useRef<MediaGesture | null>(null);
  const cropDraftRef = useRef({ panX: 0, panY: 0, zoom: 1, fit: 'cover' as FeaturedFitMode });
  const railGestureRef = useRef<{
    slideId: string;
    pointerId: number;
    startX: number;
    startY: number;
    railX: number;
    railY: number;
  } | null>(null);
  const cropCommitTimerRef = useRef<number | null>(null);
  const pendingCropCommitRef = useRef<{
    slideId: string;
    crop: { panX: number; panY: number; zoom: number; fit: FeaturedFitMode };
  } | null>(null);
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

  // Cloud-synced decks & reusable templates (Cloud SQL, owner & editor only)
  const [cloudPanelOpen, setCloudPanelOpen] = useState(false);
  const [cloudPanelTab, setCloudPanelTab] = useState<'decks' | 'templates'>('decks');
  const [cloudDecks, setCloudDecks] = useState<CloudStudioDeck[]>([]);
  const [cloudTemplates, setCloudTemplates] = useState<CloudStudioTemplate[]>([]);
  const [cloudLoadingDecks, setCloudLoadingDecks] = useState(true);
  const [cloudLoadingTemplates, setCloudLoadingTemplates] = useState(true);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [activeCloudDeckId, setActiveCloudDeckId] = useState<string | null>(null);
  const [activeCloudDeckTitle, setActiveCloudDeckTitle] = useState<string | null>(null);
  const [lastSyncedDeckSig, setLastSyncedDeckSig] = useState<string | null>(null);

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
  const featuringBackgroundColor =
    activeSlide?.featuringBackgroundColor ?? DEFAULT_FEATURING_BACKGROUND_COLOR;
  const featuringBackgroundTones = getFeaturingBackgroundTones(featuringBackgroundColor);
  const recordedVoiceoverCount = useMemo(
    () => deck.slides.filter((s) => voiceoverMapRef.current.has(s.id)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck.slides, voiceoverRevision],
  );
  const inspectorTabs = [
    { id: 'copy' as const, label: 'Copy' },
    { id: 'text' as const, label: 'Text' },
    { id: 'template' as const, label: 'Templates' },
    {
      id: 'voiceover' as const,
      label: recordedVoiceoverCount > 0 ? `Voice (${recordedVoiceoverCount})` : 'Voice',
    },
    { id: 'framing' as const, label: 'Framing' },
  ];
  const getFeaturedEntry = useCallback(
    (slide: CarouselSlideMeta) => entries.find((entry) => entry.id === slide.featuredEntryId),
    [entries],
  );
  const getFeaturedPortraitUrl = useCallback(
    (slide: CarouselSlideMeta) =>
      slide.template === 'featuring' || slide.template === 'welcome'
        ? slide.featuredPortraitUrl?.trim() ||
          getFeaturedEntry(slide)?.imageUrl.trim() ||
          (slide.template === 'welcome' ? '/assets/aistudio/denny-portrait.png' : '')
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
      const portraitUrl = getFeaturedPortraitUrl(slide);
      return {
        featuredEntry,
        featuredPortrait: portraitUrl
          ? featuredPortraitsRef.current.get(portraitUrl) ?? null
          : null,
      };
    },
    [getFeaturedEntry, getFeaturedPortraitUrl],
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
  const storyEditorEnabled =
    deck.preset === 'ig-story' && activeSlide?.template === 'featuring';
  const committedRailPosition = {
    x: activeSlide?.featuringRailX ?? 790,
    y: activeSlide?.featuringRailY ?? 204,
  };
  const stageRailPosition = railPreviewPosition ?? committedRailPosition;
  const featuredCardValues = {
    community:
      activeSlide?.featuredCommunityLabel?.trim() ||
      activeFeaturedEntry?.category.toUpperCase() ||
      'COMMUNITY',
    publication:
      activeSlide?.featuredPublicationLabel?.trim() || 'THE ENNEAGRAM MOVEMENT COMPENDIUM',
    name: activeSlide?.featuredName?.trim() || activeFeaturedEntry?.name || '',
    subtitle: activeSlide?.featuredSubtitle?.trim() || activeFeaturedEntry?.subtitle || '',
    core:
      activeSlide?.featuredCore?.trim() ||
      (activeFeaturedEntry
        ? formatCoreWing(activeFeaturedEntry.core, activeFeaturedEntry.wing)
        : ''),
    trifix:
      activeSlide?.featuredTrifix?.trim() ||
      (activeFeaturedEntry
        ? formatTrifix(activeFeaturedEntry.trifix, activeFeaturedEntry.trifixWings)
        : ''),
    instincts: activeSlide?.featuredInstincts?.trim() || activeFeaturedEntry?.instincts || '',
    footerTags:
      activeSlide?.featuredFooterTags?.trim() ||
      [activeFeaturedEntry?.category, activeFeaturedEntry?.subtitle]
        .filter(Boolean)
        .join(' · ') ||
      'FEATURED PROFILE',
  };
  const syncMediaPreviewTransform = useCallback(
    (crop: { panX: number; panY: number; zoom: number; fit: FeaturedFitMode }) => {
      const node = mediaPreviewNodeRef.current;
      if (!node || !activeMedia) return;
      const sourceWidth =
        activeMedia.kind === 'image'
          ? activeMedia.imageEl?.naturalWidth || FEATURED_ART_PLATE.width
          : activeMedia.videoEl?.videoWidth || FEATURED_ART_PLATE.width;
      const sourceHeight =
        activeMedia.kind === 'image'
          ? activeMedia.imageEl?.naturalHeight || FEATURED_ART_PLATE.height
          : activeMedia.videoEl?.videoHeight || FEATURED_ART_PLATE.height;
      applyFeaturedMediaTransform(
        node,
        sourceWidth,
        sourceHeight,
        crop.panX,
        crop.panY,
        crop.zoom,
        crop.fit,
        deck.sepiaTone,
      );
    },
    [activeMedia, deck.sepiaTone],
  );

  useEffect(() => {
    if (
      !storyEditorEnabled ||
      Boolean(activeSlide?.mediaTransform) ||
      !activeMedia ||
      !mediaPreviewHostRef.current
    )
      return;
    const node =
      activeMedia.kind === 'image' ? activeMedia.imageEl : activeMedia.videoEl;
    if (!node) return;

    const host = mediaPreviewHostRef.current;
    if (node.parentElement !== host) host.replaceChildren(node);
    mediaPreviewNodeRef.current = node;
    if (node instanceof HTMLVideoElement) {
      node.muted = true;
      node.playsInline = true;
      node.loop = true;
      void node.play().catch(() => {});
    }
    return () => {
      if (node.parentElement === host) host.removeChild(node);
      mediaPreviewNodeRef.current = null;
    };
  }, [activeMedia, storyEditorEnabled]);

  useEffect(() => {
    const crop = {
      panX: activeSlide?.mediaPanX ?? 0,
      panY: activeSlide?.mediaPanY ?? 0,
      zoom: activeSlide?.mediaZoom ?? 1,
      fit: activeSlide?.mediaFitMode ?? 'cover',
    };
    if (!mediaGestureRef.current) cropDraftRef.current = crop;
    if (!mediaGestureRef.current) syncMediaPreviewTransform(crop);
  }, [
    activeMedia,
    activeSlide?.mediaFitMode,
    activeSlide?.mediaPanX,
    activeSlide?.mediaPanY,
    activeSlide?.mediaZoom,
    deck.sepiaTone,
    mediaRevision,
    syncMediaPreviewTransform,
  ]);

  useEffect(() => {
    flushPendingCropCommit();
    setSelectedEditorSlot(null);
    setSelectedTextKey(null);
    setEditingTextKey(null);
    measuredSlotsSigRef.current = '';
    setRailPreviewPosition(null);
    railPreviewPositionRef.current = null;
    setSnapGuidePosition(null);
    mediaPointersRef.current.clear();
    mediaGestureRef.current = null;
  }, [activeSlide?.id]);

  useEffect(
    () => () => {
      if (cropCommitTimerRef.current !== null) {
        window.clearTimeout(cropCommitTimerRef.current);
        cropCommitTimerRef.current = null;
      }
      pendingCropCommitRef.current = null;
    },
    [],
  );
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
    const voMapAtMount = voiceoverMapRef.current;
    const portraitsAtMount = featuredPortraitsRef.current;
    return () => {
      exportAbortRef.current?.abort();
      disposeExhibitStage();
      detachActiveMediaPreview();
      mapAtMount.forEach((asset) => revokeAsset(asset));
      mapAtMount.clear();
      voMapAtMount.forEach((asset) => revokeVoiceoverAsset(asset));
      voMapAtMount.clear();
      if (playbackAudioCtxRef.current) {
        playbackAudioCtxRef.current.close().catch(() => {});
        playbackAudioCtxRef.current = null;
      }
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
    if (activeSlide?.template === 'featuring') {
      setMediaLayerSelected(true);
    } else if (activeSlide?.template === 'welcome') {
      setMediaLayerSelected(false);
    }
  }, [activeSlideId, activeSlide?.template]);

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

  // Cloud SQL sync for owner/editor Format Studio decks & reusable templates
  useEffect(() => {
    let active = true;
    setCloudLoadingDecks(true);
    setCloudLoadingTemplates(true);
    const formatCloudErr = (err: Error) => {
      try {
        const parsed = JSON.parse(err.message) as { error?: string };
        return parsed.error || 'Could not reach Cloud Studio storage.';
      } catch {
        return err.message || 'Could not reach Cloud Studio storage.';
      }
    };
    const unsubDecks = subscribeStudioDecks(
      (items) => {
        if (!active) return;
        setCloudDecks(items);
        setCloudLoadingDecks(false);
        setCloudError(null);
      },
      (err) => {
        if (!active) return;
        setCloudLoadingDecks(false);
        setCloudError(formatCloudErr(err));
      },
    );
    const unsubTemplates = subscribeStudioTemplates(
      (items) => {
        if (!active) return;
        setCloudTemplates(items);
        setCloudLoadingTemplates(false);
      },
      (err) => {
        if (!active) return;
        setCloudLoadingTemplates(false);
        setCloudError(formatCloudErr(err));
      },
    );
    return () => {
      active = false;
      unsubDecks();
      unsubTemplates();
    };
  }, []);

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

  const handleTextSlotsMeasured = useCallback((slots: MeasuredTextSlot[]) => {
    const sig = slots
      .map(
        (s) =>
          `${s.slotKey}|${s.isCustom ? 1 : 0}|${s.isOverridden ? 1 : 0}|${s.hidden ? 1 : 0}|${Math.round(s.x)},${Math.round(s.y)},${Math.round(s.width)},${Math.round(s.height)},${Math.round(s.rotation * 10)}|${s.style.fontRole},${s.style.fontSize},${s.style.fontWeight},${s.style.italic ? 1 : 0},${s.style.uppercase ? 1 : 0},${s.style.color},${s.style.align},${s.style.tracking},${s.style.lineHeight},${s.style.bgColor ?? ''},${s.style.borderColor ?? ''}|${s.text}`,
      )
      .join('||');
    if (sig === measuredSlotsSigRef.current) return;
    measuredSlotsSigRef.current = sig;
    setMeasuredTextSlots(slots);
  }, []);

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
        motionProgress01: isPlayingPreview ? motionProgress01 : undefined,
        isVideoPlayback: isPlayingPreview,
        onTextSlotsMeasured: isPlayingPreview ? undefined : handleTextSlotsMeasured,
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
      isPlayingPreview,
      handleTextSlotsMeasured,
    ],
  );

  // Re-render live canvas whenever deck, slide, fonts, safe margins, 3D stage, or ephemeral media updates.
  useEffect(() => {
    renderCurrentFrame(0);
  }, [renderCurrentFrame, mediaRevision, fontsLoaded, exhibitReadyRev]);

  // Animate canvas continuously when active slide has a playing video or deck preview is active.
  useEffect(() => {
    const asset = activeSlide ? mediaMapRef.current.get(activeSlide.id) : undefined;
    const voAsset = activeSlide ? voiceoverMapRef.current.get(activeSlide.id) : undefined;
    const isVideo = asset?.kind === 'video' && asset.videoEl;

    if (!isPlayingPreview && !isVideo) {
      if (playbackAudioCtxRef.current) {
        playbackAudioCtxRef.current.close().catch(() => {});
        playbackAudioCtxRef.current = null;
      }
      return;
    }

    let rafId = 0;
    let cancelled = false;
    const shouldSyncVo = Boolean(deck.syncDeckToAudio || activeSlide?.syncHoldToAudio);
    const slideDurMs =
      isVideo &&
      asset?.videoEl &&
      Number.isFinite(asset.videoEl.duration) &&
      asset.videoEl.duration > 0
        ? Math.min(30, Math.max(1.5, asset.videoEl.duration)) * 1000
        : computeEffectiveSlideDurationSec(
            Math.max(1.5, Math.min(12, activeSlide?.staticDurationSec || 3.5)),
            voAsset,
            shouldSyncVo,
          ) * 1000;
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

    // Play per-slide trimmed voiceover during live deck preview
    let localVoCtx: AudioContext | null = null;
    if (isPlayingPreview && playWithVoice && voAsset) {
      void (async () => {
        const decoded = await decodeAudioBufferForBlob(voAsset.blob);
        if (cancelled || !decoded) return;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        localVoCtx = new AudioCtx();
        playbackAudioCtxRef.current = localVoCtx;
        if (localVoCtx.state === 'suspended') {
          await localVoCtx.resume().catch(() => {});
        }
        if (cancelled) {
          localVoCtx.close().catch(() => {});
          return;
        }
        scheduleVoiceoverSlice(localVoCtx, localVoCtx.destination, decoded.buffer, voAsset, localVoCtx.currentTime + 0.03);
      })();
    }

    const transition = deck.effects?.transition ?? 'cut';
    const transitionDurMs = Math.round((deck.effects?.transitionDurationSec ?? 0.45) * 1000);
    const prevCanvas = prevTransitionCanvasRef.current;
    const doTransition =
      isPlayingPreview &&
      activeIndex > 0 &&
      Boolean(prevCanvas) &&
      (transition === 'cross-dissolve' || transition === 'slide-pan');
    const scratchCanvas = doTransition ? document.createElement('canvas') : null;
    const mainCanvas = previewCanvasRef.current;

    const startTime = performance.now();

    const loop = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startTime;
      let motionProgress = 0;
      if (isPlayingPreview) {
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

      if (doTransition && elapsed < transitionDurMs && prevCanvas && scratchCanvas && mainCanvas) {
        if (scratchCanvas.width !== mainCanvas.width || scratchCanvas.height !== mainCanvas.height) {
          scratchCanvas.width = mainCanvas.width;
          scratchCanvas.height = mainCanvas.height;
        }
        const sCtx = scratchCanvas.getContext('2d');
        const mCtx = mainCanvas.getContext('2d');
        if (sCtx && mCtx) {
          sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
          sCtx.drawImage(mainCanvas, 0, 0);
          mCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
          renderTransitionBlend(
            mCtx,
            prevCanvas,
            scratchCanvas,
            mainCanvas.width,
            mainCanvas.height,
            elapsed / Math.max(1, transitionDurMs),
            transition,
          );
        }
      }

      if (isPlayingPreview) {
        const pct = Math.min(100, Math.round((elapsed / slideDurMs) * 100));
        setPreviewProgressPct(pct);

        if (elapsed >= slideDurMs) {
          if (mainCanvas) {
            const snap = prevTransitionCanvasRef.current ?? document.createElement('canvas');
            snap.width = mainCanvas.width;
            snap.height = mainCanvas.height;
            snap.getContext('2d')?.drawImage(mainCanvas, 0, 0);
            prevTransitionCanvasRef.current = snap;
          }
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
      if (localVoCtx) {
        localVoCtx.close().catch(() => {});
        if (playbackAudioCtxRef.current === localVoCtx) playbackAudioCtxRef.current = null;
      }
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

  function handleUpdateTextSlot(
    slot: MeasuredTextSlot,
    patch: Partial<SlideTextBoxStyle> & {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      rotation?: number;
      hidden?: boolean;
    },
  ) {
    if (!activeSlide) return;
    if (slot.isCustom) {
      const nextCustom = (activeSlide.customTextBoxes ?? []).map((layer) =>
        layer.id === slot.slotKey
          ? {
              ...layer,
              ...patch,
            }
          : layer,
      );
      updateActiveSlide({ customTextBoxes: nextCustom });
      return;
    }

    const existing = activeSlide.textOverrides?.[slot.slotKey];
    const nextOverride: SlideTextOverride = {
      fontRole: slot.style.fontRole,
      fontSize: slot.style.fontSize,
      fontWeight: slot.style.fontWeight,
      italic: slot.style.italic,
      uppercase: slot.style.uppercase,
      color: slot.style.color,
      align: slot.style.align,
      tracking: slot.style.tracking,
      lineHeight: slot.style.lineHeight,
      bgColor: slot.style.bgColor,
      borderColor: slot.style.borderColor,
      paddingX: slot.style.paddingX,
      paddingY: slot.style.paddingY,
      x: slot.x,
      y: slot.y,
      width: slot.width,
      height: slot.height,
      rotation: slot.rotation,
      hidden: slot.hidden,
      ...existing,
      ...patch,
    };
    updateActiveSlide({
      textOverrides: {
        ...(activeSlide.textOverrides ?? {}),
        [slot.slotKey]: nextOverride,
      },
    });
  }

  function handleChangeTextContent(slotKey: string, isCustom: boolean, text: string) {
    if (!activeSlide) return;
    if (isCustom) {
      const nextCustom = (activeSlide.customTextBoxes ?? []).map((layer) =>
        layer.id === slotKey ? { ...layer, text } : layer,
      );
      updateActiveSlide({ customTextBoxes: nextCustom });
      return;
    }
    if (
      activeSlide.template === 'welcome' &&
      (slotKey === 'headline' || slotKey === 'featuredName')
    ) {
      updateActiveSlide({ headline: text, featuredName: text });
      return;
    }
    updateActiveSlide({ [slotKey]: text } as Partial<CarouselSlideMeta>);
  }

  function handleAddCustomText() {
    if (!activeSlide) return;
    const layer: SlideTextLayer = createCustomTextLayer(dims.width, dims.height, deck.theme, {
      color: currentThemePalette.textPrimary,
    });
    updateActiveSlide({
      customTextBoxes: [...(activeSlide.customTextBoxes ?? []), layer],
    });
    setMediaLayerSelected(false);
    setSelectedEditorSlot(null);
    setSelectedTextKey(layer.id);
    setEditingTextKey(null);
    setShowTextHandles(true);
    setInspectorTab('text');
  }

  function handleDuplicateCustomText(slotKey: string) {
    if (!activeSlide) return;
    const source = (activeSlide.customTextBoxes ?? []).find((l) => l.id === slotKey);
    if (!source) return;
    const copy: SlideTextLayer = {
      ...source,
      id: `txt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      x: Math.min(dims.width - 60, source.x + 28),
      y: Math.min(dims.height - 40, source.y + 28),
    };
    updateActiveSlide({
      customTextBoxes: [...(activeSlide.customTextBoxes ?? []), copy],
    });
    setSelectedTextKey(copy.id);
    setEditingTextKey(null);
  }

  function handleDeleteCustomText(slotKey: string) {
    if (!activeSlide) return;
    const next = (activeSlide.customTextBoxes ?? []).filter((l) => l.id !== slotKey);
    updateActiveSlide({ customTextBoxes: next.length > 0 ? next : undefined });
    if (selectedTextKey === slotKey) setSelectedTextKey(null);
    if (editingTextKey === slotKey) setEditingTextKey(null);
  }

  function handleResetTextSlot(slotKey: string) {
    if (!activeSlide?.textOverrides) return;
    const next = { ...activeSlide.textOverrides };
    delete next[slotKey];
    updateActiveSlide({
      textOverrides: Object.keys(next).length > 0 ? next : undefined,
    });
  }

  function handleResetAllTextOverrides() {
    if (!activeSlide) return;
    updateActiveSlide({ textOverrides: undefined });
    setEditingTextKey(null);
    flashNotice('Reset all slide words to default template layout.');
  }

  function extractFriendlyCloudError(err: unknown, fallback: string): string {
    if (err instanceof Error) {
      try {
        const parsed = JSON.parse(err.message) as { error?: string };
        if (parsed.error) return parsed.error;
      } catch {
        // Plain error message
      }
      return err.message || fallback;
    }
    return fallback;
  }

  async function handleCloudSaveDeck(title: string, overwriteId: string | null) {
    setCloudBusy(true);
    setCloudError(null);
    try {
      const saved = await saveStudioDeckToCloud(deck, {
        existingId: overwriteId,
        title,
      });
      setActiveCloudDeckId(saved.id);
      setActiveCloudDeckTitle(saved.title);
      if (deck.deckTitle !== saved.title) {
        setDeck((prev) => ({ ...prev, deckTitle: saved.title }));
      }
      setLastSyncedDeckSig(JSON.stringify(saved.deckData));
      flashNotice(
        overwriteId
          ? `Updated "${saved.title}" in Cloud Decks.`
          : `Saved "${saved.title}" to Cloud Decks.`,
      );
    } catch (err) {
      const msg = extractFriendlyCloudError(err, 'Failed to save deck to Cloud.');
      setCloudError(msg);
      setError(msg);
    } finally {
      setCloudBusy(false);
    }
  }

  function handleCloudLoadDeck(item: CloudStudioDeck) {
    setDeck(item.deckData);
    setActiveSlideId(item.deckData.slides[0]?.id ?? '');
    setActiveCloudDeckId(item.id);
    setActiveCloudDeckTitle(item.title);
    setLastSyncedDeckSig(JSON.stringify(item.deckData));
    setSelectedTextKey(null);
    setEditingTextKey(null);
    setCloudPanelOpen(false);
    flashNotice(`Loaded "${item.title}" (${item.slideCount} slides) from Cloud.`);
  }

  async function handleCloudDuplicateDeck(item: CloudStudioDeck) {
    setCloudBusy(true);
    setCloudError(null);
    try {
      const saved = await saveStudioDeckToCloud(item.deckData, {
        existingId: null,
        title: `${item.title} (Copy)`.slice(0, 120),
      });
      flashNotice(`Duplicated "${saved.title}" in Cloud Decks.`);
    } catch (err) {
      const msg = extractFriendlyCloudError(err, 'Failed to duplicate cloud deck.');
      setCloudError(msg);
    } finally {
      setCloudBusy(false);
    }
  }

  async function handleCloudDeleteDeck(deckId: string) {
    setCloudBusy(true);
    setCloudError(null);
    try {
      await deleteStudioDeckFromCloud(deckId);
      if (activeCloudDeckId === deckId) {
        setActiveCloudDeckId(null);
        setActiveCloudDeckTitle(null);
        setLastSyncedDeckSig(null);
      }
      flashNotice('Deleted cloud deck.');
    } catch (err) {
      const msg = extractFriendlyCloudError(err, 'Failed to delete cloud deck.');
      setCloudError(msg);
    } finally {
      setCloudBusy(false);
    }
  }

  async function handleCloudSaveTemplate(name: string, description: string) {
    if (!activeSlide) return;
    setCloudBusy(true);
    setCloudError(null);
    try {
      const saved = await saveStudioTemplateToCloud(activeSlide, {
        name,
        description,
        preset: deck.preset,
        theme: deck.theme,
      });
      flashNotice(`Saved reusable template "${saved.name}".`);
    } catch (err) {
      const msg = extractFriendlyCloudError(err, 'Failed to save reusable template.');
      setCloudError(msg);
      setError(msg);
    } finally {
      setCloudBusy(false);
    }
  }

  function handleCloudInsertTemplate(tpl: CloudStudioTemplate) {
    if (deck.slides.length >= 20) {
      setError('Maximum 20 slides per Format Studio deck.');
      return;
    }
    const cloned = duplicateSlide(tpl.slideData);
    setDeck((prev) => {
      const next = [...prev.slides];
      next.splice(activeIndex + 1, 0, cloned);
      return { ...prev, slides: next };
    });
    setActiveSlideId(cloned.id);
    setCloudPanelOpen(false);
    flashNotice(`Inserted "${tpl.name}" slide template.`);
  }

  function handleCloudReplaceWithTemplate(tpl: CloudStudioTemplate) {
    if (!activeSlide) return;
    const cloned = duplicateSlide(tpl.slideData);
    updateActiveSlide({
      ...cloned,
      id: activeSlide.id,
    });
    setSelectedTextKey(null);
    setEditingTextKey(null);
    setCloudPanelOpen(false);
    flashNotice(`Applied "${tpl.name}" to current slide.`);
  }

  async function handleCloudDeleteTemplate(templateId: string) {
    setCloudBusy(true);
    setCloudError(null);
    try {
      await deleteStudioTemplateFromCloud(templateId);
      flashNotice('Deleted reusable template.');
    } catch (err) {
      const msg = extractFriendlyCloudError(err, 'Failed to delete template.');
      setCloudError(msg);
    } finally {
      setCloudBusy(false);
    }
  }

  function updateFeaturedTextField(key: FeaturedTextFieldKey, value: string) {
    updateActiveSlide({ [key]: value });
  }

  function applyFeaturedEntry(entryId: string) {
    if (!activeSlide) return;
    const entry = entries.find((item) => item.id === entryId);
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
      featuredFooterTags: [entry.category, entry.subtitle].filter(Boolean).join(' · '),
      featuredPortraitUrl: '',
    });
  }

  function commitSlideCrop(
    slideId: string,
    crop: { panX: number; panY: number; zoom: number; fit: FeaturedFitMode },
  ) {
    setDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((slide) =>
        slide.id === slideId
          ? {
              ...slide,
              mediaPanX: crop.panX,
              mediaPanY: crop.panY,
              mediaZoom: crop.zoom,
              mediaFitMode: crop.fit,
            }
          : slide,
      ),
    }));
  }

  function flushPendingCropCommit(): CarouselDeckState {
    if (cropCommitTimerRef.current !== null) {
      window.clearTimeout(cropCommitTimerRef.current);
      cropCommitTimerRef.current = null;
    }
    const pending = pendingCropCommitRef.current;
    pendingCropCommitRef.current = null;
    if (!pending) return deck;
    const updatedDeck: CarouselDeckState = {
      ...deck,
      slides: deck.slides.map((slide) =>
        slide.id === pending.slideId
          ? {
              ...slide,
              mediaPanX: pending.crop.panX,
              mediaPanY: pending.crop.panY,
              mediaZoom: pending.crop.zoom,
              mediaFitMode: pending.crop.fit,
            }
          : slide,
      ),
    };
    setDeck(updatedDeck);
    return updatedDeck;
  }

  function detachActiveMediaPreview() {
    const node = mediaPreviewNodeRef.current;
    const host = mediaPreviewHostRef.current;
    if (node && host && node.parentElement === host) {
      host.removeChild(node);
    }
    mediaPreviewNodeRef.current = null;
  }

  function getActiveMediaDimensions() {
    return {
      width:
        activeMedia?.kind === 'image'
          ? activeMedia.imageEl?.naturalWidth || FEATURED_ART_PLATE.width
          : activeMedia?.videoEl?.videoWidth || FEATURED_ART_PLATE.width,
      height:
        activeMedia?.kind === 'image'
          ? activeMedia.imageEl?.naturalHeight || FEATURED_ART_PLATE.height
          : activeMedia?.videoEl?.videoHeight || FEATURED_ART_PLATE.height,
    };
  }

  function handleMediaPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!activeMedia || !activeSlide) return;
    flushPendingCropCommit();
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    editorOverlayRef.current?.focus({ preventScroll: true });
    setSelectedEditorSlot('media');
    mediaPointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const crop = cropDraftRef.current;
    if (mediaPointersRef.current.size >= 2) {
      const [first, second] = Array.from(mediaPointersRef.current.values());
      mediaGestureRef.current = {
        mode: 'pinch',
        slideId: activeSlide.id,
        pointerIds: Array.from(mediaPointersRef.current.keys()).slice(0, 2) as [
          number,
          number,
        ],
        startDistance: Math.hypot(second.x - first.x, second.y - first.y),
        zoom: crop.zoom,
      };
      return;
    }

    mediaGestureRef.current = {
      mode: 'pan',
      slideId: activeSlide.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      panX: crop.panX,
      panY: crop.panY,
      zoom: crop.zoom,
    };
  }

  function handleMediaPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = mediaGestureRef.current;
    if (!gesture || !mediaPointersRef.current.has(event.pointerId)) return;
    mediaPointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const crop = cropDraftRef.current;

    if (gesture.mode === 'pinch') {
      const first = mediaPointersRef.current.get(gesture.pointerIds[0]);
      const second = mediaPointersRef.current.get(gesture.pointerIds[1]);
      if (!first || !second || gesture.startDistance <= 0) return;
      const distance = Math.hypot(second.x - first.x, second.y - first.y);
      const zoom = clamp(gesture.zoom * (distance / gesture.startDistance), 1, 3);
      cropDraftRef.current = { ...crop, zoom };
      syncMediaPreviewTransform(cropDraftRef.current);
      return;
    }

    if (gesture.pointerId !== event.pointerId) return;
    const canvasBounds = previewCanvasRef.current?.getBoundingClientRect();
    if (!canvasBounds || canvasBounds.width <= 0 || canvasBounds.height <= 0) return;
    const { width: sourceWidth, height: sourceHeight } = getActiveMediaDimensions();
    const drawSize = getFeaturedMediaDrawSize(
      sourceWidth,
      sourceHeight,
      gesture.zoom,
      crop.fit,
    );
    const deltaX = ((event.clientX - gesture.startX) * 1080) / canvasBounds.width;
    const deltaY = ((event.clientY - gesture.startY) * 1920) / canvasBounds.height;
    const panX =
      drawSize.width > FEATURED_ART_PLATE.width
        ? clamp(
            gesture.panX -
              (2 * deltaX) / (drawSize.width - FEATURED_ART_PLATE.width),
            -1,
            1,
          )
        : gesture.panX;
    const panY =
      drawSize.height > FEATURED_ART_PLATE.height
        ? clamp(
            gesture.panY -
              (2 * deltaY) / (drawSize.height - FEATURED_ART_PLATE.height),
            -1,
            1,
          )
        : gesture.panY;
    cropDraftRef.current = { ...crop, panX, panY };
    syncMediaPreviewTransform(cropDraftRef.current);
  }

  function finishMediaPointer(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = mediaGestureRef.current;
    if (!gesture) return;
    mediaPointersRef.current.delete(event.pointerId);
    if (gesture.mode === 'pinch' && mediaPointersRef.current.size === 1) {
      const [pointerId, point] = Array.from(mediaPointersRef.current.entries())[0];
      const crop = cropDraftRef.current;
      mediaGestureRef.current = {
        mode: 'pan',
        slideId: gesture.slideId,
        pointerId,
        startX: point.x,
        startY: point.y,
        panX: crop.panX,
        panY: crop.panY,
        zoom: crop.zoom,
      };
      return;
    }
    if (mediaPointersRef.current.size > 0) return;

    mediaGestureRef.current = null;
    commitSlideCrop(gesture.slideId, cropDraftRef.current);
  }

  function handleMediaWheel(event: ReactWheelEvent<HTMLDivElement>) {
    if (!activeMedia || !activeSlide) return;
    event.preventDefault();
    event.stopPropagation();
    const crop = cropDraftRef.current;
    const zoom = clamp(crop.zoom * (event.deltaY < 0 ? 1.08 : 1 / 1.08), 1, 3);
    cropDraftRef.current = { ...crop, zoom };
    syncMediaPreviewTransform(cropDraftRef.current);
    if (cropCommitTimerRef.current !== null) {
      window.clearTimeout(cropCommitTimerRef.current);
    }
    const slideId = activeSlide.id;
    const cropSnapshot = { ...cropDraftRef.current };
    if (
      pendingCropCommitRef.current &&
      pendingCropCommitRef.current.slideId !== slideId
    ) {
      flushPendingCropCommit();
    }
    pendingCropCommitRef.current = { slideId, crop: cropSnapshot };
    cropCommitTimerRef.current = window.setTimeout(() => {
      pendingCropCommitRef.current = null;
      cropCommitTimerRef.current = null;
      commitSlideCrop(slideId, cropSnapshot);
    }, 140);
  }

  function handleRailPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!activeSlide) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    editorOverlayRef.current?.focus({ preventScroll: true });
    setSelectedEditorSlot('rail');
    railGestureRef.current = {
      slideId: activeSlide.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      railX: activeSlide.featuringRailX ?? 790,
      railY: activeSlide.featuringRailY ?? 204,
    };
    railPreviewPositionRef.current = {
      x: activeSlide.featuringRailX ?? 790,
      y: activeSlide.featuringRailY ?? 204,
    };
  }

  function handleRailPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = railGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const bounds = editorOverlayRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width <= 0 || bounds.height <= 0) return;
    let x = clamp(
      gesture.railX + ((event.clientX - gesture.startX) * 1080) / bounds.width,
      100,
      820,
    );
    let y = clamp(
      gesture.railY + ((event.clientY - gesture.startY) * 1920) / bounds.height,
      100,
      1200,
    );
    if (event.altKey) {
      x = clamp(snapRailCoordinate(x, [76, 326, 402, 673, 728]), 100, 820);
      y = clamp(snapRailCoordinate(y, [128, 683, 1120]), 100, 1200);
      setSnapGuidePosition({ x, y });
    } else {
      setSnapGuidePosition(null);
    }
    const position = { x, y };
    railPreviewPositionRef.current = position;
    setRailPreviewPosition(position);
  }

  function finishRailPointer(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = railGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const position = railPreviewPositionRef.current ?? {
      x: gesture.railX,
      y: gesture.railY,
    };
    setDeck((prev) => ({
      ...prev,
      slides: prev.slides.map((slide) =>
        slide.id === gesture.slideId
          ? { ...slide, featuringRailX: position.x, featuringRailY: position.y }
          : slide,
      ),
    }));
    railGestureRef.current = null;
    railPreviewPositionRef.current = null;
    setRailPreviewPosition(null);
    setSnapGuidePosition(null);
  }

  function handleEditorOverlayKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLSelectElement
    ) {
      return;
    }
    if (!activeSlide || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      return;
    }
    if (!selectedEditorSlot) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    if (selectedEditorSlot === 'rail') {
      let x = activeSlide.featuringRailX ?? 790;
      let y = activeSlide.featuringRailY ?? 204;
      if (event.key === 'ArrowLeft') x -= step;
      if (event.key === 'ArrowRight') x += step;
      if (event.key === 'ArrowUp') y -= step;
      if (event.key === 'ArrowDown') y += step;
      x = clamp(x, 100, 820);
      y = clamp(y, 100, 1200);
      if (event.altKey) {
        x = clamp(snapRailCoordinate(x, [76, 326, 402, 673, 728]), 100, 820);
        y = clamp(snapRailCoordinate(y, [128, 683, 1120]), 100, 1200);
        setSnapGuidePosition({ x, y });
        window.setTimeout(() => setSnapGuidePosition(null), 450);
      }
      updateActiveSlide({ featuringRailX: x, featuringRailY: y });
      return;
    }

    if (!activeMedia) return;
    const crop = cropDraftRef.current;
    const { width: sourceWidth, height: sourceHeight } = getActiveMediaDimensions();
    const drawSize = getFeaturedMediaDrawSize(
      sourceWidth,
      sourceHeight,
      crop.zoom,
      crop.fit,
    );
    let panX = crop.panX;
    let panY = crop.panY;
    if (event.key === 'ArrowLeft' && drawSize.width > FEATURED_ART_PLATE.width) {
      panX += (2 * step) / (drawSize.width - FEATURED_ART_PLATE.width);
    }
    if (event.key === 'ArrowRight' && drawSize.width > FEATURED_ART_PLATE.width) {
      panX -= (2 * step) / (drawSize.width - FEATURED_ART_PLATE.width);
    }
    if (event.key === 'ArrowUp' && drawSize.height > FEATURED_ART_PLATE.height) {
      panY += (2 * step) / (drawSize.height - FEATURED_ART_PLATE.height);
    }
    if (event.key === 'ArrowDown' && drawSize.height > FEATURED_ART_PLATE.height) {
      panY -= (2 * step) / (drawSize.height - FEATURED_ART_PLATE.height);
    }
    cropDraftRef.current = {
      ...crop,
      panX: clamp(panX, -1, 1),
      panY: clamp(panY, -1, 1),
    };
    syncMediaPreviewTransform(cropDraftRef.current);
    commitSlideCrop(activeSlide.id, cropDraftRef.current);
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
      if (activeSlide?.id === slideId) detachActiveMediaPreview();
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

  function handleLoadMediaFile(file: File, slideId: string) {
    flushPendingCropCommit();
    const isImg = file.type.startsWith('image/');
    const isVid = file.type.startsWith('video/');
    if (!isImg && !isVid) {
      setError('Please choose a valid image or video file.');
      return;
    }

    const previous = mediaMapRef.current.get(slideId);
    if (previous) {
      if (activeSlide?.id === slideId) detachActiveMediaPreview();
      revokeAsset(previous);
    }

    const objectUrl = URL.createObjectURL(file);

    if (isImg) {
      const img = new Image();
      img.onload = () => {
        if (mediaMapRef.current.get(slideId)?.objectUrl === objectUrl) {
          setMediaRevision((r) => r + 1);
        }
      };
      img.onerror = () => {
        if (mediaMapRef.current.get(slideId)?.objectUrl === objectUrl) {
          setError('Could not read the selected image file.');
        }
      };
      img.src = objectUrl;

      mediaMapRef.current.set(slideId, {
        slideId,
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
      const entry = mediaMapRef.current.get(slideId);
      if (entry && entry.objectUrl === objectUrl) {
        entry.durationSec = Number.isFinite(video.duration) ? video.duration : undefined;
        setMediaRevision((r) => r + 1);
      }
    };
    video.onloadeddata = () => {
      try {
        video.currentTime = Math.min(0.1, video.duration || 0);
      } catch {
        // Ignore seek errors
      }
      if (mediaMapRef.current.get(slideId)?.objectUrl === objectUrl) {
        setMediaRevision((r) => r + 1);
      }
    };
    video.onerror = () => {
      if (mediaMapRef.current.get(slideId)?.objectUrl === objectUrl) {
        setError('Could not decode the selected video file in this browser.');
      }
    };
    video.src = objectUrl;

    mediaMapRef.current.set(slideId, {
      slideId,
      kind: 'video',
      objectUrl,
      fileName: `${file.name} (${formatBytesShort(file.size)})`,
      mimeType: file.type,
      videoEl: video,
    });
    setMediaRevision((r) => r + 1);
    flashNotice('Video loaded in session memory only.');
  }

  function handleUploadMedia(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !activeSlide) return;
    handleLoadMediaFile(file, activeSlide.id);
  }

  function handleStageMediaDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsMediaDropTarget(false);
    const file = event.dataTransfer.files[0];
    if (!file || !activeSlide) return;
    handleLoadMediaFile(file, activeSlide.id);
  }

  function handleRemoveMedia() {
    if (!activeSlide) return;
    flushPendingCropCommit();
    const asset = mediaMapRef.current.get(activeSlide.id);
    if (!asset) return;
    detachActiveMediaPreview();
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
        typeLine: [`Core ${coreWing}`, trifix, entry.instincts].filter(Boolean).join(' · '),
        subtitle: entry.subtitle || `${entry.category} entry`,
        body: summary.slice(0, 280),
        quote: summary.slice(0, 260),
        attribution: entry.sourceCredit || 'The Enneagram Movement Compendium',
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
    flushPendingCropCommit();
    mediaMapRef.current.forEach((asset) => revokeAsset(asset));
    mediaMapRef.current.clear();
    voiceoverMapRef.current.forEach((asset) => revokeVoiceoverAsset(asset));
    voiceoverMapRef.current.clear();
    setMediaRevision((r) => r + 1);
    setVoiceoverRevision((r) => r + 1);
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
    flushPendingCropCommit();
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
      const exportDeck = flushPendingCropCommit();
      const payload = buildCarouselExportPayload(exportDeck);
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
      flushPendingCropCommit();
      const text = await file.text();
      const imported = parseCarouselImportPayload(text);
      mediaMapRef.current.forEach((asset) => revokeAsset(asset));
      mediaMapRef.current.clear();
      voiceoverMapRef.current.forEach((asset) => revokeVoiceoverAsset(asset));
      voiceoverMapRef.current.clear();
      setMediaRevision((r) => r + 1);
      setVoiceoverRevision((r) => r + 1);
      setDeck(imported);
      setActiveSlideId(imported.slides[0]?.id ?? '');
      flashNotice('Imported Format Studio metadata. Re-attach any session images, videos, or voiceovers locally.');
    } catch {
      setError('Import failed. Please choose a valid Format Studio JSON backup.');
    }
  }

  function handleRestoreDefaults() {
    flushPendingCropCommit();
    mediaMapRef.current.forEach((asset) => revokeAsset(asset));
    mediaMapRef.current.clear();
    voiceoverMapRef.current.forEach((asset) => revokeVoiceoverAsset(asset));
    voiceoverMapRef.current.clear();
    setMediaRevision((r) => r + 1);
    setVoiceoverRevision((r) => r + 1);
    const fresh = clearCarouselDeck();
    setDeck(fresh);
    setActiveSlideId(fresh.slides[0]?.id ?? '');
    setConfirmResetOpen(false);
    flashNotice('Restored default Format Studio deck.');
  }

  function handleSaveVoiceover(slideId: string, asset: EphemeralVoiceoverAsset) {
    const prev = voiceoverMapRef.current.get(slideId);
    if (prev && prev !== asset) revokeVoiceoverAsset(prev);
    voiceoverMapRef.current.set(slideId, asset);
    setVoiceoverRevision((r) => r + 1);
    flashNotice('Voiceover saved in browser memory.');
  }

  function handleUpdateVoiceover(slideId: string, patch: Partial<EphemeralVoiceoverAsset>) {
    const existing = voiceoverMapRef.current.get(slideId);
    if (!existing) return;
    voiceoverMapRef.current.set(slideId, { ...existing, ...patch });
    setVoiceoverRevision((r) => r + 1);
  }

  function handleDeleteVoiceover(slideId: string) {
    const existing = voiceoverMapRef.current.get(slideId);
    if (existing) {
      revokeVoiceoverAsset(existing);
      voiceoverMapRef.current.delete(slideId);
      setVoiceoverRevision((r) => r + 1);
      flashNotice('Voiceover removed from session memory.');
    }
  }

  function handleUpdateEffects(patch: Partial<CarouselEffectsConfig>) {
    setDeck((prev) => {
      const nextEffects: CarouselEffectsConfig = {
        ...(prev.effects ?? DEFAULT_CAROUSEL_EFFECTS),
        ...patch,
      };
      return {
        ...prev,
        effects: nextEffects,
        sepiaTone: nextEffects.mediaTreatment === 'sepia',
      };
    });
  }

  async function handleExportSinglePng() {
    if (!activeSlide || exportBusy) return;
    const exportDeck = flushPendingCropCommit();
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
        exportDeck,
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
    const exportDeck = flushPendingCropCommit();
    setError(null);
    setExportBusy(true);
    const controller = new AbortController();
    exportAbortRef.current = controller;
    try {
      if (anySlideHas3D) {
        await ensureExhibitStage();
      }
      await exportDeckAsPngs(
        exportDeck,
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
        flashNotice(`Downloaded ${exportDeck.slides.length} PNG slides in sequence.`);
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
    const exportDeck = flushPendingCropCommit();
    setError(null);
    setExportBusy(true);
    setExportLabel('Rendering broadsheet contact sheet...');
    setExportPercent(45);
    try {
      if (anySlideHas3D) {
        await ensureExhibitStage();
      }
      const filename = await exportContactSheetPng(
        exportDeck,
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
    const exportDeck = flushPendingCropCommit();
    if (!videoCodec.supported) {
      setError(
        'Video export is unavailable in this browser. Use PNG export instead or open Studio in Chrome, Edge, or Firefox.',
      );
      return;
    }

    setError(null);
    setExportFallbackNotice(null);
    setLastVideoExportMode(mode);
    setIsPlayingPreview(false);
    setExportBusy(true);
    const controller = new AbortController();
    exportAbortRef.current = controller;

    const indices =
      mode === 'slide' ? [activeIndex] : exportDeck.slides.map((_, idx) => idx);
    const filenameBase =
      mode === 'slide'
        ? getExportFilenameBase(exportDeck.preset, activeIndex, exportDeck.deckTitle)
        : getExportFilenameBase(exportDeck.preset, undefined, exportDeck.deckTitle);

    try {
      const needs3d = indices.some((idx) => Boolean(exportDeck.slides[idx]?.include3dExhibit));
      if (needs3d) {
        await ensureExhibitStage();
      }

      const codec = await exportSlidesAsVideo(
        exportDeck,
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
        voiceoverMapRef.current,
        exportDeck.syncDeckToAudio,
      );
      if (!controller.signal.aborted) {
        if (codec.audioFallbackReason) {
          setExportFallbackNotice(codec.audioFallbackReason);
        }
        flashNotice(
          codec.audioMuxed
            ? `Downloaded ${filenameBase}.${codec.extension} with voiceover`
            : `Downloaded ${filenameBase}.${codec.extension}`,
        );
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
  const dims = getDeckDimensions(deck.preset, deck.aspect, {
    customWidth: deck.customWidth,
    customHeight: deck.customHeight,
    slide: activeSlide,
  });
  const activeRatioLabel = formatAspectRatioLabel(dims.width, dims.height);
  const activeMediaNaturalAspect = (() => {
    if (!activeMedia) return undefined;
    const nw =
      activeMedia.kind === 'image'
        ? activeMedia.imageEl?.naturalWidth ?? 0
        : activeMedia.videoEl?.videoWidth ?? 0;
    const nh =
      activeMedia.kind === 'image'
        ? activeMedia.imageEl?.naturalHeight ?? 0
        : activeMedia.videoEl?.videoHeight ?? 0;
    return nw > 0 && nh > 0 ? nw / nh : undefined;
  })();
  const defaultMediaTransform = getDefaultMediaRect(
    deck,
    activeIndex,
    activeMediaNaturalAspect,
  );
  const effectiveMediaTransform = activeSlide?.mediaTransform ?? defaultMediaTransform;
  const isSlideSizeOverridden = Boolean(activeSlide?.useCustomSlideSize);
  const showCustomSizeControls = deck.preset === 'custom' || isSlideSizeOverridden;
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
  const maxStageHeight = storyEditorEnabled ? 760 : 500;
  const fitHeight = Math.min(maxStageHeight, Math.round(maxStageWidth / canvasRatio));
  const fitWidth = Math.round(fitHeight * canvasRatio);
  const renderFeaturedInlineEditor = (
    key: FeaturedTextFieldKey,
    label: string,
    value: string,
    left: number,
    top: number,
    width: number,
    height: number,
    fontSize: number,
    options: {
      background?: string;
      color?: string;
      fontFamily?: string;
      textAlign?: 'left' | 'center' | 'right';
      uppercase?: boolean;
      multiline?: boolean;
    } = {},
  ) => (
    <InlineCanvasEditor
      key={key}
      label={label}
      value={value}
      left={left}
      top={top}
      width={width}
      height={height}
      fontSize={fontSize}
      color={options.color ?? currentThemePalette.textPrimary}
      background={options.background ?? currentThemePalette.canvasBg}
      fontFamily={options.fontFamily ?? 'var(--font-mono)'}
      textAlign={options.textAlign}
      uppercase={options.uppercase}
      multiline={options.multiline}
      onValueChange={(next) => updateFeaturedTextField(key, next)}
    />
  );

  const currentDeckSig = useMemo(() => JSON.stringify(deck), [deck]);
  const isCloudDirty = Boolean(activeCloudDeckId && lastSyncedDeckSig && currentDeckSig !== lastSyncedDeckSig);

  return (
    <section className="max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-7 py-3 sm:py-5 overflow-x-clip">
      <EditorialPageHeader
        kicker="Editorial Desk · Format Studio"
        title="Format Studio"
        description="Compose Instagram carousels and Stories, YouTube Classic (4:3), Thumbnails, Shorts, and Chapter Slates. Sync decks & templates to the cloud; uploaded media stays in browser memory."
      />

      <div
        role="toolbar"
        aria-label="Studio utilities"
        className="mt-2.5 flex items-center gap-1.5 overflow-x-auto border border-[var(--border-line)] bg-[var(--bg-bar)]/70 px-2 py-1.5 [scrollbar-width:thin]"
      >
        <span className="hidden sm:inline shrink-0 px-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Tools
        </span>
        {onBackToDesk && (
          <button
            type="button"
            onClick={onBackToDesk}
            className="h-8 sm:h-7 shrink-0 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3 h-3" />
            Desk
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setCloudPanelTab('decks');
            setCloudPanelOpen(true);
          }}
          className={`h-8 sm:h-7 shrink-0 inline-flex items-center gap-1.5 px-2.5 font-mono text-[10px] uppercase tracking-wider border cursor-pointer whitespace-nowrap ${
            activeCloudDeckId
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)]'
          }`}
        >
          <Cloud className="w-3 h-3" />
          <span>Cloud{cloudDecks.length > 0 ? ` (${cloudDecks.length})` : ''}</span>
        </button>
        <button
          type="button"
          disabled={cloudBusy}
          onClick={() => {
            if (activeCloudDeckId) {
              void handleCloudSaveDeck(activeCloudDeckTitle || deck.deckTitle || 'Untitled Deck', activeCloudDeckId);
            } else {
              setCloudPanelTab('decks');
              setCloudPanelOpen(true);
            }
          }}
          title={activeCloudDeckId ? `Update "${activeCloudDeckTitle ?? deck.deckTitle}" in Cloud` : 'Save this deck to Cloud'}
          className="h-8 sm:h-7 shrink-0 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {cloudBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
          {activeCloudDeckId ? (isCloudDirty ? 'Save*' : 'Saved') : 'Save Cloud'}
        </button>
        <button
          type="button"
          onClick={() => {
            setCloudPanelTab('templates');
            setCloudPanelOpen(true);
          }}
          className="h-8 sm:h-7 shrink-0 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent)] cursor-pointer whitespace-nowrap"
        >
          <LayoutTemplate className="w-3 h-3" />
          Templates{cloudTemplates.length > 0 ? ` (${cloudTemplates.length})` : ''}
        </button>
        <span aria-hidden="true" className="shrink-0 w-px h-4 bg-[var(--border-line)] mx-0.5" />
        <button
          type="button"
          onClick={handleExportDeckJson}
          className="h-8 sm:h-7 shrink-0 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3 h-3" />
          Export JSON
        </button>
        <button
          type="button"
          onClick={() => importInputRef.current?.click()}
          className="h-8 sm:h-7 shrink-0 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
        >
          <Upload className="w-3 h-3" />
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
          className="h-8 sm:h-7 shrink-0 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" />
          Defaults
        </button>
        <button
          type="button"
          onClick={() => setShowWorkflowPresets((prev) => !prev)}
          aria-expanded={showWorkflowPresets}
          className={`h-8 sm:h-7 shrink-0 inline-flex items-center gap-1 px-2.5 font-mono text-[10px] uppercase tracking-wider border cursor-pointer whitespace-nowrap ${
            showWorkflowPresets
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
          }`}
        >
          <Sparkles className="w-3 h-3" />
          Starters / Batch
        </button>
        {activeCloudDeckTitle && (
          <span
            className="hidden md:inline-flex ml-auto shrink-0 items-center gap-1.5 pl-2 font-mono text-[10px] text-[var(--text-muted)] max-w-[200px] truncate"
            title={`Linked cloud deck: ${activeCloudDeckTitle}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isCloudDirty ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <span className="truncate">{activeCloudDeckTitle}</span>
          </span>
        )}
      </div>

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
      <div className="mt-2 border border-[var(--border-line)] bg-[var(--bg-bar)]/70 px-3 py-2">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-line)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] whitespace-nowrap">
              Slide Rail
            </span>
            <span className="font-mono text-[10px] tabular-nums text-[var(--accent-text)] font-medium">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(deck.slides.length).padStart(2, '0')}
            </span>
            <span className="hidden md:inline font-mono text-[11px] text-[var(--text-muted)]">
              Drag cards or use arrows to reorder
            </span>
          </div>

          <div className="flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap">
            <button
              type="button"
              onClick={() => handleAddSlide(newSlideTemplate)}
              className="h-7 shrink-0 px-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3" />
              Add Slide
            </button>
            <select
              aria-label="New slide template"
              value={newSlideTemplate}
              onChange={(event) =>
                setNewSlideTemplate(event.target.value as CarouselTemplateId)
              }
              className="h-7 max-w-28 shrink-0 px-1.5 bg-[var(--bg-surface)] border border-[var(--border-line)] text-[10px] text-[var(--text-primary)]"
            >
              {CAROUSEL_TEMPLATES.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.shortName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleAddSlide('welcome')}
              className="h-7 shrink-0 px-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3" />
              Welcome Card
            </button>
            <button
              type="button"
              onClick={handleDuplicateSlide}
              title="Duplicate active slide"
              className="h-7 shrink-0 px-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3 h-3" />
              Duplicate
            </button>
            <button
              type="button"
              onClick={() => handleMoveSlide(-1)}
              disabled={activeIndex === 0}
              aria-label="Move slide left"
              title="Move slide left"
              className="h-7 w-7 shrink-0 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleMoveSlide(1)}
              disabled={activeIndex >= deck.slides.length - 1}
              aria-label="Move slide right"
              title="Move slide right"
              className="h-7 w-7 shrink-0 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => activeSlide && handleDeleteSlide(activeSlide.id)}
              disabled={deck.slides.length <= 1}
              aria-label="Delete active slide"
              title="Delete active slide"
              className="h-7 w-7 shrink-0 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (isPlayingPreview) {
                  setIsPlayingPreview(false);
                } else {
                  setPlayWithVoice(true);
                  setActiveSlideId(deck.slides[0]?.id ?? activeSlideId);
                  setPreviewProgressPct(0);
                  setIsPlayingPreview(true);
                }
              }}
              className="h-7 shrink-0 px-2.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] cursor-pointer whitespace-nowrap"
            >
              {isPlayingPreview ? (
                <>
                  <Pause className="w-3 h-3" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  {recordedVoiceoverCount > 0 ? 'Play Deck with Voice' : 'Preview Deck'}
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

        <div className="mt-2 flex items-stretch gap-2 overflow-x-auto pb-0.5">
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
                aria-pressed={isSelected}
                className={`group w-36 min-h-[54px] shrink-0 text-left px-2.5 py-1.5 border transition-colors cursor-pointer ${
                  isDropTarget
                    ? 'border-dashed border-[var(--accent)] bg-[var(--accent-soft)]'
                    : isSelected
                      ? 'border-2 border-[var(--accent)] bg-[var(--accent-soft)] shadow-[2px_2px_0_var(--accent)]'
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
                  {voiceoverMapRef.current.has(slide.id) && (
                    <div className="mt-1 inline-flex items-center gap-1 border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-[var(--accent-text)]">
                      <Volume2 className="h-2.5 w-2.5 shrink-0" />
                      {formatAudioTime(computeTrimmedDuration(voiceoverMapRef.current.get(slide.id)!))}
                    </div>
                  )}
                </button>
              );
            })}
        </div>
      </div>

      {/* Main Two-Column Studio Workspace */}
      <div className="mt-3 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-4 items-start min-w-0">
        {/* LEFT COLUMN: Sticky Live Canvas & Transport Bar */}
        <div className="xl:sticky xl:top-4 space-y-3 min-w-0">
          {/* Format and display controls */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] px-3 py-2.5 space-y-2">
            <section aria-label="Format presets" className="min-w-0">
              <h2 className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Format
              </h2>
              <div className="flex gap-1.5 overflow-x-auto whitespace-nowrap pb-0.5">
                {FORMAT_PRESETS.map((preset) => {
                  const active = deck.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        const nextPreset = preset.id as FormatPresetId;
                        setDeck((prev) => ({
                          ...prev,
                          preset: nextPreset,
                        }));
                        setSafeZoneOverlays(getDefaultSafeOverlaysForPreset(nextPreset));
                      }}
                      className={`h-8 shrink-0 inline-flex items-center gap-2 px-2.5 border font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-[inset_0_-2px_0_var(--accent)]'
                          : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span>{preset.shortName}</span>
                      <span className="text-[9px] tabular-nums text-[var(--text-muted)]">
                        {preset.ratioLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
              {showCustomSizeControls && (
                <div className="mt-2 pt-2 border-t border-[var(--border-line)] flex flex-wrap items-end gap-2">
                  <label className="block">
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-0.5">
                      Width (px)
                    </span>
                    <input
                      type="number"
                      min={SLIDE_DIM_MIN}
                      max={SLIDE_DIM_MAX}
                      step={10}
                      value={dims.width}
                      aria-label="Custom slide width in pixels"
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isFinite(raw)) return;
                        const clamped = Math.max(SLIDE_DIM_MIN, Math.min(SLIDE_DIM_MAX, Math.round(raw)));
                        if (isSlideSizeOverridden && activeSlide) {
                          updateActiveSlide({ useCustomSlideSize: true, slideWidth: clamped, slideHeight: dims.height });
                        } else {
                          setDeck((prev) => ({ ...prev, preset: 'custom', customWidth: clamped, customHeight: prev.customHeight ?? dims.height }));
                        }
                      }}
                      className="w-20 h-7 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[11px] tabular-nums focus:outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                  <button
                    type="button"
                    title="Swap width and height"
                    aria-label="Swap width and height"
                    onClick={() => {
                      if (isSlideSizeOverridden && activeSlide) {
                        updateActiveSlide({
                          useCustomSlideSize: true,
                          slideWidth: dims.height,
                          slideHeight: dims.width,
                        });
                      } else {
                        setDeck((prev) => ({
                          ...prev,
                          preset: 'custom',
                          customWidth: dims.height,
                          customHeight: dims.width,
                        }));
                      }
                    }}
                    className="h-7 w-7 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>
                  <label className="block">
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-0.5">
                      Height (px)
                    </span>
                    <input
                      type="number"
                      min={SLIDE_DIM_MIN}
                      max={SLIDE_DIM_MAX}
                      step={10}
                      value={dims.height}
                      aria-label="Custom slide height in pixels"
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isFinite(raw)) return;
                        const clamped = Math.max(SLIDE_DIM_MIN, Math.min(SLIDE_DIM_MAX, Math.round(raw)));
                        if (isSlideSizeOverridden && activeSlide) {
                          updateActiveSlide({ useCustomSlideSize: true, slideWidth: dims.width, slideHeight: clamped });
                        } else {
                          setDeck((prev) => ({ ...prev, preset: 'custom', customWidth: prev.customWidth ?? dims.width, customHeight: clamped }));
                        }
                      }}
                      className="w-20 h-7 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[11px] tabular-nums focus:outline-none focus:border-[var(--accent)]"
                    />
                  </label>
                  <label className="block">
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-0.5">
                      Quick preset
                    </span>
                    <select
                      aria-label="Quick custom size preset"
                      value=""
                      onChange={(e) => {
                        const found = CUSTOM_SIZE_PRESETS.find((p) => p.id === e.target.value);
                        if (!found) return;
                        if (isSlideSizeOverridden && activeSlide) {
                          updateActiveSlide({
                            useCustomSlideSize: true,
                            slideWidth: found.width,
                            slideHeight: found.height,
                          });
                        } else {
                          setDeck((prev) => ({
                            ...prev,
                            preset: 'custom',
                            customWidth: found.width,
                            customHeight: found.height,
                          }));
                        }
                      }}
                      className="h-7 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[10px] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="">Choose size ({activeRatioLabel})</option>
                      {CUSTOM_SIZE_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} — {p.width}×{p.height} ({p.ratio})
                        </option>
                      ))}
                    </select>
                  </label>
                  <span className="h-7 inline-flex items-center px-2 border border-[var(--border-line)] bg-[var(--bg-subtle)] font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                    {activeRatioLabel}
                  </span>
                  {isSlideSizeOverridden && (
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveSlide({
                          useCustomSlideSize: false,
                          slideWidth: undefined,
                          slideHeight: undefined,
                        })
                      }
                      className="h-7 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      Reset to deck size
                    </button>
                  )}
                </div>
              )}
            </section>

            <section
              aria-label="Theme and overlay controls"
              className="min-w-0 border-t border-[var(--border-line)] pt-2"
            >
              <h2 className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Paper &amp; overlays
              </h2>
              <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-0.5">
                <div
                  role="group"
                  aria-label="Paper mode"
                  className="inline-flex shrink-0 border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
                >
                  {(['light', 'sepia', 'dark'] as CarouselThemeId[]).map((tid) => {
                    const active = deck.theme === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDeck((prev) => ({ ...prev, theme: tid }))}
                        className={`h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {tid}
                      </button>
                    );
                  })}
                </div>

                {deck.preset === 'ig-carousel' && (
                  <div
                    role="group"
                    aria-label="Carousel aspect ratio"
                    className="inline-flex shrink-0 border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
                  >
                    {(['4:5', '1:1'] as CarouselAspect[]).map((asp) => {
                      const active = deck.aspect === asp;
                      return (
                        <button
                          key={asp}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDeck((prev) => ({ ...prev, aspect: asp }))}
                          className={`h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer tabular-nums whitespace-nowrap ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {asp}
                        </button>
                      );
                    })}
                  </div>
                )}

                {deck.preset === 'yt-classic' && (
                  <label
                    className={`h-7 shrink-0 inline-flex items-center gap-1.5 px-2 border font-mono text-[10px] uppercase tracking-wider cursor-pointer select-none whitespace-nowrap ${
                      deck.classicPillarbox
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-line)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={deck.classicPillarbox}
                      onChange={(e) =>
                        setDeck((prev) => ({ ...prev, classicPillarbox: e.target.checked }))
                      }
                      className="accent-[var(--accent)]"
                    />
                    4:3 Matte
                  </label>
                )}

                <button
                  type="button"
                  onClick={() => setShowSafeMargins((prev) => !prev)}
                  aria-pressed={showSafeMargins}
                  className={`h-7 shrink-0 px-2 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border cursor-pointer whitespace-nowrap ${
                    showSafeMargins
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Ruler className="w-3 h-3" />
                  Safe Zones
                </button>

                <label
                  className={`h-7 shrink-0 inline-flex items-center gap-1.5 px-2 border font-mono text-[10px] uppercase tracking-wider cursor-pointer select-none whitespace-nowrap ${
                    deck.sepiaTone
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-line)] text-[var(--text-secondary)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={deck.sepiaTone}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setDeck((prev) => ({
                        ...prev,
                        sepiaTone: checked,
                        effects: {
                          ...(prev.effects ?? DEFAULT_CAROUSEL_EFFECTS),
                          mediaTreatment: checked ? 'sepia' : 'none',
                        },
                      }));
                    }}
                    className="accent-[var(--accent)]"
                  />
                  Sepia Media
                </label>

                <label
                  className={`h-7 shrink-0 inline-flex items-center gap-1.5 px-2 border font-mono text-[10px] uppercase tracking-wider cursor-pointer select-none whitespace-nowrap ${
                    deck.showSlideNumbers
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-line)] text-[var(--text-secondary)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={deck.showSlideNumbers}
                    onChange={(e) =>
                      setDeck((prev) => ({ ...prev, showSlideNumbers: e.target.checked }))
                    }
                    className="accent-[var(--accent)]"
                  />
                  Numbers
                </label>

                <label
                  className={`h-7 shrink-0 inline-flex items-center gap-1.5 px-2 border font-mono text-[10px] uppercase tracking-wider cursor-pointer select-none whitespace-nowrap ${
                    isSlideSizeOverridden
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-line)] text-[var(--text-secondary)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSlideSizeOverridden}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      updateActiveSlide({
                        useCustomSlideSize: checked,
                        slideWidth: checked ? dims.width : undefined,
                        slideHeight: checked ? dims.height : undefined,
                      });
                    }}
                    className="accent-[var(--accent)]"
                  />
                  This Slide Size
                </label>
              </div>
            </section>

            {showSafeMargins && (
              <div className="pt-2 border-t border-[var(--border-line)] space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Preview overlays · not exported
                </span>
                <div className="flex gap-1 overflow-x-auto whitespace-nowrap pb-0.5">
                  {SAFE_ZONE_OPTIONS.map((opt) => {
                    const active = safeZoneOverlays.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleToggleSafeOverlay(opt.id)}
                        className={`h-7 shrink-0 px-2.5 border font-mono text-[10px] uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                            : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
          <div className="border border-[var(--border-strong)] bg-[var(--bg-bar)] p-2.5 sm:p-5 flex flex-col items-center justify-center min-w-0">
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-2.5 sm:mb-3 font-mono text-[10px] sm:text-[11px] text-[var(--text-muted)]">
              <span className="tabular-nums truncate max-w-full">
                {presetMeta.name} · {dims.width}×{dims.height} · {currentThemePalette.label}
              </span>
              <span className="inline-flex items-center gap-2 flex-wrap">
                {activeMedia?.kind === 'video' && (
                  <span className="text-[var(--accent-text)]">
                    Video ready{activeMedia.durationSec ? ` (${activeMedia.durationSec.toFixed(1)}s)` : ''}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleAddCustomText}
                  className="h-6 px-2 inline-flex items-center gap-1 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                  title="Add a draggable custom text box to this slide"
                >
                  <Type className="w-3 h-3" />
                  + Add Text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTextHandles((prev) => {
                      const next = !prev;
                      if (!next) {
                        setSelectedTextKey(null);
                        setEditingTextKey(null);
                      }
                      return next;
                    });
                  }}
                  aria-pressed={showTextHandles}
                  className={`h-6 px-2 inline-flex items-center gap-1 border font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
                    showTextHandles
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  title={showTextHandles ? 'Hide on-canvas text handles for a clean preview' : 'Show on-canvas text handles to drag, resize, or edit words'}
                >
                  {showTextHandles ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {showTextHandles ? 'Edit Words' : 'Show Handles'}
                </button>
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
              className="relative isolate w-full shadow-[6px_6px_0_rgba(0,0,0,0.22)] border border-[var(--border-strong)] overflow-hidden"
              style={{
                maxWidth: `${fitWidth}px`,
                aspectRatio: `${dims.width} / ${dims.height}`,
              }}
            >
              <canvas
                ref={previewCanvasRef}
                onPointerDown={() => {
                  setSelectedTextKey(null);
                  setEditingTextKey(null);
                }}
                className="w-full h-full block"
                aria-label={`Live preview of slide ${activeIndex + 1}`}
              />
              <input
                ref={stageMediaInputRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={handleUploadMedia}
              />
              {(activeMedia || activeSlide?.template === 'featuring') &&
                activeSlide &&
                activeSlide.template !== 'welcome' && (
                <FreeformMediaOverlay
                  slideWidth={dims.width}
                  slideHeight={dims.height}
                  transform={effectiveMediaTransform}
                  selected={mediaLayerSelected}
                  fitMode={activeSlide.mediaFitMode ?? 'cover'}
                  panX={activeSlide.mediaPanX ?? 0}
                  panY={activeSlide.mediaPanY ?? 0}
                  zoom={activeSlide.mediaZoom ?? 1}
                  onSelect={() => {
                    setMediaLayerSelected(true);
                    setSelectedEditorSlot(null);
                    setSelectedTextKey(null);
                    setEditingTextKey(null);
                  }}
                  onDeselect={() => setMediaLayerSelected(false)}
                  onChangeTransform={(next: SlideMediaTransform) =>
                    updateActiveSlide({ mediaTransform: next })
                  }
                  onChangeCrop={(crop) => {
                    cropDraftRef.current = {
                      ...cropDraftRef.current,
                      panX: crop.panX,
                      panY: crop.panY,
                      zoom: crop.zoom,
                    };
                    updateActiveSlide({
                      mediaPanX: crop.panX,
                      mediaPanY: crop.panY,
                      mediaZoom: crop.zoom,
                    });
                  }}
                />
              )}
              {activeSlide && (
                <LiveTextOverlay
                  slideWidth={dims.width}
                  slideHeight={dims.height}
                  slots={measuredTextSlots}
                  selectedKey={selectedTextKey}
                  editingKey={editingTextKey}
                  enabled={showTextHandles && !isPlayingPreview}
                  fonts={activeResolvedPairing}
                  monoFont={STUDIO_MONO_FONT}
                  onSelect={(slotKey) => {
                    setSelectedTextKey(slotKey);
                    setMediaLayerSelected(false);
                    setSelectedEditorSlot(null);
                    if (inspectorTab !== 'text' && inspectorTab !== 'copy') {
                      setInspectorTab('text');
                    }
                  }}
                  onDeselect={() => {
                    setSelectedTextKey(null);
                    setEditingTextKey(null);
                  }}
                  onStartEdit={(slotKey) => {
                    setSelectedTextKey(slotKey);
                    setEditingTextKey(slotKey);
                  }}
                  onEndEdit={() => setEditingTextKey(null)}
                  onChangeText={handleChangeTextContent}
                  onCommitTransform={(slot, patch) => handleUpdateTextSlot(slot, patch)}
                  onDeleteCustom={handleDeleteCustomText}
                />
              )}
              {storyEditorEnabled && activeSlide && (
                <div
                  ref={editorOverlayRef}
                  tabIndex={0}
                  aria-label="Featuring story canvas editor"
                  data-export-ignore="true"
                  onKeyDown={handleEditorOverlayKeyDown}
                  className="absolute inset-0 z-10 outline-none [container-type:inline-size] pointer-events-none"
                >
                  {!activeSlide.mediaTransform && (
                  <div
                    role="group"
                    aria-label={
                      activeMedia
                        ? 'Featured media plate. Drag to pan, scroll or pinch to zoom.'
                        : 'Upload featured art. Click or drop an image or video.'
                    }
                    title={
                      activeMedia
                        ? 'Drag to pan · scroll or pinch to zoom'
                        : 'Click or drop an image or video'
                    }
                    style={{
                      ...artboardBox(
                        FEATURED_ART_PLATE.x,
                        FEATURED_ART_PLATE.y,
                        FEATURED_ART_PLATE.width,
                        FEATURED_ART_PLATE.height,
                      ),
                      backgroundColor: activeMedia
                        ? currentThemePalette.mediaBg
                        : 'transparent',
                      touchAction: 'none',
                    }}
                    onPointerDown={activeMedia ? handleMediaPointerDown : undefined}
                    onPointerMove={activeMedia ? handleMediaPointerMove : undefined}
                    onPointerUp={activeMedia ? finishMediaPointer : undefined}
                    onPointerCancel={activeMedia ? finishMediaPointer : undefined}
                    onWheel={activeMedia ? handleMediaWheel : undefined}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsMediaDropTarget(true);
                    }}
                    onDragLeave={() => setIsMediaDropTarget(false)}
                    onDrop={handleStageMediaDrop}
                    className={`group absolute overflow-hidden pointer-events-auto ${
                      activeMedia ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                    }`}
                  >
                    <div
                      ref={mediaPreviewHostRef}
                      aria-hidden="true"
                      className="absolute inset-0 overflow-hidden pointer-events-none"
                    />
                    {!activeMedia && (
                      <button
                        type="button"
                        aria-label="Upload featured image or video"
                        onClick={() => stageMediaInputRef.current?.click()}
                        className="absolute inset-0 w-full h-full bg-transparent cursor-pointer"
                      >
                        <span className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/20 transition-colors">
                          <span className="px-2 py-1 bg-black/75 text-white font-mono text-[9px] uppercase tracking-wider opacity-0 group-hover:opacity-100">
                            Click or drop media
                          </span>
                        </span>
                      </button>
                    )}
                    {selectedEditorSlot === 'media' && activeMedia && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none border border-dashed border-white/90"
                      >
                        <div className="absolute left-1/3 top-0 bottom-0 border-l border-white/45" />
                        <div className="absolute left-2/3 top-0 bottom-0 border-l border-white/45" />
                        <div className="absolute top-1/3 left-0 right-0 border-t border-white/45" />
                        <div className="absolute top-2/3 left-0 right-0 border-t border-white/45" />
                      </div>
                    )}
                    {isMediaDropTarget && (
                      <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/65 text-center font-mono text-[9px] uppercase tracking-wider text-white pointer-events-none">
                        Drop image or video to replace
                      </div>
                    )}
                    <div
                      data-export-ignore="true"
                      className="absolute left-1.5 top-1.5 z-30 flex max-w-[calc(100%-12px)] flex-wrap gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => stageMediaInputRef.current?.click()}
                        className="px-1.5 py-1 border border-white/50 bg-black/80 font-mono text-[9px] uppercase text-white hover:bg-black cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        disabled={!activeMedia}
                        onClick={() => {
                          if (!activeSlide) return;
                          const reset = {
                            panX: 0,
                            panY: 0,
                            zoom: 1,
                            fit: 'cover' as FeaturedFitMode,
                          };
                          cropDraftRef.current = reset;
                          syncMediaPreviewTransform(reset);
                          updateActiveSlide({
                            mediaPanX: 0,
                            mediaPanY: 0,
                            mediaZoom: 1,
                            mediaFitMode: 'cover',
                          });
                        }}
                        className="px-1.5 py-1 border border-white/50 bg-black/80 font-mono text-[9px] uppercase text-white hover:bg-black disabled:opacity-40 cursor-pointer"
                      >
                        Reset Crop
                      </button>
                      <button
                        type="button"
                        aria-pressed={deck.sepiaTone}
                        onClick={() =>
                          setDeck((prev) => ({ ...prev, sepiaTone: !prev.sepiaTone }))
                        }
                        className={`px-1.5 py-1 border border-white/50 bg-black/80 font-mono text-[9px] uppercase text-white hover:bg-black cursor-pointer ${
                          deck.sepiaTone ? 'ring-1 ring-[var(--accent)]' : ''
                        }`}
                      >
                        Sepia
                      </button>
                      <button
                        type="button"
                        disabled={!activeMedia}
                        onClick={() => {
                          if (!activeSlide) return;
                          const fit: FeaturedFitMode =
                            activeSlide.mediaFitMode === 'contain' ? 'cover' : 'contain';
                          const nextCrop = {
                            panX: 0,
                            panY: 0,
                            zoom: 1,
                            fit,
                          };
                          cropDraftRef.current = nextCrop;
                          syncMediaPreviewTransform(nextCrop);
                          updateActiveSlide({
                            mediaPanX: 0,
                            mediaPanY: 0,
                            mediaZoom: 1,
                            mediaFitMode: fit,
                          });
                        }}
                        className="px-1.5 py-1 border border-white/50 bg-black/80 font-mono text-[9px] uppercase text-white hover:bg-black disabled:opacity-40 cursor-pointer"
                      >
                        {activeSlide.mediaFitMode === 'contain' ? 'Fill' : 'Fit'}
                      </button>
                    </div>
                  </div>
                  )}

                  {snapGuidePosition && (
                    <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
                      <div
                        className="absolute top-0 bottom-0 border-l border-dashed border-[var(--accent)]"
                        style={{ left: `${(snapGuidePosition.x / 1080) * 100}%` }}
                      />
                      <div
                        className="absolute left-0 right-0 border-t border-dashed border-[var(--accent)]"
                        style={{ top: `${(snapGuidePosition.y / 1920) * 100}%` }}
                      />
                    </div>
                  )}

                  {activeSlide.featuringRailVisible !== false ? (
                    <>
                      <div
                        aria-hidden="true"
                        className="absolute pointer-events-none"
                        style={{
                          ...artboardBox(
                            committedRailPosition.x - 18,
                            committedRailPosition.y - 42,
                            270,
                            450,
                          ),
                          backgroundColor: featuringBackgroundColor,
                        }}
                      />
                      <div
                        role="button"
                        tabIndex={-1}
                        aria-label="Featuring rail. Drag to reposition; use arrow keys to nudge."
                        title="Drag to reposition · arrows nudge 1px · Shift+arrows 10px"
                        style={{
                          ...artboardBox(
                            stageRailPosition.x - 18,
                            stageRailPosition.y - 40,
                            260,
                            440,
                          ),
                          color: featuringBackgroundTones.accent,
                        }}
                        onPointerDown={handleRailPointerDown}
                        onPointerMove={handleRailPointerMove}
                        onPointerUp={finishRailPointer}
                        onPointerCancel={finishRailPointer}
                        className={`absolute cursor-move pointer-events-auto ${
                          selectedEditorSlot === 'rail'
                            ? 'outline outline-1 outline-dashed outline-[var(--accent)]'
                            : 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-white/60'
                        }`}
                      >
                        <div
                          aria-hidden="true"
                          className="absolute border-l border-[var(--border-line)]"
                          style={{
                            left: `${(42 / 260) * 100}%`,
                            top: `${(6 / 440) * 100}%`,
                            height: `${(416 / 440) * 100}%`,
                            borderColor: featuringBackgroundTones.borderLine,
                          }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute flex flex-col items-center justify-center font-mono font-semibold text-[var(--accent-text)]"
                          style={{
                            left: 0,
                            top: `${(2 / 440) * 100}%`,
                            width: `${(36 / 260) * 100}%`,
                            height: `${(378 / 440) * 100}%`,
                            fontSize: `${(17 / 1080) * 100}cqw`,
                            lineHeight: `${(42 / 1080) * 100}cqw`,
                            color: featuringBackgroundTones.accent,
                          }}
                        >
                          {'FEATURING'.split('').map((letter, index) => (
                            <span key={`${letter}-${index}`}>{letter}</span>
                          ))}
                        </div>
                        <span
                          aria-hidden="true"
                          className="absolute whitespace-nowrap font-mono text-[var(--text-muted)]"
                          style={{
                            left: `${(66 / 260) * 100}%`,
                            top: `${(405 / 440) * 100}%`,
                            fontSize: `${(10 / 1080) * 100}cqw`,
                            color: featuringBackgroundTones.muted,
                          }}
                        >
                          ARCHIVE PROFILE
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="Hide Featuring rail"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={() => updateActiveSlide({ featuringRailVisible: false })}
                        className="absolute z-20 px-1 py-0.5 border border-white/50 bg-black/80 font-mono text-[8px] uppercase text-white pointer-events-auto"
                        style={artboardBox(
                          stageRailPosition.x + 58,
                          stageRailPosition.y - 42,
                          90,
                          26,
                        )}
                      >
                        Hide rail
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      aria-label="Show Featuring rail"
                      onClick={() => updateActiveSlide({ featuringRailVisible: true })}
                      className="absolute z-20 px-1.5 py-1 border border-white/50 bg-black/85 font-mono text-[9px] uppercase text-white pointer-events-auto cursor-pointer"
                      style={artboardBox(760, 150, 170, 30)}
                    >
                      Show Featuring rail
                    </button>
                  )}

                  <div
                    aria-hidden="true"
                    className="absolute pointer-events-auto"
                    style={artboardBox(444, 1144, 560, 700)}
                  />
                  {renderFeaturedInlineEditor(
                    'featuredCommunityLabel',
                    'Card label',
                    featuredCardValues.community,
                    468,
                    1161,
                    190,
                    26,
                    11,
                    { color: currentThemePalette.textMuted, uppercase: true },
                  )}
                  {renderFeaturedInlineEditor(
                    'featuredPublicationLabel',
                    'Publication',
                    featuredCardValues.publication,
                    668,
                    1161,
                    312,
                    26,
                    10,
                    {
                      color: currentThemePalette.accentText,
                      textAlign: 'right',
                      uppercase: true,
                    },
                  )}
                  {renderFeaturedInlineEditor(
                    'featuredName',
                    'Display name',
                    featuredCardValues.name || 'Choose a database profile',
                    468,
                    1494,
                    512,
                    46,
                    featuredCardValues.name.length > 24 ? 25 : 31,
                    {
                      fontFamily: 'var(--font-serif)',
                      textAlign: 'center',
                      multiline: true,
                    },
                  )}
                  {renderFeaturedInlineEditor(
                    'featuredSubtitle',
                    'Subtitle',
                    featuredCardValues.subtitle || 'Select a profile to populate this Type Card.',
                    468,
                    1542,
                    512,
                    38,
                    13,
                    {
                      color: currentThemePalette.textSecondary,
                      fontFamily: 'var(--font-serif)',
                      textAlign: 'center',
                      multiline: true,
                    },
                  )}
                  {renderFeaturedInlineEditor(
                    'featuredCore',
                    'Core',
                    featuredCardValues.core || '—',
                    474,
                    1642,
                    152,
                    84,
                    19,
                    {
                      background: currentThemePalette.panelBg,
                      color: currentThemePalette.accentText,
                      fontFamily: 'var(--font-mono)',
                      multiline: true,
                    },
                  )}
                  {renderFeaturedInlineEditor(
                    'featuredTrifix',
                    'Trifix',
                    featuredCardValues.trifix || '—',
                    648,
                    1642,
                    152,
                    84,
                    18,
                    {
                      background: currentThemePalette.panelBg,
                      fontFamily: 'var(--font-mono)',
                      multiline: true,
                    },
                  )}
                  {renderFeaturedInlineEditor(
                    'featuredInstincts',
                    'Instincts',
                    featuredCardValues.instincts || '—',
                    822,
                    1642,
                    152,
                    84,
                    19,
                    {
                      background: currentThemePalette.panelBg,
                      fontFamily: 'var(--font-mono)',
                      multiline: true,
                    },
                  )}
                  {renderFeaturedInlineEditor(
                    'featuredFooterTags',
                    'Footer tags',
                    featuredCardValues.footerTags,
                    468,
                    1766,
                    512,
                    54,
                    12,
                    { color: currentThemePalette.accentText, multiline: true },
                  )}
                  <select
                    aria-label="Quick swap featured profile"
                    title="Quick swap featured profile"
                    value={activeSlide.featuredEntryId ?? ''}
                    onChange={(event) => applyFeaturedEntry(event.target.value)}
                    onPointerDown={(event) => event.stopPropagation()}
                    className="absolute z-20 h-[20px] px-1 border border-[var(--accent-border)] bg-[var(--bg-surface)] font-mono text-[8px] uppercase text-[var(--text-primary)] pointer-events-auto"
                    style={artboardBox(818, 1112, 186, 26)}
                  >
                    <option value="">Swap profile…</option>
                    {featuredMatches.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name} · {formatCoreWing(entry.core, entry.wing)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <p className="mt-3 text-[11px] font-mono text-[var(--text-muted)] text-center">
              {showSafeMargins
                ? 'Safe-margin guides shown in preview only and omitted from PNG and video exports.'
                : `${presetMeta.description} Exports at exact ${dims.width}x${dims.height} px.`}
            </p>
          </div>

          {/* Primary Export Bar */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                  Export
                </h2>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  PNG 2x · Story and deck output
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

            <div className="grid grid-cols-2 gap-2">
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
                disabled={exportBusy || !videoCodec.supported}
                onClick={() => void handleExportVideo('deck')}
                title={anySlideHasVideo ? 'Stitched deck video' : 'Deck video'}
                className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-bar)]/70 text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5" />
                Deck Video
              </button>
            </div>

            <details className="border border-[var(--border-line)] bg-[var(--bg-bar)]/45">
              <summary className="flex min-w-0 cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <span className="whitespace-nowrap">More export options</span>
                <span className="truncate text-[9px] text-[var(--text-muted)]">
                  All PNGs · Contact sheet · Slide video
                </span>
                <span aria-hidden="true" className="shrink-0 text-sm text-[var(--accent-text)]">
                  +
                </span>
              </summary>
              <div className="border-t border-[var(--border-line)] p-2.5 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={exportBusy}
                    onClick={() => void handleExportAllPngs()}
                    className="h-9 px-2 inline-flex items-center justify-center gap-1.5 text-[10px] font-mono uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    All PNGs ({deck.slides.length})
                  </button>
                  <button
                    type="button"
                    disabled={exportBusy}
                    onClick={() => void handleExportContactSheet()}
                    className="h-9 px-2 inline-flex items-center justify-center gap-1.5 text-[10px] font-mono uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Contact Sheet
                  </button>
                  <button
                    type="button"
                    disabled={exportBusy || !videoCodec.supported}
                    onClick={() => void handleExportVideo('slide')}
                    className="h-9 px-2 inline-flex items-center justify-center gap-1.5 text-[10px] font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-45 cursor-pointer whitespace-nowrap"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Slide Video
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-1 border-t border-[var(--border-line)] pt-2 font-mono text-[10px] text-[var(--text-muted)]">
                  <span>
                    Encoder:{' '}
                    <span className={videoCodec.supported ? 'text-[var(--accent-text)]' : 'text-[var(--danger-text)]'}>
                      {videoCodec.supported ? `Ready · ${videoCodec.label}` : 'Unavailable'}
                    </span>
                  </span>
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
            </details>
            {exportFallbackNotice && (
              <div className="border border-[var(--border-strong)] bg-[var(--bg-section)] px-3 py-2 text-[11px] text-[var(--text-secondary)] flex items-center justify-between gap-2">
                <span>{exportFallbackNotice}</span>
                <button
                  type="button"
                  onClick={() => setInspectorTab('voiceover')}
                  className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] underline cursor-pointer"
                >
                  Open Voiceover
                </button>
              </div>
            )}
            {lastVideoExportMode && error && !exportBusy && (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => void handleExportVideo(lastVideoExportMode)}
                  className="border border-[var(--accent)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] hover:bg-[var(--accent-soft)] cursor-pointer"
                >
                  Retry Video Export
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Tabbed Inspector */}
        {activeSlide && (
          <aside className="xl:sticky xl:top-4 border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
            {/* Inspector Tabs */}
            <div
              role="tablist"
              aria-label="Slide inspector tabs"
              style={{ gridTemplateColumns: `repeat(${inspectorTabs.length}, minmax(0, 1fr))` }}
              className="grid border-b border-[var(--border-line)] bg-[var(--bg-bar)]/75 divide-x divide-[var(--border-line)]"
            >
              {inspectorTabs.map((tab) => {
                const selected = inspectorTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    title={tab.label}
                    onClick={() => setInspectorTab(tab.id)}
                    className={`relative min-w-0 h-11 sm:h-10 px-1 sm:px-2 font-mono text-[9.5px] sm:text-[11px] uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap truncate ${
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

            {/* TAB 2: LIVE TEXT LAYERS */}
            {inspectorTab === 'text' && (
              <div className="p-4">
                <TextLayerInspector
                  slideWidth={dims.width}
                  slideHeight={dims.height}
                  slots={measuredTextSlots}
                  selectedKey={selectedTextKey}
                  onSelect={(slotKey) => {
                    setSelectedTextKey(slotKey);
                    setEditingTextKey(null);
                    setShowTextHandles(true);
                  }}
                  onAddCustomText={handleAddCustomText}
                  onDuplicateCustom={handleDuplicateCustomText}
                  onDeleteCustom={handleDeleteCustomText}
                  onChangeText={handleChangeTextContent}
                  onUpdateSlot={handleUpdateTextSlot}
                  onResetSlot={handleResetTextSlot}
                  onResetAllOverrides={handleResetAllTextOverrides}
                />
              </div>
            )}

            {/* TAB 1: SLIDE COPY */}
            {inspectorTab === 'copy' && (
              <div className="p-4 space-y-3.5">
                {/* Quick Populate */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowPopulate((prev) => !prev)}
                    aria-expanded={showPopulate}
                    className={`h-8 inline-flex items-center gap-2 rounded-full border px-3 font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                      showPopulate
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--accent-border)] bg-[var(--accent-soft)]/60 text-[var(--accent-text)] hover:bg-[var(--accent-soft)]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Quick Populate from Archive
                    <span className="text-[9px] opacity-75">{showPopulate ? 'Hide' : 'Open'}</span>
                  </button>

                  {showPopulate && (
                    <div className="border border-[var(--border-line)] bg-[var(--bg-bar)]/45 p-3 space-y-2.5">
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

                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pt-0.5">
                  <span className="min-w-0 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    {activeTemplateMeta?.name} Fields
                  </span>
                  <label className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                    <span>Hold</span>
                    <input
                      type="number"
                      aria-label="Slide duration in seconds"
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
                      className="w-16 min-w-0 h-7 px-1.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-center tabular-nums text-[var(--text-primary)]"
                    />
                    <span>s</span>
                  </label>
                </div>

                {activeSlide.template === 'welcome' ? (
                  <>
                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                        Top Banner Header
                      </span>
                      <input
                        type="text"
                        value={activeSlide.eyebrow}
                        placeholder="WELCOME TO"
                        onChange={(e) => updateActiveSlide({ eyebrow: e.target.value })}
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                        Bottom Banner Header
                      </span>
                      <input
                        type="text"
                        value={activeSlide.subtitle}
                        placeholder="THE COMPENDIUM"
                        onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Member Name (Card Display)
                      </span>
                      <input
                        type="text"
                        value={activeSlide.headline}
                        placeholder="Denny"
                        onChange={(e) =>
                          updateActiveSlide({
                            headline: e.target.value,
                            featuredName: e.target.value,
                          })
                        }
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-sm font-serif text-[var(--text-primary)]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Community Footer Callout
                      </span>
                      <input
                        type="text"
                        value={activeSlide.footer}
                        placeholder="enneagramcompendium.com"
                        onChange={(e) => updateActiveSlide({ footer: e.target.value })}
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs font-mono text-[var(--text-primary)]"
                      />
                    </label>
                  </>
                ) : (
                  <>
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
                  </>
                )}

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

                {(activeSlide.template === 'quote' || activeSlide.template === 'pull-quote') && (() => {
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
                            {activeSlide.template === 'pull-quote' ? 'Pull quote' : 'Quote / Thesis'}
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

                {activeSlide.template === 'field-note' && (
                  <div className="space-y-3 border-t border-[var(--border-line)] pt-2">
                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Essay Body (blank line splits into 2 columns)
                      </span>
                      <textarea
                        rows={5}
                        value={activeSlide.body}
                        onChange={(e) => updateActiveSlide({ body: e.target.value })}
                        className="w-full p-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)] leading-relaxed"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                        Margin Note
                      </span>
                      <input
                        type="text"
                        value={activeSlide.marginNote ?? ''}
                        onChange={(e) => updateActiveSlide({ marginNote: e.target.value })}
                        placeholder="Short archival takeaway..."
                        className="w-full h-8 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                    </label>
                  </div>
                )}

                {activeSlide.template === 'index-checklist' && (
                  <div className="space-y-2.5 border-t border-[var(--border-line)] pt-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Indexed Rows (01-04)
                    </span>
                    {(activeSlide.indexItems ?? []).slice(0, 4).map((row, idx) => (
                      <div key={idx} className="space-y-1 border border-[var(--border-line)] bg-[var(--bg-section)] p-2">
                        <div className="font-mono text-[10px] text-[var(--accent-text)]">
                          ROW {String(idx + 1).padStart(2, '0')}
                        </div>
                        <input
                          type="text"
                          value={row.heading}
                          placeholder={`Heading ${idx + 1}`}
                          onChange={(e) => {
                            const next = [...(activeSlide.indexItems ?? [])];
                            next[idx] = { ...row, heading: e.target.value };
                            updateActiveSlide({ indexItems: next });
                          }}
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs font-serif text-[var(--text-primary)]"
                        />
                        <input
                          type="text"
                          value={row.detail}
                          placeholder="Concise definition"
                          onChange={(e) => {
                            const next = [...(activeSlide.indexItems ?? [])];
                            next[idx] = { ...row, detail: e.target.value };
                            updateActiveSlide({ indexItems: next });
                          }}
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-secondary)]"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {activeSlide.template === 'triad-matrix' && (
                  <div className="space-y-2.5 border-t border-[var(--border-line)] pt-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Triad / Axis Cards (3)
                    </span>
                    {(activeSlide.triadItems ?? []).slice(0, 3).map((item, idx) => (
                      <div key={idx} className="space-y-1 border border-[var(--border-line)] bg-[var(--bg-section)] p-2">
                        <input
                          type="text"
                          value={item.label}
                          placeholder={`Axis ${idx + 1}`}
                          onChange={(e) => {
                            const next = [...(activeSlide.triadItems ?? [])];
                            next[idx] = { ...item, label: e.target.value };
                            updateActiveSlide({ triadItems: next });
                          }}
                          className="w-full h-7 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] font-mono text-[10px] uppercase text-[var(--accent-text)]"
                        />
                        <input
                          type="text"
                          value={item.title}
                          placeholder="Title"
                          onChange={(e) => {
                            const next = [...(activeSlide.triadItems ?? [])];
                            next[idx] = { ...item, title: e.target.value };
                            updateActiveSlide({ triadItems: next });
                          }}
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs font-serif text-[var(--text-primary)]"
                        />
                        <input
                          type="text"
                          value={item.detail}
                          placeholder="Brief structural breakdown"
                          onChange={(e) => {
                            const next = [...(activeSlide.triadItems ?? [])];
                            next[idx] = { ...item, detail: e.target.value };
                            updateActiveSlide({ triadItems: next });
                          }}
                          className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-secondary)]"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {activeSlide.template === 'before-after' && (
                  <div className="pt-2 border-t border-[var(--border-line)] space-y-3">
                    <div className="space-y-1.5">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Defense / Before Panel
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
                        placeholder="Description"
                        value={activeSlide.leftBody}
                        onChange={(e) => updateActiveSlide({ leftBody: e.target.value })}
                        className="w-full p-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                        Restoration / After Panel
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
                        placeholder="Description"
                        value={activeSlide.rightBody}
                        onChange={(e) => updateActiveSlide({ rightBody: e.target.value })}
                        className="w-full p-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                )}

                {activeSlide.template === 'portrait-frame' && (
                  <label className="block space-y-1 border-t border-[var(--border-line)] pt-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Plate Caption
                    </span>
                    <input
                      type="text"
                      value={activeSlide.mediaCaption ?? ''}
                      onChange={(e) => updateActiveSlide({ mediaCaption: e.target.value })}
                      placeholder="Plate I · Archival study caption..."
                      className="w-full h-8 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                    />
                  </label>
                )}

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

                <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[var(--border-line)]">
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
                      title={activeSlide.footer}
                      className="w-full min-w-0 h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB: TEMPLATE & MEDIA */}
            {inspectorTab === 'template' && (
              <div className="p-4 space-y-4">
                {/* Reusable Cloud Templates Strip */}
                <div className="border border-[var(--border-line)] bg-[var(--bg-bar)]/45 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                      Saved Reusable Templates ({cloudTemplates.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCloudPanelTab('templates');
                        setCloudPanelOpen(true);
                      }}
                      className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--accent-text)] underline cursor-pointer"
                    >
                      Manage
                    </button>
                  </div>
                  {cloudTemplates.length === 0 ? (
                    <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                      Save any customized slide layout (including live text positions &amp; styling) to reuse across decks.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-0.5">
                      {cloudTemplates.slice(0, 6).map((tpl) => (
                        <div
                          key={tpl.id}
                          className="flex items-center justify-between gap-2 border border-[var(--border-line)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-serif font-medium text-[var(--text-primary)] truncate">
                              {tpl.name}
                            </p>
                            <p className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                              {CAROUSEL_TEMPLATES.find((c) => c.id === tpl.category)?.shortName ?? tpl.category}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCloudInsertTemplate(tpl)}
                              className="h-6 px-2 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-mono text-[9px] uppercase tracking-wider cursor-pointer"
                            >
                              Insert
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCloudReplaceWithTemplate(tpl)}
                              className="h-6 px-1.5 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--accent)] font-mono text-[9px] uppercase tracking-wider cursor-pointer"
                            >
                              Apply
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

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
                          onClick={() => {
                            if (!activeSlide) return;
                            const nextSlide = switchSlideTemplateNonDestructive(activeSlide, tpl.id);
                            updateActiveSlide(nextSlide);
                          }}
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

                {(activeSlide.template === 'featuring' || activeSlide.template === 'welcome') && (
                  <div className="pt-3 border-t border-[var(--border-line)] space-y-3">
                    <section className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="featuring-background-color"
                          className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]"
                        >
                          Story Background
                        </label>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Surround
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          id="featuring-background-color"
                          type="color"
                          aria-label="Featuring story background color"
                          value={featuringBackgroundColor}
                          onChange={(event) =>
                            updateActiveSlide({ featuringBackgroundColor: event.target.value })
                          }
                          className="h-8 w-11 cursor-pointer border border-[var(--border-line)] bg-[var(--bg-input)] p-1"
                        />
                        <div role="group" aria-label="Featuring background presets" className="flex items-center gap-1.5">
                          {FEATURING_BACKGROUND_SWATCHES.map((swatch) => {
                            const selected =
                              featuringBackgroundColor.toUpperCase() === swatch.color;
                            return (
                              <button
                                key={swatch.name}
                                type="button"
                                aria-label={`${swatch.name} background`}
                                aria-pressed={selected}
                                title={`${swatch.name} · ${swatch.color}`}
                                onClick={() =>
                                  updateActiveSlide({
                                    featuringBackgroundColor: swatch.color,
                                  })
                                }
                                className={`h-6 w-6 border cursor-pointer ${
                                  selected
                                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-surface)]'
                                    : 'border-[var(--border-strong)] hover:scale-105'
                                }`}
                                style={{ backgroundColor: swatch.color }}
                              >
                                <span className="sr-only">{swatch.name}</span>
                              </button>
                            );
                          })}
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                          {featuringBackgroundColor}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Change the frame behind the art and Type Card; black is the default.
                      </p>
                    </section>

                    <div className="space-y-2">
                      <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                        Database / Type Card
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
                        onChange={(event) => applyFeaturedEntry(event.target.value)}
                        className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      >
                        <option value="">No database profile selected</option>
                        {featuredMatches.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {[
                              entry.name,
                              formatCoreWing(entry.core, entry.wing),
                              formatTrifix(entry.trifix, entry.trifixWings),
                              entry.instincts,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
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
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveSlide({
                                featuredPortraitUrl: '/assets/aistudio/denny-portrait.png',
                                featuredName: activeSlide.template === 'welcome' && activeSlide.featuredName === 'Daniel' ? 'Denny' : (activeSlide.featuredName || 'Denny'),
                                headline: activeSlide.template === 'welcome' && activeSlide.headline === 'Daniel' ? 'Denny' : (activeSlide.headline || 'Denny'),
                              })
                            }
                            className="px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-input)] font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
                          >
                            Denny
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveSlide({
                                featuredPortraitUrl: '/assets/aistudio/daniel-portrait.png',
                                featuredName: activeSlide.template === 'welcome' && activeSlide.featuredName === 'Denny' ? 'Daniel' : (activeSlide.featuredName || 'Daniel'),
                                headline: activeSlide.template === 'welcome' && activeSlide.headline === 'Denny' ? 'Daniel' : (activeSlide.headline || 'Daniel'),
                              })
                            }
                            className="px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-input)] font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] cursor-pointer"
                          >
                            Daniel
                          </button>
                          {activeSlide.featuredPortraitUrl && activeFeaturedEntry && (
                            <button
                              type="button"
                              onClick={() => updateActiveSlide({ featuredPortraitUrl: '' })}
                              className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                            >
                              Database
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        id="featured-portrait-url"
                        type="url"
                        value={activeSlide.featuredPortraitUrl ?? ''}
                        onChange={(event) =>
                          updateActiveSlide({ featuredPortraitUrl: event.target.value })
                        }
                        placeholder={activeFeaturedEntry?.imageUrl || '/assets/aistudio/denny-portrait.png'}
                        className="w-full h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                      />
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Database portraits and local assets are loaded for canvas rendering and exports.
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[var(--border-line)] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                          {activeSlide.template === 'welcome'
                            ? 'Portrait Fit & Crop (Inside Card)'
                            : 'Uploaded Art Crop'}
                        </h3>
                        {activeSlide.template === 'welcome' && (
                          <button
                            type="button"
                            onClick={() => {
                              cropDraftRef.current = {
                                panX: 0,
                                panY: 0,
                                zoom: 1,
                                fit: 'cover',
                              };
                              updateActiveSlide({
                                mediaFitMode: 'cover',
                                mediaPanX: 0,
                                mediaPanY: 0,
                                mediaZoom: 1,
                              });
                            }}
                            className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                          >
                            Reset crop
                          </button>
                        )}
                      </div>
                      {activeSlide.template === 'welcome' && (
                        <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                          Adjusts only the portrait inside the member card frame without shifting the card itself.
                        </p>
                      )}
                      {activeSlide.template === 'featuring' && (
                        <label className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activeSlide.featuringRailVisible !== false}
                            onChange={(event) =>
                              updateActiveSlide({ featuringRailVisible: event.target.checked })
                            }
                            className="accent-[var(--accent)]"
                          />
                          Show vertical Featuring rail
                        </label>
                      )}
                      {activeSlide.template === 'welcome' && (
                        <label className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(deck.sepiaTone)}
                            onChange={(event) =>
                              setDeck((prev) => ({ ...prev, sepiaTone: event.target.checked }))
                            }
                            className="accent-[var(--accent)]"
                          />
                          Sepia tone portrait (deck-wide)
                        </label>
                      )}
                      <label className="grid grid-cols-[92px_1fr] items-center gap-2">
                        <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                          Media fit
                        </span>
                        <select
                          aria-label={
                            activeSlide.template === 'welcome'
                              ? 'Portrait fit mode'
                              : 'Featured media fit mode'
                          }
                          value={activeSlide.mediaFitMode ?? 'cover'}
                          onChange={(event) => {
                            const fit = event.target.value as FeaturedFitMode;
                            cropDraftRef.current = {
                              ...cropDraftRef.current,
                              panX: 0,
                              panY: 0,
                              zoom: 1,
                              fit,
                            };
                            updateActiveSlide({
                              mediaFitMode: fit,
                              mediaPanX: 0,
                              mediaPanY: 0,
                              mediaZoom: 1,
                            });
                          }}
                          className="h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                        >
                          <option value="cover">Fill plate (Cover)</option>
                          <option value="contain">Fit inside (Contain)</option>
                          <option value="fill">Stretch (Fill)</option>
                          <option value="crop">Crop / Pan</option>
                        </select>
                      </label>
                      {([
                        ['mediaPanX', 'Horizontal pan', -1, 1, 0],
                        ['mediaPanY', 'Vertical pan', -1, 1, 0],
                        ['mediaZoom', 'Zoom', 1, 3, 1],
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
                            <option value="hourglass">Enneagram Symbol</option>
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
                      Off by default. Toggle on to place the interactive 3D Enneagram symbol and exhibition stage into Cover Dispatch, Single Record, or Closing Card exports.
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
                    <>
                      <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                        {activeMedia.kind === 'video' ? 'Video: ' : 'Image: '}
                        {activeMedia.fileName}
                      </p>
                      <MediaLayerInspector
                        slideWidth={dims.width}
                        slideHeight={dims.height}
                        transform={activeSlide.mediaTransform ?? null}
                        defaultTransform={defaultMediaTransform}
                        fitMode={activeSlide.mediaFitMode ?? 'cover'}
                        panX={activeSlide.mediaPanX ?? 0}
                        panY={activeSlide.mediaPanY ?? 0}
                        zoom={activeSlide.mediaZoom ?? 1}
                        mediaKind={activeMedia.kind}
                        onChangeTransform={(next) => updateActiveSlide({ mediaTransform: next })}
                        onResetTransform={() => updateActiveSlide({ mediaTransform: undefined })}
                        onChangeFitMode={(mode) => {
                          cropDraftRef.current = {
                            panX: 0,
                            panY: 0,
                            zoom: 1,
                            fit: mode,
                          };
                          updateActiveSlide({
                            mediaFitMode: mode,
                            mediaPanX: mode === 'crop' ? activeSlide.mediaPanX ?? 0 : 0,
                            mediaPanY: mode === 'crop' ? activeSlide.mediaPanY ?? 0 : 0,
                            mediaZoom: mode === 'crop' ? activeSlide.mediaZoom ?? 1 : 1,
                          });
                        }}
                        onChangeCrop={(crop) => {
                          cropDraftRef.current = {
                            ...cropDraftRef.current,
                            panX: crop.panX,
                            panY: crop.panY,
                            zoom: crop.zoom,
                          };
                          updateActiveSlide({
                            mediaPanX: crop.panX,
                            mediaPanY: crop.panY,
                            mediaZoom: crop.zoom,
                          });
                        }}
                        onResetCrop={() => {
                          cropDraftRef.current = {
                            ...cropDraftRef.current,
                            panX: 0,
                            panY: 0,
                            zoom: 1,
                          };
                          updateActiveSlide({
                            mediaPanX: 0,
                            mediaPanY: 0,
                            mediaZoom: 1,
                          });
                        }}
                      />
                    </>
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

                <EffectsControlPanel
                  effects={deck.effects ?? DEFAULT_CAROUSEL_EFFECTS}
                  onChange={handleUpdateEffects}
                />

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
                    Text, preset, and slide order auto-save in your browser and can be exported as lightweight JSON. Uploaded media and voiceovers stay strictly in browser memory.
                  </p>
                </div>
              </div>
            )}

            {/* TAB: VOICEOVER */}
            {inspectorTab === 'voiceover' && (
              <div className="p-4">
                <VoiceoverInspectorTab
                  slide={activeSlide}
                  slideIndex={activeIndex}
                  allSlides={deck.slides}
                  voiceover={voiceoverMapRef.current.get(activeSlide.id)}
                  voiceoverMap={voiceoverMapRef.current}
                  syncDeckToAudio={Boolean(deck.syncDeckToAudio)}
                  onToggleSyncDeckToAudio={(val) =>
                    setDeck((prev) => ({ ...prev, syncDeckToAudio: val }))
                  }
                  onUpdateSlide={(patch) => updateActiveSlide(patch)}
                  onSaveVoiceover={handleSaveVoiceover}
                  onUpdateVoiceover={handleUpdateVoiceover}
                  onDeleteVoiceover={handleDeleteVoiceover}
                  deckFilenameBase={getExportFilenameBase(deck.preset, undefined, deck.deckTitle)}
                />
              </div>
            )}
          </aside>
        )}
      </div>

      <StudioCloudPanel
        open={cloudPanelOpen}
        initialTab={cloudPanelTab}
        activeDeck={deck}
        activeSlide={activeSlide}
        activeCloudDeckId={activeCloudDeckId}
        activeCloudDeckTitle={activeCloudDeckTitle}
        decks={cloudDecks}
        templates={cloudTemplates}
        loading={cloudLoadingDecks || cloudLoadingTemplates}
        busy={cloudBusy}
        error={cloudError}
        onClose={() => setCloudPanelOpen(false)}
        onSaveDeck={handleCloudSaveDeck}
        onLoadDeck={handleCloudLoadDeck}
        onDuplicateDeck={handleCloudDuplicateDeck}
        onDeleteDeck={handleCloudDeleteDeck}
        onSaveTemplate={handleCloudSaveTemplate}
        onInsertTemplate={handleCloudInsertTemplate}
        onReplaceWithTemplate={handleCloudReplaceWithTemplate}
        onDeleteTemplate={handleCloudDeleteTemplate}
      />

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
