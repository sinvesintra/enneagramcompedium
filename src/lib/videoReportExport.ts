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
  observationTallies?: ObservationTallySummary;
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
  const subjectName = data.subject.trim() || 'Untitled Typing Study';
  const dateLabel = formatReportDate();
  const children: Array<Paragraph | Table> = [];

  children.push(
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'THE ENNEAGRAM COMPENDIUM  ·  VIDEO TYPING DOSSIER',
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

  children.push(
    new Paragraph({
      spacing: { before: 120, after: 180 },
      children: [
        new TextRun({
          text: `Prepared ${dateLabel}${data.authorName?.trim() ? ` by ${data.authorName.trim()}` : ''}`,
          font: 'Courier New',
          size: 18,
          color: '62594F',
        }),
        ...(data.videoTitle.trim()
          ? [
              new TextRun({
                text: `   ·   File: ${data.videoTitle.trim()}`,
                font: 'Georgia',
                size: 20,
                color: '443B31',
              }),
            ]
          : []),
      ],
    }),
  );

  if (data.videoUrl.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: 'SOURCE VIDEO: ',
            font: 'Courier New',
            size: 18,
            bold: true,
            color: '62594F',
          }),
          new TextRun({
            text: data.videoUrl.trim(),
            font: 'Courier New',
            size: 18,
            color: '7B2929',
          }),
        ],
      }),
    );
  }

  // Broadsheet Readout Summary Table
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
              margins: { top: 120, bottom: 120, left: 160, right: 160 },
              children: [
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: 'LIKELY CORE',
                      font: 'Courier New',
                      size: 16,
                      bold: true,
                      color: '62594F',
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: data.readout.likelyCoreLabel,
                      font: 'Georgia',
                      size: 28,
                      bold: true,
                      color: '7B2929',
                    }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({
                      text: data.readout.likelyCoreSubtitle,
                      font: 'Georgia',
                      size: 19,
                      color: '443B31',
                    }),
                  ],
                }),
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
              margins: { top: 120, bottom: 120, left: 160, right: 160 },
              children: [
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: 'TRIFIX STEM & INSTINCTS',
                      font: 'Courier New',
                      size: 16,
                      bold: true,
                      color: '62594F',
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: `${data.readout.trifixStemLabel}  ·  ${data.readout.instinctSummary}`,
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
                      text: `${data.readout.confidenceLabel} (${data.readout.confidenceNote})`,
                      font: 'Georgia',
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

  children.push(
    new Paragraph({
      spacing: { before: 140, after: 140 },
      children: [
        new TextRun({
          text: data.readout.matchSentence,
          font: 'Georgia',
          size: 22,
          italics: true,
          color: '1D1914',
        }),
      ],
    }),
  );

  // Final Result Movement Lines (WoM & Fixation Steps) clearly separate from tallies
  if (data.readout.wingsOfMovementLines.length > 0 || data.readout.fixationSteps.trim()) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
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
                        text: 'FINAL WINGS OF MOVEMENT (WoM)',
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
                        text:
                          data.readout.wingsOfMovementLines.length > 0
                            ? data.readout.wingsOfMovementLines.join('   |   ')
                            : 'Not locked',
                        font: 'Courier New',
                        size: 19,
                        bold: data.readout.wingsOfMovementLines.length > 0,
                        color: '1D1914',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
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
                        text: 'FINAL FIXATION STEPS',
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
                        text: data.readout.fixationSteps.trim() || 'Not locked',
                        font: 'Courier New',
                        size: 19,
                        bold: Boolean(data.readout.fixationSteps.trim()),
                        color: '7B2929',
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
  }

  // Dedicated Observation Tallies Table (separate from Final Result)
  const obs = data.observationTallies;
  if (obs && obs.totalCount > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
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

    const obsSections: Array<{ label: string; items: typeof obs.instincts }> = [
      { label: 'Instincts (SP · SO · SX)', items: obs.instincts },
      { label: 'Instinct Stacking', items: obs.instinctStacking },
      { label: 'Wings of Movement (WoM)', items: obs.wom },
      { label: 'Fixation Steps (x · y · z)', items: obs.fixationSteps },
    ];

    const obsHeader = ['Observation Section', 'Tallied Cues & Counts', 'Total'].map(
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
      const summary =
        sec.items.length > 0
          ? sec.items.map((i) => `${i.label} ×${i.count}`).join('   ·   ')
          : '0 recorded';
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
                      text: cellText,
                      font: idx === 0 ? 'Georgia' : 'Courier New',
                      size: 19,
                      bold: idx === 0 || (idx === 2 && total > 0),
                      color: idx === 2 && total > 0 ? '7B2929' : total === 0 && idx === 1 ? '62594F' : '1D1914',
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

  if (data.videoNotes.trim()) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 80 },
        children: [
          new TextRun({
            text: 'SESSION VIDEO NOTES',
            font: 'Courier New',
            size: 22,
            bold: true,
            color: '7B2929',
          }),
        ],
      }),
    );
    for (const line of data.videoNotes.trim().split(/\r?\n/)) {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: line || ' ',
              font: 'Georgia',
              size: 21,
              color: '1D1914',
            }),
          ],
        }),
      );
    }
  }

  if (data.generalNotes?.trim()) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
        children: [
          new TextRun({
            text: 'PROFILE NOTES',
            font: 'Courier New',
            size: 22,
            bold: true,
            color: '7B2929',
          }),
        ],
      }),
    );
    for (const line of data.generalNotes.trim().split(/\r?\n/)) {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: line || ' ',
              font: 'Georgia',
              size: 21,
              color: '1D1914',
            }),
          ],
        }),
      );
    }
  }

  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 100 },
      children: [
        new TextRun({
          text: `TIMESTAMPED CLIPS & REASONING (${data.clips.length})`,
          font: 'Courier New',
          size: 22,
          bold: true,
          color: '7B2929',
        }),
      ],
    }),
  );

  if (data.clips.length === 0) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: 'No timestamped clips logged in this session.',
            font: 'Georgia',
            size: 21,
            italics: true,
            color: '62594F',
          }),
        ],
      }),
    );
  } else {
    for (const clip of data.clips) {
      const display = resolveReportClipDisplay(clip);
      children.push(
        new Paragraph({
          spacing: { before: 140, after: 50 },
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
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Triad tags: ${clip.triadPoints.join('  ·  ')}`,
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
              spacing: { after: 70 },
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
    const headerBrand = 'THE ENNEAGRAM COMPENDIUM  ·  VIDEO TYPING DOSSIER';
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
  doc.text('THE ENNEAGRAM COMPENDIUM  ·  VIDEO TYPING DOSSIER', marginX, y);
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
  y += 16;

  const authorLabel = data.authorName?.trim() ? normalizeExportText(data.authorName).trim() : '';
  const metaParts = [`Prepared ${dateLabel}${authorLabel ? ` by ${authorLabel}` : ''}`];
  if (data.videoTitle.trim()) metaParts.push(`File: ${normalizeExportText(data.videoTitle).trim()}`);
  const metaLines = measureLines(doc, metaParts.join('  ·  '), 'courier', 'normal', 9, contentWidth);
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

  // Readout Summary Box (measure every text block with its exact render font/size)
  const colHalfWidth = contentWidth / 2 - 18;
  const coreLines = measureLines(doc, data.readout.likelyCoreLabel, 'times', 'bold', 14, colHalfWidth);
  const trifixSummary = `${data.readout.trifixStemLabel}  ·  ${data.readout.instinctSummary}`;
  const trifixLines = measureLines(doc, trifixSummary, 'courier', 'bold', 11, colHalfWidth);
  const summaryValuesHeight = Math.max(coreLines.length * 16, trifixLines.length * 14);
  const rationaleLines = measureLines(
    doc,
    data.readout.matchSentence,
    'times',
    'italic',
    10.5,
    contentWidth - 24,
  );
  const summaryBoxHeight = 32 + summaryValuesHeight + 12 + rationaleLines.length * 13.5 + 10;
  ensureSpace(summaryBoxHeight + 12);

  doc.setFillColor('#F3EFE4');
  doc.setDrawColor('#817565');
  doc.setLineWidth(0.75);
  doc.rect(marginX, y, contentWidth, summaryBoxHeight, 'FD');

  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor('#62594F');
  doc.text('LIKELY CORE', marginX + 12, y + 16);
  doc.text('TRIFIX & INSTINCTS', marginX + contentWidth / 2 + 6, y + 16);

  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor('#7B2929');
  let cy = y + 34;
  for (const cLine of coreLines) {
    doc.text(cLine, marginX + 12, cy);
    cy += 16;
  }

  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor('#1D1914');
  let ty = y + 34;
  for (const tLine of trifixLines) {
    doc.text(tLine, marginX + contentWidth / 2 + 6, ty);
    ty += 14;
  }

  doc.setFont('times', 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor('#443B31');
  let ry = y + 32 + summaryValuesHeight + 12;
  for (const rLine of rationaleLines) {
    doc.text(rLine, marginX + 12, ry);
    ry += 13.5;
  }
  y += summaryBoxHeight + 14;

  // Final WoM & Fixation Steps Box (separate from raw observation tallies)
  if (data.readout.wingsOfMovementLines.length > 0 || data.readout.fixationSteps.trim()) {
    const womText =
      data.readout.wingsOfMovementLines.length > 0
        ? data.readout.wingsOfMovementLines.join('\n')
        : 'Not locked';
    const stepsText = data.readout.fixationSteps.trim() || 'Not locked';
    const womLines = measureLines(doc, womText, 'courier', 'bold', 9.5, colHalfWidth);
    const stepLines = measureLines(doc, stepsText, 'courier', 'bold', 9.5, colHalfWidth);
    const mvHeight = 28 + Math.max(womLines.length * 13, stepLines.length * 13) + 10;
    ensureSpace(mvHeight + 10);

    doc.setFillColor('#FAF7F0');
    doc.setDrawColor('#C9C0B1');
    doc.setLineWidth(0.75);
    doc.rect(marginX, y, contentWidth, mvHeight, 'FD');

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor('#62594F');
    doc.text('FINAL WINGS OF MOVEMENT (WoM)', marginX + 12, y + 14);
    doc.text('FINAL FIXATION STEPS', marginX + contentWidth / 2 + 6, y + 14);

    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor('#1D1914');
    let wy = y + 29;
    for (const wl of womLines) {
      doc.text(wl, marginX + 12, wy);
      wy += 13;
    }

    doc.setTextColor('#7B2929');
    let sy = y + 29;
    for (const sl of stepLines) {
      doc.text(sl, marginX + contentWidth / 2 + 6, sy);
      sy += 13;
    }

    y += mvHeight + 14;
  }

  // Dedicated Observation Tallies Table (separate from Final Result)
  const pdfObs = data.observationTallies;
  if (pdfObs && pdfObs.totalCount > 0) {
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

    const obsSections: Array<{ label: string; items: typeof pdfObs.instincts }> = [
      { label: 'Instincts (SP/SO/SX)', items: pdfObs.instincts },
      { label: 'Instinct Stacking', items: pdfObs.instinctStacking },
      { label: 'Wings of Movement', items: pdfObs.wom },
      { label: 'Fixation Steps', items: pdfObs.fixationSteps },
    ];

    for (const sec of obsSections) {
      const total = sec.items.reduce((s, i) => s + i.count, 0);
      const summary =
        sec.items.length > 0
          ? sec.items.map((i) => `${i.label} ×${i.count}`).join('  ·  ')
          : '0 recorded';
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
      doc.setTextColor(total > 0 ? '#1D1914' : '#62594F');
      let valY = y + 13;
      for (const l of valLines) {
        doc.text(l, marginX + colSecW + 6, valY);
        valY += 11;
      }

      doc.setFont('courier', 'bold');
      doc.setTextColor(total > 0 ? '#7B2929' : '#62594F');
      doc.text(String(total), marginX + contentWidth - 8, y + 13, { align: 'right' });
      y += rowHeight;
    }
    y += 18;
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

  // Video Notes & General Notes
  const renderNoteSection = (heading: string, body: string) => {
    const trimmed = normalizeExportText(body).trim();
    if (!trimmed) return;
    ensureSpace(32);
    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.setTextColor('#7B2929');
    doc.text(heading, marginX, y);
    y += 15;
    for (const para of trimmed.split('\n')) {
      if (!para.trim()) {
        y += 6;
        continue;
      }
      const wrapped = measureLines(doc, para, 'times', 'normal', 10.5, contentWidth);
      applyTextStyle('times', 'normal', 10.5, '#1D1914');
      for (const line of wrapped) {
        if (ensureSpace(14)) applyTextStyle('times', 'normal', 10.5, '#1D1914');
        doc.text(line, marginX, y);
        y += 14;
      }
      y += 4;
    }
    y += 10;
  };

  renderNoteSection('SESSION VIDEO NOTES', data.videoNotes);
  if (data.generalNotes) renderNoteSection('PROFILE NOTES', data.generalNotes);

  // Timestamped Clips Section
  ensureSpace(36);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor('#7B2929');
  doc.text(`TIMESTAMPED CLIPS & REASONING (${data.clips.length})`, marginX, y);
  y += 14;

  if (data.clips.length === 0) {
    ensureSpace(16);
    doc.setFont('times', 'italic');
    doc.setFontSize(10.5);
    doc.setTextColor('#62594F');
    doc.text('No timestamped clips logged in this session.', marginX, y);
  } else {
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
