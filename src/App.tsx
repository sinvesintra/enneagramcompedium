import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Archive,
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileJson,
  FileSpreadsheet,
  Instagram,
  Plus,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Trash2,
  Youtube,
  X,
} from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CardSizeControl } from './components/CardSizeControl';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CopyrightModal } from './components/CopyrightModal';
import { DiscordIcon } from './components/DiscordIcon';
import { EditorialPageHeader } from './components/EditorialHeader';
import { EntryCard } from './components/EntryCard';
import { EntryDetailModal } from './components/EntryDetailModal';
import { EntryFormModal } from './components/EntryFormModal';
import { EntryTableView } from './components/EntryTableView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { PortraitImage } from './components/PortraitImage';
import { SiteIcon } from './components/SiteIcon';
import { SectionFormModal } from './components/SectionFormModal';
import { SitewideSearchModal } from './components/SitewideSearchModal';
import { SubmissionModal } from './components/SubmissionModal';
import { TopBar } from './components/TopBar';
import { TypingNextModal } from './components/TypingNextModal';
import { TypingNextSection } from './components/TypingNextSection';
import {
  type CardSizePreferences,
  getCardAspectClass,
  getCardDensity,
  getCardGridClass,
  loadCardSizePrefs,
  saveCardSizePrefs,
} from './lib/cardSizePrefs';

const AboutView = lazy(() =>
  import('./components/AboutView').then((m) => ({ default: m.AboutView })),
);
const AdminManagementView = lazy(() =>
  import('./components/AdminManagementView').then((m) => ({ default: m.AdminManagementView })),
);
const CarouselStudioView = lazy(() =>
  import('./components/CarouselStudioView').then((m) => ({ default: m.CarouselStudioView })),
);
const CompareView = lazy(() =>
  import('./components/CompareView').then((m) => ({ default: m.CompareView })),
);
const CustomSectionView = lazy(() =>
  import('./components/CustomSectionView').then((m) => ({ default: m.CustomSectionView })),
);
const EditorialDeskView = lazy(() =>
  import('./components/EditorialDeskView').then((m) => ({ default: m.EditorialDeskView })),
);
const EntertainmentView = lazy(() =>
  import('./components/EntertainmentView').then((m) => ({ default: m.EntertainmentView })),
);
const GetFeaturedView = lazy(() =>
  import('./components/GetFeaturedView').then((m) => ({ default: m.GetFeaturedView })),
);
const HistoricalLineageView = lazy(() =>
  import('./components/HistoricalLineageView').then((m) => ({ default: m.HistoricalLineageView })),
);
const LibraryView = lazy(() =>
  import('./components/LibraryView').then((m) => ({ default: m.LibraryView })),
);
const TypesGuideView = lazy(() =>
  import('./components/TypesGuideView').then((m) => ({ default: m.TypesGuideView })),
);
const TypingProfilesManagerView = lazy(() =>
  import('./components/TypingProfilesManagerView').then((m) => ({
    default: m.TypingProfilesManagerView,
  })),
);
const TypingToolView = lazy(() =>
  import('./components/TypingToolView').then((m) => ({ default: m.TypingToolView })),
);
import { exportEntryCardAsImage } from './lib/cardExport';
import { exportEntriesAsCsv, exportEntriesAsJson } from './lib/export';
import { usePublicationFontPairing } from './lib/fontPairings';
import {
  ApiError,
  auth,
  batchDeleteEntries,
  batchSetEntryVisibility,
  createCustomSection,
  createEntry,
  createTypingNext,
  deleteCustomSection,
  deleteEntry,
  deleteEntryVideoNote,
  deleteTypingNext,
  fetchSiteSettings,
  formatFirebaseAuthError,
  getEntryById,
  listCustomSections,
  listEntries,
  listTypingNext,
  onSessionExpired,
  resolveRedirectSignIn,
  saveEntryVideoNote,
  setEntryVideoNoteVisibility,
  setEntryVideoVisibility,
  setEntryVisibility,
  signInWithGoogle,
  signOutUser,
  syncSessionRole,
  updateCustomSection,
  updateEntry,
  updateSiteSettings,
  updateTypingNext,
} from './lib/firebase';
import { loadLibraryV2State, type InstinctId, type LibraryTabId } from './lib/libraryStore';
import { applyDocumentSeo, buildPageSeo } from './lib/seo';
import { buildCanonicalPath, parseAppRoute } from './lib/seoRoutes';
import {
  entryMatchesTritypeSearch,
  findTritypeProfile,
  getOrderedTritypeBreakdown,
} from './lib/tritypes';
import {
  ALL_TRIAD_POINTS,
  CATEGORIES,
  CORE_META,
  CORE_TYPES,
  DEFAULT_SITE_SETTINGS,
  INSTINCTS,
  VERIFICATION_STATUS_META,
  compareEntriesByInstinctOrder,
  compareEntriesByTypeOrder,
  formatCoreWing,
  formatEntrySummary,
  formatTrifix,
  matchesTriadPointFilter,
  resolveEntryVerificationStatus,
} from './lib/validation';
import type {
  ActiveNav,
  AppTheme,
  ContentVisibility,
  CoreType,
  CustomSection,
  CustomSectionInput,
  DeskTab,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryCategory,
  EntryVerificationStatus,
  InstinctStacking,
  LayoutMode,
  SiteSettings,
  SiteSettingsInput,
  SortMode,
  TypingNextInput,
  TypingNextItem,
  VideoNoteFile,
  VideoNoteFileInput,
} from './types/enneagram';

type CatalogSection = 'all' | 'popular' | 'community' | 'compare';
type VerificationFilter = 'all' | EntryVerificationStatus;
type InstinctFilterValue = InstinctStacking | 'sp' | 'so' | 'sx' | 'all';

interface CatalogFilterState {
  searchQuery: string;
  coreFilter: CoreType | 'all';
  trifixFilter: string;
  instinctFilter: InstinctFilterValue;
  categoryFilter: EntryCategory | 'all';
  triadPointFilter: string;
  videoOnly: boolean;
}

const CATALOG_PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 200;

const REAL_WORLD_CATEGORIES = CATEGORIES.filter(
  (cat) => cat !== 'Fictional Characters',
);
const POPULAR_CATEGORIES = CATEGORIES.filter(
  (cat) => cat !== 'Community' && cat !== 'Fictional Characters',
);

const selectCls =
  'appearance-none w-full lg:w-auto h-10 sm:h-9 pl-3 pr-8 text-sm rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors cursor-pointer';

const CENTER_FOR_CORE: Record<CoreType, string> = {
  '8': 'Gut',
  '9': 'Gut',
  '1': 'Gut',
  '2': 'Heart',
  '3': 'Heart',
  '4': 'Heart',
  '5': 'Head',
  '6': 'Head',
  '7': 'Head',
};

function getInitialParsedRoute() {
  try {
    return parseAppRoute(window.location.pathname, window.location.search);
  } catch {
    return parseAppRoute('/', '');
  }
}

function getInitialOpenGlossary(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('glossary') === '1';
  } catch {
    return false;
  }
}

function EnneagramApp() {
  usePublicationFontPairing();
  const initialRouteRef = useRef(getInitialParsedRoute());
  const initialGlossaryRef = useRef(getInitialOpenGlossary());
  const [authReady, setAuthReady] = useState(false);
  const [theme, setTheme] = useState<AppTheme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  );
  const [user, setUser] = useState<User | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleChecked, setRoleChecked] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [entries, setEntries] = useState<EnneagramEntry[]>([]);
  const entriesRef = useRef<EnneagramEntry[]>([]);
  entriesRef.current = entries;
  const refreshInFlightRef = useRef<Promise<void> | null>(null);
  const lastFocusRefreshRef = useRef(0);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [refreshingEntries, setRefreshingEntries] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ActiveNav>(() =>
    initialRouteRef.current.activeView === 'compare'
      ? 'catalog'
      : initialRouteRef.current.activeView,
  );
  const [deskTab, setDeskTab] = useState<DeskTab>(() => initialRouteRef.current.deskTab);
  const [libraryTab, setLibraryTab] = useState<LibraryTabId | null>(
    () => initialRouteRef.current.libraryTab,
  );
  const [libraryTypeCode, setLibraryTypeCode] = useState<CoreType | null>(
    () => initialRouteRef.current.typeCode,
  );
  const [libraryInstinctId, setLibraryInstinctId] = useState<InstinctId | null>(
    () => initialRouteRef.current.instinctId,
  );
  const [libraryAuthorSlug, setLibraryAuthorSlug] = useState<string | null>(
    () => initialRouteRef.current.authorSlug,
  );
  const [libraryTrifixCode, setLibraryTrifixCode] = useState<string | null>(
    () => initialRouteRef.current.trifixCode,
  );
  const [libraryTrifixStack, setLibraryTrifixStack] = useState<string | null>(
    () => initialRouteRef.current.trifixStack,
  );
  const [customSections, setCustomSections] = useState<CustomSection[]>([]);
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<CustomSection | null>(null);
  const [savingSection, setSavingSection] = useState(false);
  const [sectionServerError, setSectionServerError] = useState<string | null>(null);
  const [deleteSectionTarget, setDeleteSectionTarget] = useState<CustomSection | null>(null);
  const [deletingSection, setDeletingSection] = useState(false);
  const [compareLeftId, setCompareLeftId] = useState<string | null>(
    () => initialRouteRef.current.compareLeftId,
  );
  const [compareRightId, setCompareRightId] = useState<string | null>(
    () => initialRouteRef.current.compareRightId,
  );
  const [sitewideSearchOpen, setSitewideSearchOpen] = useState(false);
  const [entertainmentSubTab, setEntertainmentSubTab] = useState<'browse' | 'compare'>('browse');
  const [entCompareLeftId, setEntCompareLeftId] = useState<string | null>(null);
  const [entCompareRightId, setEntCompareRightId] = useState<string | null>(null);
  const [catalogSection, setCatalogSection] = useState<CatalogSection>(() =>
    initialRouteRef.current.activeView === 'compare' ? 'compare' : 'all',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogPage, setCatalogPage] = useState(0);
  const [coreFilter, setCoreFilter] = useState<CoreType | 'all'>('all');
  const [trifixFilter, setTrifixFilter] = useState<string>('all');
  const [instinctFilter, setInstinctFilter] = useState<InstinctFilterValue>('all');
  const [categoryFilter, setCategoryFilter] = useState<EntryCategory | 'all'>('all');
  const [triadPointFilter, setTriadPointFilter] = useState<string>('all');
  const [videoOnly, setVideoOnly] = useState(false);
  const [verificationFilter, setVerificationFilter] = useState<VerificationFilter>('verified');
  const [collapsedStatuses, setCollapsedStatuses] = useState<Set<EntryVerificationStatus>>(
    () => new Set(),
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [debouncedFilters, setDebouncedFilters] = useState<CatalogFilterState>({
    searchQuery: '',
    coreFilter: 'all',
    trifixFilter: 'all',
    instinctFilter: 'all',
    categoryFilter: 'all',
    triadPointFilter: 'all',
    videoOnly: false,
  });
  const [toolTargetEntryId, setToolTargetEntryId] = useState<string | null>(null);
  const [toolTargetNoteId, setToolTargetNoteId] = useState<string | null>(null);
  const [toolPrefill, setToolPrefill] = useState<Partial<EnneagramEntryInput> | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const initialSettingsAppliedRef = useRef(false);
  const [sortMode, setSortMode] = useState<SortMode>(DEFAULT_SITE_SETTINGS.defaultSort);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(DEFAULT_SITE_SETTINGS.defaultLayout);
  const [cardSizePrefs, setCardSizePrefs] = useState<CardSizePreferences>(() => loadCardSizePrefs());
  const handleChangeCardSizePrefs = useCallback((next: CardSizePreferences) => {
    setCardSizePrefs(next);
    saveCardSizePrefs(next);
  }, []);
  const catalogCardGridClass = getCardGridClass(cardSizePrefs, 'catalog');
  const catalogCardAspectClass = getCardAspectClass(cardSizePrefs);
  const catalogCardDensity = getCardDensity(cardSizePrefs);
  const [groupByCore, setGroupByCore] = useState(DEFAULT_SITE_SETTINGS.defaultGroupByCore);
  const [collapsedCores, setCollapsedCores] = useState<Set<CoreType>>(new Set());

  const [detailEntry, setDetailEntry] = useState<EnneagramEntry | null>(null);
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [submissionPrefill, setSubmissionPrefill] = useState<Partial<EnneagramEntryInput> | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<EnneagramEntry | null>(null);
  const [formPrefill, setFormPrefill] = useState<EnneagramEntryInput | null>(null);
  const [savingEntry, setSavingEntry] = useState(false);
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EnneagramEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const [typingNextItems, setTypingNextItems] = useState<TypingNextItem[]>([]);
  const [typingNextModalOpen, setTypingNextModalOpen] = useState(false);
  const [editingTypingNext, setEditingTypingNext] = useState<TypingNextItem | null>(null);
  const [typingNextSaving, setTypingNextSaving] = useState(false);
  const [typingNextServerError, setTypingNextServerError] = useState<string | null>(null);
  const [deleteTypingNextTarget, setDeleteTypingNextTarget] = useState<TypingNextItem | null>(null);
  const [deletingTypingNext, setDeletingTypingNext] = useState(false);
  const [publishingFromTypingNextId, setPublishingFromTypingNextId] = useState<string | null>(null);
  const [exportingCardId, setExportingCardId] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [copyrightOpen, setCopyrightOpen] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pendingSearchFocusRef = useRef(false);
  const deepLinkHandled = useRef(false);
  const canEdit = Boolean(user && roleChecked && (isOwner || isAdmin));

  useEffect(() => {
    const timeout = window.setTimeout(
      () =>
        setDebouncedFilters({
          searchQuery,
          coreFilter,
          trifixFilter,
          instinctFilter,
          categoryFilter,
          triadPointFilter,
          videoOnly,
        }),
      SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [
    searchQuery,
    coreFilter,
    trifixFilter,
    instinctFilter,
    categoryFilter,
    triadPointFilter,
    videoOnly,
  ]);

  useEffect(() => {
    if (!exportMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setExportMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-abyss');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('enneagram-theme-v3', theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  useEffect(() => {
    if (pendingSearchFocusRef.current && (activeView === 'catalog' || activeView === 'desk')) {
      pendingSearchFocusRef.current = false;
      window.setTimeout(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }, 20);
    }
  }, [activeView]);

  const hasOtherBlockingModal = Boolean(
    detailEntry ||
      formOpen ||
      submissionOpen ||
      typingNextModalOpen ||
      sectionModalOpen ||
      deleteTarget ||
      deleteTypingNextTarget ||
      deleteSectionTarget ||
      batchDeleteOpen,
  );

  useEffect(() => {
    function isTextInputElement(target: EventTarget | null): boolean {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    }

    function focusCatalogSearch() {
      setShortcutsOpen(false);
      if (activeView === 'catalog' || activeView === 'desk') {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else {
        pendingSearchFocusRef.current = true;
        setActiveView('catalog');
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      const inInput = isTextInputElement(e.target);
      const isCmdOrCtrlK = (e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k';

      if (isCmdOrCtrlK && !hasOtherBlockingModal) {
        e.preventDefault();
        focusCatalogSearch();
        return;
      }

      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          e.preventDefault();
          setShortcutsOpen(false);
          return;
        }
        if (inInput && document.activeElement === searchInputRef.current) {
          searchInputRef.current?.blur();
        }
        return;
      }

      if (inInput || e.metaKey || e.ctrlKey || e.altKey || hasOtherBlockingModal) {
        return;
      }

      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        setSitewideSearchOpen(true);
        return;
      }

      const lower = e.key.toLowerCase();

      if (lower === 't') {
        e.preventDefault();
        toggleTheme();
        return;
      }

      if (lower === 'g' && (activeView === 'catalog' || activeView === 'desk')) {
        e.preventDefault();
        setLayoutMode((prev) => (prev === 'grid' ? 'table' : 'grid'));
        return;
      }

      if (lower === 'c' && activeView === 'catalog') {
        e.preventDefault();
        setSearchQuery('');
        setCoreFilter('all');
        setTrifixFilter('all');
        setInstinctFilter('all');
        setCategoryFilter('all');
        setTriadPointFilter('all');
        setVideoOnly(false);
        return;
      }

      if (user && canEdit && (e.key === '5' || e.key === '6' || e.key === '7')) {
        e.preventDefault();
        setShortcutsOpen(false);
        const tabByKey: Record<string, DeskTab> = {
          '5': 'queue',
          '6': 'drafts',
          '7': 'archive',
        };
        setDeskTab(tabByKey[e.key]);
        setActiveView('desk');
        return;
      }

      if (e.key === '3') {
        e.preventDefault();
        setShortcutsOpen(false);
        setCatalogSection('compare');
        setActiveView('catalog');
        return;
      }

      const viewMap: Record<string, ActiveNav | undefined> = {
        '1': 'catalog',
        '2': 'library',
        ...(user && canEdit ? { '4': 'typing' } : {}),
        ...(user && isOwner ? { '8': 'admins' } : {}),
      };

      const nextView = viewMap[e.key];
      if (nextView) {
        e.preventDefault();
        setShortcutsOpen(false);
        setActiveView(nextView);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, canEdit, hasOtherBlockingModal, isOwner, shortcutsOpen, user]);

  useEffect(() => {
    let active = true;
    const authFallbackTimer = window.setTimeout(() => {
      if (!active) return;
      setAuthReady(true);
      setRoleChecked(true);
    }, 1800);

    void resolveRedirectSignIn().then(({ errorMessage }) => {
      if (active && errorMessage) {
        setAuthError(errorMessage);
      }
    });

    const unsubscribeExpired = onSessionExpired(() => {
      if (!active) return;
      setIsOwner(false);
      setIsAdmin(false);
      setRoleChecked(true);
      setAuthError('Your session expired. Please sign in again.');
    });

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      window.clearTimeout(authFallbackTimer);
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setIsOwner(false);
        setIsAdmin(false);
        setRoleChecked(true);
        setAuthReady(true);
        return;
      }

      setIsOwner(false);
      setIsAdmin(false);
      setRoleChecked(false);
      setAuthReady(true);

      try {
        const roles = await syncSessionRole();
        if (!active) return;
        setIsOwner(roles.isOwner);
        setIsAdmin(roles.isAdmin);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          setAuthError('Your session expired. Please sign in again.');
        } else {
          setAuthError('Could not verify account permissions. Please try again.');
        }
      } finally {
        if (active) {
          setRoleChecked(true);
        }
      }
    });

    return () => {
      active = false;
      window.clearTimeout(authFallbackTimer);
      unsubscribeExpired();
      unsubscribe();
    };
  }, []);

  const refreshTypingNext = useCallback(async () => {
    try {
      const items = await listTypingNext();
      setTypingNextItems(items);
    } catch {
      // Keep existing broadcast list visible on transient failures
    }
  }, []);

  const refreshCustomSections = useCallback(async () => {
    try {
      const items = await listCustomSections();
      setCustomSections(items);
    } catch {
      // Keep existing custom sections visible on transient failures
    }
  }, []);

  const refreshSiteSettings = useCallback(async () => {
    try {
      const next = await fetchSiteSettings();
      setSiteSettings(next);
      if (!initialSettingsAppliedRef.current) {
        initialSettingsAppliedRef.current = true;
        setSortMode(next.defaultSort);
        setLayoutMode(next.defaultLayout);
        setGroupByCore(next.defaultGroupByCore);
      }
    } catch {
      // Fall back to existing or default site settings
    }
  }, []);

  // SEO metadata & JSON-LD synchronization is wired after activeCustomSection / filter computations below.

  const refreshEntries = useCallback(async (options?: { silent?: boolean; force?: boolean }) => {
    if (refreshInFlightRef.current) {
      if (!options?.force) {
        return refreshInFlightRef.current;
      }
      await refreshInFlightRef.current.catch(() => undefined);
    }
    const silent = options?.silent ?? false;
    const run = (async () => {
      if (silent) {
        setRefreshingEntries(true);
      } else {
        setEntriesLoading(true);
        setDataError(null);
      }
      try {
        const [docs] = await Promise.all([
          listEntries(),
          refreshTypingNext(),
          refreshCustomSections(),
          refreshSiteSettings(),
        ]);
        setEntries(docs);
        setDataError(null);
        setDetailEntry((prev) =>
          prev ? docs.find((d) => d.id === prev.id) ?? prev : null,
        );
      } catch {
        if (!silent || entriesRef.current.length === 0) {
          setDataError('Could not load profiles.');
        }
      } finally {
        if (silent) {
          setRefreshingEntries(false);
        } else {
          setEntriesLoading(false);
        }
        refreshInFlightRef.current = null;
      }
    })();
    refreshInFlightRef.current = run;
    return run;
  }, [refreshTypingNext, refreshCustomSections, refreshSiteSettings]);

  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !roleChecked) return;
    void refreshEntries({ force: true });
  }, [authReady, uid, roleChecked, canEdit, refreshEntries]);

  useEffect(() => {
    if (!authReady || !roleChecked) return;
    function handleVisibilityOrFocus() {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastFocusRefreshRef.current < 3000) return;
        lastFocusRefreshRef.current = now;
        void refreshEntries({ silent: true });
      }
    }
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [authReady, roleChecked, refreshEntries]);

  // Open entry modal from shareable /entry/<id> or ?entry=<id> URL on initial load
  useEffect(() => {
    if (deepLinkHandled.current || !authReady || !roleChecked || entriesLoading) return;
    const requestedId = initialRouteRef.current.entryId;
    if (!requestedId) {
      deepLinkHandled.current = true;
      return;
    }

    deepLinkHandled.current = true;
    const match = entries.find((e) => e.id === requestedId);
    if (match) {
      setDetailEntry(match);
      return;
    }

    void getEntryById(requestedId)
      .then((found) => {
        if (found) setDetailEntry(found);
      })
      .catch(() => {
        // Leave route clean if entry no longer exists
      });
  }, [authReady, roleChecked, entriesLoading, entries]);

  useEffect(() => {
    if (activeView === 'compare') {
      setCatalogSection('compare');
      setActiveView('catalog');
      return;
    }
    try {
      const targetPath = buildCanonicalPath({
        activeView:
          activeView === 'catalog' && catalogSection === 'compare' ? 'compare' : activeView,
        libraryTab,
        typeCode: libraryTypeCode,
        instinctId: libraryInstinctId,
        authorSlug: libraryAuthorSlug,
        trifixCode: libraryTrifixCode,
        entryId:
          detailEntry && detailEntry.visibility === 'published' ? detailEntry.id : null,
      });
      const currentUrl = new URL(window.location.href);
      const nextParams = new URLSearchParams();
      if (detailEntry && detailEntry.visibility === 'published') {
        // Clean /entry/:id URL needs no extra query params
      } else if (activeView === 'catalog' && catalogSection === 'compare') {
        if (compareLeftId) nextParams.set('left', compareLeftId);
        if (compareRightId) nextParams.set('right', compareRightId);
      } else if (activeView === 'desk' && deskTab !== 'queue') {
        nextParams.set('tab', deskTab);
      } else if (activeView === 'library' && libraryTab === 'tritypes' && libraryTrifixStack) {
        nextParams.set('stack', libraryTrifixStack);
      } else if (activeView === 'catalog' && currentUrl.searchParams.has('q')) {
        const qVal = currentUrl.searchParams.get('q');
        if (qVal) nextParams.set('q', qVal);
      }
      const nextSearch = nextParams.toString();
      const nextFull = nextSearch ? `${targetPath}?${nextSearch}` : targetPath;
      const currentFull = `${currentUrl.pathname}${currentUrl.search}`;
      if (currentFull !== nextFull) {
        window.history.replaceState(null, '', nextFull);
      }
    } catch {
      // Ignore history API restrictions
    }
  }, [
    activeView,
    catalogSection,
    deskTab,
    compareLeftId,
    compareRightId,
    libraryTab,
    libraryTypeCode,
    libraryInstinctId,
    libraryAuthorSlug,
    libraryTrifixCode,
    libraryTrifixStack,
    detailEntry,
  ]);

  useEffect(() => {
    function handlePopState() {
      const parsed = parseAppRoute(window.location.pathname, window.location.search);
      if (parsed.activeView === 'compare') {
        setActiveView('catalog');
        setCatalogSection('compare');
      } else {
        setActiveView(parsed.activeView);
        if (parsed.activeView !== 'catalog') {
          setCatalogSection('all');
        }
      }
      setDeskTab(parsed.deskTab);
      setLibraryTab(parsed.libraryTab);
      setLibraryTypeCode(parsed.typeCode);
      setLibraryInstinctId(parsed.instinctId);
      setLibraryAuthorSlug(parsed.authorSlug);
      setLibraryTrifixCode(parsed.trifixCode);
      setLibraryTrifixStack(parsed.trifixStack);
      setCompareLeftId(parsed.compareLeftId);
      setCompareRightId(parsed.compareRightId);
      if (parsed.entryId) {
        const match = entriesRef.current.find((e) => e.id === parsed.entryId) ?? null;
        setDetailEntry(match);
      } else {
        setDetailEntry(null);
      }
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!canEdit && exportMenuOpen) setExportMenuOpen(false);
    if (!authReady || !roleChecked) return;
    if (activeView === 'admins' && !isOwner) setActiveView('lineage');
    if (
      (activeView === 'typing' ||
        activeView === 'desk' ||
        activeView === 'studio' ||
        activeView === 'typing-manager') &&
      !canEdit
    ) {
      setActiveView('lineage');
    }
  }, [activeView, authReady, roleChecked, isOwner, canEdit, exportMenuOpen]);

  const handleLibraryRouteChange = useCallback(
    (next: {
      tab: LibraryTabId | null;
      typeCode: CoreType | null;
      instinctId: InstinctId | null;
      authorSlug: string | null;
      trifixCode: string | null;
      trifixStack: string | null;
    }) => {
      setLibraryTab(next.tab);
      setLibraryTypeCode(next.typeCode);
      setLibraryInstinctId(next.instinctId);
      setLibraryAuthorSlug(next.authorSlug);
      setLibraryTrifixCode(next.trifixCode);
      setLibraryTrifixStack(next.trifixStack);
    },
    [],
  );

  function openDeskTab(tab: DeskTab) {
    setDeskTab(tab);
    setActiveView('desk');
  }

  function openDetail(entry: EnneagramEntry) {
    setDetailEntry(entry);
  }

  function closeDetail() {
    setDetailEntry(null);
  }

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      if (!formatted.cancelled && formatted.message) {
        setAuthError(formatted.message);
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setAuthError(null);
    setIsOwner(false);
    setIsAdmin(false);
    setExportMenuOpen(false);
    setActiveView('catalog');
    closeDetail();
    setFormOpen(false);
    setEditingEntry(null);
  }

  function openCreateForm(categoryOverride?: EntryCategory) {
    setEditingEntry(null);
    const defaultCategory: EntryCategory | null =
      categoryOverride ??
      (activeView === 'catalog' && catalogSection === 'community'
        ? 'Community'
        : null);
    setFormPrefill(
      defaultCategory
        ? {
            name: '',
            subtitle: '',
            category: defaultCategory,
            imageUrl: '',
            core: '4',
            wing: '5',
            trifix: '',
            trifixWings: '',
            instincts: 'sx/sp',
            expandedInstincts: '',
            typingVideoUrl: '',
            videoVisibility: 'admin_only',
            subtypeNotes: '',
            sourceCredit: '',
            notes: '',
            visibility: 'draft',
          }
        : null,
    );
    setFormServerError(null);
    setFormOpen(true);
  }

  function openSuggestModal() {
    const defaultCategory: EntryCategory | null =
      activeView === 'catalog' && catalogSection === 'community'
        ? 'Community'
        : null;
    setSubmissionPrefill(defaultCategory ? { category: defaultCategory } : null);
    setSubmissionOpen(true);
  }

  function openEditForm(entry: EnneagramEntry) {
    closeDetail();
    setEditingEntry(entry);
    setFormPrefill(null);
    setFormServerError(null);
    setFormOpen(true);
  }

  function handleAnalyzeInTool(entry: EnneagramEntry, noteId?: string | null) {
    if (!canEdit) return;
    closeDetail();
    if (entry.id.startsWith('local-draft::')) {
      setToolPrefill(null);
      setToolTargetEntryId(null);
      setToolTargetNoteId(noteId ?? null);
      setActiveView('typing');
      return;
    }
    setToolPrefill(null);
    setToolTargetEntryId(entry.id);
    setToolTargetNoteId(noteId ?? null);
    setActiveView('typing');
  }

  function handleAnalyzeSubmissionInTool(prefill: Partial<EnneagramEntryInput>) {
    if (!canEdit) return;
    closeDetail();
    setToolTargetEntryId(null);
    setToolTargetNoteId(null);
    setToolPrefill({ ...prefill });
    setActiveView('typing');
  }

  function handleUseTypingForEntry(prefill: EnneagramEntryInput) {
    if (canEdit) {
      setEditingEntry(null);
      setFormPrefill(prefill);
      setFormServerError(null);
      setFormOpen(true);
    } else {
      setSubmissionPrefill(prefill);
      setSubmissionOpen(true);
    }
  }

  function handleLogTritype(trifix: string) {
    const leadCore = (trifix[0] as CoreType) || '9';
    const prefill: EnneagramEntryInput = {
      name: '',
      subtitle: '',
      category: 'Public Figure',
      imageUrl: '',
      core: leadCore,
      wing: '',
      trifix,
      trifixWings: '',
      instincts: 'sp/so',
      expandedInstincts: '',
      typingVideoUrl: '',
      videoVisibility: 'admin_only',
      subtypeNotes: '',
      sourceCredit: '',
      notes: '',
      visibility: 'draft',
    };
    handleUseTypingForEntry(prefill);
  }

  function handleFilterCatalogByTrifix(trifix: string) {
    selectCatalogSection('all');
    setSearchQuery('');
    setCoreFilter('all');
    setTrifixFilter(trifix);
    setInstinctFilter('all');
    setTriadPointFilter('all');
    setVideoOnly(false);
    setDebouncedFilters({
      searchQuery: '',
      coreFilter: 'all',
      trifixFilter: trifix,
      instinctFilter: 'all',
      categoryFilter: 'all',
      triadPointFilter: 'all',
      videoOnly: false,
    });
    setCollapsedCores(new Set());
    setActiveView('catalog');
  }

  function handleFilterCatalogByWing(core: CoreType, wing: CoreType) {
    const queryCode = `${core}w${wing}`;
    selectCatalogSection('all');
    setSearchQuery(queryCode);
    setCoreFilter(core);
    setTrifixFilter('all');
    setInstinctFilter('all');
    setTriadPointFilter('all');
    setVideoOnly(false);
    setDebouncedFilters({
      searchQuery: queryCode,
      coreFilter: core,
      trifixFilter: 'all',
      instinctFilter: 'all',
      categoryFilter: 'all',
      triadPointFilter: 'all',
      videoOnly: false,
    });
    setCollapsedCores(new Set());
    setActiveView('catalog');
  }

  function handleFilterCatalogByInstinct(instinct: InstinctId | InstinctStacking) {
    selectCatalogSection('all');
    setSearchQuery('');
    setCoreFilter('all');
    setTrifixFilter('all');
    setInstinctFilter(instinct);
    setTriadPointFilter('all');
    setVideoOnly(false);
    setDebouncedFilters({
      searchQuery: '',
      coreFilter: 'all',
      trifixFilter: 'all',
      instinctFilter: instinct,
      categoryFilter: 'all',
      triadPointFilter: 'all',
      videoOnly: false,
    });
    setCollapsedCores(new Set());
    setActiveView('catalog');
  }

  function handleBrowseCatalogFromTool(target: {
    core?: CoreType | 'all';
    instincts?: InstinctStacking | 'all';
    searchQuery?: string;
  }) {
    const nextCore = target.core ?? 'all';
    const nextInstinct = target.instincts ?? 'all';
    const nextQuery = target.searchQuery ?? '';
    selectCatalogSection('all');
    setSearchQuery(nextQuery);
    setCoreFilter(nextCore);
    setTrifixFilter('all');
    setInstinctFilter(nextInstinct);
    setTriadPointFilter('all');
    setVideoOnly(false);
    setDebouncedFilters({
      searchQuery: nextQuery,
      coreFilter: nextCore,
      trifixFilter: 'all',
      instinctFilter: nextInstinct,
      categoryFilter: 'all',
      triadPointFilter: 'all',
      videoOnly: false,
    });
    setCollapsedCores(new Set());
    setActiveView('catalog');
  }

  async function handleSaveToolToRecord(
    entryId: string,
    payload: {
      typingVideoUrl?: string;
      videoVisibility?: ContentVisibility;
      videoTimestamps?: EnneagramEntry['videoTimestamps'];
      core?: EnneagramEntry['core'];
      wing?: EnneagramEntry['wing'];
      trifix?: string;
      trifixWings?: string;
      instincts?: EnneagramEntry['instincts'];
      wingsOfMovement?: string;
      fixationSteps?: string;
      coreEvidence?: string;
      trifixEvidence?: string;
      subtypeNotes?: string;
      notes?: string;
      visibility?: EnneagramEntry['visibility'];
    },
  ) {
    if (!user || !canEdit) {
      throw new Error('Unauthorized');
    }
    const existing = entries.find((item) => item.id === entryId);
    if (!existing) {
      throw new Error('Record not found');
    }
    const updated = await updateEntry(existing.id, {
      name: existing.name,
      subtitle: existing.subtitle,
      category: existing.category,
      imageUrl: existing.imageUrl,
      core: payload.core ?? existing.core,
      wing: payload.wing !== undefined ? payload.wing : existing.wing,
      trifix: payload.trifix ?? existing.trifix,
      trifixWings: payload.trifixWings !== undefined ? payload.trifixWings : existing.trifixWings,
      instincts: payload.instincts ?? existing.instincts,
      expandedInstincts: existing.expandedInstincts,
      wingsOfMovement:
        payload.wingsOfMovement !== undefined ? payload.wingsOfMovement : existing.wingsOfMovement ?? '',
      fixationSteps:
        payload.fixationSteps !== undefined ? payload.fixationSteps : existing.fixationSteps ?? '',
      typingVideoUrl:
        payload.typingVideoUrl !== undefined ? payload.typingVideoUrl : existing.typingVideoUrl,
      videoVisibility:
        payload.videoVisibility !== undefined
          ? payload.videoVisibility
          : existing.videoVisibility ?? 'admin_only',
      videoTimestamps:
        payload.videoTimestamps !== undefined ? payload.videoTimestamps : existing.videoTimestamps,
      coreEvidence:
        payload.coreEvidence !== undefined ? payload.coreEvidence : existing.coreEvidence,
      trifixEvidence:
        payload.trifixEvidence !== undefined ? payload.trifixEvidence : existing.trifixEvidence,
      subtypeNotes: payload.subtypeNotes !== undefined ? payload.subtypeNotes : existing.subtypeNotes,
      sourceCredit: existing.sourceCredit,
      notes: payload.notes !== undefined ? payload.notes : existing.notes,
      visibility: payload.visibility ?? existing.visibility,
      verificationStatus: existing.verificationStatus ?? '',
    });
    setEntries((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setDetailEntry((prev) => (prev && prev.id === updated.id ? updated : prev));
    await refreshEntries({ silent: true });
  }

  async function handleToggleVerificationStatus(entry: EnneagramEntry) {
    if (!user || !canEdit) return;
    const currentStatus = resolveEntryVerificationStatus(entry);
    const nextStatus: EntryVerificationStatus =
      currentStatus === 'verified' ? 'provisional' : 'verified';
    setDataError(null);
    try {
      const updated = await updateEntry(entry.id, {
        name: entry.name,
        subtitle: entry.subtitle,
        category: entry.category,
        imageUrl: entry.imageUrl,
        core: entry.core,
        wing: entry.wing,
        trifix: entry.trifix,
        trifixWings: entry.trifixWings,
        instincts: entry.instincts,
        expandedInstincts: entry.expandedInstincts,
        wingsOfMovement: entry.wingsOfMovement ?? '',
        fixationSteps: entry.fixationSteps ?? '',
        typingVideoUrl: entry.typingVideoUrl,
        videoTimestamps: entry.videoTimestamps,
        coreEvidence: entry.coreEvidence,
        trifixEvidence: entry.trifixEvidence,
        subtypeNotes: entry.subtypeNotes,
        sourceCredit: entry.sourceCredit,
        notes: entry.notes,
        visibility: entry.visibility,
        verificationStatus: nextStatus,
      });
      setDetailEntry((prev) => (prev && prev.id === updated.id ? updated : prev));
      await refreshEntries({ silent: true });
    } catch {
      setDataError('Could not update epistemic record status.');
    }
  }

  async function handleSaveVideoNote(
    entryId: string,
    input: VideoNoteFileInput,
  ): Promise<VideoNoteFile> {
    if (!user || !canEdit) {
      throw new Error('Unauthorized');
    }
    const savedNote = await saveEntryVideoNote(entryId, input);
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== entryId) return item;
        const existingNotes = item.videoNotes ?? [];
        const hasMatch = existingNotes.some((n) => n.id === savedNote.id);
        const nextNotes = hasMatch
          ? existingNotes.map((n) => (n.id === savedNote.id ? savedNote : n))
          : [savedNote, ...existingNotes];
        return {
          ...item,
          videoNotes: nextNotes,
          updatedAt: savedNote.updatedAt || new Date().toISOString(),
        };
      }),
    );
    await refreshEntries({ silent: true, force: true });
    return savedNote;
  }

  async function handleDeleteVideoNote(entryId: string, noteId: string): Promise<void> {
    if (!user || !canEdit) {
      throw new Error('Unauthorized');
    }
    await deleteEntryVideoNote(entryId, noteId);
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? {
              ...item,
              videoNotes: (item.videoNotes ?? []).filter((n) => n.id !== noteId),
            }
          : item,
      ),
    );
    await refreshEntries({ silent: true, force: true });
  }

  async function handleSetEntryVisibilityById(
    entryId: string,
    visibility: EnneagramEntry['visibility'],
  ): Promise<void> {
    if (!user || !canEdit) {
      throw new Error('Unauthorized');
    }
    await setEntryVisibility(entryId, visibility);
    setEntries((prev) =>
      prev.map((item) => (item.id === entryId ? { ...item, visibility } : item)),
    );
    setDetailEntry((prev) => {
      if (!prev || prev.id !== entryId) return prev;
      return visibility === 'archived' ? null : { ...prev, visibility };
    });
    await refreshEntries({ silent: true });
  }

  async function handleSetEntryVideoVisibility(
    entryId: string,
    videoVisibility: ContentVisibility,
  ): Promise<void> {
    if (!user || !canEdit) {
      throw new Error('Unauthorized');
    }
    await setEntryVideoVisibility(entryId, videoVisibility);
    setEntries((prev) =>
      prev.map((item) => (item.id === entryId ? { ...item, videoVisibility } : item)),
    );
    setDetailEntry((prev) =>
      prev && prev.id === entryId ? { ...prev, videoVisibility } : prev,
    );
    await refreshEntries({ silent: true });
  }

  async function handleSetVideoNoteVisibility(
    entryId: string,
    noteId: string,
    visibility: ContentVisibility,
  ): Promise<VideoNoteFile> {
    if (!user || !canEdit) {
      throw new Error('Unauthorized');
    }
    const updatedNote = await setEntryVideoNoteVisibility(entryId, noteId, visibility);
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? {
              ...item,
              videoNotes: (item.videoNotes ?? []).map((n) =>
                n.id === noteId ? { ...n, visibility: updatedNote.visibility } : n,
              ),
            }
          : item,
      ),
    );
    setDetailEntry((prev) =>
      prev && prev.id === entryId
        ? {
            ...prev,
            videoNotes: (prev.videoNotes ?? []).map((n) =>
              n.id === noteId ? { ...n, visibility: updatedNote.visibility } : n,
            ),
          }
        : prev,
    );
    await refreshEntries({ silent: true });
    return updatedNote;
  }

  async function handleSaveAboutSettings(input: SiteSettingsInput): Promise<void> {
    if (!user || !isOwner) {
      throw new Error('Unauthorized');
    }
    const updated = await updateSiteSettings(input);
    setSiteSettings(updated);
  }

  function openAddTypingNext() {
    setEditingTypingNext(null);
    setTypingNextServerError(null);
    setTypingNextModalOpen(true);
  }

  function openEditTypingNext(item: TypingNextItem) {
    setEditingTypingNext(item);
    setTypingNextServerError(null);
    setTypingNextModalOpen(true);
  }

  function handleTypeFromTypingNext(item: TypingNextItem) {
    setEditingEntry(null);
    setPublishingFromTypingNextId(item.id);
    setFormPrefill({
      name: item.name,
      subtitle: '',
      category: 'Public Figure',
      imageUrl: item.imageUrl,
      core: '4',
      wing: '5',
      trifix: '',
      trifixWings: '',
      instincts: 'sx/sp',
      expandedInstincts: '',
      typingVideoUrl: '',
      videoVisibility: 'admin_only',
      subtypeNotes: '',
      sourceCredit: '',
      notes: '',
      visibility: 'draft',
    });
    setFormServerError(null);
    setFormOpen(true);
  }

  async function handleSaveTypingNext(input: TypingNextInput) {
    if (!user) return;
    setTypingNextSaving(true);
    setTypingNextServerError(null);
    try {
      if (editingTypingNext) {
        const updated = await updateTypingNext(editingTypingNext.id, input);
        setTypingNextItems((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else {
        const created = await createTypingNext(input);
        setTypingNextItems((prev) => [created, ...prev]);
      }
      setTypingNextModalOpen(false);
      setEditingTypingNext(null);
    } catch {
      setTypingNextServerError('Could not save typing next item.');
    } finally {
      setTypingNextSaving(false);
    }
  }

  async function handleConfirmDeleteTypingNext() {
    if (!deleteTypingNextTarget) return;
    setDeletingTypingNext(true);
    try {
      await deleteTypingNext(deleteTypingNextTarget.id);
      setTypingNextItems((prev) =>
        prev.filter((item) => item.id !== deleteTypingNextTarget.id),
      );
      setDeleteTypingNextTarget(null);
    } catch {
      setDataError('Could not remove typing next item.');
      setDeleteTypingNextTarget(null);
    } finally {
      setDeletingTypingNext(false);
    }
  }

  async function handleSaveEntry(input: EnneagramEntryInput) {
    if (!user) return;
    setSavingEntry(true);
    setFormServerError(null);
    try {
      if (editingEntry) {
        await updateEntry(editingEntry.id, input);
      } else {
        await createEntry(input);
        if (publishingFromTypingNextId) {
          try {
            await deleteTypingNext(publishingFromTypingNextId);
            setTypingNextItems((prev) =>
              prev.filter((item) => item.id !== publishingFromTypingNextId),
            );
          } catch {
            // Entry already created; leave broadcast item if removal fails
          }
          setPublishingFromTypingNextId(null);
        }
        if (activeView === 'catalog' && catalogSection !== 'all') {
          setCatalogSection(
            input.category === 'Community' ? 'community' : 'popular',
          );
        }
      }
      setFormOpen(false);
      setEditingEntry(null);
      setFormPrefill(null);
      await refreshEntries({ silent: true });
    } catch {
      setFormServerError('Could not save entry.');
    } finally {
      setSavingEntry(false);
    }
  }

  async function handlePublishFromQueue(input: EnneagramEntryInput) {
    if (!user) return;
    await createEntry(input);
    await refreshEntries({ silent: true });
  }

  async function handleToggleArchive(entry: EnneagramEntry) {
    if (!user) return;
    const nextVisibility = entry.visibility === 'archived' ? 'published' : 'archived';
    setDataError(null);
    try {
      await setEntryVisibility(entry.id, nextVisibility);
      if (detailEntry?.id === entry.id && nextVisibility === 'archived') {
        closeDetail();
      }
      await refreshEntries({ silent: true });
    } catch {
      setDataError(
        nextVisibility === 'archived'
          ? 'Could not archive entry.'
          : 'Could not restore entry.',
      );
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEntry(deleteTarget.id);
      if (detailEntry?.id === deleteTarget.id) closeDetail();
      setDeleteTarget(null);
      await refreshEntries({ silent: true });
    } catch {
      setDataError('Could not delete entry.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleExportCard(entry: EnneagramEntry) {
    if (exportingCardId) return;
    setExportingCardId(entry.id);
    setDataError(null);
    try {
      await exportEntryCardAsImage(entry, theme);
    } catch {
      setDataError(`Could not export card image for ${entry.name}.`);
    } finally {
      setExportingCardId(null);
    }
  }

  function resetFilters() {
    setSearchQuery('');
    setCoreFilter('all');
    setTrifixFilter('all');
    setInstinctFilter('all');
    setCategoryFilter('all');
    setTriadPointFilter('all');
    setVideoOnly(false);
  }

  function toggleStatusSection(status: EntryVerificationStatus) {
    setCollapsedStatuses((prev) => {
      const next = new Set(prev);
      if (next.has(status)) {
        next.delete(status);
      } else {
        next.add(status);
      }
      return next;
    });
  }

  function toggleCoreSection(core: CoreType) {
    setCollapsedCores((prev) => {
      const next = new Set(prev);
      if (next.has(core)) {
        next.delete(core);
      } else {
        next.add(core);
      }
      return next;
    });
  }

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    coreFilter !== 'all' ||
    trifixFilter !== 'all' ||
    instinctFilter !== 'all' ||
    categoryFilter !== 'all' ||
    triadPointFilter !== 'all' ||
    videoOnly;

  const nonFictionalEntries = useMemo(
    () => entries.filter((e) => e.category !== 'Fictional Characters'),
    [entries],
  );
  const fictionalEntries = useMemo(
    () => entries.filter((e) => e.category === 'Fictional Characters'),
    [entries],
  );

  const publishedEntries = useMemo(
    () => entries.filter((e) => e.visibility === 'published' && e.category !== 'Fictional Characters'),
    [entries],
  );
  const publishedPopularEntries = useMemo(
    () =>
      publishedEntries.filter(
        (e) => e.category !== 'Community',
      ),
    [publishedEntries],
  );
  const publishedCommunityEntries = useMemo(
    () => publishedEntries.filter((e) => e.category === 'Community'),
    [publishedEntries],
  );
  const draftEntries = useMemo(
    () => nonFictionalEntries.filter((e) => e.visibility === 'draft'),
    [nonFictionalEntries],
  );
  const archivedEntries = useMemo(
    () => nonFictionalEntries.filter((e) => e.visibility === 'archived'),
    [nonFictionalEntries],
  );

  const activeSourceEntries = useMemo(
    () =>
      catalogSection === 'all' || catalogSection === 'compare'
        ? publishedEntries
        : catalogSection === 'community'
          ? publishedCommunityEntries
          : publishedPopularEntries,
    [
      catalogSection,
      publishedEntries,
      publishedCommunityEntries,
      publishedPopularEntries,
    ],
  );

  const activeVerifiedEntries = useMemo(
    () =>
      activeSourceEntries.filter(
        (entry) => resolveEntryVerificationStatus(entry) === 'verified',
      ),
    [activeSourceEntries],
  );
  const activeProvisionalEntries = useMemo(
    () =>
      activeSourceEntries.filter(
        (entry) => resolveEntryVerificationStatus(entry) === 'provisional',
      ),
    [activeSourceEntries],
  );
  const activeEpistemicEntries = useMemo(
    () =>
      verificationFilter === 'verified'
        ? activeVerifiedEntries
        : verificationFilter === 'provisional'
          ? activeProvisionalEntries
          : activeSourceEntries,
    [
      verificationFilter,
      activeVerifiedEntries,
      activeProvisionalEntries,
      activeSourceEntries,
    ],
  );

  const countsByCore = useMemo(() => {
    const counts: Record<CoreType, number> = {
      '1': 0,
      '2': 0,
      '3': 0,
      '4': 0,
      '5': 0,
      '6': 0,
      '7': 0,
      '8': 0,
      '9': 0,
    };
    for (const entry of activeEpistemicEntries) {
      counts[entry.core] += 1;
    }
    return counts;
  }, [activeEpistemicEntries]);

  const trifixFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    let coreOnlyCount = 0;
    for (const entry of activeEpistemicEntries) {
      const code = entry.trifix.trim();
      if (!code) {
        coreOnlyCount += 1;
        continue;
      }
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    const items = [...counts.entries()]
      .sort(([a], [b]) => {
        const order = [...CORE_TYPES];
        for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
          const ai = order.indexOf(a[i] as CoreType);
          const bi = order.indexOf(b[i] as CoreType);
          if (ai !== bi) return ai - bi;
        }
        return a.localeCompare(b);
      })
      .map(([trifix, count]) => ({ trifix, count }));
    if (coreOnlyCount > 0) {
      items.push({ trifix: 'core_only', count: coreOnlyCount });
    }
    return items;
  }, [activeEpistemicEntries]);

  const triadPointFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of activeEpistemicEntries) {
      const seen = new Set<string>();
      for (const clip of entry.videoTimestamps ?? []) {
        for (const pt of clip.triadPoints ?? []) {
          seen.add(pt);
        }
      }
      for (const noteFile of entry.videoNotes ?? []) {
        for (const clip of noteFile.timestamps ?? []) {
          for (const pt of clip.triadPoints ?? []) {
            seen.add(pt);
          }
        }
      }
      for (const basePoint of ALL_TRIAD_POINTS) {
        if ([...seen].some((pt) => matchesTriadPointFilter(pt, basePoint))) {
          counts.set(basePoint, (counts.get(basePoint) ?? 0) + 1);
        }
      }
    }
    return ALL_TRIAD_POINTS.map((point) => ({
      point,
      count: counts.get(point) ?? 0,
    })).filter((item) => item.count > 0);
  }, [activeEpistemicEntries]);



  const filteredUnscopedEntries = useMemo(() => {
    const source = activeSourceEntries;
    const q = debouncedFilters.searchQuery.trim().toLowerCase();

    const filtered = source.filter((entry) => {
      const noteFiles = entry.videoNotes ?? [];
      const hasAnyVideo = noteFiles.length > 0 || Boolean(entry.typingVideoUrl.trim());
      if (debouncedFilters.coreFilter !== 'all' && entry.core !== debouncedFilters.coreFilter) return false;
      if (
        debouncedFilters.trifixFilter !== 'all' &&
        (debouncedFilters.trifixFilter === 'core_only'
          ? entry.trifix.trim() !== ''
          : entry.trifix.trim() !== debouncedFilters.trifixFilter)
      ) {
        return false;
      }
      if (debouncedFilters.instinctFilter !== 'all') {
        if (debouncedFilters.instinctFilter.length === 2) {
          if (!entry.instincts.toLowerCase().startsWith(`${debouncedFilters.instinctFilter}/`)) {
            return false;
          }
        } else if (entry.instincts !== debouncedFilters.instinctFilter) {
          return false;
        }
      }
      if (debouncedFilters.categoryFilter !== 'all' && entry.category !== debouncedFilters.categoryFilter) return false;
      if (
        debouncedFilters.triadPointFilter !== 'all' &&
        !(entry.videoTimestamps ?? []).some(
          (clip) => (clip.triadPoints ?? []).some((pt) => matchesTriadPointFilter(pt, debouncedFilters.triadPointFilter)),
        ) &&
        !noteFiles.some((file) =>
          (file.timestamps ?? []).some((clip) =>
            (clip.triadPoints ?? []).some((pt) => matchesTriadPointFilter(pt, debouncedFilters.triadPointFilter)),
          ),
        )
      ) {
        return false;
      }
      if (debouncedFilters.videoOnly && !hasAnyVideo) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        entry.trifix.toLowerCase().includes(q) ||
        entry.trifixWings.toLowerCase().includes(q) ||
        entryMatchesTritypeSearch(entry.trifix, q) ||
        `${entry.core}w${entry.wing}`.toLowerCase().includes(q) ||
        entry.instincts.toLowerCase().includes(q) ||
        entry.sourceCredit.toLowerCase().includes(q) ||
        entry.coreEvidence.toLowerCase().includes(q) ||
        entry.trifixEvidence.toLowerCase().includes(q) ||
        entry.subtypeNotes.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q) ||
        (entry.videoTimestamps ?? []).some(
          (clip) =>
            clip.label.toLowerCase().includes(q) ||
            (clip.note ?? '').toLowerCase().includes(q) ||
            (clip.triadPoints ?? []).some((pt) => pt.toLowerCase().includes(q)),
        ) ||
        noteFiles.some(
          (file) =>
            file.title.toLowerCase().includes(q) ||
            file.triadSummary.toLowerCase().includes(q) ||
            file.notes.toLowerCase().includes(q) ||
            (file.timestamps ?? []).some(
              (clip) =>
                clip.label.toLowerCase().includes(q) ||
                (clip.note ?? '').toLowerCase().includes(q) ||
                (clip.triadPoints ?? []).some((pt) => pt.toLowerCase().includes(q)),
            ),
        )
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'type') return compareEntriesByTypeOrder(a, b);
      if (sortMode === 'instinct') return compareEntriesByInstinctOrder(a, b);
      if (sortMode === 'name') return a.name.localeCompare(b.name);
      const timeA = a.updatedAt ? Date.parse(a.updatedAt) || 0 : 0;
      const timeB = b.updatedAt ? Date.parse(b.updatedAt) || 0 : 0;
      return timeB - timeA || compareEntriesByTypeOrder(a, b);
    });
  }, [
    activeSourceEntries,
    debouncedFilters,
    sortMode,
  ]);

  const provisionalPoolEntries = useMemo(
    () =>
      filteredUnscopedEntries.filter(
        (entry) => resolveEntryVerificationStatus(entry) === 'provisional',
      ),
    [filteredUnscopedEntries],
  );
  const verifiedPoolEntries = useMemo(
    () =>
      filteredUnscopedEntries.filter(
        (entry) => resolveEntryVerificationStatus(entry) === 'verified',
      ),
    [filteredUnscopedEntries],
  );

  const visibleEntries = useMemo(() => {
    if (verificationFilter === 'provisional') return provisionalPoolEntries;
    if (verificationFilter === 'verified') return verifiedPoolEntries;
    return [...verifiedPoolEntries, ...provisionalPoolEntries];
  }, [
    provisionalPoolEntries,
    verifiedPoolEntries,
    verificationFilter,
  ]);

  const featuredSpotlightEntry = useMemo(() => {
    if (
      activeView !== 'catalog' ||
      !siteSettings.showFeaturedSpotlight ||
      visibleEntries.length === 0
    ) {
      return null;
    }

    // 1. If VERIFIED mode is active, ensure we never showcase a provisional entry unless user explicitly filtered or no verified exist
    const pool = verificationFilter === 'verified'
      ? (verifiedPoolEntries.length > 0 ? verifiedPoolEntries : visibleEntries)
      : visibleEntries;

    if (pool.length === 0) return null;

    // 2. Check if a explicitly featured entry exists in pool
    if (siteSettings.featuredEntryId) {
      const chosen = pool.find((e) => e.id === siteSettings.featuredEntryId);
      if (chosen) return chosen;
    }

    // 3. Fallback to entry with portrait/media or highest score in current filtered pool
    let best = pool.find((e) => Boolean(e.imageUrl.trim())) ?? pool[0];
    let bestScore = -1;
    for (const item of pool) {
      const noteFiles = item.videoNotes ?? [];
      const totalClips =
        noteFiles.length > 0
          ? noteFiles.reduce((sum, file) => sum + (file.timestamps?.length ?? 0), 0)
          : (item.videoTimestamps?.length ?? 0);
      let score = 0;
      if (item.imageUrl.trim()) score += 5;
      if (item.coreEvidence.trim()) score += 4;
      if (item.trifixEvidence.trim()) score += 4;
      if (totalClips > 0) score += 3;
      if (noteFiles.length > 0 || item.typingVideoUrl.trim()) score += 2;
      if (item.subtypeNotes.trim()) score += 2;
      if (item.notes.trim()) score += 1;
      if (score > bestScore) {
        best = item;
        bestScore = score;
      } else if (score === bestScore) {
        const tsBest = best.updatedAt ? Date.parse(best.updatedAt) || 0 : 0;
        const tsItem = item.updatedAt ? Date.parse(item.updatedAt) || 0 : 0;
        if (tsItem > tsBest) best = item;
      }
    }
    return best ?? null;
  }, [
    activeView,
    siteSettings.showFeaturedSpotlight,
    siteSettings.featuredEntryId,
    visibleEntries,
    verifiedPoolEntries,
    verificationFilter,
  ]);

  const catalogPageCount = Math.max(1, Math.ceil(visibleEntries.length / CATALOG_PAGE_SIZE));
  const currentCatalogPage = Math.min(catalogPage, catalogPageCount - 1);
  const pageEntries = useMemo(() => {
    const start = currentCatalogPage * CATALOG_PAGE_SIZE;
    return visibleEntries.slice(start, start + CATALOG_PAGE_SIZE);
  }, [currentCatalogPage, visibleEntries]);
  const provisionalPageEntries = useMemo(
    () =>
      pageEntries.filter(
        (entry) => resolveEntryVerificationStatus(entry) === 'provisional',
      ),
    [pageEntries],
  );
  const verifiedPageEntries = useMemo(
    () =>
      pageEntries.filter(
        (entry) => resolveEntryVerificationStatus(entry) === 'verified',
      ),
    [pageEntries],
  );

  useEffect(() => {
    setCatalogPage(0);
  }, [visibleEntries]);

  const firstPageEntry = visibleEntries.length === 0
    ? 0
    : currentCatalogPage * CATALOG_PAGE_SIZE + 1;
  const lastPageEntry = Math.min(
    (currentCatalogPage + 1) * CATALOG_PAGE_SIZE,
    visibleEntries.length,
  );
  const catalogPaginationControls =
    visibleEntries.length > CATALOG_PAGE_SIZE ? (
      <nav
        aria-label="Catalog result pages"
        className="my-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-y border-[var(--border-line)] py-3"
      >
        <p className="text-xs text-[var(--text-secondary)] tabular-nums" aria-live="polite">
          Showing {firstPageEntry}–{lastPageEntry} of {visibleEntries.length} profiles
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCatalogPage((page) => Math.max(0, page - 1))}
            disabled={currentCatalogPage === 0}
            aria-label="Previous catalog page"
            className="h-10 w-10 sm:h-8 sm:w-8 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-primary)] hover:bg-[var(--state-hover)] active:translate-y-px active:bg-[var(--state-active)] transition-[transform,border-color,color] duration-150 ease-[cubic-bezier(0.2,0,0,1)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="min-w-20 text-center font-mono text-xs text-[var(--text-secondary)] tabular-nums">
            Page {currentCatalogPage + 1} of {catalogPageCount}
          </span>
          <button
            type="button"
            onClick={() =>
              setCatalogPage((page) => Math.min(catalogPageCount - 1, page + 1))
            }
            disabled={currentCatalogPage >= catalogPageCount - 1}
            aria-label="Next catalog page"
            className="h-10 w-10 sm:h-8 sm:w-8 inline-flex items-center justify-center border border-[var(--border-line)] text-[var(--text-primary)] hover:bg-[var(--state-hover)] active:translate-y-px active:bg-[var(--state-active)] transition-[transform,border-color,color] duration-150 ease-[cubic-bezier(0.2,0,0,1)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </nav>
    ) : null;

  const selectedEntries = useMemo(
    () => visibleEntries.filter((e) => selectedIds.has(e.id)),
    [visibleEntries, selectedIds],
  );
  const canBatchPublish = selectedEntries.some((e) => e.visibility !== 'published');
  const canBatchArchive = selectedEntries.some((e) => e.visibility !== 'archived');

  useEffect(() => {
    setSelectedIds(new Set());
  }, [activeView, catalogSection, layoutMode]);

  function selectCatalogSection(section: CatalogSection) {
    setCatalogSection(section);
    setCategoryFilter('all');
  }

  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const visibleIdSet = new Set(visibleEntries.map((e) => e.id));
      const next = new Set([...prev].filter((id) => visibleIdSet.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [visibleEntries]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function toggleSelectMany(ids: string[], checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (checked) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return next;
    });
  }

  async function handleBatchVisibility(visibility: 'published' | 'archived') {
    if (!user || selectedEntries.length === 0) return;
    setBatchBusy(true);
    setDataError(null);
    try {
      await batchSetEntryVisibility(
        selectedEntries.map((e) => e.id),
        visibility,
      );
      setSelectedIds(new Set());
      await refreshEntries({ silent: true });
    } catch {
      setDataError(
        visibility === 'archived'
          ? 'Could not archive selected entries.'
          : 'Could not publish selected entries.',
      );
    } finally {
      setBatchBusy(false);
    }
  }

  async function handleConfirmBatchDelete() {
    if (selectedEntries.length === 0) return;
    setBatchBusy(true);
    setDataError(null);
    try {
      await batchDeleteEntries(selectedEntries.map((e) => e.id));
      if (detailEntry && selectedIds.has(detailEntry.id)) closeDetail();
      setSelectedIds(new Set());
      setBatchDeleteOpen(false);
      await refreshEntries({ silent: true });
    } catch {
      setDataError('Could not delete selected entries.');
      setBatchDeleteOpen(false);
    } finally {
      setBatchBusy(false);
    }
  }

  function groupEntriesByCoreAndWing(
    pageItems: EnneagramEntry[],
    totalPool: EnneagramEntry[],
  ) {
    return CORE_TYPES.map((core) => {
      const allItems = totalPool.filter((entry) => entry.core === core);
      const items = pageItems.filter((entry) => entry.core === core);
      const wingOrder: string[] = [...CORE_META[core].wings, ''];
      const wingMap = new Map<string, EnneagramEntry[]>();
      const allWingCounts = new Map<string, number>();
      for (const entry of allItems) {
        const key = entry.wing || '';
        allWingCounts.set(key, (allWingCounts.get(key) ?? 0) + 1);
      }
      for (const entry of items) {
        const key = entry.wing || '';
        const bucket = wingMap.get(key);
        if (bucket) {
          bucket.push(entry);
        } else {
          wingMap.set(key, [entry]);
        }
      }
      const extraKeys = [...wingMap.keys()].filter((k) => !wingOrder.includes(k));
      const wingGroups = [...wingOrder, ...extraKeys]
        .map((wing) => ({
          wing,
          label: wing ? `${core}w${wing}` : `${core} (no wing)`,
          items: wingMap.get(wing) ?? [],
          totalCount: allWingCounts.get(wing) ?? 0,
        }))
        .filter((group) => group.items.length > 0);
      return { core, items, totalItems: allItems.length, wingGroups };
    }).filter((group) => group.items.length > 0);
  }

  const groupedByCore = useMemo(
    () => groupEntriesByCoreAndWing(pageEntries, visibleEntries),
    [pageEntries, visibleEntries],
  );

  const allCollapsed =
    groupedByCore.length > 0 && groupedByCore.every((g) => collapsedCores.has(g.core));

  function toggleAllSections() {
    if (allCollapsed) {
      setCollapsedCores(new Set());
    } else {
      setCollapsedCores(new Set(groupedByCore.map((g) => g.core)));
    }
  }

  const activeCustomSection = activeView.startsWith('section:')
    ? customSections.find((s) => `section:${s.slug}` === activeView) ?? null
    : null;

  const librarySeoRefData = useMemo(() => loadLibraryV2State().content, []);

  useEffect(() => {
    const effectiveView: ActiveNav =
      activeView === 'catalog' && catalogSection === 'compare' ? 'compare' : activeView;
    const coreProfile = libraryTypeCode
      ? librarySeoRefData.coreTypes.find((c) => c.type === libraryTypeCode) ?? null
      : null;
    const instinctProfile = libraryInstinctId
      ? librarySeoRefData.instincts.find((i) => i.id === libraryInstinctId) ?? null
      : null;
    const authorObj = libraryAuthorSlug
      ? librarySeoRefData.perspectives.find(
          (p) => (p.slug || p.id) === libraryAuthorSlug || p.id === libraryAuthorSlug,
        ) ?? null
      : null;

    const payload = buildPageSeo({
      requestHostname: typeof window !== 'undefined' ? window.location.hostname : null,
      activeView: effectiveView,
      libraryTab,
      typeCode: libraryTypeCode,
      coreProfile,
      instinctId: libraryInstinctId,
      instinctProfile,
      authorSlug: libraryAuthorSlug,
      authorName: authorObj?.author ?? null,
      trifixCode: libraryTrifixCode,
      entry: detailEntry,
      customSection: activeCustomSection,
      siteSettings,
      hasCatalogFilterParams:
        effectiveView === 'catalog' &&
        (hasActiveFilters || initialRouteRef.current.hasCatalogFilterParams),
      showVisibleFaqSchema:
        (effectiveView === 'library' && libraryTab === 'core-types' && Boolean(libraryTypeCode)) ||
        (effectiveView === 'library' && libraryTab === 'instincts' && Boolean(libraryInstinctId)) ||
        (effectiveView === 'library' && libraryTab === 'tritypes'),
    });
    applyDocumentSeo(payload);
  }, [
    activeView,
    catalogSection,
    libraryTab,
    libraryTypeCode,
    libraryInstinctId,
    libraryAuthorSlug,
    libraryTrifixCode,
    detailEntry,
    activeCustomSection,
    siteSettings,
    hasActiveFilters,
    librarySeoRefData,
  ]);

  function openNewSectionModal() {
    setEditingSection(null);
    setSectionServerError(null);
    setSectionModalOpen(true);
  }

  function openEditSectionModal(section: CustomSection) {
    setEditingSection(section);
    setSectionServerError(null);
    setSectionModalOpen(true);
  }

  async function handleSaveSection(input: CustomSectionInput) {
    setSavingSection(true);
    setSectionServerError(null);
    try {
      if (editingSection) {
        const updated = await updateCustomSection(editingSection.id, input);
        setCustomSections((prev) =>
          prev
            .map((s) => (s.id === updated.id ? updated : s))
            .sort((a, b) => a.sortOrder - b.sortOrder),
        );
        if (activeView === `section:${editingSection.slug}`) {
          setActiveView(`section:${updated.slug}`);
        }
      } else {
        const created = await createCustomSection(input);
        setCustomSections((prev) =>
          [...prev, created].sort((a, b) => a.sortOrder - b.sortOrder),
        );
        setActiveView(`section:${created.slug}`);
      }
      setSectionModalOpen(false);
      setEditingSection(null);
    } catch (err) {
      setSectionServerError(err instanceof Error ? err.message : 'Could not save section.');
    } finally {
      setSavingSection(false);
    }
  }

  async function handleConfirmDeleteSection() {
    if (!deleteSectionTarget) return;
    setDeletingSection(true);
    try {
      await deleteCustomSection(deleteSectionTarget.id);
      setCustomSections((prev) => prev.filter((s) => s.id !== deleteSectionTarget.id));
      if (activeView === `section:${deleteSectionTarget.slug}`) {
        setActiveView('catalog');
      }
      setDeleteSectionTarget(null);
    } catch {
      setDataError('Could not delete section. Please try again.');
      setDeleteSectionTarget(null);
    } finally {
      setDeletingSection(false);
    }
  }

  async function handleToggleSectionHidden(section: CustomSection) {
    try {
      const updated = await updateCustomSection(section.id, {
        title: section.title,
        description: section.description,
        sortOrder: section.sortOrder,
        hidden: !section.hidden,
      });
      setCustomSections((prev) =>
        prev
          .map((s) => (s.id === updated.id ? updated : s))
          .sort((a, b) => a.sortOrder - b.sortOrder),
      );
    } catch {
      setDataError('Could not update page visibility. Please try again.');
    }
  }

  useEffect(() => {
    if (!roleChecked || isOwner) return;
    const hiddenPages = siteSettings.hiddenPages ?? [];
    if (hiddenPages.includes(activeView)) {
      const fallbackOrder: ActiveNav[] = ['catalog', 'library', 'lineage', 'about'];
      const next = fallbackOrder.find((v) => !hiddenPages.includes(v));
      if (next && next !== activeView) {
        setActiveView(next);
      }
    }
  }, [activeView, isOwner, roleChecked, siteSettings.hiddenPages]);

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">

      <TopBar
        user={user}
        isOwner={isOwner}
        isAdmin={isAdmin}
        activeView={activeView}
        customSections={customSections}
        pageLabels={siteSettings.pageLabels}
        hiddenPages={siteSettings.hiddenPages}
        siteTitle={siteSettings.siteTitle}
        editionLabel={siteSettings.editionLabel}
        editionBanner={siteSettings.editionBanner}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenSearch={() => setSitewideSearchOpen(true)}
        onSelectView={(nextView) => {
          if (nextView === 'catalog') setCatalogSection('all');
          setActiveView(nextView);
        }}
        onAddSection={openNewSectionModal}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        signingIn={signingIn}
        brandAsH1={activeView === 'lineage'}
      />

      {siteSettings.announcementEnabled && siteSettings.announcementText.trim() && (
        <div className="relative z-10 border-b border-[var(--accent-border)] bg-[var(--accent-soft)]">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 py-2 flex items-center justify-center gap-2.5 text-xs text-[var(--text-primary)]">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] px-1.5 py-0.5 bg-[var(--accent)] text-[var(--accent-fg)] shrink-0">
              Bulletin
            </span>
            <span className="text-center leading-snug">{siteSettings.announcementText.trim()}</span>
          </div>
        </div>
      )}

      {authError && (
        <div className="relative z-10 bg-[var(--danger-bg)] border-b border-[var(--danger-border)] px-6 py-2.5 text-xs text-[var(--danger-text)] text-center">
          {authError}
        </div>
      )}

      <main className="relative z-10 flex-1 flex flex-col sm:px-4 sm:py-5 lg:px-6 lg:py-6">
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-sm text-[var(--text-muted)]">
              Loading view...
            </div>
          }
        >
        {!authReady ||
        (!roleChecked &&
          (activeView === 'typing' ||
            activeView === 'desk' ||
            activeView === 'typing-manager' ||
            activeView === 'studio' ||
            activeView === 'admins')) ? (
          <div className="flex-1 flex items-center justify-center text-sm text-[var(--text-muted)]">
            {!authReady ? 'Loading...' : 'Verifying session permissions...'}
          </div>
        ) : activeCustomSection && (isOwner || !activeCustomSection.hidden) ? (
          <CustomSectionView
            section={activeCustomSection}
            isOwner={Boolean(user && roleChecked && isOwner)}
            defaultAuthorName={user?.displayName || 'Owner'}
            onEditSection={openEditSectionModal}
            onToggleHideSection={handleToggleSectionHidden}
            onDeleteSection={setDeleteSectionTarget}
            onPostCountChanged={() => void refreshCustomSections()}
          />
        ) : activeView === 'types' ? (
          <TypesGuideView
            entries={nonFictionalEntries}
            onFilterByCore={(core) => {
              selectCatalogSection('all');
              setCoreFilter(core);
              setCollapsedCores(new Set());
              setActiveView('catalog');
            }}
          />
        ) : activeView === 'library' ? (
          <LibraryView
            entries={nonFictionalEntries}
            canEdit={canEdit}
            isOwner={Boolean(user && isOwner)}
            initialOpenGlossary={initialGlossaryRef.current}
            initialTab={libraryTab}
            initialTypeCode={libraryTypeCode}
            initialInstinctId={libraryInstinctId}
            initialAuthorSlug={libraryAuthorSlug}
            initialTritypeCode={libraryTrifixCode}
            initialStacking={libraryTrifixStack}
            onLibraryRouteChange={handleLibraryRouteChange}
            onOpenEntry={openDetail}
            onBrowseCatalog={() => {
              setCatalogSection('all');
              setActiveView('catalog');
            }}
            onFilterCatalogByCore={(core) => {
              selectCatalogSection('all');
              setSearchQuery('');
              setCoreFilter(core);
              setTrifixFilter('all');
              setInstinctFilter('all');
              setTriadPointFilter('all');
              setVideoOnly(false);
              setDebouncedFilters({
                searchQuery: '',
                coreFilter: core,
                trifixFilter: 'all',
                instinctFilter: 'all',
                categoryFilter: 'all',
                triadPointFilter: 'all',
                videoOnly: false,
              });
              setCollapsedCores(new Set());
              setActiveView('catalog');
            }}
            onFilterCatalogByWing={handleFilterCatalogByWing}
            onFilterCatalogByInstinct={handleFilterCatalogByInstinct}
            onFilterCatalogByTrifix={handleFilterCatalogByTrifix}
            onLogTritype={handleLogTritype}
          />
        ) : activeView === 'typing' && user && canEdit ? (
          <TypingToolView
            canEdit={canEdit}
            adminUserId={user?.uid ?? null}
            adminUserName={user?.displayName || user?.email || null}
            entries={nonFictionalEntries}
            initialEntryId={toolTargetEntryId}
            initialNoteId={toolTargetNoteId}
            initialPrefill={toolPrefill}
            onUseForEntry={handleUseTypingForEntry}
            onSaveToRecord={canEdit ? handleSaveToolToRecord : undefined}
            onSaveVideoNote={canEdit ? handleSaveVideoNote : undefined}
            onDeleteVideoNote={canEdit ? handleDeleteVideoNote : undefined}
            onSetEntryVisibility={canEdit ? handleSetEntryVisibilityById : undefined}
            onSetEntryVideoVisibility={canEdit ? handleSetEntryVideoVisibility : undefined}
            onSetVideoNoteVisibility={canEdit ? handleSetVideoNoteVisibility : undefined}
            onOpenEntry={openDetail}
            onBrowseCatalog={handleBrowseCatalogFromTool}
            onOpenTypingManager={canEdit ? () => setActiveView('typing-manager') : undefined}
          />
        ) : activeView === 'about' ? (
          <AboutView
            settings={siteSettings}
            isOwner={Boolean(user && isOwner)}
            onSaveSettings={handleSaveAboutSettings}
          />
        ) : activeView === 'featured' ? (
          <GetFeaturedView
            canEdit={canEdit}
            onOpenSubmissionsDesk={() => openDeskTab('submissions')}
          />
        ) : activeView === 'lineage' ? (
          <section className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-7 py-5 sm:py-7 min-w-0">
            <HistoricalLineageView
              isOwner={Boolean(user && isOwner)}
              onOpenLibrary={() => {
                setLibraryTab('house');
                setLibraryTypeCode(null);
                setActiveView('library');
              }}
              onOpenCatalog={() => {
                setCatalogSection('all');
                setActiveView('catalog');
              }}
              onOpenCoreProfile={(core) => {
                setLibraryTab('core-types');
                setLibraryTypeCode(core);
                setActiveView('library');
              }}
            />
          </section>
        ) : activeView === 'entertainment' ? (
          <EntertainmentView
            entries={fictionalEntries}
            entriesLoading={entriesLoading}
            refreshingEntries={refreshingEntries}
            canEdit={canEdit}
            allowCardDownload={siteSettings.allowPublicCardDownload}
            exportingCardId={exportingCardId}
            activeSubTab={entertainmentSubTab}
            onChangeSubTab={setEntertainmentSubTab}
            compareLeftId={entCompareLeftId}
            compareRightId={entCompareRightId}
            onChangeCompareLeft={setEntCompareLeftId}
            onChangeCompareRight={setEntCompareRightId}
            onRefreshEntries={() => void refreshEntries({ silent: true })}
            onCreateFictionalEntry={
              canEdit ? () => openCreateForm('Fictional Characters') : undefined
            }
            onOpenDetail={openDetail}
            onAnalyzeInTool={handleAnalyzeInTool}
            onExportCard={(target) => void handleExportCard(target)}
            onEditEntry={openEditForm}
            onToggleArchive={(target) => void handleToggleArchive(target)}
            onDeleteEntry={setDeleteTarget}
            cardSizePrefs={cardSizePrefs}
            onChangeCardSizePrefs={handleChangeCardSizePrefs}
          />
        ) : activeView === 'desk' && user && canEdit ? (
          <EditorialDeskView
            activeTab={deskTab}
            onChangeTab={setDeskTab}
            entries={nonFictionalEntries}
            entriesLoading={entriesLoading}
            refreshingEntries={refreshingEntries}
            searchInputRef={searchInputRef}
            layoutMode={layoutMode}
            onChangeLayoutMode={setLayoutMode}
            sortMode={sortMode}
            onChangeSortMode={setSortMode}
            exportingCardId={exportingCardId}
            onRefreshEntries={() => refreshEntries({ silent: true })}
            onCreateEntry={() => openCreateForm()}
            onPublishFromQueue={handlePublishFromQueue}
            onOpenDetail={openDetail}
            onEditEntry={openEditForm}
            onAnalyzeInTool={handleAnalyzeInTool}
            onAnalyzeSubmissionInTool={handleAnalyzeSubmissionInTool}
            onExportCard={(target) => void handleExportCard(target)}
            onSetEntryVisibility={async (entry, next) => {
              await setEntryVisibility(entry.id, next);
              if (detailEntry?.id === entry.id && next === 'archived') {
                closeDetail();
              }
              await refreshEntries({ silent: true });
            }}
            onDeleteEntry={setDeleteTarget}
            onBatchVisibility={async (ids, next) => {
              await batchSetEntryVisibility(ids, next);
              await refreshEntries({ silent: true });
            }}
            onBatchDeleteEntries={async (ids) => {
              await batchDeleteEntries(ids);
              if (detailEntry && ids.includes(detailEntry.id)) closeDetail();
              await refreshEntries({ silent: true });
            }}
            onOpenStudio={() => setActiveView('studio')}
            onOpenTypingManager={() => setActiveView('typing-manager')}
          />
        ) : activeView === 'typing-manager' && user && canEdit ? (
          <TypingProfilesManagerView
            entries={entries}
            entriesLoading={entriesLoading}
            typingNextItems={typingNextItems}
            canEdit={canEdit}
            isOwner={isOwner}
            currentUserUid={user.uid}
            currentUserName={user.displayName || user.email || null}
            currentUserPhotoUrl={user.photoURL || null}
            defaultVisibility={siteSettings.defaultVisibility}
            onRefreshAll={async () => {
              const [, nextList] = await Promise.all([
                refreshEntries({ silent: true, force: true }),
                listTypingNext().catch(() => null),
              ]);
              if (nextList) setTypingNextItems(nextList);
            }}
            onUpdateEntry={async (id, input) => {
              await updateEntry(id, input);
              await refreshEntries({ silent: true, force: true });
            }}
            onCreateEntry={() => openCreateForm()}
            onCreateProfileForAdmin={async (input, assignedAdminUid) => {
              const created = await createEntry(input, assignedAdminUid);
              setEntries((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
              await refreshEntries({ silent: true, force: true });
              handleAnalyzeInTool(created);
            }}
            onOpenDetail={openDetail}
            onEditEntryModal={openEditForm}
            onSetEntryVisibility={async (entry, next) => {
              await handleSetEntryVisibilityById(entry.id, next);
            }}
            onSetEntryVideoVisibility={canEdit ? handleSetEntryVideoVisibility : undefined}
            onSetVideoNoteVisibility={canEdit ? handleSetVideoNoteVisibility : undefined}
            onAnalyzeInTool={handleAnalyzeInTool}
            onAnalyzeSubmissionInTool={handleAnalyzeSubmissionInTool}
            onPublishFromQueue={handlePublishFromQueue}
            onAddTypingNext={openAddTypingNext}
            onEditTypingNext={openEditTypingNext}
            onDeleteTypingNext={setDeleteTypingNextTarget}
            onTypeFromTypingNext={handleTypeFromTypingNext}
            onStartTypingNextInTool={(item) =>
              handleAnalyzeSubmissionInTool({
                name: item.name,
                category: 'Public Figure',
                imageUrl: item.imageUrl,
                notes: '',
              })
            }
            onDeleteVideoNote={handleDeleteVideoNote}
          />
        ) : activeView === 'studio' && user && canEdit ? (
          <CarouselStudioView
            entries={nonFictionalEntries}
            onBackToDesk={() => setActiveView('desk')}
          />
        ) : activeView === 'admins' && user && isOwner ? (
          <AdminManagementView
            settings={siteSettings}
            entries={entries}
            customSections={customSections}
            currentUserUid={user.uid}
            currentUserName={user.displayName || user.email || null}
            currentUserPhotoUrl={user.photoURL || null}
            onEditSection={openEditSectionModal}
            onToggleSectionHidden={handleToggleSectionHidden}
            onSettingsSaved={(nextSettings) => {
              setSiteSettings(nextSettings);
              setSortMode(nextSettings.defaultSort);
              setLayoutMode(nextSettings.defaultLayout);
              setGroupByCore(nextSettings.defaultGroupByCore);
            }}
            onNavigateView={setActiveView}
            onOpenDeskTab={openDeskTab}
            onDeleteVideoNote={handleDeleteVideoNote}
            onOpenEntry={openDetail}
            onAnalyzeInTool={handleAnalyzeInTool}
            onCreateProfileForAdmin={async (input, assignedAdminUid) => {
              const created = await createEntry(input, assignedAdminUid);
              await refreshEntries({ silent: true });
              handleAnalyzeInTool(created);
            }}
            onSetEntryVisibility={async (entry, next) => {
              await setEntryVisibility(entry.id, next);
              if (detailEntry?.id === entry.id && next === 'archived') {
                closeDetail();
              }
              await refreshEntries({ silent: true });
            }}
            onUpdateEntry={async (id, input) => {
              await updateEntry(id, input);
              await refreshEntries({ silent: true });
            }}
          />
        ) : (
          <section className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-7 py-5 sm:py-7 min-w-0">
            {/* Broadsheet Catalog Header + Section Tabs */}
            <EditorialPageHeader
              kicker="Browse Enneagram Profiles"
              title="Browse Profiles"
              headingTag={catalogSection === 'compare' ? 'h1' : 'h2'}
              meta={
                catalogSection === 'compare' ? (
                  <>
                    <span>{nonFictionalEntries.length} {nonFictionalEntries.length === 1 ? 'profile' : 'profiles'} available</span>
                    <span aria-hidden="true">·</span>
                    <span>Side-by-side comparison</span>
                  </>
                ) : (
                  <>
                    <span>
                      {visibleEntries.length}
                      {hasActiveFilters && activeEpistemicEntries.length !== visibleEntries.length
                        ? ` of ${activeEpistemicEntries.length}`
                        : ''}{' '}
                      {visibleEntries.length === 1 ? 'profile' : 'profiles'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {sortMode === 'type'
                        ? 'Sorted by type, wing & three-type pattern'
                        : sortMode === 'instinct'
                          ? 'Sorted by instinct order'
                          : sortMode === 'name'
                            ? 'Sorted by name'
                            : 'Recently updated'}
                    </span>
                  </>
                )
              }
              actions={
                <>
                  <button
                    type="button"
                    onClick={() => void refreshEntries({ silent: true })}
                    disabled={entriesLoading || refreshingEntries}
                    aria-label="Refresh profiles"
                    title="Refresh profiles"
                    className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshingEntries ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                  {canEdit && (
                    <div className="relative" ref={exportMenuRef}>
                      <button
                        type="button"
                        onClick={() => setExportMenuOpen((prev) => !prev)}
                        disabled={entriesLoading || nonFictionalEntries.length === 0}
                        aria-haspopup="menu"
                        aria-expanded={exportMenuOpen}
                        aria-label="Export profiles"
                        title="Download a backup (JSON or CSV)"
                        className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Export</span>
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      </button>

                      {exportMenuOpen && (
                        <div
                          role="menu"
                          className="modal-enter absolute right-0 mt-2 w-56 bg-[var(--bg-surface-elevated)] border border-[var(--border-line)] py-1.5 z-40 surface-elevation"
                        >
                          <div className="px-3 py-1.5 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                            <span>All profiles</span>
                            <span className="font-mono tabular-nums">{nonFictionalEntries.length}</span>
                          </div>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setExportMenuOpen(false);
                              exportEntriesAsJson(nonFictionalEntries, 'backup');
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                          >
                            <FileJson className="w-4 h-4 text-[var(--accent-text)]" />
                            <span>Export JSON</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setExportMenuOpen(false);
                              exportEntriesAsCsv(nonFictionalEntries, 'backup');
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                          >
                            <FileSpreadsheet className="w-4 h-4 text-[var(--accent-text)]" />
                            <span>Export CSV</span>
                          </button>

                          {visibleEntries.length > 0 && visibleEntries.length !== nonFictionalEntries.length && (
                            <>
                              <div className="my-1.5 border-t border-[var(--border-line)]" />
                              <div className="px-3 py-1.5 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                                <span>Current results</span>
                                <span className="font-mono tabular-nums">
                                  {visibleEntries.length}
                                </span>
                              </div>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setExportMenuOpen(false);
                                  exportEntriesAsJson(visibleEntries, catalogSection);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                              >
                                <FileJson className="w-4 h-4 text-[var(--text-muted)]" />
                                <span>Export JSON</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setExportMenuOpen(false);
                                  exportEntriesAsCsv(visibleEntries, catalogSection);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                              >
                                <FileSpreadsheet className="w-4 h-4 text-[var(--text-muted)]" />
                                <span>Export CSV</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={() => openCreateForm()}
                      className="h-9 inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-sm transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Add profile
                    </button>
                  ) : siteSettings.submissionsOpen ? (
                    <button
                      type="button"
                      onClick={openSuggestModal}
                      className="h-9 inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] hover:bg-[var(--bg-hover)]/60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Suggest a profile
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={openSuggestModal}
                      title="Profile suggestions are paused"
                      className="h-9 inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Suggestions paused
                    </button>
                  )}
                </>
              }
              tabs={
                activeView === 'catalog' ? (
                  <div
                    role="tablist"
                    aria-label="Profile sections"
                    className="flex items-center gap-4 sm:gap-6 overflow-x-auto max-w-full min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {(
                      [
                        {
                          id: 'all' as CatalogSection,
                          label: 'All Profiles',
                          count: publishedEntries.length,
                        },
                        {
                          id: 'popular' as CatalogSection,
                          label: 'Public Figures',
                          count: publishedPopularEntries.length,
                        },
                        {
                          id: 'community' as CatalogSection,
                          label: 'Community',
                          count: publishedCommunityEntries.length,
                        },
                        {
                          id: 'compare' as CatalogSection,
                          label: 'Compare',
                          count: null,
                        },
                      ] as const
                    ).map((tab) => {
                      const isActive = catalogSection === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => selectCatalogSection(tab.id)}
                          className={`relative pb-3 pt-1 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                            isActive
                              ? 'text-[var(--text-primary)] font-medium'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {tab.id === 'compare' && (
                            <ArrowLeftRight
                              className={`w-3.5 h-3.5 ${isActive ? 'text-[var(--accent-text)]' : ''}`}
                              strokeWidth={1.45}
                              absoluteStrokeWidth
                            />
                          )}
                          <span>{tab.label}</span>
                          {tab.count !== null && (
                            <span
                              className={`font-mono text-xs tabular-nums ${
                                isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {tab.count}
                            </span>
                          )}
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-0 inset-x-0 h-[2px] rounded-none bg-[var(--ember)]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : undefined
              }
            />

            {dataError && (
              <div className="mt-4 p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)] flex items-center justify-between gap-4">
                <span>{dataError}</span>
                <button
                  type="button"
                  onClick={() => void refreshEntries()}
                  className="px-3 py-1 text-xs font-mono uppercase tracking-wider border border-[var(--danger-border)] hover:bg-[var(--danger-hover-bg)] transition-colors cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {activeView === 'catalog' && catalogSection === 'compare' ? (
              <CompareView
                embedded
                entries={nonFictionalEntries}
                leftId={compareLeftId}
                rightId={compareRightId}
                onChangeLeft={setCompareLeftId}
                onChangeRight={setCompareRightId}
                onOpenEntry={openDetail}
              />
            ) : (
              <>
            {/* Top-of-Catalog Epistemic Archive Switcher */}
            {activeView === 'catalog' && (
              <div className="mt-4 border border-[var(--border-line)] bg-[var(--bg-section)]/60 px-3.5 py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-text)] font-medium shrink-0">
                    Showing
                  </span>
                  <span className="text-xs text-[var(--text-secondary)] truncate">
                    {verificationFilter === 'verified'
                      ? 'Confirmed profiles'
                      : verificationFilter === 'provisional'
                        ? 'Profiles not yet confirmed'
                        : 'All profiles (confirmed first)'}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Choose which profiles to show"
                  className="flex flex-wrap items-center gap-1.5 min-w-0"
                >
                  <button
                    type="button"
                    aria-pressed={verificationFilter === 'verified'}
                    onClick={() => setVerificationFilter('verified')}
                    className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                      verificationFilter === 'verified'
                        ? 'border-[var(--filter-selected-bg)] bg-[var(--filter-selected-bg)] text-[var(--filter-selected-fg)] font-medium shadow-sm'
                        : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)]'
                    }`}
                  >
                    <span>Confirmed</span>
                    <span
                      className={`tabular-nums ${
                        verificationFilter === 'verified'
                          ? 'text-[var(--filter-selected-fg)]/85'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {activeVerifiedEntries.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={verificationFilter === 'provisional'}
                    onClick={() => setVerificationFilter('provisional')}
                    className={`min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 font-mono text-[10.5px] uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                      verificationFilter === 'provisional'
                        ? 'border-[var(--filter-selected-bg)] bg-[var(--filter-selected-bg)] text-[var(--filter-selected-fg)] font-medium'
                        : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>Not Confirmed</span>
                    <span
                      className={`tabular-nums ${
                        verificationFilter === 'provisional'
                          ? 'text-[var(--filter-selected-fg)]/85'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {activeProvisionalEntries.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={verificationFilter === 'all'}
                    onClick={() => setVerificationFilter('all')}
                    className={`min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 font-mono text-[10.5px] uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                      verificationFilter === 'all'
                        ? 'border-[var(--filter-selected-bg)] bg-[var(--filter-selected-bg)] text-[var(--filter-selected-fg)] font-medium'
                        : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>All</span>
                    <span
                      className={`tabular-nums ${
                        verificationFilter === 'all'
                          ? 'text-[var(--filter-selected-fg)]/85'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {activeSourceEntries.length}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {featuredSpotlightEntry && !entriesLoading && (
              <article className="mt-5 border border-[var(--border-strong)] bg-[var(--bg-surface)] newspaper-top-rule">
                <div className="px-4 sm:px-5 py-2 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] px-1.5 py-0.5 bg-[var(--accent)] text-[var(--accent-fg)]">
                      Lead Dossier
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      {featuredSpotlightEntry.category} ·{' '}
                      {VERIFICATION_STATUS_META[resolveEntryVerificationStatus(featuredSpotlightEntry)].label}
                    </span>
                  </div>
                  {(() => {
                    const spotlightNotes = featuredSpotlightEntry.videoNotes ?? [];
                    const spotlightClipCount =
                      spotlightNotes.length > 0
                        ? spotlightNotes.reduce((sum, file) => sum + (file.timestamps?.length ?? 0), 0)
                        : (featuredSpotlightEntry.videoTimestamps?.length ?? 0);
                    return spotlightClipCount > 0 ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                        <Clock className="w-3 h-3" />
                        {spotlightClipCount}{' '}
                        {spotlightClipCount === 1 ? 'clip note' : 'clip notes'}
                      </span>
                    ) : null;
                  })()}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 items-stretch min-w-0">
                  <button
                    type="button"
                    onClick={() => openDetail(featuredSpotlightEntry)}
                    aria-label={`Open ${featuredSpotlightEntry.name} record`}
                    className="md:col-span-4 lg:col-span-3 border-b md:border-b-0 md:border-r border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden cursor-pointer group flex items-center justify-center"
                  >
                    <div className="w-full max-w-[260px] sm:max-w-[300px] md:max-w-none mx-auto">
                      <PortraitImage
                        src={featuredSpotlightEntry.imageUrl}
                        name={featuredSpotlightEntry.name}
                        altText={`${featuredSpotlightEntry.name} — Lead Dossier portrait (${formatEntrySummary(featuredSpotlightEntry)})`}
                        aspectClass="aspect-[4/5]"
                        fallbackSrc={`/api/entries/${encodeURIComponent(featuredSpotlightEntry.id)}/portrait`}
                        eager
                        fetchPriority="high"
                      />
                    </div>
                  </button>

                  <div className="md:col-span-8 lg:col-span-9 p-4 sm:p-6 flex flex-col justify-between gap-4 min-w-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 min-w-0">
                        <h3 className="m-0 min-w-0">
                          <button
                            type="button"
                            onClick={() => openDetail(featuredSpotlightEntry)}
                            className="min-w-0 text-left font-masthead text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors leading-[1.16] cursor-pointer break-words"
                          >
                            {featuredSpotlightEntry.name}
                          </button>
                        </h3>
                        <span
                          className="font-mono text-xs sm:text-sm md:text-base font-medium text-[var(--accent-text)] tabular-nums break-words min-w-0"
                          title={(() => {
                            const prof = findTritypeProfile(featuredSpotlightEntry.trifix);
                            const ord = getOrderedTritypeBreakdown(featuredSpotlightEntry.trifix);
                            return prof
                              ? `${prof.title}\n${ord?.formula ?? prof.giftIssueFormula}\nVirtue: ${prof.giftSummary}\nFixation: ${prof.issueSummary}`
                              : undefined;
                          })()}
                        >
                          {formatEntrySummary(featuredSpotlightEntry)}
                        </span>
                      </div>

                      {featuredSpotlightEntry.subtitle && (
                        <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                          {featuredSpotlightEntry.subtitle}
                        </p>
                      )}

                      {(() => {
                        const excerpt =
                          featuredSpotlightEntry.coreEvidence.trim() ||
                          featuredSpotlightEntry.trifixEvidence.trim() ||
                          featuredSpotlightEntry.subtypeNotes.trim() ||
                          featuredSpotlightEntry.notes.trim();
                        return excerpt ? (
                          <p className="mt-3 text-sm leading-[1.6] max-w-[66ch] text-[var(--text-secondary)] line-clamp-3 editorial-justify">
                            {excerpt}
                          </p>
                        ) : null;
                      })()}
                    </div>

                    <div className="pt-3 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-mono text-[var(--text-muted)]">
                        {featuredSpotlightEntry.sourceCredit
                          ? `Source: ${featuredSpotlightEntry.sourceCredit}`
                          : CORE_META[featuredSpotlightEntry.core].name}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareLeftId(featuredSpotlightEntry.id);
                            setCatalogSection('compare');
                            setActiveView('catalog');
                          }}
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          Compare
                        </button>
                        <button
                          type="button"
                          onClick={() => openDetail(featuredSpotlightEntry)}
                          className="h-8 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                        >
                          Read record
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            )}

            {activeView === 'catalog' && siteSettings.showTypingNext && (
              <TypingNextSection
                items={typingNextItems}
                canEdit={canEdit}
                onAdd={openAddTypingNext}
                onEdit={openEditTypingNext}
                onDelete={setDeleteTypingNextTarget}
                onTypeEntry={handleTypeFromTypingNext}
                onOpenTypingManager={canEdit ? () => setActiveView('typing-manager') : undefined}
              />
            )}

            {/* Unified Compact Core Jump Strip + Search/Filter Toolbar */}
            <div className="py-4 border-b border-[var(--border-line)] space-y-3 min-w-0">
              <div
                role="group"
                aria-label="Filter by type"
                className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <button
                  type="button"
                  onClick={() => setCoreFilter('all')}
                  className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    coreFilter === 'all'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  All
                  <span
                    className={`ml-1.5 font-mono tabular-nums ${
                      coreFilter === 'all' ? 'text-[var(--accent-fg)]/80' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {activeEpistemicEntries.length}
                  </span>
                </button>
                {CORE_TYPES.map((c) => {
                  const isActive = coreFilter === c;
                  const count = countsByCore[c];
                  const centerLabel = c === '8' ? 'Gut' : c === '2' ? 'Heart' : c === '5' ? 'Head' : null;
                  return (
                    <div key={c} className="flex items-center shrink-0">
                      {centerLabel && (
                        <>
                          <span
                            aria-hidden="true"
                            className="hidden sm:block h-4 w-px bg-[var(--border-line)] mx-1.5 shrink-0"
                          />
                          <span className="hidden lg:inline mr-1.5 text-[11px] font-medium text-[var(--text-muted)] select-none">
                            {centerLabel}
                          </span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCoreFilter(isActive ? 'all' : c);
                          if (!isActive) {
                            setCollapsedCores((prev) => {
                              const next = new Set(prev);
                              next.delete(c);
                              return next;
                            });
                          }
                        }}
                        className={`min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                            : count === 0
                              ? 'text-[var(--text-muted)]/60 hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="font-mono text-sm font-medium">{c}</span>
                        <span
                          className={`ml-1 font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-[var(--accent-fg)]/80' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {(() => {
                const activeAdvancedFilterCount =
                  (trifixFilter !== 'all' ? 1 : 0) +
                  (instinctFilter !== 'all' ? 1 : 0) +
                  (categoryFilter !== 'all' ? 1 : 0) +
                  (triadPointFilter !== 'all' ? 1 : 0) +
                  (videoOnly ? 1 : 0);

                return (
              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 min-w-0">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="relative flex-1 min-w-0">
                    <span className="text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center">
                      <SiteIcon slot="catalog.search" className="w-4 h-4" strokeWidth={1.7} />
                    </span>
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search people, type patterns, instincts, or sources..."
                      className="w-full h-10 sm:h-9 pl-9 pr-9 text-sm rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <kbd
                        aria-hidden="true"
                        className="hidden sm:inline-flex items-center justify-center w-5 h-5 font-mono text-[10px] border border-[var(--border-line)] bg-[var(--bg-bar)] text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      >
                        /
                      </kbd>
                    )}
                  </div>

                  {/* Mobile / narrow split-screen collapsible Filters toggle */}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen((prev) => !prev)}
                    aria-expanded={mobileFiltersOpen}
                    className={`lg:hidden h-10 sm:h-9 px-3 inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mobileFiltersOpen || activeAdvancedFilterCount > 0
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                        : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                    <span>Filters</span>
                    {activeAdvancedFilterCount > 0 && (
                      <span className="font-mono text-[11px] tabular-nums">
                        ({activeAdvancedFilterCount})
                      </span>
                    )}
                  </button>
                </div>

                <div
                  className={`${
                    mobileFiltersOpen ? 'grid' : 'hidden'
                  } lg:flex grid-cols-1 sm:grid-cols-2 lg:flex-wrap items-center gap-2 min-w-0`}
                >
                  <div className="relative min-w-0">
                    <select
                      aria-label="Three-type pattern"
                      value={trifixFilter}
                      onChange={(e) => setTrifixFilter(e.target.value)}
                      className={`${selectCls} font-mono lg:max-w-[215px]`}
                    >
                      <option value="all" className="font-sans">
                        All type patterns
                      </option>
                      {trifixFilterOptions.map(({ trifix, count }) => {
                        if (trifix === 'core_only') {
                          return (
                            <option key="core_only" value="core_only" className="font-sans">
                              Core only (no trifix) ({count})
                            </option>
                          );
                        }
                        const prof = findTritypeProfile(trifix);
                        return (
                          <option key={trifix} value={trifix}>
                            {trifix}
                            {prof ? ` · ${prof.title}` : ''} ({count})
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <div className="relative">
                    <select
                      aria-label="Instinct order"
                      value={instinctFilter}
                      onChange={(e) =>
                        setInstinctFilter(e.target.value as InstinctFilterValue)
                      }
                      className={`${selectCls} font-mono`}
                    >
                      <option value="all" className="font-sans">
                        All instinct orders
                      </option>
                      <optgroup label="Dominant Drive">
                        <option value="sp">sp-dominant (all)</option>
                        <option value="so">so-dominant (all)</option>
                        <option value="sx">sx-dominant (all)</option>
                      </optgroup>
                      <optgroup label="Full Stacking">
                        {INSTINCTS.map((inst) => (
                          <option key={inst} value={inst}>
                            {inst}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {!(
                    activeView === 'catalog' &&
                    catalogSection === 'community'
                  ) && (
                    <div className="relative">
                      <select
                        aria-label="Category"
                        value={categoryFilter}
                        onChange={(e) =>
                          setCategoryFilter(e.target.value as EntryCategory | 'all')
                        }
                        className={selectCls}
                      >
                        <option value="all">All categories</option>
                        {(activeView === 'catalog' && catalogSection === 'popular'
                          ? POPULAR_CATEGORIES
                          : REAL_WORLD_CATEGORIES
                        ).map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  )}

                  {triadPointFilterOptions.length > 0 && (
                    <div className="relative">
                      <select
                        aria-label="Type group"
                        value={triadPointFilter}
                        onChange={(e) => setTriadPointFilter(e.target.value)}
                        className={`${selectCls} font-mono`}
                      >
                        <option value="all" className="font-sans">
                          All type groups
                        </option>
                        {triadPointFilterOptions.map(({ point, count }) => (
                          <option key={point} value={point}>
                            {point} ({count})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  )}

                  <div className="relative">
                    <select
                      aria-label="Sort"
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      className={selectCls}
                    >
                      <option value="type">Type number</option>
                      <option value="instinct">Instinct order</option>
                      <option value="name">Name</option>
                      <option value="newest">Recent</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <div className="h-9 w-fit flex items-center rounded-md border border-[var(--border-line)] bg-[var(--bg-input)] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setLayoutMode('grid')}
                      aria-label="Grid view"
                      title="Grid view"
                      className={`h-full px-2 rounded-sm transition-colors cursor-pointer ${
                        layoutMode === 'grid'
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <SiteIcon slot="catalog.grid" className="w-4 h-4" strokeWidth={1.7} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutMode('table')}
                      aria-label="Table view"
                      title="Table view"
                      className={`h-full px-2 rounded-sm transition-colors cursor-pointer ${
                        layoutMode === 'table'
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <SiteIcon slot="catalog.table" className="w-4 h-4" strokeWidth={1.7} />
                    </button>
                  </div>
                  {layoutMode === 'grid' && (
                    <CardSizeControl
                      prefs={cardSizePrefs}
                      onChange={handleChangeCardSizePrefs}
                    />
                  )}
                </div>
              </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer select-none transition-colors">
                    <input
                      type="checkbox"
                      checked={groupByCore}
                      onChange={(e) => setGroupByCore(e.target.checked)}
                      className="accent-[var(--accent)] w-3.5 h-3.5 cursor-pointer"
                    />
                    Group by core &amp; wing
                  </label>
                  <label className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer select-none transition-colors">
                    <input
                      type="checkbox"
                      checked={videoOnly}
                      onChange={(e) => setVideoOnly(e.target.checked)}
                      className="accent-[var(--accent)] w-3.5 h-3.5 cursor-pointer"
                    />
                    With video only
                  </label>
                </div>

                <div className="flex items-center gap-4">
                  {groupByCore && groupedByCore.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleAllSections}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {allCollapsed ? 'Expand all' : 'Collapse all'}
                    </button>
                  )}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reset filters
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-6 space-y-6 min-w-0">
              {verificationFilter === 'all' && !entriesLoading && visibleEntries.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
                  {(
                    [
                      {
                        status: 'verified' as EntryVerificationStatus,
                        indexLabel: '01 · Audited Archive',
                        meta: VERIFICATION_STATUS_META.verified,
                        count: verifiedPoolEntries.length,
                      },
                      {
                        status: 'provisional' as EntryVerificationStatus,
                        indexLabel: '02 · Pending Archive',
                        meta: VERIFICATION_STATUS_META.provisional,
                        count: provisionalPoolEntries.length,
                      },
                    ] as const
                  ).map((box) => {
                    const isSectionCollapsed = collapsedStatuses.has(box.status);
                    return (
                      <div
                        key={box.status}
                        className="min-w-0 border border-[var(--border-line)] bg-[var(--bg-section)]/45 px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--text-muted)] truncate">
                            {box.indexLabel} · <span className="tabular-nums text-[var(--text-primary)]">{box.count}</span>
                          </div>
                          <div className="font-masthead text-base font-bold text-[var(--text-primary)] truncate">
                            {box.meta.label}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setVerificationFilter(box.status)}
                            className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Focus
                          </button>
                          {box.count > 0 && (
                            <button
                              type="button"
                              aria-expanded={!isSectionCollapsed}
                              onClick={() => toggleStatusSection(box.status)}
                              aria-label={isSectionCollapsed ? `Expand ${box.meta.label}` : `Collapse ${box.meta.label}`}
                              className="p-1 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                            >
                              {isSectionCollapsed ? (
                                <ChevronRight className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {canEdit && layoutMode === 'table' && selectedEntries.length > 0 && (
                <div className="bar-enter mb-4 px-4 py-2.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                      {selectedEntries.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set())}
                      disabled={batchBusy}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canBatchPublish && (
                      <button
                        type="button"
                        onClick={() => void handleBatchVisibility('published')}
                        disabled={batchBusy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Publish
                      </button>
                    )}
                    {canBatchArchive && (
                      <button
                        type="button"
                        onClick={() => void handleBatchVisibility('archived')}
                        disabled={batchBusy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        Archive
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setBatchDeleteOpen(true)}
                      disabled={batchBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:bg-[var(--danger-hover-bg)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              )}

              {!entriesLoading && catalogPaginationControls}

              {entriesLoading ? (
                <div className={catalogCardGridClass}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                    <div
                      key={n}
                      className="rounded-lg bg-[var(--bg-surface)] border border-[var(--card-border)] overflow-hidden"
                    >
                      <div className={`${catalogCardAspectClass} skeleton-shimmer`} />
                      <div className="p-3 space-y-2">
                        <div className="h-4 w-3/4 rounded-sm skeleton-shimmer" />
                        <div className="h-3 w-1/2 rounded-sm skeleton-shimmer" />
                        <div className="h-2.5 w-2/3 rounded-sm skeleton-shimmer" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : visibleEntries.length === 0 ? (
                <div className="border border-[var(--border-line)] bg-[var(--bg-section)] px-6 py-14 text-center">
                  <p className="font-masthead text-xl font-bold text-[var(--text-primary)]">
                    {verificationFilter === 'verified' && provisionalPoolEntries.length > 0
                      ? catalogSection === 'popular'
                        ? 'No confirmed public figure profiles yet'
                        : 'No confirmed profiles match these choices'
                      : verificationFilter === 'provisional' && verifiedPoolEntries.length > 0
                        ? 'No unconfirmed profiles match these choices'
                        : hasActiveFilters
                          ? 'No profiles match these choices'
                          : catalogSection === 'all'
                            ? 'No profiles yet'
                            : catalogSection === 'community'
                              ? 'No community profiles yet'
                              : 'No public figure profiles yet'}
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    {verificationFilter === 'verified' && provisionalPoolEntries.length > 0
                      ? `${provisionalPoolEntries.length} ${provisionalPoolEntries.length === 1 ? 'profile is' : 'profiles are'} not yet confirmed.`
                      : verificationFilter === 'provisional' && verifiedPoolEntries.length > 0
                        ? `${verifiedPoolEntries.length} ${verifiedPoolEntries.length === 1 ? 'profile is' : 'profiles are'} confirmed.`
                        : hasActiveFilters
                          ? 'Change or reset your filters to see more profiles.'
                          : activeView === 'catalog' && !canEdit
                            ? catalogSection === 'community'
                              ? 'Suggest someone from the community for a profile.'
                              : 'Suggest a person or character for a profile.'
                            : 'Profiles added here will appear immediately.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {verificationFilter === 'verified' && provisionalPoolEntries.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setVerificationFilter('provisional')}
                          className="px-4 py-2 font-mono text-[11px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                        >
                          Show profiles not yet confirmed ({provisionalPoolEntries.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setVerificationFilter('all')}
                          className="px-4 py-2 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                        >
                          Show All ({filteredUnscopedEntries.length})
                        </button>
                      </>
                    )}
                    {verificationFilter === 'provisional' && verifiedPoolEntries.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setVerificationFilter('verified')}
                          className="px-4 py-2 font-mono text-[11px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                        >
                          Show confirmed profiles ({verifiedPoolEntries.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setVerificationFilter('all')}
                          className="px-4 py-2 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                        >
                          Show All ({filteredUnscopedEntries.length})
                        </button>
                      </>
                    )}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="px-4 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        Reset filters
                      </button>
                    )}
                    {canEdit && !hasActiveFilters && (
                      <button
                        type="button"
                        onClick={() => openCreateForm()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-sm transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add profile
                      </button>
                    )}
                    {!canEdit && !hasActiveFilters && siteSettings.submissionsOpen && (
                      <button
                        type="button"
                        onClick={openSuggestModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Suggest a profile
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-6 min-w-0">
                  {(
                    [
                      {
                        status: 'verified' as EntryVerificationStatus,
                        indexHeader: 'Section 01 · Confirmed profiles',
                        meta: VERIFICATION_STATUS_META.verified,
                        pageSlice: verifiedPageEntries,
                        totalPool: verifiedPoolEntries,
                      },
                      {
                        status: 'provisional' as EntryVerificationStatus,
                        indexHeader: 'Section 02 · Not yet confirmed',
                        meta: VERIFICATION_STATUS_META.provisional,
                        pageSlice: provisionalPageEntries,
                        totalPool: provisionalPoolEntries,
                      },
                    ] as const
                  )
                    .filter((sec) => {
                      if (verificationFilter !== 'all') {
                        return sec.status === verificationFilter;
                      }
                      return sec.totalPool.length > 0;
                    })
                    .map((sec) => {
                      const isStatusCollapsed = collapsedStatuses.has(sec.status);
                      const coreGroups = groupByCore
                        ? groupEntriesByCoreAndWing(sec.pageSlice, sec.totalPool)
                        : [];

                      return (
                        <section
                          key={sec.status}
                          aria-label={sec.meta.label}
                          className="border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0"
                        >
                          <button
                            type="button"
                            onClick={() => toggleStatusSection(sec.status)}
                            aria-expanded={!isStatusCollapsed}
                            className="w-full px-4 sm:px-5 py-3.5 bg-[var(--bg-section)]/65 border-b border-[var(--border-line)] hover:bg-[var(--bg-hover)]/45 flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer group"
                          >
                            <div className="min-w-0">
                              <div className="font-mono text-[10.5px] uppercase tracking-[0.15em] text-[var(--accent-text)]">
                                {sec.indexHeader}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                                <h3 className="font-masthead text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-tight">
                                  {sec.meta.label}
                                </h3>
                                <span className="text-xs text-[var(--text-muted)]">
                                  {sec.meta.sublabel}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                                {visibleEntries.length > CATALOG_PAGE_SIZE
                                  ? `${sec.pageSlice.length} on this page · ${sec.totalPool.length} total`
                                  : `${sec.totalPool.length} ${sec.totalPool.length === 1 ? 'profile' : 'profiles'}`}
                              </span>
                              {isStatusCollapsed ? (
                                <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
                              )}
                            </div>
                          </button>

                          {!isStatusCollapsed && (
                            <div className="p-4 sm:p-5 min-w-0">
                              {sec.pageSlice.length === 0 ? (
                                <div className="py-5 px-4 bg-[var(--bg-section)]/45 border border-[var(--border-line)] flex flex-wrap items-center justify-between gap-3">
                                  <p className="text-xs text-[var(--text-muted)]">
                                    All {sec.totalPool.length} {sec.meta.shortLabel.toLowerCase()}{' '}
                                    {sec.totalPool.length === 1 ? 'profile is' : 'profiles are'} on other pages with the current sort.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setVerificationFilter(sec.status)}
                                    className="px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    Show only {sec.meta.shortLabel.toLowerCase()}
                                  </button>
                                </div>
                              ) : groupByCore ? (
                                <div className="space-y-10">
                                  {coreGroups.map(({ core, items, totalItems, wingGroups }) => {
                                    const isCollapsed = collapsedCores.has(core);
                                    const splitByWing = sortMode === 'type';
                                    return (
                                      <div key={core}>
                                        <button
                                          type="button"
                                          onClick={() => toggleCoreSection(core)}
                                          aria-expanded={!isCollapsed}
                                          aria-label={`Type ${core}, ${items.length} profiles on this page`}
                                          className="w-full pt-3 pb-2.5 mb-5 newspaper-top-rule border-b border-[var(--border-line)] hover:border-[var(--border-strong)] flex flex-wrap items-end justify-between gap-2 sm:gap-4 text-left transition-colors cursor-pointer group"
                                        >
                                          <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1 min-w-0">
                                            <span className="font-masthead text-4xl sm:text-5xl font-bold text-[var(--accent-text)] group-hover:text-[var(--text-primary)] transition-colors tabular-nums leading-tight">
                                              {core}
                                            </span>
                                            <span className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-muted)]">
                                              Type {core} · {CENTER_FOR_CORE[core]} group
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-2 shrink-0 pb-1">
                                            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                                              {items.length}
                                              {visibleEntries.length > CATALOG_PAGE_SIZE
                                                ? ` of ${totalItems} profiles`
                                                : ` ${items.length === 1 ? 'profile' : 'profiles'}`}
                                            </span>
                                            {isCollapsed ? (
                                              <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors" />
                                            ) : (
                                              <ChevronDown className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors" />
                                            )}
                                          </div>
                                        </button>

                                        {!isCollapsed &&
                                          (splitByWing ? (
                                            <div className="space-y-7">
                                              {wingGroups.map((wingGroup) => (
                                                <div key={wingGroup.wing || 'none'}>
                                                  <div className="mb-3 pb-1.5 border-b border-[var(--border-strong)]/60 flex items-baseline justify-between gap-3">
                                                    <span className="font-mono text-xs uppercase tracking-[0.16em] font-medium text-[var(--text-primary)] tabular-nums">
                                                      Type pattern · {wingGroup.label}
                                                    </span>
                                                    <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                                      {wingGroup.items.length}
                                                      {visibleEntries.length > CATALOG_PAGE_SIZE &&
                                                        ` of ${wingGroup.totalCount}`}
                                                    </span>
                                                  </div>
                                                  {layoutMode === 'grid' ? (
                                                    <div className={catalogCardGridClass}>
                                                      {wingGroup.items.map((entry) => (
                                                        <EntryCard
                                                          key={entry.id}
                                                          entry={entry}
                                                          canEdit={canEdit}
                                                          allowCardDownload={siteSettings.allowPublicCardDownload}
                                                          exporting={exportingCardId === entry.id}
                                                          mediaAspectClass={catalogCardAspectClass}
                                                          density={catalogCardDensity}
                                                          onOpen={openDetail}
                                                          onAnalyzeInTool={handleAnalyzeInTool}
                                                          onExportCard={(target) => void handleExportCard(target)}
                                                          onEdit={openEditForm}
                                                          onToggleArchive={(target) => void handleToggleArchive(target)}
                                                          onDelete={setDeleteTarget}
                                                        />
                                                      ))}
                                                    </div>
                                                  ) : (
                                                    <EntryTableView
                                                      entries={wingGroup.items}
                                                      canEdit={canEdit}
                                                      allowCardDownload={siteSettings.allowPublicCardDownload}
                                                      selectedIds={selectedIds}
                                                      exportingCardId={exportingCardId}
                                                      onToggleSelect={toggleSelect}
                                                      onToggleSelectMany={toggleSelectMany}
                                                      onOpen={openDetail}
                                                      onAnalyzeInTool={handleAnalyzeInTool}
                                                      onExportCard={(target) => void handleExportCard(target)}
                                                      onEdit={openEditForm}
                                                      onToggleArchive={(target) => void handleToggleArchive(target)}
                                                      onDelete={setDeleteTarget}
                                                    />
                                                  )}
                                                </div>
                                              ))}
                                            </div>
                                          ) : (
                                            <div>
                                              {layoutMode === 'grid' ? (
                                                <div className={catalogCardGridClass}>
                                                  {items.map((entry) => (
                                                    <EntryCard
                                                      key={entry.id}
                                                      entry={entry}
                                                      canEdit={canEdit}
                                                      allowCardDownload={siteSettings.allowPublicCardDownload}
                                                      exporting={exportingCardId === entry.id}
                                                      mediaAspectClass={catalogCardAspectClass}
                                                      density={catalogCardDensity}
                                                      onOpen={openDetail}
                                                      onAnalyzeInTool={handleAnalyzeInTool}
                                                      onExportCard={(target) => void handleExportCard(target)}
                                                      onEdit={openEditForm}
                                                      onToggleArchive={(target) => void handleToggleArchive(target)}
                                                      onDelete={setDeleteTarget}
                                                    />
                                                  ))}
                                                </div>
                                              ) : (
                                                <EntryTableView
                                                  entries={items}
                                                  canEdit={canEdit}
                                                  allowCardDownload={siteSettings.allowPublicCardDownload}
                                                  selectedIds={selectedIds}
                                                  exportingCardId={exportingCardId}
                                                  onToggleSelect={toggleSelect}
                                                  onToggleSelectMany={toggleSelectMany}
                                                  onOpen={openDetail}
                                                  onAnalyzeInTool={handleAnalyzeInTool}
                                                  onExportCard={(target) => void handleExportCard(target)}
                                                  onEdit={openEditForm}
                                                  onToggleArchive={(target) => void handleToggleArchive(target)}
                                                  onDelete={setDeleteTarget}
                                                />
                                              )}
                                            </div>
                                          ))}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : layoutMode === 'grid' ? (
                                <div className={catalogCardGridClass}>
                                  {sec.pageSlice.map((entry) => (
                                    <EntryCard
                                      key={entry.id}
                                      entry={entry}
                                      canEdit={canEdit}
                                      allowCardDownload={siteSettings.allowPublicCardDownload}
                                      exporting={exportingCardId === entry.id}
                                      mediaAspectClass={catalogCardAspectClass}
                                      density={catalogCardDensity}
                                      onOpen={openDetail}
                                      onAnalyzeInTool={handleAnalyzeInTool}
                                      onExportCard={(target) => void handleExportCard(target)}
                                      onEdit={openEditForm}
                                      onToggleArchive={(target) => void handleToggleArchive(target)}
                                      onDelete={setDeleteTarget}
                                    />
                                  ))}
                                </div>
                              ) : (
                                <EntryTableView
                                  entries={sec.pageSlice}
                                  canEdit={canEdit}
                                  allowCardDownload={siteSettings.allowPublicCardDownload}
                                  selectedIds={selectedIds}
                                  exportingCardId={exportingCardId}
                                  onToggleSelect={toggleSelect}
                                  onToggleSelectMany={toggleSelectMany}
                                  onOpen={openDetail}
                                  onAnalyzeInTool={handleAnalyzeInTool}
                                  onExportCard={(target) => void handleExportCard(target)}
                                  onEdit={openEditForm}
                                  onToggleArchive={(target) => void handleToggleArchive(target)}
                                  onDelete={setDeleteTarget}
                                />
                              )}
                            </div>
                          )}
                        </section>
                      );
                    })}
                </div>
              )}
              {!entriesLoading && catalogPaginationControls}

              {!entriesLoading &&
                verificationFilter === 'verified' &&
                visibleEntries.length > 0 &&
                provisionalPoolEntries.length > 0 && (
                  <div className="border border-[var(--border-line)] bg-[var(--bg-section)]/45 px-4 py-3 grid grid-cols-1 md:grid-cols-2 items-center gap-3 min-w-0">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                        Not confirmed ·{' '}
                        <span className="tabular-nums text-[var(--text-primary)]">
                          {provisionalPoolEntries.length}
                        </span>{' '}
                        {provisionalPoolEntries.length === 1 ? 'profile' : 'profiles'}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {VERIFICATION_STATUS_META.provisional.label} —{' '}
                        {VERIFICATION_STATUS_META.provisional.sublabel}.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center md:justify-end gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => setVerificationFilter('provisional')}
                        className="px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Show profiles not yet confirmed ({provisionalPoolEntries.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setVerificationFilter('all')}
                        className="px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Show All ({filteredUnscopedEntries.length})
                      </button>
                    </div>
                  </div>
                )}
            </div>
              </>
            )}
          </section>
        )}
        </Suspense>
      </main>

      <footer className="border-t border-[var(--border-line)] bg-[var(--bg-bar)]/50">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-4 space-y-3">
          <nav
            aria-label="Archive Index"
            className="flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-1.5 pb-3 border-b border-[var(--border-line)]/70 font-mono text-[10.5px] uppercase tracking-[0.13em] text-[var(--text-muted)]"
          >
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3.5 gap-y-1">
              {[
                { href: '/', label: siteSettings.pageLabels.lineage, view: 'lineage' as ActiveNav, tab: null as LibraryTabId | null },
                { href: '/library', label: siteSettings.pageLabels.library, view: 'library' as ActiveNav, tab: null as LibraryTabId | null },
                { href: '/trifix', label: '27 Type Patterns', view: 'library' as ActiveNav, tab: 'tritypes' as LibraryTabId },
                ...(user && canEdit
                  ? [{ href: '/tool', label: siteSettings.pageLabels.typing, view: 'typing' as ActiveNav, tab: null as LibraryTabId | null }]
                  : []),
                { href: '/catalog', label: siteSettings.pageLabels.catalog, view: 'catalog' as ActiveNav, tab: null as LibraryTabId | null },
                { href: '/about', label: siteSettings.pageLabels.about, view: 'about' as ActiveNav, tab: null as LibraryTabId | null },
                { href: '/get-featured', label: 'Get Featured', view: 'featured' as ActiveNav, tab: null as LibraryTabId | null },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    closeDetail();
                    if (link.view === 'catalog') setCatalogSection('all');
                    setLibraryTab(link.tab);
                    setLibraryTypeCode(null);
                    setLibraryInstinctId(null);
                    setLibraryAuthorSlug(null);
                    setLibraryTrifixCode(null);
                    setActiveView(link.view);
                  }}
                  className="hover:text-[var(--accent-text)] transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <span aria-hidden="true" className="text-[var(--border-strong)] px-1">|</span>
              <a
                href="/entertainment"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  closeDetail();
                  setEntertainmentSubTab('browse');
                  setActiveView('entertainment');
                }}
                className="italic hover:text-[var(--accent-text)] transition-colors"
              >
                For Entertainment
              </a>
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-2 gap-y-1">
              <span>Types:</span>
              {CORE_TYPES.map((t) => (
                <a
                  key={t}
                  href={`/types/${t}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    closeDetail();
                    setLibraryTab('core-types');
                    setLibraryTypeCode(t);
                    setLibraryInstinctId(null);
                    setLibraryAuthorSlug(null);
                    setLibraryTrifixCode(null);
                    setActiveView('library');
                  }}
                  className="hover:text-[var(--accent-text)] transition-colors tabular-nums"
                >
                  {t}
                </a>
              ))}
              <span aria-hidden="true">·</span>
              {(['sp', 'so', 'sx'] as const).map((inst) => (
                <a
                  key={inst}
                  href={`/instincts/${inst}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    closeDetail();
                    setLibraryTab('instincts');
                    setLibraryInstinctId(inst);
                    setLibraryTypeCode(null);
                    setLibraryAuthorSlug(null);
                    setLibraryTrifixCode(null);
                    setActiveView('library');
                  }}
                  className="hover:text-[var(--accent-text)] transition-colors"
                >
                  {inst}
                </a>
              ))}
            </div>
          </nav>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Follow the Compendium
            </span>
            <div className="flex items-center gap-4">
              <a
                href="https://www.youtube.com/@enneagramcompendium"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Enneagram Movement Compendium on YouTube"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors"
              >
                <Youtube className="w-4 h-4" aria-hidden="true" />
                YouTube
              </a>
              <a
                href="https://www.instagram.com/enneagramcompendium/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Enneagram Movement Compendium on Instagram"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors"
              >
                <Instagram className="w-4 h-4" aria-hidden="true" />
                Instagram
              </a>
              <a
                href="https://discord.gg/UP9HGaCpDG"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Enneagram Movement Compendium on Discord"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors"
              >
                <DiscordIcon className="w-4 h-4 fill-current" aria-hidden="true" />
                Discord
              </a>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-line)]/70 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[10.5px] tracking-[0.06em] text-[var(--text-muted)]">
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} {siteSettings.siteTitle || 'The Enneagram Movement Compendium'}. All rights reserved.
            </p>
            <button
              type="button"
              onClick={() => setCopyrightOpen(true)}
              className="uppercase tracking-[0.12em] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:underline transition-colors cursor-pointer"
            >
              Copyright &amp; Terms
            </button>
          </div>
        </div>
      </footer>

      {detailEntry && (
        <EntryDetailModal
          entry={detailEntry}
          canEdit={canEdit}
          currentUserUid={user?.uid ?? null}
          isOwner={Boolean(user && isOwner)}
          allowCardDownload={siteSettings.allowPublicCardDownload}
          exporting={exportingCardId === detailEntry.id}
          onClose={closeDetail}
          onCompare={(target) => {
            if (target.category === 'Fictional Characters') {
              if (!entCompareLeftId || entCompareLeftId === target.id) {
                setEntCompareLeftId(target.id);
              } else {
                setEntCompareRightId(target.id);
              }
              closeDetail();
              setEntertainmentSubTab('compare');
              setActiveView('entertainment');
              return;
            }
            if (!compareLeftId || compareLeftId === target.id) {
              setCompareLeftId(target.id);
            } else {
              setCompareRightId(target.id);
            }
            closeDetail();
            setCatalogSection('compare');
            setActiveView('catalog');
          }}
          onAnalyzeInTool={handleAnalyzeInTool}
          onExportCard={(target) => void handleExportCard(target)}
          onEdit={openEditForm}
          onToggleArchive={(target) => void handleToggleArchive(target)}
          onToggleVerification={
            canEdit ? (target) => handleToggleVerificationStatus(target) : undefined
          }
          onSetEntryVideoVisibility={canEdit ? handleSetEntryVideoVisibility : undefined}
          onSetVideoNoteVisibility={canEdit ? handleSetVideoNoteVisibility : undefined}
          onDelete={setDeleteTarget}
          onDeleteVideoNote={canEdit ? handleDeleteVideoNote : undefined}
        />
      )}

      {submissionOpen && (
        <SubmissionModal
          prefill={submissionPrefill}
          submissionsOpen={siteSettings.submissionsOpen}
          requireAuth={siteSettings.requireAuthForSubmissions}
          isSignedIn={Boolean(user)}
          allowImageUploads={siteSettings.allowPublicImageUploads}
          onSignIn={() => void handleSignIn()}
          onClose={() => {
            setSubmissionOpen(false);
            setSubmissionPrefill(null);
          }}
        />
      )}

      {formOpen && (
        <EntryFormModal
          initialEntry={editingEntry}
          prefill={formPrefill}
          defaultVisibility="draft"
          titleOverride={publishingFromTypingNextId ? 'Type & Publish' : undefined}
          submitLabelOverride={publishingFromTypingNextId ? 'Publish Entry' : undefined}
          saving={savingEntry}
          serverError={formServerError}
          onClose={() => {
            setFormOpen(false);
            setEditingEntry(null);
            setFormPrefill(null);
            setPublishingFromTypingNextId(null);
          }}
          onSubmit={handleSaveEntry}
        />
      )}

      {typingNextModalOpen && (
        <TypingNextModal
          initialItem={editingTypingNext}
          saving={typingNextSaving}
          serverError={typingNextServerError}
          onClose={() => {
            setTypingNextModalOpen(false);
            setEditingTypingNext(null);
          }}
          onSubmit={handleSaveTypingNext}
        />
      )}

      {deleteTypingNextTarget && (
        <ConfirmDialog
          title={`Remove "${deleteTypingNextTarget.name}" from Typing Next?`}
          description="This removes them from the upcoming broadcast list."
          confirmLabel="Remove"
          busy={deletingTypingNext}
          onCancel={() => setDeleteTypingNextTarget(null)}
          onConfirm={() => void handleConfirmDeleteTypingNext()}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete "${deleteTarget.name}"?`}
          description="This permanently removes the entry."
          confirmLabel="Delete"
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}

      {batchDeleteOpen && (
        <ConfirmDialog
          title={`Delete ${selectedEntries.length} ${selectedEntries.length === 1 ? 'profile' : 'profiles'}?`}
          description="This permanently removes the selected profiles."
          confirmLabel="Delete all"
          busy={batchBusy}
          onCancel={() => setBatchDeleteOpen(false)}
          onConfirm={() => void handleConfirmBatchDelete()}
        />
      )}

      {sectionModalOpen && (
        <SectionFormModal
          initialSection={editingSection}
          saving={savingSection}
          serverError={sectionServerError}
          onClose={() => {
            setSectionModalOpen(false);
            setEditingSection(null);
            setSectionServerError(null);
          }}
          onSubmit={handleSaveSection}
        />
      )}

      {deleteSectionTarget && (
        <ConfirmDialog
          title={`Delete section "${deleteSectionTarget.title}"?`}
          description="This permanently removes the section and all posts published inside it."
          confirmLabel="Delete section"
          busy={deletingSection}
          onCancel={() => setDeleteSectionTarget(null)}
          onConfirm={() => void handleConfirmDeleteSection()}
        />
      )}
      {shortcutsOpen && (
        <KeyboardShortcutsModal
          isEditor={canEdit}
          isOwner={Boolean(user && roleChecked && isOwner)}
          theme={theme}
          onClose={() => setShortcutsOpen(false)}
        />
      )}
      {sitewideSearchOpen && (
        <SitewideSearchModal
          entries={entries}
          isOpen={sitewideSearchOpen}
          onClose={() => setSitewideSearchOpen(false)}
          onOpenEntry={(entry) => {
            setDetailEntry(entry);
          }}
          onNavigateView={(view) => {
            if (view === 'catalog') setCatalogSection('all');
            setActiveView(view);
          }}
        />
      )}
      {copyrightOpen && (
        <CopyrightModal
          siteTitle={siteSettings.siteTitle || 'The Enneagram Movement Compendium'}
          onClose={() => setCopyrightOpen(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EnneagramApp />
    </ErrorBoundary>
  );
}
