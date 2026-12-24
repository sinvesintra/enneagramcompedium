import { ImagePlus, Loader2, X } from 'lucide-react';
import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import { uploadImageFile } from '../lib/firebase';
import {
  ALLOWED_UPLOAD_IMAGE_TYPES,
  FIELD_LIMITS,
  MAX_UPLOAD_IMAGE_BYTES,
  parseSafeUploadedImagePath,
} from '../lib/validation';

interface ImageInputFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  disabled?: boolean;
  uploadAllowed?: boolean;
  uploadDisabledReason?: string;
  onChange: (nextUrl: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors';

const ALLOWED_EXTENSION_REGEX = /\.(png|jpe?g|webp|gif|avif)$/i;

export function ImageInputField({
  id,
  label,
  value,
  error,
  disabled = false,
  uploadAllowed = true,
  uploadDisabledReason,
  onChange,
  onUploadingChange,
}: ImageInputFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const isUploadedPath = parseSafeUploadedImagePath(value) !== null;

  async function processFile(file: File | undefined) {
    if (!file || uploading || disabled || !uploadAllowed) return;
    setUploadError(null);

    const hasAllowedType = ALLOWED_UPLOAD_IMAGE_TYPES.includes(
      file.type.toLowerCase() as (typeof ALLOWED_UPLOAD_IMAGE_TYPES)[number],
    );
    const hasAllowedExt = ALLOWED_EXTENSION_REGEX.test(file.name);
    if (!hasAllowedType && !hasAllowedExt) {
      setUploadError('Choose a PNG, JPEG, WebP, GIF, or AVIF image.');
      return;
    }

    if (file.size === 0) {
      setUploadError('Select a non-empty image file.');
      return;
    }

    if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
      setUploadError('Image must be 4 MB or smaller.');
      return;
    }

    setUploading(true);
    onUploadingChange?.(true);
    try {
      const uploaded = await uploadImageFile(file);
      onChange(uploaded.url);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not upload image. Please try again.',
      );
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    void processFile(file);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    void processFile(file);
  }

  const displayedError = uploadError ?? error;

  return (
    <div
      onDragOver={(e) => {
        if (!disabled && !uploading && uploadAllowed) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={id} className="block text-xs font-medium text-[var(--text-secondary)]">
          {label}
        </label>
        {isUploadedPath && (
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
            Uploaded image
          </span>
        )}
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <input
            id={id}
            type="text"
            inputMode="url"
            maxLength={FIELD_LIMITS.urlMax}
            value={value}
            disabled={disabled || uploading}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            placeholder="https:// or upload an image"
            className={`${inputCls} ${value ? 'pr-8' : ''} ${
              dragOver ? 'border-[var(--accent-text)]' : ''
            }`}
          />
          {value && !disabled && !uploading && (
            <button
              type="button"
              onClick={() => {
                setUploadError(null);
                onChange('');
              }}
              aria-label="Clear image"
              title="Clear image"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          onChange={handleFileChange}
          disabled={disabled || uploading}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || uploading || !uploadAllowed}
          title={!uploadAllowed ? uploadDisabledReason ?? 'Sign in to upload files' : undefined}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
        >
          {uploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <ImagePlus className="w-3.5 h-3.5" />
              Upload
            </>
          )}
        </button>
      </div>

      <p className="mt-1 text-[11px] text-[var(--text-muted)]">
        {uploadAllowed
          ? 'Paste a public URL or upload PNG, JPEG, WebP, GIF, or AVIF (max 4 MB).'
          : uploadDisabledReason ?? 'Paste a public image URL above, or sign in to upload image files.'}
      </p>

      {displayedError && (
        <p className="mt-1 text-xs text-[var(--danger-text)]">{displayedError}</p>
      )}
    </div>
  );
}
