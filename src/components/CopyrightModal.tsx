import { X } from 'lucide-react';
import { useEffect } from 'react';

interface CopyrightModalProps {
  siteTitle: string;
  onClose: () => void;
}

export function CopyrightModal({ siteTitle, onClose }: CopyrightModalProps) {
  const year = new Date().getFullYear();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="copyright-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl max-h-[85vh] flex flex-col">
        <div className="px-5 py-3.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Colophon &amp; Legal Notice
            </p>
            <h2
              id="copyright-modal-title"
              className="mt-0.5 font-masthead text-xl font-bold text-[var(--text-primary)]"
            >
              Copyright &amp; Terms of Use
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close copyright notice"
            className="p-1.5 border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-5 overflow-y-auto space-y-5 text-sm leading-relaxed text-[var(--text-secondary)]">
          <div className="border-l-2 border-[var(--accent)] pl-3.5 py-0.5">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-primary)]">
              © {year} {siteTitle}. All rights reserved.
            </p>
          </div>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Original Content &amp; Editorial Design
            </h3>
            <p>
              All original writing, profile analyses, comparative notes, library essays,
              interactive tools, visual templates, and archival formatting published on{' '}
              <span className="text-[var(--text-primary)]">{siteTitle}</span> are protected
              by copyright and remain the property of the publication unless otherwise noted.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Quotation, Sharing &amp; Permissions
            </h3>
            <p>
              Short excerpts and individual links may be shared for commentary, study, or
              discussion with clear attribution to {siteTitle}. Bulk copying, automated
              scraping, redistribution, or commercial reuse of site content or exported cards
              requires prior written permission.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Third-Party Media &amp; Fictional Characters
            </h3>
            <p>
              Portraits, linked video recordings, trademarks, and fictional characters
              referenced in the <span className="italic">For Entertainment</span> section
              belong to their respective owners and are included for editorial commentary,
              analysis, and educational or entertainment purposes. If you are a rights holder
              and would like an item credited or removed, please reach out via our official
              channels below.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Editorial Disclaimer
            </h3>
            <p>
              Entries reflect independent typological interpretation for research, discussion,
              and entertainment. They do not constitute clinical, psychological, or medical
              assessment.
            </p>
          </section>

          <div className="pt-3 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-muted)]">
            <span>
              Official channels:{' '}
              <a
                href="https://www.youtube.com/@enneagramcompendium"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-text)] hover:underline"
              >
                YouTube
              </a>
              {' · '}
              <a
                href="https://www.instagram.com/enneagramcompendium/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-text)] hover:underline"
              >
                Instagram
              </a>
              {' · '}
              <a
                href="https://discord.gg/UP9HGaCpDG"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-text)] hover:underline"
              >
                Discord
              </a>
            </span>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-line)] bg-[var(--bg-bar)]/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 border border-[var(--border-strong)] bg-[var(--accent)] text-[var(--accent-fg)] font-mono text-[11px] uppercase tracking-[0.12em] hover:opacity-90 transition-opacity cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
