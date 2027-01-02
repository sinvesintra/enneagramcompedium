import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import type { ObservationTallySummary } from '../data/typingToolData';
import type { PlainLanguageReadout } from './toolReadout';

export interface VideoReportTallyRow {
  tag: string;
  clipCount: number;
  manualDelta: number;
  totalCount: number;
  centerHint?: string;
  typeHint?: string;
}

export interface VideoReportClipRow {
  time: string;
  behavior: string;
  triadPoints: string[];
  comment: string;
}

export interface VideoReportExportInput {
  subject: string;
  videoTitle: string;
  videoUrl: string;
  videoNotes: string;
  readout: PlainLanguageReadout;
  tallies: VideoReportTallyRow[];
  clips: VideoReportClipRow[];
  generalNotes?: string;
  authorName?: string;
  visibilityLabel?: string;
  observationTallies?: ObservationTallySummary;
}

export interface CollaboratedComparisonDimension {
  label: string;
  status: 'match' | 'differ' | 'partial' | 'unset';
  summaryText: string;
}

export interface CollaboratedContributorReport {
  adminName: string;
  reportTitle: string;
  visibilityLabel: string;
  videoUrl: string;
  finalCoreLabel: string;
  wingLabel: string;
  trifixLabel: string;
  instinctsLabel: string;
  wingsOfMovementLines: string[];
  fixationSteps: string;
  observationTallies?: ObservationTallySummary;
  tallies: VideoReportTallyRow[];
  clips: VideoReportClipRow[];
}

export interface CollaboratedPdfExportInput {
  subject: string;
  contributorCount: number;
  comparison: CollaboratedComparisonDimension[];
  reports: CollaboratedContributorReport[];
}

function buildSlug(subject: string, videoTitle: string): string {
  const base = (subject.trim() || videoTitle.trim() || 'video-typing-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'video-typing-report';
}

function formatReportDate(): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());
}

function normalizeExportText(text: string): string {
  return (text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/\u2014/g, '-')
    // Strip zero-width & non-printable control chars that skew jsPDF width metrics
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u200B-\u200D\uFEFF]/g, '');
}

function resolveReportClipDisplay(clip: VideoReportClipRow): {
  showHeading: boolean;
  heading: string;
  comment: string;
} {
  const heading = normalizeExportText(clip.behavior).trim();
  const comment = normalizeExportText(clip.comment).trim();
  const firstCommentLine = comment ? comment.split('\n')[0].trim() : '';
  const headingLower = heading.toLowerCase();
  const firstLineLower = firstCommentLine.toLowerCase();
  const isDuplicateOrTruncated = Boolean(
    heading &&
      firstCommentLine &&
      (headingLower === firstLineLower ||
        (heading.length >= 80 && firstLineLower.startsWith(headingLower))),
  );
  return {
    showHeading: !isDuplicateOrTruncated && Boolean(heading),
    heading,
    comment,
  };
}

function measureLines(
  doc: jsPDF,
  text: string,
  font: string,
  style: string,
  size: number,
  maxWidth: number,
): string[] {
  doc.setFont(font, style);
  doc.setFontSize(size);
  const safeWidth = Math.max(24, maxWidth);
  return doc.splitTextToSize(normalizeExportText(text), safeWidth) as string[];
}

function fitSingleLineText(
  doc: jsPDF,
  text: string,
  font: string,
  style: string,
  size: number,
  maxWidth: number,
): string {
  doc.setFont(font, style);
  doc.setFontSize(size);
  const clean = normalizeExportText(text).replace(/\s+/g, ' ').trim();
  if (!clean || doc.getTextWidth(clean) <= maxWidth) return clean;
  const ellipsis = '…';
  let end = clean.length;
  while (end > 1 && doc.getTextWidth(`${clean.slice(0, end).trimEnd()}${ellipsis}`) > maxWidth) {
    end -= 1;
  }
  return `${clean.slice(0, end).trimEnd()}${ellipsis}`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const DOCX_BORDER_MUTED = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: 'C9C0B1',
};

const DOCX_BORDER_CRIMSON = {
  style: BorderStyle.SINGLE,
  size: 12,
  color: '7B2929',
};

export async function exportVideoReportDocx(data: VideoReportExportInput): Promise<void> {
  const subjectName = normalizeExportText(data.subject).trim() || 'Untitled Typing Study';
  const dateLabel = formatReportDate();
  const children: Array<Paragraph | Table> = [];

  children.push(
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'THE ENNEAGRAM MOVEMENT COMPENDIUM | TYPING REPORT',
          font: 'Courier New',
          size: 18,
          bold: true,
          color: '7B2929',
        }),
      ],
    }),
  );

  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 80 },
      border: {
        bottom: DOCX_BORDER_CRIMSON,
      },
      children: [
        new TextRun({
          text: subjectName,
          font: 'Georgia',
          size: 44,
          bold: true,
          color: '1D1914',
        }),
      ],
    }),
  );

  const metaParts: string[] = [dateLabel];
  if (data.authorName?.trim()) {
    metaParts.push(`Editor: ${normalizeExportText(data.authorName).trim()}`);
  }
  if (data.visibilityLabel?.trim()) {
    metaParts.push(`Status: ${normalizeExportText(data.visibilityLabel).trim()}`);
  }
  if (data.videoTitle.trim()) {
    metaParts.push(`File: ${normalizeExportText(data.videoTitle).trim()}`);
  }

  children.push(
    new Paragraph({
      spacing: { before: 100, after: data.videoUrl.trim() ? 80 : 160 },
      children: [
        new TextRun({
          text: metaParts.join('  |  '),
          font: 'Courier New',
          size: 18,
          color: '62594F',
        }),
      ],
    }),
  );

  if (data.videoUrl.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: 'VIDEO: ',
            font: 'Courier New',
            size: 18,
            bold: true,
            color: '62594F',
          }),
          new TextRun({
            text: normalizeExportText(data.videoUrl).trim(),
            font: 'Courier New',
            size: 18,
            color: '7B2929',
          }),
        ],
      }),
    );
  }

  const docxTrifixLabel =
    data.readout.trifixBreakdown ||
    (data.readout.trifixStemLabel !== 'Unset' ? data.readout.trifixStemLabel : '') ||
    'Unset';
  const docxInstinctLabel =
    data.readout.instinctSummary && data.readout.instinctSummary !== 'Unset'
      ? data.readout.instinctSummary
      : 'Unset';

  // Broadsheet Final Result Summary Table
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: 'F3EFE4' },
              borders: {
                top: DOCX_BORDER_MUTED,
                bottom: DOCX_BORDER_MUTED,
                left: DOCX_BORDER_MUTED,
                right: DOCX_BORDER_MUTED,
              },
              margins: { top: 110, bottom: 110, left: 150, right: 150 },
              children: [
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: 'FINAL CORE',
                      font: 'Courier New',
                      size: 16,
                      bold: true,
                      color: '62594F',
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: data.readout.finalCoreSubtitle ? 30 : 0 },
                  children: [
                    new TextRun({
                      text: normalizeExportText(data.readout.finalCoreLabel),
                      font: 'Georgia',
                      size: 28,
                      bold: true,
                      color: '7B2929',
                    }),
                  ],
                }),
                ...(data.readout.finalCoreSubtitle
                  ? [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: normalizeExportText(data.readout.finalCoreSubtitle),
                            font: 'Georgia',
                            size: 19,
                            color: '443B31',
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: 'F3EFE4' },
              borders: {
                top: DOCX_BORDER_MUTED,
                bottom: DOCX_BORDER_MUTED,
                left: DOCX_BORDER_MUTED,
                right: DOCX_BORDER_MUTED,
              },
              margins: { top: 110, bottom: 110, left: 150, right: 150 },
              children: [
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: 'TRIFIX & INSTINCTS',
                      font: 'Courier New',
                      size: 16,
                      bold: true,
                      color: '62594F',
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 30 },
                  children: [
                    new TextRun({
                      text: normalizeExportText(docxTrifixLabel),
                      font: 'Courier New',
                      size: 22,
                      bold: true,
                      color: '1D1914',
                    }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `Instincts: ${normalizeExportText(docxInstinctLabel)}`,
                      font: 'Courier New',
                      size: 19,
                      color: '443B31',
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  );

  // Final Result Movement Lines (WoM & Fixation Steps) - omit empty cells
  const hasWom = data.readout.wingsOfMovementLines.length > 0;
  const hasSteps = Boolean(data.readout.fixationSteps.trim());
  if (hasWom || hasSteps) {
    const colPct = hasWom && hasSteps ? 50 : 100;
    const movementCells: TableCell[] = [];
    if (hasWom) {
      movementCells.push(
        new TableCell({
          width: { size: colPct, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: 'FAF7F0' },
          borders: {
            top: DOCX_BORDER_MUTED,
            bottom: DOCX_BORDER_MUTED,
            left: DOCX_BORDER_MUTED,
            right: DOCX_BORDER_MUTED,
          },
          margins: { top: 90, bottom: 90, left: 140, right: 140 },
          children: [
            new Paragraph({
              spacing: { after: 35 },
              children: [
                new TextRun({
                  text: 'WINGS OF MOVEMENT (WoM)',
                  font: 'Courier New',
                  size: 16,
                  bold: true,
                  color: '62594F',
                }),
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: normalizeExportText(data.readout.wingsOfMovementLines.join('   |   ')),
                  font: 'Courier New',
                  size: 19,
                  bold: true,
                  color: '1D1914',
                }),
              ],
            }),
          ],
        }),
      );
    }
    if (hasSteps) {
      movementCells.push(
        new TableCell({
          width: { size: colPct, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: 'FAF7F0' },
          borders: {
            top: DOCX_BORDER_MUTED,
            bottom: DOCX_BORDER_MUTED,
            left: DOCX_BORDER_MUTED,
            right: DOCX_BORDER_MUTED,
          },
          margins: { top: 90, bottom: 90, left: 140, right: 140 },
          children: [
            new Paragraph({
              spacing: { after: 35 },
              children: [
                new TextRun({
                  text: 'FIXATION STEPS',
                  font: 'Courier New',
                  size: 16,
                  bold: true,
                  color: '62594F',
                }),
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: normalizeExportText(data.readout.fixationSteps.trim()),
                  font: 'Courier New',
                  size: 19,
                  bold: true,
                  color: '7B2929',
                }),
              ],
            }),
          ],
        }),
      );
    }
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [new TableRow({ children: movementCells })],
      }),
    );
  }

  // Dedicated Observation Tallies Table (omit zero-count rows)
  const obs = data.observationTallies;
  if (obs && obs.totalCount > 0) {
    const obsSections = [
      { label: 'Instincts', items: obs.instincts },
      { label: 'Instinct Stacking', items: obs.instinctStacking },
      { label: 'Wings of Movement (WoM)', items: obs.wom },
      { label: 'Fixation Steps', items: obs.fixationSteps },
    ].filter((sec) => sec.items.length > 0);

    if (obsSections.length > 0) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 80 },
          children: [
            new TextRun({
              text: `OBSERVATION TALLIES (${obs.totalCount} TOTAL)`,
              font: 'Courier New',
              size: 22,
              bold: true,
              color: '7B2929',
            }),
          ],
        }),
      );

      const obsHeader = ['Section', 'Tallied Cues & Counts', 'Total'].map(
        (label, idx) =>
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: 'ECE6D8' },
            borders: {
              top: DOCX_BORDER_MUTED,
              bottom: DOCX_BORDER_CRIMSON,
              left: DOCX_BORDER_MUTED,
              right: DOCX_BORDER_MUTED,
            },
            margins: { top: 80, bottom: 80, left: 110, right: 110 },
            children: [
              new Paragraph({
                alignment: idx === 2 ? AlignmentType.RIGHT : AlignmentType.LEFT,
                children: [
                  new TextRun({
                    text: label,
                    font: 'Courier New',
                    size: 18,
                    bold: true,
                    color: '1D1914',
                  }),
                ],
              }),
            ],
          }),
      );

      const obsRows = obsSections.map((sec) => {
        const total = sec.items.reduce((s, i) => s + i.count, 0);
        const summary = sec.items.map((i) => `${i.label} ×${i.count}`).join('   ·   ');
        return new TableRow({
          children: [sec.label, summary, String(total)].map(
            (cellText, idx) =>
              new TableCell({
                borders: {
                  top: DOCX_BORDER_MUTED,
                  bottom: DOCX_BORDER_MUTED,
                  left: DOCX_BORDER_MUTED,
                  right: DOCX_BORDER_MUTED,
                },
                margins: { top: 75, bottom: 75, left: 110, right: 110 },
                children: [
                  new Paragraph({
                    alignment: idx === 2 ? AlignmentType.RIGHT : AlignmentType.LEFT,
                    children: [
                      new TextRun({
                        text: normalizeExportText(cellText),
                        font: idx === 0 ? 'Georgia' : 'Courier New',
                        size: 19,
                        bold: idx === 0 || idx === 2,
                        color: idx === 2 ? '7B2929' : '1D1914',
                      }),
                    ],
                  }),
                ],
              }),
          ),
        });
      });

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [new TableRow({ children: obsHeader }), ...obsRows],
        }),
      );
    }
  }

  if (data.tallies.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 100 },
        children: [
          new TextRun({
            text: 'TRIAD FREQUENCY TALLY',
            font: 'Courier New',
            size: 22,
            bold: true,
            color: '7B2929',
          }),
        ],
      }),
    );

    const headerCells = ['Triad Tag', 'Center / Type', 'Clips', 'Manual', 'Total'].map(
      (label, idx) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: 'ECE6D8' },
          borders: {
            top: DOCX_BORDER_MUTED,
            bottom: DOCX_BORDER_CRIMSON,
            left: DOCX_BORDER_MUTED,
            right: DOCX_BORDER_MUTED,
          },
          margins: { top: 80, bottom: 80, left: 110, right: 110 },
          children: [
            new Paragraph({
              alignment: idx >= 2 ? AlignmentType.RIGHT : AlignmentType.LEFT,
              children: [
                new TextRun({
                  text: label,
                  font: 'Courier New',
                  size: 18,
                  bold: true,
                  color: '1D1914',
                }),
              ],
            }),
          ],
        }),
    );

    const tallyRows = data.tallies.map(
      (row) =>
        new TableRow({
          children: [
            row.tag,
            row.centerHint && row.typeHint
              ? `${row.centerHint} · Type ${row.typeHint}`
              : row.centerHint || (row.typeHint ? `Type ${row.typeHint}` : 'General cue'),
            String(row.clipCount),
            row.manualDelta > 0 ? `+${row.manualDelta}` : '0',
            `×${row.totalCount}`,
          ].map(
            (cellText, idx) =>
              new TableCell({
                borders: {
                  top: DOCX_BORDER_MUTED,
                  bottom: DOCX_BORDER_MUTED,
                  left: DOCX_BORDER_MUTED,
                  right: DOCX_BORDER_MUTED,
                },
                margins: { top: 70, bottom: 70, left: 110, right: 110 },
                children: [
                  new Paragraph({
                    alignment: idx >= 2 ? AlignmentType.RIGHT : AlignmentType.LEFT,
                    children: [
                      new TextRun({
                        text: cellText,
                        font: idx === 0 ? 'Georgia' : 'Courier New',
                        size: 20,
                        bold: idx === 0 || idx === 4,
                        color: idx === 4 ? '7B2929' : '1D1914',
                      }),
                    ],
                  }),
                ],
              }),
          ),
        }),
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [new TableRow({ children: headerCells }), ...tallyRows],
      }),
    );
  }

  if (data.clips.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
        children: [
          new TextRun({
            text: `TIMESTAMPED CLIPS (${data.clips.length})`,
            font: 'Courier New',
            size: 22,
            bold: true,
            color: '7B2929',
          }),
        ],
      }),
    );

    for (const clip of data.clips) {
      const display = resolveReportClipDisplay(clip);
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 45 },
          border: {
            top: DOCX_BORDER_MUTED,
          },
          children: [
            new TextRun({
              text: display.showHeading ? `[${clip.time}]  ` : `[${clip.time}]`,
              font: 'Courier New',
              size: 21,
              bold: true,
              color: '7B2929',
            }),
            ...(display.showHeading
              ? [
                  new TextRun({
                    text: display.heading,
                    font: 'Georgia',
                    size: 22,
                    bold: true,
                    color: '1D1914',
                  }),
                ]
              : []),
          ],
        }),
      );

      if (clip.triadPoints.length > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 55 },
            children: [
              new TextRun({
                text: normalizeExportText(`Tags: ${clip.triadPoints.join('  ·  ')}`),
                font: 'Courier New',
                size: 18,
                bold: true,
                color: '62594F',
              }),
            ],
          }),
        );
      }

      if (display.comment) {
        for (const para of display.comment.split('\n')) {
          if (!para.trim()) continue;
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({
                  text: para,
                  font: 'Georgia',
                  size: 21,
                  color: '443B31',
                }),
              ],
            }),
          );
        }
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, `enneagram-${buildSlug(data.subject, data.videoTitle)}.docx`);
}

export function exportVideoReportPdf(data: VideoReportExportInput): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const marginTop = 52;
  const marginBottom = 52;
  const contentWidth = pageWidth - marginX * 2;
  const subjectName = normalizeExportText(data.subject).trim() || 'Untitled Typing Study';
  const dateLabel = formatReportDate();

  let y = marginTop;

  function addContinuedPage() {
    doc.addPage();
    y = marginTop;
    const headerBrand = 'THE ENNEAGRAM MOVEMENT COMPENDIUM | TYPING REPORT';
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    const brandWidth = doc.getTextWidth(headerBrand);
    const maxSubjectWidth = Math.max(80, contentWidth - brandWidth - 16);
    const headerSubject = fitSingleLineText(
      doc,
      subjectName,
      'courier',
      'bold',
      8.5,
      maxSubjectWidth,
    );
    doc.setTextColor('#7B2929');
    doc.text(headerBrand, marginX, y);
    doc.setTextColor('#62594F');
    doc.text(headerSubject, pageWidth - marginX, y, { align: 'right' });
    y += 8;
    doc.setDrawColor('#C9C0B1');
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 18;
  }

  function ensureSpace(heightNeeded: number): boolean {
    if (y + heightNeeded > pageHeight - marginBottom) {
      addContinuedPage();
      return true;
    }
    return false;
  }

  function applyTextStyle(font: string, style: string, size: number, color: string) {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(color);
  }

  // Masthead Header
  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor('#7B2929');
  doc.text('THE ENNEAGRAM MOVEMENT COMPENDIUM | TYPING REPORT', marginX, y);
  y += 22;

  const titleLines = measureLines(doc, subjectName, 'times', 'bold', 22, contentWidth);
  applyTextStyle('times', 'bold', 22, '#1D1914');
  for (const line of titleLines) {
    if (ensureSpace(26)) applyTextStyle('times', 'bold', 22, '#1D1914');
    doc.text(line, marginX, y);
    y += 26;
  }

  doc.setDrawColor('#7B2929');
  doc.setLineWidth(1.6);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 14;

  const metaParts: string[] = [dateLabel];
  if (data.authorName?.trim()) metaParts.push(`Editor: ${normalizeExportText(data.authorName).trim()}`);
  if (data.visibilityLabel?.trim()) {
    metaParts.push(`Status: ${normalizeExportText(data.visibilityLabel).trim()}`);
  }
  if (data.videoTitle.trim()) metaParts.push(`File: ${normalizeExportText(data.videoTitle).trim()}`);
  const metaLines = measureLines(doc, metaParts.join('  |  '), 'courier', 'normal', 9, contentWidth);
  applyTextStyle('courier', 'normal', 9, '#62594F');
  for (const line of metaLines) {
    if (ensureSpace(14)) applyTextStyle('courier', 'normal', 9, '#62594F');
    doc.text(line, marginX, y);
    y += 13;
  }

  if (data.videoUrl.trim()) {
    const urlLines = measureLines(
      doc,
      `Video: ${normalizeExportText(data.videoUrl).trim()}`,
      'courier',
      'normal',
      9,
      contentWidth,
    );
    applyTextStyle('courier', 'normal', 9, '#7B2929');
    for (const line of urlLines) {
      if (ensureSpace(14)) applyTextStyle('courier', 'normal', 9, '#7B2929');
      doc.text(line, marginX, y);
      y += 13;
    }
  }
  y += 8;

  // Final Result Summary Box
  const colHalfWidth = contentWidth / 2 - 18;
  const coreLines = measureLines(doc, data.readout.finalCoreLabel, 'times', 'bold', 14, colHalfWidth);
  const subtitleLines = data.readout.finalCoreSubtitle
    ? measureLines(doc, data.readout.finalCoreSubtitle, 'times', 'normal', 10, colHalfWidth)
    : [];
  const pdfTrifixLabel =
    data.readout.trifixBreakdown ||
    (data.readout.trifixStemLabel !== 'Unset' ? data.readout.trifixStemLabel : '') ||
    'Unset';
  const pdfInstinctLabel =
    data.readout.instinctSummary && data.readout.instinctSummary !== 'Unset'
      ? data.readout.instinctSummary
      : 'Unset';
  const trifixLines = measureLines(doc, pdfTrifixLabel, 'courier', 'bold', 11, colHalfWidth);
  const instinctLines = measureLines(doc, `Instincts: ${pdfInstinctLabel}`, 'courier', 'normal', 9.5, colHalfWidth);
  const leftHeight = coreLines.length * 16 + subtitleLines.length * 12;
  const rightHeight = trifixLines.length * 14 + instinctLines.length * 12;
  const summaryBoxHeight = 32 + Math.max(leftHeight, rightHeight) + 10;
  ensureSpace(summaryBoxHeight + 12);

  doc.setFillColor('#F3EFE4');
  doc.setDrawColor('#817565');
  doc.setLineWidth(0.75);
  doc.rect(marginX, y, contentWidth, summaryBoxHeight, 'FD');

  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor('#62594F');
  doc.text('FINAL CORE', marginX + 12, y + 16);
  doc.text('TRIFIX & INSTINCTS', marginX + contentWidth / 2 + 6, y + 16);

  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor('#7B2929');
  let cy = y + 34;
  for (const cLine of coreLines) {
    doc.text(cLine, marginX + 12, cy);
    cy += 16;
  }
  if (subtitleLines.length > 0) {
    doc.setFont('times', 'normal');
    doc.setFontSize(10);
    doc.setTextColor('#443B31');
    for (const sLine of subtitleLines) {
      doc.text(sLine, marginX + 12, cy);
      cy += 12;
    }
  }

  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor('#1D1914');
  let ty = y + 34;
  for (const tLine of trifixLines) {
    doc.text(tLine, marginX + contentWidth / 2 + 6, ty);
    ty += 14;
  }
  doc.setFont('courier', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor('#443B31');
  for (const iLine of instinctLines) {
    doc.text(iLine, marginX + contentWidth / 2 + 6, ty);
    ty += 12;
  }
  y += summaryBoxHeight + 12;

  // Final WoM & Fixation Steps Box (only render set fields)
  const pdfHasWom = data.readout.wingsOfMovementLines.length > 0;
  const pdfHasSteps = Boolean(data.readout.fixationSteps.trim());
  if (pdfHasWom || pdfHasSteps) {
    const bothSet = pdfHasWom && pdfHasSteps;
    const cellWidth = bothSet ? colHalfWidth : contentWidth - 24;
    const womLines = pdfHasWom
      ? measureLines(doc, data.readout.wingsOfMovementLines.join('\n'), 'courier', 'bold', 9.5, cellWidth)
      : [];
    const stepLines = pdfHasSteps
      ? measureLines(doc, data.readout.fixationSteps.trim(), 'courier', 'bold', 9.5, cellWidth)
      : [];
    const mvHeight = 28 + Math.max(womLines.length * 13, stepLines.length * 13) + 8;
    ensureSpace(mvHeight + 10);

    doc.setFillColor('#FAF7F0');
    doc.setDrawColor('#C9C0B1');
    doc.setLineWidth(0.75);
    doc.rect(marginX, y, contentWidth, mvHeight, 'FD');

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor('#62594F');
    if (pdfHasWom) {
      doc.text('WINGS OF MOVEMENT (WoM)', marginX + 12, y + 14);
      doc.setFont('courier', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor('#1D1914');
      let wy = y + 29;
      for (const wl of womLines) {
        doc.text(wl, marginX + 12, wy);
        wy += 13;
      }
    }
    if (pdfHasSteps) {
      const xOffset = bothSet ? contentWidth / 2 + 6 : 12;
      doc.setFont('courier', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor('#62594F');
      doc.text('FIXATION STEPS', marginX + xOffset, y + 14);
      doc.setFontSize(9.5);
      doc.setTextColor('#7B2929');
      let sy = y + 29;
      for (const sl of stepLines) {
        doc.text(sl, marginX + xOffset, sy);
        sy += 13;
      }
    }
    y += mvHeight + 12;
  }

  // Dedicated Observation Tallies Table (omit zero-count rows)
  const pdfObs = data.observationTallies;
  if (pdfObs && pdfObs.totalCount > 0) {
    const obsSections = [
      { label: 'Instincts', items: pdfObs.instincts },
      { label: 'Instinct Stacking', items: pdfObs.instinctStacking },
      { label: 'Wings of Movement', items: pdfObs.wom },
      { label: 'Fixation Steps', items: pdfObs.fixationSteps },
    ].filter((sec) => sec.items.length > 0);

    if (obsSections.length > 0) {
      ensureSpace(44);
      doc.setFont('courier', 'bold');
      doc.setFontSize(10);
      doc.setTextColor('#7B2929');
      doc.text(`OBSERVATION TALLIES (${pdfObs.totalCount} TOTAL)`, marginX, y);
      y += 12;

      const colSecW = contentWidth * 0.28;
      const colTotW = contentWidth * 0.1;
      const colValW = contentWidth - colSecW - colTotW;

      const drawObsHeader = () => {
        ensureSpace(22);
        doc.setFillColor('#ECE6D8');
        doc.setDrawColor('#7B2929');
        doc.rect(marginX, y, contentWidth, 20, 'FD');
        doc.setFont('courier', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor('#1D1914');
        doc.text('Section', marginX + 8, y + 13);
        doc.text('Tallied Cues & Counts', marginX + colSecW + 6, y + 13);
        doc.text('Total', marginX + contentWidth - 8, y + 13, { align: 'right' });
        y += 20;
      };

      drawObsHeader();

      for (const sec of obsSections) {
        const total = sec.items.reduce((s, i) => s + i.count, 0);
        const summary = sec.items.map((i) => `${i.label} ×${i.count}`).join('  ·  ');
        const secLines = measureLines(doc, sec.label, 'times', 'bold', 9.5, colSecW - 14);
        const valLines = measureLines(doc, summary, 'courier', 'normal', 8.5, colValW - 14);
        const rowHeight = Math.max(20, Math.max(secLines.length * 12, valLines.length * 11) + 8);

        if (y + rowHeight > pageHeight - marginBottom) {
          addContinuedPage();
          drawObsHeader();
        }
        doc.setDrawColor('#C9C0B1');
        doc.setLineWidth(0.5);
        doc.rect(marginX, y, contentWidth, rowHeight, 'S');

        doc.setFont('times', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor('#1D1914');
        let secY = y + 13;
        for (const l of secLines) {
          doc.text(l, marginX + 8, secY);
          secY += 12;
        }

        doc.setFont('courier', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor('#1D1914');
        let valY = y + 13;
        for (const l of valLines) {
          doc.text(l, marginX + colSecW + 6, valY);
          valY += 11;
        }

        doc.setFont('courier', 'bold');
        doc.setTextColor('#7B2929');
        doc.text(String(total), marginX + contentWidth - 8, y + 13, { align: 'right' });
        y += rowHeight;
      }
      y += 14;
    }
  }

  // Frequency Tally Table
  if (data.tallies.length > 0) {
    ensureSpace(44);
    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.setTextColor('#7B2929');
    doc.text('TRIAD FREQUENCY TALLY', marginX, y);
    y += 12;

    const colTagW = contentWidth * 0.44;
    const colTypeW = contentWidth * 0.24;
    const colClipsW = contentWidth * 0.1;
    const colManualW = contentWidth * 0.1;

    const drawTallyHeader = () => {
      ensureSpace(22);
      doc.setFillColor('#ECE6D8');
      doc.setDrawColor('#7B2929');
      doc.rect(marginX, y, contentWidth, 20, 'FD');
      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor('#1D1914');
      doc.text('Triad Tag', marginX + 8, y + 13);
      doc.text('Center / Type', marginX + colTagW + 6, y + 13);
      doc.text('Clips', marginX + colTagW + colTypeW + colClipsW - 6, y + 13, { align: 'right' });
      doc.text('Manual', marginX + colTagW + colTypeW + colClipsW + colManualW - 6, y + 13, {
        align: 'right',
      });
      doc.text('Total', marginX + contentWidth - 8, y + 13, { align: 'right' });
      y += 20;
    };

    drawTallyHeader();

    for (const row of data.tallies) {
      const tagLines = measureLines(doc, row.tag, 'times', 'bold', 9.5, colTagW - 14);
      const hint = row.typeHint ? `Type ${row.typeHint}` : row.centerHint || 'General';
      const hintLines = measureLines(doc, hint, 'courier', 'normal', 8.5, colTypeW - 12);
      const rowHeight = Math.max(20, Math.max(tagLines.length * 12, hintLines.length * 11) + 8);

      if (y + rowHeight > pageHeight - marginBottom) {
        addContinuedPage();
        drawTallyHeader();
      }
      doc.setDrawColor('#C9C0B1');
      doc.setLineWidth(0.5);
      doc.rect(marginX, y, contentWidth, rowHeight, 'S');

      doc.setFont('times', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor('#1D1914');
      let tagY = y + 13;
      for (const line of tagLines) {
        doc.text(line, marginX + 8, tagY);
        tagY += 12;
      }

      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor('#443B31');
      let hintY = y + 13;
      for (const line of hintLines) {
        doc.text(line, marginX + colTagW + 6, hintY);
        hintY += 11;
      }

      doc.text(String(row.clipCount), marginX + colTagW + colTypeW + colClipsW - 6, y + 13, {
        align: 'right',
      });
      doc.text(
        row.manualDelta > 0 ? `+${row.manualDelta}` : '0',
        marginX + colTagW + colTypeW + colClipsW + colManualW - 6,
        y + 13,
        { align: 'right' },
      );

      doc.setFont('courier', 'bold');
      doc.setTextColor('#7B2929');
      doc.text(`×${row.totalCount}`, marginX + contentWidth - 8, y + 13, { align: 'right' });
      y += rowHeight;
    }
    y += 18;
  }

  // Timestamped Clips Section (omit if empty)
  if (data.clips.length > 0) {
    ensureSpace(36);
    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.setTextColor('#7B2929');
    doc.text(`TIMESTAMPED CLIPS (${data.clips.length})`, marginX, y);
    y += 14;
    for (const clip of data.clips) {
      const display = resolveReportClipDisplay(clip);
      const timeLabel = `[${normalizeExportText(clip.time).trim() || '00:00'}]`;

      doc.setFont('courier', 'bold');
      doc.setFontSize(10);
      const timeWidth = doc.getTextWidth(timeLabel);
      const rightColOffset = Math.max(64, timeWidth + 12);
      const rightColX = marginX + rightColOffset;
      const rightColWidth = contentWidth - rightColOffset;

      const behaviorLines = display.showHeading
        ? measureLines(doc, display.heading, 'times', 'bold', 11, rightColWidth)
        : [];
      const tagsText =
        clip.triadPoints.length > 0 ? `Tags: ${clip.triadPoints.join('  ·  ')}` : '';
      const tagLines = tagsText
        ? measureLines(
            doc,
            tagsText,
            'courier',
            'bold',
            8.5,
            display.showHeading ? contentWidth - 10 : rightColWidth,
          )
        : [];

      const headerContentHeight = display.showHeading
        ? behaviorLines.length * 14.5 + tagLines.length * 12
        : Math.max(14, tagLines.length * 12);
      const hasComment = Boolean(display.comment);
      const firstBlockHeight = 14 + headerContentHeight + (hasComment ? 16 : 6);

      // Keep the rule, timestamp, heading, tags, and start of note together
      ensureSpace(Math.min(firstBlockHeight, pageHeight - marginTop - marginBottom - 16));

      doc.setDrawColor('#C9C0B1');
      doc.setLineWidth(0.75);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 14;

      doc.setFont('courier', 'bold');
      doc.setFontSize(10);
      doc.setTextColor('#7B2929');
      doc.text(timeLabel, marginX, y);

      if (display.showHeading) {
        applyTextStyle('times', 'bold', 11, '#1D1914');
        let lineIdx = 0;
        for (const bLine of behaviorLines) {
          if (lineIdx > 0 && ensureSpace(15)) {
            applyTextStyle('times', 'bold', 11, '#1D1914');
          }
          doc.text(bLine, rightColX, y);
          y += 14.5;
          lineIdx += 1;
        }
        if (tagLines.length > 0) {
          applyTextStyle('courier', 'bold', 8.5, '#62594F');
          for (const tLine of tagLines) {
            if (ensureSpace(13)) applyTextStyle('courier', 'bold', 8.5, '#62594F');
            doc.text(tLine, marginX + 8, y);
            y += 12;
          }
        }
      } else if (tagLines.length > 0) {
        applyTextStyle('courier', 'bold', 8.5, '#62594F');
        let lineIdx = 0;
        for (const tLine of tagLines) {
          if (lineIdx > 0 && ensureSpace(13)) {
            applyTextStyle('courier', 'bold', 8.5, '#62594F');
          }
          doc.text(tLine, rightColX, y);
          y += 12;
          lineIdx += 1;
        }
      } else {
        y += 14;
      }

      if (display.comment) {
        y += 3;
        for (const para of display.comment.split('\n')) {
          if (!para.trim()) {
            y += 5;
            continue;
          }
          const wrapped = measureLines(doc, para, 'times', 'normal', 10, contentWidth - 10);
          applyTextStyle('times', 'normal', 10, '#443B31');
          for (const line of wrapped) {
            if (ensureSpace(14)) applyTextStyle('times', 'normal', 10, '#443B31');
            doc.text(line, marginX + 8, y);
            y += 13.5;
          }
          y += 3;
        }
      }
      y += 10;
    }
  }

  // Page numbering footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor('#C9C0B1');
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor('#62594F');
    doc.text(dateLabel.toUpperCase(), marginX, pageHeight - 22);
    doc.text(`PAGE ${p} OF ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: 'right',
    });
  }

  doc.save(`enneagram-${buildSlug(data.subject, data.videoTitle)}.pdf`);
}

export function exportCollaboratedReportPdf(data: CollaboratedPdfExportInput): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const marginTop = 52;
  const marginBottom = 52;
  const contentWidth = pageWidth - marginX * 2;
  const subjectName = normalizeExportText(data.subject).trim() || 'Untitled Subject';
  const dateLabel = formatReportDate();

  let y = marginTop;

  function addContinuedPage() {
    doc.addPage();
    y = marginTop;
    const headerBrand = 'THE ENNEAGRAM MOVEMENT COMPENDIUM | COLLABORATED REPORT';
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    const brandWidth = doc.getTextWidth(headerBrand);
    const maxSubjectWidth = Math.max(80, contentWidth - brandWidth - 16);
    const headerSubject = fitSingleLineText(
      doc,
      subjectName,
      'courier',
      'bold',
      8.5,
      maxSubjectWidth,
    );
    doc.setTextColor('#7B2929');
    doc.text(headerBrand, marginX, y);
    doc.setTextColor('#62594F');
    doc.text(headerSubject, pageWidth - marginX, y, { align: 'right' });
    y += 8;
    doc.setDrawColor('#C9C0B1');
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 18;
  }

  function ensureSpace(heightNeeded: number): boolean {
    if (y + heightNeeded > pageHeight - marginBottom) {
      addContinuedPage();
      return true;
    }
    return false;
  }

  function applyTextStyle(font: string, style: string, size: number, color: string) {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(color);
  }

  // Masthead Header
  applyTextStyle('courier', 'bold', 9, '#7B2929');
  doc.text('THE ENNEAGRAM MOVEMENT COMPENDIUM | COLLABORATED REPORT', marginX, y);
  y += 22;

  const titleLines = measureLines(doc, subjectName, 'times', 'bold', 22, contentWidth);
  applyTextStyle('times', 'bold', 22, '#1D1914');
  for (const line of titleLines) {
    if (ensureSpace(26)) applyTextStyle('times', 'bold', 22, '#1D1914');
    doc.text(line, marginX, y);
    y += 26;
  }

  doc.setDrawColor('#7B2929');
  doc.setLineWidth(1.6);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 14;

  const contributorMeta = `${data.contributorCount} ${
    data.contributorCount === 1 ? 'Contributor' : 'Contributors'
  }  |  ${data.reports.length} ${
    data.reports.length === 1 ? 'Report' : 'Reports'
  }  |  Generated ${dateLabel}`;
  const metaLines = measureLines(doc, contributorMeta, 'courier', 'normal', 9, contentWidth);
  applyTextStyle('courier', 'normal', 9, '#62594F');
  for (const line of metaLines) {
    if (ensureSpace(14)) applyTextStyle('courier', 'normal', 9, '#62594F');
    doc.text(line, marginX, y);
    y += 13;
  }
  y += 8;

  // Compact Contributor Index
  if (data.reports.length > 0) {
    ensureSpace(44);
    applyTextStyle('courier', 'bold', 9.5, '#7B2929');
    doc.text('CONTRIBUTOR INDEX', marginX, y);
    y += 10;

    const colAdminW = contentWidth * 0.24;
    const colTitleW = contentWidth * 0.28;
    const colVisW = contentWidth * 0.14;
    const colVideoW = contentWidth - colAdminW - colTitleW - colVisW;

    const drawIndexHeader = () => {
      ensureSpace(22);
      doc.setFillColor('#ECE6D8');
      doc.setDrawColor('#7B2929');
      doc.setLineWidth(0.75);
      doc.rect(marginX, y, contentWidth, 20, 'FD');
      applyTextStyle('courier', 'bold', 8, '#1D1914');
      doc.text('Contributor', marginX + 6, y + 13);
      doc.text('Report', marginX + colAdminW + 6, y + 13);
      doc.text('Visibility', marginX + colAdminW + colTitleW + 6, y + 13);
      doc.text('Video Source', marginX + colAdminW + colTitleW + colVisW + 6, y + 13);
      y += 20;
    };

    drawIndexHeader();

    for (const report of data.reports) {
      const adminLines = measureLines(doc, report.adminName, 'helvetica', 'bold', 8.5, colAdminW - 10);
      const titleColLines = measureLines(
        doc,
        report.reportTitle || 'Report',
        'helvetica',
        'normal',
        8.5,
        colTitleW - 10,
      );
      const visText = normalizeExportText(report.visibilityLabel || 'Admin Only');
      const sourceText = report.videoUrl.trim() ? normalizeExportText(report.videoUrl.trim()) : '';
      const sourceLines = sourceText
        ? measureLines(doc, sourceText, 'courier', 'normal', 7.5, colVideoW - 10)
        : [];
      const maxLines = Math.max(adminLines.length, titleColLines.length, sourceLines.length, 1);
      const rowHeight = Math.max(20, maxLines * 11 + 8);

      if (y + rowHeight > pageHeight - marginBottom) {
        addContinuedPage();
        drawIndexHeader();
      }

      doc.setDrawColor('#C9C0B1');
      doc.setLineWidth(0.5);
      doc.rect(marginX, y, contentWidth, rowHeight, 'S');

      applyTextStyle('helvetica', 'bold', 8.5, '#1D1914');
      let ay = y + 13;
      for (const l of adminLines) {
        doc.text(l, marginX + 6, ay);
        ay += 11;
      }

      applyTextStyle('helvetica', 'normal', 8.5, '#443B31');
      let ty = y + 13;
      for (const l of titleColLines) {
        doc.text(l, marginX + colAdminW + 6, ty);
        ty += 11;
      }

      applyTextStyle('courier', 'bold', 7.5, visText === 'Public' ? '#7B2929' : '#62594F');
      doc.text(visText.toUpperCase(), marginX + colAdminW + colTitleW + 6, y + 13);

      if (sourceLines.length > 0) {
        applyTextStyle('courier', 'normal', 7.5, '#7B2929');
        let sy = y + 13;
        for (const l of sourceLines) {
          doc.text(l, marginX + colAdminW + colTitleW + colVisW + 6, sy);
          sy += 10.5;
        }
      }

      y += rowHeight;
    }
    y += 14;
  }

  // Agreement / Divergence Summary Row
  if (data.comparison.length > 0) {
    ensureSpace(46);
    applyTextStyle('courier', 'bold', 9.5, '#7B2929');
    doc.text('AGREEMENT & DIVERGENCE SUMMARY', marginX, y);
    y += 10;

    const colDimW = contentWidth * 0.2;
    const colStateW = contentWidth * 0.14;
    const colValW = contentWidth - colDimW - colStateW;

    const drawCmpHeader = () => {
      ensureSpace(22);
      doc.setFillColor('#ECE6D8');
      doc.setDrawColor('#7B2929');
      doc.setLineWidth(0.75);
      doc.rect(marginX, y, contentWidth, 20, 'FD');
      applyTextStyle('courier', 'bold', 8, '#1D1914');
      doc.text('Dimension', marginX + 6, y + 13);
      doc.text('Status', marginX + colDimW + 6, y + 13);
      doc.text('Contributor Values', marginX + colDimW + colStateW + 6, y + 13);
      y += 20;
    };

    drawCmpHeader();

    for (const dim of data.comparison) {
      const statusLabel =
        dim.status === 'match'
          ? 'MATCH'
          : dim.status === 'differ'
            ? 'DIFFER'
            : dim.status === 'partial'
              ? 'PARTIAL'
              : 'UNSET';
      const valLines = measureLines(doc, dim.summaryText, 'helvetica', 'normal', 8.5, colValW - 12);
      const rowHeight = Math.max(20, valLines.length * 11.5 + 8);

      if (y + rowHeight > pageHeight - marginBottom) {
        addContinuedPage();
        drawCmpHeader();
      }

      doc.setFillColor('#FAF7F0');
      doc.setDrawColor('#C9C0B1');
      doc.setLineWidth(0.5);
      doc.rect(marginX, y, contentWidth, rowHeight, 'FD');

      applyTextStyle('helvetica', 'bold', 8.5, '#1D1914');
      doc.text(normalizeExportText(dim.label), marginX + 6, y + 13);

      applyTextStyle(
        'courier',
        'bold',
        8,
        dim.status === 'match' ? '#7B2929' : dim.status === 'differ' ? '#1D1914' : '#62594F',
      );
      doc.text(statusLabel, marginX + colDimW + 6, y + 13);

      applyTextStyle('helvetica', 'normal', 8.5, '#1D1914');
      let vy = y + 13;
      for (const l of valLines) {
        doc.text(l, marginX + colDimW + colStateW + 6, vy);
        vy += 11.5;
      }

      y += rowHeight;
    }
    y += 18;
  }

  // Stacked Admin Sections
  for (let rIdx = 0; rIdx < data.reports.length; rIdx += 1) {
    const report = data.reports[rIdx];
    const hasWom = report.wingsOfMovementLines.length > 0;
    const hasSteps = Boolean(report.fixationSteps.trim());
    const colHalfWidth = contentWidth / 2 - 18;

    const coreText = `${report.finalCoreLabel}${
      report.wingLabel && report.wingLabel !== 'Unset' ? ` (Wing: ${report.wingLabel})` : ''
    }`;
    const coreLines = measureLines(doc, coreText, 'times', 'bold', 12, colHalfWidth);
    const trifixLines = measureLines(
      doc,
      `Trifix: ${report.trifixLabel || 'Unset'}`,
      'courier',
      'bold',
      9.5,
      colHalfWidth,
    );
    const stackLines = measureLines(
      doc,
      `Stacking: ${report.instinctsLabel || 'Unset'}`,
      'courier',
      'normal',
      9.5,
      colHalfWidth,
    );
    const womLines = hasWom
      ? measureLines(
          doc,
          `WoM: ${report.wingsOfMovementLines.join(' | ')}`,
          'courier',
          'normal',
          8.5,
          contentWidth - 24,
        )
      : [];
    const stepLines = hasSteps
      ? measureLines(
          doc,
          `Fixation Steps: ${report.fixationSteps.trim()}`,
          'courier',
          'normal',
          8.5,
          contentWidth - 24,
        )
      : [];

    const topBoxH = Math.max(coreLines.length * 14, trifixLines.length * 12 + stackLines.length * 12);
    const mvBoxH = (womLines.length + stepLines.length) * 11.5 + (hasWom || hasSteps ? 6 : 0);
    const summaryCardH = 26 + topBoxH + mvBoxH + 10;
    const sectionHeaderH = 38 + (report.videoUrl.trim() ? 14 : 0);

    // Keep contributor header + Final Result summary card together on the same page
    ensureSpace(sectionHeaderH + summaryCardH + 14);

    // Contributor Header Strip
    doc.setDrawColor('#7B2929');
    doc.setLineWidth(1.2);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 16;

    const headingTitle = `${rIdx + 1}. ${normalizeExportText(report.adminName)}`;
    applyTextStyle('times', 'bold', 15, '#1D1914');
    doc.text(headingTitle, marginX, y);

    const statusTag = normalizeExportText(report.visibilityLabel || 'Admin Only').toUpperCase();
    applyTextStyle('courier', 'bold', 8, statusTag === 'PUBLIC' ? '#7B2929' : '#62594F');
    doc.text(statusTag, pageWidth - marginX, y, { align: 'right' });
    y += 14;

    if (report.reportTitle.trim()) {
      const subLines = measureLines(doc, report.reportTitle.trim(), 'helvetica', 'normal', 9, contentWidth);
      applyTextStyle('helvetica', 'normal', 9, '#62594F');
      for (const l of subLines) {
        doc.text(l, marginX, y);
        y += 12;
      }
    }
    if (report.videoUrl.trim()) {
      const urlLines = measureLines(
        doc,
        `Video: ${normalizeExportText(report.videoUrl).trim()}`,
        'courier',
        'normal',
        8.5,
        contentWidth,
      );
      applyTextStyle('courier', 'normal', 8.5, '#7B2929');
      for (const l of urlLines) {
        if (ensureSpace(12)) applyTextStyle('courier', 'normal', 8.5, '#7B2929');
        doc.text(l, marginX, y);
        y += 12;
      }
    }
    y += 4;

    // Final Result Box
    ensureSpace(summaryCardH + 8);
    doc.setFillColor('#F3EFE4');
    doc.setDrawColor('#817565');
    doc.setLineWidth(0.75);
    doc.rect(marginX, y, contentWidth, summaryCardH, 'FD');

    applyTextStyle('courier', 'bold', 7.5, '#62594F');
    doc.text('FINAL RESULT', marginX + 10, y + 14);
    doc.text('TRIFIX & INSTINCT STACKING', marginX + contentWidth / 2 + 6, y + 14);

    applyTextStyle('times', 'bold', 12, '#7B2929');
    let ly = y + 30;
    for (const cLine of coreLines) {
      doc.text(cLine, marginX + 10, ly);
      ly += 14;
    }

    let ry = y + 29;
    applyTextStyle('courier', 'bold', 9.5, '#1D1914');
    for (const tLine of trifixLines) {
      doc.text(tLine, marginX + contentWidth / 2 + 6, ry);
      ry += 12;
    }
    applyTextStyle('courier', 'normal', 9.5, '#443B31');
    for (const sLine of stackLines) {
      doc.text(sLine, marginX + contentWidth / 2 + 6, ry);
      ry += 12;
    }

    if (hasWom || hasSteps) {
      let my = Math.max(ly, ry) + 4;
      doc.setDrawColor('#C9C0B1');
      doc.setLineWidth(0.5);
      doc.line(marginX + 10, my - 6, pageWidth - marginX - 10, my - 6);
      applyTextStyle('courier', 'normal', 8.5, '#1D1914');
      for (const wl of womLines) {
        doc.text(wl, marginX + 10, my);
        my += 11.5;
      }
      applyTextStyle('courier', 'bold', 8.5, '#7B2929');
      for (const sl of stepLines) {
        doc.text(sl, marginX + 10, my);
        my += 11.5;
      }
    }
    y += summaryCardH + 12;

    // Raw Observation Tallies (omit zero-value sections)
    const obs = report.observationTallies;
    if (obs && obs.totalCount > 0) {
      const obsSections = [
        { label: 'Instincts', items: obs.instincts },
        { label: 'Instinct Stacking', items: obs.instinctStacking },
        { label: 'Wings of Movement', items: obs.wom },
        { label: 'Fixation Steps', items: obs.fixationSteps },
      ].filter((sec) => sec.items.length > 0);

      if (obsSections.length > 0) {
        ensureSpace(42);
        applyTextStyle('courier', 'bold', 9, '#7B2929');
        doc.text(`OBSERVATION TALLIES (${obs.totalCount} TOTAL)`, marginX, y);
        y += 10;

        const colSecW = contentWidth * 0.28;
        const colTotW = contentWidth * 0.1;
        const colValW = contentWidth - colSecW - colTotW;

        const drawObsHeader = () => {
          ensureSpace(20);
          doc.setFillColor('#ECE6D8');
          doc.setDrawColor('#7B2929');
          doc.setLineWidth(0.6);
          doc.rect(marginX, y, contentWidth, 18, 'FD');
          applyTextStyle('courier', 'bold', 8, '#1D1914');
          doc.text('Section', marginX + 6, y + 12);
          doc.text('Tallied Cues & Counts', marginX + colSecW + 6, y + 12);
          doc.text('Total', marginX + contentWidth - 6, y + 12, { align: 'right' });
          y += 18;
        };

        drawObsHeader();

        for (const sec of obsSections) {
          const total = sec.items.reduce((s, i) => s + i.count, 0);
          const summary = sec.items.map((i) => `${i.label} ×${i.count}`).join('  ·  ');
          const secLines = measureLines(doc, sec.label, 'helvetica', 'bold', 8.5, colSecW - 12);
          const valLines = measureLines(doc, summary, 'courier', 'normal', 8, colValW - 12);
          const rowHeight = Math.max(18, Math.max(secLines.length * 11, valLines.length * 10.5) + 7);

          if (y + rowHeight > pageHeight - marginBottom) {
            addContinuedPage();
            drawObsHeader();
          }

          doc.setDrawColor('#C9C0B1');
          doc.setLineWidth(0.5);
          doc.rect(marginX, y, contentWidth, rowHeight, 'S');

          applyTextStyle('helvetica', 'bold', 8.5, '#1D1914');
          let sy = y + 12;
          for (const l of secLines) {
            doc.text(l, marginX + 6, sy);
            sy += 11;
          }

          applyTextStyle('courier', 'normal', 8, '#443B31');
          let vy = y + 12;
          for (const l of valLines) {
            doc.text(l, marginX + colSecW + 6, vy);
            vy += 10.5;
          }

          applyTextStyle('courier', 'bold', 8.5, '#7B2929');
          doc.text(String(total), marginX + contentWidth - 6, y + 12, { align: 'right' });
          y += rowHeight;
        }
        y += 12;
      }
    }

    // Triad Tag Tallies (omit if empty)
    if (report.tallies.length > 0) {
      ensureSpace(40);
      applyTextStyle('courier', 'bold', 9, '#7B2929');
      doc.text('TRIAD FREQUENCY TALLY', marginX, y);
      y += 10;

      const colTagW = contentWidth * 0.56;
      const colHintW = contentWidth * 0.28;

      const drawTallyHeader = () => {
        ensureSpace(20);
        doc.setFillColor('#ECE6D8');
        doc.setDrawColor('#7B2929');
        doc.setLineWidth(0.6);
        doc.rect(marginX, y, contentWidth, 18, 'FD');
        applyTextStyle('courier', 'bold', 8, '#1D1914');
        doc.text('Triad Tag', marginX + 6, y + 12);
        doc.text('Center / Type', marginX + colTagW + 6, y + 12);
        doc.text('Count', marginX + contentWidth - 6, y + 12, { align: 'right' });
        y += 18;
      };

      drawTallyHeader();

      for (const row of report.tallies) {
        const tagLines = measureLines(doc, row.tag, 'helvetica', 'bold', 8.5, colTagW - 12);
        const hint = row.typeHint ? `Type ${row.typeHint}` : row.centerHint || 'General';
        const hintLines = measureLines(doc, hint, 'courier', 'normal', 8, colHintW - 10);
        const rowHeight = Math.max(18, Math.max(tagLines.length * 11, hintLines.length * 10.5) + 7);

        if (y + rowHeight > pageHeight - marginBottom) {
          addContinuedPage();
          drawTallyHeader();
        }

        doc.setDrawColor('#C9C0B1');
        doc.setLineWidth(0.5);
        doc.rect(marginX, y, contentWidth, rowHeight, 'S');

        applyTextStyle('helvetica', 'bold', 8.5, '#1D1914');
        let ty = y + 12;
        for (const l of tagLines) {
          doc.text(l, marginX + 6, ty);
          ty += 11;
        }

        applyTextStyle('courier', 'normal', 8, '#443B31');
        let hy = y + 12;
        for (const l of hintLines) {
          doc.text(l, marginX + colTagW + 6, hy);
          hy += 10.5;
        }

        applyTextStyle('courier', 'bold', 8.5, '#7B2929');
        doc.text(`×${row.totalCount}`, marginX + contentWidth - 6, y + 12, { align: 'right' });
        y += rowHeight;
      }
      y += 12;
    }

    // Timestamped Clips (omit if empty)
    if (report.clips.length > 0) {
      ensureSpace(34);
      applyTextStyle('courier', 'bold', 9, '#7B2929');
      doc.text(`TIMESTAMPED CLIPS (${report.clips.length})`, marginX, y);
      y += 12;

      for (const clip of report.clips) {
        const display = resolveReportClipDisplay(clip);
        const timeLabel = `[${normalizeExportText(clip.time).trim() || '00:00'}]`;

        doc.setFont('courier', 'bold');
        doc.setFontSize(9.5);
        const timeWidth = doc.getTextWidth(timeLabel);
        const rightColOffset = Math.max(60, timeWidth + 10);
        const rightColX = marginX + rightColOffset;
        const rightColWidth = contentWidth - rightColOffset;

        const behaviorLines = display.showHeading
          ? measureLines(doc, display.heading, 'times', 'bold', 10.5, rightColWidth)
          : [];
        const tagsText =
          clip.triadPoints.length > 0 ? `Tags: ${clip.triadPoints.join('  ·  ')}` : '';
        const tagLines = tagsText
          ? measureLines(
              doc,
              tagsText,
              'courier',
              'bold',
              8,
              display.showHeading ? contentWidth - 10 : rightColWidth,
            )
          : [];

        const headerContentHeight = display.showHeading
          ? behaviorLines.length * 13.5 + tagLines.length * 11
          : Math.max(13, tagLines.length * 11);
        const hasComment = Boolean(display.comment);
        const firstBlockHeight = 12 + headerContentHeight + (hasComment ? 15 : 6);

        ensureSpace(Math.min(firstBlockHeight, pageHeight - marginTop - marginBottom - 16));

        doc.setDrawColor('#C9C0B1');
        doc.setLineWidth(0.6);
        doc.line(marginX, y, pageWidth - marginX, y);
        y += 12;

        applyTextStyle('courier', 'bold', 9.5, '#7B2929');
        doc.text(timeLabel, marginX, y);

        if (display.showHeading) {
          applyTextStyle('times', 'bold', 10.5, '#1D1914');
          let lineIdx = 0;
          for (const bLine of behaviorLines) {
            if (lineIdx > 0 && ensureSpace(14)) {
              applyTextStyle('times', 'bold', 10.5, '#1D1914');
            }
            doc.text(bLine, rightColX, y);
            y += 13.5;
            lineIdx += 1;
          }
          if (tagLines.length > 0) {
            applyTextStyle('courier', 'bold', 8, '#62594F');
            for (const tLine of tagLines) {
              if (ensureSpace(12)) applyTextStyle('courier', 'bold', 8, '#62594F');
              doc.text(tLine, marginX + 6, y);
              y += 11;
            }
          }
        } else if (tagLines.length > 0) {
          applyTextStyle('courier', 'bold', 8, '#62594F');
          let lineIdx = 0;
          for (const tLine of tagLines) {
            if (lineIdx > 0 && ensureSpace(12)) {
              applyTextStyle('courier', 'bold', 8, '#62594F');
            }
            doc.text(tLine, rightColX, y);
            y += 11;
            lineIdx += 1;
          }
        } else {
          y += 13;
        }

        if (display.comment) {
          y += 2;
          for (const para of display.comment.split('\n')) {
            if (!para.trim()) {
              y += 4;
              continue;
            }
            const wrapped = measureLines(doc, para, 'helvetica', 'normal', 9, contentWidth - 10);
            applyTextStyle('helvetica', 'normal', 9, '#443B31');
            for (const line of wrapped) {
              if (ensureSpace(13)) applyTextStyle('helvetica', 'normal', 9, '#443B31');
              doc.text(line, marginX + 6, y);
              y += 12.5;
            }
            y += 2;
          }
        }
        y += 8;
      }
    }

    y += 12;
  }

  // Page numbering footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor('#C9C0B1');
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor('#62594F');
    doc.text(
      fitSingleLineText(
        doc,
        `GENERATED ${dateLabel.toUpperCase()}  |  ${subjectName.toUpperCase()}`,
        'courier',
        'normal',
        8,
        contentWidth - 100,
      ),
      marginX,
      pageHeight - 22,
    );
    doc.text(`PAGE ${p} OF ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: 'right',
    });
  }

  doc.save(`enneagram-${buildSlug(data.subject, 'collaborated')}.pdf`);
}
