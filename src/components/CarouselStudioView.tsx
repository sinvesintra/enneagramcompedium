import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Film,
  GripVertical,
  Image as ImageIcon,
  Layers,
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
  exportDeckAsPngs,
  exportSlideAsPng,
  exportSlidesAsVideo,
  renderCarouselSlideToCanvas,
  waitForFonts,
} from '../lib/carouselRenderer';
import {
  CAROUSEL_PALETTES,
  CAROUSEL_TEMPLATES,
  FORMAT_PRESETS,
  type CarouselAspect,
  type CarouselDeckState,
  type CarouselSlideMeta,
  type CarouselTemplateId,
  type CarouselThemeId,
  type FormatPresetId,
  buildCarouselExportPayload,
  clearCarouselDeck,
  createSlideForTemplate,
  duplicateSlide,
  getDeckDimensions,
  getExportFilenameBase,
  getFormatPresetMeta,
  loadCarouselDeck,
  parseCarouselImportPayload,
  saveCarouselDeck,
} from '../lib/carouselStore';
import { loadLibraryV2State } from '../lib/libraryStore';
import { formatCoreWing, formatTrifix } from '../lib/validation';
import type { EnneagramEntry } from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialPageHeader } from './EditorialHeader';

interface CarouselStudioViewProps {
  entries: EnneagramEntry[];
  onBackToDesk?: () => void;
}

type PopulateSource = 'entry' | 'core' | 'wing' | 'instinct';
type InspectorTab = 'copy' | 'template' | 'framing';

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

  const [populateSource, setPopulateSource] = useState<PopulateSource>('entry');
  const [selectedPopulateId, setSelectedPopulateId] = useState<string>('');
  const [showPopulate, setShowPopulate] = useState(false);

  // Drag-and-drop slide reordering
  const [dragSlideId, setDragSlideId] = useState<string | null>(null);
  const [dragOverSlideId, setDragOverSlideId] = useState<string | null>(null);

  // Ephemeral media map held strictly in browser memory (never persisted or exported)
  const mediaMapRef = useRef<Map<string, EphemeralMediaAsset>>(new Map());
  const [mediaRevision, setMediaRevision] = useState(0);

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

  const activeIndex = useMemo(() => {
    const idx = deck.slides.findIndex((s) => s.id === activeSlideId);
    return idx >= 0 ? idx : 0;
  }, [deck.slides, activeSlideId]);

  const activeSlide = deck.slides[activeIndex] ?? deck.slides[0];
  const activeMedia = activeSlide ? mediaMapRef.current.get(activeSlide.id) : undefined;
  const activeTemplateMeta = CAROUSEL_TEMPLATES.find((t) => t.id === activeSlide?.template);

  // Persist lightweight metadata only (zero media/blob/base64).
  useEffect(() => {
    saveCarouselDeck(deck);
  }, [deck]);

  useEffect(() => {
    void waitForFonts().then(() => setFontsLoaded(true));
  }, []);

  // Revoke every ephemeral object URL when leaving Format Studio.
  useEffect(() => {
    const mapAtMount = mediaMapRef.current;
    return () => {
      exportAbortRef.current?.abort();
      mapAtMount.forEach((asset) => revokeAsset(asset));
      mapAtMount.clear();
    };
  }, []);

  // Ensure activeSlideId always points to a valid slide.
  useEffect(() => {
    if (!deck.slides.some((s) => s.id === activeSlideId) && deck.slides[0]) {
      setActiveSlideId(deck.slides[0].id);
    }
  }, [deck.slides, activeSlideId]);

  const renderCurrentFrame = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !activeSlide) return;
    renderCarouselSlideToCanvas(
      canvas,
      deck,
      activeIndex,
      mediaMapRef.current.get(activeSlide.id),
      { scale: 1, showSafeMargins },
    );
  }, [deck, activeIndex, activeSlide, showSafeMargins]);

  // Re-render live canvas whenever deck, slide, fonts, safe margins, or ephemeral media updates.
  useEffect(() => {
    renderCurrentFrame();
  }, [renderCurrentFrame, mediaRevision, fontsLoaded]);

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
      renderCurrentFrame();

      if (isPlayingPreview) {
        const elapsed = performance.now() - startTime;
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
  }, [activeIndex, activeSlide, deck.slides, isPlayingPreview, mediaRevision, renderCurrentFrame]);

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
      link.download = `${getExportFilenameBase(deck.preset)}-metadata-${new Date().toISOString().slice(0, 10)}.json`;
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
      const filename = await exportSlideAsPng(
        deck,
        activeIndex,
        mediaMapRef.current.get(activeSlide.id),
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
      await exportDeckAsPngs(
        deck,
        mediaMapRef.current,
        (current, total) => {
          setExportLabel(`Exporting PNG ${current} of ${total}...`);
          setExportPercent(Math.round((current / total) * 100));
        },
        controller.signal,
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
        ? getExportFilenameBase(deck.preset, activeIndex)
        : getExportFilenameBase(deck.preset);

    try {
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
        description="Compose Instagram carousels, YouTube Classic (4:3), Thumbnails, Shorts, and Chapter Slates. Uploaded media stays strictly in browser memory."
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
              onClick={() => handleAddSlide('single')}
              className="h-8 px-2.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Slide
            </button>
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
          {/* Stage Controls Bar: Presets + Paper Mode + Safe Margins */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-3 space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {FORMAT_PRESETS.map((preset) => {
                const active = deck.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setDeck((prev) => ({
                        ...prev,
                        preset: preset.id as FormatPresetId,
                      }))
                    }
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

                {/* Safe Margin Guide Toggle (Preview-only) */}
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
                  Safe Margins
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

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 pt-0.5">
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

                {activeSlide.template !== 'quote' && (
                  <label className="block space-y-1">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      {activeSlide.template === 'single' ? 'Name / Title' : 'Headline'}
                    </span>
                    <input
                      type="text"
                      value={activeSlide.headline}
                      onChange={(e) => updateActiveSlide({ headline: e.target.value })}
                      className="w-full h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-sm font-serif text-[var(--text-primary)]"
                    />
                  </label>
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

                {activeSlide.template === 'quote' && (
                  <>
                    <label className="block space-y-1">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        Quote / Thesis
                      </span>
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
                )}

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

                {/* Ephemeral Media Upload */}
                <div className="pt-3 border-t border-[var(--border-line)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      Session Media (In-Memory Only)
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
                    Session-only media: uploaded images and videos stay strictly in browser memory and are never saved to the database, localStorage, or JSON backups.
                  </div>

                  {!activeTemplateMeta?.supportsMedia && (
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
                    {activeMedia ? 'Replace Image / Video' : 'Upload Image / Video'}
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
