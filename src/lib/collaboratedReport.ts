import {
  type ObservationTallySummary,
  parseObservationTallySummary,
  parsedToObservationTallySummary,
} from '../data/typingToolData';
import type { EnneagramEntry } from '../types/enneagram';
import {
  type AdminIdentityResolver,
  type WorkspaceRecord,
  buildHydratedWorkspaceRecords,
  getRecordTimestampMs,
  getRecordVisibility,
} from './adminReports';
import { formatWingsOfMovementLines } from './movementTheory';
import {
  findCenterTriadCombo,
  formatCoreWing,
  formatTrifix,
  getSafeHref,
  getShortVideoLinkLabel,
} from './validation';
import type {
  CollaboratedComparisonDimension,
  CollaboratedContributorReport,
  CollaboratedPdfExportInput,
  VideoReportClipRow,
  VideoReportTallyRow,
} from './videoReportExport';

export interface CollaboratedCandidate extends CollaboratedContributorReport {
  id: string;
  adminUid: string;
  entryId: string;
  noteId: string;
  updatedAtMs: number;
  updatedAtLabel: string;
  coreCompareValue: string;
  wingCompareValue: string;
  trifixCompareValue: string;
  stackingCompareValue: string;
}

export function normalizeSubjectKey(name: string): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function formatDateCompact(isoOrMs: string | number | null | undefined): string {
  if (!isoOrMs) return '';
  const ts = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!ts || Number.isNaN(ts)) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(ts));
}

interface ParsedFinalResultSnapshot {
  coreWingRaw: string;
  coreDigit: string;
  wingLabel: string;
  trifixRaw: string;
  instinctsRaw: string;
  womLines: string[];
  fixationSteps: string;
}

export function parseFinalResultSnapshot(
  triadSummary: string | null | undefined,
): ParsedFinalResultSnapshot | null {
  if (!triadSummary) return null;
  let coreWingRaw = '';
  let coreDigit = '';
  let wingLabel = '';
  let trifixRaw = '';
  let instinctsRaw = '';
  let womRaw = '';
  let fixationSteps = '';
  let foundAny = false;

  for (const rawLine of triadSummary.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('Final Result:')) {
      foundAny = true;
      const body = line.slice('Final Result:'.length);
      for (const segment of body.split('|')) {
        const part = segment.trim();
        if (part.startsWith('Core:')) {
          coreWingRaw = part.slice('Core:'.length).trim();
          const m = coreWingRaw.match(/^([1-9])(?:w([1-9]))?$/i);
          if (m) {
            coreDigit = m[1];
            wingLabel = m[2] ? `${m[1]}w${m[2]}` : 'None';
          }
        } else if (part.startsWith('Trifix:')) {
          trifixRaw = part.slice('Trifix:'.length).trim();
        } else if (part.startsWith('Instincts:')) {
          instinctsRaw = part.slice('Instincts:'.length).trim().toUpperCase();
        }
      }
    } else if (line.startsWith('Final WoM:')) {
      foundAny = true;
      womRaw = line.slice('Final WoM:'.length).trim();
    } else if (line.startsWith('Final Steps:')) {
      foundAny = true;
      fixationSteps = line.slice('Final Steps:'.length).trim();
    }
  }

  if (!foundAny) return null;
  return {
    coreWingRaw,
    coreDigit,
    wingLabel,
    trifixRaw,
    instinctsRaw,
    womLines: womRaw ? formatWingsOfMovementLines(womRaw) : [],
    fixationSteps,
  };
}

function buildTalliesFromTimestamps(
  timestamps: Array<{ triadPoints?: string[] }>,
): VideoReportTallyRow[] {
  const counts = new Map<string, number>();
  for (const clip of timestamps) {
    for (const rawTag of clip.triadPoints ?? []) {
      const tag = rawTag.trim();
      if (!tag) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const rows: VideoReportTallyRow[] = [];
  for (const [tag, count] of counts.entries()) {
    const combo = findCenterTriadCombo(tag);
    rows.push({
      tag,
      clipCount: count,
      manualDelta: 0,
      totalCount: count,
      centerHint: combo?.center,
      typeHint: combo?.typeCode,
    });
  }
  return rows.sort((a, b) => b.totalCount - a.totalCount || a.tag.localeCompare(b.tag));
}

export function workspaceRecordToCandidate(rec: WorkspaceRecord): CollaboratedCandidate {
  const { entry, note } = rec;
  const snapshot = parseFinalResultSnapshot(note.triadSummary);
  const parsedObs = parseObservationTallySummary(note.triadSummary);
  const obsSummary: ObservationTallySummary | undefined = parsedObs.hasAny
    ? parsedToObservationTallySummary(parsedObs)
    : undefined;

  const entryCoreLabel = entry.core ? formatCoreWing(entry.core, entry.wing) : '';
  const entryCoreDigit = entry.core || '';
  const entryWingLabel = entry.core
    ? entry.wing
      ? `${entry.core}w${entry.wing}`
      : 'None'
    : '';
  const entryTrifixLabel = entry.trifix
    ? formatTrifix(entry.trifix, entry.trifixWings) || entry.trifix
    : '';
  const entryInstinctsLabel = entry.instincts ? entry.instincts.toUpperCase() : '';
  const entryWomLines = formatWingsOfMovementLines(entry.wingsOfMovement);
  const entrySteps = (entry.fixationSteps ?? '').trim();

  const resolvedCoreWing =
    snapshot && snapshot.coreWingRaw
      ? snapshot.coreWingRaw
      : entryCoreLabel || 'Unset';
  const resolvedCoreDigit =
    snapshot && snapshot.coreDigit
      ? snapshot.coreDigit
      : entryCoreDigit || 'Unset';
  const resolvedWingLabel =
    snapshot && snapshot.wingLabel
      ? snapshot.wingLabel
      : entryWingLabel || 'Unset';
  const resolvedTrifix =
    snapshot && snapshot.trifixRaw
      ? snapshot.trifixRaw
      : entryTrifixLabel || 'Unset';
  const resolvedInstincts =
    snapshot && snapshot.instinctsRaw
      ? snapshot.instinctsRaw
      : entryInstinctsLabel || 'Unset';
  const resolvedWomLines =
    snapshot && snapshot.womLines.length > 0 ? snapshot.womLines : entryWomLines;
  const resolvedSteps =
    snapshot && snapshot.fixationSteps ? snapshot.fixationSteps : entrySteps;

  const recVis = getRecordVisibility(rec);
  const visibilityLabel = rec.isLocalUnsaved
    ? 'Local Draft'
    : recVis === 'public'
      ? 'Public'
      : entry.visibility === 'draft'
        ? 'Draft'
        : 'Admin Only';

  const safeHref = getSafeHref(note.videoUrl) ?? note.videoUrl.trim();
  const reportTitle =
    note.title.trim() ||
    (safeHref ? getShortVideoLinkLabel(safeHref) : '') ||
    (rec.kind === 'profile-draft' ? 'Profile Draft' : 'Video Report');

  const clips: VideoReportClipRow[] = (note.timestamps ?? []).map((clip) => ({
    time: clip.time,
    behavior: clip.label,
    triadPoints: clip.triadPoints ?? [],
    comment: clip.note ?? '',
  }));

  const updatedMs = getRecordTimestampMs(rec);

  // Normalize trifix compare value so wingless or winged 3-digit stems compare consistently if identical
  const canonicalTrifixKey =
    resolvedTrifix === 'Unset' || resolvedTrifix === 'Core only'
      ? resolvedTrifix
      : resolvedTrifix;

  return {
    id: rec.key,
    adminUid: rec.ownerUid,
    adminName: rec.ownerName,
    entryId: entry.id,
    noteId: note.id,
    reportTitle,
    visibilityLabel,
    videoUrl: safeHref,
    updatedAtMs: updatedMs,
    updatedAtLabel: formatDateCompact(updatedMs),
    finalCoreLabel:
      resolvedCoreWing === 'Unset'
        ? 'Unset'
        : resolvedCoreWing.startsWith('Type ')
          ? resolvedCoreWing
          : `Type ${resolvedCoreWing}`,
    wingLabel: resolvedWingLabel,
    trifixLabel: resolvedTrifix,
    instinctsLabel: resolvedInstincts,
    wingsOfMovementLines: resolvedWomLines,
    fixationSteps: resolvedSteps,
    observationTallies: obsSummary,
    tallies: buildTalliesFromTimestamps(note.timestamps ?? []),
    clips,
    coreCompareValue:
      resolvedCoreDigit === 'Unset' ? 'Unset' : `Type ${resolvedCoreDigit}`,
    wingCompareValue: resolvedWingLabel,
    trifixCompareValue: canonicalTrifixKey,
    stackingCompareValue: resolvedInstincts,
  };
}

export function buildCollaboratedCandidatesForSubject(params: {
  entries: EnneagramEntry[];
  resolver: AdminIdentityResolver;
  subjectName?: string;
  entryId?: string | null;
  activeToolCandidate?: CollaboratedCandidate | null;
}): { subjectName: string; candidates: CollaboratedCandidate[] } {
  const { entries, resolver, subjectName = '', entryId = null, activeToolCandidate = null } = params;
  const allRecords = buildHydratedWorkspaceRecords(entries, resolver);

  const targetEntry = entryId ? entries.find((e) => e.id === entryId) ?? null : null;
  const effectiveName = (subjectName || targetEntry?.name || activeToolCandidate?.reportTitle || '').trim();
  const normalizedTargetName = normalizeSubjectKey(targetEntry?.name || subjectName);

  const matchingRecords = allRecords.filter((rec) => {
    if (entryId && rec.entry.id === entryId) return true;
    if (normalizedTargetName && normalizeSubjectKey(rec.entry.name) === normalizedTargetName) {
      return true;
    }
    return false;
  });

  const candidates = matchingRecords.map(workspaceRecordToCandidate);

  if (activeToolCandidate) {
    // Replace matching saved note / local draft if it represents the same admin & note/video, else prepend
    const matchIndex = candidates.findIndex(
      (c) =>
        (activeToolCandidate.noteId && c.noteId === activeToolCandidate.noteId) ||
        (c.adminUid === activeToolCandidate.adminUid &&
          activeToolCandidate.videoUrl &&
          c.videoUrl === activeToolCandidate.videoUrl),
    );
    if (matchIndex >= 0) {
      candidates[matchIndex] = activeToolCandidate;
    } else {
      candidates.unshift(activeToolCandidate);
    }
  }

  candidates.sort((a, b) => b.updatedAtMs - a.updatedAtMs || a.adminName.localeCompare(b.adminName));

  return {
    subjectName: effectiveName || 'Untitled Subject',
    candidates,
  };
}

function summarizeComparisonDimension(
  label: string,
  entries: Array<{ adminName: string; value: string }>,
): CollaboratedComparisonDimension {
  const nonEmpty = entries.filter(
    (item) => item.value && item.value !== 'Unset' && item.value !== 'None',
  );
  if (nonEmpty.length === 0) {
    return {
      label,
      status: 'unset',
      summaryText: 'Unset',
    };
  }

  const normalizedMap = new Map<string, { display: string; admins: string[] }>();
  for (const item of entries) {
    const val = item.value || 'Unset';
    const key = val.trim().toLowerCase();
    const existing = normalizedMap.get(key);
    if (existing) {
      existing.admins.push(item.adminName);
    } else {
      normalizedMap.set(key, { display: val, admins: [item.adminName] });
    }
  }

  const distinctAll = [...normalizedMap.values()];
  if (distinctAll.length === 1) {
    return {
      label,
      status: 'match',
      summaryText: distinctAll[0].display,
    };
  }

  // Check if all set values match even if some were unset
  const distinctSet = [...new Set(nonEmpty.map((i) => i.value.trim().toLowerCase()))];
  const detailParts = distinctAll.map((group) => `${group.display} (${group.admins.join(', ')})`);

  return {
    label,
    status: distinctSet.length === 1 ? 'partial' : 'differ',
    summaryText: detailParts.join('  |  '),
  };
}

export function buildCollaboratedComparison(
  candidates: CollaboratedCandidate[],
): CollaboratedComparisonDimension[] {
  return [
    summarizeComparisonDimension(
      'Core',
      candidates.map((c) => ({ adminName: c.adminName, value: c.coreCompareValue })),
    ),
    summarizeComparisonDimension(
      'Wing',
      candidates.map((c) => ({ adminName: c.adminName, value: c.wingCompareValue })),
    ),
    summarizeComparisonDimension(
      'Trifix',
      candidates.map((c) => ({ adminName: c.adminName, value: c.trifixCompareValue })),
    ),
    summarizeComparisonDimension(
      'Instinct Stacking',
      candidates.map((c) => ({ adminName: c.adminName, value: c.stackingCompareValue })),
    ),
  ];
}

export function buildCollaboratedPdfExportInput(
  subjectName: string,
  selectedCandidates: CollaboratedCandidate[],
): CollaboratedPdfExportInput {
  const uniqueContributors = Array.from(
    new Set(selectedCandidates.map((c) => c.adminName.trim()).filter(Boolean)),
  );
  return {
    subject: subjectName.trim() || 'Untitled Subject',
    contributorCount: uniqueContributors.length,
    comparison: buildCollaboratedComparison(selectedCandidates),
    reports: selectedCandidates.map((c) => ({
      adminName: c.adminName,
      reportTitle: c.reportTitle,
      visibilityLabel: c.visibilityLabel,
      videoUrl: c.videoUrl,
      finalCoreLabel: c.finalCoreLabel,
      wingLabel: c.wingLabel,
      trifixLabel: c.trifixLabel,
      instinctsLabel: c.instinctsLabel,
      wingsOfMovementLines: c.wingsOfMovementLines,
      fixationSteps: c.fixationSteps,
      observationTallies: c.observationTallies,
      tallies: c.tallies,
      clips: c.clips,
    })),
  };
}
