import React, { useState } from 'react';
import { AlignCenterHorizontal, Lock, Maximize2, RotateCcw, Unlock } from 'lucide-react';
import type { MediaFitMode, SlideMediaTransform } from '../../lib/carouselStore';

interface MediaLayerInspectorProps {
  slideWidth: number;
  slideHeight: number;
  transform: SlideMediaTransform | null;
  defaultTransform: SlideMediaTransform;
  fitMode: MediaFitMode;
  panX: number;
  panY: number;
  zoom: number;
  mediaKind?: 'image' | 'video';
  onChangeTransform: (next: SlideMediaTransform) => void;
  onResetTransform: () => void;
  onChangeFitMode: (mode: MediaFitMode) => void;
  onChangeCrop: (crop: { panX: number; panY: number; zoom: number }) => void;
  onResetCrop: () => void;
}

const FIT_MODES: { id: MediaFitMode; label: string; hint: string }[] = [
  { id: 'cover', label: 'Cover', hint: 'Fill frame proportionally' },
  { id: 'contain', label: 'Contain', hint: 'Show entire image/video' },
  { id: 'fill', label: 'Fill', hint: 'Stretch to exact frame' },
  { id: 'crop', label: 'Crop/Pan', hint: 'Drag inside frame to pan & zoom' },
];

type UnitMode = 'px' | '%';

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export const MediaLayerInspector: React.FC<MediaLayerInspectorProps> = ({
  slideWidth,
  slideHeight,
  transform,
  defaultTransform,
  fitMode,
  panX,
  panY,
  zoom,
  mediaKind,
  onChangeTransform,
  onResetTransform,
  onChangeFitMode,
  onChangeCrop,
  onResetCrop,
}) => {
  const [unit, setUnit] = useState<UnitMode>('px');
  const active = transform ?? defaultTransform;

  const toDisplay = (px: number, axis: 'x' | 'y') => {
    if (unit === 'px') return Math.round(px);
    const ref = axis === 'x' ? slideWidth : slideHeight;
    return round1((px / Math.max(1, ref)) * 100);
  };

  const fromDisplay = (val: number, axis: 'x' | 'y') => {
    if (unit === 'px') return Math.round(val);
    const ref = axis === 'x' ? slideWidth : slideHeight;
    return Math.round((val / 100) * ref);
  };

  const updateDimension = (field: 'width' | 'height', rawValue: string) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const axis = field === 'width' ? 'x' : 'y';
    const nextVal = Math.max(40, Math.min((axis === 'x' ? slideWidth : slideHeight) * 4, fromDisplay(parsed, axis)));
    const ratio = active.height > 0 ? active.width / active.height : 1;

    if (active.lockAspect) {
      if (field === 'width') {
        const nextH = Math.max(40, Math.round(nextVal / Math.max(0.05, ratio)));
        onChangeTransform({ ...active, width: nextVal, height: nextH });
      } else {
        const nextW = Math.max(40, Math.round(nextVal * Math.max(0.05, ratio)));
        onChangeTransform({ ...active, width: nextW, height: nextVal });
      }
    } else {
      onChangeTransform({ ...active, [field]: nextVal });
    }
  };

  const updateOffset = (field: 'x' | 'y', rawValue: string) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    onChangeTransform({ ...active, [field]: fromDisplay(parsed, field) });
  };

  const handleCenter = () => {
    onChangeTransform({
      ...active,
      x: Math.round((slideWidth - active.width) / 2),
      y: Math.round((slideHeight - active.height) / 2),
    });
  };

  const handleFitSlide = () => {
    onChangeTransform({
      ...active,
      x: 0,
      y: 0,
      width: slideWidth,
      height: slideHeight,
      rotation: 0,
    });
  };

  return (
    <div className="space-y-3 border-t border-[var(--border-line)] pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {mediaKind === 'video' ? 'Video' : 'Photo'} Frame &amp; Size
        </span>
        <div
          role="group"
          aria-label="Measurement unit"
          className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
        >
          {(['px', '%'] as UnitMode[]).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={unit === u}
              onClick={() => setUnit(u)}
              className={`px-2 py-0.5 font-mono text-[10px] uppercase cursor-pointer ${
                unit === u
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                  : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      {/* Exact numeric W/H + Lock Aspect */}
      <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-end">
        <label className="block">
          <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Width ({unit})
          </span>
          <input
            type="number"
            value={toDisplay(active.width, 'x')}
            step={unit === '%' ? 0.5 : 1}
            min={unit === '%' ? 1 : 40}
            onChange={(e) => updateDimension('width', e.target.value)}
            className="w-full h-8 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[11px] tabular-nums focus:outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="block">
          <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Height ({unit})
          </span>
          <input
            type="number"
            value={toDisplay(active.height, 'y')}
            step={unit === '%' ? 0.5 : 1}
            min={unit === '%' ? 1 : 40}
            onChange={(e) => updateDimension('height', e.target.value)}
            className="w-full h-8 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[11px] tabular-nums focus:outline-none focus:border-[var(--accent)]"
          />
        </label>
        <button
          type="button"
          aria-pressed={active.lockAspect}
          title={active.lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
          aria-label={active.lockAspect ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
          onClick={() => onChangeTransform({ ...active, lockAspect: !active.lockAspect })}
          className={`h-8 w-8 inline-flex items-center justify-center border cursor-pointer transition-colors ${
            active.lockAspect
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          {active.lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* X, Y, Rotation */}
      <div className="grid grid-cols-3 gap-1.5">
        <label className="block">
          <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
            X ({unit})
          </span>
          <input
            type="number"
            value={toDisplay(active.x, 'x')}
            step={unit === '%' ? 0.5 : 1}
            onChange={(e) => updateOffset('x', e.target.value)}
            className="w-full h-8 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[11px] tabular-nums focus:outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="block">
          <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Y ({unit})
          </span>
          <input
            type="number"
            value={toDisplay(active.y, 'y')}
            step={unit === '%' ? 0.5 : 1}
            onChange={(e) => updateOffset('y', e.target.value)}
            className="w-full h-8 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[11px] tabular-nums focus:outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="block">
          <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Rotate (°)
          </span>
          <input
            type="number"
            value={active.rotation}
            step={1}
            min={-180}
            max={180}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (!Number.isFinite(parsed)) return;
              onChangeTransform({ ...active, rotation: Math.max(-180, Math.min(180, parsed)) });
            }}
            className="w-full h-8 px-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[11px] tabular-nums focus:outline-none focus:border-[var(--accent)]"
          />
        </label>
      </div>

      {/* Fit modes */}
      <div>
        <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
          Fit Mode
        </span>
        <div
          role="group"
          aria-label="Media fit mode"
          className="grid grid-cols-4 border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
        >
          {FIT_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={fitMode === m.id}
              title={m.hint}
              onClick={() => onChangeFitMode(m.id)}
              className={`h-7 px-1 font-mono text-[9.5px] uppercase tracking-wide cursor-pointer whitespace-nowrap transition-colors ${
                fitMode === m.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                  : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Crop/Pan sliders when Cover or Crop/Pan is active */}
      {(fitMode === 'cover' || fitMode === 'crop') && (
        <div className="space-y-2 border border-[var(--border-line)] bg-[var(--bg-subtle)] p-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
              Crop &amp; Pan
            </span>
            <button
              type="button"
              onClick={onResetCrop}
              className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer"
            >
              Reset crop
            </button>
          </div>
          <label className="grid grid-cols-[54px_1fr_36px] items-center gap-2 font-mono text-[10px] text-[var(--text-secondary)]">
            <span>Zoom</span>
            <input
              type="range"
              min={1}
              max={5}
              step={0.05}
              value={zoom}
              onChange={(e) => onChangeCrop({ panX, panY, zoom: Number(e.target.value) })}
              className="accent-[var(--accent)]"
            />
            <span className="text-right tabular-nums">{zoom.toFixed(2)}×</span>
          </label>
          <label className="grid grid-cols-[54px_1fr_36px] items-center gap-2 font-mono text-[10px] text-[var(--text-secondary)]">
            <span>Pan X</span>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.02}
              value={panX}
              onChange={(e) => onChangeCrop({ panX: Number(e.target.value), panY, zoom })}
              className="accent-[var(--accent)]"
            />
            <span className="text-right tabular-nums">{Math.round(panX * 100)}%</span>
          </label>
          <label className="grid grid-cols-[54px_1fr_36px] items-center gap-2 font-mono text-[10px] text-[var(--text-secondary)]">
            <span>Pan Y</span>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.02}
              value={panY}
              onChange={(e) => onChangeCrop({ panX, panY: Number(e.target.value), zoom })}
              className="accent-[var(--accent)]"
            />
            <span className="text-right tabular-nums">{Math.round(panY * 100)}%</span>
          </label>
        </div>
      )}

      {/* Quick transform actions */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={handleCenter}
          className="h-7 px-2 inline-flex items-center justify-center gap-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] font-mono text-[9.5px] uppercase tracking-wider cursor-pointer"
        >
          <AlignCenterHorizontal className="w-3 h-3" />
          Center
        </button>
        <button
          type="button"
          onClick={handleFitSlide}
          className="h-7 px-2 inline-flex items-center justify-center gap-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] font-mono text-[9.5px] uppercase tracking-wider cursor-pointer"
        >
          <Maximize2 className="w-3 h-3" />
          Fit Slide
        </button>
        <button
          type="button"
          onClick={onResetTransform}
          disabled={!transform}
          className="h-7 px-2 inline-flex items-center justify-center gap-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed font-mono text-[9.5px] uppercase tracking-wider cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>
    </div>
  );
};
