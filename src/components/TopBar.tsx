import type { User } from 'firebase/auth';
import { ChevronDown, HelpCircle, LogOut, Plus, Search, User as UserIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSafeImageSrc } from '../lib/validation';
import type { ActiveNav, AppTheme, CustomSection, PageLabels } from '../types/enneagram';
import { SiteIcon } from './SiteIcon';
import { CloudSyncBadge } from './CloudSyncBadge';
import { useEditorialSiteConfig } from '../lib/editorialSiteStore';

interface TopBarProps {
  user: User | null;
  isOwner: boolean;
  isAdmin: boolean;
  activeView: ActiveNav;
  customSections: CustomSection[];
  pageLabels: PageLabels;
  hiddenPages?: string[];
  siteTitle?: string;
  editionLabel?: string;
  editionBanner?: string;
  theme: AppTheme;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
  onOpenSearch?: () => void;
  onSelectView: (view: ActiveNav) => void;
  onAddSection: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  signingIn: boolean;
  brandAsH1?: boolean;
}

export function TopBar({
  user,
  isOwner,
  isAdmin,
  activeView,
  customSections,
  pageLabels,
  hiddenPages = [],
  siteTitle = 'The Enneagram Movement Compendium',
  editionLabel = 'Vol. I · Archival Edition',
  editionBanner = 'People, Type Patterns & Instincts',
  theme,
  onToggleTheme,
  onOpenShortcuts,
  onOpenSearch,
  onSelectView,
  onAddSection,
  onSignIn,
  onSignOut,
  signingIn,
  brandAsH1 = false,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [navScrollEdges, setNavScrollEdges] = useState({ left: false, right: false });
  const menuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const navScrollRef = useRef<HTMLDivElement>(null);
  const isEditor = isOwner || isAdmin;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    }
    if (menuOpen || moreMenuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen, moreMenuOpen]);

  useEffect(() => {
    const el = navScrollRef.current;
    if (!el) return;
    function updateEdges() {
      const node = navScrollRef.current;
      if (!node) return;
      const maxScroll = node.scrollWidth - node.clientWidth;
      setNavScrollEdges({
        left: node.scrollLeft > 2,
        right: maxScroll > 2 && node.scrollLeft < maxScroll - 2,
      });
    }
    updateEdges();
    el.addEventListener('scroll', updateEdges, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateEdges) : null;
    ro?.observe(el);
    window.addEventListener('resize', updateEdges);
    return () => {
      el.removeEventListener('scroll', updateEdges);
      ro?.disconnect();
      window.removeEventListener('resize', updateEdges);
    };
  }, [customSections.length, hiddenPages.length, isOwner, isAdmin, user]);

  const roleLabel = isOwner ? 'Owner' : isAdmin ? 'Admin' : 'Member';

  const editorialConfig = useEditorialSiteConfig();

  const baseReaderNav: Array<{ view: ActiveNav; label: string; hidden: boolean }> = [
    {
      view: 'lineage',
      label: pageLabels.lineage,
      hidden: editorialConfig.nav.lineage.hidden || hiddenPages.includes('lineage'),
    },
    {
      view: 'library',
      label: pageLabels.library,
      hidden: editorialConfig.nav.library.hidden || hiddenPages.includes('library'),
    },
    {
      view: 'catalog',
      label: pageLabels.catalog,
      hidden: editorialConfig.nav.catalog.hidden || hiddenPages.includes('catalog'),
    },
    {
      view: 'about',
      label: pageLabels.about,
      hidden: editorialConfig.nav.about.hidden || hiddenPages.includes('about'),
    },
    {
      view: 'featured',
      label: 'Get Featured',
      hidden: hiddenPages.includes('featured'),
    },
    ...customSections.map((section) => ({
      view: `section:${section.slug}` as ActiveNav,
      label: section.hidden ? `${section.title} (Hidden)` : section.title,
      hidden: Boolean(section.hidden),
    })),
  ];

  const readerNavItems = baseReaderNav.filter((item) => isOwner || !item.hidden);

  const ownerNavItems: Array<{ view: ActiveNav; label: string }> = [
    ...(user && isEditor ? [{ view: 'typing' as ActiveNav, label: pageLabels.typing || 'Tool' }] : []),
    ...(user && isEditor ? [{ view: 'typing-manager' as ActiveNav, label: 'Type Analysis' }] : []),
    ...(user && isEditor ? [{ view: 'desk' as ActiveNav, label: 'Desk' }] : []),
    ...(user && isEditor ? [{ view: 'studio' as ActiveNav, label: 'Studio' }] : []),
    ...(user && isOwner ? [{ view: 'admins' as ActiveNav, label: 'Settings' }] : []),
  ];

  const navItems = [...readerNavItems, ...ownerNavItems];

  function handleSelect(view: ActiveNav) {
    onSelectView(view);
    setMobileNavOpen(false);
    setMenuOpen(false);
    setMoreMenuOpen(false);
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
      ? pageLabels.library
      : activeView === 'compare'
        ? `${pageLabels.catalog} · Compare`
        : activeView === 'typing'
          ? pageLabels.typing
          : activeView === 'lineage'
            ? pageLabels.lineage
            : activeView === 'about'
              ? pageLabels.about
              : activeView === 'featured'
                ? 'Open Submissions · Get Featured'
                : activeView === 'entertainment'
                ? 'For Entertainment'
                : activeView === 'desk'
                  ? 'Editorial · Desk'
                  : activeView === 'typing-manager'
                    ? 'Type Analysis'
                    : activeView === 'studio'
                      ? 'Desk · Format Studio'
                      : activeView === 'admins'
                        ? 'Edition · Settings'
                      : activeView.startsWith('section:')
                        ? `Section · ${
                            customSections.find((s) => `section:${s.slug}` === activeView)?.title ??
                            'Dispatch'
                          }`
                        : `${pageLabels.catalog} · 9 Types`;

  return (
    <header className="relative z-30 bg-[var(--bg-header)] border-b border-[var(--border-strong)]">
      {/* Newspaper Edition Dateline Strip */}
      <div className="border-b border-[var(--border-line)] bg-[var(--bg-bar)]/80">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-7 flex items-center justify-between gap-2 sm:gap-3 font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.09em] sm:tracking-[0.13em] text-[var(--text-muted)] min-w-0">
          <span className="truncate min-w-0">{editionLabel || 'Vol. I · Archival Edition'}</span>
          {editionBanner && (
            <span className="hidden lg:inline truncate min-w-0">{editionBanner}</span>
          )}
          <span className="tabular-nums shrink-0 whitespace-nowrap sm:hidden">{editionDateShort}</span>
          <span className="tabular-nums shrink-0 whitespace-nowrap hidden sm:inline">{editionDate}</span>
        </div>
      </div>

      {/* Centered Broadsheet Masthead Nameplate */}
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-2.5 sm:py-3.5 flex flex-col lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 lg:gap-4 min-w-0">
        <div className="hidden lg:flex items-center justify-start min-w-0">
          <span className="border border-[var(--border-line)] px-2.5 py-1 bg-[var(--bg-bar)] font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] whitespace-nowrap truncate max-w-[175px] xl:max-w-[210px]">
            {mastheadIndexLabel}
          </span>
        </div>

        {(() => {
          const brandButton = (
            <button
              type="button"
              onClick={() => handleSelect('lineage')}
              className="font-masthead text-[17px] sm:text-[19px] md:text-[21px] lg:text-[21px] xl:text-[23px] font-bold tracking-tight leading-[1.15] text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 sm:gap-2.5 min-w-0 max-w-full text-center"
            >
              <img
                src="/logo.png"
                alt="The Enneagram Movement Compendium logo"
                width={26}
                height={26}
                className={`w-5 h-5 sm:w-6 sm:h-6 xl:w-[26px] xl:h-[26px] object-contain shrink-0 transition-[filter] ${
                  theme === 'dark' ? 'brightness-[1.7] contrast-[0.95]' : ''
                }`}
              />
              <span className="min-w-0 break-words">{siteTitle || 'The Enneagram Movement Compendium'}</span>
            </button>
          );
          return brandAsH1 ? (
            <h1 className="m-0 leading-none flex justify-center min-w-0 max-w-full">
              {brandButton}
            </h1>
          ) : (
            brandButton
          );
        })()}

        <div className="flex items-center justify-center lg:justify-end lg:justify-self-end gap-2 w-full lg:w-auto shrink-0 min-w-0">
          {user && isEditor && (
            <div className="hidden md:inline-flex">
              <CloudSyncBadge onOpenStudio={() => handleSelect('studio')} />
            </div>
          )}
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Sitewide search"
              title="Sitewide search (/)"
              className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" strokeWidth={1.45} absoluteStrokeWidth aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="hidden sm:inline-flex w-10 h-10 sm:w-9 sm:h-9 items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer shrink-0"
          >
            <HelpCircle className="w-4 h-4" strokeWidth={1.45} absoluteStrokeWidth aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme (T)' : 'Dark theme (T)'}
            className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer shrink-0"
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
              className="h-10 sm:h-9 px-3.5 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Signing in...' : 'Sign in'}
            </button>
          ) : (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="h-10 sm:h-9 flex items-center gap-2 pl-1.5 pr-2.5 border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            className="md:hidden h-10 px-3 inline-flex items-center justify-center gap-1.5 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer shrink-0 font-mono text-[10.5px] uppercase tracking-wider"
          >
            {mobileNavOpen ? (
              <X className="w-4 h-4 shrink-0" strokeWidth={1.45} absoluteStrokeWidth />
            ) : (
              <SiteIcon slot="topbar.mobileMenu" className="w-4 h-4 shrink-0" strokeWidth={1.45} />
            )}
            <span>{mobileNavOpen ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      </div>

      {/* Compact Active Section Bar on Mobile (< md) */}
      <div className="md:hidden border-t border-[var(--border-line)] bg-[var(--bg-bar)]/70 px-3.5 py-1.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] shrink-0">
          {mastheadIndexLabel}
        </span>
        <div className="flex items-center gap-2 min-w-0">
          {user && isEditor && (
            <CloudSyncBadge compact onOpenStudio={() => handleSelect('studio')} />
          )}
        </div>
      </div>

      {/* Broadsheet Section Navigation Strip */}
      <nav
        aria-label="Primary"
        className="hidden md:block border-t-2 border-[var(--border-strong)] bg-[var(--bg-bar)]/55"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-between xl:justify-center gap-2 min-w-0">
          {/* Scrollable reader links with subtle edge fade indicators */}
          <div className="relative flex-1 xl:flex-none min-w-0 h-full">
            {navScrollEdges.left && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-7 z-10 bg-gradient-to-r from-[var(--bg-bar)] to-transparent"
              />
            )}
            {navScrollEdges.right && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-7 z-10 bg-gradient-to-l from-[var(--bg-bar)] to-transparent"
              />
            )}

            <div
              ref={navScrollRef}
              className="h-full flex items-center justify-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex items-center h-full divide-x divide-[var(--border-line)] border-x border-[var(--border-line)]/70 shrink-0">
                {readerNavItems.map(({ view, label }) => {
                  const isActive = activeView === view;
                  return (
                    <button
                      key={view}
                      type="button"
                      onClick={() => handleSelect(view)}
                      className={`relative h-full px-3.5 lg:px-4 xl:px-5 inline-flex items-center font-mono text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            </div>
          </div>

          {/* Standalone For Entertainment destination, visually separated from real-world archive links */}
          <div className="hidden md:flex items-center h-full ml-1 pl-2 lg:pl-3 border-l border-[var(--border-line)]/80 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('entertainment')}
              title="Fictional characters typed for fun — separate from the real-world archive"
              className={`relative h-full px-3 lg:px-3.5 inline-flex items-center font-mono text-[10.5px] uppercase tracking-[0.11em] italic transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'entertainment'
                  ? 'text-[var(--accent-text)] font-medium bg-[var(--bg-surface)] not-italic'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/45'
              }`}
            >
              For Entertainment
              {activeView === 'entertainment' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-[2px] rounded-none bg-[var(--accent)]"
                />
              )}
            </button>
          </div>

          {/* Single grouped Workspace menu for editor/owner destinations */}
          {(ownerNavItems.length > 0 || (user && isOwner)) && (
            <div
              className="relative h-full flex items-center ml-1 pl-2 lg:pl-3 border-l-2 border-[var(--border-strong)]/60 shrink-0"
              ref={moreMenuRef}
            >
              {(() => {
                const activeWorkspaceItem = ownerNavItems.find((item) => item.view === activeView);
                const isWorkspaceActive = Boolean(activeWorkspaceItem);
                return (
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((prev) => !prev)}
                    aria-expanded={moreMenuOpen}
                    aria-haspopup="menu"
                    className={`relative h-full px-3 lg:px-3.5 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isWorkspaceActive || moreMenuOpen
                        ? 'text-[var(--accent-text)] bg-[var(--bg-surface)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/45'
                    }`}
                  >
                    <span>
                      {activeWorkspaceItem ? `Workspace · ${activeWorkspaceItem.label}` : 'Workspace'}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`}
                    />
                    {isWorkspaceActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 inset-x-0 h-[2px] rounded-none bg-[var(--accent)]"
                      />
                    )}
                  </button>
                );
              })()}

              {moreMenuOpen && (
                <div
                  role="menu"
                  aria-label="Editor workspace"
                  className="modal-enter absolute right-0 top-full mt-0 w-56 bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] py-1.5 z-40 surface-elevation"
                >
                  <div className="px-3.5 py-1.5 border-b border-[var(--border-line)]">
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      Editorial Workspace
                    </span>
                  </div>
                  {ownerNavItems.map(({ view, label }) => {
                    const isActive = activeView === view;
                    return (
                      <button
                        key={view}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelect(view)}
                        className={`w-full px-3.5 py-2.5 text-left font-mono text-[11px] uppercase tracking-[0.12em] transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                          isActive
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span>{label}</span>
                        {isActive && (
                          <span className="w-1.5 h-1.5 bg-[var(--accent)] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                  {user && isOwner && (
                    <>
                      <div className="my-1 border-t border-[var(--border-line)]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onAddSection();
                        }}
                        className="w-full px-3.5 py-2.5 text-left inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-text)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.5} absoluteStrokeWidth />
                        <span>New Section</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      {mobileNavOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden bar-enter border-t border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-3 space-y-3 max-h-[65dvh] overflow-y-auto"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2">
            {readerNavItems.map(({ view, label }) => {
              const isActive = activeView === view;
              return (
                <button
                  key={view}
                  type="button"
                  onClick={() => handleSelect(view)}
                  className={`min-h-[44px] px-2.5 py-2 text-left font-mono text-[11px] uppercase tracking-[0.12em] border transition-colors truncate cursor-pointer ${
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                      : 'border-[var(--border-line)]/70 bg-[var(--bg-input)]/40 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {(ownerNavItems.length > 0 || (user && isOwner)) && (
            <div className="pt-2.5 border-t border-[var(--border-line)] space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Workspace
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-2">
                {ownerNavItems.map(({ view, label }) => {
                  const isActive = activeView === view;
                  return (
                    <button
                      key={view}
                      type="button"
                      onClick={() => handleSelect(view)}
                      className={`min-h-[44px] px-2.5 py-2 text-left font-mono text-[11px] uppercase tracking-[0.12em] border transition-colors truncate cursor-pointer ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                          : 'border-[var(--border-line)]/70 bg-[var(--bg-input)]/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                    className="min-h-[44px] px-2.5 py-2 text-left inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] border border-[var(--border-line)]/70 text-[var(--accent-text)] hover:opacity-80 transition-opacity whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} absoluteStrokeWidth />
                    <span>New Section</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border-line)] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleSelect('entertainment')}
              className={`min-h-[44px] w-full px-3 py-2 text-left font-mono text-[11px] uppercase tracking-[0.11em] border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                activeView === 'entertainment'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                  : 'border-[var(--border-line)]/80 bg-[var(--bg-bar)]/50 text-[var(--text-muted)] hover:text-[var(--text-primary)] italic'
              }`}
            >
              <span>For Entertainment</span>
              <span className="text-[9.5px] tracking-[0.1em] not-italic opacity-80">Fictional</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
