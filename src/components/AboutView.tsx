import {
  Check,
  Eye,
  ImagePlus,
  Link2,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { type ChangeEvent, type DragEvent, type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { uploadImageFile } from '../lib/firebase';
import {
  ALLOWED_UPLOAD_IMAGE_TYPES,
  DEFAULT_SITE_SETTINGS,
  FIELD_LIMITS,
  MAX_UPLOAD_IMAGE_BYTES,
  getSafeImageSrc,
  parseSafeUploadedImagePath,
  sanitizeSiteSettingsInput,
  stripControlChars,
  validateSiteSettingsInput,
  type SiteSettingsValidationErrors,
} from '../lib/validation';
import type {
  AboutTextAlignment,
  SiteSettings,
  SiteSettingsInput,
} from '../types/enneagram';
import {
  type ArticleImageTone,
  SafeArticleContent,
  renderSafeInline,
} from './SafeArticleContent';

interface AboutViewProps {
  settings: SiteSettings;
  isOwner: boolean;
  onSaveSettings: (input: SiteSettingsInput) => Promise<void>;
}

const ALLOWED_EXTENSION_REGEX = /\.(png|jpe?g|webp|gif|avif)$/i;
const MARKDOWN_IMAGE_REGEX = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
const ABOUT_ALIGNMENT_OPTIONS: { value: AboutTextAlignment; label: string }[] = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
  { value: 'justify', label: 'Justify' },
];

interface EmbeddedAboutImage {
  id: string;
  start: number;
  end: number;
  alt: string;
  src: string;
  isUploaded: boolean;
}

function sanitizeCaptionForMarkdown(raw: string): string {
  return stripControlChars(raw)
    .replace(/[\[\]()\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}

function deriveCaptionFromFilename(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '');
  const spaced = withoutExt.replace(/[_-]+/g, ' ').trim();
  return sanitizeCaptionForMarkdown(spaced);
}

function extractEmbeddedImages(content: string): EmbeddedAboutImage[] {
  const results: EmbeddedAboutImage[] = [];
  MARKDOWN_IMAGE_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = MARKDOWN_IMAGE_REGEX.exec(content)) !== null) {
    const safeSrc = getSafeImageSrc(match[2]);
    if (safeSrc) {
      results.push({
        id: `${idx}:${match.index}:${safeSrc}`,
        start: match.index,
        end: match.index + match[0].length,
        alt: match[1],
        src: safeSrc,
        isUploaded: parseSafeUploadedImagePath(safeSrc) !== null,
      });
      idx += 1;
    }
  }
  return results;
}

interface SideLayoutSplit {
  sideImages: EmbeddedAboutImage[];
  proseContent: string;
}

function splitAboutSideImagesAndProse(content: string): SideLayoutSplit {
  const sideImages: EmbeddedAboutImage[] = [];
  const keptLines: string[] = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  let idx = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    const match = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(trimmed);
    if (match) {
      const safeSrc = getSafeImageSrc(match[2]);
      if (safeSrc) {
        sideImages.push({
          id: `side:${idx}:${safeSrc}`,
          start: 0,
          end: 0,
          alt: match[1].trim(),
          src: safeSrc,
          isUploaded: parseSafeUploadedImagePath(safeSrc) !== null,
        });
        idx += 1;
        continue;
      }
    }
    keptLines.push(line);
  }

  return {
    sideImages,
    proseContent: keptLines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
  };
}

interface PillarItem {
  title: string | null;
  body: string;
}

interface AboutBroadsheetStructure {
  leadParagraphs: string[];
  pillarHeading: string | null;
  pillars: PillarItem[];
  trailingMarkdown: string;
}

const ROMAN_NUMERALS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

function toRoman(num: number): string {
  return ROMAN_NUMERALS[num - 1] ?? String(num);
}

function parsePillarItem(raw: string): PillarItem {
  const trimmed = raw.trim();

  // Pattern 1: **Title:** body  OR  **Title**: body  OR  **Title** - body
  const boldMatch = /^\*\*([^*]+?)(?::)?\*\*\s*(?::|-)?\s*(.+)$/.exec(trimmed);
  if (boldMatch) {
    const title = boldMatch[1].replace(/:\s*$/, '').trim();
    const body = boldMatch[2].trim();
    if (title && body) {
      return { title, body };
    }
  }

  // Pattern 2: Plain "Title: body" (skip URLs like https://)
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 0 && colonIdx <= 64) {
    const candidateTitle = trimmed.slice(0, colonIdx).trim();
    const candidateBody = trimmed.slice(colonIdx + 1).trim();
    if (
      candidateTitle &&
      candidateBody &&
      !/https?$/i.test(candidateTitle) &&
      !/^\/|^</.test(candidateBody)
    ) {
      return { title: candidateTitle, body: candidateBody };
    }
  }

  return { title: null, body: trimmed };
}

function isMarkdownBlockLine(line: string): boolean {
  return (
    /^(-{3,}|\*{3,}|_{3,})$/.test(line) ||
    /^(#{1,3})\s+/.test(line) ||
    /^>\s?/.test(line) ||
    /^[-*]\s+/.test(line) ||
    /^\d+\.\s+/.test(line) ||
    /^!\[([^\]]*)\]\(([^)\s]+)\)$/.test(line)
  );
}

function parseAboutBroadsheet(proseContent: string): AboutBroadsheetStructure {
  const lines = proseContent.replace(/\r\n/g, '\n').split('\n');
  const leadParagraphs: string[] = [];
  let i = 0;

  // 1. Collect leading prose paragraphs (skip blank lines)
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }
    if (isMarkdownBlockLine(trimmed)) {
      break;
    }
    const paraLines: string[] = [];
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next || isMarkdownBlockLine(next)) break;
      paraLines.push(next);
      i += 1;
    }
    if (paraLines.length > 0) {
      leadParagraphs.push(paraLines.join('\n'));
    }
  }

  // Save pointer in case no bullet list follows
  let scanIdx = i;
  let pillarHeading: string | null = null;

  // Skip optional horizontal rule and/or single heading immediately before a bullet list
  while (scanIdx < lines.length) {
    const trimmed = lines[scanIdx].trim();
    if (!trimmed || /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      scanIdx += 1;
      continue;
    }
    const hMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (hMatch && !pillarHeading) {
      pillarHeading = hMatch[2].trim();
      scanIdx += 1;
      continue;
    }
    break;
  }

  // 2. Collect unordered list items (allowing blank lines between items)
  const pillars: PillarItem[] = [];
  if (scanIdx < lines.length && /^[-*]\s+/.test(lines[scanIdx].trim())) {
    while (scanIdx < lines.length) {
      const trimmed = lines[scanIdx].trim();
      if (!trimmed) {
        // Look ahead to see if another bullet item continues this list
        let lookahead = scanIdx + 1;
        while (lookahead < lines.length && !lines[lookahead].trim()) {
          lookahead += 1;
        }
        if (lookahead < lines.length && /^[-*]\s+/.test(lines[lookahead].trim())) {
          scanIdx = lookahead;
          continue;
        }
        break;
      }
      if (/^[-*]\s+/.test(trimmed)) {
        pillars.push(parsePillarItem(trimmed.replace(/^[-*]\s+/, '')));
        scanIdx += 1;
      } else {
        break;
      }
    }
    i = scanIdx;
  } else {
    pillarHeading = null;
  }

  const trailingMarkdown = lines.slice(i).join('\n').replace(/\n{3,}/g, '\n\n').trim();

  return {
    leadParagraphs,
    pillarHeading,
    pillars,
    trailingMarkdown,
  };
}

function formatUpdatedDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(ts));
}

function buildSettingsPayload(
  settings: SiteSettings,
  overrides: Pick<
    SiteSettingsInput,
    'aboutAlignment' | 'aboutTitle' | 'aboutSubtitle' | 'aboutContent'
  >,
): SiteSettingsInput {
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
    aboutAlignment: overrides.aboutAlignment,
    aboutTitle: overrides.aboutTitle,
    aboutSubtitle: overrides.aboutSubtitle,
    aboutContent: overrides.aboutContent,
    hiddenPages: [...(settings.hiddenPages ?? [])],
  };
}

export function AboutView({ settings, isOwner, onSaveSettings }: AboutViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editorMode, setEditorMode] = useState<'write' | 'preview'>('write');
  const [titleDraft, setTitleDraft] = useState(settings.aboutTitle || DEFAULT_SITE_SETTINGS.aboutTitle);
  const [subtitleDraft, setSubtitleDraft] = useState(settings.aboutSubtitle || '');
  const [contentDraft, setContentDraft] = useState(settings.aboutContent || '');
  const [alignmentDraft, setAlignmentDraft] = useState<AboutTextAlignment>(
    settings.aboutAlignment ?? DEFAULT_SITE_SETTINGS.aboutAlignment,
  );
  const [errors, setErrors] = useState<SiteSettingsValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  // Image upload & insertion controls (owner edit mode)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const contentDraftRef = useRef(contentDraft);
  contentDraftRef.current = contentDraft;
  const selectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState('');
  const [insertPlacement, setInsertPlacement] = useState<'cursor' | 'top'>('cursor');
  const [showUrlInsert, setShowUrlInsert] = useState(false);
  const [externalUrlDraft, setExternalUrlDraft] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [imageTone, setImageTone] = useState<ArticleImageTone>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('enneagram_about_image_tone');
      if (saved === 'grayscale' || saved === 'sepia' || saved === 'color') {
        return saved;
      }
    }
    return 'sepia';
  });

  const handleSetImageTone = (tone: ArticleImageTone) => {
    setImageTone(tone);
    try {
      window.localStorage.setItem('enneagram_about_image_tone', tone);
    } catch {
      // ignore
    }
  };

  const embeddedImages = useMemo(() => extractEmbeddedImages(contentDraft), [contentDraft]);
  const thumbnailFilterClass =
    imageTone === 'grayscale'
      ? 'grayscale contrast-[1.06]'
      : imageTone === 'sepia'
        ? 'sepia-[0.4] contrast-[1.05] brightness-[0.98]'
        : '';

  useEffect(() => {
    if (!isEditing) {
      setTitleDraft(settings.aboutTitle || DEFAULT_SITE_SETTINGS.aboutTitle);
      setSubtitleDraft(settings.aboutSubtitle || '');
      setContentDraft(settings.aboutContent || '');
      setAlignmentDraft(settings.aboutAlignment ?? DEFAULT_SITE_SETTINGS.aboutAlignment);
    }
  }, [
    settings.aboutTitle,
    settings.aboutSubtitle,
    settings.aboutContent,
    settings.aboutAlignment,
    isEditing,
  ]);

  useEffect(() => {
    if (!savedBanner) return;
    const timer = window.setTimeout(() => setSavedBanner(false), 3200);
    return () => window.clearTimeout(timer);
  }, [savedBanner]);

  const handleStartEdit = () => {
    const initialContent = settings.aboutContent || '';
    setTitleDraft(settings.aboutTitle || DEFAULT_SITE_SETTINGS.aboutTitle);
    setSubtitleDraft(settings.aboutSubtitle || '');
    setContentDraft(initialContent);
    setAlignmentDraft(settings.aboutAlignment ?? DEFAULT_SITE_SETTINGS.aboutAlignment);
    selectionRef.current = { start: initialContent.length, end: initialContent.length };
    setErrors({});
    setSaveError(null);
    setImageError(null);
    setCaptionDraft('');
    setExternalUrlDraft('');
    setShowUrlInsert(false);
    setEditorMode('write');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (saving || imageUploading) return;
    setIsEditing(false);
    setErrors({});
    setSaveError(null);
    setImageError(null);
  };

  const handleLoadDefaults = () => {
    if (saving || imageUploading) return;
    setTitleDraft(DEFAULT_SITE_SETTINGS.aboutTitle);
    setSubtitleDraft(DEFAULT_SITE_SETTINGS.aboutSubtitle);
    setContentDraft(DEFAULT_SITE_SETTINGS.aboutContent);
    setAlignmentDraft(DEFAULT_SITE_SETTINGS.aboutAlignment);
    selectionRef.current = {
      start: DEFAULT_SITE_SETTINGS.aboutContent.length,
      end: DEFAULT_SITE_SETTINGS.aboutContent.length,
    };
    setErrors({});
    setSaveError(null);
    setImageError(null);
  };

  function syncSelectionFromTextarea() {
    const el = textareaRef.current;
    if (!el) return;
    selectionRef.current = {
      start: el.selectionStart ?? contentDraftRef.current.length,
      end: el.selectionEnd ?? contentDraftRef.current.length,
    };
  }

  function insertImageMarkdown(src: string, rawCaption: string, placement: 'cursor' | 'top') {
    const cleanCaption = sanitizeCaptionForMarkdown(rawCaption);
    const snippet = `![${cleanCaption}](${src})`;

    const prev = contentDraftRef.current;
    let nextText: string;
    let nextCursorPos: number;

    if (placement === 'top') {
      const trimmedPrev = prev.replace(/^\n+/, '');
      nextText = trimmedPrev ? `${snippet}\n\n${trimmedPrev}` : snippet;
      nextCursorPos = snippet.length;
    } else {
      const start = Math.max(0, Math.min(selectionRef.current.start, prev.length));
      const end = Math.max(start, Math.min(selectionRef.current.end, prev.length));
      const before = prev.slice(0, start);
      const after = prev.slice(end);

      const prefix =
        before.length === 0
          ? ''
          : before.endsWith('\n\n')
            ? ''
            : before.endsWith('\n')
              ? '\n'
              : '\n\n';
      const suffix =
        after.length === 0
          ? ''
          : after.startsWith('\n\n')
            ? ''
            : after.startsWith('\n')
              ? '\n'
              : '\n\n';

      nextText = `${before}${prefix}${snippet}${suffix}${after}`;
      nextCursorPos = before.length + prefix.length + snippet.length;
    }

    if (nextText.length > FIELD_LIMITS.aboutContentMax) {
      setImageError(
        `Adding this image exceeds the ${FIELD_LIMITS.aboutContentMax.toLocaleString()}-character limit.`,
      );
      return;
    }

    setContentDraft(nextText);
    selectionRef.current = { start: nextCursorPos, end: nextCursorPos };
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCursorPos, nextCursorPos);
      }
    });

    if (errors.aboutContent) {
      setErrors((prevErrors) => ({ ...prevErrors, aboutContent: undefined }));
    }
  }

  async function processUploadedFile(file: File | undefined) {
    if (!file || imageUploading || saving || !isOwner) return;
    setImageError(null);

    const hasAllowedType = ALLOWED_UPLOAD_IMAGE_TYPES.includes(
      file.type.toLowerCase() as (typeof ALLOWED_UPLOAD_IMAGE_TYPES)[number],
    );
    const hasAllowedExt = ALLOWED_EXTENSION_REGEX.test(file.name);
    if (!hasAllowedType && !hasAllowedExt) {
      setImageError('Choose a PNG, JPEG, WebP, GIF, or AVIF image.');
      return;
    }

    if (file.size === 0) {
      setImageError('Select a non-empty image file.');
      return;
    }

    if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
      setImageError('Image must be 4 MB or smaller.');
      return;
    }

    const fallbackCaption = deriveCaptionFromFilename(file.name);
    const chosenCaption = captionDraft.trim() || fallbackCaption;

    setImageUploading(true);
    try {
      const uploaded = await uploadImageFile(file);
      insertImageMarkdown(uploaded.url, chosenCaption, insertPlacement);
      setCaptionDraft('');
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not upload image. Please try again.');
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    void processUploadedFile(file);
  }

  function handleDrop(e: DragEvent<HTMLElement>) {
    const hasFiles = e.dataTransfer?.files && e.dataTransfer.files.length > 0;
    if (!hasFiles) return;
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    void processUploadedFile(file);
  }

  function handleInsertExternalUrl() {
    setImageError(null);
    const safeUrl = getSafeImageSrc(externalUrlDraft);
    if (!safeUrl) {
      setImageError('Enter a valid public https:// or http:// image URL.');
      return;
    }
    insertImageMarkdown(safeUrl, captionDraft, insertPlacement);
    setExternalUrlDraft('');
    setCaptionDraft('');
    setShowUrlInsert(false);
  }

  function handleUpdateEmbeddedCaption(image: EmbeddedAboutImage, nextCaption: string) {
    const cleanAlt = nextCaption.replace(/[\[\]()\r\n]/g, ' ');
    const replacement = `![${cleanAlt}](${image.src})`;
    setContentDraft((prev) => {
      if (prev.slice(image.start, image.end) !== `![${image.alt}](${image.src})`) {
        return prev;
      }
      const next = `${prev.slice(0, image.start)}${replacement}${prev.slice(image.end)}`;
      return next.length <= FIELD_LIMITS.aboutContentMax ? next : prev;
    });
  }

  function handleRemoveEmbeddedImage(image: EmbeddedAboutImage) {
    setContentDraft((prev) => {
      if (prev.slice(image.start, image.end) !== `![${image.alt}](${image.src})`) {
        return prev;
      }
      const nextRaw = `${prev.slice(0, image.start)}${prev.slice(image.end)}`;
      return nextRaw
        .replace(/\n{3,}/g, '\n\n')
        .replace(/^\n+/, '')
        .replace(/\n+$/, '');
    });
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (imageUploading) return;
    setSaveError(null);

    const payload = buildSettingsPayload(settings, {
      aboutAlignment: alignmentDraft,
      aboutTitle: titleDraft,
      aboutSubtitle: subtitleDraft,
      aboutContent: contentDraft,
    });

    const validationErrors = validateSiteSettingsInput(payload);
    setErrors(validationErrors);
    if (
      validationErrors.aboutTitle ||
      validationErrors.aboutSubtitle ||
      validationErrors.aboutContent
    ) {
      return;
    }

    const sanitized = sanitizeSiteSettingsInput(payload);
    setSaving(true);
    try {
      await onSaveSettings(sanitized);
      setIsEditing(false);
      setSavedBanner(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save About page.');
    } finally {
      setSaving(false);
    }
  };

  const displayTitle = (settings.aboutTitle || DEFAULT_SITE_SETTINGS.aboutTitle).trim();
  const displaySubtitle = (settings.aboutSubtitle || '').trim();
  const displayContent = (settings.aboutContent || '').trim();
  const displayImages = useMemo(() => extractEmbeddedImages(displayContent), [displayContent]);
  const displaySplit = useMemo(() => splitAboutSideImagesAndProse(displayContent), [displayContent]);
  const previewSplit = useMemo(() => splitAboutSideImagesAndProse(contentDraft), [contentDraft]);
  const updatedDate = formatUpdatedDate(settings.updatedAt);

  const activeSplit = isEditing ? previewSplit : displaySplit;
  const activeSideImages = activeSplit.sideImages;
  const activeHasImages = isEditing ? embeddedImages.length > 0 : displayImages.length > 0;

  function renderUtilityControls(showEditButton: boolean) {
    if (!activeHasImages && !showEditButton) return null;

    return (
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {activeHasImages && (
          <div
            className="inline-flex border border-[var(--border-line)] bg-[var(--bg-surface)] shrink-0"
            role="group"
            aria-label="Image filter treatment"
          >
            {(
              [
                ['sepia', 'Sepia'],
                ['grayscale', 'B&W'],
                ['color', 'Color'],
              ] as const
            ).map(([tone, label]) => (
              <button
                key={tone}
                type="button"
                onClick={() => handleSetImageTone(tone)}
                className={`h-7 px-2 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  imageTone === tone
                    ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {showEditButton && (
          <button
            type="button"
            onClick={handleStartEdit}
            className="inline-flex items-center justify-center gap-1.5 h-7 px-2.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[11px] font-mono uppercase tracking-[0.08em] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3 h-3 shrink-0" />
            <span>Edit About</span>
          </button>
        )}
      </div>
    );
  }

  function renderPortraitCluster(images: EmbeddedAboutImage[]) {
    if (images.length === 0) return null;
    const isSingle = images.length === 1;

    return (
      <aside
        aria-label="About archival portrait"
        className={`flex flex-wrap items-start gap-2.5 ${isSingle ? '' : 'justify-start md:justify-end'}`}
      >
        {images.map((img, idx) => (
          <figure
            key={img.id}
            className={`border border-[var(--border-line)] bg-[var(--bg-surface)] p-1.5 ${
              isSingle ? 'w-32 sm:w-36 md:w-[152px]' : 'w-24 sm:w-28'
            }`}
          >
            <div className="border border-[var(--border-strong)] bg-[var(--bg-bar)] overflow-hidden flex items-center justify-center">
              <img
                src={img.src}
                alt={img.alt || `About portrait ${idx + 1}`}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className={`w-full h-auto object-contain transition-all duration-300 ${
                  isSingle ? 'max-h-44' : 'max-h-28'
                } ${thumbnailFilterClass}`}
              />
            </div>
            {img.alt && (
              <figcaption className="mt-1.5 px-0.5 text-center font-serif italic text-[11.5px] text-[var(--text-muted)] leading-tight break-words">
                {img.alt}
              </figcaption>
            )}
          </figure>
        ))}
      </aside>
    );
  }

  function renderAboutBroadsheetBody(
    split: SideLayoutSplit,
    alignment: AboutTextAlignment,
  ) {
    const parsed = parseAboutBroadsheet(split.proseContent);
    const hasTwoColumns = parsed.leadParagraphs.length >= 2;
    const midIndex = Math.ceil(parsed.leadParagraphs.length / 2);
    const colLeft = hasTwoColumns ? parsed.leadParagraphs.slice(0, midIndex) : parsed.leadParagraphs;
    const colRight = hasTwoColumns ? parsed.leadParagraphs.slice(midIndex) : [];
    const allowDropCap = alignment === 'left' || alignment === 'justify';

    return (
      <div className="space-y-6 min-w-0">
        {/* Multi-column editorial body */}
        {parsed.leadParagraphs.length > 0 && (
          <div
            className={
              hasTwoColumns
                ? 'grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-0 min-w-0'
                : 'max-w-[70ch] min-w-0'
            }
          >
            <div
              className={`min-w-0 space-y-3.5 ${hasTwoColumns ? 'md:pr-7' : ''}`}
              style={{ textAlign: alignment }}
            >
              {colLeft.map((para, pIdx) => (
                <p
                  key={`lead-l-${pIdx}`}
                  className={`text-[14px] sm:text-[14.5px] text-[var(--text-secondary)] leading-[1.6] break-words ${
                    allowDropCap && pIdx === 0
                      ? 'first-letter:float-left first-letter:font-masthead first-letter:text-[2.45rem] first-letter:leading-[0.82] first-letter:pr-2 first-letter:pt-0.5 first-letter:font-bold first-letter:text-[var(--text-primary)]'
                      : ''
                  }`}
                >
                  {para.split('\n').map((line, lIdx) => (
                    <span key={lIdx}>
                      {lIdx > 0 && <br />}
                      {renderSafeInline(line, `lead-l-${pIdx}-${lIdx}`, thumbnailFilterClass)}
                    </span>
                  ))}
                </p>
              ))}
            </div>

            {hasTwoColumns && colRight.length > 0 && (
              <div
                className="min-w-0 space-y-3.5 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-[var(--border-line)] md:pl-7"
                style={{ textAlign: alignment }}
              >
                {colRight.map((para, pIdx) => (
                  <p
                    key={`lead-r-${pIdx}`}
                    className="text-[14px] sm:text-[14.5px] text-[var(--text-secondary)] leading-[1.6] break-words"
                  >
                    {para.split('\n').map((line, lIdx) => (
                      <span key={lIdx}>
                        {lIdx > 0 && <br />}
                        {renderSafeInline(line, `lead-r-${pIdx}-${lIdx}`, thumbnailFilterClass)}
                      </span>
                    ))}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2x2 Hairline Index Grid for Pillars */}
        {parsed.pillars.length > 0 && (
          <section
            aria-label={parsed.pillarHeading || 'Archival Pillars'}
            className="pt-5 border-t border-[var(--border-line)] min-w-0"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {parsed.pillarHeading || 'Archival Index'}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)] tabular-nums shrink-0">
                {toRoman(1)}{parsed.pillars.length > 1 ? ` - ${toRoman(parsed.pillars.length)}` : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-[var(--border-line)]">
              {parsed.pillars.map((pillar, idx) => {
                const isRightCol = idx % 2 === 1;
                const isSecondRowOrLater = idx >= 2;
                const borderClasses = [
                  idx > 0 ? 'border-t' : '',
                  idx === 1 ? 'sm:border-t-0' : '',
                  isSecondRowOrLater ? 'sm:border-t' : '',
                  isRightCol ? 'sm:border-l sm:pl-6' : 'sm:pr-6',
                  'border-[var(--border-line)]',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <article
                    key={`pillar-${idx}`}
                    className={`py-3.5 min-w-0 flex flex-col gap-1 ${borderClasses}`}
                    style={{ textAlign: alignment }}
                  >
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-text)] shrink-0">
                        {toRoman(idx + 1)}.
                      </span>
                      {pillar.title ? (
                        <h3 className="font-serif text-[15.5px] font-semibold text-[var(--text-primary)] leading-snug break-words">
                          {renderSafeInline(pillar.title, `pillar-t-${idx}`, thumbnailFilterClass)}
                        </h3>
                      ) : (
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                          Entry {toRoman(idx + 1)}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[13px] sm:text-[13.5px] text-[var(--text-secondary)] leading-[1.52] break-words ${
                        alignment === 'left' || alignment === 'justify' ? 'pl-5' : ''
                      }`}
                    >
                      {renderSafeInline(pillar.body, `pillar-b-${idx}`, thumbnailFilterClass)}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Any extra headings, quotes, or notes below the pillars */}
        {parsed.trailingMarkdown && (
          <div className="pt-5 border-t border-[var(--border-line)] min-w-0">
            <SafeArticleContent
              content={parsed.trailingMarkdown}
              imageTone={imageTone}
              textAlignment={alignment}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 min-w-0 overflow-x-clip">
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
        {/* Two-Column Broadsheet Masthead & Intro Band */}
        <header className="px-5 sm:px-7 py-5 sm:py-6 border-b border-[var(--border-line)] bg-[var(--bg-section)] min-w-0">
          {activeSideImages.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-5 md:gap-7 items-center min-w-0">
              <div className="min-w-0 flex flex-col justify-center">
                <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-text)] leading-snug">
                  About the Compendium · {settings.editionLabel || DEFAULT_SITE_SETTINGS.editionLabel}
                </div>
                <h1 className="mt-1.5 font-masthead text-[1.75rem] sm:text-3xl lg:text-[2.2rem] font-bold tracking-tight text-[var(--text-primary)] leading-[1.1] text-balance break-words">
                  {isEditing ? (titleDraft.trim() || 'About') : displayTitle}
                </h1>
                {!isEditing && displaySubtitle && (
                  <p className="mt-2.5 text-[13.5px] sm:text-[14.5px] text-[var(--text-secondary)] leading-[1.52] max-w-[62ch] break-words">
                    {displaySubtitle}
                  </p>
                )}
                {isEditing && subtitleDraft.trim() && (
                  <p className="mt-2.5 text-[13.5px] sm:text-[14.5px] text-[var(--text-secondary)] leading-[1.52] max-w-[62ch] break-words">
                    {subtitleDraft.trim()}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-start md:items-end gap-2.5 shrink-0 min-w-0 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-[var(--border-line)] md:pl-6">
                {renderUtilityControls(!isEditing && isOwner)}
                {renderPortraitCluster(activeSideImages)}
              </div>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 min-w-0">
              <div className="min-w-0 max-w-[68ch]">
                <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-text)] leading-snug">
                  About the Compendium · {settings.editionLabel || DEFAULT_SITE_SETTINGS.editionLabel}
                </div>
                <h1 className="mt-1.5 font-masthead text-[1.75rem] sm:text-3xl lg:text-[2.2rem] font-bold tracking-tight text-[var(--text-primary)] leading-[1.1] text-balance break-words">
                  {isEditing ? (titleDraft.trim() || 'About') : displayTitle}
                </h1>
                {!isEditing && displaySubtitle && (
                  <p className="mt-2.5 text-[13.5px] sm:text-[14.5px] text-[var(--text-secondary)] leading-[1.52] break-words">
                    {displaySubtitle}
                  </p>
                )}
              </div>

              {!isEditing && (isOwner || activeHasImages) && (
                <div className="shrink-0 md:pt-0.5">
                  {renderUtilityControls(isOwner)}
                </div>
              )}
            </div>
          )}
        </header>

        {savedBanner && !isEditing && (
          <div className="px-5 sm:px-7 py-2.5 border-b border-[var(--border-line)] bg-[var(--accent-soft)] flex items-center gap-2 text-xs font-mono text-[var(--accent-text)]">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>About section saved.</span>
          </div>
        )}

        {isEditing && isOwner ? (
          <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-5 min-w-0">
            {saveError && (
              <div className="p-3 border border-[var(--danger-border)] bg-[var(--danger-bg)] text-xs text-[var(--danger-text)]">
                {saveError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="about-title-input"
                    className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Heading
                  </label>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {titleDraft.length}/{FIELD_LIMITS.aboutTitleMax}
                  </span>
                </div>
                <input
                  id="about-title-input"
                  type="text"
                  maxLength={FIELD_LIMITS.aboutTitleMax}
                  value={titleDraft}
                  onChange={(e) => {
                    setTitleDraft(e.target.value);
                    if (errors.aboutTitle) {
                      setErrors((prev) => ({ ...prev, aboutTitle: undefined }));
                    }
                  }}
                  placeholder="About"
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors"
                />
                {errors.aboutTitle && (
                  <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.aboutTitle}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="about-subtitle-input"
                    className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    Subtitle (optional)
                  </label>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {subtitleDraft.length}/{FIELD_LIMITS.aboutSubtitleMax}
                  </span>
                </div>
                <input
                  id="about-subtitle-input"
                  type="text"
                  maxLength={FIELD_LIMITS.aboutSubtitleMax}
                  value={subtitleDraft}
                  onChange={(e) => {
                    setSubtitleDraft(e.target.value);
                    if (errors.aboutSubtitle) {
                      setErrors((prev) => ({ ...prev, aboutSubtitle: undefined }));
                    }
                  }}
                  placeholder="A short introduction to this catalog and typing method."
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors"
                />
                {errors.aboutSubtitle && (
                  <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.aboutSubtitle}</p>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="about-content-input"
                    className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]"
                  >
                    About Copy
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      {contentDraft.length}/{FIELD_LIMITS.aboutContentMax}
                    </span>
                    <div className="inline-flex border border-[var(--border-line)] bg-[var(--bg-bar)]">
                      <button
                        type="button"
                        onClick={() => setEditorMode('write')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                          editorMode === 'write'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Write</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorMode('preview')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider border-l border-[var(--border-line)] transition-colors cursor-pointer ${
                          editorMode === 'preview'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Eye className="w-3 h-3" />
                        <span>Preview</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border border-[var(--border-line)] bg-[var(--bg-section)] px-3 py-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    Copy alignment
                  </span>
                  <div
                    role="group"
                    aria-label="About copy alignment"
                    className="inline-flex border border-[var(--border-line)] bg-[var(--bg-surface)]"
                  >
                    {ABOUT_ALIGNMENT_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={alignmentDraft === option.value}
                        disabled={saving || imageUploading}
                        onClick={() => setAlignmentDraft(option.value)}
                        className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 ${
                          alignmentDraft === option.value
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {editorMode === 'write' ? (
                  <>
                    {/* Image Uploader & Placement Toolbar */}
                    <div
                      onDragOver={(e) => {
                        if (!saving && !imageUploading) {
                          e.preventDefault();
                          setDragOver(true);
                        }
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      className={`mb-3 p-3.5 border transition-colors bg-[var(--bg-section)] ${
                        dragOver
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-line)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                          Upload &amp; Insert Images
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <div
                            className="inline-flex border border-[var(--border-line)] bg-[var(--bg-bar)]"
                            role="group"
                            aria-label="Image filter treatment"
                          >
                            {(
                              [
                                ['sepia', 'Sepia'],
                                ['grayscale', 'B&W'],
                                ['color', 'Color'],
                              ] as const
                            ).map(([tone, label]) => (
                              <button
                                key={tone}
                                type="button"
                                onClick={() => handleSetImageTone(tone)}
                                className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                                  imageTone === tone
                                    ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)] font-semibold'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                          <div className="inline-flex border border-[var(--border-line)] bg-[var(--bg-bar)]">
                            <button
                              type="button"
                              onClick={() => setInsertPlacement('cursor')}
                              className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                                insertPlacement === 'cursor'
                                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              At cursor
                            </button>
                            <button
                              type="button"
                              onClick={() => setInsertPlacement('top')}
                              className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider border-l border-[var(--border-line)] transition-colors cursor-pointer ${
                                insertPlacement === 'top'
                                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              At top
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2">
                        <input
                          type="text"
                          value={captionDraft}
                          disabled={saving || imageUploading}
                          maxLength={180}
                          onChange={(e) => setCaptionDraft(e.target.value)}
                          placeholder="Optional image caption / alt text"
                          className="flex-1 min-w-[180px] px-3 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors"
                        />

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                          onChange={handleFileChange}
                          disabled={saving || imageUploading}
                          className="hidden"
                        />

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={saving || imageUploading}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {imageUploading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <ImagePlus className="w-3.5 h-3.5" />
                              <span>Upload Image</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setImageError(null);
                            setShowUrlInsert((prev) => !prev);
                          }}
                          disabled={saving || imageUploading}
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 border text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                            showUrlInsert
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                              : 'border-[var(--border-line)] bg-[var(--bg-bar)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>URL</span>
                        </button>
                      </div>

                      {showUrlInsert && (
                        <div className="mt-2.5 flex flex-wrap sm:flex-nowrap items-stretch gap-2">
                          <input
                            type="url"
                            inputMode="url"
                            value={externalUrlDraft}
                            disabled={saving || imageUploading}
                            maxLength={FIELD_LIMITS.urlMax}
                            onChange={(e) => {
                              setImageError(null);
                              setExternalUrlDraft(e.target.value);
                            }}
                            placeholder="https://example.com/diagram.png"
                            className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-text)] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleInsertExternalUrl}
                            disabled={saving || imageUploading || !externalUrlDraft.trim()}
                            className="px-3 py-1.5 border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-mono uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap cursor-pointer"
                          >
                            Insert URL
                          </button>
                        </div>
                      )}

                      <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                        Drag &amp; drop an image file here or onto the editor below (PNG, JPEG, WebP, GIF, AVIF · max 4 MB).
                      </p>

                      {imageError && (
                        <p className="mt-1.5 text-xs text-[var(--danger-text)]">{imageError}</p>
                      )}
                    </div>

                    <textarea
                      ref={textareaRef}
                      id="about-content-input"
                      rows={14}
                      maxLength={FIELD_LIMITS.aboutContentMax}
                      value={contentDraft}
                      onSelect={syncSelectionFromTextarea}
                      onKeyUp={syncSelectionFromTextarea}
                      onClick={syncSelectionFromTextarea}
                      onDragOver={(e) => {
                        if (!saving && !imageUploading && e.dataTransfer?.types?.includes('Files')) {
                          e.preventDefault();
                          setDragOver(true);
                        }
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      onChange={(e) => {
                        setContentDraft(e.target.value);
                        selectionRef.current = {
                          start: e.target.selectionStart ?? e.target.value.length,
                          end: e.target.selectionEnd ?? e.target.value.length,
                        };
                        if (errors.aboutContent) {
                          setErrors((prev) => ({ ...prev, aboutContent: undefined }));
                        }
                      }}
                      placeholder="Write about your project, typing philosophy, sources, or contact links. Supports # headings, **bold**, *italic*, - lists, > quotes, [links](https://example.com), and ![caption](url)."
                      className="w-full px-3.5 py-3 text-sm leading-relaxed bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors resize-y"
                    />
                    <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                      Formatting supported: <code className="font-mono"># Heading</code>,{' '}
                      <code className="font-mono">**bold**</code>,{' '}
                      <code className="font-mono">*italic*</code>,{' '}
                      <code className="font-mono">- list item</code>,{' '}
                      <code className="font-mono">&gt; quote</code>,{' '}
                      <code className="font-mono">[label](https://...)</code>, and{' '}
                      <code className="font-mono">![caption](url)</code>.
                    </p>

                    {embeddedImages.length > 0 && (
                      <div className="mt-4 border border-[var(--border-line)] bg-[var(--bg-section)] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                            Images in About Copy ({embeddedImages.length})
                          </span>
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            Saved when you click Save About
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2">
                          {embeddedImages.map((img, idx) => (
                            <div
                              key={img.id}
                              className="flex flex-wrap sm:flex-nowrap items-center gap-3 p-2 border border-[var(--border-line)] bg-[var(--bg-surface)]"
                            >
                              <div className="w-14 h-14 shrink-0 border border-[var(--border-strong)] bg-[var(--bg-bar)] overflow-hidden flex items-center justify-center">
                                <img
                                  src={img.src}
                                  alt={img.alt || `About figure ${idx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className={`w-full h-full object-contain transition-all duration-300 ${thumbnailFilterClass}`}
                                />
                              </div>

                              <div className="flex-1 min-w-[180px] space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                                    {img.isUploaded ? 'Uploaded image' : 'External URL'}
                                  </span>
                                  <span className="font-mono text-[10px] text-[var(--text-muted)] truncate max-w-[240px]">
                                    {img.src}
                                  </span>
                                </div>
                                <input
                                  type="text"
                                  value={img.alt}
                                  maxLength={180}
                                  onChange={(e) => handleUpdateEmbeddedCaption(img, e.target.value)}
                                  placeholder="Add caption (shown beneath figure)..."
                                  className="w-full px-2.5 py-1 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-text)] focus:outline-none"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemoveEmbeddedImage(img)}
                                title="Remove image from About copy"
                                aria-label="Remove image from About copy"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--border-line)] text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)] hover:border-[var(--danger-border)] hover:text-[var(--danger-text)] transition-colors cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="min-h-[220px] p-5 border border-[var(--border-line)] bg-[var(--bg-surface)] min-w-0">
                    {contentDraft.trim() ? (
                      renderAboutBroadsheetBody(previewSplit, alignmentDraft)
                    ) : (
                      <p className="text-sm text-[var(--text-muted)] italic">
                        Nothing to preview yet.
                      </p>
                    )}
                  </div>
                )}

                {errors.aboutContent && (
                  <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.aboutContent}</p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                disabled={saving || imageUploading}
                onClick={handleLoadDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--border-line)] bg-[var(--bg-bar)] text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Load default copy</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving || imageUploading}
                  onClick={handleCancelEdit}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--border-line)] text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={saving || imageUploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-mono uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {saving ? 'Saving...' : imageUploading ? 'Uploading image...' : 'Save About'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="px-5 sm:px-7 py-5 sm:py-6 min-w-0">
            {displayContent ? (
              renderAboutBroadsheetBody(
                displaySplit,
                settings.aboutAlignment ?? DEFAULT_SITE_SETTINGS.aboutAlignment,
              )
            ) : (
              <div className="py-10 text-center border border-dashed border-[var(--border-line)] bg-[var(--bg-section)] px-6">
                <p className="font-serif text-xl text-[var(--text-primary)]">
                  No About note yet
                </p>
                <p className="mt-2 text-sm text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
                  {isOwner
                    ? 'Click Edit About above to introduce this publication, share your typing methodology, upload images, or add helpful links.'
                    : 'The owner has not added an About note yet. Check back soon.'}
                </p>
                {isOwner && (
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    className="mt-5 inline-flex items-center gap-2 px-4 py-2 border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-mono uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Write About Section</span>
                  </button>
                )}
              </div>
            )}

            {updatedDate && displayContent && (
              <footer className="mt-6 pt-3.5 border-t border-[var(--border-line)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <span>{settings.siteTitle}</span>
                <span>Updated {updatedDate}</span>
              </footer>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
