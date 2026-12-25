import {
  Archive,
  ArrowLeftRight,
  Bookmark,
  BookMarked,
  BookOpen,
  Compass,
  Crown,
  Diamond,
  Download,
  Edit3,
  Eye,
  Feather,
  FileText,
  Flame,
  FolderOpen,
  GitBranch,
  Globe,
  Grid3x3,
  Hash,
  Heart,
  Hexagon,
  History,
  Hourglass,
  Key,
  Landmark,
  Layers,
  LayoutGrid,
  Library,
  Lightbulb,
  Link2,
  List,
  Map,
  Menu,
  Moon,
  Network,
  Orbit,
  Palette,
  PenTool,
  Scale,
  ScrollText,
  Search,
  Shield,
  Sparkles,
  Star,
  Sun,
  Table2,
  Target,
  Triangle,
  Users,
  Waypoints,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export const ICON_STORAGE_KEY = 'compendium_site_icons_v1';
export const ICON_CHANGE_EVENT = 'compendium-site-icons-changed';

export type SiteIconSlotId =
  | 'masthead.emblem'
  | 'library.house'
  | 'library.core-types'
  | 'library.tritypes'
  | 'library.wings'
  | 'library.instincts'
  | 'library.perspectives'
  | 'library.glossary'
  | 'topbar.themeDark'
  | 'topbar.themeLight'
  | 'topbar.mobileMenu'
  | 'catalog.search'
  | 'catalog.grid'
  | 'catalog.table'
  | 'catalog.download'
  | 'catalog.compare';

export type IconSlotGroup = 'Masthead' | 'Library' | 'Navigation' | 'Catalog';

export type IconValue =
  | { kind: 'preset'; id: string }
  | { kind: 'image'; src: string; name?: string };

export type IconOverridesMap = Partial<Record<SiteIconSlotId, IconValue>>;

export type PresetCategory =
  | 'Geometric'
  | 'Ideas'
  | 'Structure'
  | 'Energy'
  | 'Editorial'
  | 'Interface';

export interface IconPresetDef {
  id: string;
  label: string;
  category: PresetCategory;
  geom?: boolean;
  component?: LucideIcon;
}

export interface IconSlotDef {
  id: SiteIconSlotId;
  group: IconSlotGroup;
  label: string;
  location: string;
  defaultValue: IconValue;
}

export const ICON_PRESETS: readonly IconPresetDef[] = [
  // Geometric / Archival Marks
  { id: 'geom-hexad', label: 'Hexad Star', category: 'Geometric', geom: true },
  { id: 'geom-circle-triangle', label: 'Circle & Triangle', category: 'Geometric', geom: true },
  { id: 'geom-diamond', label: 'Diamond Hourglass', category: 'Geometric', geom: true },
  { id: 'geom-vesica', label: 'Vesica Arch', category: 'Geometric', geom: true },
  { id: 'geom-rings', label: 'Three Centers', category: 'Geometric', geom: true },
  { id: 'geom-axis', label: 'Cross Axis', category: 'Geometric', geom: true },
  { id: 'hexagon', label: 'Hexagon', category: 'Geometric', component: Hexagon },
  { id: 'triangle', label: 'Triangle', category: 'Geometric', component: Triangle },
  { id: 'diamond', label: 'Diamond', category: 'Geometric', component: Diamond },
  { id: 'orbit', label: 'Orbit', category: 'Geometric', component: Orbit },
  { id: 'star', label: 'Star', category: 'Geometric', component: Star },
  { id: 'sparkles', label: 'Sparkles', category: 'Geometric', component: Sparkles },

  // Ideas & Philosophy
  { id: 'lightbulb', label: 'Lightbulb', category: 'Ideas', component: Lightbulb },
  { id: 'compass', label: 'Compass', category: 'Ideas', component: Compass },
  { id: 'eye', label: 'Eye', category: 'Ideas', component: Eye },
  { id: 'hourglass', label: 'Hourglass', category: 'Ideas', component: Hourglass },
  { id: 'key', label: 'Key', category: 'Ideas', component: Key },
  { id: 'landmark', label: 'Landmark', category: 'Ideas', component: Landmark },
  { id: 'crown', label: 'Crown', category: 'Ideas', component: Crown },
  { id: 'globe', label: 'Globe', category: 'Ideas', component: Globe },
  { id: 'map', label: 'Map', category: 'Ideas', component: Map },
  { id: 'target', label: 'Target', category: 'Ideas', component: Target },

  // Structure & Pairs
  { id: 'grid-3x3', label: '3x3 Grid', category: 'Structure', component: Grid3x3 },
  { id: 'layout-grid', label: 'Layout Grid', category: 'Structure', component: LayoutGrid },
  { id: 'layers', label: 'Layers', category: 'Structure', component: Layers },
  { id: 'arrow-left-right', label: 'Paired Arrows', category: 'Structure', component: ArrowLeftRight },
  { id: 'scale', label: 'Scale', category: 'Structure', component: Scale },
  { id: 'git-branch', label: 'Branch', category: 'Structure', component: GitBranch },
  { id: 'network', label: 'Network', category: 'Structure', component: Network },
  { id: 'waypoints', label: 'Waypoints', category: 'Structure', component: Waypoints },
  { id: 'link-2', label: 'Link', category: 'Structure', component: Link2 },
  { id: 'hash', label: 'Number Hash', category: 'Structure', component: Hash },

  // Energy & Instincts
  { id: 'flame', label: 'Flame', category: 'Energy', component: Flame },
  { id: 'zap', label: 'Bolt', category: 'Energy', component: Zap },
  { id: 'wind', label: 'Wind', category: 'Energy', component: Wind },
  { id: 'heart', label: 'Heart', category: 'Energy', component: Heart },
  { id: 'shield', label: 'Shield', category: 'Energy', component: Shield },
  { id: 'sun', label: 'Sun', category: 'Energy', component: Sun },
  { id: 'moon', label: 'Moon', category: 'Energy', component: Moon },

  // Editorial & Archive
  { id: 'book-open', label: 'Open Book', category: 'Editorial', component: BookOpen },
  { id: 'book-marked', label: 'Bookmarked Tome', category: 'Editorial', component: BookMarked },
  { id: 'bookmark', label: 'Bookmark', category: 'Editorial', component: Bookmark },
  { id: 'library', label: 'Library Shelves', category: 'Editorial', component: Library },
  { id: 'scroll-text', label: 'Scroll', category: 'Editorial', component: ScrollText },
  { id: 'file-text', label: 'Document', category: 'Editorial', component: FileText },
  { id: 'feather', label: 'Feather Quill', category: 'Editorial', component: Feather },
  { id: 'pen-tool', label: 'Fountain Pen', category: 'Editorial', component: PenTool },
  { id: 'archive', label: 'Archive Box', category: 'Editorial', component: Archive },
  { id: 'history', label: 'History', category: 'Editorial', component: History },
  { id: 'folder-open', label: 'Open Folder', category: 'Editorial', component: FolderOpen },
  { id: 'palette', label: 'Palette', category: 'Editorial', component: Palette },

  // Interface & People
  { id: 'users', label: 'Users', category: 'Interface', component: Users },
  { id: 'search', label: 'Search', category: 'Interface', component: Search },
  { id: 'menu', label: 'Menu', category: 'Interface', component: Menu },
  { id: 'list', label: 'List', category: 'Interface', component: List },
  { id: 'table-2', label: 'Table', category: 'Interface', component: Table2 },
  { id: 'download', label: 'Download', category: 'Interface', component: Download },
  { id: 'edit-3', label: 'Edit', category: 'Interface', component: Edit3 },
];

export const PRESET_MAP: Record<string, IconPresetDef> = Object.fromEntries(
  ICON_PRESETS.map((p) => [p.id, p]),
);

export const ICON_SLOTS: readonly IconSlotDef[] = [
  {
    id: 'masthead.emblem',
    group: 'Masthead',
    label: 'Masthead Emblem',
    location: 'Beside the publication title at the top of every page',
    defaultValue: { kind: 'preset', id: 'geom-hexad' },
  },
  {
    id: 'library.house',
    group: 'Library',
    label: 'Enneagram of Ideas',
    location: 'Library landing card 1',
    defaultValue: { kind: 'preset', id: 'geom-circle-triangle' },
  },
  {
    id: 'library.core-types',
    group: 'Library',
    label: 'Core Types (1 to 9)',
    location: 'Library landing card 2',
    defaultValue: { kind: 'preset', id: 'grid-3x3' },
  },
  {
    id: 'library.tritypes',
    group: 'Library',
    label: 'Tritypes (27 Stems)',
    location: 'Library landing card 3',
    defaultValue: { kind: 'preset', id: 'layers' },
  },
  {
    id: 'library.wings',
    group: 'Library',
    label: 'Wings (18 Pairs)',
    location: 'Library landing card 4',
    defaultValue: { kind: 'preset', id: 'arrow-left-right' },
  },
  {
    id: 'library.instincts',
    group: 'Library',
    label: 'Instinctual Drives',
    location: 'Library landing card 5',
    defaultValue: { kind: 'preset', id: 'flame' },
  },
  {
    id: 'library.perspectives',
    group: 'Library',
    label: 'Author Perspectives',
    location: 'Library landing card 6',
    defaultValue: { kind: 'preset', id: 'users' },
  },
  {
    id: 'library.glossary',
    group: 'Library',
    label: 'Glossary & Reference',
    location: 'Button inside Library sub-views and modals',
    defaultValue: { kind: 'preset', id: 'book-open' },
  },
  {
    id: 'topbar.themeDark',
    group: 'Navigation',
    label: 'Dark Mode Toggle',
    location: 'Top bar button shown in light mode',
    defaultValue: { kind: 'preset', id: 'moon' },
  },
  {
    id: 'topbar.themeLight',
    group: 'Navigation',
    label: 'Light Mode Toggle',
    location: 'Top bar button shown in dark mode',
    defaultValue: { kind: 'preset', id: 'sun' },
  },
  {
    id: 'topbar.mobileMenu',
    group: 'Navigation',
    label: 'Mobile Menu Button',
    location: 'Top bar navigation drawer trigger on small screens',
    defaultValue: { kind: 'preset', id: 'menu' },
  },
  {
    id: 'catalog.search',
    group: 'Catalog',
    label: 'Catalog Search',
    location: 'Search field inside the main Catalog',
    defaultValue: { kind: 'preset', id: 'search' },
  },
  {
    id: 'catalog.grid',
    group: 'Catalog',
    label: 'Grid View Toggle',
    location: 'Catalog layout switcher',
    defaultValue: { kind: 'preset', id: 'layout-grid' },
  },
  {
    id: 'catalog.table',
    group: 'Catalog',
    label: 'Table View Toggle',
    location: 'Catalog layout switcher',
    defaultValue: { kind: 'preset', id: 'list' },
  },
  {
    id: 'catalog.download',
    group: 'Catalog',
    label: 'Card Export / Download',
    location: 'Entry cards and detail modal download button',
    defaultValue: { kind: 'preset', id: 'download' },
  },
  {
    id: 'catalog.compare',
    group: 'Catalog',
    label: 'Compare Entries',
    location: 'Entry detail modal compare action',
    defaultValue: { kind: 'preset', id: 'arrow-left-right' },
  },
];

export const SLOT_MAP: Record<SiteIconSlotId, IconSlotDef> = Object.fromEntries(
  ICON_SLOTS.map((s) => [s.id, s]),
) as Record<SiteIconSlotId, IconSlotDef>;

export function isSafeCustomIconSrc(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeIconValue(value: unknown): IconValue | null {
  if (!value || typeof value !== 'object') return null;
  const obj = value as Record<string, unknown>;
  if (obj.kind === 'preset' && typeof obj.id === 'string' && obj.id in PRESET_MAP) {
    return { kind: 'preset', id: obj.id };
  }
  if (obj.kind === 'image' && typeof obj.src === 'string' && isSafeCustomIconSrc(obj.src)) {
    return {
      kind: 'image',
      src: obj.src.trim(),
      name: typeof obj.name === 'string' ? obj.name.slice(0, 60) : undefined,
    };
  }
  return null;
}

export function loadIconOverrides(): IconOverridesMap {
  try {
    const raw = window.localStorage.getItem(ICON_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: IconOverridesMap = {};
    for (const slot of ICON_SLOTS) {
      const sanitized = sanitizeIconValue((parsed as Record<string, unknown>)[slot.id]);
      if (sanitized) out[slot.id] = sanitized;
    }
    return out;
  } catch {
    return {};
  }
}

function writeIconOverrides(next: IconOverridesMap): void {
  try {
    if (Object.keys(next).length === 0) {
      window.localStorage.removeItem(ICON_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ICON_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  try {
    window.dispatchEvent(new CustomEvent(ICON_CHANGE_EVENT));
  } catch {
    // Ignore event dispatch errors
  }
}

export function saveIconOverride(slotId: SiteIconSlotId, value: IconValue): void {
  const safe = sanitizeIconValue(value);
  if (!safe) return;
  const current = loadIconOverrides();
  const def = SLOT_MAP[slotId].defaultValue;
  if (safe.kind === 'preset' && def.kind === 'preset' && safe.id === def.id) {
    delete current[slotId];
  } else {
    current[slotId] = safe;
  }
  writeIconOverrides(current);
}

export function resetIconOverride(slotId: SiteIconSlotId): void {
  const current = loadIconOverrides();
  delete current[slotId];
  writeIconOverrides(current);
}

export function resetAllIconOverrides(): void {
  writeIconOverrides({});
}

export function buildIconsExportPayload(overrides: IconOverridesMap) {
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: 'compendium-icons-v1',
    overrides,
  };
}

export function parseIconsImportPayload(rawJson: string): IconOverridesMap {
  const parsed = JSON.parse(rawJson) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid icon backup JSON.');
  }
  const obj = parsed as Record<string, unknown>;
  const source =
    obj.overrides && typeof obj.overrides === 'object' && !Array.isArray(obj.overrides)
      ? (obj.overrides as Record<string, unknown>)
      : obj;
  const next: IconOverridesMap = {};
  for (const slot of ICON_SLOTS) {
    const val = sanitizeIconValue(source[slot.id]);
    if (val) next[slot.id] = val;
  }
  writeIconOverrides(next);
  return next;
}

export function getIconLabel(value: IconValue): string {
  if (value.kind === 'image') {
    return value.name?.trim() || 'Custom image';
  }
  return PRESET_MAP[value.id]?.label ?? value.id;
}

export function useIconOverrides(): IconOverridesMap {
  const [overrides, setOverrides] = useState<IconOverridesMap>(() => loadIconOverrides());

  useEffect(() => {
    const sync = () => setOverrides(loadIconOverrides());
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === ICON_STORAGE_KEY) sync();
    };
    window.addEventListener(ICON_CHANGE_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(ICON_CHANGE_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return overrides;
}

export function useSiteIcon(slotId: SiteIconSlotId): IconValue {
  const overrides = useIconOverrides();
  return overrides[slotId] ?? SLOT_MAP[slotId].defaultValue;
}
