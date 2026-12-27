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
          text: `Prepared ${dateLabel}`,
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
      spacing: { before: 140, after: 220 },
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
      children.push(
        new Paragraph({
          spacing: { before: 140, after: 50 },
          border: {
            top: DOCX_BORDER_MUTED,
          },
          children: [
            new TextRun({
              text: `[${clip.time}]  `,
              font: 'Courier New',
              size: 21,
              bold: true,
              color: '7B2929',
            }),
            new TextRun({
              text: clip.behavior,
              font: 'Georgia',
              size: 22,
              bold: true,
              color: '1D1914',
            }),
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

      if (clip.comment.trim()) {
        for (const para of clip.comment.trim().split(/\r?\n/)) {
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
  const subjectName = data.subject.trim() || 'Untitled Typing Study';
  const dateLabel = formatReportDate();

  let y = marginTop;

  function addContinuedPage() {
    doc.addPage();
    y = marginTop;
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor('#7B2929');
    doc.text('THE ENNEAGRAM COMPENDIUM  ·  VIDEO TYPING DOSSIER', marginX, y);
    doc.setTextColor('#62594F');
    doc.text(subjectName.slice(0, 44), pageWidth - marginX, y, { align: 'right' });
    y += 8;
    doc.setDrawColor('#C9C0B1');
    doc.setLineWidth(0.75);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 18;
  }

  function ensureSpace(heightNeeded: number) {
    if (y + heightNeeded > pageHeight - marginBottom) {
      addContinuedPage();
    }
  }

  // Masthead Header
  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor('#7B2929');
  doc.text('THE ENNEAGRAM COMPENDIUM  ·  VIDEO TYPING DOSSIER', marginX, y);
  y += 22;

  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor('#1D1914');
  const titleLines = doc.splitTextToSize(subjectName, contentWidth) as string[];
  for (const line of titleLines) {
    doc.text(line, marginX, y);
    y += 26;
  }

  doc.setDrawColor('#7B2929');
  doc.setLineWidth(1.6);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 16;

  doc.setFont('courier', 'normal');
  doc.setFontSize(9);
  doc.setTextColor('#62594F');
  const metaParts = [`Prepared ${dateLabel}`];
  if (data.videoTitle.trim()) metaParts.push(`File: ${data.videoTitle.trim()}`);
  for (const line of doc.splitTextToSize(metaParts.join('  ·  '), contentWidth) as string[]) {
    ensureSpace(14);
    doc.text(line, marginX, y);
    y += 13;
  }

  if (data.videoUrl.trim()) {
    doc.setTextColor('#7B2929');
    for (const line of doc.splitTextToSize(`Video: ${data.videoUrl.trim()}`, contentWidth) as string[]) {
      ensureSpace(14);
      doc.text(line, marginX, y);
      y += 13;
    }
  }
  y += 8;

  // Readout Summary Box
  const rationaleLines = doc.splitTextToSize(data.readout.matchSentence, contentWidth - 24) as string[];
  const summaryBoxHeight = 68 + rationaleLines.length * 13;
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
  doc.text(data.readout.likelyCoreLabel, marginX + 12, y + 34);

  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor('#1D1914');
  doc.text(
    `${data.readout.trifixStemLabel}  ·  ${data.readout.instinctSummary}`,
    marginX + contentWidth / 2 + 6,
    y + 34,
  );

  doc.setFont('times', 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor('#443B31');
  let ry = y + 54;
  for (const rLine of rationaleLines) {
    doc.text(rLine, marginX + 12, ry);
    ry += 13;
  }
  y += summaryBoxHeight + 18;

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
    const colTotalW = contentWidth * 0.12;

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
      if (y + 20 > pageHeight - marginBottom) {
        addContinuedPage();
        drawTallyHeader();
      }
      doc.setDrawColor('#C9C0B1');
      doc.setLineWidth(0.5);
      doc.rect(marginX, y, contentWidth, 19, 'S');
      doc.setFont('times', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor('#1D1914');
      doc.text(row.tag.slice(0, 34), marginX + 8, y + 13);

      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor('#443B31');
      const hint = row.typeHint ? `Type ${row.typeHint}` : row.centerHint || 'General';
      doc.text(hint, marginX + colTagW + 6, y + 13);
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
      y += 19;
    }
    y += 18;
  }

  // Video Notes & General Notes
  const renderNoteSection = (heading: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    ensureSpace(32);
    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.setTextColor('#7B2929');
    doc.text(heading, marginX, y);
    y += 15;
    doc.setFont('times', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor('#1D1914');
    for (const para of trimmed.split(/\r?\n/)) {
      if (!para.trim()) {
        y += 6;
        continue;
      }
      const wrapped = doc.splitTextToSize(para, contentWidth) as string[];
      for (const line of wrapped) {
        ensureSpace(14);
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
      const behaviorLines = doc.splitTextToSize(clip.behavior, contentWidth - 68) as string[];
      const tagsLine = clip.triadPoints.length > 0 ? `Tags: ${clip.triadPoints.join('  ·  ')}` : '';
      const tagLines = tagsLine ? (doc.splitTextToSize(tagsLine, contentWidth - 12) as string[]) : [];
      const headerHeight = 14 + behaviorLines.length * 14 + tagLines.length * 12;

      ensureSpace(headerHeight + 18);

      doc.setDrawColor('#C9C0B1');
      doc.setLineWidth(0.75);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 14;

      doc.setFont('courier', 'bold');
      doc.setFontSize(10);
      doc.setTextColor('#7B2929');
      doc.text(`[${clip.time}]`, marginX, y);

      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.setTextColor('#1D1914');
      for (const bLine of behaviorLines) {
        doc.text(bLine, marginX + 64, y);
        y += 14;
      }

      if (tagLines.length > 0) {
        doc.setFont('courier', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor('#62594F');
        for (const tLine of tagLines) {
          ensureSpace(13);
          doc.text(tLine, marginX + 8, y);
          y += 12;
        }
      }

      if (clip.comment.trim()) {
        y += 2;
        doc.setFont('times', 'normal');
        doc.setFontSize(10);
        doc.setTextColor('#443B31');
        for (const para of clip.comment.trim().split(/\r?\n/)) {
          if (!para.trim()) {
            y += 5;
            continue;
          }
          const wrapped = doc.splitTextToSize(para, contentWidth - 8) as string[];
          for (const line of wrapped) {
            ensureSpace(14);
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
