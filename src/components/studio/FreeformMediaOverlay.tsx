import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { MediaFitMode, SlideMediaTransform } from '../../lib/carouselStore';

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface FreeformMediaOverlayProps {
  slideWidth: number;
  slideHeight: number;
  transform: SlideMediaTransform;
  selected: boolean;
  fitMode: MediaFitMode;
  panX: number;
  panY: number;
  zoom: number;
  onSelect: () => void;
  onDeselect: () => void;
  onChangeTransform: (next: SlideMediaTransform) => void;
  onChangeCrop: (crop: { panX: number; panY: number; zoom: number }) => void;
}

const MIN_SIZE = 40;

type DragMode =
  | {
      kind: 'move';
      startX: number;
      startY: number;
      origin: SlideMediaTransform;
    }
  | {
      kind: 'pan';
      startX: number;
      startY: number;
      originPanX: number;
      originPanY: number;
    }
  | {
      kind: 'resize';
      handle: ResizeHandle;
      startX: number;
      startY: number;
      origin: SlideMediaTransform;
    }
  | {
      kind: 'rotate';
      centerClientX: number;
      centerClientY: number;
      startAngleDeg: number;
      originRotation: number;
      origin: SlideMediaTransform;
    };

const HANDLES: { id: ResizeHandle; style: React.CSSProperties; cursor: string; label: string }[] = [
  { id: 'nw', style: { top: 0, left: 0, transform: 'translate(-50%, -50%)' }, cursor: 'nwse-resize', label: 'Resize top-left corner' },
  { id: 'n', style: { top: 0, left: '50%', transform: 'translate(-50%, -50%)' }, cursor: 'ns-resize', label: 'Resize top edge' },
  { id: 'ne', style: { top: 0, left: '100%', transform: 'translate(-50%, -50%)' }, cursor: 'nesw-resize', label: 'Resize top-right corner' },
  { id: 'e', style: { top: '50%', left: '100%', transform: 'translate(-50%, -50%)' }, cursor: 'ew-resize', label: 'Resize right edge' },
  { id: 'se', style: { top: '100%', left: '100%', transform: 'translate(-50%, -50%)' }, cursor: 'nwse-resize', label: 'Resize bottom-right corner' },
  { id: 's', style: { top: '100%', left: '50%', transform: 'translate(-50%, -50%)' }, cursor: 'ns-resize', label: 'Resize bottom edge' },
  { id: 'sw', style: { top: '100%', left: 0, transform: 'translate(-50%, -50%)' }, cursor: 'nesw-resize', label: 'Resize bottom-left corner' },
  { id: 'w', style: { top: '50%', left: 0, transform: 'translate(-50%, -50%)' }, cursor: 'ew-resize', label: 'Resize left edge' },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeDeg(deg: number): number {
  let n = deg % 360;
  if (n > 180) n -= 360;
  if (n <= -180) n += 360;
  return Math.round(n * 10) / 10;
}

export const FreeformMediaOverlay: React.FC<FreeformMediaOverlayProps> = ({
  slideWidth,
  slideHeight,
  transform,
  selected,
  fitMode,
  panX,
  panY,
  zoom,
  onSelect,
  onDeselect,
  onChangeTransform,
  onChangeCrop,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragMode | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const getScale = useCallback(() => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { sx: 1, sy: 1, rect: null as DOMRect | null };
    }
    return {
      sx: slideWidth / rect.width,
      sy: slideHeight / rect.height,
      rect,
    };
  }, [slideWidth, slideHeight]);

  const applyResize = useCallback(
    (
      origin: SlideMediaTransform,
      handle: ResizeHandle,
      dxSlide: number,
      dySlide: number,
      invertLock: boolean,
    ): SlideMediaTransform => {
      const rad = (origin.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      // Project screen/slide delta into box-local axes
      const localDx = dxSlide * cos + dySlide * sin;
      const localDy = -dxSlide * sin + dySlide * cos;

      const signX = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0;
      const signY = handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0;

      const isCorner = signX !== 0 && signY !== 0;
      const lock = invertLock ? !origin.lockAspect : origin.lockAspect;
      const aspect = origin.height > 0 ? origin.width / origin.height : 1;

      let nextW = origin.width;
      let nextH = origin.height;

      if (signX !== 0) {
        nextW = origin.width + signX * localDx;
      }
      if (signY !== 0) {
        nextH = origin.height + signY * localDy;
      }

      if (lock && isCorner) {
        const scaleW = nextW / Math.max(1, origin.width);
        const scaleH = nextH / Math.max(1, origin.height);
        const dominantScale =
          Math.abs(scaleW - 1) >= Math.abs(scaleH - 1) ? scaleW : scaleH;
        const clampedScale = Math.max(
          MIN_SIZE / Math.max(1, origin.width),
          MIN_SIZE / Math.max(1, origin.height),
          dominantScale,
        );
        nextW = origin.width * clampedScale;
        nextH = nextW / Math.max(0.05, aspect);
      } else if (lock && !isCorner) {
        if (signX !== 0) {
          nextW = Math.max(MIN_SIZE, nextW);
          nextH = Math.max(MIN_SIZE, nextW / Math.max(0.05, aspect));
        } else if (signY !== 0) {
          nextH = Math.max(MIN_SIZE, nextH);
          nextW = Math.max(MIN_SIZE, nextH * Math.max(0.05, aspect));
        }
      } else {
        nextW = Math.max(MIN_SIZE, nextW);
        nextH = Math.max(MIN_SIZE, nextH);
      }

      // Compute center shift in local coordinates so opposite edge/corner stays pinned
      const deltaW = nextW - origin.width;
      const deltaH = nextH - origin.height;
      const localCenterShiftX = (signX * deltaW) / 2;
      const localCenterShiftY = (signY * deltaH) / 2;

      const worldShiftX = localCenterShiftX * cos - localCenterShiftY * sin;
      const worldShiftY = localCenterShiftX * sin + localCenterShiftY * cos;

      const originCx = origin.x + origin.width / 2;
      const originCy = origin.y + origin.height / 2;
      const nextCx = originCx + worldShiftX;
      const nextCy = originCy + worldShiftY;

      return {
        ...origin,
        x: Math.round(nextCx - nextW / 2),
        y: Math.round(nextCy - nextH / 2),
        width: Math.round(clamp(nextW, MIN_SIZE, slideWidth * 4)),
        height: Math.round(clamp(nextH, MIN_SIZE, slideHeight * 4)),
      };
    },
    [slideWidth, slideHeight],
  );

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      event.preventDefault();
      const { sx, sy } = getScale();

      if (drag.kind === 'move') {
        const dx = (event.clientX - drag.startX) * sx;
        const dy = (event.clientY - drag.startY) * sy;
        onChangeTransform({
          ...drag.origin,
          x: Math.round(drag.origin.x + dx),
          y: Math.round(drag.origin.y + dy),
        });
      } else if (drag.kind === 'pan') {
        const boxPxW = Math.max(20, (transform.width / slideWidth) * (stageRef.current?.clientWidth || 1));
        const boxPxH = Math.max(20, (transform.height / slideHeight) * (stageRef.current?.clientHeight || 1));
        const dx = (event.clientX - drag.startX) / (boxPxW * 0.5);
        const dy = (event.clientY - drag.startY) / (boxPxH * 0.5);
        onChangeCrop({
          panX: Math.round(clamp(drag.originPanX - dx, -1, 1) * 100) / 100,
          panY: Math.round(clamp(drag.originPanY - dy, -1, 1) * 100) / 100,
          zoom,
        });
      } else if (drag.kind === 'resize') {
        const dx = (event.clientX - drag.startX) * sx;
        const dy = (event.clientY - drag.startY) * sy;
        onChangeTransform(applyResize(drag.origin, drag.handle, dx, dy, event.shiftKey));
      } else if (drag.kind === 'rotate') {
        const angleRad = Math.atan2(
          event.clientY - drag.centerClientY,
          event.clientX - drag.centerClientX,
        );
        const angleDeg = (angleRad * 180) / Math.PI;
        let nextRot = normalizeDeg(drag.originRotation + (angleDeg - drag.startAngleDeg));
        if (event.shiftKey) {
          nextRot = Math.round(nextRot / 15) * 15;
        }
        onChangeTransform({
          ...drag.origin,
          rotation: nextRot,
        });
      }
    };

    const handlePointerUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setIsDragging(false);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [applyResize, getScale, onChangeCrop, onChangeTransform, slideHeight, slideWidth, transform.height, transform.width, zoom]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!selected) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onDeselect();
      return;
    }
    const step = event.shiftKey ? 10 : 1;
    let dx = 0;
    let dy = 0;
    if (event.key === 'ArrowLeft') dx = -step;
    else if (event.key === 'ArrowRight') dx = step;
    else if (event.key === 'ArrowUp') dy = -step;
    else if (event.key === 'ArrowDown') dy = step;
    else return;

    event.preventDefault();
    onChangeTransform({
      ...transform,
      x: Math.round(transform.x + dx),
      y: Math.round(transform.y + dy),
    });
  };

  const handleBodyPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    onSelect();
    const shouldPan = fitMode === 'crop' && !event.altKey;
    if (shouldPan) {
      dragRef.current = {
        kind: 'pan',
        startX: event.clientX,
        startY: event.clientY,
        originPanX: panX,
        originPanY: panY,
      };
    } else {
      dragRef.current = {
        kind: 'move',
        startX: event.clientX,
        startY: event.clientY,
        origin: { ...transform },
      };
    }
    setIsDragging(true);
  };

  const handleResizePointerDown =
    (handle: ResizeHandle) => (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      onSelect();
      dragRef.current = {
        kind: 'resize',
        handle,
        startX: event.clientX,
        startY: event.clientY,
        origin: { ...transform },
      };
      setIsDragging(true);
    };

  const handleRotatePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    onSelect();
    const { rect } = getScale();
    if (!rect) return;
    const centerClientX = rect.left + ((transform.x + transform.width / 2) / slideWidth) * rect.width;
    const centerClientY = rect.top + ((transform.y + transform.height / 2) / slideHeight) * rect.height;
    const startAngleDeg =
      (Math.atan2(event.clientY - centerClientY, event.clientX - centerClientX) * 180) / Math.PI;
    dragRef.current = {
      kind: 'rotate',
      centerClientX,
      centerClientY,
      startAngleDeg,
      originRotation: transform.rotation,
      origin: { ...transform },
    };
    setIsDragging(true);
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (!selected || fitMode !== 'crop') return;
    event.preventDefault();
    event.stopPropagation();
    const delta = event.deltaY < 0 ? 0.1 : -0.1;
    const nextZoom = Math.round(clamp(zoom + delta, 1, 5) * 100) / 100;
    onChangeCrop({ panX, panY, zoom: nextZoom });
  };

  const leftPct = (transform.x / slideWidth) * 100;
  const topPct = (transform.y / slideHeight) * 100;
  const widthPct = (transform.width / slideWidth) * 100;
  const heightPct = (transform.height / slideHeight) * 100;

  return (
    <div
      ref={stageRef}
      data-export-ignore="true"
      className="absolute inset-0 z-20 pointer-events-none"
    >
      <div
        role="group"
        tabIndex={0}
        aria-label="Resizable media layer. Drag to move, use handles to resize or rotate, arrow keys to nudge."
        onKeyDown={handleKeyDown}
        onPointerDown={handleBodyPointerDown}
        onWheel={handleWheel}
        className={`absolute pointer-events-auto outline-none transition-[box-shadow] ${
          selected
            ? 'ring-2 ring-[var(--accent)] ring-offset-0'
            : 'hover:ring-1 hover:ring-[var(--accent)]/80 hover:ring-dashed'
        } ${fitMode === 'crop' && selected ? 'cursor-grab active:cursor-grabbing' : 'cursor-move'}`}
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: `${widthPct}%`,
          height: `${heightPct}%`,
          transform: transform.rotation ? `rotate(${transform.rotation}deg)` : undefined,
          transformOrigin: 'center center',
          touchAction: 'none',
        }}
      >
        {/* Subtle rule-of-thirds guides while selected */}
        {selected && (
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            <div className="absolute left-1/3 top-0 bottom-0 border-l border-white/35" />
            <div className="absolute left-2/3 top-0 bottom-0 border-l border-white/35" />
            <div className="absolute top-1/3 left-0 right-0 border-t border-white/35" />
            <div className="absolute top-2/3 left-0 right-0 border-t border-white/35" />
          </div>
        )}

        {/* Mode hint cue when Crop/Pan is active */}
        {selected && fitMode === 'crop' && !isDragging && (
          <div
            aria-hidden="true"
            className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-[var(--bg-surface)]/92 border border-[var(--border-line)] text-[var(--text-primary)] font-mono text-[9px] uppercase tracking-wider pointer-events-none whitespace-nowrap"
          >
            Crop/Pan · Alt+drag moves
          </div>
        )}

        {/* Live dimension & rotation readout while dragging */}
        {selected && isDragging && (
          <div
            aria-live="polite"
            className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[var(--bg-surface)] border border-[var(--accent)] text-[var(--text-primary)] font-mono text-[10px] tabular-nums shadow-sm pointer-events-none whitespace-nowrap"
          >
            {Math.round(transform.width)} × {Math.round(transform.height)} px
            {transform.rotation !== 0 ? ` · ${transform.rotation}°` : ''}
          </div>
        )}

        {selected && (
          <>
            {/* Rotation stem & handle */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 -top-6 w-px h-6 bg-[var(--accent)] pointer-events-none"
            />
            <button
              type="button"
              aria-label="Rotate media layer (hold Shift to snap 15°)"
              title="Drag to rotate · Hold Shift to snap 15°"
              onPointerDown={handleRotatePointerDown}
              className="absolute left-1/2 -translate-x-1/2 -top-8 w-3.5 h-3.5 rounded-full border-2 border-[var(--accent)] bg-[var(--bg-surface)] hover:bg-[var(--accent)] hover:border-[var(--bg-surface)] transition-colors cursor-grab active:cursor-grabbing shadow-sm"
            />

            {/* 8 Resize handles (4 corners + 4 edges) */}
            {HANDLES.map((h) => {
              const isEdge = h.id === 'n' || h.id === 's' || h.id === 'e' || h.id === 'w';
              const isHorizontalEdge = h.id === 'n' || h.id === 's';
              return (
                <button
                  key={h.id}
                  type="button"
                  aria-label={h.label}
                  title={`${h.label} · Shift toggles aspect lock`}
                  onPointerDown={handleResizePointerDown(h.id)}
                  style={{ ...h.style, cursor: h.cursor }}
                  className={`absolute border-2 border-[var(--accent)] bg-[var(--bg-surface)] hover:bg-[var(--accent)] transition-colors shadow-sm ${
                    isEdge
                      ? isHorizontalEdge
                        ? 'w-5 h-2.5'
                        : 'w-2.5 h-5'
                      : 'w-3 h-3'
                  }`}
                />
              );
            })}
          </>
        )}
      </div>
    </div>
  );
};
