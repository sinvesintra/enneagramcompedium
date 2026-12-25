import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  ICON_SLOTS,
  buildIconsExportPayload,
  getIconLabel,
  migrateLegacyIconOverrides,
  parseIconsImportPayload,
  replaceIconOverrides,
  resetAllIconOverrides,
  resetIconOverride,
  saveIconOverride,
  type IconSlotGroup,
  type SiteIconSlotId,
  useIconOverrides,
} from '../lib/iconStore';
import { IconPickerModal } from './IconPickerModal';
import { IconGlyph } from './SiteIcon';

const GROUPS: readonly IconSlotGroup[] = ['Masthead', 'Library', 'Navigation', 'Catalog'];

export function IconsManagerPanel() {
  const overrides = useIconOverrides();
  const [editingSlot, setEditingSlot] = useState<SiteIconSlotId | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const overrideCount = Object.keys(overrides).length;

  useEffect(() => {
    let active = true;
    void migrateLegacyIconOverrides()
      .then((migrated) => {
        if (active && migrated) {
          setNotice("Synced this browser's previous icon selections across the site.");
        }
      })
      .catch((migrationError: unknown) => {
        console.error('[Site icons] Could not migrate legacy icon selections.', migrationError);
        if (active) setError('Could not sync the existing icon selections. Please try again.');
      });
    return () => {
      active = false;
    };
  }, []);

  function handleExport() {
    try {
      const payload = buildIconsExportPayload(overrides);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `compendium-icons-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError(null);
      setNotice('Exported icon configuration as JSON.');
    } catch {
      setError('Could not export the icon configuration.');
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseIconsImportPayload(text);
      await replaceIconOverrides(imported);
      setError(null);
      setNotice('Imported icon selections across the site.');
    } catch (importError) {
      setNotice(null);
      setError(
        importError instanceof Error
          ? `Import failed: ${importError.message}`
          : 'Import failed. Please choose a valid icon JSON backup.',
      );
    }
  }

  async function handleResetAll() {
    try {
      await resetAllIconOverrides();
      setConfirmResetAll(false);
      setError(null);
      setNotice('Restored all site icons to their defaults.');
    } catch (resetError) {
      setNotice(null);
      setError(
        resetError instanceof Error
          ? resetError.message
          : 'Could not reset the site icons. Please try again.',
      );
    }
  }

  const editingSlotDef = editingSlot ? ICON_SLOTS.find((s) => s.id === editingSlot) ?? null : null;

  return (
    <div className="mt-6 space-y-6">
      {/* Toolbar */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
            Site Icons &amp; Emblems
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed max-w-xl">
            Swap any icon below with a preset line icon, a geometric mark, or your own uploaded SVG or PNG image. Changes are shared across the site and devices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-bar)]/60 text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            Export
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-bar)]/60 text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            Import
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleImport(e)}
          />
          {confirmResetAll ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleResetAll()}
                className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetAll(false)}
                className="h-8 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={overrideCount === 0}
              onClick={() => setConfirmResetAll(true)}
              className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset all{overrideCount > 0 ? ` (${overrideCount})` : ''}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-xs text-[var(--danger-text)] flex items-center justify-between gap-2">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {notice && (
        <div className="p-3 bg-[var(--accent-soft)] border border-[var(--accent-border)] text-xs text-[var(--text-primary)] flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Slot Groups */}
      {GROUPS.map((group) => {
        const items = ICON_SLOTS.filter((s) => s.group === group);
        return (
          <div
            key={group}
            className="bg-[var(--bg-surface)] border border-[var(--border-line)] divide-y divide-[var(--border-line)]"
          >
            <div className="px-5 py-3 bg-[var(--bg-bar)]/70">
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                {group}
              </h3>
            </div>

            {items.map((slot) => {
              const activeVal = overrides[slot.id] ?? slot.defaultValue;
              const isCustom = Boolean(overrides[slot.id]);
              return (
                <div
                  key={slot.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-hover)]/40 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <button
                      type="button"
                      onClick={() => setEditingSlot(slot.id)}
                      aria-label={`Change icon for ${slot.label}`}
                      className={`w-12 h-12 shrink-0 flex items-center justify-center border transition-colors cursor-pointer ${
                        isCustom
                          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)]'
                      }`}
                    >
                      <IconGlyph value={activeVal} className="w-6 h-6" strokeWidth={1.45} />
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[var(--text-primary)]">
                          {slot.label}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-bar)] text-[var(--text-muted)]">
                          {getIconLabel(activeVal)}
                        </span>
                        {isCustom && (
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                            Custom
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{slot.location}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-16 sm:pl-0">
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => {
                          void resetIconOverride(slot.id)
                            .then(() => {
                              setError(null);
                              setNotice(`Restored default icon for ${slot.label}.`);
                            })
                            .catch((resetError: unknown) => {
                              setNotice(null);
                              setError(
                                resetError instanceof Error
                                  ? resetError.message
                                  : 'Could not save the icon change. Please try again.',
                              );
                            });
                        }}
                        className="h-8 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingSlot(slot.id)}
                      className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}

      {editingSlotDef && (
        <IconPickerModal
          slotId={editingSlotDef.id}
          currentValue={overrides[editingSlotDef.id] ?? editingSlotDef.defaultValue}
          onSelect={(val) => {
            void saveIconOverride(editingSlotDef.id, val)
              .then(() => {
                setError(null);
                setNotice(`Updated icon for ${editingSlotDef.label}.`);
              })
              .catch((saveError: unknown) => {
                setNotice(null);
                setError(
                  saveError instanceof Error
                    ? saveError.message
                    : 'Could not save the icon change. Please try again.',
                );
              });
          }}
          onReset={() => {
            void resetIconOverride(editingSlotDef.id)
              .then(() => {
                setError(null);
                setNotice(`Restored default icon for ${editingSlotDef.label}.`);
              })
              .catch((resetError: unknown) => {
                setNotice(null);
                setError(
                  resetError instanceof Error
                    ? resetError.message
                    : 'Could not reset the icon. Please try again.',
                );
              });
          }}
          onClose={() => setEditingSlot(null)}
        />
      )}
    </div>
  );
}
