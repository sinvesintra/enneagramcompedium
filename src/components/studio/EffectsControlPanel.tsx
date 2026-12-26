import React from 'react';
import type {
  CarouselEffectsConfig,
  CarouselKineticTypeId,
  CarouselMediaTreatmentId,
  CarouselTransitionId,
} from '../../lib/carouselStore';

interface EffectsControlPanelProps {
  effects: CarouselEffectsConfig;
  onChange: (patch: Partial<CarouselEffectsConfig>) => void;
}

const MEDIA_TREATMENTS: Array<{ id: CarouselMediaTreatmentId; label: string }> = [
  { id: 'none', label: 'Natural' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'duotone', label: 'Duotone' },
  { id: 'ink-tint', label: 'Ink Tint' },
];

const TRANSITIONS: Array<{ id: CarouselTransitionId; label: string; note: string }> = [
  { id: 'cut', label: 'Cut', note: 'Broadsheet snap' },
  { id: 'cross-dissolve', label: 'Dissolve', note: 'Soft cross-fade' },
  { id: 'slide-pan', label: 'Slide / Pan', note: 'Horizontal wipe' },
  { id: 'ken-burns', label: 'Ken Burns', note: 'Slow still drift' },
];

const KINETIC_OPTIONS: Array<{ id: CarouselKineticTypeId; label: string }> = [
  { id: 'none', label: 'Static' },
  { id: 'line-reveal', label: 'Line Reveal' },
  { id: 'underline-wipe', label: 'Rule Wipe' },
];

export const EffectsControlPanel: React.FC<EffectsControlPanelProps> = ({
  effects,
  onChange,
}) => {
  return (
    <div className="space-y-4 border-t border-[var(--border-line)] pt-4">
      <div>
        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-text)]">
          Print &amp; Motion Effects
        </div>
        <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">
          Applied identically across live canvas, PNG downloads, and video exports. Safe zones stay excluded.
        </p>
      </div>

      {/* Paper & Print Texture */}
      <div className="space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
          Paper &amp; Print Texture
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { key: 'paperGrain' as const, label: 'Paper Grain' },
            { key: 'vignette' as const, label: 'Vignette' },
            { key: 'folioHairlines' as const, label: 'Folio Rules' },
          ].map((item) => {
            const active = effects[item.key];
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ [item.key]: !active })}
                className={`border px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Photo / Media Treatment */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
            Media Treatment
          </span>
          <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={effects.edgeFeather}
              onChange={(e) => onChange({ edgeFeather: e.target.checked })}
              className="accent-[var(--accent)]"
            />
            Edge Feather
          </label>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {MEDIA_TREATMENTS.map((item) => {
            const active = effects.mediaTreatment === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ mediaTreatment: item.id })}
                className={`border px-1.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.04em] transition-colors ${
                  active
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-[var(--bg-surface)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Slide Transitions (Preview & Video) */}
      <div className="space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
          Slide Transition (Preview &amp; Video)
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {TRANSITIONS.map((item) => {
            const active = effects.transition === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ transition: item.id })}
                className={`border px-2.5 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--bg-section)] text-[var(--text-primary)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em]">
                  {item.label}
                </div>
                <div className="text-[10px] text-[var(--text-muted)]">{item.note}</div>
              </button>
            );
          })}
        </div>
        {(effects.transition === 'cross-dissolve' || effects.transition === 'slide-pan') && (
          <label className="block space-y-1 pt-1">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
              <span>Transition Length</span>
              <span>{effects.transitionDurationSec.toFixed(2)}s</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1.2}
              step={0.05}
              value={effects.transitionDurationSec}
              onChange={(e) => onChange({ transitionDurationSec: Number(e.target.value) })}
              className="w-full accent-[var(--accent)]"
            />
          </label>
        )}
      </div>

      {/* Subtle Kinetic Type */}
      <div className="space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
          Kinetic Type (Playback &amp; Video)
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {KINETIC_OPTIONS.map((item) => {
            const active = effects.kineticType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ kineticType: item.id })}
                className={`border px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.05em] transition-colors ${
                  active
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-[var(--bg-surface)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
