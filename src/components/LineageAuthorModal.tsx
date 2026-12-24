import { RotateCcw, Upload, X } from 'lucide-react';
import { type DragEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { LINEAGE_SEED_AUTHORS } from '../data/lineageSeedData';
import { uploadImageFile } from '../lib/firebase';
import {
  FIELD_LIMITS,
  LINEAGE_ERA_FOCUSES,
  getInitials,
  getSafeLineagePortraitSrc,
  sanitizeLineageAuthorInput,
  validateLineageAuthorInput,
  type LineageValidationErrors,
} from '../lib/validation';
import type {
  LineageAuthor,
  LineageAuthorInput,
  LineageEraFocus,
  PortraitFocalPoint,
} from '../types/enneagram';

const MAX_PICKED_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

interface LineageAuthorModalProps {
  author: LineageAuthor | null;
  saving: boolean;
  onClose: () => void;
  onSave: (input: LineageAuthorInput) => Promise<void>;
}

export function getFocalObjectClass(focal: PortraitFocalPoint): string {
  if (focal === 'top') return 'object-top';
  if (focal === 'center') return 'object-center';
  return 'object-[50%_20%]';
}

async function compressPortraitFile(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  try {
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.86),
    );
    if (!blob) return file;
    const safeName = file.name.replace(/\.[^.]+$/, '') || 'portrait';
    return new File([blob], `${safeName}.jpg`, { type: 'image/jpeg' });
  } finally {
    bitmap.close();
  }
}

export function LineageAuthorModal({
  author,
  saving,
  onClose,
  onSave,
}: LineageAuthorModalProps) {
  const isEditing = Boolean(author);
  const seedMatch = author ? LINEAGE_SEED_AUTHORS.find((s) => s.id === author.id) ?? null : null;

  const [period, setPeriod] = useState(author?.period ?? '');
  const [authorName, setAuthorName] = useState(author?.authorName ?? '');
  const [roleTitle, setRoleTitle] = useState(author?.roleTitle ?? '');
  const [summary, setSummary] = useState(author?.summary ?? '');
  const [eraFocus, setEraFocus] = useState<LineageEraFocus>(
    author?.eraFocus ?? 'Process & Cosmology',
  );
  const [isMajorShift, setIsMajorShift] = useState(Boolean(author?.isMajorShift));
  const [portraitUrl, setPortraitUrl] = useState(author?.portraitUrl ?? '');
  const [portraitFocal, setPortraitFocal] = useState<PortraitFocalPoint>(
    author?.portraitFocal ?? 'face',
  );
  const [principalSources, setPrincipalSources] = useState(author?.principalSources ?? '');
  const [definition, setDefinition] = useState(author?.definition ?? '');
  const [foundationalConcepts, setFoundationalConcepts] = useState(
    author?.foundationalConcepts ?? '',
  );
  const [methodology, setMethodology] = useState(author?.methodology ?? '');
  const [process, setProcess] = useState(author?.process ?? '');
  const [contributionAndLimitations, setContributionAndLimitations] = useState(
    author?.contributionAndLimitations ?? '',
  );

  const [errors, setErrors] = useState<LineageValidationErrors>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving && !uploading) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving, uploading]);

  async function handleFileSelected(file: File | null | undefined) {
    if (!file) return;
    setUploadError(null);
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      setUploadError('Choose a PNG, JPG, or WEBP portrait image.');
      return;
    }
    if (file.size > MAX_PICKED_IMAGE_BYTES) {
      setUploadError('Portrait file must be 5 MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      const processed = await compressPortraitFile(file);
      const result = await uploadImageFile(processed);
      setPortraitUrl(result.url);
      setErrors((prev) => ({ ...prev, portraitUrl: undefined }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not upload portrait image.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFileSelected(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const draft: LineageAuthorInput = {
      period,
      authorName,
      roleTitle,
      summary,
      eraFocus,
      isMajorShift,
      portraitUrl,
      portraitFocal,
      principalSources,
      definition,
      foundationalConcepts,
      methodology,
      process,
      contributionAndLimitations,
    };
    const nextErrors = validateLineageAuthorInput(draft);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError('Please fix the highlighted fields before saving.');
      return;
    }
    setErrors({});
    try {
      await onSave(sanitizeLineageAuthorInput(draft));
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save author entry.');
    }
  }

  const safePreviewSrc = portraitUrl.trim() ? getSafeLineagePortraitSrc(portraitUrl) : null;
  const initials = getInitials(authorName || 'Author');

  return (
    <div
      className="backdrop-enter fixed inset-0 z-[55] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lineage-author-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !uploading) onClose();
      }}
    >
      <div className="modal-enter bg-[var(--bg-surface)] border border-[var(--border-line)] w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-line)] flex items-start justify-between gap-4 shrink-0">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent-text)]">
              Archival Lineage · Owner Editor
            </p>
            <h2
              id="lineage-author-modal-title"
              className="mt-1 font-masthead text-2xl font-bold text-[var(--text-primary)] leading-[1.15] text-balance"
            >
              {isEditing ? `Edit ${author?.authorName}` : 'Add Author Contribution'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || uploading}
            aria-label="Close editor"
            className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form id="lineage-author-form" onSubmit={(e) => void handleSubmit(e)} className="overflow-y-auto px-6 py-5 space-y-6 flex-1">
          {submitError && (
            <div className="p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
              {submitError}
            </div>
          )}

          {/* Author Portrait Uploader */}
          <div className="p-4 bg-[var(--bg-section)] border border-[var(--border-line)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Author Portrait
              </p>
              <div className="flex items-center gap-2">
                {seedMatch && portraitUrl !== seedMatch.portraitUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPortraitUrl(seedMatch.portraitUrl);
                      setPortraitFocal(seedMatch.portraitFocal);
                      setUploadError(null);
                    }}
                    className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset portrait
                  </button>
                )}
                {portraitUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPortraitUrl('');
                      setUploadError(null);
                    }}
                    className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                  >
                    Remove portrait
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-4 items-start">
              {/* Preview */}
              <div className="mx-auto sm:mx-0">
                <div className="w-28 h-32 border border-[var(--border-strong)] bg-[var(--bg-bar)] overflow-hidden flex items-center justify-center">
                  {safePreviewSrc ? (
                    <img
                      src={safePreviewSrc}
                      alt={authorName || 'Author portrait preview'}
                      className={`w-full h-full object-cover sepia-[0.4] contrast-[1.05] brightness-[0.98] ${getFocalObjectClass(portraitFocal)}`}
                    />
                  ) : (
                    <span className="font-masthead text-2xl font-bold text-[var(--text-muted)] tracking-wider">
                      {initials}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-center font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                  Archival preview
                </p>
              </div>

              {/* Uploader Controls */}
              <div className="space-y-3">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`border border-dashed p-3.5 transition-colors text-center ${
                    isDragging
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                  />
                  <p className="text-xs text-[var(--text-secondary)]">
                    Drag and drop a portrait here, or{' '}
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 font-medium text-[var(--accent-text)] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3 h-3" />
                      {uploading ? 'Optimizing & uploading...' : 'choose file'}
                    </button>
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                    PNG, JPG, or WEBP up to 5 MB · Automatically resized for archival sharpness
                  </p>
                </div>

                {uploadError && (
                  <p className="text-xs text-[var(--danger-text)]">{uploadError}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                  <div>
                    <label
                      htmlFor="lineage-portrait-url"
                      className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-1"
                    >
                      Or Image URL / Path
                    </label>
                    <input
                      id="lineage-portrait-url"
                      type="text"
                      value={portraitUrl}
                      onChange={(e) => setPortraitUrl(e.target.value)}
                      placeholder="https://... or /assets/lineage/..."
                      className="w-full h-9 px-3 text-xs bg-[var(--bg-surface)] border border-[var(--border-line)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                    {errors.portraitUrl && (
                      <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.portraitUrl}</p>
                    )}
                  </div>

                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
                      Framing
                    </p>
                    <div className="inline-flex border border-[var(--border-line)] bg-[var(--bg-surface)]">
                      {(['face', 'top', 'center'] as const).map((pt) => (
                        <button
                          key={pt}
                          type="button"
                          onClick={() => setPortraitFocal(pt)}
                          className={`h-9 px-2.5 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                            portraitFocal === pt
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {pt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Core Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lineage-period"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-1"
              >
                Period *
              </label>
              <input
                id="lineage-period"
                type="text"
                value={period}
                maxLength={FIELD_LIMITS.lineagePeriodMax}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="e.g. 1910s–1920s"
                className="w-full h-10 px-3 text-sm bg-[var(--bg-section)] border border-[var(--border-line)] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:border-[var(--accent)]"
              />
              {errors.period && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.period}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="lineage-author-name"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-1"
              >
                Author Name *
              </label>
              <input
                id="lineage-author-name"
                type="text"
                value={authorName}
                maxLength={FIELD_LIMITS.lineageAuthorNameMax}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. G. I. Gurdjieff"
                className="w-full h-10 px-3 text-sm bg-[var(--bg-section)] border border-[var(--border-line)] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:border-[var(--accent)]"
              />
              {errors.authorName && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.authorName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="lineage-role-title"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-1"
              >
                Role / Paradigm Title *
              </label>
              <input
                id="lineage-role-title"
                type="text"
                value={roleTitle}
                maxLength={FIELD_LIMITS.lineageRoleTitleMax}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. The Universal Diagram of Process"
                className="w-full h-10 px-3 text-sm bg-[var(--bg-section)] border border-[var(--border-line)] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:border-[var(--accent)]"
              />
              {errors.roleTitle && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.roleTitle}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="lineage-era-focus"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-1"
              >
                Era / Focus
              </label>
              <select
                id="lineage-era-focus"
                value={eraFocus}
                onChange={(e) => setEraFocus(e.target.value as LineageEraFocus)}
                className="w-full h-10 px-3 text-sm bg-[var(--bg-section)] border border-[var(--border-line)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              >
                {LINEAGE_ERA_FOCUSES.map((focus) => (
                  <option key={focus} value={focus}>
                    {focus}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="lineage-summary"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-1"
              >
                One-Line Timeline Summary
              </label>
              <input
                id="lineage-summary"
                type="text"
                value={summary}
                maxLength={FIELD_LIMITS.lineageSummaryMax}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Concise takeaway shown beneath the author's title on the timeline."
                className="w-full h-10 px-3 text-sm bg-[var(--bg-section)] border border-[var(--border-line)] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:border-[var(--accent)]"
              />
              {errors.summary && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.summary}</p>
              )}
            </div>

            <label className="flex items-start gap-3 p-3 border border-[var(--border-line)] bg-[var(--bg-section)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isMajorShift}
                onChange={(e) => setIsMajorShift(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
              />
              <div>
                <span className="block text-sm font-medium text-[var(--text-primary)]">
                  Major Paradigm Shift
                </span>
                <span className="block text-xs text-[var(--text-muted)]">
                  Displays a larger ringed node marker on the central axis (e.g. Gurdjieff, Ichazo, Luckovich).
                </span>
              </div>
            </label>

            <div>
              <label
                htmlFor="lineage-sources"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-1"
              >
                Principal Source(s) / Works
              </label>
              <textarea
                id="lineage-sources"
                rows={2}
                value={principalSources}
                maxLength={FIELD_LIMITS.lineageSourcesMax}
                onChange={(e) => setPrincipalSources(e.target.value)}
                placeholder="e.g. In Search of the Miraculous (1949)"
                className="w-full px-3 py-2 text-sm bg-[var(--bg-section)] border border-[var(--border-line)] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:border-[var(--accent)] resize-y"
              />
              {errors.principalSources && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.principalSources}</p>
              )}
            </div>
          </div>

          {/* 5 Analytical Dimensions */}
          <div className="pt-4 border-t border-[var(--border-line)] space-y-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent-text)]">
              Five Analytical Dimensions
            </p>

            {(
              [
                [
                  'lineage-definition',
                  '1. Definition',
                  'What the Enneagram means in this author’s framework.',
                  definition,
                  setDefinition,
                  errors.definition,
                ],
                [
                  'lineage-concepts',
                  '2. Foundational Concepts',
                  'Principal terms, categories, and structural distinctions.',
                  foundationalConcepts,
                  setFoundationalConcepts,
                  errors.foundationalConcepts,
                ],
                [
                  'lineage-methodology',
                  '3. Methodology',
                  'How the author investigates, classifies, or interprets.',
                  methodology,
                  setMethodology,
                  errors.methodology,
                ],
                [
                  'lineage-process',
                  '4. Process',
                  'How the system operates, develops, or transforms.',
                  process,
                  setProcess,
                  errors.process,
                ],
                [
                  'lineage-contribution',
                  '5. Contribution & Limitations',
                  'What they added—and what should NOT be attributed to them.',
                  contributionAndLimitations,
                  setContributionAndLimitations,
                  errors.contributionAndLimitations,
                ],
              ] as const
            ).map(([id, label, hint, value, setter, fieldErr]) => (
              <div key={id}>
                <label
                  htmlFor={id}
                  className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-primary)] mb-0.5"
                >
                  {label}
                </label>
                <p className="text-[11px] text-[var(--text-muted)] mb-1.5">{hint}</p>
                <textarea
                  id={id}
                  rows={3}
                  value={value}
                  maxLength={FIELD_LIMITS.lineageDimensionMax}
                  onChange={(e) => setter(e.target.value)}
                  className="w-full px-3 py-2 text-sm leading-relaxed bg-[var(--bg-section)] border border-[var(--border-line)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-y"
                />
                {fieldErr && <p className="mt-1 text-xs text-[var(--danger-text)]">{fieldErr}</p>}
              </div>
            ))}
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={saving || uploading}
            className="h-9 px-4 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="lineage-author-form"
            disabled={saving || uploading}
            className="h-9 px-5 text-xs font-mono uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Author'}
          </button>
        </div>
      </div>
    </div>
  );
}
