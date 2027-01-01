import { ExternalLink, Globe, Lock, Plus, Trash2, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  CATEGORIES,
  CORE_TYPES,
  FIELD_LIMITS,
  GUT_TYPES,
  HEAD_TYPES,
  HEART_TYPES,
  INSTINCTS,
  TRIAD_POINT_GROUPS,
  TRIFIX_REGEX,
  VERIFICATION_STATUS_META,
  buildTrifixWingsString,
  extractYouTubeId,
  formatTrifix,
  getCenterForType,
  getDefaultVerificationStatusForCategory,
  getSafeHref,
  getValidWingsForCore,
  parseTrifixWings,
  resolveEntryVerificationStatus,
  validateEntryInput,
  type EntryValidationErrors,
} from '../lib/validation';
import type {
  ContentVisibility,
  CoreType,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryCategory,
  EntryVerificationStatus,
  EntryVisibility,
  InstinctStacking,
  WingType,
} from '../types/enneagram';
import { ImageInputField } from './ImageInputField';
import { PortraitImage } from './PortraitImage';
import {
  FIXATION_STEP_CODES,
  type FixationStepCode,
  MOVEMENT_LINES,
  buildFixationStepsString,
  buildWingsOfMovementString,
  getOrderedFixesFromEntry,
  getValidWingsForPoint,
  parseFixationSteps,
  parseWingsOfMovement,
} from '../lib/movementTheory';

interface EntryFormModalProps {
  initialEntry: EnneagramEntry | null;
  prefill?: EnneagramEntryInput | null;
  defaultVisibility?: EntryVisibility;
  titleOverride?: string;
  submitLabelOverride?: string;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (data: EnneagramEntryInput) => Promise<void>;
}

function buildDefaultForm(
  entry: EnneagramEntry | null,
  prefill?: EnneagramEntryInput | null,
  defaultVisibility: EntryVisibility = 'draft',
): EnneagramEntryInput {
  if (entry) {
    return {
      name: entry.name,
      subtitle: entry.subtitle,
      category: entry.category,
      imageUrl: entry.imageUrl,
      core: entry.core,
      wing: entry.wing,
      trifix: entry.trifix,
      trifixWings: entry.trifixWings ?? '',
      instincts: entry.instincts,
      expandedInstincts: entry.expandedInstincts ?? '',
      wingsOfMovement: entry.wingsOfMovement ?? '',
      fixationSteps: entry.fixationSteps ?? '',
      typingVideoUrl: entry.typingVideoUrl,
      videoVisibility: entry.videoVisibility ?? 'public',
      videoTimestamps: Array.isArray(entry.videoTimestamps)
        ? entry.videoTimestamps.map((clip) => ({ ...clip }))
        : [],
      coreEvidence: entry.coreEvidence ?? '',
      trifixEvidence: entry.trifixEvidence ?? '',
      subtypeNotes: entry.subtypeNotes,
      sourceCredit: entry.sourceCredit,
      notes: entry.notes,
      visibility: entry.visibility,
      verificationStatus: entry.verificationStatus ?? '',
    };
  }
  if (prefill) {
    return {
      ...prefill,
      trifixWings: prefill.trifixWings ?? '',
      expandedInstincts: prefill.expandedInstincts ?? '',
      wingsOfMovement: prefill.wingsOfMovement ?? '',
      fixationSteps: prefill.fixationSteps ?? '',
      videoVisibility: prefill.videoVisibility ?? 'admin_only',
      videoTimestamps: Array.isArray(prefill.videoTimestamps)
        ? prefill.videoTimestamps.map((clip) => ({ ...clip }))
        : [],
      coreEvidence: prefill.coreEvidence ?? '',
      trifixEvidence: prefill.trifixEvidence ?? '',
      visibility: prefill.visibility ?? defaultVisibility,
      verificationStatus: prefill.verificationStatus ?? '',
    };
  }
  return {
    name: '',
    subtitle: '',
    category: 'Public Figure',
    imageUrl: '',
    core: '4',
    wing: '5',
    trifix: '',
    trifixWings: '',
    instincts: 'sx/sp',
    expandedInstincts: '',
    wingsOfMovement: '',
    fixationSteps: '',
    typingVideoUrl: '',
    videoVisibility: 'admin_only',
    videoTimestamps: [],
    coreEvidence: '',
    trifixEvidence: '',
    subtypeNotes: '',
    sourceCredit: '',
    notes: '',
    visibility: defaultVisibility,
    verificationStatus: '',
  };
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors';

export function EntryFormModal({
  initialEntry,
  prefill,
  defaultVisibility = 'draft',
  titleOverride,
  submitLabelOverride,
  saving,
  serverError,
  onClose,
  onSubmit,
}: EntryFormModalProps) {
  const [form, setForm] = useState<EnneagramEntryInput>(() =>
    buildDefaultForm(initialEntry, prefill, defaultVisibility),
  );
  const [errors, setErrors] = useState<EntryValidationErrors>({});
  const [imageUploading, setImageUploading] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving && !imageUploading) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, saving, imageUploading]);

  const validWings = getValidWingsForCore(form.core);
  const detectedYouTubeId = extractYouTubeId(form.typingVideoUrl);
  const safeVideoHref = getSafeHref(form.typingVideoUrl);

  const trifixChars = form.trifix.trim().split('') as CoreType[];
  const selectedHeart: '' | CoreType = trifixChars.find((d) => HEART_TYPES.includes(d)) ?? '';
  const selectedHead: '' | CoreType = trifixChars.find((d) => HEAD_TYPES.includes(d)) ?? '';
  const selectedGut: '' | CoreType = trifixChars.find((d) => GUT_TYPES.includes(d)) ?? '';
  const isCoreOnly = form.trifix.trim() === '';
  const parsedFixWings = parseTrifixWings(form.trifixWings);
  const orderedFixes = getOrderedFixesFromEntry(
    form.trifix.trim() || form.core,
    form.trifix.trim()
      ? form.trifixWings
      : form.wing
        ? `${form.core}w${form.wing}`
        : form.core,
  );
  const parsedWom = parseWingsOfMovement(form.wingsOfMovement);
  const parsedSteps = parseFixationSteps(form.fixationSteps);

  function handleWomWingChange(fix: CoreType, slot: 'first' | 'second', wing: WingType) {
    const current = parsedWom[fix] ?? { firstWing: '', secondWing: '' };
    const next = {
      ...parsedWom,
      [fix]: slot === 'first' ? { ...current, firstWing: wing } : { ...current, secondWing: wing },
    };
    setForm((prev) => ({
      ...prev,
      wingsOfMovement: buildWingsOfMovementString(orderedFixes, next),
    }));
  }

  function handleFixationStepChange(
    fix: CoreType,
    slot: 'start' | 'end',
    step: FixationStepCode | '',
  ) {
    const current = parsedSteps[fix] ?? { start: '', end: '' };
    const next = {
      ...parsedSteps,
      [fix]: slot === 'start' ? { ...current, start: step } : { ...current, end: step },
    };
    setForm((prev) => ({
      ...prev,
      fixationSteps: buildFixationStepsString(orderedFixes, next),
    }));
  }

  function buildPartialOrFullTrifix(
    coreType: CoreType,
    byCenter: Record<'Heart' | 'Head' | 'Gut', '' | CoreType>,
  ): string {
    const coreCenter = getCenterForType(coreType);
    const centerOrder: Array<'Heart' | 'Head' | 'Gut'> =
      coreCenter === 'Heart'
        ? ['Heart', 'Head', 'Gut']
        : coreCenter === 'Head'
          ? ['Head', 'Heart', 'Gut']
          : ['Gut', 'Heart', 'Head'];
    return centerOrder.map((c) => byCenter[c]).filter(Boolean).join('');
  }

  function handleCoreChange(nextCore: CoreType) {
    const allowedWings = getValidWingsForCore(nextCore);
    const nextWing: WingType =
      form.wing && allowedWings.includes(form.wing as CoreType) ? form.wing : '';

    if (form.trifix.trim() === '') {
      setForm((prev) => ({
        ...prev,
        core: nextCore,
        wing: nextWing,
        trifix: '',
        trifixWings: '',
      }));
      return;
    }

    const nextCenter = getCenterForType(nextCore);
    const nextByCenter: Record<'Heart' | 'Head' | 'Gut', '' | CoreType> = {
      Heart: nextCenter === 'Heart' ? nextCore : selectedHeart,
      Head: nextCenter === 'Head' ? nextCore : selectedHead,
      Gut: nextCenter === 'Gut' ? nextCore : selectedGut,
    };
    const nextTrifix = buildPartialOrFullTrifix(nextCore, nextByCenter);
    const nextWingsMap = { ...parsedFixWings, [nextCenter]: nextWing };

    setForm((prev) => ({
      ...prev,
      core: nextCore,
      wing: nextWing,
      trifix: nextTrifix,
      trifixWings: TRIFIX_REGEX.test(nextTrifix)
        ? buildTrifixWingsString(nextTrifix, nextWingsMap)
        : '',
    }));
  }

  function handleCoreWingChange(nextWing: WingType) {
    if (form.trifix.trim() === '') {
      setForm((prev) => ({
        ...prev,
        wing: nextWing,
        trifixWings: '',
      }));
      return;
    }
    const coreCenter = getCenterForType(form.core);
    const nextWingsMap = { ...parsedFixWings, [coreCenter]: nextWing };
    setForm((prev) => ({
      ...prev,
      wing: nextWing,
      trifixWings: TRIFIX_REGEX.test(prev.trifix)
        ? buildTrifixWingsString(prev.trifix, nextWingsMap)
        : '',
    }));
  }

  function handleClearTrifix() {
    setForm((prev) => ({
      ...prev,
      trifix: '',
      trifixWings: '',
    }));
    setErrors((prev) => {
      if (!prev.trifix && !prev.trifixWings) return prev;
      const next = { ...prev };
      delete next.trifix;
      delete next.trifixWings;
      return next;
    });
  }

  function handleCenterFixChange(center: 'Heart' | 'Head' | 'Gut', value: '' | CoreType) {
    const coreCenter = getCenterForType(form.core);
    const nextByCenter: Record<'Heart' | 'Head' | 'Gut', '' | CoreType> = {
      Heart: selectedHeart,
      Head: selectedHead,
      Gut: selectedGut,
      [center]: value,
    };
    // When starting a trifix from core-only mode by picking another center, include the active core type in its own center automatically
    if (value && isCoreOnly && coreCenter !== center && !nextByCenter[coreCenter]) {
      nextByCenter[coreCenter] = form.core;
    }
    const nextTrifix = buildPartialOrFullTrifix(form.core, nextByCenter);
    const existingWing = parsedFixWings[center];
    const keptWing: WingType =
      value && existingWing && getValidWingsForCore(value).includes(existingWing)
        ? existingWing
        : '';
    const nextWingsMap = { ...parsedFixWings, [center]: keptWing };
    if (value && isCoreOnly && coreCenter !== center && form.wing) {
      nextWingsMap[coreCenter] = form.wing as CoreType;
    }
    const isCoreCenter = coreCenter === center;

    setForm((prev) => ({
      ...prev,
      core: isCoreCenter && value ? value : prev.core,
      wing: isCoreCenter ? keptWing : prev.wing,
      trifix: nextTrifix,
      trifixWings: TRIFIX_REGEX.test(nextTrifix)
        ? buildTrifixWingsString(nextTrifix, nextWingsMap)
        : '',
    }));
  }

  function handleCenterFixWingChange(center: 'Heart' | 'Head' | 'Gut', wing: WingType) {
    if (!TRIFIX_REGEX.test(form.trifix)) return;
    const nextWingsMap = { ...parsedFixWings, [center]: wing };
    const isCoreCenter = getCenterForType(form.core) === center;
    setForm((prev) => ({
      ...prev,
      wing: isCoreCenter ? wing : prev.wing,
      trifixWings: buildTrifixWingsString(prev.trifix, nextWingsMap),
    }));
  }

  const videoTimestamps = form.videoTimestamps ?? [];

  function handleAddTimestamp() {
    if (videoTimestamps.length >= FIELD_LIMITS.videoTimestampsMaxCount) return;
    setForm((prev) => ({
      ...prev,
      videoTimestamps: [...(prev.videoTimestamps ?? []), { time: '', label: '', note: '' }],
    }));
  }

  function handleUpdateTimestamp(
    index: number,
    field: 'time' | 'label' | 'note',
    value: string,
  ) {
    setForm((prev) => {
      const next = [...(prev.videoTimestamps ?? [])];
      const existing = next[index] ?? { time: '', label: '' };
      next[index] = { ...existing, [field]: value };
      return { ...prev, videoTimestamps: next };
    });
  }

  function handleRemoveTimestamp(index: number) {
    setForm((prev) => ({
      ...prev,
      videoTimestamps: (prev.videoTimestamps ?? []).filter((_, idx) => idx !== index),
    }));
  }

  function handleToggleTimestampTriadPoint(index: number, point: string) {
    setForm((prev) => {
      const next = [...(prev.videoTimestamps ?? [])];
      const existing = next[index] ?? { time: '', label: '' };
      const current = existing.triadPoints ?? [];
      const updated = current.includes(point)
        ? current.filter((item) => item !== point)
        : [...current, point];
      next[index] = { ...existing, triadPoints: updated };
      return { ...prev, videoTimestamps: next };
    });
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const validationErrors = validateEntryInput(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    await onSubmit(form);
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !imageUploading) onClose();
      }}
    >
      <div className="modal-enter rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-line)] w-full max-w-2xl max-h-[94dvh] sm:max-h-[92dvh] overflow-y-auto surface-elevation">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface-elevated)] border-b border-[var(--border-line)] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-2">
          <h2 id="entry-form-title" className="font-serif text-xl font-medium text-[var(--text-primary)]">
            {titleOverride ?? (initialEntry ? 'Edit Entry' : 'New Entry')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || imageUploading}
            aria-label="Close"
            className="p-1.5 rounded-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
          {serverError && (
            <div className="p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            <div className="sm:col-span-4">
              <PortraitImage
                src={form.imageUrl}
                name={form.name || '?'}
                aspectClass="aspect-square"
                eager
              />
            </div>
            <div className="sm:col-span-8 space-y-4">
              <div>
                <label htmlFor="entry-name" className="block text-xs text-[var(--text-secondary)] mb-1.5">
                  Name *
                </label>
                <input
                  id="entry-name"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.nameMax}
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  className={inputCls}
                />
                {errors.name && <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.name}</p>}
              </div>

              <ImageInputField
                id="entry-image"
                label="Portrait Image"
                value={form.imageUrl}
                error={errors.imageUrl}
                disabled={saving}
                onChange={(nextUrl) => setForm((prev) => ({ ...prev, imageUrl: nextUrl }))}
                onUploadingChange={setImageUploading}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="entry-subtitle" className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Role / Title
              </label>
              <input
                id="entry-subtitle"
                type="text"
                maxLength={FIELD_LIMITS.subtitleMax}
                value={form.subtitle}
                onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                className={inputCls}
              />
              {errors.subtitle && <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.subtitle}</p>}
            </div>

            <div>
              <label htmlFor="entry-category" className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Category
              </label>
              <select
                id="entry-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value as EntryCategory }))
                }
                className={inputCls}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-line)] grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="entry-core" className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Core *
              </label>
              <select
                id="entry-core"
                value={form.core}
                onChange={(e) => handleCoreChange(e.target.value as CoreType)}
                className={`${inputCls} font-mono`}
              >
                {CORE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="entry-wing" className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Wing
              </label>
              <select
                id="entry-wing"
                value={form.wing}
                onChange={(e) => handleCoreWingChange(e.target.value as WingType)}
                className={`${inputCls} font-mono`}
              >
                <option value="">None</option>
                {validWings.map((w) => (
                  <option key={w} value={w}>
                    {form.core}w{w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="entry-instincts" className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Instincts *
              </label>
              <select
                id="entry-instincts"
                value={form.instincts}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    instincts: e.target.value as InstinctStacking,
                  }))
                }
                className={`${inputCls} font-mono`}
              >
                {INSTINCTS.map((inst) => (
                  <option key={inst} value={inst}>
                    {inst}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label htmlFor="entry-trifix" className="block text-xs text-[var(--text-secondary)]">
                Three-type pattern <span className="text-[var(--text-muted)]">(optional — leave blank for core only)</span>
              </label>
              <div className="flex items-center gap-2.5">
                {form.trifix.trim() ? (
                  <>
                    <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                      {formatTrifix(form.trifix, form.trifixWings)}
                    </span>
                    <button
                      type="button"
                      onClick={handleClearTrifix}
                      className="text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                    >
                      Clear (Core only)
                    </button>
                  </>
                ) : (
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Core only
                  </span>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-start">
              <div>
                <span className="block text-[11px] text-[var(--text-muted)] mb-1">Pattern number</span>
                <input
                  id="entry-trifix"
                  type="text"
                  maxLength={3}
                  value={form.trifix}
                  onChange={(e) => {
                    const nextTrifix = e.target.value.replace(/[^1-9]/g, '').slice(0, 3);
                    setForm((prev) => ({
                      ...prev,
                      trifix: nextTrifix,
                      trifixWings: TRIFIX_REGEX.test(nextTrifix)
                        ? buildTrifixWingsString(nextTrifix, parsedFixWings)
                        : '',
                    }));
                  }}
                  placeholder="Optional (e.g. 479)"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              {(
                [
                  { center: 'Heart' as const, types: HEART_TYPES, value: selectedHeart },
                  { center: 'Head' as const, types: HEAD_TYPES, value: selectedHead },
                  { center: 'Gut' as const, types: GUT_TYPES, value: selectedGut },
                ] as const
              ).map(({ center, types, value }) => {
                const fixWing = value ? parsedFixWings[center] : '';
                const fixValidWings = value ? getValidWingsForCore(value) : [];
                return (
                  <div key={center} className="space-y-1.5">
                    <span className="block text-[11px] text-[var(--text-muted)]">{center}</span>
                    <select
                      aria-label={`${center} type`}
                      value={value}
                      onChange={(e) => handleCenterFixChange(center, e.target.value as '' | CoreType)}
                      className={`${inputCls} font-mono`}
                    >
                      <option value="">—</option>
                      {types.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={`${center} wing`}
                      value={fixWing}
                      disabled={!value || !TRIFIX_REGEX.test(form.trifix)}
                      onChange={(e) =>
                        handleCenterFixWingChange(center, e.target.value as WingType)
                      }
                      className={`${inputCls} font-mono text-xs py-1.5 disabled:opacity-50`}
                    >
                      <option value="">No wing</option>
                      {fixValidWings.map((w) => (
                        <option key={w} value={w}>
                          {value}w{w}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
            {errors.trifix && <p className="text-xs text-[var(--danger-text)]">{errors.trifix}</p>}
            {errors.trifixWings && (
              <p className="text-xs text-[var(--danger-text)]">{errors.trifixWings}</p>
            )}
          </div>

          {/* Wings of Movement & Fixation Steps */}
          <div className="pt-4 border-t border-[var(--border-line)] space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-[var(--text-secondary)]">
                  Wings of Movement (WoM)
                </span>
                {form.wingsOfMovement && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, wingsOfMovement: '' }))}
                    className="text-[11px] text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="divide-y divide-[var(--border-line)] border border-[var(--border-line)] bg-[var(--bg-section)]">
                {orderedFixes.map(({ fix, wing }) => {
                  const [firstDest, secondDest] = MOVEMENT_LINES[fix];
                  const firstOptions = getValidWingsForPoint(firstDest);
                  const secondOptions = getValidWingsForPoint(secondDest);
                  const sel = parsedWom[fix] ?? { firstWing: '', secondWing: '' };
                  return (
                    <div
                      key={`form-wom-${fix}`}
                      className="px-3 py-2 flex flex-wrap items-center gap-2 font-mono text-xs"
                    >
                      <span className="w-12 font-semibold text-[var(--accent-text)] tabular-nums">
                        {wing ? `${fix}w${wing}` : fix}
                      </span>
                      <span className="text-[var(--text-muted)]">&gt;</span>
                      <select
                        aria-label={`WoM ${fix} first destination wing`}
                        value={sel.firstWing}
                        onChange={(e) =>
                          handleWomWingChange(fix, 'first', e.target.value as WingType)
                        }
                        className="px-2 py-1 text-xs font-mono rounded-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                      >
                        <option value="">{firstDest} (—)</option>
                        {firstOptions.map((w) => (
                          <option key={w} value={w}>
                            {firstDest}w{w}
                          </option>
                        ))}
                      </select>
                      <span className="text-[var(--text-muted)]">&gt;</span>
                      <select
                        aria-label={`WoM ${fix} second destination wing`}
                        value={sel.secondWing}
                        onChange={(e) =>
                          handleWomWingChange(fix, 'second', e.target.value as WingType)
                        }
                        className="px-2 py-1 text-xs font-mono rounded-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                      >
                        <option value="">{secondDest} (—)</option>
                        {secondOptions.map((w) => (
                          <option key={w} value={w}>
                            {secondDest}w{w}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
              {errors.wingsOfMovement && (
                <p className="text-xs text-[var(--danger-text)]">{errors.wingsOfMovement}</p>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-[var(--text-secondary)]">
                  Fixation Steps
                  <span className="ml-2 font-mono text-[10.5px] text-[var(--text-muted)]">
                    x=9 Attaching · y=3 Asserting · z=6 Reacting
                  </span>
                </span>
                {form.fixationSteps && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, fixationSteps: '' }))}
                    className="text-[11px] text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {orderedFixes.map(({ fix }) => {
                  const sel = parsedSteps[fix] ?? { start: '', end: '' };
                  return (
                    <div
                      key={`form-step-${fix}`}
                      className="px-2.5 py-2 border border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-between gap-2 font-mono text-xs"
                    >
                      <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                        {fix}:
                      </span>
                      <div className="flex items-center gap-1">
                        <select
                          aria-label={`Fix ${fix} first step`}
                          value={sel.start}
                          onChange={(e) =>
                            handleFixationStepChange(
                              fix,
                              'start',
                              e.target.value as FixationStepCode | '',
                            )
                          }
                          className="px-1.5 py-1 text-xs font-mono rounded-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                        >
                          <option value="">—</option>
                          {FIXATION_STEP_CODES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <span className="text-[var(--text-muted)]">-</span>
                        <select
                          aria-label={`Fix ${fix} second step`}
                          value={sel.end}
                          onChange={(e) =>
                            handleFixationStepChange(
                              fix,
                              'end',
                              e.target.value as FixationStepCode | '',
                            )
                          }
                          className="px-1.5 py-1 text-xs font-mono rounded-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                        >
                          <option value="">—</option>
                          {FIXATION_STEP_CODES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
              {errors.fixationSteps && (
                <p className="text-xs text-[var(--danger-text)]">{errors.fixationSteps}</p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-line)] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="entry-video" className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Typing Video URL
              </label>
              <input
                id="entry-video"
                type="url"
                maxLength={FIELD_LIMITS.urlMax}
                value={form.typingVideoUrl}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, typingVideoUrl: e.target.value }))
                }
                placeholder="https://www.youtube.com/watch?v=..."
                className={inputCls}
              />
              {errors.typingVideoUrl && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.typingVideoUrl}</p>
              )}
              {detectedYouTubeId && safeVideoHref && (
                <p className="mt-1.5 text-xs text-[var(--accent-text)] flex items-center gap-1.5">
                  YouTube link detected.
                  <a
                    href={safeVideoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-muted)]">
                  Video link visibility
                </span>
                <div
                  role="group"
                  aria-label="Typing video visibility"
                  className="inline-flex border border-[var(--border-line)] bg-[var(--bg-input)] p-0.5 rounded-sm"
                >
                  {(['admin_only', 'public'] as ContentVisibility[]).map((vis) => {
                    const active = (form.videoVisibility ?? 'admin_only') === vis;
                    return (
                      <button
                        key={vis}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setForm((prev) => ({ ...prev, videoVisibility: vis }))}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider rounded-xs transition-colors cursor-pointer ${
                          active
                            ? vis === 'public'
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {vis === 'public' ? (
                          <Globe className="w-2.5 h-2.5" />
                        ) : (
                          <Lock className="w-2.5 h-2.5" />
                        )}
                        {vis === 'public' ? 'Public' : 'Admin Only'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="entry-source" className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Typing Source Credit
              </label>
              <input
                id="entry-source"
                type="text"
                maxLength={FIELD_LIMITS.sourceCreditMax}
                value={form.sourceCredit}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, sourceCredit: e.target.value }))
                }
                placeholder="Channel, typist, or book"
                className={inputCls}
              />
              {errors.sourceCredit && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.sourceCredit}</p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-line)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-xs font-medium text-[var(--text-primary)]">
                  Timestamped Clip Notes
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Add key moments from the typing video (e.g. 04:15) so readers can jump directly to evidence.
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddTimestamp}
                disabled={videoTimestamps.length >= FIELD_LIMITS.videoTimestampsMaxCount}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add clip
              </button>
            </div>

            {videoTimestamps.length > 0 && (
              <div className="space-y-2.5">
                {videoTimestamps.map((clip, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[var(--bg-input)] border border-[var(--border-line)] space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        aria-label={`Clip ${idx + 1} timestamp`}
                        maxLength={FIELD_LIMITS.timestampTimeMax}
                        value={clip.time}
                        onChange={(e) => handleUpdateTimestamp(idx, 'time', e.target.value)}
                        placeholder="04:15"
                        className="col-span-4 sm:col-span-3 px-2.5 py-1.5 text-xs font-mono bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-text)] focus:outline-none"
                      />
                      <input
                        type="text"
                        aria-label={`Clip ${idx + 1} label`}
                        maxLength={FIELD_LIMITS.timestampLabelMax}
                        value={clip.label}
                        onChange={(e) => handleUpdateTimestamp(idx, 'label', e.target.value)}
                        placeholder="Moment summary (e.g. Core wound or defense pattern)"
                        className="col-span-7 sm:col-span-8 px-2.5 py-1.5 text-xs bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-text)] focus:outline-none"
                      />
                      <div className="col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveTimestamp(idx)}
                          aria-label={`Remove clip ${idx + 1}`}
                          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      aria-label={`Clip ${idx + 1} optional note`}
                      maxLength={FIELD_LIMITS.timestampNoteMax}
                      value={clip.note ?? ''}
                      onChange={(e) => handleUpdateTimestamp(idx, 'note', e.target.value)}
                      placeholder="Optional quote or observation..."
                      className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-text)] focus:outline-none"
                    />
                    <div className="pt-1 flex flex-wrap items-center gap-1">
                      <span className="text-[11px] text-[var(--text-muted)] mr-1">
                        Type group tags:
                      </span>
                      {TRIAD_POINT_GROUPS.flatMap((group) => [...group.points]).map((pt) => {
                        const selected = Boolean(clip.triadPoints?.includes(pt));
                        return (
                          <button
                            key={pt}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleToggleTimestampTriadPoint(idx, pt)}
                            className={`px-2 py-0.5 text-[11px] border transition-colors whitespace-nowrap cursor-pointer ${
                              selected
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {pt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {errors.videoTimestamps && (
              <p className="text-xs text-[var(--danger-text)]">{errors.videoTimestamps}</p>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--border-line)] space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="entry-core-evidence" className="text-xs text-[var(--text-secondary)]">
                  Why this type fits
                </label>
                <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                  {(form.coreEvidence ?? '').length}/{FIELD_LIMITS.evidenceMax}
                </span>
              </div>
              <textarea
                id="entry-core-evidence"
                rows={3}
                maxLength={FIELD_LIMITS.evidenceMax}
                value={form.coreEvidence ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, coreEvidence: e.target.value }))
                }
                placeholder="Describe the person's main traits and what supports this type..."
                className={`${inputCls} resize-y`}
              />
              {errors.coreEvidence && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.coreEvidence}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="entry-trifix-evidence" className="text-xs text-[var(--text-secondary)]">
                  Why this type pattern fits
                </label>
                <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                  {(form.trifixEvidence ?? '').length}/{FIELD_LIMITS.evidenceMax}
                </span>
              </div>
              <textarea
                id="entry-trifix-evidence"
                rows={3}
                maxLength={FIELD_LIMITS.evidenceMax}
                value={form.trifixEvidence ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, trifixEvidence: e.target.value }))
                }
                placeholder="Describe how the person's traits fit this three-type pattern..."
                className={`${inputCls} resize-y`}
              />
              {errors.trifixEvidence && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.trifixEvidence}</p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="entry-subtype-notes" className="text-xs text-[var(--text-secondary)]">
                Subtype Notes
              </label>
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                {form.subtypeNotes.length}/{FIELD_LIMITS.subtypeNotesMax}
              </span>
            </div>
            <textarea
              id="entry-subtype-notes"
              rows={2}
              maxLength={FIELD_LIMITS.subtypeNotesMax}
              value={form.subtypeNotes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, subtypeNotes: e.target.value }))
              }
              className={`${inputCls} resize-y`}
            />
            {errors.subtypeNotes && (
              <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.subtypeNotes}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="entry-notes" className="text-xs text-[var(--text-secondary)]">
                Notes
              </label>
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                {form.notes.length}/{FIELD_LIMITS.notesMax}
              </span>
            </div>
            <textarea
              id="entry-notes"
              rows={3}
              maxLength={FIELD_LIMITS.notesMax}
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              className={`${inputCls} resize-y`}
            />
            {errors.notes && <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.notes}</p>}
          </div>

          {(() => {
            const categoryDefaultStatus = getDefaultVerificationStatusForCategory(form.category);
            const effectiveStatus = resolveEntryVerificationStatus({
              category: form.category,
              verificationStatus: form.verificationStatus,
            });
            const effectiveMeta = VERIFICATION_STATUS_META[effectiveStatus];
            const selectedOption = form.verificationStatus ?? '';
            return (
              <div className="pt-3 border-t border-[var(--border-line)] space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <span className="text-xs text-[var(--text-secondary)]">
                    Review status
                  </span>
                  <div
                    role="group"
                    aria-label="Review status"
                    className="flex flex-wrap items-center gap-1 p-0.5 rounded-sm bg-[var(--bg-input)] border border-[var(--border-line)]"
                  >
                    {(
                      [
                        {
                          value: '' as const,
                          label: `Auto (${VERIFICATION_STATUS_META[categoryDefaultStatus].shortLabel})`,
                        },
                        {
                          value: 'provisional' as EntryVerificationStatus,
                          label: 'Not confirmed',
                        },
                        {
                          value: 'verified' as EntryVerificationStatus,
                          label: 'Confirmed',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value || 'auto'}
                        type="button"
                        aria-pressed={selectedOption === opt.value}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            verificationStatus: opt.value,
                          }))
                        }
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                          selectedOption === opt.value
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  <span className="font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                    {effectiveMeta.label}
                  </span>{' '}
                  — {effectiveMeta.sublabel.toLowerCase()}.
                </p>
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div>
              <span className="block text-xs text-[var(--text-secondary)]">Profile Visibility</span>
              <span className="block text-[11px] text-[var(--text-muted)]">
                Public shows on the catalog; Draft and Archived stay admin-only.
              </span>
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-sm bg-[var(--bg-input)] border border-[var(--border-line)]">
              {(
                [
                  { value: 'draft', label: 'Admin Only (Draft)' },
                  { value: 'published', label: 'Public' },
                  { value: 'archived', label: 'Archived' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, visibility: opt.value }))}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                    form.visibility === opt.value
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--border-line)] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || imageUploading}
              className="px-4 py-2 text-sm rounded-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || imageUploading}
              className="px-5 py-2 text-sm font-medium rounded-sm bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : imageUploading
                  ? 'Uploading image...'
                  : submitLabelOverride ?? (initialEntry ? 'Save' : 'Create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
