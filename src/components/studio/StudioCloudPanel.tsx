import React, { useMemo, useState } from 'react';
import {
  Cloud,
  Copy,
  FolderOpen,
  Layers,
  LayoutTemplate,
  Loader2,
  Plus,
  Replace,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CAROUSEL_PALETTES,
  CAROUSEL_TEMPLATES,
  getFormatPresetMeta,
  type CarouselDeckState,
  type CarouselSlideMeta,
} from '../../lib/carouselStore';
import type {
  CloudStudioDeck,
  CloudStudioTemplate,
} from '../../lib/studioCloudStore';

interface StudioCloudPanelProps {
  open: boolean;
  initialTab?: 'decks' | 'templates';
  activeDeck: CarouselDeckState;
  activeSlide: CarouselSlideMeta | undefined;
  activeCloudDeckId: string | null;
  activeCloudDeckTitle: string | null;
  decks: CloudStudioDeck[];
  templates: CloudStudioTemplate[];
  loading: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSaveDeck: (title: string, overwriteId: string | null) => Promise<void>;
  onLoadDeck: (deck: CloudStudioDeck) => void;
  onDuplicateDeck: (deck: CloudStudioDeck) => Promise<void>;
  onDeleteDeck: (deckId: string) => Promise<void>;
  onSaveTemplate: (name: string, description: string) => Promise<void>;
  onInsertTemplate: (tpl: CloudStudioTemplate) => void;
  onReplaceWithTemplate: (tpl: CloudStudioTemplate) => void;
  onDeleteTemplate: (templateId: string) => Promise<void>;
}

function formatRelativeTime(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const StudioCloudPanel: React.FC<StudioCloudPanelProps> = ({
  open,
  initialTab = 'decks',
  activeDeck,
  activeSlide,
  activeCloudDeckId,
  activeCloudDeckTitle,
  decks,
  templates,
  loading,
  busy,
  error,
  onClose,
  onSaveDeck,
  onLoadDeck,
  onDuplicateDeck,
  onDeleteDeck,
  onSaveTemplate,
  onInsertTemplate,
  onReplaceWithTemplate,
  onDeleteTemplate,
}) => {
  const [tab, setTab] = useState<'decks' | 'templates'>(initialTab);
  const [search, setSearch] = useState('');
  const [deckTitleInput, setDeckTitleInput] = useState(
    activeCloudDeckTitle || activeDeck.deckTitle || 'Untitled Deck',
  );
  const [templateNameInput, setTemplateNameInput] = useState('');
  const [templateDescInput, setTemplateDescInput] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setDeckTitleInput(activeCloudDeckTitle || activeDeck.deckTitle || 'Untitled Deck');
      setConfirmDeleteId(null);
      setSearch('');
    }
  }, [open, initialTab, activeCloudDeckTitle, activeDeck.deckTitle]);

  const filteredDecks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return decks;
    return decks.filter((d) =>
      `${d.title} ${d.preset} ${d.theme} ${d.createdByName}`.toLowerCase().includes(q),
    );
  }, [decks, search]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return `${t.name} ${t.description} ${t.category} ${t.theme} ${t.createdByName}`
        .toLowerCase()
        .includes(q);
    });
  }, [templates, search, categoryFilter]);

  if (!open) return null;

  const activeTemplateLabel =
    CAROUSEL_TEMPLATES.find((t) => t.id === activeSlide?.template)?.name ?? 'Slide';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Format Studio Cloud Library"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[1px] sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[86vh] flex flex-col border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[0_18px_50px_rgba(0,0,0,0.45)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/80">
          <div className="min-w-0 flex items-center gap-2">
            <Cloud className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-serif text-base font-semibold text-[var(--text-primary)] leading-tight truncate">
                Cloud Decks &amp; Templates
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Owner &amp; editor only · Synced across devices
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cloud library"
            className="h-8 w-8 shrink-0 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="shrink-0 grid grid-cols-2 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/45 divide-x divide-[var(--border-line)]">
          {(
            [
              { id: 'decks' as const, label: `Saved Decks (${decks.length})`, icon: Layers },
              { id: 'templates' as const, label: `Templates (${templates.length})`, icon: LayoutTemplate },
            ]
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setConfirmDeleteId(null);
                }}
                className={`relative h-10 px-3 inline-flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-wider cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate">{label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Error banner */}
        {error && (
          <div className="shrink-0 mx-4 mt-3 px-3 py-2 border border-[var(--danger-border)] bg-[var(--danger-bg)] text-xs text-[var(--danger-text)]">
            {error}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {tab === 'decks' ? (
            <>
              {/* Save current deck box */}
              <div className="border border-[var(--border-line)] bg-[var(--bg-bar)]/40 p-3 space-y-2.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Save Current Deck ({activeDeck.slides.length}{' '}
                  {activeDeck.slides.length === 1 ? 'slide' : 'slides'})
                </span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={deckTitleInput}
                    maxLength={120}
                    placeholder="Deck title..."
                    aria-label="Cloud deck title"
                    onChange={(e) => setDeckTitleInput(e.target.value)}
                    className="flex-1 min-w-0 h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  />
                  <div className="flex gap-1.5 shrink-0">
                    {activeCloudDeckId && (
                      <button
                        type="button"
                        disabled={busy || !deckTitleInput.trim()}
                        onClick={() => void onSaveDeck(deckTitleInput.trim(), activeCloudDeckId)}
                        className="h-9 px-3 inline-flex items-center justify-center gap-1.5 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 font-mono text-[10px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
                      >
                        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Update
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy || !deckTitleInput.trim()}
                      onClick={() => void onSaveDeck(deckTitleInput.trim(), null)}
                      className={`h-9 px-3 inline-flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                        activeCloudDeckId
                          ? 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)]'
                          : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                      }`}
                    >
                      {busy && !activeCloudDeckId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      {activeCloudDeckId ? 'Save Copy' : 'Save to Cloud'}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                  Saves slide copy, templates, custom text positions, fonts, and themes. Uploaded videos/images stay in browser memory.
                </p>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search saved decks..."
                  aria-label="Search saved cloud decks"
                  className="w-full h-8 pl-8 pr-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                />
              </div>

              {/* List */}
              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading cloud decks...
                </div>
              ) : filteredDecks.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-[var(--border-line)] px-4">
                  <p className="font-serif text-sm text-[var(--text-secondary)]">
                    {decks.length === 0
                      ? 'No decks saved to the cloud yet.'
                      : 'No decks match your search.'}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Save the current deck above to access it from any device.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredDecks.map((item) => {
                    const isActive = item.id === activeCloudDeckId;
                    const palette = CAROUSEL_PALETTES[item.theme];
                    const presetMeta = getFormatPresetMeta(item.preset);
                    const confirming = confirmDeleteId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`p-3 border transition-colors ${
                          isActive
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50'
                            : 'border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-serif text-sm font-semibold text-[var(--text-primary)] truncate">
                                {item.title}
                              </span>
                              {isActive && (
                                <span className="px-1.5 py-0.5 border border-[var(--accent)] text-[var(--accent-text)] font-mono text-[9px] uppercase tracking-wider">
                                  Open
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-2 flex-wrap font-mono text-[10px] text-[var(--text-muted)]">
                              <span
                                className="inline-block w-2.5 h-2.5 border border-[var(--border-strong)] shrink-0"
                                style={{ backgroundColor: palette.canvasBg }}
                                title={palette.label}
                              />
                              <span>{presetMeta.name}</span>
                              <span>·</span>
                              <span>{item.slideCount} slides</span>
                              <span>·</span>
                              <span>{item.createdByName}</span>
                              <span>·</span>
                              <span>{formatRelativeTime(item.updatedAtMs)}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onLoadDeck(item)}
                              className="h-8 px-2.5 inline-flex items-center gap-1 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                            >
                              <FolderOpen className="w-3 h-3" />
                              Load
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              title="Duplicate cloud deck"
                              onClick={() => void onDuplicateDeck(item)}
                              className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            {confirming ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  void onDeleteDeck(item.id);
                                }}
                                className="h-8 px-2 border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                title="Delete cloud deck"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] hover:border-[var(--danger-border)] hover:text-[var(--danger-text)] disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              {/* Save current slide as template */}
              <div className="border border-[var(--border-line)] bg-[var(--bg-bar)]/40 p-3 space-y-2.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Save Current Slide as Reusable Template ({activeTemplateLabel})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={templateNameInput}
                    maxLength={80}
                    placeholder="Template name (e.g. Dark Welcome Card)"
                    aria-label="Template name"
                    onChange={(e) => setTemplateNameInput(e.target.value)}
                    className="h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    value={templateDescInput}
                    maxLength={240}
                    placeholder="Short note (optional)"
                    aria-label="Template description"
                    onChange={(e) => setTemplateDescInput(e.target.value)}
                    className="h-9 px-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy || !activeSlide || !templateNameInput.trim()}
                  onClick={async () => {
                    await onSaveTemplate(templateNameInput.trim(), templateDescInput.trim());
                    setTemplateNameInput('');
                    setTemplateDescInput('');
                  }}
                  className="h-9 px-3 inline-flex items-center justify-center gap-1.5 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Save Reusable Template
                </button>
              </div>

              {/* Filter & search */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search templates..."
                    aria-label="Search reusable templates"
                    className="w-full h-8 pl-8 pr-2.5 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text-primary)]"
                  />
                </div>
                <select
                  aria-label="Filter templates by base layout"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-8 px-2 bg-[var(--bg-input)] border border-[var(--border-line)] text-xs text-[var(--text-primary)]"
                >
                  <option value="all">All layouts</option>
                  {CAROUSEL_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Template list */}
              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading templates...
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-[var(--border-line)] px-4">
                  <p className="font-serif text-sm text-[var(--text-secondary)]">
                    {templates.length === 0
                      ? 'No reusable templates saved yet.'
                      : 'No templates match your filters.'}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Customize any slide layout, fonts, and live text boxes, then save it above to reuse anytime.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredTemplates.map((tpl) => {
                    const palette = CAROUSEL_PALETTES[tpl.theme];
                    const baseMeta = CAROUSEL_TEMPLATES.find((t) => t.id === tpl.category);
                    const confirming = confirmDeleteId === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className="p-3 border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-serif text-sm font-semibold text-[var(--text-primary)] truncate">
                                {tpl.name}
                              </span>
                              <span className="px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/60 font-mono text-[9px] uppercase tracking-wider text-[var(--text-secondary)]">
                                {baseMeta?.shortName ?? tpl.category}
                              </span>
                            </div>
                            {tpl.description && (
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-2">
                                {tpl.description}
                              </p>
                            )}
                            <div className="mt-1 flex items-center gap-2 flex-wrap font-mono text-[10px] text-[var(--text-muted)]">
                              <span
                                className="inline-block w-2.5 h-2.5 border border-[var(--border-strong)] shrink-0"
                                style={{ backgroundColor: palette.canvasBg }}
                                title={palette.label}
                              />
                              <span>{getFormatPresetMeta(tpl.preset).name}</span>
                              <span>·</span>
                              <span>{tpl.createdByName}</span>
                              <span>·</span>
                              <span>{formatRelativeTime(tpl.updatedAtMs)}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onInsertTemplate(tpl)}
                              className="h-8 px-2.5 inline-flex items-center gap-1 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              Insert
                            </button>
                            <button
                              type="button"
                              onClick={() => onReplaceWithTemplate(tpl)}
                              title="Apply template to current slide"
                              className="h-8 px-2 inline-flex items-center gap-1 border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                            >
                              <Replace className="w-3 h-3" />
                              Apply
                            </button>
                            {confirming ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  void onDeleteTemplate(tpl.id);
                                }}
                                className="h-8 px-2 border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] font-mono text-[10px] uppercase tracking-wider cursor-pointer"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                title="Delete template"
                                onClick={() => setConfirmDeleteId(tpl.id)}
                                className="h-8 w-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-muted)] hover:border-[var(--danger-border)] hover:text-[var(--danger-text)] disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
