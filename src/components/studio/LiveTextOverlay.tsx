import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { MeasuredTextSlot } from '../../lib/carouselTextLayer';
import type { FontPairingDef } from '../../lib/fontPairings';

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface SnapGuide {
  axis: 'x' | 'y';
  posPct: number;
}

interface LiveTextOverlayProps {
  slideWidth: number;
  slideHeight: number;
  slots: MeasuredTextSlot[];
  selectedKey: string | null;
  editingKey: string | null;
  enabled: boolean;
  fonts: FontPairingDef;
  monoFont: string;
  onSelect: (slotKey: string) => void;
  onDeselect: () => void;
  onStartEdit: (slotKey: string) => void;
  onEndEdit: () => void;
  onChangeText: (slotKey: string, isCustom: boolean, text: string) => void;
  onCommitTransform: (
    slot: MeasuredTextSlot,
    patch: {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      rotation?: number;
      fontSize?: number;
    },
  ) => void;
  onDeleteCustom?: (slotKey: string) => void;
}

type DragState =
  | {
      kind: 'move';
      slot: MeasuredTextSlot;
      startClientX: number;
      startClientY: number;
      originX: number;
      originY: number;
    }
  | {
      kind: 'resize';
      slot: MeasuredTextSlot;
      handle: ResizeHandle;
      startClientX: number;
      startClientY: number;
      originX: number;
      originY: number;
      originW: number;
      originH: number;
      originFontSize: number;
    }
  | {
      kind: 'rotate';
      slot: MeasuredTextSlot;
      centerClientX: number;
      centerClientY: number;
      startAngleDeg: number;
      originRotation: number;
    };

const HANDLES: { id: ResizeHandle; style: React.CSSProperties; cursor: string; label: string }[] = [
  { id: 'nw', style: { top: 0, left: 0, transform: 'translate(-50%, -50%)' }, cursor: 'nwse-resize', label: 'Resize top-left' },
  { id: 'n', style: { top: 0, left: '50%', transform: 'translate(-50%, -50%)' }, cursor: 'ns-resize', label: 'Resize top edge' },
  { id: 'ne', style: { top: 0, left: '100%', transform: 'translate(-50%, -50%)' }, cursor: 'nesw-resize', label: 'Resize top-right' },
  { id: 'e', style: { top: '50%', left: '100%', transform: 'translate(-50%, -50%)' }, cursor: 'ew-resize', label: 'Resize right edge' },
  { id: 'se', style: { top: '100%', left: '100%', transform: 'translate(-50%, -50%)' }, cursor: 'nwse-resize', label: 'Resize bottom-right' },
  { id: 's', style: { top: '100%', left: '50%', transform: 'translate(-50%, -50%)' }, cursor: 'ns-resize', label: 'Resize bottom edge' },
  { id: 'sw', style: { top: '100%', left: 0, transform: 'translate(-50%, -50%)' }, cursor: 'nesw-resize', label: 'Resize bottom-left' },
  { id: 'w', style: { top: '50%', left: 0, transform: 'translate(-50%, -50%)' }, cursor: 'ew-resize', label: 'Resize left edge' },
];

const SNAP_THRESHOLD_PX = 8;
const MIN_BOX_W = 36;
const MIN_BOX_H = 18;

function normalizeDeg(deg: number): number {
  let n = deg % 360;
  if (n > 180) n -= 360;
  if (n <= -180) n += 360;
  return Math.round(n * 10) / 10;
}

export const LiveTextOverlay: React.FC<LiveTextOverlayProps> = ({
  slideWidth,
  slideHeight,
  slots,
  selectedKey,
  editingKey,
  enabled,
  fonts,
  monoFont,
  onSelect,
  onDeselect,
  onStartEdit,
  onEndEdit,
  onChangeText,
  onCommitTransform,
  onDeleteCustom,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [draggingInfo, setDraggingInfo] = useState<string | null>(null);
  const [stageWidthPx, setStageWidthPx] = useState(400);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0) setStageWidthPx(r.width);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [enabled]);

  useEffect(() => {
    if (editingKey && textareaRef.current) {
      const ta = textareaRef.current;
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
  }, [editingKey]);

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

  const computeSnap = useCallback(
    (
      activeSlotKey: string,
      x: number,
      y: number,
      w: number,
      h: number,
      altPressed: boolean,
    ): { x: number; y: number; guides: SnapGuide[] } => {
      if (altPressed) return { x, y, guides: [] };

      const xTargets: number[] = [
        Math.round(slideWidth * 0.08),
        Math.round(slideWidth / 2),
        Math.round(slideWidth * 0.92),
      ];
      const yTargets: number[] = [
        Math.round(slideHeight * 0.08),
        Math.round(slideHeight / 2),
        Math.round(slideHeight * 0.92),
      ];

      for (const s of slots) {
        if (s.slotKey === activeSlotKey || s.hidden) continue;
        xTargets.push(s.x, Math.round(s.x + s.width / 2), s.x + s.width);
        yTargets.push(s.y, Math.round(s.y + s.height / 2), s.y + s.height);
      }

      const guides: SnapGuide[] = [];
      let snappedX = x;
      let bestDx = SNAP_THRESHOLD_PX + 1;
      const xCandidates: [number, number][] = [
        [x, 0],
        [x + w / 2, w / 2],
        [x + w, w],
      ];
      for (const target of xTargets) {
        for (const [edge, offset] of xCandidates) {
          const d = Math.abs(edge - target);
          if (d < bestDx) {
            bestDx = d;
            snappedX = target - offset;
          }
        }
      }
      if (bestDx <= SNAP_THRESHOLD_PX) {
        // Record the snapped line
        const matched = xTargets.find(
          (t) =>
            Math.abs(snappedX - t) <= 1 ||
            Math.abs(snappedX + w / 2 - t) <= 1 ||
            Math.abs(snappedX + w - t) <= 1,
        );
        if (matched !== undefined) {
          guides.push({ axis: 'x', posPct: (matched / slideWidth) * 100 });
        }
      } else {
        snappedX = x;
      }

      let snappedY = y;
      let bestDy = SNAP_THRESHOLD_PX + 1;
      const yCandidates: [number, number][] = [
        [y, 0],
        [y + h / 2, h / 2],
        [y + h, h],
      ];
      for (const target of yTargets) {
        for (const [edge, offset] of yCandidates) {
          const d = Math.abs(edge - target);
          if (d < bestDy) {
            bestDy = d;
            snappedY = target - offset;
          }
        }
      }
      if (bestDy <= SNAP_THRESHOLD_PX) {
        const matched = yTargets.find(
          (t) =>
            Math.abs(snappedY - t) <= 1 ||
            Math.abs(snappedY + h / 2 - t) <= 1 ||
            Math.abs(snappedY + h - t) <= 1,
        );
        if (matched !== undefined) {
          guides.push({ axis: 'y', posPct: (matched / slideHeight) * 100 });
        }
      } else {
        snappedY = y;
      }

      return { x: Math.round(snappedX), y: Math.round(snappedY), guides };
    },
    [slideWidth, slideHeight, slots],
  );

  useEffect(() => {
    const handleMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      event.preventDefault();
      const { sx, sy } = getScale();

      if (drag.kind === 'move') {
        const dx = (event.clientX - drag.startClientX) * sx;
        const dy = (event.clientY - drag.startClientY) * sy;
        const snapped = computeSnap(
          drag.slot.slotKey,
          drag.originX + dx,
          drag.originY + dy,
          drag.slot.width,
          drag.slot.height,
          event.altKey,
        );
        setSnapGuides(snapped.guides);
        setDraggingInfo(`${snapped.x}, ${snapped.y} px`);
        onCommitTransform(drag.slot, { x: snapped.x, y: snapped.y });
      } else if (drag.kind === 'resize') {
        const dx = (event.clientX - drag.startClientX) * sx;
        const dy = (event.clientY - drag.startClientY) * sy;
        const rad = (drag.slot.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const localDx = dx * cos + dy * sin;
        const localDy = -dx * sin + dy * cos;

        const signX = drag.handle.includes('e') ? 1 : drag.handle.includes('w') ? -1 : 0;
        const signY = drag.handle.includes('s') ? 1 : drag.handle.includes('n') ? -1 : 0;
        const isCorner = signX !== 0 && signY !== 0;

        let nextW = drag.originW + signX * localDx;
        let nextH = drag.originH + signY * localDy;
        let nextFontSize = drag.originFontSize;

        if (isCorner && !event.shiftKey) {
          const scaleW = nextW / Math.max(1, drag.originW);
          const scaleH = nextH / Math.max(1, drag.originH);
          const ratio =
            Math.abs(scaleW - 1) >= Math.abs(scaleH - 1) ? scaleW : scaleH;
          const clampedRatio = Math.max(0.25, Math.min(5, ratio));
          nextW = Math.max(MIN_BOX_W, drag.originW * clampedRatio);
          nextH = Math.max(MIN_BOX_H, drag.originH * clampedRatio);
          nextFontSize = Math.max(
            8,
            Math.min(280, Math.round(drag.originFontSize * clampedRatio * 2) / 2),
          );
        } else {
          nextW = Math.max(MIN_BOX_W, nextW);
          nextH = Math.max(MIN_BOX_H, nextH);
        }

        const deltaW = nextW - drag.originW;
        const deltaH = nextH - drag.originH;
        const localCx = (signX * deltaW) / 2;
        const localCy = (signY * deltaH) / 2;
        const worldCx = localCx * cos - localCy * sin;
        const worldCy = localCx * sin + localCy * cos;

        const originCenterX = drag.originX + drag.originW / 2;
        const originCenterY = drag.originY + drag.originH / 2;
        const nextX = Math.round(originCenterX + worldCx - nextW / 2);
        const nextY = Math.round(originCenterY + worldCy - nextH / 2);
        const roundedW = Math.round(nextW);
        const roundedH = Math.round(nextH);

        setSnapGuides([]);
        setDraggingInfo(
          isCorner && !event.shiftKey
            ? `${roundedW} × ${roundedH} · ${nextFontSize}px`
            : `${roundedW} × ${roundedH} px`,
        );
        onCommitTransform(drag.slot, {
          x: nextX,
          y: nextY,
          width: roundedW,
          height: roundedH,
          ...(isCorner && !event.shiftKey ? { fontSize: nextFontSize } : {}),
        });
      } else if (drag.kind === 'rotate') {
        const angleRad = Math.atan2(
          event.clientY - drag.centerClientY,
          event.clientX - drag.centerClientX,
        );
        const angleDeg = (angleRad * 180) / Math.PI;
        let nextRot = normalizeDeg(drag.originRotation + (angleDeg - drag.startAngleDeg));
        if (event.shiftKey) nextRot = Math.round(nextRot / 15) * 15;
        setSnapGuides([]);
        setDraggingInfo(`${nextRot}°`);
        onCommitTransform(drag.slot, { rotation: nextRot });
      }
    };

    const handleUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setSnapGuides([]);
        setDraggingInfo(null);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [computeSnap, getScale, onCommitTransform]);

  if (!enabled) return null;

  const visibleSlots = slots.filter((s) => !s.hidden);
  const pxScale = stageWidthPx / Math.max(1, slideWidth);

  return (
    <div
      ref={stageRef}
      data-export-ignore="true"
      onPointerDown={(e) => {
        if (e.target === stageRef.current) {
          onEndEdit();
          onDeselect();
        }
      }}
      className="absolute inset-0 z-30 pointer-events-none"
    >
      {/* Magnetic Snap Guides */}
      {snapGuides.map((g, i) =>
        g.axis === 'x' ? (
          <div
            key={`gx-${i}`}
            aria-hidden="true"
            className="absolute top-0 bottom-0 w-px bg-[var(--accent)] pointer-events-none opacity-85"
            style={{ left: `${g.posPct}%` }}
          />
        ) : (
          <div
            key={`gy-${i}`}
            aria-hidden="true"
            className="absolute left-0 right-0 h-px bg-[var(--accent)] pointer-events-none opacity-85"
            style={{ top: `${g.posPct}%` }}
          />
        ),
      )}

      {visibleSlots.map((slot) => {
        const isSelected = selectedKey === slot.slotKey;
        const isEditing = editingKey === slot.slotKey;
        const leftPct = (slot.x / slideWidth) * 100;
        const topPct = (slot.y / slideHeight) * 100;
        const widthPct = (slot.width / slideWidth) * 100;
        const heightPct = (slot.height / slideHeight) * 100;

        const fontStack =
          slot.style.fontRole === 'mono'
            ? monoFont
            : slot.style.fontRole === 'body'
              ? fonts.canvasBodyStack
              : fonts.canvasDisplayStack;

        return (
          <div
            key={slot.slotKey}
            role="group"
            tabIndex={0}
            aria-label={`${slot.label} text box. Drag to move, double-click to edit, arrows to nudge.`}
            onKeyDown={(event) => {
              if (isEditing) {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  onEndEdit();
                }
                return;
              }
              if (event.key === 'Escape') {
                event.preventDefault();
                onDeselect();
                return;
              }
              if ((event.key === 'Delete' || event.key === 'Backspace') && slot.isCustom && onDeleteCustom) {
                event.preventDefault();
                onDeleteCustom(slot.slotKey);
                return;
              }
              if (event.key === 'Enter') {
                event.preventDefault();
                onStartEdit(slot.slotKey);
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
              onCommitTransform(slot, { x: slot.x + dx, y: slot.y + dy });
            }}
            onPointerDown={(event) => {
              if (event.button !== 0 || isEditing) return;
              event.stopPropagation();
              onSelect(slot.slotKey);
              dragRef.current = {
                kind: 'move',
                slot,
                startClientX: event.clientX,
                startClientY: event.clientY,
                originX: slot.x,
                originY: slot.y,
              };
            }}
            onDoubleClick={(event) => {
              event.stopPropagation();
              onSelect(slot.slotKey);
              onStartEdit(slot.slotKey);
            }}
            className={`absolute pointer-events-auto outline-none transition-[box-shadow] ${
              isSelected
                ? 'ring-2 ring-[var(--accent)]'
                : 'hover:ring-1 hover:ring-dashed hover:ring-[var(--accent)]/85'
            } ${isEditing ? 'cursor-text' : 'cursor-move'}`}
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${widthPct}%`,
              height: `${heightPct}%`,
              transform: slot.rotation ? `rotate(${slot.rotation}deg)` : undefined,
              transformOrigin: 'center center',
              touchAction: 'none',
            }}
          >
            {/* Slot Label Pill on Hover / Selected */}
            {isSelected && !isEditing && (
              <div
                aria-hidden="true"
                className="absolute -top-5 left-0 px-1.5 py-0.5 bg-[var(--accent)] text-[var(--accent-fg)] font-mono text-[8.5px] uppercase tracking-wider leading-none pointer-events-none whitespace-nowrap"
              >
                {slot.label}
                {slot.isCustom ? ' · Custom' : ''}
              </div>
            )}

            {/* Inline double-click canvas text editor */}
            {isEditing && (
              <textarea
                ref={textareaRef}
                value={slot.text}
                onChange={(e) => onChangeText(slot.slotKey, slot.isCustom, e.target.value)}
                onBlur={() => onEndEdit()}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={`Edit ${slot.label} text`}
                className="w-full h-full resize-none bg-[var(--bg-surface)]/88 text-[var(--text-primary)] outline-none overflow-hidden"
                style={{
                  fontFamily: fontStack,
                  fontSize: `${Math.max(9, slot.style.fontSize * pxScale)}px`,
                  fontWeight: slot.style.fontWeight,
                  fontStyle: slot.style.italic ? 'italic' : 'normal',
                  textTransform: slot.style.uppercase ? 'uppercase' : 'none',
                  textAlign: slot.style.align,
                  letterSpacing: `${slot.style.tracking * pxScale}px`,
                  lineHeight: slot.style.lineHeight,
                  color: slot.style.color,
                  padding: `${(slot.style.paddingY ?? 0) * pxScale}px ${(slot.style.paddingX ?? 0) * pxScale}px`,
                }}
              />
            )}

            {/* Live dimension/position readout while dragging */}
            {isSelected && draggingInfo && (
              <div
                aria-live="polite"
                className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[var(--bg-surface)] border border-[var(--accent)] text-[var(--text-primary)] font-mono text-[9.5px] tabular-nums shadow-sm pointer-events-none whitespace-nowrap z-40"
              >
                {draggingInfo}
              </div>
            )}

            {/* Rotation stem & 8 resize handles */}
            {isSelected && !isEditing && (
              <>
                <div
                  aria-hidden="true"
                  className="absolute left-1/2 -translate-x-1/2 -top-5 w-px h-5 bg-[var(--accent)] pointer-events-none"
                />
                <button
                  type="button"
                  aria-label={`Rotate ${slot.label} (hold Shift to snap 15°)`}
                  title="Drag to rotate · Hold Shift to snap 15°"
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    event.stopPropagation();
                    event.preventDefault();
                    const { rect } = getScale();
                    if (!rect) return;
                    const cx = rect.left + ((slot.x + slot.width / 2) / slideWidth) * rect.width;
                    const cy = rect.top + ((slot.y + slot.height / 2) / slideHeight) * rect.height;
                    const startAngleDeg =
                      (Math.atan2(event.clientY - cy, event.clientX - cx) * 180) / Math.PI;
                    dragRef.current = {
                      kind: 'rotate',
                      slot,
                      centerClientX: cx,
                      centerClientY: cy,
                      startAngleDeg,
                      originRotation: slot.rotation,
                    };
                  }}
                  className="absolute left-1/2 -translate-x-1/2 -top-7 w-3 h-3 rounded-full border-2 border-[var(--accent)] bg-[var(--bg-surface)] hover:bg-[var(--accent)] transition-colors cursor-grab active:cursor-grabbing shadow-sm"
                />

                {HANDLES.map((h) => {
                  const isEdge = h.id === 'n' || h.id === 's' || h.id === 'e' || h.id === 'w';
                  const isHorizontal = h.id === 'n' || h.id === 's';
                  return (
                    <button
                      key={h.id}
                      type="button"
                      aria-label={h.label}
                      title={
                        isEdge
                          ? `${h.label}`
                          : `${h.label} · Scales font size (Shift for box only)`
                      }
                      onPointerDown={(event) => {
                        if (event.button !== 0) return;
                        event.stopPropagation();
                        event.preventDefault();
                        dragRef.current = {
                          kind: 'resize',
                          slot,
                          handle: h.id,
                          startClientX: event.clientX,
                          startClientY: event.clientY,
                          originX: slot.x,
                          originY: slot.y,
                          originW: slot.width,
                          originH: slot.height,
                          originFontSize: slot.style.fontSize,
                        };
                      }}
                      style={{ ...h.style, cursor: h.cursor }}
                      className={`absolute border-2 border-[var(--accent)] bg-[var(--bg-surface)] hover:bg-[var(--accent)] transition-colors shadow-sm ${
                        isEdge
                          ? isHorizontal
                            ? 'w-4 h-2'
                            : 'w-2 h-4'
                          : 'w-2.5 h-2.5'
                      }`}
                    />
                  );
                })}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
