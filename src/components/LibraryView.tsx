import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Download,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildLibraryV2ExportPayload,
  clearLibraryV2Overrides,
  getDefaultLibraryV2,
  loadLibraryV2State,
  parseLibraryV2ImportPayload,
  saveLibraryV2State,
  type AuthorPerspective,
  type CenterName,
  type CoreTypeProfile,
  type HouseBlock,
  type HouseBlockKind,
  type InstinctDriveProfile,
  type InstinctId,
  type LibraryCardMeta,
  type LibraryHeaderMeta,
  type LibraryTabId,
  type LibraryV2State,
  type MatrixHouseRow,
  type WingProfile,
} from '../lib/libraryStore';
import { INSTINCT_HUB_FAQS, TYPE_HUB_FAQS } from '../lib/seoContent';
import { CORE_META } from '../lib/validation';
import type { CoreType, EnneagramEntry, InstinctStacking } from '../types/enneagram';
import {
  SLOT_MAP,
  resetIconOverride,
  saveIconOverride,
  type SiteIconSlotId,
  useIconOverrides,
} from '../lib/iconStore';
import {
  fetchLibraryContent,
  saveLibraryContent,
} from '../lib/firebase';
import { AuthorPerspectivePage } from './AuthorPerspectivePage';
import { EditorialPageHeader } from './EditorialHeader';
import { EnneagramTriadsView } from './EnneagramTriadsView';
import { GlossaryDrawer } from './GlossaryDrawer';
import { IconPickerModal } from './IconPickerModal';
import {
  CoreTypeDetailModal,
  InstinctDetailModal,
  WingDetailModal,
} from './LibraryDetailModals';
import { SiteIcon } from './SiteIcon';
import { TritypesView } from './TritypesView';
import { MovementTheoryGuideView } from './MovementTheoryGuideView';
import {
  CENTER_POINTS,
  type ExhibitionFocusId,
} from '../exhibition3d/geometry3d';

const LazyModelViewer = lazy(() => import('./ModelViewer'));

const EXHIBITION_STRUCTURE_NOTES: Record<
  'hourglass' | 'triangle' | 'hexad' | 'gut' | 'heart' | 'head',
  { kicker: string; title: string; summary: string; cores: CoreType[] }
> = {
  hourglass: {
    kicker: 'Planar & Spatial Synthesis',
    title: 'Enneagram Symbol & Paths',
    summary:
      'Displays the nine types around the Enneagram circumference, with the 9–3–6 triangle and 1–4–2–8–5–7 hexad available as focus paths.',
    cores: ['1', '8', '9', '3', '7', '5', '4', '2', '6'],
  },
  triangle: {
    kicker: 'Central Axis',
    title: 'Inner Triangle (9, 3, 6)',
    summary:
      'Anchors the primary center of each triad: Point 9 in Gut, Point 3 in Heart, and Point 6 in Head. Each sits at a core structural vertex where forgetting, identification, or doubt organizes the surrounding wings.',
    cores: ['9', '3', '6'],
  },
  hexad: {
    kicker: 'Dynamic Process',
    title: 'Hexad Sequence (1-4-2-8-5-7)',
    summary:
      'Maps the asymmetric oscillation connecting the remaining six points across centers, tracing how fixated attention shifts under strain and recovers balance across wings and arrows.',
    cores: ['1', '4', '2', '8', '5', '7'],
  },
  gut: {
    kicker: 'Instinctive Center · Points 8, 9, 1',
    title: 'Gut Triad: Sovereignty, Receptivity, Calibration',
    summary:
      'Organizes somatic boundary, resistance, and immediate bodily response. When balanced, action meets reality cleanly; when contracted, anger surfaces as overreach, inertia, or rigorism.',
    cores: ['8', '9', '1'],
  },
  heart: {
    kicker: 'Relational Center · Points 2, 3, 4',
    title: 'Heart Triad: Attunement, Efficacy, Interiority',
    summary:
      'Tracks emotional resonance, worth, and relational standing. Relaxed defense yields unforced contact and integrity; fixation drives indebtedness, artifice, or estrangement.',
    cores: ['2', '3', '4'],
  },
  head: {
    kicker: 'Cognitive Center · Points 5, 6, 7',
    title: 'Head Triad: Lucidity, Verification, Synthesis',
    summary:
      'Governs foresight, threat modeling, and conceptual orientation. Grounded awareness brings quiet clarity and discernment; fixation generates insularity, hyper-vigilance, or dispersion.',
    cores: ['5', '6', '7'],
  },
};

// Card titles, short labels, and subtitles come from state.cardLabels (owner-editable).

function getLibraryCardSlot(id: LibraryTabId): SiteIconSlotId {
  switch (id) {
    case 'house':
      return 'library.house';
    case 'core-types':
      return 'library.core-types';
    case 'triads':
      return 'library.triads';
    case 'tritypes':
      return 'library.tritypes';
    case 'wings':
      return 'library.wings';
    case 'movement':
      return 'library.wings';
    case 'instincts':
      return 'library.instincts';
    case 'perspectives':
      return 'library.perspectives';
  }
}

const CORE_TYPES: readonly CoreType[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const CENTERS: readonly CenterName[] = ['Gut', 'Heart', 'Head'];

function getInitialTabFromUrl(fallback: LibraryTabId | null): LibraryTabId | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    const raw = params.get('tab');
    const legacyTrifix = params.get('trifix') || params.get('tritype');
    if (view === 'trifix' || view === 'tritypes' || Boolean(legacyTrifix)) {
      return 'tritypes';
    }
    if (raw === 'authors') return 'perspectives';
    if (raw === 'trifix' || raw === 'tritypes') return 'tritypes';
    if (raw === 'wom') return 'movement';
    if (
      raw === 'core-types' ||
      raw === 'triads' ||
      raw === 'tritypes' ||
      raw === 'wings' ||
      raw === 'movement' ||
      raw === 'instincts' ||
      raw === 'house' ||
      raw === 'perspectives'
    ) {
      return raw;
    }
  } catch {
    // Ignore URL errors
  }
  return fallback;
}

function getInitialAuthorSlugFromUrl(): string | null {
  try {
    const raw = new URLSearchParams(window.location.search).get('author');
    return raw ? raw.trim() : null;
  } catch {
    return null;
  }
}

function setUrlLibraryTab(
  tab: LibraryTabId | null,
  authorSlug?: string | null,
  trifixCode?: string | null,
  trifixStack?: string | null,
): void {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('view', 'library');
    if (tab) {
      url.searchParams.set('tab', tab === 'perspectives' ? 'authors' : tab);
    } else {
      url.searchParams.delete('tab');
    }
    if (tab === 'perspectives' && authorSlug) {
      url.searchParams.set('author', authorSlug);
    } else {
      url.searchParams.delete('author');
    }
    if (tab === 'tritypes' && trifixCode) {
      url.searchParams.set('trifix', trifixCode);
      url.searchParams.delete('tritype');
      if (trifixStack) {
        url.searchParams.set('stack', trifixStack);
      } else {
        url.searchParams.delete('stack');
      }
    } else {
      url.searchParams.delete('trifix');
      url.searchParams.delete('tritype');
      url.searchParams.delete('stack');
    }
    url.searchParams.delete('entry');
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignore history API restrictions
  }
}

interface LibraryViewProps {
  entries: EnneagramEntry[];
  canEdit?: boolean;
  isOwner?: boolean;
  initialOpenGlossary?: boolean;
  initialTab?: LibraryTabId | null;
  initialTypeCode?: CoreType | null;
  initialInstinctId?: InstinctId | null;
  initialAuthorSlug?: string | null;
  initialTritypeCode?: string | null;
  initialStacking?: string | null;
  onLibraryRouteChange?: (route: {
    tab: LibraryTabId | null;
    typeCode: CoreType | null;
    instinctId: InstinctId | null;
    authorSlug: string | null;
    trifixCode: string | null;
    trifixStack: string | null;
  }) => void;
  onOpenEntry: (entry: EnneagramEntry) => void;
  onBrowseCatalog: () => void;
  onFilterCatalogByCore?: (core: CoreType) => void;
  onFilterCatalogByWing?: (core: CoreType, wing: CoreType) => void;
  onFilterCatalogByInstinct?: (instinct: InstinctId | InstinctStacking) => void;
  onFilterCatalogByTrifix?: (trifix: string) => void;
  onLogTritype?: (trifix: string) => void;
}

export function LibraryView({
  entries: dbEntries,
  canEdit = false,
  isOwner = false,
  initialOpenGlossary = false,
  initialTab = null,
  initialTypeCode = null,
  initialInstinctId = null,
  initialAuthorSlug = null,
  initialTritypeCode = null,
  initialStacking = null,
  onLibraryRouteChange,
  onOpenEntry,
  onBrowseCatalog,
  onFilterCatalogByCore,
  onFilterCatalogByWing,
  onFilterCatalogByInstinct,
  onFilterCatalogByTrifix,
  onLogTritype,
}: LibraryViewProps) {
  const initialLoaded = useMemo(() => loadLibraryV2State(), []);
  const defaults = useMemo(() => getDefaultLibraryV2(), []);

  const [state, setState] = useState<LibraryV2State>(initialLoaded.content);
  const [hasOverrides, setHasOverrides] = useState<boolean>(initialLoaded.hasOverrides);

  const [activeTab, setActiveTab] = useState<LibraryTabId | null>(() =>
    initialTab ?? getInitialTabFromUrl(initialOpenGlossary ? 'house' : null),
  );
  const [selectedAuthorSlug, setSelectedAuthorSlug] = useState<string | null>(() =>
    initialAuthorSlug ?? getInitialAuthorSlugFromUrl(),
  );
  const [activeTrifixCode, setActiveTrifixCode] = useState<string | null>(initialTritypeCode);
  const [activeTrifixStack, setActiveTrifixStack] = useState<string | null>(initialStacking);
  const [query, setQuery] = useState('');
  const [centerFilter, setCenterFilter] = useState<'all' | CenterName>('all');
  const [wingCoreFilter, setWingCoreFilter] = useState<'all' | CoreType>('all');

  // Glossary drawer (accessible inside sub-views only)
  const [glossaryDrawer, setGlossaryDrawer] = useState<{
    open: boolean;
    tab: 'glossary' | 'matrix';
  }>(() => ({ open: initialOpenGlossary, tab: 'glossary' }));

  // Detail modals
  const [selectedCoreType, setSelectedCoreType] = useState<CoreType | null>(initialTypeCode);
  const [selectedWingCode, setSelectedWingCode] = useState<string | null>(null);
  const [selectedInstinctId, setSelectedInstinctId] = useState<InstinctId | null>(initialInstinctId);

  // On-demand Interactive 3D Exhibition toggle inside Enneagram of Ideas
  const [showHouse3D, setShowHouse3D] = useState(false);
  const [house3DFocus, setHouse3DFocus] = useState<ExhibitionFocusId>('hourglass');

  // Owner inline editing state
  const [editingHeader, setEditingHeader] = useState(false);
  const [headerDraft, setHeaderDraft] = useState<LibraryHeaderMeta>(initialLoaded.content.header);
  const [editingHouseHead, setEditingHouseHead] = useState(false);
  const [houseHeadDraft, setHouseHeadDraft] = useState({
    eyebrow: initialLoaded.content.house.eyebrow,
    title: initialLoaded.content.house.title,
    lead: initialLoaded.content.house.lead,
  });
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [blockDraft, setBlockDraft] = useState<HouseBlock | null>(null);
  const [addingBlock, setAddingBlock] = useState(false);
  const [newBlockDraft, setNewBlockDraft] = useState<{
    kind: HouseBlockKind;
    label: string;
    heading: string;
    body: string;
  }>({ kind: 'note', label: 'Compendium Note', heading: '', body: '' });
  const [confirmDeleteBlockId, setConfirmDeleteBlockId] = useState<string | null>(null);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [serverLoadError, setServerLoadError] = useState<string | null>(null);
  const [editingCardDraft, setEditingCardDraft] = useState<LibraryCardMeta | null>(null);
  const [iconPickerSlot, setIconPickerSlot] = useState<SiteIconSlotId | null>(null);
  const iconOverrides = useIconOverrides();
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const serverSaveQueueRef = useRef<Promise<void>>(Promise.resolve());

  const loadServerContent = useCallback(async () => {
    setServerLoadError(null);
    try {
      const serverContent = await fetchLibraryContent();
      if (!serverContent) return;
      setState(serverContent);
      setHeaderDraft(serverContent.header);
      setHouseHeadDraft({
        eyebrow: serverContent.house.eyebrow,
        title: serverContent.house.title,
        lead: serverContent.house.lead,
      });
      setHasOverrides(true);
    } catch (err) {
      setServerLoadError(
        err instanceof Error
          ? err.message
          : 'Could not load saved Library content.',
      );
    }
  }, []);

  useEffect(() => {
    void loadServerContent();
  }, [loadServerContent]);

  useEffect(() => {
    setActiveTab(initialTab ?? null);
  }, [initialTab]);

  useEffect(() => {
    setSelectedCoreType(initialTypeCode ?? null);
  }, [initialTypeCode]);

  useEffect(() => {
    setSelectedInstinctId(initialInstinctId ?? null);
  }, [initialInstinctId]);

  useEffect(() => {
    setSelectedAuthorSlug(initialAuthorSlug ?? null);
  }, [initialAuthorSlug]);

  useEffect(() => {
    setActiveTrifixCode(initialTritypeCode ?? null);
  }, [initialTritypeCode]);

  useEffect(() => {
    setActiveTrifixStack(initialStacking ?? null);
  }, [initialStacking]);

  useEffect(() => {
    if (onLibraryRouteChange) {
      onLibraryRouteChange({
        tab: activeTab,
        typeCode: activeTab === 'core-types' ? selectedCoreType : null,
        instinctId: activeTab === 'instincts' ? selectedInstinctId : null,
        authorSlug: activeTab === 'perspectives' ? selectedAuthorSlug : null,
        trifixCode: activeTab === 'tritypes' ? activeTrifixCode : null,
        trifixStack: activeTab === 'tritypes' ? activeTrifixStack : null,
      });
      return;
    }
    setUrlLibraryTab(activeTab, selectedAuthorSlug, activeTrifixCode, activeTrifixStack);
  }, [
    activeTab,
    selectedCoreType,
    selectedInstinctId,
    selectedAuthorSlug,
    activeTrifixCode,
    activeTrifixStack,
    onLibraryRouteChange,
  ]);

  const handleTritypesUrlParams = useCallback((code: string | null, stacking: string | null) => {
    setActiveTrifixCode(code);
    setActiveTrifixStack(stacking);
  }, []);

  useEffect(() => {
    if (onLibraryRouteChange) return;
    return () => {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.get('view') === 'library') {
          url.searchParams.delete('view');
          url.searchParams.delete('tab');
          url.searchParams.delete('author');
          url.searchParams.delete('trifix');
          url.searchParams.delete('tritype');
          url.searchParams.delete('stack');
          window.history.replaceState(null, '', url.toString());
        }
      } catch {
        // Ignore history restrictions
      }
    };
  }, [onLibraryRouteChange]);

  function commit(next: LibraryV2State, message?: string) {
    setState(next);
    setHasOverrides(true);
    setError(null);
    if (message) setNotice(message);
    try {
      saveLibraryV2State(next);
    } catch {
      setError('Could not save the browser backup. The database save will still be attempted.');
    }
    if (isOwner) {
      serverSaveQueueRef.current = serverSaveQueueRef.current
        .then(() => saveLibraryContent(next))
        .then(() => {
          setError(null);
        })
        .catch((err) => {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not save Library content to the database.',
          );
        });
    }
  }

  function handleExportJson() {
    try {
      const payload = buildLibraryV2ExportPayload(state);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `enneagram-library-v2-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError(null);
      setNotice('Exported Core Types, Triads, Tritypes, Wings, Instincts, Enneagram of Ideas, Perspectives, and Glossary as JSON.');
    } catch {
      setError('Could not generate the Library JSON export.');
    }
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseLibraryV2ImportPayload(text);
      setState(imported);
      setHeaderDraft(imported.header);
      setHouseHeadDraft({
        eyebrow: imported.house.eyebrow,
        title: imported.house.title,
        lead: imported.house.lead,
      });
      setHasOverrides(true);
      setEditingHeader(false);
      setEditingHouseHead(false);
      setEditingBlockId(null);
      setError(null);
      setNotice('Imported Library content cleanly into this browser.');
    } catch {
      setNotice(null);
      setError('Import failed: please select a valid Library JSON backup file.');
    }
  }

  function handleRestoreDefaults() {
    const restored = clearLibraryV2Overrides();
    setState(restored);
    setHeaderDraft(restored.header);
    setHouseHeadDraft({
      eyebrow: restored.house.eyebrow,
      title: restored.house.title,
      lead: restored.house.lead,
    });
    setHasOverrides(false);
    setResetConfirmOpen(false);
    setEditingHeader(false);
    setEditingHouseHead(false);
    setEditingBlockId(null);
    setAddingBlock(false);
    setError(null);
    setNotice('Restored default Library tabs, Triads, Tritypes, Enneagram of Ideas blocks, Perspectives, Glossary, and Point Table.');
  }

  // Published DB entries grouped by core type (for Archival Ledger counts)
  const publishedDbEntries = useMemo(
    () =>
      dbEntries.filter(
        (e) => e.visibility === 'published' && e.category !== 'Fictional Characters',
      ),
    [dbEntries],
  );

  const dbByCore = useMemo(() => {
    const map: Record<CoreType, EnneagramEntry[]> = {
      '1': [],
      '2': [],
      '3': [],
      '4': [],
      '5': [],
      '6': [],
      '7': [],
      '8': [],
      '9': [],
    };
    for (const entry of publishedDbEntries) {
      if (entry.category === 'Fictional Characters') continue;
      if (entry.core in map) {
        map[entry.core].push(entry);
      }
    }
    return map;
  }, [publishedDbEntries]);

  const dbByWing = useMemo(() => {
    const map: Record<string, EnneagramEntry[]> = {};
    for (const entry of publishedDbEntries) {
      if (entry.category === 'Fictional Characters' || !entry.wing) continue;
      const code = `${entry.core}w${entry.wing}`;
      if (!map[code]) map[code] = [];
      map[code].push(entry);
    }
    return map;
  }, [publishedDbEntries]);

  const dbByInstinctDom = useMemo(() => {
    const map: Record<InstinctId, EnneagramEntry[]> = {
      sp: [],
      so: [],
      sx: [],
    };
    for (const entry of publishedDbEntries) {
      if (entry.category === 'Fictional Characters') continue;
      const lower = entry.instincts.toLowerCase();
      if (lower.startsWith('sp')) map.sp.push(entry);
      else if (lower.startsWith('so')) map.so.push(entry);
      else if (lower.startsWith('sx')) map.sx.push(entry);
    }
    return map;
  }, [publishedDbEntries]);

  // Filtered tab data
  const filteredCoreTypes = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.coreTypes.filter((c) => {
      if (centerFilter !== 'all' && c.center !== centerFilter) return false;
      if (!needle) return true;
      return (
        c.label.toLowerCase().includes(needle) ||
        c.epithet.toLowerCase().includes(needle) ||
        c.virtue.toLowerCase().includes(needle) ||
        c.coreFixation.toLowerCase().includes(needle) ||
        c.passion.toLowerCase().includes(needle) ||
        c.defenseMechanism.toLowerCase().includes(needle) ||
        c.houseSummary.toLowerCase().includes(needle)
      );
    });
  }, [state.coreTypes, centerFilter, query]);

  const filteredWings = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.wings.filter((w) => {
      if (centerFilter !== 'all' && w.center !== centerFilter) return false;
      if (wingCoreFilter !== 'all' && w.core !== wingCoreFilter) return false;
      if (!needle) return true;
      return (
        w.code.toLowerCase().includes(needle) ||
        w.title.toLowerCase().includes(needle) ||
        w.pacing.toLowerCase().includes(needle) ||
        w.tone.toLowerCase().includes(needle) ||
        w.expressionShift.toLowerCase().includes(needle) ||
        w.unchangedCore.toLowerCase().includes(needle)
      );
    });
  }, [state.wings, centerFilter, wingCoreFilter, query]);

  const filteredInstincts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return state.instincts;
    return state.instincts.filter(
      (i) =>
        i.code.toLowerCase().includes(needle) ||
        i.name.toLowerCase().includes(needle) ||
        i.primaryArena.toLowerCase().includes(needle) ||
        i.houseThesis.toLowerCase().includes(needle) ||
        i.stackingMechanics.toLowerCase().includes(needle) ||
        i.counterTypeTension.toLowerCase().includes(needle),
    );
  }, [state.instincts, query]);

  const filteredHouseBlocks = useMemo(() => {
    const sorted = [...state.house.blocks].sort((a, b) => a.order - b.order);
    const needle = query.trim().toLowerCase();
    if (!needle) return sorted;
    return sorted.filter(
      (b) =>
        b.label.toLowerCase().includes(needle) ||
        b.heading.toLowerCase().includes(needle) ||
        b.body.toLowerCase().includes(needle),
    );
  }, [state.house.blocks, query]);

  const filteredPerspectives = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return state.perspectives;
    return state.perspectives.filter(
      (p) =>
        p.author.toLowerCase().includes(needle) ||
        p.tradition.toLowerCase().includes(needle) ||
        (p.focusTag ?? '').toLowerCase().includes(needle) ||
        (p.overview ?? '').toLowerCase().includes(needle) ||
        (p.keyWorks ?? '').toLowerCase().includes(needle) ||
        (p.tensions ?? '').toLowerCase().includes(needle) ||
        p.centersView.toLowerCase().includes(needle) ||
        p.passionsView.toLowerCase().includes(needle) ||
        p.fixationsView.toLowerCase().includes(needle) ||
        p.virtuesView.toLowerCase().includes(needle) ||
        p.houseContrast.toLowerCase().includes(needle),
    );
  }, [state.perspectives, query]);

  // Enneagram of Ideas block handlers
  function handleSaveHouseHead() {
    commit(
      {
        ...state,
        house: {
          ...state.house,
          eyebrow: houseHeadDraft.eyebrow.trim() || state.house.eyebrow,
          title: houseHeadDraft.title.trim() || state.house.title,
          lead: houseHeadDraft.lead.trim() || state.house.lead,
        },
      },
      'Updated the Enneagram of Ideas header.',
    );
    setEditingHouseHead(false);
  }

  function handleAddHouseBlock() {
    const heading = newBlockDraft.heading.trim();
    const body = newBlockDraft.body.trim();
    if (!heading || !body) return;
    const nextBlock: HouseBlock = {
      id: `house-${Date.now().toString(36)}`,
      kind: newBlockDraft.kind,
      label: newBlockDraft.label.trim() || 'Compendium Note',
      heading,
      body,
      order: state.house.blocks.length,
    };
    commit(
      {
        ...state,
        house: {
          ...state.house,
          blocks: [...state.house.blocks, nextBlock],
        },
      },
      `Added "${heading}" to Enneagram of Ideas.`,
    );
    setNewBlockDraft({ kind: 'note', label: 'Compendium Note', heading: '', body: '' });
    setAddingBlock(false);
  }

  function handleSaveHouseBlock() {
    if (!blockDraft) return;
    commit(
      {
        ...state,
        house: {
          ...state.house,
          blocks: state.house.blocks.map((b) => (b.id === blockDraft.id ? blockDraft : b)),
        },
      },
      `Saved "${blockDraft.heading}".`,
    );
    setEditingBlockId(null);
    setBlockDraft(null);
  }

  function handleMoveHouseBlock(blockId: string, dir: -1 | 1) {
    const sorted = [...state.house.blocks].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((b) => b.id === blockId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= sorted.length) return;
    const swapped = [...sorted];
    const [moved] = swapped.splice(idx, 1);
    swapped.splice(target, 0, moved);
    const reindexed = swapped.map((b, i) => ({ ...b, order: i }));
    commit({ ...state, house: { ...state.house, blocks: reindexed } });
  }

  function handleDeleteHouseBlock(blockId: string) {
    const remaining = state.house.blocks
      .filter((b) => b.id !== blockId)
      .sort((a, b) => a.order - b.order)
      .map((b, i) => ({ ...b, order: i }));
    commit({ ...state, house: { ...state.house, blocks: remaining } }, 'Deleted Enneagram of Ideas block.');
    setConfirmDeleteBlockId(null);
  }

  // Modal lookups
  const activeCoreObj = selectedCoreType
    ? state.coreTypes.find((c) => c.type === selectedCoreType) ?? null
    : null;
  const activeCoreIdx = activeCoreObj
    ? state.coreTypes.findIndex((c) => c.type === activeCoreObj.type)
    : -1;

  const activeWingObj = selectedWingCode
    ? state.wings.find((w) => w.code === selectedWingCode) ?? null
    : null;
  const activeWingIdx = activeWingObj
    ? state.wings.findIndex((w) => w.code === activeWingObj.code)
    : -1;

  const activeInstinctObj = selectedInstinctId
    ? state.instincts.find((i) => i.id === selectedInstinctId) ?? null
    : null;

  function handleSaveCoreType(updated: CoreTypeProfile) {
    commit(
      {
        ...state,
        coreTypes: state.coreTypes.map((c) => (c.type === updated.type ? updated : c)),
      },
      `Saved ${updated.label}.`,
    );
  }

  function handleSaveTriads(triads: LibraryV2State['triads']) {
    commit({ ...state, triads }, 'Updated Enneagram Triads & Groups.');
  }

  function handleSaveWing(updated: WingProfile) {
    commit(
      {
        ...state,
        wings: state.wings.map((w) => (w.code === updated.code ? updated : w)),
      },
      `Saved wing ${updated.code}.`,
    );
  }

  function handleSaveInstinct(updated: InstinctDriveProfile) {
    commit(
      {
        ...state,
        instincts: state.instincts.map((i) => (i.id === updated.id ? updated : i)),
      },
      `Saved ${updated.name} drive.`,
    );
  }

  function handleSavePerspective(updated: AuthorPerspective) {
    commit(
      {
        ...state,
        perspectives: state.perspectives.map((p) => (p.id === updated.id ? updated : p)),
      },
      `Saved perspective notes for ${updated.author}.`,
    );
  }

  function handleSaveGlossaryTerm(id: string, houseDefinition: string, schoolFootnote: string) {
    commit(
      {
        ...state,
        glossary: state.glossary.map((g) =>
          g.id === id
            ? {
                ...g,
                houseDefinition: houseDefinition.trim() || g.houseDefinition,
                schoolFootnote: schoolFootnote.trim(),
              }
            : g,
        ),
      },
      'Updated Glossary entry.',
    );
  }

  function handleResetGlossaryTerm(id: string) {
    const def = defaults.glossary.find((g) => g.id === id);
    if (!def) return;
    commit(
      {
        ...state,
        glossary: state.glossary.map((g) => (g.id === id ? { ...def } : g)),
      },
      'Restored default Glossary entry.',
    );
  }

  function handleSaveMatrixRow(row: MatrixHouseRow) {
    commit(
      {
        ...state,
        matrix: state.matrix.map((m) => (m.core === row.core ? row : m)),
      },
      `Updated Point ${row.core} table row.`,
    );
  }

  function handleResetMatrixRow(core: CoreType) {
    const def = defaults.matrix.find((m) => m.core === core);
    if (!def) return;
    commit(
      {
        ...state,
        matrix: state.matrix.map((m) => (m.core === core ? { ...def } : m)),
      },
      `Restored default Point ${core} table row.`,
    );
  }

  const cardLabels = state.cardLabels;
  const activeTabMeta = activeTab ? cardLabels.find((t) => t.id === activeTab) ?? null : null;
  const leadCard = cardLabels.find((c) => c.id === 'house') ?? cardLabels[0];
  const secondaryCards = cardLabels.filter((c) => c.id !== leadCard?.id);

  function handleSaveCardMeta(updated: LibraryCardMeta) {
    const cleanLabel = updated.label.trim();
    const cleanShort = updated.short.trim() || cleanLabel;
    const cleanSubtitle = updated.subtitle.trim();
    if (!cleanLabel) return;
    commit(
      {
        ...state,
        cardLabels: state.cardLabels.map((c) =>
          c.id === updated.id
            ? {
                ...c,
                label: cleanLabel.slice(0, 80),
                short: cleanShort.slice(0, 32),
                subtitle: cleanSubtitle.slice(0, 100),
              }
            : c,
        ),
      },
      `Updated "${cleanLabel}".`,
    );
    setEditingCardDraft(null);
  }

  function handleResetCardMeta(id: LibraryTabId) {
    const def = defaults.cardLabels.find((c) => c.id === id);
    if (!def) return;
    commit(
      {
        ...state,
        cardLabels: state.cardLabels.map((c) => (c.id === id ? { ...def } : c)),
      },
      `Restored default name for "${def.label}".`,
    );
    setEditingCardDraft(null);
  }

  return (
    <section className="max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 sm:py-8">
      {/* ---------------- Balanced Broadsheet Library Landing View ---------------- */}
      {activeTab === null ? (
        <>
          <EditorialPageHeader
            kicker={state.header.kicker}
            title={state.header.title}
            description={state.header.subtitle}
          />

          <div className="max-w-4xl mx-auto mt-10 sm:mt-12 mb-12 space-y-5 sm:space-y-6">
            {leadCard && (() => {
              const slotId = getLibraryCardSlot(leadCard.id);
              return (
                <div key={leadCard.id} className="relative group">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAuthorSlug(null);
                      setActiveTab(leadCard.id);
                      setQuery('');
                      setEditingHeader(false);
                    }}
                    className="w-full flex flex-col items-center justify-center text-center min-h-[168px] sm:min-h-[186px] px-8 py-9 border border-[var(--border-strong)]/80 bg-[var(--bg-surface)] group-hover:border-[var(--accent-border)] group-hover:bg-[var(--bg-hover)]/40 focus-visible:outline-none focus-visible:border-[var(--accent-border)] transition-colors duration-200 cursor-pointer"
                  >
                    <span className="mb-3.5 text-[var(--accent-text)] transition-colors duration-200">
                      <SiteIcon slot={slotId} className="w-7 h-7" strokeWidth={1.4} />
                    </span>
                    <span className="font-masthead text-[23px] sm:text-[26px] font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] leading-[1.2] transition-colors duration-200">
                      {leadCard.label}
                    </span>
                    <span className="mt-2 font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--text-muted)]">
                      {leadCard.subtitle}
                    </span>
                  </button>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCardDraft({ ...leadCard });
                      }}
                      aria-label={`Edit ${leadCard.label} name and icon`}
                      title={`Edit ${leadCard.label}`}
                      className="absolute top-3 right-3 h-7 px-2 inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)]/95 text-[var(--text-muted)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" strokeWidth={1.45} absoluteStrokeWidth />
                      <span>Edit</span>
                    </button>
                  )}
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
              {secondaryCards.map((card, idx) => {
                const slotId = getLibraryCardSlot(card.id);
                const spanFull = idx === secondaryCards.length - 1 && secondaryCards.length % 2 === 1;
                return (
                  <div key={card.id} className={`relative group ${spanFull ? 'sm:col-span-2' : ''}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAuthorSlug(null);
                        setActiveTab(card.id);
                        setQuery('');
                        setEditingHeader(false);
                      }}
                      className="w-full flex flex-col items-center justify-center text-center min-h-[172px] sm:min-h-[192px] px-7 py-8 border border-[var(--border-line)] bg-[var(--bg-surface)] group-hover:border-[var(--accent-border)] group-hover:bg-[var(--bg-hover)]/40 focus-visible:outline-none focus-visible:border-[var(--accent-border)] transition-colors duration-200 cursor-pointer"
                    >
                      <span className="mb-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-text)] transition-colors duration-200">
                        <SiteIcon slot={slotId} className="w-7 h-7" strokeWidth={1.4} />
                      </span>
                      <span className="font-masthead text-[21px] sm:text-[22px] font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] leading-[1.2] transition-colors duration-200">
                        {card.label}
                      </span>
                      <span className="mt-2 font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--text-muted)]">
                        {card.subtitle}
                      </span>
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingCardDraft({ ...card });
                        }}
                        aria-label={`Edit ${card.label} name and icon`}
                        title={`Edit ${card.label}`}
                        className="absolute top-3 right-3 h-7 px-2 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)]/95 text-[var(--text-muted)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" strokeWidth={1.45} absoluteStrokeWidth />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Back to Library Landing Link */}
          <div className="mb-5">
            <button
              type="button"
              onClick={() => {
                setSelectedAuthorSlug(null);
                setActiveTab(null);
                setQuery('');
                setEditingHeader(false);
              }}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.45} absoluteStrokeWidth />
              Back to Library
            </button>
          </div>

          {/* Sub-View Header */}
          <EditorialPageHeader
            kicker={state.header.kicker}
            title={activeTabMeta?.label ?? state.header.title}
            description={activeTabMeta?.subtitle ?? state.header.subtitle}
            actions={
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setGlossaryDrawer({ open: true, tab: 'glossary' })}
                  className="h-10 px-3.5 inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                >
                  <SiteIcon slot="library.glossary" className="w-3.5 h-3.5" strokeWidth={1.6} />
                  Glossary &amp; Reference
                </button>

                {isOwner && !editingHeader && (
                  <>
                    {activeTabMeta && (
                      <button
                        type="button"
                        onClick={() => setEditingCardDraft({ ...activeTabMeta })}
                        className="h-10 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.11em] border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" strokeWidth={1.45} absoluteStrokeWidth />
                        Rename section
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setHeaderDraft(state.header);
                        setEditingHeader(true);
                      }}
                      className="h-10 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.11em] border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" strokeWidth={1.45} absoluteStrokeWidth />
                      Edit Library header
                    </button>
                  </>
                )}
              </div>
            }
          />

          {/* Owner Header Inline Editor */}
          {isOwner && editingHeader && (
            <div className="mt-4 border border-[var(--accent-border)] bg-[var(--bg-bar)] p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Eyebrow
                  </span>
                  <input
                    type="text"
                    value={headerDraft.kicker}
                    onChange={(e) => setHeaderDraft({ ...headerDraft, kicker: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Title
                  </span>
                  <input
                    type="text"
                    value={headerDraft.title}
                    onChange={(e) => setHeaderDraft({ ...headerDraft, title: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Subtitle
                </span>
                <input
                  type="text"
                  value={headerDraft.subtitle}
                  onChange={(e) => setHeaderDraft({ ...headerDraft, subtitle: e.target.value })}
                  className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    commit({ ...state, header: headerDraft }, 'Updated Section II header.');
                    setEditingHeader(false);
                  }}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  Save header
                </button>
                <button
                  type="button"
                  onClick={() => setEditingHeader(false)}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Sub-View Navigation + Control Rail */}
          <div className={`${activeTab === 'tritypes' ? '' : 'md:sticky md:top-0 z-20 '}mt-6 border border-[var(--border-line)] bg-[var(--bg-surface-elevated)] shadow-sm min-w-0`}>
            <div
              role="tablist"
              aria-label="Library sections"
              className="border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70 flex items-center overflow-x-auto divide-x divide-[var(--border-line)] min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
          {cardLabels.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => {
                  setSelectedAuthorSlug(null);
                  setActiveTab(tab.id);
                  setQuery('');
                }}
                className={`relative min-h-[44px] sm:min-h-0 px-4 sm:px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/45'
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.short}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Search & Tab-Specific Filters (Tritypes owns its own 3-center search bar below) */}
        {activeTab !== 'tritypes' && (
        <div className="p-3 sm:p-3.5 flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${activeTabMeta?.short ?? 'Library'}…`}
              className="w-full h-10 sm:h-9 pl-9 pr-9 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(activeTab === 'core-types' || activeTab === 'wings') && (
              <div className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
                <button
                  type="button"
                  onClick={() => setCenterFilter('all')}
                  className={`h-10 sm:h-9 px-3 sm:px-2.5 font-mono text-[11px] uppercase tracking-wider cursor-pointer ${
                    centerFilter === 'all'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                      : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  All
                </button>
                {CENTERS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCenterFilter(centerFilter === c ? 'all' : c)}
                    className={`h-10 sm:h-9 px-3 sm:px-2.5 font-mono text-[11px] uppercase tracking-wider cursor-pointer ${
                      centerFilter === c
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'wings' && (
              <select
                aria-label="Filter wings by core type"
                value={wingCoreFilter}
                onChange={(e) => setWingCoreFilter(e.target.value as 'all' | CoreType)}
                className="h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-line)] cursor-pointer"
              >
                <option value="all">Core: All (1–9)</option>
                {CORE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    Core Type {t}
                  </option>
                ))}
              </select>
            )}

          </div>
        </div>
        )}

        {/* Owner-Only Persistence Toolbar */}
        {isOwner && (
          <div className="px-3 sm:px-3.5 py-2.5 border-t border-[var(--border-line)] bg-[var(--bg-bar)]/45 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                Import JSON
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => void handleImportFile(e)}
              />
              {hasOverrides && (
                <span className="font-mono text-[10px] text-[var(--accent-text)]">
                  Local edits active
                </span>
              )}
            </div>

            {resetConfirmOpen ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                  Restore all Library defaults?
                </span>
                <button
                  type="button"
                  onClick={handleRestoreDefaults}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  Confirm restore
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="h-8 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Restore defaults
              </button>
            )}
          </div>
        )}
      </div>

      {/* Notices */}
      {error && (
        <div className="mt-3 p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)] flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {serverLoadError && (
        <div className="mt-3 p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)] flex items-center justify-between gap-3">
          <span>{serverLoadError}</span>
          <button
            type="button"
            onClick={() => void loadServerContent()}
            className="px-3 py-1 text-xs font-mono uppercase tracking-wider border border-[var(--danger-border)] hover:bg-[var(--danger-hover-bg)] transition-colors cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {notice && (
        <div className="mt-3 p-3 bg-[var(--accent-soft)] border border-[var(--accent-border)] text-sm text-[var(--text-primary)] flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ---------------- TAB: Tritypes (27 Stems) ---------------- */}
      {activeTab === 'tritypes' && (
        <div className="mt-6">
          <TritypesView
            embeddedInLibrary
            entries={publishedDbEntries}
            canEdit={canEdit}
            isOwner={isOwner}
            externalContent={state.tritypes}
            onExternalContentChange={(nextTritypes, message) =>
              commit({ ...state, tritypes: nextTritypes }, message)
            }
            onUpdateUrlParams={handleTritypesUrlParams}
            initialTritypeCode={activeTrifixCode}
            initialStacking={activeTrifixStack}
            onOpenEntry={onOpenEntry}
            onLogTritype={onLogTritype}
            onFilterCatalogByTrifix={onFilterCatalogByTrifix}
          />
        </div>
      )}

      {activeTab === 'triads' && (
        <EnneagramTriadsView
          query={query}
          content={state.triads}
          isOwner={isOwner}
          onSave={handleSaveTriads}
          onSelectCoreType={(core) => {
            setActiveTab('core-types');
            setSelectedCoreType(core);
          }}
        />
      )}

      {/* ---------------- TAB 1: Core Types (1 to 9) ---------------- */}
      {activeTab === 'core-types' && (
        <div className="mt-6 space-y-6">
          <nav
            aria-label="Enneagram Type Reference Links"
            className="flex flex-wrap items-center gap-2 border border-[var(--border-line)] bg-[var(--bg-bar)]/55 px-4 py-2.5"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--text-muted)] mr-1">
              Type Dossiers:
            </span>
            {CORE_TYPES.map((t) => {
              const isSelected = selectedCoreType === t;
              return (
                <a
                  key={t}
                  href={`/types/${t}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    setSelectedCoreType(t);
                  }}
                  className={`px-2.5 py-1 font-mono text-[11px] border transition-colors ${
                    isSelected
                      ? 'border-[var(--accent-border)] bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  Type {t} · {CORE_META[t].name}
                </a>
              );
            })}
          </nav>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredCoreTypes.map((c) => {
              const count = dbByCore[c.type]?.length ?? 0;
              return (
                <button
                  key={c.type}
                  type="button"
                  onClick={() => setSelectedCoreType(c.type)}
                  className="card-surface group text-left border border-[var(--card-border)] bg-[var(--bg-surface)] hover:border-[var(--card-border-hover)] hover:bg-[var(--bg-hover)]/30 p-5 flex flex-col justify-between transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-2xl font-medium text-[var(--accent-text)] tabular-nums">
                        {c.type}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        {c.center} Center
                      </span>
                    </div>
                    <h3 className="mt-2 font-masthead text-[19px] font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] leading-[1.2]">
                      {c.label} · {c.epithet}
                    </h3>

                    <div className="mt-3 pt-2.5 border-t border-[var(--border-line)]/70 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
                          Virtue
                        </div>
                        <div className="mt-0.5 text-[var(--text-primary)] font-medium">{c.virtue}</div>
                      </div>
                      <div>
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                          Fixation
                        </div>
                        <div className="mt-0.5 text-[var(--text-secondary)]">{c.coreFixation}</div>
                      </div>
                      <div>
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                          Passion
                        </div>
                        <div className="mt-0.5 text-[var(--text-secondary)]">{c.passion}</div>
                      </div>
                      <div>
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                          Defense
                        </div>
                        <div className="mt-0.5 text-[var(--text-secondary)]">
                          {c.defenseMechanism}
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-[12.5px] text-[var(--text-secondary)] leading-[1.55]">
                      {c.houseSummary}
                    </p>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-[var(--border-line)] flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                      Stress &rarr; {c.arrowStress} · Int. &rarr; {c.arrowGrowth} · {count}{' '}
                      {count === 1 ? 'record' : 'records'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>

          {selectedCoreType && (
            <section
              aria-label={`Enneagram Type ${selectedCoreType} Frequently Asked Questions`}
              className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6"
            >
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                Type {selectedCoreType} · Structural FAQ
              </p>
              <h2 className="mt-1 font-masthead text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Enneagram Type {selectedCoreType} ({CORE_META[selectedCoreType].name}) — Frequently Asked Questions
              </h2>
              <dl className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[var(--border-line)]">
                {(TYPE_HUB_FAQS[selectedCoreType] ?? []).map((item) => (
                  <div key={item.question} className="space-y-1.5">
                    <dt className="font-serif text-sm font-semibold text-[var(--text-primary)] leading-snug">
                      {item.question}
                    </dt>
                    <dd className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.6]">
                      {item.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      )}

      {/* ---------------- TAB 2: Wings (18 Pairs) ---------------- */}
      {activeTab === 'wings' && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredWings.map((w) => {
            const wingCount = dbByWing[w.code]?.length ?? 0;
            return (
              <button
                key={w.code}
                type="button"
                onClick={() => setSelectedWingCode(w.code)}
                className="card-surface group text-left border border-[var(--card-border)] bg-[var(--bg-surface)] hover:border-[var(--card-border-hover)] hover:bg-[var(--bg-hover)]/30 p-5 flex flex-col justify-between transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-medium text-[var(--accent-text)] tabular-nums">
                      {w.code}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      {w.center} · Core {w.core}
                    </span>
                  </div>
                  <h3 className="mt-2 font-masthead text-[19px] font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] leading-[1.2]">
                    {w.title}
                  </h3>
                  <div className="mt-2.5 pt-2.5 border-t border-[var(--border-line)]/70 space-y-1 text-xs">
                    <p className="text-[var(--text-secondary)]">
                      <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--accent-text)] mr-1.5">
                        Pacing:
                      </span>
                      {w.pacing}
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)] mr-1.5">
                        Tone:
                      </span>
                      {w.tone}
                    </p>
                  </div>
                  <p className="mt-2.5 text-[12.5px] text-[var(--text-secondary)] leading-[1.55]">
                    {w.expressionShift}
                  </p>
                </div>
                <div className="mt-4 pt-2.5 border-t border-[var(--border-line)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                  <span className="font-mono text-[10.5px] tabular-nums">
                    Core {w.core} · {wingCount} {wingCount === 1 ? 'record' : 'records'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ---------------- TAB 3: Instinctual Drives (SP / SO / SX) ---------------- */}
      {activeTab === 'instincts' && (
        <div className="mt-6 space-y-6">
          <nav
            aria-label="Instinctual Drive Hubs"
            className="flex flex-wrap items-center gap-2 border border-[var(--border-line)] bg-[var(--bg-bar)]/55 px-4 py-2.5"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--text-muted)] mr-1">
              Instinct Hubs:
            </span>
            {state.instincts.map((drive) => {
              const isSelected = selectedInstinctId === drive.id;
              return (
                <a
                  key={drive.id}
                  href={`/instincts/${drive.id}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    setSelectedInstinctId(drive.id);
                  }}
                  className={`px-2.5 py-1 font-mono text-[11px] border transition-colors ${
                    isSelected
                      ? 'border-[var(--accent-border)] bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  {drive.code} · {drive.name}
                </a>
              );
            })}
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {filteredInstincts.map((drive) => (
              <div
                key={drive.id}
                className="border border-[var(--card-border)] bg-[var(--bg-surface)] flex flex-col justify-between"
              >
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[var(--border-line)]">
                    <span className="font-mono text-2xl font-medium text-[var(--accent-text)]">
                      {drive.code}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      Survival Drive
                    </span>
                  </div>

                  <div>
                    <h3 className="font-masthead text-2xl font-bold text-[var(--text-primary)] leading-tight">
                      {drive.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[var(--text-muted)] leading-relaxed">
                      {drive.primaryArena}
                    </p>
                  </div>

                  <p className="text-[13px] text-[var(--text-primary)] leading-[1.6]">
                    {drive.houseThesis}
                  </p>

                  <div className="pt-3 border-t border-[var(--border-line)]/70 space-y-2.5 text-xs leading-[1.55]">
                    <div>
                      <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--accent-text)]">
                        Stacking Mechanics
                      </span>
                      <p className="mt-0.5 text-[var(--text-secondary)]">
                        {drive.stackingMechanics}
                      </p>
                    </div>
                    <div>
                      <span className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                        Counter-Type Tension
                      </span>
                      <p className="mt-0.5 text-[var(--text-secondary)]">
                        {drive.counterTypeTension}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-[var(--border-line)] bg-[var(--bg-bar)]/45 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                    {(dbByInstinctDom[drive.id]?.length ?? 0)}{' '}
                    {(dbByInstinctDom[drive.id]?.length ?? 0) === 1 ? 'record' : 'records'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedInstinctId(drive.id)}
                    className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    Inspect drive
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="border border-[var(--border-line)] bg-[var(--bg-bar)]/60 p-5 sm:p-6">
            <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              Stacking Grammar · Six Permutations
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-[1.6] max-w-[72ch]">
              The dominant drive runs automatically and sets baseline urgency; the secondary drive balances expression without dominating attention; the blind spot accumulates friction quietly until outside consequences intervene.
            </p>
            <div className="mt-3 flex flex-wrap gap-2 font-mono text-xs text-[var(--text-primary)]">
              {(['sp/so', 'sp/sx', 'so/sp', 'so/sx', 'sx/sp', 'sx/so'] as const).map((stack) => (
                <button
                  key={stack}
                  type="button"
                  onClick={() => {
                    if (onFilterCatalogByInstinct) {
                      onFilterCatalogByInstinct(stack);
                    } else {
                      onBrowseCatalog();
                    }
                  }}
                  title={`Browse ${stack} profiles in Catalog`}
                  className="min-h-[38px] sm:min-h-0 px-3 py-1.5 sm:py-1 border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors tabular-nums cursor-pointer"
                >
                  {stack}
                </button>
              ))}
            </div>
          </div>

          {selectedInstinctId && (
            <section
              aria-label="Instinctual Drive Frequently Asked Questions"
              className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6"
            >
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                {selectedInstinctId.toUpperCase()} Instinct · Structural FAQ
              </p>
              <h2 className="mt-1 font-masthead text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {(state.instincts.find((i) => i.id === selectedInstinctId)?.name ??
                  selectedInstinctId.toUpperCase())}{' '}
                — Frequently Asked Questions
              </h2>
              <dl className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[var(--border-line)]">
                {(INSTINCT_HUB_FAQS[selectedInstinctId] ?? []).map((item) => (
                  <div key={item.question} className="space-y-1.5">
                    <dt className="font-serif text-sm font-semibold text-[var(--text-primary)] leading-snug">
                      {item.question}
                    </dt>
                    <dd className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.6]">
                      {item.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      )}

      {/* ---------------- Movement Theory Guide (WoM & Fixation Steps) ---------------- */}
      {activeTab === 'movement' && (
        <MovementTheoryGuideView
          query={query}
          onFilterCatalogByCore={onFilterCatalogByCore}
        />
      )}

      {/* ---------------- Enneagram of Ideas: Primary Framework ---------------- */}
      {activeTab === 'house' && (
        <div className="mt-6 space-y-6">
          <div className="border border-[var(--accent-border)] bg-[var(--bg-bar)] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-[70ch]">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-text)]">
                  {state.house.eyebrow}
                </p>
                <h2 className="mt-1.5 font-masthead text-3xl sm:text-4xl font-bold text-[var(--text-primary)] leading-[1.12]">
                  {state.house.title}
                </h2>
                <p className="mt-3 text-sm sm:text-[15.5px] text-[var(--text-secondary)] leading-[1.65]">
                  {state.house.lead}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowHouse3D((prev) => !prev)}
                  aria-pressed={showHouse3D}
                  className={`h-9 px-3.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border cursor-pointer transition-colors ${
                    showHouse3D
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)]'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  {showHouse3D ? 'Hide 3D View' : 'Interactive 3D View'}
                </button>
                <button
                  type="button"
                  onClick={() => setGlossaryDrawer({ open: true, tab: 'glossary' })}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] cursor-pointer"
                >
                  <SiteIcon slot="library.glossary" className="w-3.5 h-3.5" strokeWidth={1.6} />
                  Open Glossary &amp; Table
                </button>
                {isOwner && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setHouseHeadDraft({
                          eyebrow: state.house.eyebrow,
                          title: state.house.title,
                          lead: state.house.lead,
                        });
                        setEditingHouseHead((prev) => !prev);
                      }}
                      className="h-9 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit intro
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingBlock(true)}
                      className="h-9 px-3.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add block
                    </button>
                  </>
                )}
              </div>
            </div>

            {isOwner && editingHouseHead && (
              <div className="mt-5 pt-5 border-t border-[var(--border-line)] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      Eyebrow
                    </span>
                    <input
                      type="text"
                      value={houseHeadDraft.eyebrow}
                      onChange={(e) =>
                        setHouseHeadDraft({ ...houseHeadDraft, eyebrow: e.target.value })
                      }
                      className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      Title
                    </span>
                    <input
                      type="text"
                      value={houseHeadDraft.title}
                      onChange={(e) =>
                        setHouseHeadDraft({ ...houseHeadDraft, title: e.target.value })
                      }
                      className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Lead Statement
                  </span>
                  <textarea
                    rows={3}
                    value={houseHeadDraft.lead}
                    onChange={(e) => setHouseHeadDraft({ ...houseHeadDraft, lead: e.target.value })}
                    className="w-full p-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveHouseHead}
                    className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                  >
                    Save intro
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingHouseHead(false)}
                    className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* On-demand 3D Exhibition & synchronized Compendium notes */}
          {showHouse3D && (() => {
            const isCore = CORE_TYPES.includes(house3DFocus as CoreType);
            const activeCoreProfile = isCore
              ? state.coreTypes.find((c) => c.type === house3DFocus) ?? null
              : null;
            const structureNote = !isCore
              ? EXHIBITION_STRUCTURE_NOTES[
                  house3DFocus as keyof typeof EXHIBITION_STRUCTURE_NOTES
                ]
              : null;
            const activeCenter = activeCoreProfile
              ? activeCoreProfile.center
              : house3DFocus === 'gut'
                ? 'Gut'
                : house3DFocus === 'heart'
                  ? 'Heart'
                  : house3DFocus === 'head'
                    ? 'Head'
                    : null;

            return (
              <div className="space-y-4">
                <Suspense
                  fallback={
                    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] h-[400px] flex items-center justify-center gap-2.5 font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-text)]" />
                      Loading Interactive 3D Exhibition...
                    </div>
                  }
                >
                  <LazyModelViewer
                    focus={house3DFocus}
                    onFocusChange={(next) => setHouse3DFocus(next)}
                    allowMediaTexture={false}
                  />
                </Suspense>

                {/* Synchronized Center / Triad / Type Reading Card */}
                <div className="border border-[var(--accent-border)] bg-[var(--bg-bar)]/75 p-5 sm:p-6 space-y-4">
                  {activeCoreProfile ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                            Point {activeCoreProfile.type} · {activeCoreProfile.center} Center
                          </span>
                          <h3 className="mt-1 font-masthead text-2xl font-bold text-[var(--text-primary)]">
                            {activeCoreProfile.label}: {activeCoreProfile.epithet}
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCoreType(activeCoreProfile.type)}
                            className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                          >
                            Open Full Point Note
                          </button>
                          {onFilterCatalogByCore && (
                            <button
                              type="button"
                              onClick={() => onFilterCatalogByCore(activeCoreProfile.type)}
                              className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                            >
                              Catalog Type {activeCoreProfile.type}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--border-line)] text-xs">
                        <div>
                          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Virtue
                          </div>
                          <div className="mt-0.5 font-medium text-[var(--text-primary)]">
                            {activeCoreProfile.virtue}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Fixation
                          </div>
                          <div className="mt-0.5 font-medium text-[var(--text-primary)]">
                            {activeCoreProfile.coreFixation}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Passion
                          </div>
                          <div className="mt-0.5 font-medium text-[var(--text-primary)]">
                            {activeCoreProfile.passion}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                            Arrows
                          </div>
                          <div className="mt-0.5 font-mono text-[var(--text-primary)] tabular-nums">
                            {activeCoreProfile.arrowStress} / {activeCoreProfile.arrowGrowth}
                          </div>
                        </div>
                      </div>

                      <p className="text-sm text-[var(--text-secondary)] leading-[1.65] max-w-[76ch]">
                        {activeCoreProfile.houseSummary}
                      </p>
                    </>
                  ) : structureNote ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                            {structureNote.kicker}
                          </span>
                          <h3 className="mt-1 font-masthead text-2xl font-bold text-[var(--text-primary)]">
                            {structureNote.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setGlossaryDrawer({ open: true, tab: 'matrix' })}
                          className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                        >
                          View Point Table
                        </button>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] leading-[1.65] max-w-[76ch]">
                        {structureNote.summary}
                      </p>
                    </>
                  ) : null}

                  {/* Quick Sync Pills across Centers & Points */}
                  <div className="pt-3 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mr-1">
                        Sync Triad:
                      </span>
                      {(['Gut', 'Heart', 'Head'] as CenterName[]).map((c) => {
                        const cId = c.toLowerCase() as 'gut' | 'heart' | 'head';
                        const isHighlighted = activeCenter === c;
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setHouse3DFocus(cId)}
                            className={`h-7 px-2.5 font-mono text-[11px] uppercase tracking-wider border cursor-pointer ${
                              isHighlighted
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                                : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {c} ({CENTER_POINTS[c].join('·')})
                          </button>
                        );
                      })}
                    </div>

                    {structureNote && (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mr-1">
                          Inspect Point:
                        </span>
                        {structureNote.cores.map((core) => (
                          <button
                            key={core}
                            type="button"
                            onClick={() => setHouse3DFocus(core)}
                            className="h-7 px-2 font-mono text-[11px] border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer tabular-nums"
                          >
                            Point {core}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Add New Custom Block Form */}
          {isOwner && addingBlock && (
            <div className="border border-[var(--accent-border)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                New Custom Framework Note
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Kind
                  </span>
                  <select
                    value={newBlockDraft.kind}
                    onChange={(e) =>
                      setNewBlockDraft({ ...newBlockDraft, kind: e.target.value as HouseBlockKind })
                    }
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  >
                    <option value="thesis">Thesis</option>
                    <option value="principle">Principle</option>
                    <option value="observation">Observation</option>
                    <option value="note">Note</option>
                  </select>
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Kicker Label
                  </span>
                  <input
                    type="text"
                    value={newBlockDraft.label}
                    onChange={(e) => setNewBlockDraft({ ...newBlockDraft, label: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Heading
                </span>
                <input
                  type="text"
                  value={newBlockDraft.heading}
                  onChange={(e) => setNewBlockDraft({ ...newBlockDraft, heading: e.target.value })}
                  className="w-full h-9 px-3 text-sm bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Body Copy
                </span>
                <textarea
                  rows={4}
                  value={newBlockDraft.body}
                  onChange={(e) => setNewBlockDraft({ ...newBlockDraft, body: e.target.value })}
                  className="w-full p-2.5 text-sm bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddHouseBlock}
                  className="h-8 px-3.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  Save block
                </button>
                <button
                  type="button"
                  onClick={() => setAddingBlock(false)}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Custom Blocks */}
          <div className="space-y-4">
            {filteredHouseBlocks.map((block, idx) => {
              const isEditing = editingBlockId === block.id && blockDraft !== null;
              const isConfirmingDel = confirmDeleteBlockId === block.id;
              return (
                <article
                  key={block.id}
                  className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-7"
                >
                  {isOwner && isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Kind
                          </span>
                          <select
                            value={blockDraft.kind}
                            onChange={(e) =>
                              setBlockDraft({
                                ...blockDraft,
                                kind: e.target.value as HouseBlockKind,
                              })
                            }
                            className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                          >
                            <option value="thesis">Thesis</option>
                            <option value="principle">Principle</option>
                            <option value="observation">Observation</option>
                            <option value="note">Note</option>
                          </select>
                        </label>
                        <label className="block space-y-1 sm:col-span-2">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Kicker Label
                          </span>
                          <input
                            type="text"
                            value={blockDraft.label}
                            onChange={(e) =>
                              setBlockDraft({ ...blockDraft, label: e.target.value })
                            }
                            className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={blockDraft.heading}
                        onChange={(e) => setBlockDraft({ ...blockDraft, heading: e.target.value })}
                        className="w-full h-9 px-3 text-sm font-serif font-semibold bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                      />
                      <textarea
                        rows={4}
                        value={blockDraft.body}
                        onChange={(e) => setBlockDraft({ ...blockDraft, body: e.target.value })}
                        className="w-full p-2.5 text-sm bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleSaveHouseBlock}
                          className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                        >
                          Save block
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBlockId(null);
                            setBlockDraft(null);
                          }}
                          className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                          {block.label}
                        </span>
                        {isOwner && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveHouseBlock(block.id, -1)}
                              aria-label="Move block up"
                              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === filteredHouseBlocks.length - 1}
                              onClick={() => handleMoveHouseBlock(block.id, 1)}
                              aria-label="Move block down"
                              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBlockId(block.id);
                                setBlockDraft({ ...block });
                              }}
                              className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-text)] cursor-pointer"
                              aria-label="Edit block"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {isConfirmingDel ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteHouseBlock(block.id)}
                                  className="h-6 px-2 font-mono text-[9.5px] uppercase font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteBlockId(null)}
                                  className="h-6 px-2 font-mono text-[9.5px] uppercase border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteBlockId(block.id)}
                                className="p-1 text-[var(--text-muted)] hover:text-[var(--danger-text)] cursor-pointer"
                                aria-label="Delete block"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-masthead text-2xl font-bold text-[var(--text-primary)] leading-[1.2]">
                        {block.heading}
                      </h3>
                      <p className="mt-3 text-sm sm:text-[15px] text-[var(--text-secondary)] leading-[1.7] max-w-[70ch]">
                        {block.body}
                      </p>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ---------------- TAB 5: Author Perspectives (Index + Dedicated Pages) ---------------- */}
      {activeTab === 'perspectives' && (() => {
        const allAuthors = state.perspectives;
        const selectedIdx = selectedAuthorSlug
          ? allAuthors.findIndex(
              (a) => (a.slug || a.id) === selectedAuthorSlug || a.id === selectedAuthorSlug,
            )
          : -1;
        const activeAuthor = selectedIdx >= 0 ? allAuthors[selectedIdx] : null;

        if (activeAuthor) {
          const prevAuthor = selectedIdx > 0 ? allAuthors[selectedIdx - 1] : null;
          const nextAuthor =
            selectedIdx < allAuthors.length - 1 ? allAuthors[selectedIdx + 1] : null;
          return (
            <AuthorPerspectivePage
              author={activeAuthor}
              prevAuthor={prevAuthor}
              nextAuthor={nextAuthor}
              authorIndex={selectedIdx}
              totalAuthors={allAuthors.length}
              isOwner={isOwner}
              onBackToAuthors={() => setSelectedAuthorSlug(null)}
              onBackToLibrary={() => {
                setSelectedAuthorSlug(null);
                setActiveTab(null);
              }}
              onSelectAuthor={(target) => {
                setSelectedAuthorSlug(target.slug || target.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSaveAuthor={(updated) => handleSavePerspective(updated)}
              onOpenLibraryTab={(tab) => {
                setSelectedAuthorSlug(null);
                setActiveTab(tab);
              }}
              onOpenGlossary={() => setGlossaryDrawer({ open: true, tab: 'glossary' })}
              onFilterCatalogByCore={onFilterCatalogByCore}
              onBrowseCatalog={onBrowseCatalog}
            />
          );
        }

        return (
          <div className="mt-6 space-y-5">
            <div className="border border-[var(--border-line)] bg-[var(--bg-section)]/65 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="max-w-[72ch]">
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Secondary Reference Tier · Below Enneagram of Ideas &amp; Glossary
                </div>
                <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
                  Select any author below to open their dedicated reading page. Where terminology diverges, the Enneagram of Ideas page and Virtues &amp; Fixations Glossary take precedence.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('house')}
                className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)] hover:border-[var(--accent-border)] cursor-pointer shrink-0"
              >
                View Enneagram of Ideas
              </button>
            </div>

            {filteredPerspectives.length === 0 ? (
              <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-8 text-center space-y-2.5">
                <p className="text-sm text-[var(--text-secondary)]">
                  No author pages match &ldquo;{query}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--accent-text)] hover:border-[var(--accent-border)] cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPerspectives.map((p) => {
                  const slug = p.slug || p.id;
                  const excerpt = p.overview || p.houseContrast;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedAuthorSlug(slug);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="group text-left border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/35 p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.12em]">
                          <span className="text-[var(--accent-text)]">
                            {p.focusTag || 'Secondary School'}
                          </span>
                          <span className="text-[var(--text-muted)]">{p.era}</span>
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors">
                          {p.author}
                        </h3>
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          {p.tradition}
                        </p>
                        <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.58] line-clamp-3">
                          {excerpt}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[var(--border-line)] flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                        <span>Open page</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}
        </>
      )}

      {/* ---------------- Modals & Glossary Drawer ---------------- */}
      {activeCoreObj && (
        <CoreTypeDetailModal
          profile={activeCoreObj}
          matchingEntries={dbByCore[activeCoreObj.type] ?? []}
          isOwner={isOwner}
          canPrev={activeCoreIdx > 0}
          canNext={activeCoreIdx >= 0 && activeCoreIdx < state.coreTypes.length - 1}
          onPrev={() => {
            if (activeCoreIdx > 0) setSelectedCoreType(state.coreTypes[activeCoreIdx - 1].type);
          }}
          onNext={() => {
            if (activeCoreIdx >= 0 && activeCoreIdx < state.coreTypes.length - 1) {
              setSelectedCoreType(state.coreTypes[activeCoreIdx + 1].type);
            }
          }}
          onClose={() => setSelectedCoreType(null)}
          onOpenGlossary={() => setGlossaryDrawer({ open: true, tab: 'glossary' })}
          onOpenDbEntry={onOpenEntry}
          onFilterCatalogByCore={(core) => {
            if (onFilterCatalogByCore) onFilterCatalogByCore(core);
            else onBrowseCatalog();
          }}
          onSave={handleSaveCoreType}
        />
      )}

      {activeWingObj && (
        <WingDetailModal
          wing={activeWingObj}
          matchingEntries={dbByWing[activeWingObj.code] ?? []}
          isOwner={isOwner}
          canPrev={activeWingIdx > 0}
          canNext={activeWingIdx >= 0 && activeWingIdx < state.wings.length - 1}
          onPrev={() => {
            if (activeWingIdx > 0) setSelectedWingCode(state.wings[activeWingIdx - 1].code);
          }}
          onNext={() => {
            if (activeWingIdx >= 0 && activeWingIdx < state.wings.length - 1) {
              setSelectedWingCode(state.wings[activeWingIdx + 1].code);
            }
          }}
          onClose={() => setSelectedWingCode(null)}
          onOpenGlossary={() => setGlossaryDrawer({ open: true, tab: 'glossary' })}
          onOpenDbEntry={onOpenEntry}
          onFilterCatalogByWing={(core, wing) => {
            if (onFilterCatalogByWing) onFilterCatalogByWing(core, wing);
            else onBrowseCatalog();
          }}
          onSave={handleSaveWing}
        />
      )}

      {activeInstinctObj && (
        <InstinctDetailModal
          drive={activeInstinctObj}
          matchingEntries={dbByInstinctDom[activeInstinctObj.id] ?? []}
          isOwner={isOwner}
          onClose={() => setSelectedInstinctId(null)}
          onOpenGlossary={() => setGlossaryDrawer({ open: true, tab: 'glossary' })}
          onOpenDbEntry={onOpenEntry}
          onFilterCatalogByInstinct={(inst) => {
            if (onFilterCatalogByInstinct) onFilterCatalogByInstinct(inst);
            else onBrowseCatalog();
          }}
          onSave={handleSaveInstinct}
        />
      )}

      {glossaryDrawer.open && (
        <GlossaryDrawer
          glossary={state.glossary}
          matrix={state.matrix}
          defaultGlossary={defaults.glossary}
          defaultMatrix={defaults.matrix}
          gutTriadsRationale={state.tritypes.gutTriadsRationale}
          initialTab={glossaryDrawer.tab}
          isOwner={isOwner}
          onSaveGlossaryTerm={handleSaveGlossaryTerm}
          onResetGlossaryTerm={handleResetGlossaryTerm}
          onSaveMatrixRow={handleSaveMatrixRow}
          onResetMatrixRow={handleResetMatrixRow}
          onSaveGutTriadsRationale={(nextRationale) =>
            commit(
              {
                ...state,
                tritypes: {
                  ...state.tritypes,
                  gutTriadsRationale: nextRationale,
                },
              },
              `Saved "${nextRationale.title}" section.`,
            )
          }
          onResetGutTriadsRationale={() =>
            commit(
              {
                ...state,
                tritypes: {
                  ...state.tritypes,
                  gutTriadsRationale: {
                    title: defaults.tritypes.gutTriadsRationale.title,
                    paragraphs: [...defaults.tritypes.gutTriadsRationale.paragraphs],
                  },
                },
              },
              `Restored default "${defaults.tritypes.gutTriadsRationale.title}" explanation.`,
            )
          }
          onClose={() => setGlossaryDrawer({ open: false, tab: 'glossary' })}
        />
      )}

      {editingCardDraft && (
        <div
          className="backdrop-enter fixed inset-0 z-[75] bg-black/70 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setEditingCardDraft(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-card-meta-title"
            className="modal-enter w-full max-w-md border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] surface-elevation overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Library Section
                </p>
                <h2
                  id="edit-card-meta-title"
                  className="mt-0.5 font-masthead text-xl font-bold text-[var(--text-primary)] leading-tight"
                >
                  Edit Card Name &amp; Icon
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingCardDraft(null)}
                aria-label="Close"
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.45} absoluteStrokeWidth />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 border border-[var(--border-line)] bg-[var(--bg-bar)]/50 p-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
                    <SiteIcon
                      slot={getLibraryCardSlot(editingCardDraft.id)}
                      className="w-6 h-6"
                      strokeWidth={1.4}
                    />
                  </span>
                  <div className="text-xs text-[var(--text-secondary)]">Card icon</div>
                </div>
                <button
                  type="button"
                  onClick={() => setIconPickerSlot(getLibraryCardSlot(editingCardDraft.id))}
                  className="h-8 px-3 font-mono text-[10.5px] uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                >
                  Change icon
                </button>
              </div>

              <label className="block space-y-1">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Title
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={editingCardDraft.label}
                  onChange={(e) =>
                    setEditingCardDraft({ ...editingCardDraft, label: e.target.value })
                  }
                  className="w-full h-9 px-3 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Subtitle
                </span>
                <input
                  type="text"
                  maxLength={100}
                  value={editingCardDraft.subtitle}
                  onChange={(e) =>
                    setEditingCardDraft({ ...editingCardDraft, subtitle: e.target.value })
                  }
                  className="w-full h-9 px-3 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Short Mobile Tab Label
                </span>
                <input
                  type="text"
                  maxLength={32}
                  value={editingCardDraft.short}
                  onChange={(e) =>
                    setEditingCardDraft({ ...editingCardDraft, short: e.target.value })
                  }
                  className="w-full h-9 px-3 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-sm text-[var(--text-primary)]"
                />
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleResetCardMeta(editingCardDraft.id)}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" strokeWidth={1.45} absoluteStrokeWidth />
                Reset
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCardDraft(null)}
                  className="h-8 px-3 font-mono text-[10.5px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!editingCardDraft.label.trim()}
                  onClick={() => handleSaveCardMeta(editingCardDraft)}
                  className="h-8 px-4 font-mono text-[10.5px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {iconPickerSlot && (
        <IconPickerModal
          slotId={iconPickerSlot}
          currentValue={iconOverrides[iconPickerSlot] ?? SLOT_MAP[iconPickerSlot].defaultValue}
          onSelect={(val) => {
            void saveIconOverride(iconPickerSlot, val)
              .then(() => {
                setError(null);
                setNotice('Updated the shared site icon.');
              })
              .catch((saveError: unknown) => {
                setNotice(null);
                setError(
                  saveError instanceof Error
                    ? saveError.message
                    : 'Could not save the icon change. Please try again.',
                );
              });
          }}
          onReset={() => {
            void resetIconOverride(iconPickerSlot)
              .then(() => {
                setError(null);
                setNotice('Restored the default shared site icon.');
              })
              .catch((resetError: unknown) => {
                setNotice(null);
                setError(
                  resetError instanceof Error
                    ? resetError.message
                    : 'Could not reset the icon. Please try again.',
                );
              });
          }}
          onClose={() => setIconPickerSlot(null)}
        />
      )}
    </section>
  );
}
