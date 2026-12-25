import type { User } from 'firebase/auth';
import { ChevronDown, HelpCircle, LogOut, Plus, User as UserIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSafeImageSrc } from '../lib/validation';
import type { ActiveNav, AppTheme, CustomSection } from '../types/enneagram';
import { SiteIcon } from './SiteIcon';
import { useEditorialSiteConfig } from '../lib/editorialSiteStore';

interface TopBarProps {
  user: User | null;
  isOwner: boolean;
  isAdmin: boolean;
  activeView: ActiveNav;
  customSections: CustomSection[];
  hiddenPages?: string[];
  siteTitle?: string;
  editionLabel?: string;
  editionBanner?: string;
  theme: AppTheme;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
  onSelectView: (view: ActiveNav) => void;
  onAddSection: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  signingIn: boolean;
}

export function TopBar({
  user,
  isOwner,
  isAdmin,
  activeView,
  customSections,
  hiddenPages = [],
  siteTitle = 'The Enneagram Compendium',
  editionLabel = 'Vol. I · Archival Edition',
  editionBanner = 'Character, Trifix & Instinctive Record',
  theme,
  onToggleTheme,
  onOpenShortcuts,
  onSelectView,
  onAddSection,
  onSignIn,
  onSignOut,
  signingIn,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isEditor = isOwner || isAdmin;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const roleLabel = isOwner ? 'Owner' : isAdmin ? 'Admin' : 'Member';

  const editorialConfig = useEditorialSiteConfig();

  const baseReaderNav: Array<{ view: ActiveNav; label: string; hidden: boolean }> = [
    {
      view: 'catalog',
      label: editorialConfig.nav.catalog.label,
      hidden: editorialConfig.nav.catalog.hidden || hiddenPages.includes('catalog'),
    },
    {
      view: 'library',
      label: editorialConfig.nav.library.label,
      hidden: editorialConfig.nav.library.hidden || hiddenPages.includes('library'),
    },
    {
      view: 'typing',
      label: editorialConfig.nav.typing.label,
      hidden: editorialConfig.nav.typing.hidden || hiddenPages.includes('typing'),
    },
    {
      view: 'lineage',
      label: editorialConfig.nav.lineage.label,
      hidden: editorialConfig.nav.lineage.hidden || hiddenPages.includes('lineage'),
    },
    {
      view: 'about',
      label: editorialConfig.nav.about.label,
      hidden: editorialConfig.nav.about.hidden || hiddenPages.includes('about'),
    },
    ...customSections.map((section) => ({
      view: `section:${section.slug}` as ActiveNav,
      label: section.hidden ? `${section.title} (Hidden)` : section.title,
      hidden: Boolean(section.hidden),
    })),
  ];

  const readerNavItems = baseReaderNav.filter((item) => isOwner || !item.hidden);

  const ownerNavItems: Array<{ view: ActiveNav; label: string }> = [
    ...(user && isEditor ? [{ view: 'desk' as ActiveNav, label: 'Desk' }] : []),
    ...(user && isEditor ? [{ view: 'studio' as ActiveNav, label: 'Studio' }] : []),
    ...(user && isOwner ? [{ view: 'admins' as ActiveNav, label: 'Settings' }] : []),
  ];

  const navItems = [...readerNavItems, ...ownerNavItems];

  function handleSelect(view: ActiveNav) {
    onSelectView(view);
    setMobileNavOpen(false);
    setMenuOpen(false);
  }

  const editionDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const editionDateShort = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const mastheadIndexLabel =
    activeView === 'library'
      ? 'Section II · Library'
      : activeView === 'compare'
        ? 'Catalog · Compare'
        : activeView === 'typing'
          ? 'Desk · Analysis Tool'
          : activeView === 'lineage'
            ? 'Archive · Lineage'
            : activeView === 'about'
              ? 'Colophon · About'
              : activeView === 'desk'
              ? 'Editorial · Desk'
              : activeView === 'studio'
                ? 'Desk · Format Studio'
                : activeView === 'admins'
                  ? 'Edition · Settings'
                : activeView.startsWith('section:')
                  ? `Section · ${
                      customSections.find((s) => `section:${s.slug}` === activeView)?.title ??
                      'Dispatch'
                    }`
                  : 'Index · 9 Types';

  return (
    <header className="relative z-30 bg-[var(--bg-header)] border-b border-[var(--border-strong)]">
      {/* Newspaper Edition Dateline Strip */}
      <div className="border-b border-[var(--border-line)] bg-[var(--bg-bar)]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-7 flex items-center justify-between gap-3 font-mono text-[10.5px] uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[var(--text-muted)]">
          <span className="truncate min-w-0">{editionLabel || 'Vol. I · Archival Edition'}</span>
          {editionBanner && (
            <span className="hidden lg:inline truncate">{editionBanner}</span>
          )}
          <span className="tabular-nums shrink-0 sm:hidden">{editionDateShort}</span>
          <span className="tabular-nums shrink-0 hidden sm:inline">{editionDate}</span>
        </div>
      </div>

      {/* Centered Broadsheet Masthead Nameplate */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4.5 flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr] items-center gap-3 lg:gap-6">
        <div className="hidden lg:flex items-center justify-start min-w-0">
          <span className="border border-[var(--border-line)] px-2.5 py-1 bg-[var(--bg-bar)] font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--text-muted)] whitespace-nowrap truncate max-w-[220px]">
            {mastheadIndexLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => handleSelect('catalog')}
          className="font-masthead text-[20px] sm:text-2xl md:text-3xl lg:text-[34px] font-bold tracking-tight leading-[1.15] text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer inline-flex items-center justify-center gap-2.5 sm:gap-3 min-w-0 max-w-full text-center"
        >
          <SiteIcon
            slot="masthead.emblem"
            className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-[var(--accent)] shrink-0"
            strokeWidth={1.45}
          />
          <span className="min-w-0 break-words">{siteTitle || 'The Enneagram Compendium'}</span>
        </button>

        <div className="flex items-center justify-center lg:justify-end gap-2 w-full lg:w-auto shrink-0">
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="hidden sm:inline-flex w-9 h-9 items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer shrink-0"
          >
            <HelpCircle className="w-4 h-4" strokeWidth={1.45} absoluteStrokeWidth aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme (T)' : 'Dark theme (T)'}
            className="w-9 h-9 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer shrink-0"
          >
            {theme === 'dark' ? (
              <SiteIcon slot="topbar.themeLight" className="w-4 h-4" strokeWidth={1.45} />
            ) : (
              <SiteIcon slot="topbar.themeDark" className="w-4 h-4" strokeWidth={1.45} />
            )}
          </button>

          {!user ? (
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="h-9 px-3.5 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Signing in...' : 'Sign in'}
            </button>
          ) : (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="h-9 flex items-center gap-2 pl-1.5 pr-2.5 border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-expanded={menuOpen}
                aria-label="Account menu"
              >
                {(() => {
                  const safeAvatar = user.photoURL ? getSafeImageSrc(user.photoURL) : null;
                  return safeAvatar ? (
                    <img
                      src={safeAvatar}
                      alt={user.displayName ?? 'Account'}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-none object-cover bg-[var(--bg-muted)] ring-1 ring-[var(--border-line)]"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-none flex items-center justify-center bg-[var(--bg-muted)] text-[var(--text-secondary)]">
                      <UserIcon className="w-3.5 h-3.5" />
                    </span>
                  );
                })()}
                <span className="hidden sm:inline text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-medium max-w-[100px] truncate">
                  {user.displayName?.split(' ')[0] || roleLabel}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              </button>

              {menuOpen && (
                <div className="modal-enter absolute right-0 mt-2 w-60 bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] py-2 z-40 surface-elevation">
                  <div className="px-4 py-2.5 border-b border-[var(--border-line)]">
                    <p className="text-sm font-serif font-medium text-[var(--text-primary)] truncate">
                      {user.displayName || 'Account'}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{user.email}</p>
                    <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)] mt-1.5">
                      {roleLabel}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            className="md:hidden w-9 h-9 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer shrink-0"
          >
            {mobileNavOpen ? (
              <X className="w-4 h-4" strokeWidth={1.45} absoluteStrokeWidth />
            ) : (
              <SiteIcon slot="topbar.mobileMenu" className="w-4 h-4" strokeWidth={1.45} />
            )}
          </button>
        </div>
      </div>

      {/* Broadsheet Section Navigation Strip */}
      <nav
        aria-label="Primary"
        className="hidden md:block border-t-2 border-[var(--border-strong)] bg-[var(--bg-bar)]/55"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-center overflow-x-auto">
          <div className="flex items-center h-full divide-x divide-[var(--border-line)] border-x border-[var(--border-line)]/70">
            {readerNavItems.map(({ view, label }) => {
              const isActive = activeView === view;
              return (
                <button
                  key={view}
                  type="button"
                  onClick={() => handleSelect(view)}
                  className={`relative h-full px-4 lg:px-5 inline-flex items-center font-mono text-[11px] uppercase tracking-[0.13em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[var(--text-primary)] font-medium bg-[var(--bg-surface)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/45'
                  }`}
                >
                  {label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[2px] rounded-none bg-[var(--accent)]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {(ownerNavItems.length > 0 || (user && isOwner)) && (
            <div className="flex items-center h-full ml-3 pl-3 border-l-2 border-[var(--border-strong)]/60 gap-1">
              {ownerNavItems.map(({ view, label }) => {
                const isActive = activeView === view;
                return (
                  <button
                    key={view}
                    type="button"
                    onClick={() => handleSelect(view)}
                    className={`relative h-full px-3.5 inline-flex items-center font-mono text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'text-[var(--accent-text)] font-medium bg-[var(--bg-surface)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/45'
                    }`}
                  >
                    {label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 inset-x-0 h-[2px] rounded-none bg-[var(--accent)]"
                      />
                    )}
                  </button>
                );
              })}
              {user && isOwner && (
                <button
                  type="button"
                  onClick={onAddSection}
                  aria-label="Create new section"
                  title="Create new section"
                  className="h-full px-3 inline-flex items-center justify-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-text)] hover:bg-[var(--bg-hover)]/60 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.5} absoluteStrokeWidth />
                  <span>Section</span>
                </button>
              )}
            </div>
          )}
        </div>
      </nav>

      {mobileNavOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden bar-enter border-t border-[var(--border-line)] bg-[var(--bg-surface)] px-5 py-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5"
        >
          {navItems.map(({ view, label }) => {
            const isActive = activeView === view;
            return (
              <button
                key={view}
                type="button"
                onClick={() => handleSelect(view)}
                className={`py-1.5 font-mono text-[11px] uppercase tracking-[0.13em] border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent)] text-[var(--text-primary)] font-medium'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            );
          })}
          {user && isOwner && (
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onAddSection();
              }}
              className="py-1.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--accent-text)] hover:opacity-80 transition-opacity whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} absoluteStrokeWidth />
              Section
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
