import React from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  Copy,
  Eye,
  EyeOff,
  Italic,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  SlideTextBoxStyle,
  TextAlignMode,
  TextFontRole,
} from '../../lib/carouselStore';
import type { MeasuredTextSlot } from '../../lib/carouselTextLayer';

interface TextLayerInspectorProps {
  slideWidth: number;
  slideHeight: number;
  slots: MeasuredTextSlot[];
  selectedKey: string | null;
  onSelect: (slotKey: string) => void;
  onAddCustomText: () => void;
  onDuplicateCustom: (slotKey: string) => void;
  onDeleteCustom: (slotKey: string) => void;
  onChangeText: (slotKey: string, isCustom: boolean, text: string) => void;
  onUpdateSlot: (
    slot: MeasuredTextSlot,
    patch: Partial<SlideTextBoxStyle> & {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      rotation?: number;
      hidden?: boolean;
    },
  ) => void;
  onResetSlot: (slotKey: string) => void;
  onResetAllOverrides: () => void;
}

const COLOR_SWATCHES = [
  { name: 'Cream', color: '#FCF9F2' },
  { name: 'Ink', color: '#14110E' },
  { name: 'Oxblood', color: '#9A2828' },
  { name: 'Rose', color: '#E2888C' },
  { name: 'Muted', color: '#8A8070' },
  { name: 'Sepia', color: '#5C4A32' },
  { name: 'Black', color: '#000000' },
  { name: 'White', color: '#FFFFFF' },
] as const;

export const TextLayerInspector: React.FC<TextLayerInspectorProps> = ({
  slideWidth,
  slideHeight,
  slots,
  selectedKey,
  onSelect,
  onAddCustomText,
  onDuplicateCustom,
  onDeleteCustom,
  onChangeText,
  onUpdateSlot,
  onResetSlot,
  onResetAllOverrides,
}) => {
  const selected = slots.find((s) => s.slotKey === selectedKey) ?? null;
  const overrideCount = slots.filter((s) => !s.isCustom && s.isOverridden).length;
  const customCount = slots.filter((s) => s.isCustom).length;

  return (
    <div className="space-y-3">
      {/* Header & Add Text CTA */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
            Live Text Layers
          </h2>
          <p className="text-[11px] text-[var(--text-muted)]">
            Drag words on canvas · Double-click to type
          </p>
        </div>
        <button
          type="button"
          onClick={onAddCustomText}
          className="h-8 px-2.5 shrink-0 inline-flex items-center gap-1 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Text
        </button>
      </div>

      {/* Selected Layer Controls */}
      {selected ? (
        <div className="border border-[var(--accent)]/60 bg-[var(--bg-subtle)] p-2.5 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-line)] pb-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] truncate">
              {selected.label}
              {selected.isCustom ? ' · Custom' : ''}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {selected.isCustom ? (
                <>
                  <button
                    type="button"
                    title="Duplicate text box"
                    aria-label="Duplicate text box"
                    onClick={() => onDuplicateCustom(selected.slotKey)}
                    className="h-6 w-6 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="Delete custom text box"
                    aria-label="Delete custom text box"
                    onClick={() => onDeleteCustom(selected.slotKey)}
                    className="h-6 w-6 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--danger-text)] hover:border-[var(--danger-border)] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </>
              ) : (
                selected.isOverridden && (
                  <button
                    type="button"
                    onClick={() => onResetSlot(selected.slotKey)}
                    className="h-6 px-1.5 inline-flex items-center gap-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] font-mono text-[9px] uppercase tracking-wider cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    Reset
                  </button>
                )
              )}
              <button
                type="button"
                title={selected.hidden ? 'Show text' : 'Hide text'}
                aria-label={selected.hidden ? 'Show text' : 'Hide text'}
                onClick={() => onUpdateSlot(selected, { hidden: !selected.hidden })}
                className="h-6 w-6 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {selected.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              </button>
            </div>
          </div>

          {/* Text content */}
          <label className="block space-y-1">
            <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
              Text Content
            </span>
            <textarea
              rows={2}
              value={selected.text}
              onChange={(e) => onChangeText(selected.slotKey, selected.isCustom, e.target.value)}
              className="w-full p-2 border border-[var(--border-line)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] leading-snug"
            />
          </label>

          {/* Font Role + Weight + Style Toggles */}
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block space-y-1">
              <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                Typeface
              </span>
              <select
                value={selected.style.fontRole}
                onChange={(e) =>
                  onUpdateSlot(selected, { fontRole: e.target.value as TextFontRole })
                }
                className="w-full h-7 px-1.5 border border-[var(--border-line)] bg-[var(--bg-input)] text-[11px] text-[var(--text-primary)]"
              >
                <option value="display">Display Serif</option>
                <option value="body">Editorial Body</option>
                <option value="mono">Archive Mono</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                Weight
              </span>
              <select
                value={selected.style.fontWeight}
                onChange={(e) =>
                  onUpdateSlot(selected, {
                    fontWeight: Number(e.target.value) as 400 | 500 | 600 | 700,
                  })
                }
                className="w-full h-7 px-1.5 border border-[var(--border-line)] bg-[var(--bg-input)] text-[11px] text-[var(--text-primary)]"
              >
                <option value={400}>Regular (400)</option>
                <option value={500}>Medium (500)</option>
                <option value={600}>Semibold (600)</option>
                <option value={700}>Bold (700)</option>
              </select>
            </label>
          </div>

          {/* Align, Italic, Uppercase */}
          <div className="flex items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Text alignment"
              className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
            >
              {(['left', 'center', 'right'] as TextAlignMode[]).map((align) => {
                const Icon =
                  align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
                return (
                  <button
                    key={align}
                    type="button"
                    aria-pressed={selected.style.align === align}
                    aria-label={`Align ${align}`}
                    onClick={() => onUpdateSlot(selected, { align })}
                    className={`h-7 w-8 inline-flex items-center justify-center cursor-pointer ${
                      selected.style.align === align
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
            <div className="inline-flex gap-1">
              <button
                type="button"
                aria-pressed={selected.style.italic}
                title="Italic"
                onClick={() => onUpdateSlot(selected, { italic: !selected.style.italic })}
                className={`h-7 w-8 inline-flex items-center justify-center border cursor-pointer ${
                  selected.style.italic
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)]'
                }`}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-pressed={selected.style.uppercase}
                title="Uppercase"
                onClick={() => onUpdateSlot(selected, { uppercase: !selected.style.uppercase })}
                className={`h-7 px-2 inline-flex items-center justify-center border font-mono text-[10px] font-semibold cursor-pointer ${
                  selected.style.uppercase
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)]'
                }`}
              >
                AA
              </button>
            </div>
          </div>

          {/* Font Size */}
          <label className="grid grid-cols-[62px_1fr_44px] items-center gap-2">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Size</span>
            <input
              type="range"
              min={10}
              max={180}
              step={1}
              value={selected.style.fontSize}
              onChange={(e) => onUpdateSlot(selected, { fontSize: Number(e.target.value) })}
              className="accent-[var(--accent)]"
            />
            <input
              type="number"
              min={8}
              max={280}
              value={Math.round(selected.style.fontSize)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) onUpdateSlot(selected, { fontSize: Math.max(8, Math.min(280, v)) });
              }}
              className="h-6 px-1 border border-[var(--border-line)] bg-[var(--bg-input)] font-mono text-[10px] text-center tabular-nums text-[var(--text-primary)]"
            />
          </label>

          {/* Tracking (Letter Spacing) */}
          <label className="grid grid-cols-[62px_1fr_44px] items-center gap-2">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Track</span>
            <input
              type="range"
              min={-4}
              max={24}
              step={0.5}
              value={selected.style.tracking}
              onChange={(e) => onUpdateSlot(selected, { tracking: Number(e.target.value) })}
              className="accent-[var(--accent)]"
            />
            <span className="font-mono text-[10px] text-right tabular-nums text-[var(--text-secondary)]">
              {selected.style.tracking > 0 ? `+${selected.style.tracking}` : selected.style.tracking}
            </span>
          </label>

          {/* Line Height */}
          <label className="grid grid-cols-[62px_1fr_44px] items-center gap-2">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Leading</span>
            <input
              type="range"
              min={0.85}
              max={2.2}
              step={0.05}
              value={selected.style.lineHeight}
              onChange={(e) => onUpdateSlot(selected, { lineHeight: Number(e.target.value) })}
              className="accent-[var(--accent)]"
            />
            <span className="font-mono text-[10px] text-right tabular-nums text-[var(--text-secondary)]">
              {selected.style.lineHeight.toFixed(2)}
            </span>
          </label>

          {/* Color & Swatches */}
          <div className="space-y-1.5">
            <span className="block font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
              Ink Color
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="color"
                aria-label="Text color"
                value={
                  /^#[0-9a-fA-F]{6}$/.test(selected.style.color)
                    ? selected.style.color
                    : '#FCF9F2'
                }
                onChange={(e) => onUpdateSlot(selected, { color: e.target.value.toUpperCase() })}
                className="h-6 w-8 border border-[var(--border-line)] bg-[var(--bg-input)] p-0.5 cursor-pointer"
              />
              {COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.color}
                  type="button"
                  title={sw.name}
                  aria-label={`${sw.name} ink`}
                  onClick={() => onUpdateSlot(selected, { color: sw.color })}
                  className={`h-5 w-5 border cursor-pointer ${
                    selected.style.color.toUpperCase() === sw.color
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                      : 'border-[var(--border-strong)]'
                  }`}
                  style={{ backgroundColor: sw.color }}
                />
              ))}
            </div>
          </div>

          {/* Position, Width, Rotation */}
          <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-[var(--border-line)]">
            <label className="block">
              <span className="block font-mono text-[8.5px] uppercase text-[var(--text-muted)] mb-0.5">
                X
              </span>
              <input
                type="number"
                value={selected.x}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) onUpdateSlot(selected, { x: Math.round(v) });
                }}
                className="w-full h-7 px-1 border border-[var(--border-line)] bg-[var(--bg-input)] font-mono text-[10px] tabular-nums text-[var(--text-primary)]"
              />
            </label>
            <label className="block">
              <span className="block font-mono text-[8.5px] uppercase text-[var(--text-muted)] mb-0.5">
                Y
              </span>
              <input
                type="number"
                value={selected.y}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) onUpdateSlot(selected, { y: Math.round(v) });
                }}
                className="w-full h-7 px-1 border border-[var(--border-line)] bg-[var(--bg-input)] font-mono text-[10px] tabular-nums text-[var(--text-primary)]"
              />
            </label>
            <label className="block">
              <span className="block font-mono text-[8.5px] uppercase text-[var(--text-muted)] mb-0.5">
                W
              </span>
              <input
                type="number"
                min={24}
                value={selected.width}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) onUpdateSlot(selected, { width: Math.max(24, Math.round(v)) });
                }}
                className="w-full h-7 px-1 border border-[var(--border-line)] bg-[var(--bg-input)] font-mono text-[10px] tabular-nums text-[var(--text-primary)]"
              />
            </label>
            <label className="block">
              <span className="block font-mono text-[8.5px] uppercase text-[var(--text-muted)] mb-0.5">
                Rot°
              </span>
              <input
                type="number"
                min={-180}
                max={180}
                value={selected.rotation}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    onUpdateSlot(selected, { rotation: Math.max(-180, Math.min(180, v)) });
                  }
                }}
                className="w-full h-7 px-1 border border-[var(--border-line)] bg-[var(--bg-input)] font-mono text-[10px] tabular-nums text-[var(--text-primary)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onUpdateSlot(selected, { x: Math.round((slideWidth - selected.width) / 2) })
              }
              className="h-7 px-2 inline-flex items-center justify-center gap-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-mono text-[9.5px] uppercase tracking-wider cursor-pointer"
            >
              <AlignCenterHorizontal className="w-3 h-3" />
              Center H
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSlot(selected, { y: Math.round((slideHeight - selected.height) / 2) })
              }
              className="h-7 px-2 inline-flex items-center justify-center gap-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-mono text-[9.5px] uppercase tracking-wider cursor-pointer"
            >
              <AlignCenterVertical className="w-3 h-3" />
              Center V
            </button>
          </div>

          {/* Optional Box Fill / Border */}
          <div className="pt-1.5 border-t border-[var(--border-line)] space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  aria-label="Box fill color"
                  value={selected.style.bgColor || '#000000'}
                  onChange={(e) => onUpdateSlot(selected, { bgColor: e.target.value })}
                  className="h-6 w-7 border border-[var(--border-line)] bg-[var(--bg-input)] p-0.5 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlot(selected, {
                      bgColor: selected.style.bgColor ? '' : '#14110E',
                    })
                  }
                  className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer"
                >
                  {selected.style.bgColor ? 'Clear Fill' : '+ Fill'}
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  aria-label="Box border color"
                  value={selected.style.borderColor || '#9A2828'}
                  onChange={(e) => onUpdateSlot(selected, { borderColor: e.target.value })}
                  className="h-6 w-7 border border-[var(--border-line)] bg-[var(--bg-input)] p-0.5 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlot(selected, {
                      borderColor: selected.style.borderColor ? '' : '#9A2828',
                    })
                  }
                  className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer"
                >
                  {selected.style.borderColor ? 'Clear Rule' : '+ Border'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="border border-dashed border-[var(--border-line)] bg-[var(--bg-subtle)] p-2.5 text-[11px] text-[var(--text-muted)]">
          Click any word directly on the slide preview to drag, resize, rotate, or restyle it — or choose a layer below.
        </div>
      )}

      {/* Layer List */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
            Slide Words ({slots.length}{customCount > 0 ? ` · ${customCount} custom` : ''})
          </span>
          {overrideCount > 0 && (
            <button
              type="button"
              onClick={onResetAllOverrides}
              className="font-mono text-[9px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              Reset all ({overrideCount})
            </button>
          )}
        </div>
        <div className="max-h-56 overflow-y-auto border border-[var(--border-line)] divide-y divide-[var(--border-line)] bg-[var(--bg-input)]">
          {slots.length === 0 ? (
            <div className="p-2 text-[11px] text-[var(--text-muted)]">
              No text layers detected on this slide yet.
            </div>
          ) : (
            slots.map((slot) => {
              const isSelected = slot.slotKey === selectedKey;
              return (
                <div
                  key={slot.slotKey}
                  className={`flex items-center gap-1.5 px-2 py-1.5 text-xs ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(slot.slotKey)}
                    className="flex-1 min-w-0 text-left cursor-pointer truncate"
                  >
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)] mr-1.5">
                      {slot.isCustom ? 'BOX' : slot.isOverridden ? 'MOD' : 'T'}
                    </span>
                    <span className={slot.hidden ? 'line-through opacity-50' : ''}>
                      {slot.label}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={slot.hidden ? `Show ${slot.label}` : `Hide ${slot.label}`}
                    onClick={() => onUpdateSlot(slot, { hidden: !slot.hidden })}
                    className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {slot.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
