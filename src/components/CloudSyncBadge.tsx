import { AlertTriangle, Check, Cloud, CloudOff, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  getStudioSyncSnapshot,
  refreshStudioCloudSync,
  subscribeStudioSyncState,
  type StudioCollectionSyncState,
  type StudioSyncSnapshot,
  type SyncConnectionState,
} from '../lib/studioCloudStore';

interface CloudSyncBadgeProps {
  onOpenStudio?: () => void;
  compact?: boolean;
}

function formatLastSync(ms: number | null): string {
  if (!ms) return 'Not yet synced';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function collectionStatusText(state: StudioCollectionSyncState): string {
  if (state.status === 'offline') return state.fromCache ? 'Cached' : 'Offline';
  if (state.status === 'syncing') return state.hasPendingWrites ? 'Saving…' : 'Syncing…';
  if (state.status === 'error') return 'Error';
  if (state.status === 'synced') return `${state.count} synced`;
  return 'Standby';
}

function getBadgeMeta(status: SyncConnectionState, subscribed: boolean) {
  switch (status) {
    case 'offline':
      return {
        label: 'Offline',
        dotClass: 'bg-amber-500',
        textClass: 'text-amber-700 dark:text-amber-300',
        borderClass: 'border-amber-500/45',
        Icon: CloudOff,
      };
    case 'syncing':
      return {
        label: 'Syncing',
        dotClass: 'bg-[var(--accent)] animate-pulse',
        textClass: 'text-[var(--accent-text)]',
        borderClass: 'border-[var(--accent)]/50',
        Icon: Loader2,
      };
    case 'error':
      return {
        label: 'Sync issue',
        dotClass: 'bg-[var(--danger-text)]',
        textClass: 'text-[var(--danger-text)]',
        borderClass: 'border-[var(--danger-border)]',
        Icon: AlertTriangle,
      };
    case 'synced':
      return {
        label: 'Synced',
        dotClass: 'bg-emerald-500',
        textClass: 'text-[var(--text-secondary)]',
        borderClass: 'border-[var(--border-line)]',
        Icon: Cloud,
      };
    default:
      return {
        label: subscribed ? 'Ready' : 'Cloud',
        dotClass: 'bg-[var(--text-muted)]/60',
        textClass: 'text-[var(--text-muted)]',
        borderClass: 'border-[var(--border-line)]',
        Icon: Cloud,
      };
  }
}

export function CloudSyncBadge({ onOpenStudio, compact = false }: CloudSyncBadgeProps) {
  const [snap, setSnap] = useState<StudioSyncSnapshot>(() => getStudioSyncSnapshot());
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = subscribeStudioSyncState(setSnap);
    void refreshStudioCloudSync();
    return unsub;
  }, []);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const meta = getBadgeMeta(snap.overall, snap.subscribed);
  const Icon = meta.Icon;

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Cloud sync status: ${meta.label}`}
        title={`Cloud Decks & Templates: ${meta.label}`}
        className={`inline-flex items-center gap-1.5 border bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors cursor-pointer font-mono uppercase tracking-wider whitespace-nowrap ${meta.borderClass} ${meta.textClass} ${
          compact ? 'h-6 px-2 text-[9.5px]' : 'h-9 px-2.5 text-[10px]'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`} aria-hidden="true" />
        <Icon
          className={`w-3.5 h-3.5 shrink-0 ${snap.overall === 'syncing' ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{meta.label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Cloud sync details"
          className="modal-enter absolute right-0 mt-2 w-64 border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] p-3 z-50 surface-elevation space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-line)]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                Cloud Sync
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {snap.browserOnline ? 'Cloud SQL connected' : 'Browser offline'}
              </p>
            </div>
            <span className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase ${meta.textClass}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
              {meta.label}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-secondary)]">
                Decks
              </span>
              <span className="font-mono text-[10.5px] text-[var(--text-primary)] tabular-nums inline-flex items-center gap-1">
                {snap.decks.status === 'synced' && <Check className="w-3 h-3 text-emerald-500" />}
                {collectionStatusText(snap.decks)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-secondary)]">
                Templates
              </span>
              <span className="font-mono text-[10.5px] text-[var(--text-primary)] tabular-nums inline-flex items-center gap-1">
                {snap.templates.status === 'synced' && <Check className="w-3 h-3 text-emerald-500" />}
                {collectionStatusText(snap.templates)}
              </span>
            </div>
          </div>

          {(snap.decks.error || snap.templates.error) && (
            <p className="text-[11px] text-[var(--danger-text)] bg-[var(--danger-bg)] border border-[var(--danger-border)] px-2 py-1.5 leading-snug break-words">
              {snap.decks.error || snap.templates.error}
            </p>
          )}

          <div className="pt-2 border-t border-[var(--border-line)] flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)]">
            <span>Last sync: {formatLastSync(snap.lastSyncedAtMs)}</span>
            {onOpenStudio && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenStudio();
                }}
                className="uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
              >
                Studio
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
