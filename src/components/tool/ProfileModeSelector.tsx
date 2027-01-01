import { Download, Plus, Save, Search, Send, UserCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatCoreWing, formatTrifix } from '../../lib/validation';
import type { EnneagramEntry } from '../../types/enneagram';

export type ProfileSaveMode = 'new' | 'update';

interface ProfileModeSelectorProps {
  compact?: boolean;
  canEdit: boolean;
  mode: ProfileSaveMode;
  entries: EnneagramEntry[];
  selectedEntry: EnneagramEntry | null;
  hasVideoLink: boolean;
  savingToCard: boolean;
  cardSaveStatus?: { type: 'success' | 'error'; text: string } | null;
  onModeChange: (mode: ProfileSaveMode) => void;
  onSelectEntry: (entryId: string) => void;
  onLoadEntry: (entry: EnneagramEntry) => void;
  onSaveToCard: (mode: 'video' | 'full') => void;
  onSendToEntry: () => void;
}

export function ProfileModeSelector({
  compact = false,
  canEdit,
  mode,
  entries,
  selectedEntry,
  hasVideoLink,
  savingToCard,
  cardSaveStatus = null,
  onModeChange,
  onSelectEntry,
  onLoadEntry,
  onSaveToCard,
  onSendToEntry,
}: ProfileModeSelectorProps) {
  const [query, setQuery] = useState('');

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return sorted.slice(0, compact ? 6 : 8);
    return sorted
      .filter((entry) => {
        const coreLabel = formatCoreWing(entry.core, entry.wing).toLowerCase();
        const trifixLabel = formatTrifix(entry.trifix, entry.trifixWings).toLowerCase();
        const haystack = [
          entry.name,
          entry.subtitle,
          coreLabel,
          `type ${entry.core}`,
          entry.trifix,
          trifixLabel,
          entry.instincts,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 12);
  }, [entries, query, compact]);

  return (
    <div className="space-y-2.5">
      {/* Mode Switch */}
      <div
        role="group"
        aria-label="Save mode"
        className="grid grid-cols-2 border border-[var(--border-line)] bg-[var(--bg-section)] p-0.5"
      >
        <button
          type="button"
          onClick={() => onModeChange('new')}
          aria-pressed={mode === 'new'}
          className={`min-h-[32px] px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5 ${
            mode === 'new'
              ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-strong)]'
              : 'border border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Plus className="w-3 h-3 shrink-0" />
          <span className="truncate">Save New</span>
        </button>
        <button
          type="button"
          onClick={() => onModeChange('update')}
          aria-pressed={mode === 'update'}
          className={`min-h-[32px] px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5 ${
            mode === 'update'
              ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-strong)]'
              : 'border border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <UserCheck className="w-3 h-3 shrink-0" />
          <span className="truncate">Update Existing</span>
        </button>
      </div>

      {/* Update Mode: Searchable Profile Selector */}
      {mode === 'update' && (
        <div className="space-y-2 border border-[var(--border-line)] bg-[var(--bg-section)] p-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, type (9w8), trifix, or instinct..."
              aria-label="Search existing profiles to load and update"
              className="w-full min-h-[34px] pl-8 pr-7 py-1 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {selectedEntry ? (
            <div className="px-2 py-1.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] flex items-center justify-between gap-2 text-[11px]">
              <div className="min-w-0">
                <span className="block font-medium text-[var(--text-primary)] truncate">
                  Target: {selectedEntry.name}
                </span>
                <span className="block font-mono text-[10px] text-[var(--accent-text)] tabular-nums truncate">
                  {formatCoreWing(selectedEntry.core, selectedEntry.wing)} ·{' '}
                  {formatTrifix(selectedEntry.trifix, selectedEntry.trifixWings)} ·{' '}
                  {selectedEntry.instincts.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoadEntry(selectedEntry)}
                  title={`Reload ${selectedEntry.name}'s saved data into the tool`}
                  className="inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] border border-[var(--accent-border)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Load
                </button>
                <button
                  type="button"
                  onClick={() => onSelectEntry('')}
                  title="Clear selected profile"
                  aria-label="Clear selected profile"
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <p className="px-2 py-1 border border-dashed border-[var(--border-line)] bg-[var(--bg-surface)] font-mono text-[10px] text-[var(--text-muted)]">
              No profile selected — click a profile below to enable Update.
            </p>
          )}

          {entries.length === 0 ? (
            <p className="text-[11px] text-[var(--text-muted)] py-1 text-center">
              No saved profiles available yet.
            </p>
          ) : filteredEntries.length === 0 ? (
            <p className="text-[11px] text-[var(--text-muted)] py-1 text-center">
              No profiles match &ldquo;{query.trim()}&rdquo;.
            </p>
          ) : (
            <ul
              className={`divide-y divide-[var(--border-line)] border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-y-auto ${
                compact ? 'max-h-40' : 'max-h-48'
              }`}
            >
              {filteredEntries.map((entry) => {
                const isSelected = selectedEntry?.id === entry.id;
                const videoCount =
                  (entry.videoNotes?.length ?? 0) || (entry.typingVideoUrl ? 1 : 0);
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => onLoadEntry(entry)}
                      className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--bg-section)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs font-medium text-[var(--text-primary)] truncate">
                          {entry.name}
                        </span>
                        <span className="block font-mono text-[10px] text-[var(--text-muted)] tabular-nums truncate">
                          {formatCoreWing(entry.core, entry.wing)} ·{' '}
                          {formatTrifix(entry.trifix, entry.trifixWings)} ·{' '}
                          {entry.instincts.toUpperCase()}
                          {entry.wingsOfMovement ? ' · WoM' : ''}
                          {entry.fixationSteps ? ' · Steps' : ''}
                          {videoCount > 0 ? ` · ${videoCount}v` : ''}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[10px] px-1.5 py-0.5 border ${
                          isSelected
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border-[var(--border-line)] text-[var(--accent-text)]'
                        }`}
                      >
                        {isSelected ? 'Loaded' : 'Load'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {entries.length > filteredEntries.length && !query.trim() && (
            <p className="font-mono text-[10px] text-[var(--text-muted)]">
              Showing {filteredEntries.length} of {entries.length} profiles — type to filter.
            </p>
          )}
        </div>
      )}

      {/* Primary Action Row */}
      {mode === 'update' ? (
        canEdit ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSaveToCard('full')}
              disabled={savingToCard || !selectedEntry}
              className="min-h-[38px] sm:min-h-[34px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {savingToCard
                  ? 'Saving...'
                  : selectedEntry
                    ? `Update ${selectedEntry.name}`
                    : 'Update profile'}
              </span>
            </button>
            {selectedEntry && hasVideoLink && (
              <button
                type="button"
                onClick={() => onSaveToCard('video')}
                disabled={savingToCard}
                title="Save only the video link, title, notes, and timestamps without changing the profile's core, trifix, WoM, or steps"
                className="min-h-[38px] sm:min-h-[34px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 shrink-0" />
                Save Video Note
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onSendToEntry}
            className="min-h-[38px] sm:min-h-[34px] w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {selectedEntry ? `Submit update for ${selectedEntry.name}` : 'Submit Typing Request'}
          </button>
        )
      ) : (
        <button
          type="button"
          onClick={onSendToEntry}
          className="min-h-[38px] sm:min-h-[34px] w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
        >
          {canEdit ? <Plus className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
          {canEdit ? 'Save New' : 'Submit Typing Request'}
        </button>
      )}

      {cardSaveStatus && (
        <p
          role="status"
          className={`text-xs leading-snug ${
            cardSaveStatus.type === 'success'
              ? 'text-[var(--accent-text)]'
              : 'text-[var(--danger-text)]'
          }`}
        >
          {cardSaveStatus.text}
        </p>
      )}
    </div>
  );
}
