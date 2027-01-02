import {
  AlertTriangle,
  Archive,
  Check,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  Film,
  HardDrive,
  History,
  Inbox,
  LayoutGrid,
  Mail,
  Newspaper,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ScrollText,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  User as UserIcon,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { exportEntriesAsCsv, exportEntriesAsJson } from '../lib/export';
import {
  DEFAULT_FONT_PAIRING_ID,
  FONT_PAIRINGS,
  FONT_PAIRING_MAP,
  clearPreviewFontPairing,
  loadPublicationFontPairing,
  preloadPreviewFontPairing,
  savePublicationFontPairing,
  usePublicationFontPairing,
  type FontPairingId,
} from '../lib/fontPairings';
import { findTritypeProfile } from '../lib/tritypes';
import {
  addAdminInvite,
  fetchAdminDirectory,
  fetchAdminOverview,
  grantAdmin,
  importEntriesBackup,
  pruneUnusedImages,
  removeAdminInvite,
  revokeAdmin,
  updateSiteSettings,
} from '../lib/firebase';
import {
  DEFAULT_SITE_SETTINGS,
  EMAIL_REGEX,
  FIELD_LIMITS,
  OWNER_EMAIL,
  getSafeImageSrc,
  sanitizeSiteSettingsInput,
  validateSiteSettingsInput,
  type SiteSettingsValidationErrors,
} from '../lib/validation';
import type {
  ActiveNav,
  AdminGrant,
  AdminInvite,
  AdminOverviewStats,
  CustomSection,
  DeskTab,
  EnneagramEntry,
  EnneagramEntryInput,
  EntryVisibility,
  LayoutMode,
  SiteSettings,
  SiteSettingsInput,
  SortMode,
  UserProfile,
} from '../types/enneagram';
import { AdminVideoWorkspacesPanel } from './AdminVideoWorkspacesPanel';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialPageHeader } from './EditorialHeader';
import { HistoricalLineageView } from './HistoricalLineageView';
import { IconsManagerPanel } from './IconsManagerPanel';

type AdminTab =
  | 'editorial'
  | 'catalog'
  | 'moderation'
  | 'workspaces'
  | 'icons'
  | 'lineage'
  | 'team'
  | 'maintenance';
type UserRoleFilter = 'all' | 'admins' | 'invited' | 'members';

interface AdminManagementViewProps {
  settings: SiteSettings;
  entries: EnneagramEntry[];
  customSections?: CustomSection[];
  currentUserUid?: string | null;
  currentUserName?: string | null;
  currentUserPhotoUrl?: string | null;
  onEditSection: (section: CustomSection) => void;
  onToggleSectionHidden?: (section: CustomSection) => Promise<void>;
  onSettingsSaved: (nextSettings: SiteSettings) => void;
  onNavigateView: (view: ActiveNav) => void;
  onOpenDeskTab?: (tab: DeskTab) => void;
  onDeleteVideoNote?: (entryId: string, noteId: string) => Promise<void>;
  onOpenEntry?: (entry: EnneagramEntry) => void;
  onAnalyzeInTool?: (entry: EnneagramEntry, noteId?: string | null) => void;
  onCreateProfileForAdmin?: (
    input: EnneagramEntryInput,
    assignedAdminUid: string,
  ) => Promise<void>;
  onSetEntryVisibility?: (entry: EnneagramEntry, next: EntryVisibility) => Promise<void>;
  onUpdateEntry?: (id: string, input: EnneagramEntryInput) => Promise<void>;
}

function toSettingsDraft(settings: SiteSettings): SiteSettingsInput {
  return {
    siteTitle: settings.siteTitle,
    pageLabels: { ...settings.pageLabels },
    editionLabel: settings.editionLabel,
    editionBanner: settings.editionBanner,
    announcementEnabled: settings.announcementEnabled,
    announcementText: settings.announcementText,
    defaultSort: settings.defaultSort,
    defaultLayout: settings.defaultLayout,
    defaultGroupByCore: settings.defaultGroupByCore,
    defaultVisibility: settings.defaultVisibility,
    showFeaturedSpotlight: settings.showFeaturedSpotlight,
    featuredEntryId: settings.featuredEntryId,
    showTypingNext: settings.showTypingNext,
    allowPublicCardDownload: settings.allowPublicCardDownload,
    submissionsOpen: settings.submissionsOpen,
    requireAuthForSubmissions: settings.requireAuthForSubmissions,
    allowPublicImageUploads: settings.allowPublicImageUploads,
    aboutAlignment: settings.aboutAlignment,
    aboutTitle: settings.aboutTitle,
    aboutSubtitle: settings.aboutSubtitle,
    aboutContent: settings.aboutContent,
    hiddenPages: [...(settings.hiddenPages ?? [])],
  };
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '-';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '-';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(ts));
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function areSettingsEqual(a: SiteSettingsInput, b: SiteSettingsInput): boolean {
  return (
    a.siteTitle === b.siteTitle &&
    JSON.stringify(a.pageLabels) === JSON.stringify(b.pageLabels) &&
    a.editionLabel === b.editionLabel &&
    a.editionBanner === b.editionBanner &&
    a.announcementEnabled === b.announcementEnabled &&
    a.announcementText === b.announcementText &&
    a.defaultSort === b.defaultSort &&
    a.defaultLayout === b.defaultLayout &&
    a.defaultGroupByCore === b.defaultGroupByCore &&
    a.defaultVisibility === b.defaultVisibility &&
    a.showFeaturedSpotlight === b.showFeaturedSpotlight &&
    a.featuredEntryId === b.featuredEntryId &&
    a.showTypingNext === b.showTypingNext &&
    a.allowPublicCardDownload === b.allowPublicCardDownload &&
    a.submissionsOpen === b.submissionsOpen &&
    a.requireAuthForSubmissions === b.requireAuthForSubmissions &&
    a.allowPublicImageUploads === b.allowPublicImageUploads &&
    a.aboutAlignment === b.aboutAlignment &&
    a.aboutTitle === b.aboutTitle &&
    a.aboutSubtitle === b.aboutSubtitle &&
    a.aboutContent === b.aboutContent &&
    JSON.stringify(a.hiddenPages) === JSON.stringify(b.hiddenPages)
  );
}

interface SettingToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  badge?: string;
}

function SettingToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
  badge,
}: SettingToggleRowProps) {
  return (
    <div className="py-4 px-5 flex items-start justify-between gap-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={id}
            className="text-sm font-medium text-[var(--text-primary)] cursor-pointer"
          >
            {label}
          </label>
          {badge && (
            <span className="px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-bar)] text-[var(--text-muted)]">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed max-w-2xl">
          {description}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`shrink-0 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
          checked
            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
            : 'bg-[var(--bg-input)] text-[var(--text-muted)] border-[var(--border-line)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
        }`}
      >
        {checked ? 'Enabled' : 'Disabled'}
      </button>
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors';

export function AdminManagementView({
  settings,
  entries,
  customSections = [],
  currentUserUid = null,
  currentUserName = null,
  currentUserPhotoUrl = null,
  onEditSection,
  onToggleSectionHidden,
  onSettingsSaved,
  onNavigateView,
  onOpenDeskTab,
  onDeleteVideoNote,
  onOpenEntry,
  onAnalyzeInTool,
  onCreateProfileForAdmin,
  onSetEntryVisibility,
  onUpdateEntry,
}: AdminManagementViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('editorial');

  // Settings form state
  const savedFontPairing = usePublicationFontPairing();
  const [fontPairingDraft, setFontPairingDraft] = useState<FontPairingId>(() =>
    loadPublicationFontPairing(),
  );
  const [previewFontRev, setPreviewFontRev] = useState(0);
  const [draft, setDraft] = useState<SiteSettingsInput>(() => toSettingsDraft(settings));
  const [fieldErrors, setFieldErrors] = useState<SiteSettingsValidationErrors>({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Team & roles state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [admins, setAdmins] = useState<AdminGrant[]>([]);
  const [invites, setInvites] = useState<AdminInvite[]>([]);
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>('all');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<AdminGrant | null>(null);
  const [removeInviteTarget, setRemoveInviteTarget] = useState<AdminInvite | null>(null);

  // Maintenance state
  const [pruneConfirmOpen, setPruneConfirmOpen] = useState(false);
  const [pruning, setPruning] = useState(false);
  const [pruneResult, setPruneResult] = useState<string | null>(null);
  const [importingBackup, setImportingBackup] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(toSettingsDraft(settings));
  }, [settings]);

  useEffect(() => {
    setFontPairingDraft(savedFontPairing);
  }, [savedFontPairing]);

  useEffect(() => {
    if (fontPairingDraft === savedFontPairing) {
      clearPreviewFontPairing();
      return;
    }
    let cancelled = false;
    void preloadPreviewFontPairing(fontPairingDraft).then(() => {
      if (!cancelled) setPreviewFontRev((r) => r + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [fontPairingDraft, savedFontPairing]);

  useEffect(() => {
    return () => {
      clearPreviewFontPairing();
    };
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [directory, stats] = await Promise.all([
        fetchAdminDirectory(),
        fetchAdminOverview(),
      ]);
      setUsers(directory.users);
      setAdmins(directory.admins);
      setInvites(directory.invites);
      setOverview(stats);
    } catch {
      setError('Failed to load admin directory and system metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const savedDraft = useMemo(() => toSettingsDraft(settings), [settings]);
  const isDirty = useMemo(
    () => !areSettingsEqual(draft, savedDraft) || fontPairingDraft !== savedFontPairing,
    [draft, savedDraft, fontPairingDraft, savedFontPairing],
  );

  const adminUidSet = useMemo(() => new Set(admins.map((a) => a.uid)), [admins]);
  const invitedEmailSet = useMemo(
    () => new Set(invites.map((i) => i.email.toLowerCase())),
    [invites],
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (u.email.toLowerCase() === OWNER_EMAIL.toLowerCase()) return false;
      const isAssigned = adminUidSet.has(u.uid);
      const isPreApproved = invitedEmailSet.has(u.email.toLowerCase());
      if (roleFilter === 'admins' && !isAssigned) return false;
      if (roleFilter === 'invited' && (isAssigned || !isPreApproved)) return false;
      if (roleFilter === 'members' && (isAssigned || isPreApproved)) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter, adminUidSet, invitedEmailSet]);

  async function handleSaveSettings(e?: FormEvent) {
    e?.preventDefault();
    setSaveNotice(null);
    setSettingsError(null);

    const validation = validateSiteSettingsInput(draft);
    setFieldErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSavingSettings(true);
    try {
      const clean = sanitizeSiteSettingsInput(draft);
      const updated = await updateSiteSettings(clean);
      const savedPairing = savePublicationFontPairing(fontPairingDraft);
      clearPreviewFontPairing();
      onSettingsSaved(updated);
      setDraft(toSettingsDraft(updated));
      setFontPairingDraft(savedPairing);
      setSaveNotice('Settings and typography saved and applied live.');
    } catch (err) {
      setSettingsError(
        err instanceof Error ? err.message : 'Could not save settings. Please try again.',
      );
    } finally {
      setSavingSettings(false);
    }
  }

  function handleRestoreDefaults() {
    setFieldErrors({});
    setSaveNotice(null);
    setSettingsError(null);
    setDraft(toSettingsDraft(DEFAULT_SITE_SETTINGS));
    setFontPairingDraft(DEFAULT_FONT_PAIRING_ID);
  }

  async function handleAddInvite(e: FormEvent) {
    e.preventDefault();
    const normalized = inviteEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalized)) {
      setInviteError('Enter a valid email address.');
      return;
    }
    if (normalized === OWNER_EMAIL.toLowerCase()) {
      setInviteError('This email is already the owner.');
      return;
    }
    if (invitedEmailSet.has(normalized)) {
      setInviteError('This email is already pre-approved.');
      return;
    }

    setInviting(true);
    setInviteError(null);
    setError(null);
    try {
      await addAdminInvite(normalized);
      setInviteEmail('');
      await loadAdminData();
    } catch {
      setInviteError('Could not pre-approve email.');
    } finally {
      setInviting(false);
    }
  }

  async function handleConfirmRemoveInvite() {
    if (!removeInviteTarget) return;
    setBusyId(removeInviteTarget.emailHash);
    setError(null);
    try {
      await removeAdminInvite(removeInviteTarget.emailHash);
      setInvites((prev) =>
        prev.filter((i) => i.emailHash !== removeInviteTarget.emailHash),
      );
      setRemoveInviteTarget(null);
      const stats = await fetchAdminOverview();
      setOverview(stats);
    } catch {
      setError('Failed to remove pre-approved email.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleGrant(user: UserProfile) {
    setBusyId(user.uid);
    setError(null);
    try {
      await grantAdmin(user.uid);
      await loadAdminData();
    } catch {
      setError('Failed to grant admin access.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmRevoke() {
    if (!revokeTarget) return;
    setBusyId(revokeTarget.uid);
    setError(null);
    try {
      await revokeAdmin(revokeTarget.uid);
      setAdmins((prev) => prev.filter((a) => a.uid !== revokeTarget.uid));
      setRevokeTarget(null);
      const stats = await fetchAdminOverview();
      setOverview(stats);
    } catch {
      setError('Failed to revoke admin access.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmPruneImages() {
    setPruning(true);
    setPruneResult(null);
    setError(null);
    try {
      const res = await pruneUnusedImages();
      setPruneConfirmOpen(false);
      setPruneResult(
        res.deletedCount === 0
          ? 'No orphaned portrait uploads found.'
          : `Removed ${res.deletedCount} unused ${
              res.deletedCount === 1 ? 'image' : 'images'
            } (${formatBytes(res.reclaimedBytes)} reclaimed).`,
      );
      const stats = await fetchAdminOverview();
      setOverview(stats);
    } catch {
      setPruneConfirmOpen(false);
      setError('Could not prune unused images.');
    } finally {
      setPruning(false);
    }
  }

  async function handleImportJsonFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingBackup(true);
    setImportResult(null);
    setError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed &&
            typeof parsed === 'object' &&
            Array.isArray((parsed as { entries?: unknown }).entries)
          ? (parsed as { entries: Array<Record<string, unknown>> }).entries
          : null;
      if (!list || list.length === 0) {
        throw new Error('JSON must contain a non-empty entries array.');
      }
      const cleanedList = list.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const { tritypeMeta: _ignored, ...rest } = item;
        return rest;
      });
      const CHUNK_SIZE = 50;
      let totalImported = 0;
      for (let i = 0; i < cleanedList.length; i += CHUNK_SIZE) {
        const chunk = cleanedList.slice(i, i + CHUNK_SIZE);
        const res = await importEntriesBackup(chunk);
        totalImported += res.importedCount;
        setImportResult(`Importing ${totalImported} / ${cleanedList.length} profiles...`);
      }
      setImportResult(
        `Imported ${totalImported} profiles. Refresh the page to view them.`,
      );
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import JSON backup.');
    } finally {
      setImportingBackup(false);
    }
  }

  const editorialTabs: Array<{ id: AdminTab; label: string; icon: typeof Newspaper }> = [
    { id: 'editorial', label: 'Publication', icon: Newspaper },
    { id: 'catalog', label: 'Browse Page Settings', icon: LayoutGrid },
    { id: 'moderation', label: 'Submissions & Access', icon: SlidersHorizontal },
    { id: 'workspaces', label: 'Workspaces', icon: Film },
    { id: 'icons', label: 'Icons', icon: Sparkles },
    { id: 'lineage', label: 'History', icon: History },
  ];

  const systemTabs: Array<{ id: AdminTab; label: string; icon: typeof Newspaper }> = [
    { id: 'team', label: 'Team & Roles', icon: Users },
    { id: 'maintenance', label: 'System & Data', icon: HardDrive },
  ];

  const allTabs = [...editorialTabs, ...systemTabs];
  const isConfigTab =
    activeTab === 'editorial' || activeTab === 'catalog' || activeTab === 'moderation';

  function selectTab(id: AdminTab) {
    setActiveTab(id);
    setSaveNotice(null);
  }

  return (
    <section className="max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 sm:py-8">
      {/* Compact Header & Summary Strip */}
      <EditorialPageHeader
        kicker="Owner Desk · Control Ledger"
        title="Admin Settings"
        meta={
          <>
            <span className="tabular-nums">{admins.length + 1} admins</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{invites.length} invites</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {overview ? overview.entries.total : entries.length} profiles
            </span>
            {settings.updatedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>Updated {formatDateShort(settings.updatedAt)}</span>
              </>
            )}
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateView('typing-manager')}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Type Analysis
            </button>
            <button
              type="button"
              onClick={() => void loadAdminData()}
              disabled={loading}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      {/* Mobile / Split-Screen Section Selector (zero horizontal overflow) */}
      <div className="mt-5 lg:hidden border border-[var(--border-line)] bg-[var(--bg-surface)] p-2.5 space-y-2 min-w-0">
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] px-1">
          Settings Section
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {allTabs.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => selectTab(id)}
                className={`min-h-[40px] px-2.5 py-2 text-left text-xs font-mono uppercase tracking-wider border inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                    : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                  }`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Two-Column Split: Left Vertical Rail + Right Content Pane */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-6 items-start min-w-0">
        {/* Left Vertical Navigation Rail */}
        <aside
          aria-label="Admin settings sections"
          className="hidden lg:block sticky top-4 border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0"
        >
          <div className="px-4 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70">
            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--text-muted)]">
              Edition &amp; Content
            </span>
          </div>

          <nav className="p-2 space-y-1">
            {editorialTabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full px-3 py-2.5 text-left text-xs font-mono uppercase tracking-wider border inline-flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mx-3 border-t border-[var(--border-line)]" />

          <div className="px-4 pt-3 pb-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--text-muted)]">
              Administration
            </span>
          </div>

          <nav className="p-2 space-y-1">
            {systemTabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full px-3 py-2.5 text-left text-xs font-mono uppercase tracking-wider border inline-flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Content Pane */}
        <div className="min-w-0 space-y-5">
          {/* Feedback banners */}
          {error && (
            <div className="p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
              {error}
            </div>
          )}
          {settingsError && (
            <div className="p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
              {settingsError}
            </div>
          )}
          {saveNotice && (
            <div className="p-3 bg-[var(--accent-soft)] border border-[var(--accent-border)] text-sm text-[var(--text-primary)] flex items-center gap-2">
              <Check className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
              <span>{saveNotice}</span>
            </div>
          )}

          {/* Config Tabs with Anchored Save Bar */}
          {isConfigTab && (
            <form onSubmit={handleSaveSettings} className="space-y-5">
              {/* Anchored Top Action Bar */}
              <div className="sticky top-2 z-10 border border-[var(--border-line)] bg-[var(--bg-surface-elevated)] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                    {allTabs.find((t) => t.id === activeTab)?.label}
                  </span>
                  {isDirty && (
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                      · Unsaved changes
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestoreDefaults}
                    disabled={savingSettings}
                    className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Load defaults
                  </button>
                  <button
                    type="submit"
                    disabled={savingSettings || !isDirty}
                    className="h-9 inline-flex items-center gap-1.5 px-4 text-xs font-mono uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingSettings ? 'Saving...' : 'Save settings'}
                  </button>
                </div>
              </div>

              {activeTab === 'editorial' && (
                <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] divide-y divide-[var(--border-line)]">
                  <div className="px-5 py-4 bg-[var(--bg-bar)]/70">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                      Masthead &amp; Dateline Identity
                    </h2>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Controls the broadsheet nameplate and dateline strip displayed to all readers.
                    </p>
                  </div>

                  <div className="p-5 space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="setting-site-title"
                          className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]"
                        >
                          Publication Title *
                        </label>
                        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                          {draft.siteTitle.length}/{FIELD_LIMITS.siteTitleMax}
                        </span>
                      </div>
                      <input
                        id="setting-site-title"
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.siteTitleMax}
                        value={draft.siteTitle}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, siteTitle: e.target.value }));
                          if (fieldErrors.siteTitle) {
                            setFieldErrors((prev) => ({ ...prev, siteTitle: undefined }));
                          }
                        }}
                        className={`${inputCls} font-masthead text-lg`}
                      />
                      {fieldErrors.siteTitle && (
                        <p className="mt-1 text-xs text-[var(--danger-text)]">
                          {fieldErrors.siteTitle}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="setting-edition-label"
                            className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]"
                          >
                            Edition Tag (Left Dateline)
                          </label>
                          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                            {draft.editionLabel.length}/{FIELD_LIMITS.editionLabelMax}
                          </span>
                        </div>
                        <input
                          id="setting-edition-label"
                          type="text"
                          maxLength={FIELD_LIMITS.editionLabelMax}
                          value={draft.editionLabel}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, editionLabel: e.target.value }))
                          }
                          placeholder="Vol. I · Archival Edition"
                          className={`${inputCls} font-mono text-xs`}
                        />
                        {fieldErrors.editionLabel && (
                          <p className="mt-1 text-xs text-[var(--danger-text)]">
                            {fieldErrors.editionLabel}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="setting-edition-banner"
                            className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]"
                          >
                            Subtitle / Motto (Center Dateline)
                          </label>
                          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                            {draft.editionBanner.length}/{FIELD_LIMITS.editionBannerMax}
                          </span>
                        </div>
                        <input
                          id="setting-edition-banner"
                          type="text"
                          maxLength={FIELD_LIMITS.editionBannerMax}
                          value={draft.editionBanner}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, editionBanner: e.target.value }))
                          }
                          placeholder="Name, three-type pattern & instincts"
                          className={`${inputCls} font-mono text-xs`}
                        />
                        {fieldErrors.editionBanner && (
                          <p className="mt-1 text-xs text-[var(--danger-text)]">
                            {fieldErrors.editionBanner}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Broadsheet Typography Pairing & Live Preview */}
                  <div className="px-5 py-4 bg-[var(--bg-bar)]/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                          Broadsheet Typography Pairing
                        </h2>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          Select the editorial newspaper face pairing applied site-wide and inherited as the Format Studio default.
                        </p>
                      </div>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                        {FONT_PAIRING_MAP[fontPairingDraft].name}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-4" data-preview-font-rev={previewFontRev}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {FONT_PAIRINGS.map((pairing) => {
                        const selected = fontPairingDraft === pairing.id;
                        return (
                          <button
                            key={pairing.id}
                            type="button"
                            onClick={() => setFontPairingDraft(pairing.id)}
                            aria-pressed={selected}
                            className={`text-left p-3.5 border transition-colors cursor-pointer ${
                              selected
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                                : 'border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                style={{ fontFamily: pairing.displayCss }}
                                className="text-base font-semibold text-[var(--text-primary)] leading-tight"
                              >
                                {pairing.name}
                              </span>
                              {selected && (
                                <Check className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                              )}
                            </div>
                            <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)] leading-snug">
                              {pairing.displayLabel} + {pairing.bodyLabel}
                            </p>
                            <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                              {pairing.tagline}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Masthead & Lead Specimen Preview */}
                    {(() => {
                      const previewDef = FONT_PAIRING_MAP[fontPairingDraft];
                      return (
                        <div className="border border-[var(--border-strong)] bg-[var(--bg-bar)]/55 p-4 sm:p-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-line)]">
                            <span
                              style={{ fontFamily: previewDef.monoCss }}
                              className="text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]"
                            >
                              Live Masthead &amp; Lead Preview
                            </span>
                            <span
                              style={{ fontFamily: previewDef.monoCss }}
                              className="text-[11px] text-[var(--text-muted)]"
                            >
                              {previewDef.displayLabel} · {previewDef.bodyLabel} · {previewDef.monoLabel}
                            </span>
                          </div>

                          <div className="border-b-2 border-[var(--border-strong)] pb-3 space-y-1.5 text-center">
                            <div
                              style={{ fontFamily: previewDef.monoCss }}
                              className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]"
                            >
                              <span>{draft.editionLabel || 'Vol. I · Archival Edition'}</span>
                              <span>{draft.editionBanner || 'Name, three-type pattern & instincts'}</span>
                            </div>
                            <p
                              style={{ fontFamily: previewDef.displayCss }}
                              className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] leading-tight pt-1"
                            >
                              {draft.siteTitle.trim() || 'The Enneagram Movement Compendium'}
                            </p>
                          </div>

                          <div className="pt-1 grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4 items-start">
                            <div>
                              <span
                                style={{ fontFamily: previewDef.monoCss }}
                                className="text-[11px] uppercase tracking-wider text-[var(--accent-text)]"
                              >
                                Lead Dispatch · Point 4 Study
                              </span>
                              <h3
                                style={{ fontFamily: previewDef.displayCss }}
                                className="mt-1 text-xl font-semibold text-[var(--text-primary)] leading-snug"
                              >
                                Attention Fixes Before Behavior Speaks
                              </h3>
                            </div>
                            <p
                              style={{ fontFamily: previewDef.bodyCss }}
                              className="text-sm text-[var(--text-secondary)] leading-relaxed"
                            >
                              Every core structure preserves an inner line of defense while its restored virtue steadies perception across instincts and neighboring wings.
                            </p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="px-5 py-4 bg-[var(--bg-bar)]/70">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                      Front-Page Bulletin
                    </h2>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Optional editorial notice banner displayed above the main views.
                    </p>
                  </div>

                  <SettingToggleRow
                    id="setting-announcement-enabled"
                    label="Show Front-Page Notice"
                    description="Pin a high-visibility editorial dispatch across the top of the publication."
                    checked={draft.announcementEnabled}
                    onChange={(next) =>
                      setDraft((prev) => ({ ...prev, announcementEnabled: next }))
                    }
                  />

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="setting-announcement-text"
                        className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]"
                      >
                        Bulletin Copy
                      </label>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {draft.announcementText.length}/{FIELD_LIMITS.announcementTextMax}
                      </span>
                    </div>
                    <textarea
                      id="setting-announcement-text"
                      rows={2}
                      maxLength={FIELD_LIMITS.announcementTextMax}
                      value={draft.announcementText}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, announcementText: e.target.value }));
                        if (fieldErrors.announcementText) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            announcementText: undefined,
                          }));
                        }
                      }}
                      placeholder="e.g., New typing requests for film & literary figures are open this week."
                      className={`${inputCls} resize-y`}
                    />
                    {fieldErrors.announcementText && (
                      <p className="text-xs text-[var(--danger-text)]">
                        {fieldErrors.announcementText}
                      </p>
                    )}

                    {draft.announcementEnabled && draft.announcementText.trim() && (
                      <div className="mt-2 p-2.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-xs text-[var(--text-primary)] flex items-start gap-2">
                        <span className="font-mono text-[11px] uppercase tracking-widest px-1.5 py-0.5 bg-[var(--accent)] text-[var(--accent-fg)] shrink-0">
                          Notice
                        </span>
                        <span className="leading-snug min-w-0 break-words">
                          {draft.announcementText.trim()}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="px-5 py-4 bg-[var(--bg-bar)]/70">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                      Front-Page Featured Spotlight
                    </h2>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Feature a profile at the top of the Browse page.
                    </p>
                  </div>

                  <SettingToggleRow
                    id="setting-featured-spotlight"
                    label="Show Featured Lead Profile"
                    description="Show a featured profile above the browse filters when no search is active."
                    checked={draft.showFeaturedSpotlight}
                    onChange={(next) =>
                      setDraft((prev) => ({ ...prev, showFeaturedSpotlight: next }))
                    }
                  />

                  <div className="p-5 space-y-2">
                    <label
                      htmlFor="setting-featured-entry"
                      className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Featured Profile
                    </label>
                    <select
                      id="setting-featured-entry"
                      value={draft.featuredEntryId}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, featuredEntryId: e.target.value }))
                      }
                      disabled={!draft.showFeaturedSpotlight}
                      className={`${inputCls} disabled:opacity-50`}
                    >
                      <option value="">
                        Choose the most detailed or recently updated profile
                      </option>
                      {entries
                        .filter((item) => item.visibility === 'published')
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map((item) => {
                          const tritypeTitle = findTritypeProfile(item.trifix)?.title;
                          return (
                            <option key={item.id} value={item.id}>
                              {item.name} ({item.core}
                              {item.wing ? `w${item.wing}` : ''}
                              {item.trifix.trim() ? ` · ${item.trifix}` : ''}
                              {tritypeTitle ? ` · ${tritypeTitle}` : ''} · {item.instincts})
                            </option>
                          );
                        })}
                    </select>
                    <p className="text-xs text-[var(--text-muted)]">
                      Leave this option selected to feature the most detailed or recently updated profile.
                    </p>
                  </div>

                  {/* Page Visibility & Archive */}
                  <div className="p-5 space-y-4">
                    <div>
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                        Page Names &amp; Visibility
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Edit built-in page names shown in navigation and the footer. Save settings to apply changes.
                      </p>
                    </div>

                    <div className="border border-[var(--border-line)] divide-y divide-[var(--border-line)]">
                      {(
                        [
                          { id: 'catalog', defaultLabel: 'Catalog' },
                          { id: 'library', defaultLabel: 'Library' },
                          { id: 'typing', defaultLabel: 'Tool' },
                          { id: 'lineage', defaultLabel: 'History' },
                          { id: 'about', defaultLabel: 'About' },
                        ] as const
                      ).map((page) => {
                        const isHidden = (draft.hiddenPages ?? []).includes(page.id);
                        return (
                          <div
                            key={page.id}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 bg-[var(--bg-surface)]"
                          >
                            <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
                              <label htmlFor={`setting-page-name-${page.id}`} className="sr-only">
                                {page.defaultLabel} page name
                              </label>
                              <input
                                id={`setting-page-name-${page.id}`}
                                type="text"
                                required
                                maxLength={FIELD_LIMITS.pageLabelMax}
                                value={draft.pageLabels[page.id]}
                                onChange={(e) => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    pageLabels: {
                                      ...prev.pageLabels,
                                      [page.id]: e.target.value,
                                    },
                                  }));
                                  if (fieldErrors.pageLabels?.[page.id]) {
                                    setFieldErrors((prev) => ({
                                      ...prev,
                                      pageLabels: {
                                        ...prev.pageLabels,
                                        [page.id]: undefined,
                                      },
                                    }));
                                  }
                                }}
                                className={`${inputCls} max-w-[18rem] py-1.5`}
                              />
                              <span className="ml-2 text-[11px] font-mono text-[var(--text-muted)]">
                                Built-in page
                              </span>
                              {fieldErrors.pageLabels?.[page.id] && (
                                <p className="w-full text-xs text-[var(--danger-text)]">
                                  {fieldErrors.pageLabels[page.id]}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((prev) => {
                                  const current = prev.hiddenPages ?? [];
                                  const next = isHidden
                                    ? current.filter((p) => p !== page.id)
                                    : [...current, page.id];
                                  return { ...prev, hiddenPages: next };
                                })
                              }
                              className={`px-2.5 py-1 text-xs font-mono border transition-colors cursor-pointer ${
                                isHidden
                                  ? 'border-[var(--border-strong)] bg-[var(--bg-bar)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                  : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]'
                              }`}
                            >
                              {isHidden ? 'Hidden' : 'Visible'}
                            </button>
                          </div>
                        );
                      })}

                      {customSections.map((sec) => (
                        <div
                          key={sec.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 bg-[var(--bg-surface)]"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onNavigateView(`section:${sec.slug}`)}
                              className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer text-left"
                            >
                              {sec.title}
                            </button>
                            <span className="ml-2 text-[11px] font-mono text-[var(--text-muted)]">
                              Custom page · {sec.postCount} {sec.postCount === 1 ? 'post' : 'posts'}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onEditSection(sec)}
                              className="px-2.5 py-1 text-xs font-mono border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                            >
                              Edit details
                            </button>
                            {onToggleSectionHidden && (
                              <button
                                type="button"
                                onClick={() => void onToggleSectionHidden(sec)}
                                className={`px-2.5 py-1 text-xs font-mono border transition-colors cursor-pointer ${
                                  sec.hidden
                                    ? 'border-[var(--border-strong)] bg-[var(--bg-bar)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                    : 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]'
                                }`}
                              >
                                {sec.hidden ? 'Archived' : 'Visible'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'catalog' && (
                <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] divide-y divide-[var(--border-line)]">
                  <div className="px-5 py-4 bg-[var(--bg-bar)]/70">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                      Default Browse Page
                    </h2>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Choose how profiles are sorted and displayed to visitors.
                    </p>
                  </div>

                  <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="setting-default-sort"
                        className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
                      >
                        Default Sort Order
                      </label>
                      <select
                        id="setting-default-sort"
                        value={draft.defaultSort}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            defaultSort: e.target.value as SortMode,
                          }))
                        }
                        className={inputCls}
                      >
                        <option value="type">Type, wing &amp; pattern order</option>
                        <option value="instinct">Instinct order</option>
                        <option value="name">Alphabetical (Name)</option>
                        <option value="newest">Recently updated</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="setting-default-layout"
                        className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
                      >
                        Default Browse Layout
                      </label>
                      <select
                        id="setting-default-layout"
                        value={draft.defaultLayout}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            defaultLayout: e.target.value as LayoutMode,
                          }))
                        }
                        className={inputCls}
                      >
                        <option value="grid">Broadsheet Grid</option>
                        <option value="table">Ledger Table</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="setting-default-visibility"
                        className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
                      >
                        Default Status for New Profiles
                      </label>
                      <select
                        id="setting-default-visibility"
                        value={draft.defaultVisibility}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            defaultVisibility: e.target.value as EntryVisibility,
                          }))
                        }
                        className={inputCls}
                      >
                        <option value="published">Published (Live immediately)</option>
                        <option value="draft">Draft (Hold in Drafts)</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                  </div>

                  <SettingToggleRow
                    id="setting-group-by-core"
                    label="Group Profiles by Type & Wing"
                    description="Organize profiles by type and wing when the Browse page first opens."
                    checked={draft.defaultGroupByCore}
                    onChange={(next) =>
                      setDraft((prev) => ({ ...prev, defaultGroupByCore: next }))
                    }
                  />

                  <SettingToggleRow
                    id="setting-show-typing-next"
                    label="Show Upcoming Profiles"
                    description="Show the upcoming profile banner on the Browse page."
                    checked={draft.showTypingNext}
                    onChange={(next) =>
                      setDraft((prev) => ({ ...prev, showTypingNext: next }))
                    }
                  />

                  <SettingToggleRow
                    id="setting-card-download"
                    label="Public PNG Card Downloads"
                    description="Let visitors download profile cards. Editors can always download them."
                    checked={draft.allowPublicCardDownload}
                    onChange={(next) =>
                      setDraft((prev) => ({ ...prev, allowPublicCardDownload: next }))
                    }
                  />
                </div>
              )}

              {activeTab === 'moderation' && (
                <div className="space-y-6">
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] divide-y divide-[var(--border-line)]">
                    <div className="px-5 py-4 bg-[var(--bg-bar)]/70">
                      <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                        Community Submissions &amp; Upload Policies
                      </h2>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Enforced directly on the server API as well as in the interface.
                      </p>
                    </div>

                    <SettingToggleRow
                      id="setting-submissions-open"
                      label="Accept Community Typing Requests"
                      description="When disabled, the public Request Typing flow is paused and new non-editor submissions are rejected at the API."
                      badge="Server Enforced"
                      checked={draft.submissionsOpen}
                      onChange={(next) =>
                        setDraft((prev) => ({ ...prev, submissionsOpen: next }))
                      }
                    />

                    <SettingToggleRow
                      id="setting-require-auth-submissions"
                      label="Require Google Sign-In for Typing Requests"
                      description="Visitors must sign in with a verified Google account before submitting a new typing request."
                      badge="Server Enforced"
                      checked={draft.requireAuthForSubmissions}
                      onChange={(next) =>
                        setDraft((prev) => ({ ...prev, requireAuthForSubmissions: next }))
                      }
                    />

                    <SettingToggleRow
                      id="setting-public-uploads"
                      label="Allow Anonymous Portrait Uploads"
                      description="When disabled, anonymous visitors can still paste a public image URL in typing requests, while direct file uploads require signing in."
                      badge="Server Enforced"
                      checked={draft.allowPublicImageUploads}
                      onChange={(next) =>
                        setDraft((prev) => ({ ...prev, allowPublicImageUploads: next }))
                      }
                    />
                  </div>

                  {/* Editorial workflow shortcuts */}
                  <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-5">
                    <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                      Drafts &amp; Suggestions
                    </h3>
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDeskTab ? onOpenDeskTab('submissions') : onNavigateView('desk')
                        }
                        className="p-3.5 text-left border border-[var(--border-line)] bg-[var(--bg-bar)]/40 hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Writing
                          </span>
                          <ScrollText className="w-4 h-4 text-[var(--accent-text)]" />
                        </div>
                        <p className="mt-1.5 font-serif text-lg font-medium text-[var(--text-primary)]">
                          Submissions Archive
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          Get Featured essays &amp; poems
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenDeskTab ? onOpenDeskTab('queue') : onNavigateView('desk')
                        }
                        className="p-3.5 text-left border border-[var(--border-line)] bg-[var(--bg-bar)]/40 hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Suggestions
                          </span>
                          <Inbox className="w-4 h-4 text-[var(--accent-text)]" />
                        </div>
                        <p className="mt-1.5 font-serif text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                          {overview?.submissions.pending ?? '-'}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">Pending review</p>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenDeskTab ? onOpenDeskTab('drafts') : onNavigateView('desk')
                        }
                        className="p-3.5 text-left border border-[var(--border-line)] bg-[var(--bg-bar)]/40 hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Drafts
                          </span>
                          <Newspaper className="w-4 h-4 text-[var(--draft-text)]" />
                        </div>
                        <p className="mt-1.5 font-serif text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                          {overview?.entries.draft ?? '-'}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          Unpublished profiles
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenDeskTab ? onOpenDeskTab('archive') : onNavigateView('desk')
                        }
                        className="p-3.5 text-left border border-[var(--border-line)] bg-[var(--bg-bar)]/40 hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Archive
                          </span>
                          <Archive className="w-4 h-4 text-[var(--text-secondary)]" />
                        </div>
                        <p className="mt-1.5 font-serif text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                          {overview?.entries.archived ?? '-'}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          Archived profiles
                        </p>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
          )}

          {activeTab === 'team' && (
            <div className="space-y-8">
              {/* Role permission ledger */}
              <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] overflow-x-auto">
                <div className="px-5 py-3.5 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70">
                  <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                    Role Permissions Ledger
                  </h2>
                </div>
                <table className="w-full text-left border-collapse min-w-[560px] text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-line)] text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="py-2.5 px-5 font-medium">Capability</th>
                      <th className="py-2.5 px-4 font-medium">Owner</th>
                      <th className="py-2.5 px-4 font-medium">Admin</th>
                      <th className="py-2.5 px-4 font-medium">Member / Reader</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-line)]">
                    {[
                      ['Browse published profiles & guides', 'Yes', 'Yes', 'Yes'],
                      [
                        'Submit community typing requests',
                        'Yes',
                        'Yes',
                        settings.submissionsOpen
                          ? settings.requireAuthForSubmissions
                            ? 'Signed-in'
                            : 'Open'
                          : 'Paused',
                      ],
                      ['Create, edit, archive & export profiles', 'Yes', 'Yes', 'No'],
                      ['Manage drafts, upcoming profiles & suggestions', 'Yes', 'Yes', 'No'],
                      ['Create custom sections & write articles', 'Yes', 'No', 'No'],
                      ['Grant/revoke admins & edit site settings', 'Yes', 'No', 'No'],
                    ].map(([cap, ownerCap, adminCap, memberCap]) => (
                      <tr key={cap}>
                        <td className="py-2.5 px-5 text-[var(--text-primary)]">{cap}</td>
                        <td className="py-2.5 px-4 font-mono text-[var(--accent-text)]">
                          {ownerCap}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[var(--text-primary)]">
                          {adminCap}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[var(--text-muted)]">
                          {memberCap}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pre-approve by email before first sign-in */}
              <div>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)] mb-3">
                  Invited Emails
                </h2>

                <form
                  onSubmit={handleAddInvite}
                  className="flex flex-col sm:flex-row gap-2.5 mb-3"
                >
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => {
                      setInviteEmail(e.target.value);
                      if (inviteError) setInviteError(null);
                    }}
                    placeholder="name@example.com"
                    className={`flex-1 ${inputCls}`}
                  />
                  <button
                    type="submit"
                    disabled={inviting}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {inviting ? 'Adding...' : 'Pre-approve'}
                  </button>
                </form>
                {inviteError && (
                  <p className="mb-3 text-xs text-[var(--danger-text)]">{inviteError}</p>
                )}

                <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] divide-y divide-[var(--border-line)] overflow-hidden">
                  {loading ? (
                    <div className="px-5 py-4 text-sm text-[var(--text-muted)]">Loading...</div>
                  ) : invites.length === 0 ? (
                    <div className="px-5 py-4 text-sm text-[var(--text-muted)]">
                      No invited emails yet.
                    </div>
                  ) : (
                    invites.map((invite) => (
                      <div
                        key={invite.emailHash}
                        className="px-4 sm:px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-8 h-8 bg-[var(--bg-muted)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                            <Mail className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm text-[var(--text-primary)] break-words leading-snug">
                              {invite.email}
                            </p>
                            <p className="mt-0.5 text-[11px] font-mono text-[var(--text-muted)]">
                              Invited {formatDateShort(invite.createdAt)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRemoveInviteTarget(invite)}
                          disabled={busyId === invite.emailHash}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[var(--danger-text)] border border-[var(--danger-border)] bg-[var(--danger-bg)] hover:bg-[var(--danger-hover-bg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Assigned Admins */}
              <div>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)] mb-3">
                  Assigned Admins
                </h2>

                <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] divide-y divide-[var(--border-line)] overflow-hidden">
                  <div className="px-4 sm:px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-8 h-8 bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                        <Shield className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] break-words leading-snug">
                          {OWNER_EMAIL}
                        </p>
                        <p className="mt-0.5 text-[11px] font-mono text-[var(--text-muted)]">
                          Full publication &amp; settings control
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)] shrink-0">
                      Owner
                    </span>
                  </div>

                  {!loading &&
                    admins.map((admin) => (
                      <div
                        key={admin.uid}
                        className="px-4 sm:px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {(() => {
                            const safeAvatar = getSafeImageSrc(admin.photoURL);
                            return safeAvatar ? (
                              <img
                                src={safeAvatar}
                                alt={admin.displayName || admin.email}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 object-cover bg-[var(--bg-muted)] shrink-0"
                              />
                            ) : (
                              <span className="w-8 h-8 bg-[var(--bg-muted)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                                <UserIcon className="w-4 h-4" />
                              </span>
                            );
                          })()}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--text-primary)] break-words leading-snug">
                              {admin.displayName || admin.email}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)] break-words leading-snug">
                              {admin.displayName ? `${admin.email} · ` : ''}
                              Granted {formatDateShort(admin.grantedAt)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRevokeTarget(admin)}
                          disabled={busyId === admin.uid}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[var(--danger-text)] border border-[var(--danger-border)] bg-[var(--danger-bg)] hover:bg-[var(--danger-hover-bg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                          Revoke
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Signed-in Google users */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)] mr-2">
                      Directory ({filteredUsers.length})
                    </h2>
                    {(
                      [
                        { id: 'all' as UserRoleFilter, label: 'All' },
                        { id: 'admins' as UserRoleFilter, label: 'Admins' },
                        { id: 'invited' as UserRoleFilter, label: 'Invited' },
                        { id: 'members' as UserRoleFilter, label: 'Members' },
                      ] as const
                    ).map((filterItem) => (
                      <button
                        key={filterItem.id}
                        type="button"
                        onClick={() => setRoleFilter(filterItem.id)}
                        className={`px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider border transition-colors cursor-pointer ${
                          roleFilter === filterItem.id
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-line)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {filterItem.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name or email..."
                      className="w-full pl-9 pr-3 py-1.5 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] divide-y divide-[var(--border-line)] overflow-hidden">
                  {loading ? (
                    <div className="px-5 py-6 text-sm text-[var(--text-muted)]">Loading...</div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="px-5 py-6 text-sm text-[var(--text-muted)]">
                      {searchQuery || roleFilter !== 'all'
                        ? 'No matching users.'
                        : 'No signed-in users yet.'}
                    </div>
                  ) : (
                    filteredUsers.map((member) => {
                      const isAssigned = adminUidSet.has(member.uid);
                      const isPreApproved = invitedEmailSet.has(member.email.toLowerCase());
                      return (
                        <div
                          key={member.uid}
                          className="px-4 sm:px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            {(() => {
                              const safeAvatar = getSafeImageSrc(member.photoURL);
                              return safeAvatar ? (
                                <img
                                  src={safeAvatar}
                                  alt={member.displayName || member.email}
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 object-cover bg-[var(--bg-muted)] shrink-0"
                                />
                              ) : (
                                <span className="w-8 h-8 bg-[var(--bg-muted)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                                  <UserIcon className="w-4 h-4" />
                                </span>
                              );
                            })()}
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--text-primary)] break-words leading-snug">
                                {member.displayName || member.email}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--text-muted)] break-words leading-snug">
                                {member.displayName ? `${member.email} · ` : ''}
                                Last sign-in {formatDateShort(member.lastLoginAt)}
                              </p>
                            </div>
                          </div>

                          {isAssigned ? (
                            <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)] whitespace-nowrap shrink-0">
                              Admin
                            </span>
                          ) : isPreApproved ? (
                            <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-text)] whitespace-nowrap shrink-0">
                              Invited
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleGrant(member)}
                              disabled={busyId === member.uid}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              {busyId === member.uid ? 'Granting...' : 'Make admin'}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'maintenance' && (
            <div className="space-y-6">
              {/* Database Census */}
              <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-line)]">
                  <div>
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] font-medium text-[var(--text-secondary)]">
                      Profiles &amp; Storage
                    </h2>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Current profile counts and uploaded images.
                    </p>
                  </div>
                  <Database className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                </div>

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/40">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Profiles
                    </p>
                    <p className="mt-1.5 font-serif text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                      {overview?.entries.total ?? entries.length}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                      {overview
                        ? `${overview.entries.published} published · ${overview.entries.draft} draft · ${overview.entries.archived} archived`
                        : '-'}
                    </p>
                  </div>

                  <div className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/40">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Submissions
                    </p>
                    <p className="mt-1.5 font-serif text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                      {overview?.submissions.total ?? '-'}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                      {overview
                        ? `${overview.submissions.pending} pending · ${overview.submissions.approved} approved`
                        : '-'}
                    </p>
                  </div>

                  <div className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/40">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Sections &amp; Posts
                    </p>
                    <p className="mt-1.5 font-serif text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                      {overview?.postsCount ?? '-'}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                      Across {overview?.sectionsCount ?? '-'} custom sections
                    </p>
                  </div>

                  <div className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/40">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Stored Portraits
                    </p>
                    <p className="mt-1.5 font-serif text-2xl font-medium text-[var(--text-primary)] tabular-nums">
                      {overview?.uploadedImagesCount ?? '-'}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                      {overview ? formatBytes(overview.uploadedImagesBytes) : '-'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Backups & Data Maintenance */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                      <Download className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      Database Backups
                    </div>
                    <p className="mt-2 text-xs text-[var(--text-muted)] leading-relaxed">
                      Download published, draft, and archived profiles as a JSON or CSV backup, or restore a JSON backup.
                    </p>
                    {importResult && (
                      <p className="mt-2.5 text-xs font-mono text-[var(--accent-text)]">
                        {importResult}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => exportEntriesAsJson(entries, 'full-backup')}
                      disabled={entries.length === 0}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-bar)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <FileJson className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      Export JSON ({entries.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => exportEntriesAsCsv(entries, 'full-backup')}
                      disabled={entries.length === 0}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-bar)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      Export CSV ({entries.length})
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={(e) => void handleImportJsonFile(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      disabled={importingBackup}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-bar)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      {importingBackup ? 'Importing...' : 'Import JSON'}
                    </button>
                  </div>
                </div>

                <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                      <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                      Image Storage Cleanup
                    </div>
                    <p className="mt-2 text-xs text-[var(--text-muted)] leading-relaxed">
                      Remove portrait images uploaded over 1 hour ago that are no longer used by a profile,
                      submission, upcoming profile, article, or history entry.
                    </p>
                    {pruneResult && (
                      <p className="mt-2.5 text-xs font-mono text-[var(--accent-text)]">
                        {pruneResult}
                      </p>
                    )}
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setPruneConfirmOpen(true)}
                      disabled={pruning}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:bg-[var(--danger-hover-bg)] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {pruning ? 'Pruning...' : 'Prune unused images'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'workspaces' && (
            <AdminVideoWorkspacesPanel
              entries={entries}
              admins={admins}
              currentUserUid={currentUserUid}
              currentUserName={currentUserName}
              currentUserPhotoUrl={currentUserPhotoUrl}
              isOwner={true}
              canEdit={true}
              onDeleteVideoNote={onDeleteVideoNote}
              onOpenEntry={onOpenEntry}
              onInspectProfile={() => onNavigateView('typing-manager')}
              onAnalyzeInTool={onAnalyzeInTool}
              onCreateProfileForAdmin={onCreateProfileForAdmin}
              onSetEntryVisibility={onSetEntryVisibility}
              onUpdateEntry={onUpdateEntry}
            />
          )}

          {activeTab === 'icons' && <IconsManagerPanel />}

          {activeTab === 'lineage' && <HistoricalLineageView isOwner={true} />}
        </div>
      </div>

      {revokeTarget && (
        <ConfirmDialog
          title="Revoke admin access?"
          description={`${revokeTarget.displayName || revokeTarget.email} will lose edit access immediately.`}
          confirmLabel="Revoke"
          busy={busyId === revokeTarget.uid}
          onCancel={() => setRevokeTarget(null)}
          onConfirm={() => void handleConfirmRevoke()}
        />
      )}

      {removeInviteTarget && (
        <ConfirmDialog
          title="Remove this invite?"
          description={`${removeInviteTarget.email} will lose admin access immediately.`}
          confirmLabel="Remove"
          busy={busyId === removeInviteTarget.emailHash}
          onCancel={() => setRemoveInviteTarget(null)}
          onConfirm={() => void handleConfirmRemoveInvite()}
        />
      )}

      {pruneConfirmOpen && (
        <ConfirmDialog
          title="Prune unreferenced uploaded images?"
          description="Uploaded images older than 1 hour that are not used by any profile, submission, upcoming profile, or article will be permanently deleted."
          confirmLabel="Prune images"
          busy={pruning}
          onCancel={() => setPruneConfirmOpen(false)}
          onConfirm={() => void handleConfirmPruneImages()}
        />
      )}
    </section>
  );
}
