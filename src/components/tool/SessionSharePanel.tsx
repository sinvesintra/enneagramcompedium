import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  Lock,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  type SharedSessionSummary,
  buildToolShareUrl,
  createSharedSession,
  deleteSharedSession,
  fetchSharedSessionById,
  listSharedSessions,
  updateSharedSessionVisibility,
} from '../../lib/sharedSessionsApi';
import { type TypingSessionExportFile, copyTextToClipboard } from '../../lib/typingSessionFile';
import type { ContentVisibility } from '../../types/enneagram';

interface SessionSharePanelProps {
  canEdit: boolean;
  defaultTitle: string;
  videoVisibility?: ContentVisibility;
  buildSessionExport: () => TypingSessionExportFile;
  onLoadSharedSessionJson: (rawJson: string, meta: { title: string; createdByName: string }) => void;
  compact?: boolean;
}

export function SessionSharePanel({
  canEdit,
  defaultTitle,
  videoVisibility = 'admin_only',
  buildSessionExport,
  onLoadSharedSessionJson,
  compact = false,
}: SessionSharePanelProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [expiresInDays, setExpiresInDays] = useState<'never' | '7' | '30' | '90'>('30');
  const [shareVisibility, setShareVisibility] = useState<ContentVisibility>('admin_only');
  const [creating, setCreating] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [sessions, setSessions] = useState<SharedSessionSummary[]>([]);
  const [latestUrl, setLatestUrl] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    if (!canEdit) return;
    setLoadingList(true);
    setError(null);
    try {
      const items = await listSharedSessions();
      setSessions(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load shared links.');
    } finally {
      setLoadingList(false);
    }
  }, [canEdit]);

  useEffect(() => {
    if (open && canEdit) {
      void loadList();
    }
  }, [open, canEdit, loadList]);

  async function handleCreateShare() {
    if (!canEdit || creating) return;
    setCreating(true);
    setError(null);
    try {
      const payload = buildSessionExport();
      const created = await createSharedSession(payload, {
        title: title.trim() || defaultTitle.trim() || undefined,
        expiresInDays: expiresInDays === 'never' ? undefined : Number(expiresInDays),
        visibility: shareVisibility,
      });
      const shareUrl = buildToolShareUrl(created.id);
      setLatestUrl(shareUrl);
      setTitle('');
      setSessions((prev) => [created, ...prev.filter((s) => s.id !== created.id)]);
      const copied = await copyTextToClipboard(shareUrl);
      if (copied) {
        setCopiedId('latest');
        window.setTimeout(() => setCopiedId(null), 1800);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create share link.');
    } finally {
      setCreating(false);
    }
  }

  async function handleCopyUrl(id: string, url: string) {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    }
  }

  async function handleOpenShare(item: SharedSessionSummary) {
    setBusyId(item.id);
    setError(null);
    try {
      const full = await fetchSharedSessionById(item.id);
      onLoadSharedSessionJson(full.sessionJson, {
        title: full.title,
        createdByName: full.createdByName,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load shared session.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleShareVisibility(item: SharedSessionSummary) {
    const nextVis: ContentVisibility = item.visibility === 'public' ? 'admin_only' : 'public';
    setBusyId(item.id);
    setError(null);
    try {
      const updated = await updateSharedSessionVisibility(item.id, nextVis);
      setSessions((prev) => prev.map((s) => (s.id === item.id ? updated : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update link visibility.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteShare(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await deleteSharedSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (latestUrl && latestUrl.includes(id)) {
        setLatestUrl(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove share link.');
    } finally {
      setBusyId(null);
    }
  }

  if (!canEdit) return null;

  return (
    <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full px-3 py-2 bg-[var(--bg-section)] hover:bg-[var(--bg-bar)] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
          <Link2 className="w-3.5 h-3.5 text-[var(--accent-text)]" />
          Team Share Links
          {sessions.length > 0 && (
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              ({sessions.length})
            </span>
          )}
        </span>
        <span className="text-[var(--text-muted)]">
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {open && (
        <div className="p-2.5 space-y-2.5 border-t border-[var(--border-line)] text-xs">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Link Access
              </span>
              <div
                role="group"
                aria-label="Share link visibility"
                className="inline-flex border border-[var(--border-line)] bg-[var(--bg-section)] p-0.5"
              >
                {(['admin_only', 'public'] as ContentVisibility[]).map((vis) => {
                  const active = shareVisibility === vis;
                  return (
                    <button
                      key={vis}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setShareVisibility(vis)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider transition-colors cursor-pointer ${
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

            <div className="space-y-1.5">
              <div className={`grid gap-1.5 ${compact ? 'grid-cols-1' : 'sm:grid-cols-12'}`}>
                <input
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={defaultTitle.trim() || 'Optional session label'}
                  aria-label="Share link label"
                  className={`${compact ? '' : 'sm:col-span-8'} px-2 py-1 text-[11px] bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none`}
                />
                <button
                  type="button"
                  onClick={() => void handleCreateShare()}
                  disabled={creating}
                  className={`${compact ? '' : 'sm:col-span-4'} inline-flex items-center justify-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-55 cursor-pointer whitespace-nowrap`}
                >
                  {creating ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Link2 className="w-3 h-3" />
                  )}
                  {creating ? 'Creating...' : 'Create Link'}
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  Expiry
                </span>
                <div
                  role="group"
                  aria-label="Link expiration"
                  className="inline-flex flex-wrap border border-[var(--border-line)] bg-[var(--bg-input)] p-0.5 gap-0.5"
                >
                  {(
                    [
                      { value: '7', label: '7d' },
                      { value: '30', label: '30d' },
                      { value: '90', label: '90d' },
                      { value: 'never', label: 'No expiry' },
                    ] as const
                  ).map((opt) => {
                    const active = expiresInDays === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setExpiresInDays(opt.value)}
                        className={`px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <p className="text-[10.5px] text-[var(--text-muted)] leading-snug">
              {shareVisibility === 'public'
                ? videoVisibility === 'admin_only'
                  ? 'Public link · Admin-only video: readers see triads/WoM/steps while private video links are omitted.'
                  : 'Public link: anyone with this URL can view this session and its public video.'
                : 'Admin-only link (default): only signed-in editors can open this snapshot link.'}
            </p>
          </div>

          {latestUrl && (
            <div className="p-2 border border-[var(--accent-border)] bg-[var(--accent-soft)] flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-[var(--accent-text)] truncate">
                {latestUrl}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyUrl('latest', latestUrl)}
                className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] border border-[var(--accent-border)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer shrink-0"
              >
                {copiedId === 'latest' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedId === 'latest' ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="text-[11px] text-[var(--danger-text)]">
              {error}
            </p>
          )}

          <div className="pt-1.5 border-t border-[var(--border-line)] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Recent Team Links
              </span>
              <button
                type="button"
                onClick={() => void loadList()}
                disabled={loadingList}
                className="font-mono text-[10px] text-[var(--accent-text)] hover:underline cursor-pointer disabled:opacity-50"
              >
                Refresh
              </button>
            </div>

            {loadingList && sessions.length === 0 ? (
              <p className="text-[11px] text-[var(--text-muted)] py-1.5">Loading shared links...</p>
            ) : sessions.length === 0 ? (
              <p className="text-[11px] text-[var(--text-muted)] py-1">
                No team links saved yet. Create one above to share your session.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-line)] border border-[var(--border-line)] max-h-[200px] overflow-y-auto">
                {sessions.map((item) => {
                  const itemUrl = buildToolShareUrl(item.id);
                  const isBusy = busyId === item.id;
                  const isPublic = item.visibility === 'public';
                  return (
                    <li
                      key={item.id}
                      className="px-2 py-1.5 bg-[var(--bg-input)] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-[11px] font-medium text-[var(--text-primary)] truncate">
                            {item.title}
                          </p>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleShareVisibility(item)}
                            title={
                              isPublic
                                ? 'PUBLIC share link: click to make ADMIN ONLY'
                                : 'ADMIN ONLY share link: click to make PUBLIC'
                            }
                            className={`shrink-0 inline-flex items-center gap-0.5 px-1 py-0.2 font-mono text-[8.5px] uppercase tracking-wider border cursor-pointer disabled:opacity-45 ${
                              isPublic
                                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--draft-text,var(--text-muted))]'
                            }`}
                          >
                            {isPublic ? (
                              <Globe className="w-2.5 h-2.5" />
                            ) : (
                              <Lock className="w-2.5 h-2.5" />
                            )}
                            {isPublic ? 'PUBLIC' : 'ADMIN ONLY'}
                          </button>
                        </div>
                        <p className="font-mono text-[9.5px] text-[var(--text-muted)] truncate tabular-nums">
                          {[
                            item.coreLabel || 'Unset',
                            item.trifix || '',
                            item.clipCount > 0 ? `${item.clipCount} clips` : '',
                            item.createdByName,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleOpenShare(item)}
                          title="Load this shared session into the typing tool"
                          className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer disabled:opacity-40"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyUrl(item.id, itemUrl)}
                          title="Copy share link"
                          className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-text)] cursor-pointer"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-3 h-3 text-[var(--accent-text)]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeleteShare(item.id)}
                          title="Delete share link"
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--danger-text)] cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
