import {
  Compass,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import type { CoreType } from '../types/enneagram';
import {
  ModelStage,
  detectExhibitionWebGL,
} from '../exhibition3d/ModelStage';
import type {
  ExhibitionCameraPreset,
  ExhibitionFocusId,
  ExhibitionTriadSubgroupSelection,
  ExhibitionTriadGroupingId,
  ExhibitionThemeMode,
} from '../exhibition3d/geometry3d';
import {
  EXHIBITION_PALETTES,
  TRIAD_GROUPING_OPTIONS,
} from '../exhibition3d/geometry3d';
import { Exhibition2DFallback } from './Exhibition2DFallback';

export interface ModelViewerProps {
  focus: ExhibitionFocusId;
  onFocusChange: (focus: ExhibitionFocusId) => void;
  theme?: ExhibitionThemeMode;
  allowMediaTexture?: boolean;
  heightClassName?: string;
}

const FOCUS_OPTIONS: Array<{ id: ExhibitionFocusId; label: string }> = [
  { id: 'hourglass', label: 'Enneagram' },
  { id: 'triangle', label: '3-6-9' },
  { id: 'hexad', label: 'Hexad' },
  { id: 'gut', label: 'Gut' },
  { id: 'heart', label: 'Heart' },
  { id: 'head', label: 'Head' },
];

const CAMERA_OPTIONS: Array<{ id: ExhibitionCameraPreset; label: string }> = [
  { id: 'front', label: 'Front' },
  { id: 'three-quarter', label: '3/4' },
  { id: 'top', label: 'Plan' },
  { id: 'profile', label: 'Profile' },
];

function readDomTheme(): ExhibitionThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function ModelViewer({
  focus,
  onFocusChange,
  theme,
  allowMediaTexture = false,
  heightClassName = 'h-[380px] sm:h-[440px]',
}: ModelViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<ModelStage | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const ephemeralMediaRef = useRef<{ url: string; kind: 'image' | 'video'; name: string } | null>(
    null,
  );
  const focusChangeRef = useRef(onFocusChange);
  focusChangeRef.current = onFocusChange;

  const [resolvedTheme, setResolvedTheme] = useState<ExhibitionThemeMode>(
    () => theme ?? readDomTheme(),
  );
  const [triadGrouping, setTriadGrouping] =
    useState<ExhibitionTriadGroupingId>('off');
  const [triadSubgroup, setTriadSubgroup] =
    useState<ExhibitionTriadSubgroupSelection>('all');
  const selectedTriadGrouping = TRIAD_GROUPING_OPTIONS.find(
    (option) => option.id === triadGrouping,
  );
  const themePalette = EXHIBITION_PALETTES[resolvedTheme];
  const groupingColors = [
    themePalette.gutColor,
    themePalette.heartColor,
    themePalette.headColor,
  ].map((color) => `#${color.toString(16).padStart(6, '0')}`);
  const [cameraPreset, setCameraPreset] = useState<ExhibitionCameraPreset>('front');
  const [showGuides, setShowGuides] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [hoveredCore, setHoveredCore] = useState<CoreType | null>(null);
  const [fallbackReason, setFallbackReason] = useState<'unsupported' | 'context-lost' | null>(() =>
    detectExhibitionWebGL().supported ? null : 'unsupported',
  );
  const [retryKey, setRetryKey] = useState(0);
  const [mediaFileName, setMediaFileName] = useState<string | null>(null);

  // Sync theme with prop or root `.dark` class changes
  useEffect(() => {
    if (theme) {
      setResolvedTheme(theme);
      return;
    }
    setResolvedTheme(readDomTheme());
    const observer = new MutationObserver(() => {
      setResolvedTheme(readDomTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [theme]);

  // Mount & dispose isolated Three.js ModelStage instance
  useEffect(() => {
    if (fallbackReason !== null) return;
    const container = mountRef.current;
    if (!container) return;

    let stage: ModelStage | null = null;
    try {
      stage = new ModelStage({
        container,
        theme: resolvedTheme,
        focus,
        triadGrouping,
        triadSubgroup,
        cameraPreset,
        showGuides,
        autoRotate,
        interactive: true,
        onSelectCore: (core) => {
          focusChangeRef.current(core);
        },
        onHoverCore: (core) => {
          setHoveredCore(core);
        },
        onContextLost: () => {
          setFallbackReason('context-lost');
        },
      });
      stageRef.current = stage;

      // Re-attach current session-only media texture if present
      if (ephemeralMediaRef.current) {
        stage.setMediaTexture(
          ephemeralMediaRef.current.url,
          ephemeralMediaRef.current.kind,
        );
      }
    } catch {
      setFallbackReason('unsupported');
    }

    return () => {
      stageRef.current = null;
      stage?.dispose();
    };
    // Mount only once per WebGL lifecycle / retry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallbackReason, retryKey]);

  // Revoke ephemeral object URL if user exits ModelViewer cleanly
  useEffect(() => {
    return () => {
      if (ephemeralMediaRef.current) {
        try {
          URL.revokeObjectURL(ephemeralMediaRef.current.url);
        } catch {
          // Ignore revoke errors
        }
        ephemeralMediaRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    stageRef.current?.setTheme(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    stageRef.current?.setFocus(focus, true);
  }, [focus]);

  useEffect(() => {
    stageRef.current?.setTriadGrouping(triadGrouping, triadSubgroup);
  }, [triadGrouping, triadSubgroup]);

  useEffect(() => {
    stageRef.current?.setCameraPreset(cameraPreset, false);
  }, [cameraPreset]);

  useEffect(() => {
    stageRef.current?.setShowGuides(showGuides);
  }, [showGuides]);

  useEffect(() => {
    stageRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  function handleUploadMap(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const isImg = file.type.startsWith('image/');
    const isVid = file.type.startsWith('video/');
    if (!isImg && !isVid) return;

    if (ephemeralMediaRef.current) {
      try {
        URL.revokeObjectURL(ephemeralMediaRef.current.url);
      } catch {
        // Ignore revoke errors
      }
    }

    const url = URL.createObjectURL(file);
    const kind = isImg ? 'image' : 'video';
    ephemeralMediaRef.current = { url, kind, name: file.name };
    setMediaFileName(file.name);
    stageRef.current?.setMediaTexture(url, kind);
  }

  function handleClearMap() {
    if (ephemeralMediaRef.current) {
      try {
        URL.revokeObjectURL(ephemeralMediaRef.current.url);
      } catch {
        // Ignore revoke errors
      }
      ephemeralMediaRef.current = null;
    }
    setMediaFileName(null);
    stageRef.current?.setMediaTexture(null, null);
  }

  if (fallbackReason !== null) {
    return (
      <Exhibition2DFallback
        focus={focus}
        onSelectFocus={onFocusChange}
        triadGrouping={triadGrouping}
        triadSubgroup={triadSubgroup}
        onTriadGroupingChange={(grouping) => {
          setTriadGrouping(grouping);
          setTriadSubgroup('all');
        }}
        onTriadSubgroupChange={setTriadSubgroup}
        theme={resolvedTheme}
        reason={fallbackReason}
        onRetryWebGL={() => {
          setFallbackReason(
            detectExhibitionWebGL().supported ? null : 'unsupported',
          );
          setRetryKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)]">
      {/* Uncluttered Top Toolbar */}
      <div className="px-3.5 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] mr-1">
            Focus
          </span>
          {FOCUS_OPTIONS.map((opt) => {
            const active = focus === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onFocusChange(opt.id)}
                aria-pressed={active}
                className={`h-7 px-2 font-mono text-[11px] uppercase tracking-wider border cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
          <label className="ml-1 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Triad Groupings
            <select
              aria-label="Triad Groupings"
              value={triadGrouping}
              onChange={(event) => {
                const option = TRIAD_GROUPING_OPTIONS.find(
                  (item) => item.id === event.currentTarget.value,
                );
                if (option) {
                  setTriadGrouping(option.id);
                  setTriadSubgroup('all');
                }
              }}
              className="h-7 max-w-[190px] border border-[var(--border-line)] bg-[var(--bg-surface)] px-2 text-[var(--text-secondary)] cursor-pointer"
            >
              {TRIAD_GROUPING_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
            {CAMERA_OPTIONS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => setCameraPreset(cam.id)}
                className={`h-7 px-2 font-mono text-[11px] uppercase tracking-wider cursor-pointer ${
                  cameraPreset === cam.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowGuides((g) => !g)}
            aria-pressed={showGuides}
            title="Toggle structural guides"
            className={`h-7 px-2 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border cursor-pointer ${
              showGuides
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
            }`}
          >
            {showGuides ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            Guides
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((r) => !r)}
            aria-pressed={autoRotate}
            title={autoRotate ? 'Pause slow orbit' : 'Resume slow orbit'}
            className="h-7 px-2 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            Orbit
          </button>

          <button
            type="button"
            onClick={() => {
              setCameraPreset('three-quarter');
              stageRef.current?.resetCamera();
            }}
            title="Reset camera angle"
            className="h-7 w-7 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {selectedTriadGrouping && selectedTriadGrouping.groups.length > 0 && (
        <div
          className="px-3.5 py-2 border-b border-[var(--border-line)] bg-[var(--bg-section)] space-y-2"
        >
          <div
            role="group"
            aria-label={`${selectedTriadGrouping.label} subgroup selection`}
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Highlight
            </span>
            <button
              type="button"
              aria-pressed={triadSubgroup === 'all'}
              onClick={() => setTriadSubgroup('all')}
              className={`h-7 px-2 font-mono text-[10px] uppercase tracking-wider border cursor-pointer ${
                triadSubgroup === 'all'
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              All
            </button>
            {selectedTriadGrouping.groups.map((group, index) => {
              const active = triadSubgroup === index;
              return (
                <button
                  key={group.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTriadSubgroup(index)}
                  style={active ? { borderColor: groupingColors[index], color: groupingColors[index] } : undefined}
                  className="h-7 px-2 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
                >
                  {group.label}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={false}
              onClick={() => {
                setTriadGrouping('off');
                setTriadSubgroup('all');
              }}
              className="h-7 px-2 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Off
            </button>
          </div>
          <div
            role="group"
            aria-label={`${selectedTriadGrouping.label} triad legend`}
            className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--border-line)] pt-1.5"
          >
            {selectedTriadGrouping.groups.map((group, index) => (
              <span
                key={group.label}
                className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]"
                style={{
                  opacity:
                    triadSubgroup === 'all' || triadSubgroup === index ? 1 : 0.52,
                }}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: groupingColors[index] }}
                />
                {group.label} · {group.types.join(' ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Isolated WebGL Viewport Container (no overlapping side cards) */}
      <div className={`relative w-full overflow-hidden ${heightClassName}`}>
        <div
          ref={mountRef}
          className="w-full h-full"
          aria-label="Interactive 3D Enneagram symbol"
        />

        {hoveredCore && (
          <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[11px] uppercase tracking-wider text-[var(--text-primary)]">
            Point {hoveredCore} · Click to inspect
          </div>
        )}
      </div>

      {/* Compact Bottom Status & Core Point Selector Strip */}
      <div className="px-3.5 py-2.5 border-t border-[var(--border-line)] bg-[var(--bg-bar)]/55 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mr-1">
            <Compass className="w-3 h-3 text-[var(--accent-text)]" />
            Points
          </span>
          {(['1', '2', '3', '4', '5', '6', '7', '8', '9'] as CoreType[]).map((core) => {
            const active = focus === core;
            return (
              <button
                key={core}
                type="button"
                onClick={() => onFocusChange(core)}
                aria-pressed={active}
                className={`h-7 w-7 font-mono text-xs tabular-nums border cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {core}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowMediaTexture && (
            <>
              <input
                ref={mediaInputRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={handleUploadMap}
              />
              <button
                type="button"
                onClick={() => mediaInputRef.current?.click()}
                className="h-7 px-2 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                {mediaFileName ? 'Replace Map' : 'Stage Map'}
              </button>
              {mediaFileName && (
                <button
                  type="button"
                  onClick={handleClearMap}
                  title={`Remove ${mediaFileName}`}
                  className="h-7 px-2 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              )}
            </>
          )}
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Drag to orbit · Scroll to zoom · Click beacon
          </span>
        </div>
      </div>
    </div>
  );
}

export default ModelViewer;
