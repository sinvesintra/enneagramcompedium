import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import type { CoreType } from '../types/enneagram';
import { DimensionStage, detectDimensionWebGL } from '../exhibition3d/DimensionStage';
import {
  DIMENSION_PALETTES,
  DIMENSION_TRIAD_MODES,
  DIMENSION_TYPE_INFO,
  type DimensionSubgroupSelection,
  type DimensionTriadMode,
  getDimensionTriadModeSpec,
} from '../exhibition3d/dimensionGeometry';
import type { ExhibitionFocusId, ExhibitionThemeMode } from '../exhibition3d/geometry3d';
import { Exhibition2DFallback } from './Exhibition2DFallback';

export interface DimensionExhibitionProps {
  theme?: ExhibitionThemeMode;
  focus?: ExhibitionFocusId;
  onSelectCore?: (core: CoreType | null) => void;
  heightClassName?: string;
}

const CORE_TYPE_SET = new Set<string>(['1', '2', '3', '4', '5', '6', '7', '8', '9']);

function readDomTheme(): ExhibitionThemeMode {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.classList.contains('dark')) return 'dark';
  if (root.classList.contains('sepia') || root.dataset.theme === 'sepia') return 'sepia';
  return 'light';
}

export function DimensionExhibition({
  theme,
  focus,
  onSelectCore,
  heightClassName = 'h-[440px] sm:h-[520px] lg:h-[600px]',
}: DimensionExhibitionProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<DimensionStage | null>(null);
  const onSelectCoreRef = useRef(onSelectCore);
  onSelectCoreRef.current = onSelectCore;

  const [resolvedTheme, setResolvedTheme] = useState<ExhibitionThemeMode>(
    () => theme ?? readDomTheme(),
  );
  const [morphPercent, setMorphPercent] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [triadMode, setTriadMode] = useState<DimensionTriadMode>('off');
  const [subgroup, setSubgroup] = useState<DimensionSubgroupSelection>('all');
  const [selectedNode, setSelectedNode] = useState<CoreType | null>(() =>
    focus && CORE_TYPE_SET.has(focus) ? (focus as CoreType) : null,
  );
  const [hoveredNode, setHoveredNode] = useState<CoreType | null>(null);
  const [fallbackReason, setFallbackReason] = useState<'unsupported' | 'context-lost' | null>(() =>
    detectDimensionWebGL().supported ? null : 'unsupported',
  );
  const [retryKey, setRetryKey] = useState(0);

  const palette = DIMENSION_PALETTES[resolvedTheme];
  const activeTriadSpec = getDimensionTriadModeSpec(triadMode);
  const selectedInfo = selectedNode ? DIMENSION_TYPE_INFO[selectedNode] : null;

  // Track app theme changes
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
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, [theme]);

  // Mount pure Three.js DimensionStage once per WebGL lifecycle
  useEffect(() => {
    if (fallbackReason !== null) return;
    const container = mountRef.current;
    if (!container) return;

    let stage: DimensionStage | null = null;
    try {
      stage = new DimensionStage({
        container,
        theme: resolvedTheme,
        initialMorph: morphPercent / 100,
        initialPlaying: isPlaying,
        initialTriadMode: triadMode,
        initialSubgroup: subgroup,
        initialSelectedNode: selectedNode,
        onSelectNode: (core) => {
          setSelectedNode(core);
          onSelectCoreRef.current?.(core);
        },
        onHoverNode: (core) => {
          setHoveredNode(core);
        },
        onMorphPercentChange: (pct) => {
          setMorphPercent(pct);
        },
        onContextLost: () => {
          setFallbackReason('context-lost');
        },
      });
      stageRef.current = stage;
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

  // Push decoupled state updates directly to the stage (zero canvas teardown)
  useEffect(() => {
    stageRef.current?.setTheme(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    stageRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    stageRef.current?.setTriadMode(triadMode, subgroup);
  }, [triadMode, subgroup]);

  useEffect(() => {
    stageRef.current?.setSelectedNode(selectedNode);
  }, [selectedNode]);

  function handleScrubMorph(nextPct: number) {
    const clamped = Math.max(0, Math.min(100, nextPct));
    if (isPlaying) {
      setIsPlaying(false);
    }
    setMorphPercent(clamped);
    stageRef.current?.setMorphImmediate(clamped / 100);
  }

  function handleTogglePlay() {
    setIsPlaying((prev) => !prev);
  }

  function handleSelectTriadMode(mode: DimensionTriadMode) {
    setTriadMode(mode);
    setSubgroup('all');
  }

  function handleResetView() {
    setSelectedNode(null);
    onSelectCoreRef.current?.(null);
    stageRef.current?.resetView();
  }

  if (fallbackReason !== null) {
    return (
      <Exhibition2DFallback
        focus={selectedNode ?? focus ?? 'hourglass'}
        onSelectFocus={(next) => {
          if (CORE_TYPE_SET.has(next)) {
            setSelectedNode(next as CoreType);
            onSelectCoreRef.current?.(next as CoreType);
          }
        }}
        triadGrouping={triadMode}
        triadSubgroup={subgroup}
        onTriadGroupingChange={(next) => {
          setTriadMode(next as DimensionTriadMode);
          setSubgroup('all');
        }}
        onTriadSubgroupChange={setSubgroup}
        theme={resolvedTheme}
        reason={fallbackReason}
        onRetryWebGL={() => {
          setFallbackReason(detectDimensionWebGL().supported ? null : 'unsupported');
          setRetryKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_316px] xl:grid-cols-[minmax(0,1fr)_336px] gap-4 sm:gap-5 items-stretch min-w-0"
      aria-label="Dimension interactive 3D exhibition"
    >
      {/* Left Main 3D Viewport */}
      <div
        className={`relative w-full min-w-0 overflow-hidden ${heightClassName}`}
        style={{
          backgroundColor: palette.canvasBg,
          border: `1px solid ${palette.borderLine}`,
        }}
      >
        {/* Isolated WebGL Mount Container */}
        <div
          ref={mountRef}
          className="w-full h-full"
          aria-label="Interactive 3D Diamond to Enneagram model"
        />

        {/* Top-Left Title Badge */}
        <div
          className="pointer-events-none absolute top-4 left-4 px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.14em]"
          style={{
            backgroundColor: palette.canvasBg,
            color: palette.ink,
            border: `1px solid ${palette.borderStrong}`,
          }}
        >
          EXHIBITION · DIMENSION
        </div>

        {/* Top-Right Hover Readout */}
        {hoveredNode && (
          <div
            className="pointer-events-none absolute top-4 right-4 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em]"
            style={{
              backgroundColor: palette.panelBg,
              color: palette.accentNavy,
              border: `1px solid ${palette.borderStrong}`,
            }}
          >
            POINT {hoveredNode} · CLICK TO {selectedNode === hoveredNode ? 'COLLAPSE' : 'EXTEND'}
          </div>
        )}

        {/* Bottom-Right Subtle Footer Hint */}
        <div
          className="pointer-events-none absolute bottom-3.5 right-4 left-4 text-right font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.1em]"
          style={{ color: palette.muted }}
        >
          DRAG TO ORBIT · SCROLL TO ZOOM · HOVER OR CLICK NUMBERED NODES
        </div>
      </div>

      {/* Right Control Sidebar */}
      <aside
        className="flex flex-col justify-between p-5 sm:p-6 min-w-0"
        style={{
          backgroundColor: palette.panelBg,
          border: `1px solid ${palette.borderLine}`,
          color: palette.ink,
        }}
      >
        <div className="space-y-5 min-w-0">
          {/* Header */}
          <div className="space-y-2">
            <p
              className="font-mono text-[11px] uppercase tracking-[0.12em]"
              style={{ color: palette.muted }}
            >
              EXHIBITION CONTROLS
            </p>
            <h2
              className="font-serif text-[32px] leading-none font-normal tracking-[-0.01em]"
              style={{ color: palette.ink }}
            >
              Dimension
            </h2>
            <p
              className="font-serif text-[14px] leading-snug pt-0.5"
              style={{ color: palette.muted }}
            >
              Nine-point diamond geometry morphing continuously into the enneagram; click numbered
              vertices to extend.
            </p>
          </div>

          <hr style={{ borderColor: palette.borderLine }} />

          {/* Auto-Play / Pause Button */}
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-pressed={isPlaying}
            className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer"
            style={{
              backgroundColor: isPlaying ? palette.accentNavy : palette.surfaceBg,
              color: isPlaying ? palette.panelBg : palette.ink,
              border: `1px solid ${isPlaying ? palette.accentNavy : palette.borderStrong}`,
            }}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 shrink-0" />
                PAUSE MOTION
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 shrink-0" />
                RESUME MOTION
              </>
            )}
          </button>

          <hr style={{ borderColor: palette.borderLine }} />

          {/* Morph Slider */}
          <div className="space-y-2.5">
            <div
              className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.09em]"
              style={{ color: palette.muted }}
            >
              <span>DIAMOND</span>
              <span className="tabular-nums font-medium" style={{ color: palette.ink }}>
                {morphPercent}%
              </span>
              <span>ENNEAGRAM</span>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={morphPercent}
              onChange={(e) => handleScrubMorph(Number(e.currentTarget.value))}
              aria-label="Morph from Diamond to Enneagram"
              className="w-full h-1.5 cursor-pointer appearance-none rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--dim-accent)] [&::-webkit-slider-thumb]:border-0 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[var(--dim-accent)] [&::-moz-range-thumb]:border-0"
              style={
                {
                  '--dim-accent': palette.accentNavy,
                  background: `linear-gradient(to right, ${palette.accentNavy} 0%, ${palette.accentNavy} ${morphPercent}%, ${palette.borderLine} ${morphPercent}%, ${palette.borderLine} 100%)`,
                  accentColor: palette.accentNavy,
                } as CSSProperties
              }
            />

            <p className="font-serif text-[13px] leading-snug" style={{ color: palette.muted }}>
              Click any numbered vertex node in the viewport to extend or inspect its axis.
            </p>
          </div>

          <hr style={{ borderColor: palette.borderLine }} />

          {/* Triad Groupings 2-Column Grid */}
          <div className="space-y-3">
            <p
              className="font-mono text-[11px] uppercase tracking-[0.12em]"
              style={{ color: palette.muted }}
            >
              TRIAD GROUPINGS
            </p>

            <div className="grid grid-cols-2 gap-2">
              {DIMENSION_TRIAD_MODES.map((mode) => {
                const active = triadMode === mode.id;
                const isLong = mode.id === 'centers-of-intelligence';
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectTriadMode(mode.id)}
                    className={`min-h-[38px] px-2.5 py-2 text-left font-mono text-[11px] uppercase tracking-[0.06em] leading-tight transition-colors cursor-pointer ${
                      isLong ? 'col-span-2 sm:col-span-1' : ''
                    }`}
                    style={{
                      backgroundColor: active ? palette.surfaceBg : palette.panelBg,
                      color: active ? palette.ink : palette.muted,
                      border: `${active ? '1.5px' : '1px'} solid ${
                        active ? palette.accentNavy : palette.borderLine
                      }`,
                    }}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            {/* Active Triad Color Legend & Subgroup Filter */}
            {triadMode !== 'off' && activeTriadSpec.groups.length > 0 && (
              <div
                className="pt-2.5 space-y-1.5"
                style={{ borderTop: `1px solid ${palette.borderLine}` }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-[10px] uppercase tracking-[0.08em]"
                    style={{ color: palette.muted }}
                  >
                    Filter Triad
                  </span>
                  {subgroup !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSubgroup('all')}
                      className="font-mono text-[10px] uppercase tracking-[0.08em] underline cursor-pointer"
                      style={{ color: palette.accentNavy }}
                    >
                      Show All
                    </button>
                  )}
                </div>
                {activeTriadSpec.groups.map((group, idx) => {
                  const color = palette.triadColors[group.colorKey];
                  const active = subgroup === idx;
                  const dimmed = subgroup !== 'all' && !active;
                  return (
                    <button
                      key={group.label}
                      type="button"
                      onClick={() => setSubgroup(active ? 'all' : idx)}
                      aria-pressed={active}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 text-left transition-opacity cursor-pointer"
                      style={{
                        opacity: dimmed ? 0.45 : 1,
                        backgroundColor: active ? palette.surfaceBg : 'transparent',
                        border: `1px solid ${active ? color : 'transparent'}`,
                      }}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span
                          className="font-serif text-[13px] truncate"
                          style={{ color: palette.ink }}
                        >
                          {group.label}
                        </span>
                      </span>
                      <span
                        className="font-mono text-[11px] tabular-nums shrink-0"
                        style={{ color }}
                      >
                        {group.types.join('-')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inline Inspected Node Detail */}
          {selectedInfo && (
            <div
              className="p-3.5 space-y-1.5"
              style={{
                backgroundColor: palette.surfaceBg,
                border: `1px solid ${palette.borderStrong}`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p
                    className="font-mono text-[10px] uppercase tracking-[0.1em]"
                    style={{ color: palette.accentNavy }}
                  >
                    Point {selectedInfo.type} · {selectedInfo.center} Center
                  </p>
                  <p className="font-serif text-base font-medium" style={{ color: palette.ink }}>
                    {selectedInfo.epithet}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNode(null);
                    onSelectCoreRef.current?.(null);
                  }}
                  aria-label="Collapse inspected point"
                  className="p-0.5 cursor-pointer"
                  style={{ color: palette.muted }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
                {selectedInfo.summary}
              </p>
              <p
                className="pt-1 font-mono text-[10px] uppercase tracking-[0.06em]"
                style={{ color: palette.ink }}
              >
                {selectedInfo.harmonic} · {selectedInfo.objectRelations} · {selectedInfo.hornevian}
              </p>
            </div>
          )}
        </div>

        {/* Reset View & Export Bar */}
        <div
          className="mt-5 pt-4 space-y-2.5"
          style={{ borderTop: `1px solid ${palette.borderLine}` }}
        >
          <button
            type="button"
            onClick={handleResetView}
            className="w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer"
            style={{
              backgroundColor: palette.panelBg,
              color: palette.ink,
              border: `1px solid ${palette.borderStrong}`,
            }}
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            RESET VIEW
          </button>

          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { ext: '.PNG', run: () => stageRef.current?.exportPNG() },
                { ext: '.GLB', run: () => stageRef.current?.exportGLB() },
                { ext: '.OBJ', run: () => stageRef.current?.exportOBJ() },
                { ext: '.STL', run: () => stageRef.current?.exportSTL() },
              ] as const
            ).map((item) => (
              <button
                key={item.ext}
                type="button"
                onClick={item.run}
                className="h-7 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors cursor-pointer"
                style={{
                  backgroundColor: palette.surfaceBg,
                  color: palette.muted,
                  border: `1px solid ${palette.borderLine}`,
                }}
              >
                {item.ext}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

export default DimensionExhibition;
