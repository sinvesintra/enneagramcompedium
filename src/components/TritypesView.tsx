import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  LayoutGrid,
  Link2,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildTrifixExportPayload,
  clearTrifixContentOverrides,
  getDefaultTrifixContent,
  loadTrifixContentState,
  parseTrifixImportPayload,
  sanitizeGutTriadsRationale,
  saveTrifixContentState,
  type GutTriadsRationale,
  type TrifixContentState,
  type TrifixCenterOverviewItem,
} from '../lib/trifixContentStore';
import {
  CENTER_OVERVIEW,
  FIX_LENS_MAP,
  GUT_FIXES,
  HEAD_FIXES,
  HEART_FIXES,
  POINT_GIFT_ISSUE_LIST,
  SCHOOL_DIVERGENCE_NOTE,
  getOrderedTritypeBreakdown,
  getTritypePermutations,
  matchesTritypeSearch,
  normalizeTrifixToTritype,
  type GlossaryTerm,
  type GutFix,
  type GutGroupMeta,
  type HeadFix,
  type HeartFix,
  type TritypeProfile,
  type PointGiftIssue,
} from '../lib/tritypes';
import { formatCoreWing, formatTrifix } from '../lib/validation';
import { TRIFIX_HUB_FAQS } from '../lib/seoContent';
import type { CoreType, EnneagramEntry } from '../types/enneagram';
import { EditorialPageHeader } from './EditorialHeader';
import { PortraitImage } from './PortraitImage';

type TritypeLayoutMode = 'grid' | 'ledger';
type TritypeSortMode = 'code' | 'most' | 'gaps';
type GlossaryCenterFilter = 'all' | 'Gut' | 'Heart' | 'Head';
type GlossaryRoleFilter = 'all' | 'Virtue' | 'Fixation';

const GUIDE_STORAGE_KEY = 'enneagram-tritype-guide-open';
const GLOSSARY_STORAGE_KEY = 'enneagram-trifix-glossary-open';
const LAYOUT_STORAGE_KEY = 'enneagram-tritype-layout';

function readStoredBoolean(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function readStoredLayout(): TritypeLayoutMode {
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (raw === 'grid' || raw === 'ledger') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'grid';
}

function setUrlTritypeParams(code: string | null, stacking: string | null): void {
  try {
    const url = new URL(window.location.href);
    if (code) {
      url.searchParams.set('view', 'trifix');
      url.searchParams.set('trifix', code);
      url.searchParams.delete('tritype');
      if (stacking) {
        url.searchParams.set('stack', stacking);
      } else {
        url.searchParams.delete('stack');
      }
    } else {
      url.searchParams.delete('trifix');
      url.searchParams.delete('tritype');
      url.searchParams.delete('stack');
    }
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignore history API restrictions
  }
}

interface TritypesViewProps {
  entries: EnneagramEntry[];
  canEdit?: boolean;
  isOwner?: boolean;
  embeddedInLibrary?: boolean;
  externalContent?: TrifixContentState;
  onExternalContentChange?: (next: TrifixContentState, message?: string) => void;
  onUpdateUrlParams?: (code: string | null, stacking: string | null) => void;
  initialTritypeCode?: string | null;
  initialStacking?: string | null;
  onOpenEntry: (entry: EnneagramEntry) => void;
  onLogTritype?: (trifix: string) => void;
  onFilterCatalogByTrifix?: (trifix: string) => void;
}

export function TritypesView({
  entries,
  canEdit = false,
  isOwner = false,
  embeddedInLibrary = false,
  externalContent,
  onExternalContentChange,
  onUpdateUrlParams,
  initialTritypeCode = null,
  initialStacking = null,
  onOpenEntry,
  onLogTritype,
  onFilterCatalogByTrifix,
}: TritypesViewProps) {
  const initialLoaded = useMemo(() => loadTrifixContentState(), []);
  const [localContent, setLocalContent] = useState<TrifixContentState>(initialLoaded.content);
  const content = externalContent ?? localContent;
  const [hasOverrides, setHasOverrides] = useState<boolean>(initialLoaded.hasOverrides);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState('');
  const [gutFilter, setGutFilter] = useState<GutFix | 'all'>('all');
  const [heartFilter, setHeartFilter] = useState<HeartFix | 'all'>('all');
  const [headFilter, setHeadFilter] = useState<HeadFix | 'all'>('all');
  const [onlyWithEntries, setOnlyWithEntries] = useState(false);
  const [sortMode, setSortMode] = useState<TritypeSortMode>('code');
  const [layoutMode, setLayoutMode] = useState<TritypeLayoutMode>(() => readStoredLayout());
  const [guideOpen, setGuideOpen] = useState<boolean>(() =>
    readStoredBoolean(GUIDE_STORAGE_KEY, false),
  );
  const [glossaryOpen, setGlossaryOpen] = useState<boolean>(() =>
    readStoredBoolean(GLOSSARY_STORAGE_KEY, true),
  );
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [glossaryCenter, setGlossaryCenter] = useState<GlossaryCenterFilter>('all');
  const [glossaryRole, setGlossaryRole] = useState<GlossaryRoleFilter>('all');
  const [editingGlossaryId, setEditingGlossaryId] = useState<string | null>(null);
  const [glossaryDraft, setGlossaryDraft] = useState('');

  const [editingGut, setEditingGut] = useState<GutFix | null>(null);
  const [gutDraft, setGutDraft] = useState<GutGroupMeta | null>(null);

  const [editingRationale, setEditingRationale] = useState(false);
  const [rationaleTitleDraft, setRationaleTitleDraft] = useState('');
  const [rationaleBodyDraft, setRationaleBodyDraft] = useState('');

  const [editingReferenceTable, setEditingReferenceTable] = useState(false);
  const [refTableDraftCenters, setRefTableDraftCenters] = useState<TrifixCenterOverviewItem[]>([]);
  const [refTableDraftPoints, setRefTableDraftPoints] = useState<PointGiftIssue[]>([]);
  const [refTableDraftDivergence, setRefTableDraftDivergence] = useState('');

  const [editingPointCore, setEditingPointCore] = useState<CoreType | null>(null);
  const [pointDraft, setPointDraft] = useState<PointGiftIssue | null>(null);

  const [editingCenterId, setEditingCenterId] = useState<'Gut' | 'Heart' | 'Head' | null>(null);
  const [centerDraft, setCenterDraft] = useState<TrifixCenterOverviewItem | null>(null);

  const [editingDivergence, setEditingDivergence] = useState(false);
  const [divergenceDraft, setDivergenceDraft] = useState('');

  function handleSaveReferenceTable() {
    const next: TrifixContentState = {
      ...content,
      centerOverview: refTableDraftCenters,
      pointReference: refTableDraftPoints,
      schoolDivergenceNote: refTableDraftDivergence.trim() || SCHOOL_DIVERGENCE_NOTE,
    };
    commitContent(next, 'Updated Point 1 to 9 Virtue / Fixation reference table & center mechanics.');
    setEditingReferenceTable(false);
  }

  function handleSavePoint(core: CoreType) {
    if (!pointDraft) return;
    const next: TrifixContentState = {
      ...content,
      pointReference: content.pointReference.map((p) =>
        p.core === core ? { ...pointDraft } : p,
      ),
    };
    commitContent(next, `Updated Point ${core} virtue and fixation reading.`);
    setEditingPointCore(null);
    setPointDraft(null);
  }

  function handleResetPoint(core: CoreType) {
    const fallback = defaults.pointReference.find((p) => p.core === core);
    if (!fallback) return;
    const next: TrifixContentState = {
      ...content,
      pointReference: content.pointReference.map((p) =>
        p.core === core ? { ...fallback } : p,
      ),
    };
    commitContent(next, `Restored default Point ${core} reading.`);
    setEditingPointCore(null);
    setPointDraft(null);
  }

  function handleSaveCenter(id: 'Gut' | 'Heart' | 'Head') {
    if (!centerDraft) return;
    const next: TrifixContentState = {
      ...content,
      centerOverview: content.centerOverview.map((c) =>
        c.id === id ? { ...centerDraft } : c,
      ),
    };
    commitContent(next, `Updated ${id} Center overview.`);
    setEditingCenterId(null);
    setCenterDraft(null);
  }

  function handleResetCenter(id: 'Gut' | 'Heart' | 'Head') {
    const fallback = defaults.centerOverview.find((c) => c.id === id);
    if (!fallback) return;
    const next: TrifixContentState = {
      ...content,
      centerOverview: content.centerOverview.map((c) =>
        c.id === id ? { ...fallback } : c,
      ),
    };
    commitContent(next, `Restored default ${id} Center overview.`);
    setEditingCenterId(null);
    setCenterDraft(null);
  }

  function handleSaveDivergence() {
    const next: TrifixContentState = {
      ...content,
      schoolDivergenceNote: divergenceDraft.trim() || SCHOOL_DIVERGENCE_NOTE,
    };
    commitContent(next, 'Updated school divergence note.');
    setEditingDivergence(false);
  }

  function handleResetDivergence() {
    const next: TrifixContentState = {
      ...content,
      schoolDivergenceNote: SCHOOL_DIVERGENCE_NOTE,
    };
    commitContent(next, 'Restored default school divergence note.');
    setEditingDivergence(false);
    setDivergenceDraft(SCHOOL_DIVERGENCE_NOTE);
  }

  const [selectedCode, setSelectedCode] = useState<string | null>(() => {
    if (!initialTritypeCode) return null;
    const normalized = normalizeTrifixToTritype(initialTritypeCode);
    return normalized && content.profiles.some((p) => p.code === normalized)
      ? normalized
      : null;
  });
  const [selectedStacking, setSelectedStacking] = useState<string | null>(
    () => initialStacking ?? null,
  );
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!initialTritypeCode) {
      setSelectedCode(null);
      return;
    }
    const normalized = normalizeTrifixToTritype(initialTritypeCode);
    if (normalized && content.profiles.some((p) => p.code === normalized)) {
      setSelectedCode(normalized);
    }
  }, [initialTritypeCode, content.profiles]);

  useEffect(() => {
    setSelectedStacking(initialStacking ?? null);
  }, [initialStacking]);

  const defaults = useMemo(() => getDefaultTrifixContent(), []);

  useEffect(() => {
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, String(guideOpen));
    } catch {
      // Ignore storage errors
    }
  }, [guideOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(GLOSSARY_STORAGE_KEY, String(glossaryOpen));
    } catch {
      // Ignore storage errors
    }
  }, [glossaryOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, layoutMode);
    } catch {
      // Ignore storage errors
    }
  }, [layoutMode]);

  useEffect(() => {
    if (embeddedInLibrary) {
      onUpdateUrlParams?.(selectedCode, selectedCode ? selectedStacking : null);
    } else {
      setUrlTritypeParams(selectedCode, selectedCode ? selectedStacking : null);
    }
  }, [embeddedInLibrary, onUpdateUrlParams, selectedCode, selectedStacking]);

  useEffect(() => {
    return () => {
      if (embeddedInLibrary) {
        onUpdateUrlParams?.(null, null);
      } else {
        setUrlTritypeParams(null, null);
      }
    };
  }, [embeddedInLibrary, onUpdateUrlParams]);

  function commitContent(next: TrifixContentState, message?: string) {
    if (onExternalContentChange) {
      onExternalContentChange(next, message);
      setError(null);
      return;
    }
    setLocalContent(next);
    saveTrifixContentState(next);
    setHasOverrides(true);
    setError(null);
    if (message) {
      setNotice(message);
    }
  }

  function handleExportJson() {
    try {
      const payload = buildTrifixExportPayload(content);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `enneagram-trifix-virtue-fixation-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError(null);
      setNotice('Exported 27 Trifix stems, Gut triad headers, and 18-term glossary as JSON.');
    } catch {
      setError('Could not generate the JSON export file.');
    }
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseTrifixImportPayload(text);
      commitContent(
        parsed,
        'Imported Trifix, Gut triad, and glossary content into this browser.',
      );
      setEditingGut(null);
      setGutDraft(null);
      setEditingRationale(false);
      setEditingGlossaryId(null);
    } catch {
      setNotice(null);
      setError('Import failed: please select a valid Trifix JSON export file.');
    }
  }

  function handleRestoreDefaults() {
    const restored = clearTrifixContentOverrides();
    if (onExternalContentChange) {
      onExternalContentChange(
        restored,
        'Restored default Gut triads, 27 Trifix stems, and 18 glossary definitions.',
      );
    } else {
      setLocalContent(restored);
      setHasOverrides(false);
      setNotice('Restored default Gut triads, 27 Trifix stems, and 18 glossary definitions.');
    }
    setResetConfirmOpen(false);
    setEditingGut(null);
    setGutDraft(null);
    setEditingRationale(false);
    setEditingGlossaryId(null);
    setError(null);
  }

  function handleSaveRationale() {
    const paragraphs = rationaleBodyDraft
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const cleaned = sanitizeGutTriadsRationale({
      title: rationaleTitleDraft,
      paragraphs:
        paragraphs.length > 0
          ? paragraphs
          : rationaleBodyDraft
              .split(/\n/)
              .map((p) => p.trim())
              .filter(Boolean),
    });
    commitContent(
      {
        ...content,
        gutTriadsRationale: cleaned,
      },
      `Saved "${cleaned.title}" section.`,
    );
    setEditingRationale(false);
  }

  function handleResetRationale() {
    const fallback: GutTriadsRationale = {
      title: defaults.gutTriadsRationale.title,
      paragraphs: [...defaults.gutTriadsRationale.paragraphs],
    };
    commitContent(
      {
        ...content,
        gutTriadsRationale: fallback,
      },
      `Restored default "${fallback.title}" explanation.`,
    );
    setEditingRationale(false);
  }

  function handleSaveGutMeta(gut: GutFix) {
    if (!gutDraft) return;
    const cleaned: GutGroupMeta = {
      title: gutDraft.title.trim() || defaults.gutMeta[gut].title,
      subtitle: gutDraft.subtitle.trim() || defaults.gutMeta[gut].subtitle,
      coreTension: gutDraft.coreTension.trim() || defaults.gutMeta[gut].coreTension,
      relationalPosture:
        gutDraft.relationalPosture.trim() || defaults.gutMeta[gut].relationalPosture,
      signatureBlindSpot:
        gutDraft.signatureBlindSpot.trim() || defaults.gutMeta[gut].signatureBlindSpot,
    };
    commitContent(
      {
        ...content,
        gutMeta: {
          ...content.gutMeta,
          [gut]: cleaned,
        },
      },
      `Saved ${cleaned.title} header overview.`,
    );
    setEditingGut(null);
    setGutDraft(null);
  }

  function handleResetGutMeta(gut: GutFix) {
    const fallback = defaults.gutMeta[gut];
    commitContent(
      {
        ...content,
        gutMeta: {
          ...content.gutMeta,
          [gut]: { ...fallback },
        },
      },
      `Restored default overview for ${fallback.title}.`,
    );
    setEditingGut(null);
    setGutDraft(null);
  }

  function handleSaveProfile(updated: TritypeProfile) {
    commitContent(
      {
        ...content,
        profiles: content.profiles.map((p) => (p.code === updated.code ? updated : p)),
      },
      `Saved stem ${updated.code} (${updated.title}).`,
    );
  }

  function handleResetProfile(code: string) {
    const fallback = defaults.profiles.find((p) => p.code === code);
    if (!fallback) return;
    commitContent(
      {
        ...content,
        profiles: content.profiles.map((p) => (p.code === code ? { ...fallback } : p)),
      },
      `Restored default content for stem ${code}.`,
    );
  }

  function handleSaveGlossaryTerm(termId: string) {
    const trimmed = glossaryDraft.trim();
    if (!trimmed) return;
    commitContent(
      {
        ...content,
        glossary: content.glossary.map((group) => ({
          ...group,
          terms: group.terms.map((t) =>
            t.id === termId ? { ...t, definition: trimmed } : t,
          ),
        })),
      },
      'Updated glossary definition.',
    );
    setEditingGlossaryId(null);
    setGlossaryDraft('');
  }

  function handleResetGlossaryTerm(termId: string) {
    let defaultDef: string | null = null;
    for (const group of defaults.glossary) {
      const hit = group.terms.find((t) => t.id === termId);
      if (hit) {
        defaultDef = hit.definition;
        break;
      }
    }
    if (!defaultDef) return;
    commitContent(
      {
        ...content,
        glossary: content.glossary.map((group) => ({
          ...group,
          terms: group.terms.map((t) =>
            t.id === termId ? { ...t, definition: defaultDef! } : t,
          ),
        })),
      },
      'Restored default glossary definition.',
    );
    setEditingGlossaryId(null);
    setGlossaryDraft('');
  }

  const publishedEntriesByTritype = useMemo(() => {
    const map = new Map<string, EnneagramEntry[]>();
    for (const entry of entries) {
      if (entry.visibility !== 'published' || entry.category === 'Fictional Characters') continue;
      const normalized = normalizeTrifixToTritype(entry.trifix);
      if (!normalized) continue;
      const list = map.get(normalized);
      if (list) {
        list.push(entry);
      } else {
        map.set(normalized, [entry]);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return map;
  }, [entries]);

  const stats = useMemo(() => {
    let totalRecords = 0;
    let coveredArchetypes = 0;
    let maxRecords = 0;
    for (const profile of content.profiles) {
      const count = publishedEntriesByTritype.get(profile.code)?.length ?? 0;
      totalRecords += count;
      if (count > 0) coveredArchetypes += 1;
      if (count > maxRecords) maxRecords = count;
    }
    return { totalRecords, coveredArchetypes, maxRecords };
  }, [content.profiles, publishedEntriesByTritype]);

  const stackingStatsByCode = useMemo(() => {
    const map = new Map<
      string,
      { coveredStackings: number; topStacking: string | null; topCount: number }
    >();
    for (const profile of content.profiles) {
      const list = publishedEntriesByTritype.get(profile.code) ?? [];
      const counts = new Map<string, number>();
      for (const entry of list) {
        const key = entry.trifix.trim();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      let topStacking: string | null = null;
      let topCount = 0;
      for (const [stack, count] of counts.entries()) {
        if (count > topCount || (count === topCount && topStacking && stack < topStacking)) {
          topStacking = stack;
          topCount = count;
        }
      }
      map.set(profile.code, {
        coveredStackings: counts.size,
        topStacking,
        topCount,
      });
    }
    return map;
  }, [content.profiles, publishedEntriesByTritype]);

  const fixCounts = useMemo(() => {
    const gut: Record<GutFix, number> = { '1': 0, '8': 0, '9': 0 };
    const heart: Record<HeartFix, number> = { '2': 0, '3': 0, '4': 0 };
    const head: Record<HeadFix, number> = { '5': 0, '6': 0, '7': 0 };
    for (const profile of content.profiles) {
      const hasEntries = (publishedEntriesByTritype.get(profile.code)?.length ?? 0) > 0;
      if (onlyWithEntries && !hasEntries) continue;
      if (
        (heartFilter === 'all' || profile.heart === heartFilter) &&
        (headFilter === 'all' || profile.head === headFilter)
      ) {
        gut[profile.gut] += 1;
      }
      if (
        (gutFilter === 'all' || profile.gut === gutFilter) &&
        (headFilter === 'all' || profile.head === headFilter)
      ) {
        heart[profile.heart] += 1;
      }
      if (
        (gutFilter === 'all' || profile.gut === gutFilter) &&
        (heartFilter === 'all' || profile.heart === heartFilter)
      ) {
        head[profile.head] += 1;
      }
    }
    return { gut, heart, head };
  }, [content.profiles, publishedEntriesByTritype, onlyWithEntries, gutFilter, heartFilter, headFilter]);

  const filteredProfiles = useMemo(() => {
    const matched = content.profiles.filter((profile) => {
      if (gutFilter !== 'all' && profile.gut !== gutFilter) return false;
      if (heartFilter !== 'all' && profile.heart !== heartFilter) return false;
      if (headFilter !== 'all' && profile.head !== headFilter) return false;
      if (onlyWithEntries && !(publishedEntriesByTritype.get(profile.code)?.length ?? 0)) {
        return false;
      }
      return matchesTritypeSearch(profile, query);
    });

    if (sortMode === 'most') {
      return [...matched].sort((a, b) => {
        const diff =
          (publishedEntriesByTritype.get(b.code)?.length ?? 0) -
          (publishedEntriesByTritype.get(a.code)?.length ?? 0);
        return diff !== 0 ? diff : a.code.localeCompare(b.code);
      });
    }
    if (sortMode === 'gaps') {
      return [...matched].sort((a, b) => {
        const diff =
          (publishedEntriesByTritype.get(a.code)?.length ?? 0) -
          (publishedEntriesByTritype.get(b.code)?.length ?? 0);
        return diff !== 0 ? diff : a.code.localeCompare(b.code);
      });
    }
    return matched;
  }, [
    content.profiles,
    query,
    gutFilter,
    heartFilter,
    headFilter,
    onlyWithEntries,
    sortMode,
    publishedEntriesByTritype,
  ]);

  const filteredGlossaryGroups = useMemo(() => {
    const needle = glossaryQuery.trim().toLowerCase();
    return content.glossary
      .filter((group) => glossaryCenter === 'all' || group.center === glossaryCenter)
      .map((group) => ({
        ...group,
        terms: group.terms.filter((term) => {
          if (glossaryRole !== 'all' && term.role !== glossaryRole) return false;
          if (!needle) return true;
          return (
            term.term.toLowerCase().includes(needle) ||
            term.point.includes(needle) ||
            term.role.toLowerCase().includes(needle) ||
            term.definition.toLowerCase().includes(needle) ||
            group.title.toLowerCase().includes(needle)
          );
        }),
      }))
      .filter((group) => group.terms.length > 0);
  }, [content.glossary, glossaryCenter, glossaryRole, glossaryQuery]);

  const filteredGlossaryCount = useMemo(
    () => filteredGlossaryGroups.reduce((sum, g) => sum + g.terms.length, 0),
    [filteredGlossaryGroups],
  );

  const hasActiveFilters =
    query.trim().length > 0 ||
    gutFilter !== 'all' ||
    heartFilter !== 'all' ||
    headFilter !== 'all' ||
    onlyWithEntries;

  const exactBuilderMatch = useMemo(() => {
    if (gutFilter === 'all' || heartFilter === 'all' || headFilter === 'all') return null;
    const code = [gutFilter, heartFilter, headFilter].sort().join('');
    return content.profiles.find((p) => p.code === code) ?? null;
  }, [content.profiles, gutFilter, heartFilter, headFilter]);

  const selectedProfile = useMemo(
    () => (selectedCode ? content.profiles.find((p) => p.code === selectedCode) ?? null : null),
    [content.profiles, selectedCode],
  );

  const navigationList = useMemo(() => {
    if (!selectedProfile) return filteredProfiles;
    return filteredProfiles.some((p) => p.code === selectedProfile.code)
      ? filteredProfiles
      : content.profiles;
  }, [filteredProfiles, selectedProfile, content.profiles]);

  const selectedIndex = selectedProfile
    ? navigationList.findIndex((p) => p.code === selectedProfile.code)
    : -1;

  function openProfile(code: string, trigger?: HTMLElement | null, stacking: string | null = null) {
    if (trigger) lastTriggerRef.current = trigger;
    setSelectedCode(code);
    setSelectedStacking(stacking);
  }

  function closeProfile() {
    setSelectedCode(null);
    setSelectedStacking(null);
    const trigger = lastTriggerRef.current;
    if (trigger) {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }

  function resetFilters() {
    setQuery('');
    setGutFilter('all');
    setHeartFilter('all');
    setHeadFilter('all');
    setOnlyWithEntries(false);
    setSortMode('code');
  }

  useEffect(() => {
    if (!selectedProfile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTypingTarget =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTypingTarget) return;

      if (e.key === 'Escape') {
        closeProfile();
      } else if (e.key === 'ArrowLeft' && selectedIndex > 0) {
        setSelectedCode(navigationList[selectedIndex - 1].code);
        setSelectedStacking(null);
      } else if (
        e.key === 'ArrowRight' &&
        selectedIndex >= 0 &&
        selectedIndex < navigationList.length - 1
      ) {
        setSelectedCode(navigationList[selectedIndex + 1].code);
        setSelectedStacking(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedProfile, selectedIndex, navigationList]);

  function renderCard(profile: TritypeProfile) {
    const matches = publishedEntriesByTritype.get(profile.code) ?? [];
    const count = matches.length;
    const isEmpty = count === 0;
    const meta = stackingStatsByCode.get(profile.code);
    const densityPct =
      stats.maxRecords > 0 && count > 0 ? Math.max(8, Math.round((count / stats.maxRecords) * 100)) : 0;
    const hoverTooltip = `${profile.code} · ${profile.title}\nFormula: ${profile.giftIssueFormula}\nVirtue: ${profile.giftSummary}\nFixation: ${profile.issueSummary}\nCore Friction: ${profile.coreFriction}`;

    return (
      <button
        key={profile.code}
        type="button"
        title={hoverTooltip}
        onClick={(e) => openProfile(profile.code, e.currentTarget)}
        className={`relative card-surface group text-left border p-4 sm:p-5 min-h-[218px] flex flex-col justify-between transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
          isEmpty
            ? 'border-[var(--border-line)] bg-[var(--bg-section)]/65 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
            : 'border-[var(--card-border)] bg-[var(--bg-surface)] hover:border-[var(--card-border-hover)] hover:bg-[var(--bg-hover)]/35'
        }`}
      >
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <span
              className={`font-mono text-2xl sm:text-[26px] font-medium tracking-tight tabular-nums leading-tight transition-colors ${
                isEmpty
                  ? 'text-[var(--text-muted)] group-hover:text-[var(--accent-text)]'
                  : 'text-[var(--accent-text)] group-hover:text-[var(--text-primary)]'
              }`}
            >
              {profile.code}
            </span>
            {isEmpty ? (
              <span
                className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums"
                aria-label="0 records"
              >
                0
              </span>
            ) : (
              <span
                className="font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums"
                title={`${count} published ${count === 1 ? 'record' : 'records'}`}
              >
                {count}
              </span>
            )}
          </div>

          <h3 className="mt-2.5 font-masthead text-[17px] sm:text-[18px] font-bold text-[var(--text-primary)] leading-[1.2] text-left break-words">
            {profile.title}
          </h3>
          <p className="mt-1.5 font-mono text-[10.5px] text-[var(--accent-text)]/90 text-left leading-[1.45]">
            {profile.giftIssueFormula}
          </p>

          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-line)]/70 space-y-1.5 text-[12px] leading-[1.45]">
            <p className="text-[var(--text-secondary)]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] mr-1.5">
                Virtue
              </span>
              {profile.giftSummary}
            </p>
            <p className="text-[var(--text-muted)]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mr-1.5">
                Fixation
              </span>
              {profile.issueSummary}
            </p>
          </div>
        </div>

        <div className="mt-3.5 pt-2.5 border-t border-[var(--border-line)] flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-muted)] tabular-nums">
            {isEmpty
              ? 'Unlogged'
              : `${meta?.coveredStackings ?? 0} of 6 stackings`}
          </span>

          <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-text)] group-hover:translate-x-0.5 transition-transform shrink-0">
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {densityPct > 0 && (
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[2px] bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${densityPct}%` }}
          />
        )}
      </button>
    );
  }

  function renderLedger(list: TritypeProfile[]) {
    return (
      <div className="mt-4 border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-[var(--border-line)] bg-[var(--bg-bar)] font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <th className="py-2.5 px-4 font-medium w-20">Stem</th>
              <th className="py-2.5 px-4 font-medium">Title &amp; Virtue/Fixation Formula</th>
              <th className="py-2.5 px-4 font-medium">Friction Loop</th>
              <th className="py-2.5 px-4 font-medium w-28">Top Order</th>
              <th className="py-2.5 px-4 font-medium w-24">Vectors</th>
              <th className="py-2.5 px-4 font-medium text-right w-36">Records</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-line)] text-sm">
            {list.map((profile) => {
              const count = publishedEntriesByTritype.get(profile.code)?.length ?? 0;
              const isEmpty = count === 0;
              const meta = stackingStatsByCode.get(profile.code);
              const densityPct =
                stats.maxRecords > 0 && count > 0
                  ? Math.max(6, Math.round((count / stats.maxRecords) * 100))
                  : 0;
              const rowTooltip = `Virtue: ${profile.giftSummary}\nFixation: ${profile.issueSummary}\nDistinction: ${profile.operationalDistinction}`;

              return (
                <tr
                  key={profile.code}
                  title={rowTooltip}
                  className={`transition-colors hover:bg-[var(--bg-hover)]/45 ${
                    isEmpty ? 'bg-[var(--bg-section)]/40' : ''
                  }`}
                >
                  <td className="py-3 px-4 font-mono text-sm font-medium tabular-nums align-top">
                    <button
                      type="button"
                      onClick={(e) => openProfile(profile.code, e.currentTarget)}
                      className={`hover:underline cursor-pointer ${
                        isEmpty ? 'text-[var(--text-muted)]' : 'text-[var(--accent-text)]'
                      }`}
                    >
                      {profile.code}
                    </button>
                  </td>
                  <td className="py-3 px-4 align-top">
                    <button
                      type="button"
                      onClick={(e) => openProfile(profile.code, e.currentTarget)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="font-serif text-[15px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors leading-snug">
                        {profile.title}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--accent-text)] mt-0.5 leading-snug">
                        {profile.giftIssueFormula}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] leading-relaxed mt-1">
                        {profile.operationalDistinction}
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11.5px] text-[var(--text-secondary)] align-top">
                    {profile.frictionLoop}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[var(--text-primary)] tabular-nums align-top">
                    {meta?.topStacking ? `${meta.topStacking} (${meta.topCount})` : 'None'}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[var(--text-muted)] tabular-nums align-top">
                    {meta?.coveredStackings ?? 0} / 6
                  </td>
                  <td className="py-3 px-4 align-top">
                    <div className="flex items-center justify-end gap-3">
                      <div className="w-20 h-1.5 bg-[var(--bg-muted)] overflow-hidden shrink-0">
                        {densityPct > 0 && (
                          <div
                            className="h-full bg-[var(--accent)]"
                            style={{ width: `${densityPct}%` }}
                          />
                        )}
                      </div>
                      <span
                        className={`font-mono text-xs tabular-nums w-6 text-right ${
                          isEmpty ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)] font-medium'
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  function renderGlossaryTerm(term: GlossaryTerm) {
    const isEditing = editingGlossaryId === term.id;
    return (
      <div
        key={term.id}
        className="bg-[var(--bg-surface)] p-3.5 sm:p-4 flex flex-col justify-between gap-2"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-serif text-[15px] font-semibold text-[var(--text-primary)] leading-snug">
                {term.term} ({term.point})
              </span>
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.12em] ${
                  term.role === 'Virtue'
                    ? 'text-[var(--accent-text)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {term.role}
              </span>
            </div>
            {isOwner && !isEditing && (
              <button
                type="button"
                onClick={() => {
                  setEditingGlossaryId(term.id);
                  setGlossaryDraft(term.definition);
                }}
                className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--accent-text)] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Pencil className="w-3 h-3" />
                Edit
              </button>
            )}
          </div>

          {isEditing ? (
            <div className="mt-2 space-y-2">
              <textarea
                value={glossaryDraft}
                onChange={(e) => setGlossaryDraft(e.target.value)}
                rows={3}
                aria-label={`Edit definition for ${term.term}`}
                className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveGlossaryTerm(term.id)}
                  className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingGlossaryId(null);
                    setGlossaryDraft('');
                  }}
                  className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleResetGlossaryTerm(term.id)}
                  className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Reset default
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-1.5 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
              {term.definition}
            </p>
          )}
        </div>
      </div>
    );
  }

  const exactMatchCount = exactBuilderMatch
    ? publishedEntriesByTritype.get(exactBuilderMatch.code)?.length ?? 0
    : 0;
  const shouldGroupByGut = sortMode === 'code' && !hasActiveFilters && layoutMode === 'grid';

  const Wrapper: 'div' | 'section' = embeddedInLibrary ? 'div' : 'section';
  const wrapperClass = embeddedInLibrary
    ? 'space-y-5'
    : 'max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 sm:py-8';

  return (
    <Wrapper className={wrapperClass}>
      {embeddedInLibrary ? (
        <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              27 Trifix Stems &amp; Gut Triads
            </p>
            <h2 className="font-masthead text-2xl font-bold text-[var(--text-primary)] leading-tight">
              The 27 Trifix
            </h2>
            <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
              One point from each center (Gut, Heart, and Head), organized across three Gut triads with Virtue and Fixation terminology, lead-order nuances, and stress vs. integration notes.
            </p>
          </div>
          <div className="flex items-stretch border border-[var(--border-line)] bg-[var(--bg-bar)] divide-x divide-[var(--border-line)] shrink-0 self-start md:self-auto">
            <div className="px-4 py-2.5 text-center">
              <div className="font-mono text-lg font-medium text-[var(--accent-text)] tabular-nums leading-tight">
                27
              </div>
              <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Stems
              </div>
            </div>
            <div className="px-4 py-2.5 text-center">
              <div className="font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums leading-tight">
                {stats.coveredArchetypes}/27
              </div>
              <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Logged
              </div>
            </div>
            <div className="px-4 py-2.5 text-center">
              <div className="font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums leading-tight">
                {stats.totalRecords}
              </div>
              <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Records
              </div>
            </div>
          </div>
        </div>
      ) : (
        <EditorialPageHeader
          kicker="Section II · 27 Trifix Stems"
          title="The 27 Trifix"
          description="One point from each center (Gut, Heart, and Head), encoded by functional virtue and structural fixation across 27 stems and 162 lead-order vectors."
          actions={
            <div className="flex items-stretch border border-[var(--border-line)] bg-[var(--bg-bar)] divide-x divide-[var(--border-line)] shrink-0">
              <div className="px-4 py-2.5 text-center">
                <div className="font-mono text-lg font-medium text-[var(--accent-text)] tabular-nums leading-tight">
                  27
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Stems
                </div>
              </div>
              <div className="px-4 py-2.5 text-center">
                <div className="font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums leading-tight">
                  {stats.coveredArchetypes}/27
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Logged
                </div>
              </div>
              <div className="px-4 py-2.5 text-center">
                <div className="font-mono text-lg font-medium text-[var(--text-primary)] tabular-nums leading-tight">
                  {stats.totalRecords}
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Records
                </div>
              </div>
            </div>
          }
        />
      )}

      {/* Why Gut Triads Explanatory Block */}
      <article className="mt-4 border border-[var(--border-line)] border-l-2 border-l-[var(--accent)] bg-[var(--bg-surface)]">
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/65 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
              Structural Rationale · Gut-Anchored Grouping
            </p>
            <h3 className="mt-0.5 font-masthead text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-tight">
              {content.gutTriadsRationale.title}
            </h3>
          </div>
          {isOwner && !editingRationale && (
            <button
              type="button"
              onClick={() => {
                setRationaleTitleDraft(content.gutTriadsRationale.title);
                setRationaleBodyDraft(content.gutTriadsRationale.paragraphs.join('\n\n'));
                setEditingRationale(true);
              }}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] cursor-pointer shrink-0"
            >
              <Pencil className="w-3 h-3" />
              Edit
            </button>
          )}
        </div>

        <div className="p-4 sm:p-5">
          {isOwner && editingRationale ? (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Heading
                </span>
                <input
                  type="text"
                  value={rationaleTitleDraft}
                  onChange={(e) => setRationaleTitleDraft(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-serif font-semibold bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Paragraphs (separate paragraphs with a blank line)
                </span>
                <textarea
                  rows={6}
                  value={rationaleBodyDraft}
                  onChange={(e) => setRationaleBodyDraft(e.target.value)}
                  className="w-full p-2.5 text-sm bg-[var(--bg-input)] border border-[var(--border-strong)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveRationale}
                  className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingRationale(false)}
                  className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResetRationale}
                  className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restore default
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
              {content.gutTriadsRationale.paragraphs.map((paragraph, idx) => {
                const isLast =
                  idx === content.gutTriadsRationale.paragraphs.length - 1 &&
                  content.gutTriadsRationale.paragraphs.length >= 3;
                return (
                  <p
                    key={idx}
                    className={`font-serif text-[13.5px] sm:text-sm leading-[1.65] ${
                      isLast
                        ? 'text-[var(--text-muted)] lg:border-l lg:border-[var(--border-line)] lg:pl-5'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {paragraph}
                  </p>
                );
              })}
            </div>
          )}
        </div>
      </article>

      {/* Collapsible Virtue/Fixation Reference Table & Center Mechanics */}
      <div className="mt-5 border border-[var(--border-line)] bg-[var(--bg-bar)]">
        <div className="w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 bg-[var(--bg-bar)]">
          <button
            type="button"
            onClick={() => setGuideOpen((prev) => !prev)}
            aria-expanded={guideOpen}
            className="flex-1 flex items-center justify-between gap-4 text-left hover:opacity-85 transition-opacity cursor-pointer"
          >
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Point 1 to 9 Virtue / Fixation Reference Table &amp; Center Mechanics
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                3 centers × 3 points = 27 stems · ordered lead vectors &amp; cross-ideator notes
              </span>
            </div>
            {guideOpen ? (
              <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            )}
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setRefTableDraftCenters(content.centerOverview.map((c) => ({ ...c })));
                setRefTableDraftPoints(content.pointReference.map((p) => ({ ...p })));
                setRefTableDraftDivergence(content.schoolDivergenceNote);
                setEditingReferenceTable(true);
              }}
              className="h-7 px-2.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            >
              <Pencil className="w-3 h-3" />
              Edit Table &amp; Mechanics
            </button>
          )}
        </div>

        {guideOpen && (
          <div className="border-t border-[var(--border-line)] divide-y divide-[var(--border-line)]">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
              {content.centerOverview.map((center) => {
                const isEditingThisCenter = editingCenterId === center.id && centerDraft !== null;
                return (
                  <div key={center.id} className="p-4 sm:p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-serif text-lg font-medium text-[var(--text-primary)]">
                        {center.title}
                      </h2>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[var(--accent-text)] tabular-nums">
                          {center.types}
                        </span>
                        {isOwner && !isEditingThisCenter && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCenterId(center.id);
                              setCenterDraft({ ...center });
                            }}
                            className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--accent-text)] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditingThisCenter ? (
                      <div className="mt-3 space-y-2 border border-[var(--border-strong)] bg-[var(--bg-bar)]/60 p-3">
                        <label className="block space-y-0.5">
                          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Title</span>
                          <input
                            type="text"
                            value={centerDraft.title}
                            onChange={(e) => setCenterDraft({ ...centerDraft, title: e.target.value })}
                            className="w-full px-2 py-1 text-xs font-serif bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                          />
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block space-y-0.5">
                            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Points</span>
                            <input
                              type="text"
                              value={centerDraft.types}
                              onChange={(e) => setCenterDraft({ ...centerDraft, types: e.target.value })}
                              className="w-full px-2 py-1 text-xs font-mono bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                            />
                          </label>
                          <label className="block space-y-0.5">
                            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Drive</span>
                            <input
                              type="text"
                              value={centerDraft.drive}
                              onChange={(e) => setCenterDraft({ ...centerDraft, drive: e.target.value })}
                              className="w-full px-2 py-1 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                            />
                          </label>
                        </div>
                        <label className="block space-y-0.5">
                          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Description</span>
                          <textarea
                            rows={3}
                            value={centerDraft.description}
                            onChange={(e) => setCenterDraft({ ...centerDraft, description: e.target.value })}
                            className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed resize-y"
                          />
                        </label>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleSaveCenter(center.id)}
                            className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCenterId(null);
                              setCenterDraft(null);
                            }}
                            className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetCenter(center.id)}
                            className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Reset default
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">{center.drive}</p>
                        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                          {center.description}
                        </p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-4 sm:p-5 bg-[var(--bg-surface)]">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                    Points 1 to 9 Functional Virtue / Structural Fixation Table
                  </h3>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    Clear expression vs. fixated distortion
                  </span>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setRefTableDraftCenters(content.centerOverview.map((c) => ({ ...c })));
                      setRefTableDraftPoints(content.pointReference.map((p) => ({ ...p })));
                      setRefTableDraftDivergence(content.schoolDivergenceNote);
                      setEditingReferenceTable(true);
                    }}
                    className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit All Points (Master Modal)
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-[var(--border-line)] divide-y sm:divide-y-0 sm:gap-px bg-[var(--border-line)]">
                {content.pointReference.map((item) => {
                  const isEditingThisPoint = editingPointCore === item.core && pointDraft !== null;
                  return (
                    <div key={item.core} className="bg-[var(--bg-surface)] p-3.5 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-sm font-medium text-[var(--accent-text)] tabular-nums">
                          Point {item.core} · {item.center}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-sm font-semibold text-[var(--text-primary)]">
                            {item.pairLabel}
                          </span>
                          {isOwner && !isEditingThisPoint && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPointCore(item.core);
                                setPointDraft({ ...item });
                              }}
                              className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--accent-text)] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditingThisPoint ? (
                        <div className="space-y-2 border border-[var(--border-strong)] bg-[var(--bg-bar)]/60 p-2.5">
                          <label className="block space-y-0.5">
                            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Pair Label</span>
                            <input
                              type="text"
                              value={pointDraft.pairLabel}
                              onChange={(e) => setPointDraft({ ...pointDraft, pairLabel: e.target.value })}
                              className="w-full px-2 py-1 text-xs font-serif font-semibold bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                            />
                          </label>
                          <label className="block space-y-0.5">
                            <span className="font-mono text-[10px] uppercase text-[var(--accent-text)]">Virtue</span>
                            <textarea
                              rows={2}
                              value={pointDraft.giftLens}
                              onChange={(e) => setPointDraft({ ...pointDraft, giftLens: e.target.value })}
                              className="w-full p-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-snug resize-y"
                            />
                          </label>
                          <label className="block space-y-0.5">
                            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Fixation</span>
                            <textarea
                              rows={2}
                              value={pointDraft.issueLens}
                              onChange={(e) => setPointDraft({ ...pointDraft, issueLens: e.target.value })}
                              className="w-full p-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-snug resize-y"
                            />
                          </label>
                          <label className="block space-y-0.5">
                            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">School Basis / Attribution</span>
                            <textarea
                              rows={2}
                              value={pointDraft.schoolBasis}
                              onChange={(e) => setPointDraft({ ...pointDraft, schoolBasis: e.target.value })}
                              className="w-full p-1.5 text-xs font-mono bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] text-[11px] leading-snug resize-y"
                            />
                          </label>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => handleSavePoint(item.core)}
                              className="h-6 px-2 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPointCore(null);
                                setPointDraft(null);
                              }}
                              className="h-6 px-2 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResetPoint(item.core)}
                              className="h-6 px-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-xs text-[var(--text-secondary)] leading-snug">
                            <span className="font-mono text-[10px] uppercase text-[var(--accent-text)] mr-1">
                              Virtue:
                            </span>
                            {item.giftLens}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] leading-snug">
                            <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] mr-1">
                              Fixation:
                            </span>
                            {item.issueLens}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-line)]/60 leading-snug">
                            {item.schoolBasis}
                          </p>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {editingDivergence ? (
                <div className="mt-3 space-y-2 border border-[var(--border-strong)] bg-[var(--bg-bar)]/60 p-3">
                  <label className="block space-y-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                      School Divergence Note
                    </span>
                    <textarea
                      rows={4}
                      value={divergenceDraft}
                      onChange={(e) => setDivergenceDraft(e.target.value)}
                      className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed resize-y"
                    />
                  </label>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSaveDivergence}
                      className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDivergence(false)}
                      className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDivergence}
                      className="h-7 px-2.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Reset default
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-start justify-between gap-3">
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed editorial-justify flex-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] mr-1.5">
                      School Divergence:
                    </span>
                    {content.schoolDivergenceNote}
                  </p>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDivergence(true);
                        setDivergenceDraft(content.schoolDivergenceNote);
                      }}
                      className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--accent-text)] inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit note
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Virtue / Fixation Glossary */}
      <div className="mt-3 border border-[var(--border-line)] bg-[var(--bg-bar)]">
        <button
          type="button"
          onClick={() => setGlossaryOpen((prev) => !prev)}
          aria-expanded={glossaryOpen}
          className="w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 text-left hover:bg-[var(--bg-hover)]/40 transition-colors cursor-pointer"
        >
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Glossary · Virtues &amp; Fixations (18 Terms)
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              Core definitions grouped by Gut, Heart, and Head centers
            </span>
          </div>
          {glossaryOpen ? (
            <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          )}
        </button>

        {glossaryOpen && (
          <div className="border-t border-[var(--border-line)] bg-[var(--bg-surface)]">
            <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/65 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={glossaryQuery}
                  onChange={(e) => setGlossaryQuery(e.target.value)}
                  placeholder="Filter glossary terms or definitions…"
                  aria-label="Filter glossary"
                  className="w-full h-8 pl-8 pr-8 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                {glossaryQuery && (
                  <button
                    type="button"
                    onClick={() => setGlossaryQuery('')}
                    aria-label="Clear glossary filter"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
                  role="group"
                  aria-label="Filter glossary by center"
                >
                  {(['all', 'Gut', 'Heart', 'Head'] as const).map((center) => (
                    <button
                      key={center}
                      type="button"
                      onClick={() => setGlossaryCenter(center)}
                      className={`h-8 px-2.5 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                        glossaryCenter === center
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      {center === 'all' ? 'All Centers' : center}
                    </button>
                  ))}
                </div>

                <div
                  className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
                  role="group"
                  aria-label="Filter glossary by role"
                >
                  {(['all', 'Virtue', 'Fixation'] as const).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setGlossaryRole(role)}
                      className={`h-8 px-2.5 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer ${
                        glossaryRole === role
                          ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)] font-semibold'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      {role === 'all' ? 'All' : role}
                    </button>
                  ))}
                </div>

                <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums ml-1">
                  {filteredGlossaryCount}/18
                </span>
              </div>
            </div>

            {filteredGlossaryGroups.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                No glossary terms match the current filter.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-line)]">
                {filteredGlossaryGroups.map((group) => {
                  const pointPairs: Array<{
                    point: string;
                    virtue?: GlossaryTerm;
                    fixation?: GlossaryTerm;
                  }> = [];
                  if (glossaryRole === 'all') {
                    const pairMap = new Map<
                      string,
                      { point: string; virtue?: GlossaryTerm; fixation?: GlossaryTerm }
                    >();
                    for (const term of group.terms) {
                      let bucket = pairMap.get(term.point);
                      if (!bucket) {
                        bucket = { point: term.point };
                        pairMap.set(term.point, bucket);
                        pointPairs.push(bucket);
                      }
                      if (term.role === 'Virtue') {
                        bucket.virtue = term;
                      } else {
                        bucket.fixation = term;
                      }
                    }
                  }

                  return (
                    <div key={group.center}>
                      <div className="px-4 sm:px-5 py-2.5 bg-[var(--bg-section)]/60 border-b border-[var(--border-line)] flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-serif text-[16px] font-semibold text-[var(--text-primary)]">
                          {group.title}{' '}
                          <span className="font-mono text-xs font-normal text-[var(--accent-text)] tabular-nums">
                            ({group.points})
                          </span>
                        </h3>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                          {group.terms.length} {group.terms.length === 1 ? 'term' : 'terms'}
                        </span>
                      </div>

                      {glossaryRole === 'all' ? (
                        <div>
                          <div className="hidden md:grid md:grid-cols-2 divide-x divide-[var(--border-line)] border-b border-[var(--border-line)] bg-[var(--bg-bar)]/45">
                            <div className="px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                              Virtue
                            </div>
                            <div className="px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                              Fixation
                            </div>
                          </div>
                          <div className="divide-y divide-[var(--border-line)]">
                            {pointPairs.map((pair) => (
                              <div
                                key={pair.point}
                                className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]"
                              >
                                {pair.virtue ? (
                                  renderGlossaryTerm(pair.virtue)
                                ) : (
                                  <div className="hidden md:block bg-[var(--bg-section)]/25" />
                                )}
                                {pair.fixation ? (
                                  renderGlossaryTerm(pair.fixation)
                                ) : (
                                  <div className="hidden md:block bg-[var(--bg-section)]/25" />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-[var(--border-line)]">
                          {group.terms.map(renderGlossaryTerm)}
                          {group.terms.length % 2 === 1 && (
                            <div className="hidden md:block bg-[var(--bg-surface)]" />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search & 3-Center Filter Sub-Rail */}
      <div
        className={`${
          embeddedInLibrary ? '' : 'sticky top-0 z-20 '
        }mt-5 border border-[var(--border-line)] bg-[var(--bg-surface-elevated)] p-3.5 sm:p-4 space-y-3 shadow-sm`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stem (458), virtue/fixation, friction, or historical alias…"
              aria-label="Search trifix"
              className="w-full h-9 pl-9 pr-9 bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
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
            <button
              type="button"
              onClick={() => setOnlyWithEntries((prev) => !prev)}
              aria-pressed={onlyWithEntries}
              className={`h-9 px-3 text-xs border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                onlyWithEntries
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)] font-medium'
                  : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border-line)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              With records ({stats.coveredArchetypes})
            </button>

            <select
              aria-label="Sort trifix"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as TritypeSortMode)}
              className="h-9 px-2.5 text-xs bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-line)] hover:border-[var(--border-strong)] focus:border-[var(--accent-border)] focus:outline-none cursor-pointer"
            >
              <option value="code">Sort: Stem (125–479)</option>
              <option value="most">Sort: Most logged</option>
              <option value="gaps">Sort: Coverage gaps</option>
            </select>

            <div
              className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
              role="group"
              aria-label="Layout view"
            >
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                aria-pressed={layoutMode === 'grid'}
                title="Grid view"
                className={`h-9 w-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                  layoutMode === 'grid'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-input)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('ledger')}
                aria-pressed={layoutMode === 'ledger'}
                title="Ledger table view"
                className={`h-9 w-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                  layoutMode === 'ledger'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-input)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-3 text-xs border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Center Fix Selectors */}
        <div className="pt-2.5 border-t border-[var(--border-line)] grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)] w-11 shrink-0">Gut</span>
            <div className="flex items-center border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              <button
                type="button"
                onClick={() => setGutFilter('all')}
                className={`h-8 px-2.5 text-xs transition-colors cursor-pointer ${
                  gutFilter === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                All
              </button>
              {GUT_FIXES.map((fix) => {
                const avail = fixCounts.gut[fix];
                const muted = onlyWithEntries && avail === 0 && gutFilter !== fix;
                return (
                  <button
                    key={fix}
                    type="button"
                    onClick={() => setGutFilter(gutFilter === fix ? 'all' : fix)}
                    className={`h-8 px-2.5 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      gutFilter === fix
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                        : muted
                          ? 'bg-[var(--bg-input)] text-[var(--text-muted)]/50 hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {fix}
                    {onlyWithEntries && (
                      <span className="ml-1 opacity-65 text-[10px]">{avail}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)] w-11 shrink-0">
              Heart
            </span>
            <div className="flex items-center border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              <button
                type="button"
                onClick={() => setHeartFilter('all')}
                className={`h-8 px-2.5 text-xs transition-colors cursor-pointer ${
                  heartFilter === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                All
              </button>
              {HEART_FIXES.map((fix) => {
                const avail = fixCounts.heart[fix];
                const muted = onlyWithEntries && avail === 0 && heartFilter !== fix;
                return (
                  <button
                    key={fix}
                    type="button"
                    onClick={() => setHeartFilter(heartFilter === fix ? 'all' : fix)}
                    className={`h-8 px-2.5 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      heartFilter === fix
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                        : muted
                          ? 'bg-[var(--bg-input)] text-[var(--text-muted)]/50 hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {fix}
                    {onlyWithEntries && (
                      <span className="ml-1 opacity-65 text-[10px]">{avail}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)] w-11 shrink-0">Head</span>
            <div className="flex items-center border border-[var(--border-line)] divide-x divide-[var(--border-line)]">
              <button
                type="button"
                onClick={() => setHeadFilter('all')}
                className={`h-8 px-2.5 text-xs transition-colors cursor-pointer ${
                  headFilter === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                All
              </button>
              {HEAD_FIXES.map((fix) => {
                const avail = fixCounts.head[fix];
                const muted = onlyWithEntries && avail === 0 && headFilter !== fix;
                return (
                  <button
                    key={fix}
                    type="button"
                    onClick={() => setHeadFilter(headFilter === fix ? 'all' : fix)}
                    className={`h-8 px-2.5 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      headFilter === fix
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                        : muted
                          ? 'bg-[var(--bg-input)] text-[var(--text-muted)]/50 hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {fix}
                    {onlyWithEntries && (
                      <span className="ml-1 opacity-65 text-[10px]">{avail}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Owner-Only Inline Editing Toolbar (hidden when embedded since LibraryView owns unified backup toolbar) */}
        {isOwner && !embeddedInLibrary && (
          <div className="pt-2.5 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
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
                <span className="font-mono text-[11px] text-[var(--accent-text)]">
                  Local edits active
                </span>
              )}
            </div>

            {resetConfirmOpen ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                  Reset all stems, triads, and glossary?
                </span>
                <button
                  type="button"
                  onClick={handleRestoreDefaults}
                  className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Confirm restore
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="h-8 px-2.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Restore defaults
              </button>
            )}
          </div>
        )}

        {/* Exact Builder Match Strip */}
        {exactBuilderMatch && (
          <div className="pt-2.5 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <span className="font-mono text-sm font-medium text-[var(--accent-text)] px-2 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] tabular-nums">
                {exactBuilderMatch.code}
              </span>
              <span className="font-serif text-base font-medium text-[var(--text-primary)]">
                {exactBuilderMatch.title}
              </span>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {exactMatchCount === 0
                  ? 'No published records yet'
                  : `${exactMatchCount} ${exactMatchCount === 1 ? 'record' : 'records'}`}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onlyWithEntries && exactMatchCount === 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyWithEntries(false)}
                  className="h-8 px-2.5 text-xs border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Show unlogged
                </button>
              )}
              <button
                type="button"
                onClick={(e) => openProfile(exactBuilderMatch.code, e.currentTarget)}
                className="h-8 px-3 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open profile
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Owner Status / Error Notices */}
      {error && (
        <div className="mt-3 p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)] flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-[var(--danger-text)] hover:opacity-75 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {notice && (
        <div className="mt-3 p-3 bg-[var(--accent-soft)] border border-[var(--accent-border)] text-sm text-[var(--text-primary)] flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Results Summary */}
      <div className="mt-5 flex items-center justify-between gap-4 text-xs text-[var(--text-muted)] tabular-nums">
        <span>Showing {filteredProfiles.length} of 27 stems</span>
        <span className="hidden sm:inline">
          {layoutMode === 'ledger'
            ? 'Click any row to inspect vectors & records'
            : 'Click or hover any card to inspect Virtue/Fixation tension & records'}
        </span>
      </div>

      {/* Results */}
      {filteredProfiles.length === 0 ? (
        <div className="mt-4 border border-[var(--border-line)] bg-[var(--bg-bar)] p-10 text-center">
          {exactBuilderMatch ? (
            <>
              <p className="font-serif text-xl text-[var(--text-primary)]">
                No published records for {exactBuilderMatch.code} yet
              </p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Open its profile to inspect the Virtue/Fixation breakdown or disable &ldquo;With records&rdquo;.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={(e) => openProfile(exactBuilderMatch.code, e.currentTarget)}
                  className="h-9 px-4 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium cursor-pointer"
                >
                  Open {exactBuilderMatch.code} profile
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyWithEntries(false)}
                  className="h-9 px-4 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Disable &ldquo;With records&rdquo;
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="font-serif text-xl text-[var(--text-primary)]">No matching trifix stems</p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Try clearing a center filter or searching another Virtue, Fixation, or historical alias.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 h-9 px-4 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium cursor-pointer"
              >
                Show all 27
              </button>
            </>
          )}
        </div>
      ) : layoutMode === 'ledger' ? (
        renderLedger(filteredProfiles)
      ) : shouldGroupByGut ? (
        <div className="mt-6 space-y-10">
          {GUT_FIXES.map((gut) => {
            const group = content.profiles.filter((p) => p.gut === gut);
            const meta = content.gutMeta[gut];
            const groupRecords = group.reduce(
              (sum, p) => sum + (publishedEntriesByTritype.get(p.code)?.length ?? 0),
              0,
            );
            const isEditingThisGut = editingGut === gut && gutDraft !== null;
            return (
              <div key={gut}>
                <div className="pb-3 mb-4 border-b border-[var(--border-line)] space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                        {meta.title}
                      </h2>
                      <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                        {groupRecords} {groupRecords === 1 ? 'record' : 'records'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs text-[var(--text-muted)]">{meta.subtitle}</span>
                      {isOwner && !isEditingThisGut && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGut(gut);
                            setGutDraft({ ...meta });
                          }}
                          className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--accent-text)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit triad
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditingThisGut ? (
                    <div className="border border-[var(--border-strong)] bg-[var(--bg-bar)] p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Triad Heading
                          </span>
                          <input
                            type="text"
                            value={gutDraft.title}
                            onChange={(e) => setGutDraft({ ...gutDraft, title: e.target.value })}
                            className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Subtitle
                          </span>
                          <input
                            type="text"
                            value={gutDraft.subtitle}
                            onChange={(e) =>
                              setGutDraft({ ...gutDraft, subtitle: e.target.value })
                            }
                            className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                            Core Tension
                          </span>
                          <textarea
                            rows={3}
                            value={gutDraft.coreTension}
                            onChange={(e) =>
                              setGutDraft({ ...gutDraft, coreTension: e.target.value })
                            }
                            className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Relational Posture
                          </span>
                          <textarea
                            rows={3}
                            value={gutDraft.relationalPosture}
                            onChange={(e) =>
                              setGutDraft({ ...gutDraft, relationalPosture: e.target.value })
                            }
                            className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Signature Blind Spot
                          </span>
                          <textarea
                            rows={3}
                            value={gutDraft.signatureBlindSpot}
                            onChange={(e) =>
                              setGutDraft({ ...gutDraft, signatureBlindSpot: e.target.value })
                            }
                            className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveGutMeta(gut)}
                          className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                        >
                          Save triad
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGut(null);
                            setGutDraft(null);
                          }}
                          className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetGutMeta(gut)}
                          className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          Reset triad default
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--border-line)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)] bg-[var(--bg-bar)]/65">
                      <div className="p-3.5 sm:px-4">
                        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                          Core Tension
                        </div>
                        <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
                          {meta.coreTension}
                        </p>
                      </div>
                      <div className="p-3.5 sm:px-4">
                        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                          Relational Posture
                        </div>
                        <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
                          {meta.relationalPosture}
                        </p>
                      </div>
                      <div className="p-3.5 sm:px-4">
                        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                          Signature Blind Spot
                        </div>
                        <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
                          {meta.signatureBlindSpot}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {group.map(renderCard)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredProfiles.map(renderCard)}
        </div>
      )}

      {/* Broadsheet FAQ Section matching TRIFIX_HUB_FAQS schema */}
      <section
        aria-label="Trifix and Tritype Frequently Asked Questions"
        className="mt-8 border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6"
      >
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
          Reference Notes · Structural FAQ
        </p>
        <h2 className="mt-1 font-masthead text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
          Tritypes &amp; Trifix Stems — Frequently Asked Questions
        </h2>
        <dl className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[var(--border-line)]">
          {TRIFIX_HUB_FAQS.map((item) => (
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

      {/* Detail Modal */}
      {selectedProfile && (
        <TritypeDetailModal
          profile={selectedProfile}
          matchingEntries={publishedEntriesByTritype.get(selectedProfile.code) ?? []}
          canEdit={canEdit}
          isOwner={isOwner}
          activeStacking={selectedStacking}
          onSelectStacking={setSelectedStacking}
          canPrev={selectedIndex > 0}
          canNext={selectedIndex >= 0 && selectedIndex < navigationList.length - 1}
          onPrev={() => {
            if (selectedIndex > 0) {
              setSelectedCode(navigationList[selectedIndex - 1].code);
              setSelectedStacking(null);
            }
          }}
          onNext={() => {
            if (selectedIndex >= 0 && selectedIndex < navigationList.length - 1) {
              setSelectedCode(navigationList[selectedIndex + 1].code);
              setSelectedStacking(null);
            }
          }}
          onClose={closeProfile}
          embeddedInLibrary={embeddedInLibrary}
          onOpenEntry={(entry) => {
            closeProfile();
            onOpenEntry(entry);
          }}
          onLogTritype={onLogTritype}
          onFilterCatalogByTrifix={onFilterCatalogByTrifix}
          onSaveProfile={handleSaveProfile}
          onResetProfile={handleResetProfile}
        />
      )}

      {editingReferenceTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <div className="bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] w-full max-w-4xl max-h-[92dvh] flex flex-col surface-elevation">
            <div className="px-5 py-4 border-b border-[var(--border-line)] flex items-center justify-between bg-[var(--bg-bar)]">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[var(--text-primary)] font-medium">
                Edit Point 1 to 9 Virtue / Fixation Reference Table &amp; Center Mechanics
              </h3>
              <button
                type="button"
                onClick={() => setEditingReferenceTable(false)}
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-left">
              <div>
                <h4 className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent-text)] mb-3">
                  1. Three Centers Overview
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {refTableDraftCenters.map((center, idx) => (
                    <div key={center.id} className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-bar)] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-[var(--accent-text)] font-medium">
                          {center.id} Center
                        </span>
                        <input
                          type="text"
                          value={center.types}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRefTableDraftCenters((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, types: val } : c))
                            );
                          }}
                          className="w-20 px-2 py-1 text-xs font-mono bg-[var(--bg-input)] border border-[var(--border-line)] text-right"
                          placeholder="8 · 9 · 1"
                        />
                      </div>
                      <input
                        type="text"
                        value={center.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRefTableDraftCenters((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, title: val } : c))
                          );
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] font-serif"
                        placeholder="Center Title"
                      />
                      <input
                        type="text"
                        value={center.drive}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRefTableDraftCenters((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, drive: val } : c))
                          );
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] font-mono text-[11px]"
                        placeholder="Drive / Summary"
                      />
                      <textarea
                        rows={3}
                        value={center.description}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRefTableDraftCenters((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, description: val } : c))
                          );
                        }}
                        className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] leading-relaxed resize-y"
                        placeholder="Center description..."
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent-text)] mb-3">
                  2. Points 1 to 9 Functional Virtue / Structural Fixation Table
                </h4>
                <div className="space-y-4">
                  {refTableDraftPoints.map((item, idx) => (
                    <div key={item.core} className="p-4 border border-[var(--border-line)] bg-[var(--bg-bar)] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium text-[var(--accent-text)]">
                          Point {item.core} ({item.center} Center)
                        </span>
                        <div className="flex items-center gap-2 flex-1 max-w-xs">
                          <span className="font-mono text-[10px] text-[var(--text-muted)] uppercase shrink-0">Pair:</span>
                          <input
                            type="text"
                            value={item.pairLabel}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRefTableDraftPoints((prev) =>
                                prev.map((p, i) => (i === idx ? { ...p, pairLabel: val } : p))
                              );
                            }}
                            className="w-full px-2.5 py-1 text-xs font-serif bg-[var(--bg-input)] border border-[var(--border-line)] font-semibold"
                            placeholder="Calibration / Rigorism"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-mono text-[10px] uppercase text-[var(--accent-text)] mb-1">
                            Virtue Lens
                          </label>
                          <textarea
                            rows={2}
                            value={item.giftLens}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRefTableDraftPoints((prev) =>
                                prev.map((p, i) => (i === idx ? { ...p, giftLens: val } : p))
                              );
                            }}
                            className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] leading-snug resize-y"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1">
                            Fixation Lens
                          </label>
                          <textarea
                            rows={2}
                            value={item.issueLens}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRefTableDraftPoints((prev) =>
                                prev.map((p, i) => (i === idx ? { ...p, issueLens: val } : p))
                              );
                            }}
                            className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] leading-snug resize-y"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1">
                          School Basis / Attribution
                        </label>
                        <input
                          type="text"
                          value={item.schoolBasis}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRefTableDraftPoints((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, schoolBasis: val } : p))
                            );
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-[var(--bg-input)] border border-[var(--border-line)] text-[11px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-widest text-[var(--accent-text)] mb-2">
                  3. School Divergence Note
                </label>
                <textarea
                  rows={4}
                  value={refTableDraftDivergence}
                  onChange={(e) => setRefTableDraftDivergence(e.target.value)}
                  className="w-full p-3 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] leading-relaxed resize-y"
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingReferenceTable(false)}
                className="h-9 px-4 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveReferenceTable}
                className="h-9 px-5 text-xs font-mono uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </Wrapper>
  );
}

interface TritypeDetailModalProps {
  profile: TritypeProfile;
  matchingEntries: EnneagramEntry[];
  canEdit: boolean;
  isOwner: boolean;
  activeStacking: string | null;
  onSelectStacking: (stack: string | null) => void;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onOpenEntry: (entry: EnneagramEntry) => void;
  onLogTritype?: (trifix: string) => void;
  onFilterCatalogByTrifix?: (trifix: string) => void;
  onSaveProfile: (updated: TritypeProfile) => void;
  onResetProfile: (code: string) => void;
  embeddedInLibrary?: boolean;
}

function TritypeDetailModal({
  profile,
  matchingEntries,
  canEdit,
  isOwner,
  activeStacking,
  onSelectStacking,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onClose,
  onOpenEntry,
  onLogTritype,
  onFilterCatalogByTrifix,
  onSaveProfile,
  onResetProfile,
  embeddedInLibrary = false,
}: TritypeDetailModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<TritypeProfile>(profile);
  const [aliasesDraft, setAliasesDraft] = useState(profile.legacyAliases.join(', '));
  const permutations = getTritypePermutations(profile.code);

  useEffect(() => {
    setEditing(false);
    setDraft(profile);
    setAliasesDraft(profile.legacyAliases.join(', '));
  }, [profile]);

  const countsByStacking = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of matchingEntries) {
      const key = entry.trifix.trim();
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [matchingEntries]);

  const maxStackingCount = useMemo(
    () => Math.max(0, ...Object.values(countsByStacking)),
    [countsByStacking],
  );

  const instinctCounts = useMemo(() => {
    const counts = { sp: 0, so: 0, sx: 0 };
    for (const entry of matchingEntries) {
      const lead = entry.instincts.split('/')[0];
      if (lead === 'sp' || lead === 'so' || lead === 'sx') {
        counts[lead] += 1;
      }
    }
    return counts;
  }, [matchingEntries]);

  const visibleEntries = useMemo(() => {
    if (!activeStacking) return matchingEntries;
    return matchingEntries.filter((entry) => entry.trifix.trim() === activeStacking);
  }, [matchingEntries, activeStacking]);

  const groupedVisibleEntries = useMemo(() => {
    if (activeStacking || matchingEntries.length <= 6) return null;
    return permutations
      .map((stack) => ({
        stack,
        items: matchingEntries.filter((entry) => entry.trifix.trim() === stack),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeStacking, matchingEntries, permutations]);

  const defaultLogTrifix = activeStacking ?? permutations[0];

  const fixes = [
    FIX_LENS_MAP[profile.gut],
    FIX_LENS_MAP[profile.heart],
    FIX_LENS_MAP[profile.head],
  ];

  async function handleCopyShareLink() {
    const url = new URL(window.location.href);
    if (embeddedInLibrary) {
      url.searchParams.set('view', 'library');
      url.searchParams.set('tab', 'tritypes');
      url.searchParams.delete('author');
    } else {
      url.searchParams.set('view', 'trifix');
    }
    url.searchParams.set('trifix', profile.code);
    url.searchParams.delete('tritype');
    if (activeStacking) {
      url.searchParams.set('stack', activeStacking);
    } else {
      url.searchParams.delete('stack');
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  function handleSaveEdits() {
    const parsedAliases = aliasesDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onSaveProfile({
      ...draft,
      title: draft.title.trim() || profile.title,
      tagline: draft.tagline.trim() || profile.tagline,
      giftIssueFormula: draft.giftIssueFormula.trim() || profile.giftIssueFormula,
      giftSummary: draft.giftSummary.trim() || profile.giftSummary,
      issueSummary: draft.issueSummary.trim() || profile.issueSummary,
      frictionLoop: draft.frictionLoop.trim() || profile.frictionLoop,
      operationalDistinction:
        draft.operationalDistinction.trim() || profile.operationalDistinction,
      coreFriction: draft.coreFriction.trim() || profile.coreFriction,
      leadOrderNuance: {
        gut: draft.leadOrderNuance.gut.trim() || profile.leadOrderNuance.gut,
        heart: draft.leadOrderNuance.heart.trim() || profile.leadOrderNuance.heart,
        head: draft.leadOrderNuance.head.trim() || profile.leadOrderNuance.head,
      },
      stressIntegration: {
        stress: draft.stressIntegration.stress.trim() || profile.stressIntegration.stress,
        integration:
          draft.stressIntegration.integration.trim() || profile.stressIntegration.integration,
      },
      legacyAliases: parsedAliases.length > 0 ? parsedAliases : profile.legacyAliases,
    });
    setEditing(false);
  }

  function renderEntryCard(entry: EnneagramEntry) {
    return (
      <button
        key={entry.id}
        type="button"
        onClick={() => onOpenEntry(entry)}
        className="flex items-center gap-3 p-2.5 text-left border border-[var(--border-line)] bg-[var(--bg-input)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/45 transition-colors cursor-pointer"
      >
        <div className="w-11 h-11 shrink-0 overflow-hidden border border-[var(--border-line)] bg-[var(--bg-muted)]">
          <PortraitImage
            src={entry.imageUrl}
            name={entry.name}
            aspectClass="aspect-square"
            fallbackSrc={`/api/entries/${encodeURIComponent(entry.id)}/portrait`}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm text-[var(--text-primary)]">
            {entry.name}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {formatCoreWing(entry.core, entry.wing)} · {formatTrifix(entry.trifix, entry.trifixWings)} · {entry.instincts}
          </div>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
      </button>
    );
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tritype-modal-title"
        className="modal-enter relative w-full max-w-4xl max-h-[92dvh] flex flex-col border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] surface-elevation overflow-hidden"
      >
        {/* Modal Header */}
        <div className="relative px-5 sm:px-7 py-5 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-col items-center text-center gap-3 shrink-0">
          <div className="w-full flex justify-end sm:w-auto sm:absolute sm:right-6 sm:top-5 items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              disabled={!canPrev}
              aria-label="Previous trifix stem"
              title="Previous trifix stem"
              className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!canNext}
              aria-label="Next trifix stem"
              title="Next trifix stem"
              className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0 max-w-2xl mx-auto flex flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className="font-mono text-2xl sm:text-3xl font-medium tracking-wider text-[var(--accent-text)] tabular-nums leading-tight">
                {profile.code}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {profile.centerTriad}
              </span>
            </div>
            <h2
              id="tritype-modal-title"
              className="mt-2 font-masthead text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-[1.15] text-balance text-center"
            >
              {profile.title}
            </h2>
            <p className="mt-1.5 font-mono text-xs text-[var(--accent-text)] text-center leading-snug">
              {profile.giftIssueFormula}
            </p>
            <p className="mt-2 text-sm text-[var(--text-secondary)] leading-[1.6] max-w-[60ch] mx-auto text-center">
              {profile.tagline}
            </p>

            {/* Action Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                className="h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    Link copied
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    Copy link
                  </>
                )}
              </button>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing((prev) => !prev);
                    setDraft(profile);
                    setAliasesDraft(profile.legacyAliases.join(', '));
                  }}
                  className={`h-8 px-3 inline-flex items-center gap-1.5 text-xs border transition-colors cursor-pointer ${
                    editing
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {editing ? 'Close editor' : 'Edit stem'}
                </button>
              )}

              {onFilterCatalogByTrifix && activeStacking && (countsByStacking[activeStacking] ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFilterCatalogByTrifix(activeStacking);
                  }}
                  className="h-8 px-3 inline-flex items-center gap-1.5 text-xs border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                >
                  Open {activeStacking} in Catalog
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {onLogTritype && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogTritype(defaultLogTrifix);
                  }}
                  className="h-8 px-3 inline-flex items-center gap-1.5 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium transition-colors cursor-pointer"
                >
                  {canEdit ? (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      {matchingEntries.length === 0
                        ? `Log first ${profile.code} entry`
                        : `Log ${defaultLogTrifix} entry`}
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Suggest a {defaultLogTrifix} figure
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {/* Owner-Only Inline Stem Editor */}
          {isOwner && editing && (
            <div className="border border-[var(--accent-border)] bg-[var(--bg-bar)] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-line)]">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Editing Stem {profile.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProfile(profile.code);
                    setEditing(false);
                  }}
                  className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restore stem default
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Archetype Title
                  </span>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Virtue / Fixation Formula
                  </span>
                  <input
                    type="text"
                    value={draft.giftIssueFormula}
                    onChange={(e) => setDraft({ ...draft, giftIssueFormula: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Tagline
                </span>
                <input
                  type="text"
                  value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                />
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                    Virtue Summary
                  </span>
                  <textarea
                    rows={3}
                    value={draft.giftSummary}
                    onChange={(e) => setDraft({ ...draft, giftSummary: e.target.value })}
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Fixation Summary
                  </span>
                  <textarea
                    rows={3}
                    value={draft.issueSummary}
                    onChange={(e) => setDraft({ ...draft, issueSummary: e.target.value })}
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Primary Friction Loop
                  </span>
                  <input
                    type="text"
                    value={draft.frictionLoop}
                    onChange={(e) => setDraft({ ...draft, frictionLoop: e.target.value })}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Historical / Archetypal Aliases (comma-separated)
                  </span>
                  <input
                    type="text"
                    value={aliasesDraft}
                    onChange={(e) => setAliasesDraft(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                    Core Friction
                  </span>
                  <textarea
                    rows={3}
                    value={draft.coreFriction}
                    onChange={(e) => setDraft({ ...draft, coreFriction: e.target.value })}
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Operational Distinction
                  </span>
                  <textarea
                    rows={3}
                    value={draft.operationalDistinction}
                    onChange={(e) =>
                      setDraft({ ...draft, operationalDistinction: e.target.value })
                    }
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Gut {profile.gut} Leading Nuance
                  </span>
                  <textarea
                    rows={3}
                    value={draft.leadOrderNuance.gut}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        leadOrderNuance: { ...draft.leadOrderNuance, gut: e.target.value },
                      })
                    }
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Heart {profile.heart} Leading Nuance
                  </span>
                  <textarea
                    rows={3}
                    value={draft.leadOrderNuance.heart}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        leadOrderNuance: { ...draft.leadOrderNuance, heart: e.target.value },
                      })
                    }
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Head {profile.head} Leading Nuance
                  </span>
                  <textarea
                    rows={3}
                    value={draft.leadOrderNuance.head}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        leadOrderNuance: { ...draft.leadOrderNuance, head: e.target.value },
                      })
                    }
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Stress Trajectory
                  </span>
                  <textarea
                    rows={2}
                    value={draft.stressIntegration.stress}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        stressIntegration: { ...draft.stressIntegration, stress: e.target.value },
                      })
                    }
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                    Integration Trajectory
                  </span>
                  <textarea
                    rows={2}
                    value={draft.stressIntegration.integration}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        stressIntegration: {
                          ...draft.stressIntegration,
                          integration: e.target.value,
                        },
                      })
                    }
                    className="w-full p-2 text-xs bg-[var(--bg-input)] border border-[var(--border-line)] focus:border-[var(--accent-border)] focus:outline-none text-[var(--text-primary)] leading-relaxed"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSaveEdits}
                  className="h-8 px-3.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setDraft(profile);
                    setAliasesDraft(profile.legacyAliases.join(', '));
                  }}
                  className="h-8 px-3 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Immediate Virtue / Fixation Tension + Friction Loop */}
          <div className="border border-[var(--border-line)] bg-[var(--bg-bar)] divide-y divide-[var(--border-line)]">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
              <div className="p-4 sm:p-5 bg-[var(--accent-soft)]">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Functional Virtue (When Clear)
                </h3>
                <p className="mt-2 text-sm text-[var(--text-primary)] leading-relaxed editorial-justify">
                  {profile.giftSummary}
                </p>
              </div>
              <div className="p-4 sm:p-5 bg-[var(--bg-input)]">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Structural Fixation (When Over-Identified)
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                  {profile.issueSummary}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)]">
              <div className="p-4 sm:p-5">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Primary Friction Loop
                </h3>
                <p className="mt-1.5 font-mono text-xs sm:text-sm text-[var(--accent-text)]">
                  {profile.frictionLoop}
                </p>
              </div>
              <div className="p-4 sm:p-5">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Operational Distinction
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                  {profile.operationalDistinction}
                </p>
              </div>
            </div>
            <div className="p-4 sm:p-5 bg-[var(--bg-surface)]">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                Core Friction
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                {profile.coreFriction}
              </p>
            </div>
          </div>

          {/* Historical / Archetypal Aliases */}
          {profile.legacyAliases.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5 pb-4 border-b border-[var(--border-line)]">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] shrink-0">
                Historical / Archetypal Aliases:
              </span>
              <span className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
                {profile.legacyAliases.join(' · ')}
              </span>
            </div>
          )}

          {/* Core Summary */}
          <div>
            <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              Structural Synthesis
            </h3>
            <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed editorial-justify">
              {profile.summary}
            </p>
          </div>

          {/* Lead-Order Vector Nuance */}
          <div>
            <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-2.5">
              Lead-Order Vector Nuance (Gut vs. Heart vs. Head)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--border-line)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)] bg-[var(--bg-input)]">
              <div className="p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Gut {profile.gut} Leading
                </div>
                <p className="mt-1.5 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
                  {profile.leadOrderNuance.gut}
                </p>
              </div>
              <div className="p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Heart {profile.heart} Leading
                </div>
                <p className="mt-1.5 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
                  {profile.leadOrderNuance.heart}
                </p>
              </div>
              <div className="p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  Head {profile.head} Leading
                </div>
                <p className="mt-1.5 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.55]">
                  {profile.leadOrderNuance.head}
                </p>
              </div>
            </div>
          </div>

          {/* Three Centers Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--border-line)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-line)] bg-[var(--bg-bar)]">
            {fixes.map((fix) => (
              <div key={fix.core} className="p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-[var(--text-muted)]">{fix.center} point</span>
                  <span className="font-mono text-sm font-medium text-[var(--accent-text)] tabular-nums">
                    Type {fix.core}
                  </span>
                </div>
                <p className="mt-1 font-serif text-base font-medium text-[var(--text-primary)]">
                  {fix.label}
                </p>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed editorial-justify">
                  {fix.lens}
                </p>
              </div>
            ))}
          </div>

          {/* Strengths & Blind Spots */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[var(--border-line)] bg-[var(--bg-input)] p-4 sm:p-5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                Constructive Capacities
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)] editorial-justify">
                {profile.strengths.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-1.5 h-1.5 bg-[var(--accent)] shrink-0"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-[var(--border-line)] bg-[var(--bg-input)] p-4 sm:p-5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Fixation Costs &amp; Blind Spots
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)] editorial-justify">
                {profile.blindSpots.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-1.5 h-1.5 border border-[var(--border-strong)] shrink-0"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Stress vs. Integration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[var(--border-line)] p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Stress vs. Escalation
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed editorial-justify">
                  {profile.stressIntegration.stress}
                </p>
              </div>
              <p className="pt-2.5 border-t border-[var(--border-line)] text-xs text-[var(--text-muted)] leading-relaxed">
                {profile.stressPattern}
              </p>
            </div>

            <div className="border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Integration &amp; De-Fixation Direction
                </h3>
                <p className="mt-2 text-sm text-[var(--text-primary)] leading-relaxed editorial-justify">
                  {profile.stressIntegration.integration}
                </p>
              </div>
              <p className="pt-2.5 border-t border-[var(--accent-border)]/50 text-xs text-[var(--text-secondary)] leading-relaxed">
                {profile.growthFocus}
              </p>
            </div>
          </div>

          {/* Interactive 6 Lead-Order Stackings */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                6 Lead-Order Stackings (Ordered Virtue / Fixation Vectors)
              </h3>
              <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                <span>Click an order to inspect lead vector &amp; filter entries</span>
                {activeStacking && (
                  <button
                    type="button"
                    onClick={() => onSelectStacking(null)}
                    className="text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    Show all
                  </button>
                )}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 border border-[var(--border-line)] divide-x divide-y sm:divide-y-0 divide-[var(--border-line)]">
              {permutations.map((stack) => {
                const count = countsByStacking[stack] ?? 0;
                const isActive = activeStacking === stack;
                const ordered = getOrderedTritypeBreakdown(stack);
                const fillPct =
                  maxStackingCount > 0 && count > 0
                    ? Math.max(10, Math.round((count / maxStackingCount) * 100))
                    : 0;
                return (
                  <button
                    key={stack}
                    type="button"
                    aria-pressed={isActive}
                    title={ordered ? `${ordered.formula}\n${ordered.orderDistinction}` : stack}
                    onClick={() => onSelectStacking(isActive ? null : stack)}
                    className={`relative p-3 text-center transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : count > 0
                          ? 'bg-[var(--accent-soft)] hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-input)] hover:bg-[var(--bg-hover)]/60'
                    }`}
                  >
                    <div
                      className={`font-mono text-sm font-medium tabular-nums ${
                        isActive
                          ? 'text-[var(--accent-fg)]'
                          : count > 0
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {stack}
                    </div>
                    {ordered && (
                      <div
                        className={`mt-1 text-[10px] leading-tight ${
                          isActive ? 'text-[var(--accent-fg)]/85' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {ordered.leadGift}
                      </div>
                    )}
                    <div
                      className={`mt-1 font-mono text-xs tabular-nums ${
                        isActive ? 'text-[var(--accent-fg)]/85' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {count}
                    </div>
                    {!isActive && fillPct > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 h-[2px] bg-[var(--accent)]"
                        style={{ width: `${fillPct}%` }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {activeStacking && (() => {
              const activeOrdered = getOrderedTritypeBreakdown(activeStacking);
              if (!activeOrdered) return null;
              return (
                <div className="mt-3 p-3.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-xs space-y-1">
                  <div className="font-mono text-[var(--accent-text)] font-medium">
                    Ordered Vector {activeOrdered.orderedCode} · {activeOrdered.formula}
                  </div>
                  <p className="text-[var(--text-primary)] leading-relaxed">
                    {activeOrdered.orderDistinction}
                  </p>
                </div>
              );
            })()}

            {matchingEntries.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)] font-mono tabular-nums">
                <span>Dominant instinct:</span>
                <span>sp {instinctCounts.sp}</span>
                <span>so {instinctCounts.so}</span>
                <span>sx {instinctCounts.sx}</span>
              </div>
            )}
          </div>

          {/* Matching Database Entries */}
          <div className="pt-3 border-t border-[var(--border-line)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {activeStacking
                  ? `Entries in ${activeStacking} (${visibleEntries.length})`
                  : `Entries in Database (${matchingEntries.length})`}
              </h3>
              {activeStacking && (
                <button
                  type="button"
                  onClick={() => onSelectStacking(null)}
                  className="text-xs text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Clear filter
                </button>
              )}
            </div>

            {visibleEntries.length === 0 ? (
              <div className="mt-3 p-6 border border-dashed border-[var(--border-line)] bg-[var(--bg-section)] text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  {activeStacking
                    ? `No ${activeStacking} entries logged yet.`
                    : `No ${profile.code} entries logged yet.`}
                </p>
                {onLogTritype && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLogTritype(defaultLogTrifix);
                    }}
                    className="mt-3.5 h-8 px-3.5 inline-flex items-center gap-1.5 text-xs bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-medium cursor-pointer"
                  >
                    {canEdit ? (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        Log first {defaultLogTrifix} entry
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Suggest a {defaultLogTrifix} figure
                      </>
                    )}
                  </button>
                )}
              </div>
            ) : groupedVisibleEntries ? (
              <div className="mt-3 space-y-5">
                {groupedVisibleEntries.map((group) => (
                  <div key={group.stack}>
                    <div className="mb-2 flex items-center justify-between gap-2 pb-1 border-b border-[var(--border-line)]">
                      <span className="font-mono text-xs font-medium text-[var(--accent-text)] tabular-nums">
                        {group.stack}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {group.items.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {group.items.map(renderEntryCard)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {visibleEntries.map(renderEntryCard)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
