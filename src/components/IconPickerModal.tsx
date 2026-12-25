import { Check, ImagePlus, RotateCcw, Search, Upload, X } from 'lucide-react';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ICON_PRESETS,
  SLOT_MAP,
  isSafeCustomIconSrc,
  type IconValue,
  type PresetCategory,
  type SiteIconSlotId,
} from '../lib/iconStore';
import { IconGlyph } from './SiteIcon';

const CATEGORIES: ReadonlyArray<'All' | PresetCategory> = [
  'All',
  'Geometric',
  'Ideas',
  'Structure',
  'Energy',
  'Editorial',
  'Interface',
];

const MAX_UPLOAD_BYTES = 500 * 1024;

interface IconPickerModalProps {
  slotId: SiteIconSlotId;
  currentValue: IconValue;
  onSelect: (value: IconValue) => void;
  onReset: () => void;
  onClose: () => void;
}

export function IconPickerModal({
  slotId,
  currentValue,
  onSelect,
  onReset,
  onClose,
}: IconPickerModalProps) {
  const slot = SLOT_MAP[slotId];
  const [mode, setMode] = useState<'presets' | 'custom'>(
    currentValue.kind === 'image' ? 'custom' : 'presets',
  );
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | PresetCategory>('All');
  const [urlInput, setUrlInput] = useState(
    currentValue.kind === 'image' && !currentValue.src.startsWith('data:')
      ? currentValue.src
      : '',
  );
  const [nameInput, setNameInput] = useState(
    currentValue.kind === 'image' ? currentValue.name ?? '' : '',
  );
  const [previewSrc, setPreviewSrc] = useState(
    currentValue.kind === 'image' ? currentValue.src : '',
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filteredPresets = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ICON_PRESETS.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (!needle) return true;
      return (
        p.label.toLowerCase().includes(needle) ||
        p.category.toLowerCase().includes(needle) ||
        p.id.toLowerCase().includes(needle)
      );
    });
  }, [category, query]);

  const isDefault =
    currentValue.kind === 'preset' &&
    slot.defaultValue.kind === 'preset' &&
    currentValue.id === slot.defaultValue.id;

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/i.test(file.type)) {
      setUploadError('Please choose a PNG, JPG, WebP, GIF, or SVG file.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Image must be 500 KB or smaller so it saves reliably in your browser.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!isSafeCustomIconSrc(result)) {
        setUploadError('Could not load that image format safely.');
        return;
      }
      setUploadError(null);
      setPreviewSrc(result);
      setUrlInput('');
      setNameInput(file.name.replace(/\.[^.]+$/, '').slice(0, 48));
    };
    reader.onerror = () => setUploadError('Failed to read the selected file.');
    reader.readAsDataURL(file);
  }

  function handleApplyCustom() {
    const candidate = (previewSrc || urlInput).trim();
    if (!isSafeCustomIconSrc(candidate)) {
      setUploadError('Upload a file or enter a valid https:// image URL first.');
      return;
    }
    onSelect({
      kind: 'image',
      src: candidate,
      name: nameInput.trim() || undefined,
    });
    onClose();
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="icon-picker-title"
        className="modal-enter w-full max-w-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl flex flex-col max-h-[88vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              Change Icon · {slot.group}
            </p>
            <h2
              id="icon-picker-title"
              className="mt-0.5 font-masthead text-xl font-bold text-[var(--text-primary)] leading-tight"
            >
              {slot.label}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{slot.location}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close icon picker"
            className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-5 pt-3 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setMode('presets')}
              className={`relative pb-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                mode === 'presets'
                  ? 'text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Icon Library ({ICON_PRESETS.length})
              {mode === 'presets' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--accent)]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`relative pb-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                mode === 'custom'
                  ? 'text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Upload / Image URL
              {mode === 'custom' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--accent)]"
                />
              )}
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 pb-2 text-xs text-[var(--text-muted)]">
            <span>Current:</span>
            <span className="w-7 h-7 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
              <IconGlyph value={currentValue} className="w-4 h-4" strokeWidth={1.5} />
            </span>
          </div>
        </div>

        {/* Body */}
        {mode === 'presets' ? (
          <div className="flex flex-col flex-1 min-h-0">
            <div className="p-4 border-b border-[var(--border-line)] bg-[var(--bg-surface)] space-y-3 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search icons by name or theme..."
                  className="w-full h-9 pl-9 pr-8 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider border transition-colors cursor-pointer ${
                      category === cat
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                        : 'border-[var(--border-line)] bg-[var(--bg-bar)]/50 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-y-auto p-4 grid grid-cols-3 sm:grid-cols-5 gap-2.5">
              {filteredPresets.map((preset) => {
                const selected =
                  currentValue.kind === 'preset' && currentValue.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelect({ kind: 'preset', id: preset.id });
                      onClose();
                    }}
                    className={`group relative flex flex-col items-center justify-center gap-2 p-3 border text-center transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-1 right-1 text-[var(--accent-text)]">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <IconGlyph
                      value={{ kind: 'preset', id: preset.id }}
                      className="w-6 h-6"
                      strokeWidth={1.45}
                    />
                    <span className="font-mono text-[9.5px] leading-tight text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
              {filteredPresets.length === 0 && (
                <p className="col-span-full py-10 text-center text-xs text-[var(--text-muted)]">
                  No icons match "{query}".
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4 overflow-y-auto">
            <div className="flex flex-col sm:flex-row items-center gap-5 border border-[var(--border-line)] bg-[var(--bg-bar)]/50 p-4">
              <div className="w-16 h-16 shrink-0 border border-[var(--border-line)] bg-[var(--bg-surface)] flex items-center justify-center text-[var(--accent-text)]">
                {previewSrc && isSafeCustomIconSrc(previewSrc) ? (
                  <img
                    src={previewSrc}
                    alt="Icon preview"
                    className="w-10 h-10 object-contain"
                  />
                ) : (
                  <ImagePlus className="w-6 h-6 text-[var(--text-muted)]" strokeWidth={1.4} />
                )}
              </div>
              <div className="text-center sm:text-left space-y-2">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Upload a crisp PNG, SVG, WebP, or JPG icon (max 500 KB), or paste an image URL below.
                </p>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Choose file
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg,.png,.jpg,.jpeg,.webp"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Or paste image URL
                </span>
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    const next = e.target.value;
                    setUrlInput(next);
                    setUploadError(null);
                    if (isSafeCustomIconSrc(next)) {
                      setPreviewSrc(next.trim());
                    } else if (!next.trim()) {
                      setPreviewSrc('');
                    }
                  }}
                  placeholder="https://example.com/icon.svg"
                  className="w-full h-9 px-3 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Label (optional)
                </span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={60}
                  placeholder="e.g., Custom crest"
                  className="w-full h-9 px-3 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </label>
            </div>

            {uploadError && (
              <p className="p-2.5 text-xs bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[var(--danger-text)]">
                {uploadError}
              </p>
            )}

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={handleApplyCustom}
                className="h-9 px-4 font-mono text-[10.5px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer transition-colors"
              >
                Use custom icon
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={isDefault}
            onClick={() => {
              onReset();
              onClose();
            }}
            className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset to default
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
