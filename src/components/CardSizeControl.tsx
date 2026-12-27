import React, { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  CARD_ASPECT_OPTIONS,
  DEFAULT_CARD_SIZE_PREFS,
  type CardGridColumns,
  type CardSizePreferences,
  type CardSizePreset,
} from '../lib/cardSizePrefs';

interface CardSizeControlProps {
  prefs: CardSizePreferences;
  onChange: (next: CardSizePreferences) => void;
}

const SIZE_OPTIONS: { id: CardSizePreset; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
];

const COL_OPTIONS: CardGridColumns[] = [2, 3, 4, 5, 6];

export const CardSizeControl: React.FC<CardSizeControlProps> = ({ prefs, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-flex items-center shrink-0">
      <div
        role="group"
        aria-label="Card size"
        className="inline-flex h-9 border border-[var(--border-line)] bg-[var(--bg-input)] divide-x divide-[var(--border-line)] rounded-md overflow-hidden"
      >
        {SIZE_OPTIONS.map((opt) => {
          const active = prefs.size === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ ...prefs, size: opt.id })}
              className={`h-full px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-expanded={open}
          aria-label="Custom card grid columns and aspect ratio"
          title="Custom columns & aspect ratio"
          onClick={() => setOpen((prev) => !prev)}
          className={`h-full px-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] whitespace-nowrap cursor-pointer transition-colors ${
            prefs.size === 'custom' || open
              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
          }`}
        >
          <SlidersHorizontal className="w-3 h-3" />
          <span className="hidden sm:inline">Custom</span>
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-label="Custom card sizing options"
          className="absolute right-0 top-full mt-1.5 z-40 w-64 border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-lg p-3 space-y-3"
        >
          <div>
            <span className="block font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] mb-1.5">
              Desktop Columns
            </span>
            <div className="grid grid-cols-5 border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              {COL_OPTIONS.map((cols) => {
                const active = prefs.size === 'custom' && prefs.customCols === cols;
                return (
                  <button
                    key={cols}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...prefs, size: 'custom', customCols: cols })}
                    className={`h-7 font-mono text-[11px] tabular-nums cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {cols}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] mb-1.5">
              Media Frame Ratio
            </span>
            <div className="grid grid-cols-5 border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              {CARD_ASPECT_OPTIONS.map((opt) => {
                const active = prefs.aspect === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    title={opt.label}
                    onClick={() =>
                      onChange({ ...prefs, size: 'custom', aspect: opt.value })
                    }
                    className={`h-7 font-mono text-[10px] tabular-nums cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.value.replace('/', ':')}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-line)] pt-2">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_CARD_SIZE_PREFS)}
              className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-2.5 py-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] font-mono text-[10px] uppercase tracking-wider cursor-pointer hover:border-[var(--border-strong)]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
