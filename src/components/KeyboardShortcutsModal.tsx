import { X } from 'lucide-react';
import { useEffect } from 'react';
import type { AppTheme } from '../types/enneagram';

interface KeyboardShortcutsModalProps {
  isEditor: boolean;
  isOwner: boolean;
  theme: AppTheme;
  onClose: () => void;
}

interface ShortcutRow {
  keys: string[];
  label: string;
}

function KeyCap({ children }: { children: string }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[26px] h-6 px-1.5 font-mono text-[11px] font-medium border border-[var(--border-strong)] bg-[var(--bg-bar)] text-[var(--accent-text)] shadow-[2px_2px_0_var(--border-line)]">
      {children}
    </kbd>
  );
}

function ShortcutGroup({ title, rows }: { title: string; rows: ShortcutRow[] }) {
  return (
    <div className="border border-[var(--border-line)] bg-[var(--bg-input)]">
      <div className="px-4 py-2 border-b border-[var(--border-line)] bg-[var(--bg-bar)] font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
        {title}
      </div>
      <ul className="divide-y divide-[var(--border-line)]">
        {rows.map((row) => (
          <li
            key={row.label}
            className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm"
          >
            <span className="text-[var(--text-secondary)]">{row.label}</span>
            <span className="flex items-center gap-1.5 shrink-0">
              {row.keys.map((key, idx) => (
                <span key={`${row.label}-${key}`} className="inline-flex items-center gap-1.5">
                  {idx > 0 && (
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">/</span>
                  )}
                  <KeyCap>{key}</KeyCap>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function KeyboardShortcutsModal({
  isEditor,
  isOwner,
  theme,
  onClose,
}: KeyboardShortcutsModalProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const searchAndThemeRows: ShortcutRow[] = [
    { keys: ['/', 'Ctrl+K'], label: 'Focus search bar' },
    {
      keys: ['T'],
      label: `Toggle theme (${theme === 'dark' ? 'switch to Light' : 'switch to Dark'})`,
    },
    { keys: ['G'], label: 'Switch grid / list layout' },
    { keys: ['C'], label: 'Clear active catalog filters' },
    { keys: ['?'], label: 'Open or close shortcuts' },
    { keys: ['Esc'], label: 'Close modal or blur search' },
  ];

  const viewRows: ShortcutRow[] = [
    { keys: ['1'], label: 'Catalog view' },
    { keys: ['2'], label: 'The Library (Archival Shelves)' },
    { keys: ['3'], label: 'Catalog · Compare entries' },
    ...(isEditor
      ? [
          { keys: ['4'], label: 'Typing Tool' },
          { keys: ['5'], label: 'Editorial Desk · Queue' },
          { keys: ['6'], label: 'Editorial Desk · Drafts' },
          { keys: ['7'], label: 'Editorial Desk · Archive' },
        ]
      : []),
    ...(isOwner ? [{ keys: ['8'], label: 'Admin Settings' }] : []),
  ];

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-enter w-full max-w-2xl bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] surface-elevation overflow-hidden">
        <div className="px-5 sm:px-6 py-4 newspaper-double-rule bg-[var(--bg-bar)] flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent-text)]">
              Reference Desk · Quick Keys
            </p>
            <h2
              id="keyboard-shortcuts-title"
              className="mt-1 font-masthead text-2xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.15] text-balance"
            >
              Keyboard Shortcuts
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ShortcutGroup title="Search & Controls" rows={searchAndThemeRows} />
          <ShortcutGroup title="Switch Views" rows={viewRows} />
        </div>

        <div className="px-5 sm:px-6 py-3 border-t border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span>Single-key shortcuts pause automatically while typing in text fields.</span>
          <span className="font-mono text-[11px] shrink-0">Press ? or Esc</span>
        </div>
      </div>
    </div>
  );
}
