import { Check, Copy, Download, Eye, EyeOff, Image as ImageIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  type PlainLanguageReadout,
  type ToolPaperTheme,
  type ToolPngVideoSummary,
  downloadToolSummaryPng,
  renderToolSummaryCanvas,
  resolveActivePaperTheme,
} from '../../lib/toolReadout';

const THEME_OPTIONS: ReadonlyArray<{ id: ToolPaperTheme; label: string }> = [
  { id: 'light', label: 'Light' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'dark', label: 'Dark' },
];

interface ToolCardPreviewProps {
  subject: string;
  readout: PlainLanguageReadout;
  videoReport?: ToolPngVideoSummary;
  compact?: boolean;
  defaultOpen?: boolean;
}

export function ToolCardPreview({
  subject,
  readout,
  videoReport,
  compact = false,
  defaultOpen = false,
}: ToolCardPreviewProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [theme, setTheme] = useState<ToolPaperTheme>(() => resolveActivePaperTheme());
  const [includeVideo, setIncludeVideo] = useState(true);
  const [copiedImg, setCopiedImg] = useState(false);
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 1080, h: 1350 });
  const canvasHostRef = useRef<HTMLCanvasElement | null>(null);

  const hasVideoData = Boolean(
    (videoReport?.tallies && videoReport.tallies.length > 0) ||
      (videoReport?.observationTallies && videoReport.observationTallies.totalCount > 0) ||
      (videoReport?.clips && videoReport.clips.length > 0) ||
      videoReport?.videoUrl?.trim() ||
      videoReport?.videoTitle?.trim(),
  );
  const effectiveVideoReport = includeVideo
    ? videoReport
    : videoReport
      ? {
          authorName: videoReport.authorName,
          visibilityLabel: videoReport.visibilityLabel,
          videoTitle: '',
          videoUrl: '',
          tallies: [],
          clips: [],
        }
      : undefined;

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => {
      const rendered = renderToolSummaryCanvas(subject, readout, {
        theme,
        videoReport: effectiveVideoReport,
      });
      const target = canvasHostRef.current;
      if (!rendered || !target) return;
      target.width = rendered.width;
      target.height = rendered.height;
      const ctx = target.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(rendered, 0, 0);
      setDimensions({ w: rendered.width, h: rendered.height });
    }, 80);
    return () => window.clearTimeout(handle);
  }, [open, subject, readout, theme, effectiveVideoReport]);

  function handleDownload() {
    downloadToolSummaryPng(subject, readout, {
      theme,
      videoReport: effectiveVideoReport,
    });
  }

  async function handleCopyImage() {
    const canvas = canvasHostRef.current;
    if (!canvas || typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (!blob) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopiedImg(true);
      window.setTimeout(() => setCopiedImg(false), 1800);
    } catch {
      // Clipboard image writes may be blocked inside restricted frames
    }
  }

  return (
    <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full px-3 py-2 bg-[var(--bg-section)] hover:bg-[var(--bg-bar)] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
          <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-text)]" />
          PNG Card Preview
          <span className="font-mono text-[10px] text-[var(--text-muted)] font-normal">
            {dimensions.w}×{dimensions.h}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
          {open ? (
            <>
              <EyeOff className="w-3 h-3" />
              Hide
            </>
          ) : (
            <>
              <Eye className="w-3 h-3" />
              Preview
            </>
          )}
        </span>
      </button>

      {open && (
        <div className="p-2.5 space-y-2 border-t border-[var(--border-line)]">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div
              role="group"
              aria-label="PNG card paper theme"
              className="inline-flex border border-[var(--border-line)] divide-x divide-[var(--border-line)]"
            >
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  aria-pressed={theme === opt.id}
                  className={`px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-colors ${
                    theme === opt.id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                      : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {hasVideoData && (
              <label className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeVideo}
                  onChange={(e) => setIncludeVideo(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                Include video sheet
              </label>
            )}
          </div>

          <div
            className={`w-full overflow-hidden border border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-center ${
              compact ? 'p-1.5' : 'p-2'
            }`}
          >
            <canvas
              ref={canvasHostRef}
              className="w-full h-auto max-h-[520px] object-contain block"
              aria-label={`Live preview of downloadable PNG card for ${subject || 'current typing session'}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={() => void handleCopyImage()}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
            >
              {copiedImg ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied Image
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Image
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
