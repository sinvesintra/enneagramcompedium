import type { EnneagramEntry } from '../types/enneagram';
import { findTritypeProfile, getOrderedTritypeBreakdown } from './tritypes';
import { compareEntriesByTypeOrder } from './validation';

const RAW_CSV_COLUMNS: ReadonlyArray<keyof EnneagramEntry> = [
  'id',
  'name',
  'subtitle',
  'category',
  'core',
  'wing',
  'trifix',
  'trifixWings',
  'instincts',
  'imageUrl',
  'typingVideoUrl',
  'videoVisibility',
  'videoTimestamps',
  'coreEvidence',
  'trifixEvidence',
  'subtypeNotes',
  'sourceCredit',
  'notes',
  'visibility',
  'verificationStatus',
  'createdBy',
  'updatedBy',
  'createdAt',
  'updatedAt',
];

const DERIVED_TRITYPE_COLUMNS = [
  'tritypeCanonicalStem',
  'tritypeTitle',
  'tritypeGiftIssueFormula',
  'tritypeGiftSummary',
  'tritypeIssueSummary',
  'tritypeFrictionLoop',
  'tritypeLegacyAliases',
] as const;

const CSV_COLUMNS = [...RAW_CSV_COLUMNS, ...DERIVED_TRITYPE_COLUMNS] as const;

function getEntryTritypeMetadata(entry: EnneagramEntry) {
  const profile = findTritypeProfile(entry.trifix);
  const ordered = getOrderedTritypeBreakdown(entry.trifix);
  return {
    canonicalStem: profile?.code ?? '',
    orderedStem: ordered?.orderedCode ?? entry.trifix.trim(),
    title: profile?.title ?? '',
    virtueFixationFormula: ordered?.formula ?? profile?.giftIssueFormula ?? '',
    virtueSummary: profile?.giftSummary ?? '',
    fixationSummary: profile?.issueSummary ?? '',
    coreFriction: profile?.coreFriction ?? '',
    leadOrderNuance: profile?.leadOrderNuance ? { ...profile.leadOrderNuance } : null,
    stressIntegration: profile?.stressIntegration ? { ...profile.stressIntegration } : null,
    historicalAliases: profile?.legacyAliases ? [...profile.legacyAliases] : [],
    giftIssueFormula: ordered?.formula ?? profile?.giftIssueFormula ?? '',
    giftSummary: profile?.giftSummary ?? '',
    issueSummary: profile?.issueSummary ?? '',
    frictionLoop: profile?.frictionLoop ?? '',
    operationalDistinction: profile?.operationalDistinction ?? '',
    legacyAliases: profile?.legacyAliases ? [...profile.legacyAliases] : [],
  };
}

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function escapeCsvCell(raw: string | null | undefined): string {
  const value = raw ?? '';
  const neutralized = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function sanitizeFilenameSegment(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  return cleaned || 'backup';
}

function triggerDownload(content: string, mimeType: string, filename: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportEntriesAsJson(
  entries: EnneagramEntry[],
  scopeLabel = 'backup',
): void {
  const sorted = [...entries].sort(compareEntriesByTypeOrder);
  const enriched = sorted.map((entry) => ({
    ...entry,
    tritypeMeta: getEntryTritypeMetadata(entry),
  }));
  const payload = {
    exportedAt: new Date().toISOString(),
    taxonomy: 'Virtue/Fixation Table v1',
    count: enriched.length,
    entries: enriched,
  };
  const filename = `enneagram-database-${sanitizeFilenameSegment(scopeLabel)}-${getDateStamp()}.json`;
  triggerDownload(
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8',
    filename,
  );
}

export function exportEntriesAsCsv(
  entries: EnneagramEntry[],
  scopeLabel = 'backup',
): void {
  const sorted = [...entries].sort(compareEntriesByTypeOrder);
  const header = CSV_COLUMNS.join(',');
  const rows = sorted.map((entry) => {
    const meta = getEntryTritypeMetadata(entry);
    const derivedValues: Record<(typeof DERIVED_TRITYPE_COLUMNS)[number], string> = {
      tritypeCanonicalStem: meta.canonicalStem,
      tritypeTitle: meta.title,
      tritypeGiftIssueFormula: meta.giftIssueFormula,
      tritypeGiftSummary: meta.giftSummary,
      tritypeIssueSummary: meta.issueSummary,
      tritypeFrictionLoop: meta.frictionLoop,
      tritypeLegacyAliases: meta.legacyAliases.join(' | '),
    };
    return CSV_COLUMNS.map((col) => {
      if (col in derivedValues) {
        return escapeCsvCell(derivedValues[col as (typeof DERIVED_TRITYPE_COLUMNS)[number]]);
      }
      const val = entry[col as keyof EnneagramEntry];
      const str = Array.isArray(val) ? JSON.stringify(val) : val == null ? '' : String(val);
      return escapeCsvCell(str);
    }).join(',');
  });
  // Prefix UTF-8 BOM so Excel preserves accented characters cleanly
  const csv = `\uFEFF${[header, ...rows].join('\r\n')}`;
  const filename = `enneagram-database-${sanitizeFilenameSegment(scopeLabel)}-${getDateStamp()}.csv`;
  triggerDownload(csv, 'text/csv;charset=utf-8', filename);
}
