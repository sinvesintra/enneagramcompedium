import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileAudio,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  fetchVideoTranscript,
  generateVideoTranscript,
  transcribeUploadedAudio,
} from '../lib/firebase';
import { getSafeHref, parseTimestampToSeconds } from '../lib/validation';
import type { VideoTranscriptRecord, VideoTranscriptSegment } from '../types/enneagram';

interface VideoTranscriptPanelProps {
  videoUrl: string;
  videoTitle?: string;
  canEdit?: boolean;
  compact?: boolean;
  defaultOpen?: boolean;
  onJumpToTime?: (seconds: number) => void;
  onInsertTranscriptQuote?: (time: string, quoteText: string) => void;
}

const MAX_AUDIO_FILE_BYTES = 15 * 1024 * 1024;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx < 0) {
        reject(new Error('Could not read audio file.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function VideoTranscriptPanel({
  videoUrl,
  videoTitle = '',
  canEdit = false,
  compact = false,
  defaultOpen = false,
  onJumpToTime,
  onInsertTranscriptQuote,
}: VideoTranscriptPanelProps) {
  const safeUrl = useMemo(() => getSafeHref(videoUrl) ?? '', [videoUrl]);
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [transcript, setTranscript] = useState<VideoTranscriptRecord | null>(null);
  const [missingInfo, setMissingInfo] = useState<{ canGenerate: boolean; videoTitle: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedMode, setCopiedMode] = useState<'plain' | 'timed' | number | null>(null);
  const [insertedIdx, setInsertedIdx] = useState<number | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const lastFetchedUrlRef = useRef<string>('');

  const loadTranscript = useCallback(async (targetUrl: string, refresh = false) => {
    if (!targetUrl) {
      setTranscript(null);
      setMissingInfo(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchVideoTranscript(targetUrl, { refresh });
      if (res.status === 'ready') {
        setTranscript(res.transcript);
        setMissingInfo(null);
      } else {
        setTranscript(null);
        setMissingInfo({
          canGenerate: res.canGenerate,
          videoTitle: res.videoTitle,
        });
      }
    } catch (err) {
      setTranscript(null);
      setMissingInfo(null);
      setError(
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Could not check transcript for this video.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!safeUrl) {
      lastFetchedUrlRef.current = '';
      setTranscript(null);
      setMissingInfo(null);
      setError(null);
      setSearchQuery('');
      return;
    }
    if (safeUrl === lastFetchedUrlRef.current) return;
    const timer = window.setTimeout(() => {
      lastFetchedUrlRef.current = safeUrl;
      void loadTranscript(safeUrl, false);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [safeUrl, loadTranscript]);

  async function handleGenerateTranscript(force = false) {
    if (!safeUrl || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await generateVideoTranscript(safeUrl, { force });
      setTranscript(res.transcript);
      setMissingInfo(null);
      setIsOpen(true);
    } catch (err) {
      setError(
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Could not create transcript for this video link.',
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleAudioFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_AUDIO_FILE_BYTES) {
      setError('Audio/video clip must be 15 MB or smaller for direct transcription.');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const base64 = await readFileAsBase64(file);
      const res = await transcribeUploadedAudio({
        url: safeUrl || undefined,
        title: videoTitle || file.name,
        audioBase64: base64,
        mimeType: file.type || 'audio/mp3',
      });
      setTranscript(res.transcript);
      setMissingInfo(null);
      setIsOpen(true);
    } catch (err) {
      setError(
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Could not transcribe that audio or video clip.',
      );
    } finally {
      setGenerating(false);
    }
  }

  const filteredSegments = useMemo<Array<{ seg: VideoTranscriptSegment; idx: number }>>(() => {
    const segs = transcript?.segments ?? [];
    const q = searchQuery.trim().toLowerCase();
    return segs
      .map((seg, idx) => ({ seg, idx }))
      .filter(({ seg }) => {
        if (!q) return true;
        return (
          seg.text.toLowerCase().includes(q) ||
          seg.time.toLowerCase().includes(q) ||
          (seg.speaker ?? '').toLowerCase().includes(q)
        );
      });
  }, [transcript, searchQuery]);

  async function copyText(text: string, marker: 'plain' | 'timed' | number) {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(marker);
      window.setTimeout(() => {
        setCopiedMode((curr) => (curr === marker ? null : curr));
      }, 1700);
    } catch {
      setError('Clipboard copy was blocked by the browser.');
    }
  }

  const fullPlainText = useMemo(() => {
    if (!transcript) return '';
    return (
      transcript.fullText.trim() ||
      transcript.segments
        .map((seg) => (seg.speaker ? `${seg.speaker}: ${seg.text}` : seg.text))
        .join('\n')
    );
  }, [transcript]);

  const fullTimedText = useMemo(() => {
    if (!transcript) return '';
    return transcript.segments
      .map((seg) => `[${seg.time}] ${seg.speaker ? `${seg.speaker}: ` : ''}${seg.text}`)
      .join('\n');
  }, [transcript]);

  if (!safeUrl && !canEdit) {
    return null;
  }

  const segCount = transcript?.segments.length ?? 0;
  const sourceLabel =
    transcript?.source === 'generated'
      ? 'Auto-created transcript'
      : transcript?.source === 'audio'
        ? 'Audio transcript'
        : 'Video subtitles';

  return (
    <div className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
      <div className="px-3.5 py-2.5 bg-[var(--bg-section)] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="min-w-0 flex-1 flex items-center gap-2 text-left text-xs text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" />
          <span className="font-medium shrink-0">Transcript &amp; Subtitles</span>
          <span className="font-mono text-[11px] text-[var(--text-muted)] truncate tabular-nums">
            {loading
              ? '· Checking...'
              : generating
                ? '· Creating transcript...'
                : transcript
                  ? `· ${segCount} ${segCount === 1 ? 'line' : 'lines'}`
                  : safeUrl
                    ? missingInfo
                      ? '· None found'
                      : '· Video link ready'
                    : '· Add link or audio'}
          </span>
          <span className="ml-auto text-[var(--text-muted)] shrink-0">
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        {transcript && (
          <button
            type="button"
            onClick={() => void copyText(fullPlainText, 'plain')}
            className="h-7 px-2.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedMode === 'plain' ? (
              <>
                <Check className="w-3 h-3 text-[var(--accent-text)]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                Copy text
              </>
            )}
          </button>
        )}
      </div>

      {isOpen && (
        <div className="p-3.5 border-t border-[var(--border-line)] space-y-3">
          {!safeUrl && (
            <div className="space-y-2.5 text-xs text-[var(--text-muted)]">
              <p>
                Paste a YouTube or video URL above to load its subtitles automatically, or upload an audio/video clip to transcribe what was said.
              </p>
              {canEdit && (
                <div>
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*,video/*"
                    onChange={(e) => void handleAudioFileChange(e)}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => audioInputRef.current?.click()}
                    className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {generating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileAudio className="w-3.5 h-3.5" />
                    )}
                    Transcribe audio/video file
                  </button>
                </div>
              )}
            </div>
          )}

          {safeUrl && loading && (
            <div className="flex items-center gap-2 py-4 text-xs text-[var(--text-muted)]">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-text)]" />
              <span>Checking video captions and saved transcripts...</span>
            </div>
          )}

          {error && (
            <div className="px-3 py-2 text-xs border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]">
              {error}
            </div>
          )}

          {safeUrl && !loading && !transcript && (
            <div className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-section)] space-y-2.5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  No existing subtitles found on this video
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {canEdit
                    ? 'Create a verbatim transcript automatically from the video link or upload an audio clip so you can copy exact quotes.'
                    : 'No subtitles were bundled on this video link yet.'}
                </p>
                {canEdit && missingInfo && !missingInfo.canGenerate && (
                  <p className="text-[11px] text-[var(--danger-text)] bg-[var(--danger-bg)] border border-[var(--danger-border)] px-2.5 py-1.5 leading-relaxed">
                    This server does not currently have <span className="font-mono">GEMINI_API_KEY</span> set. Add it in <span className="font-medium">Settings &gt; Secrets</span> (or your hosting environment variables) and restart/redeploy to enable automatic transcript creation.
                  </p>
                )}
              </div>

              {canEdit && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => void handleGenerateTranscript(true)}
                    className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {generating ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Creating transcript...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Create transcript
                      </>
                    )}
                  </button>

                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*,video/*"
                    onChange={(e) => void handleAudioFileChange(e)}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => audioInputRef.current?.click()}
                    className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileAudio className="w-3.5 h-3.5" />
                    Transcribe audio clip
                  </button>

                  <button
                    type="button"
                    disabled={loading || generating}
                    onClick={() => void loadTranscript(safeUrl, true)}
                    className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Recheck captions
                  </button>
                </div>
              )}
            </div>
          )}

          {transcript && (
            <div className="space-y-2.5">
              {/* Metadata + Copy & Search Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {sourceLabel} · {transcript.language} · {segCount} segments
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void copyText(fullPlainText, 'plain')}
                    className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedMode === 'plain' ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--accent-text)]" />
                        Copied words
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy all words
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyText(fullTimedText, 'timed')}
                    className="h-7 px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedMode === 'timed' ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--accent-text)]" />
                        Copied w/ time
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy w/ timestamps
                      </>
                    )}
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      disabled={generating}
                      onClick={() => void handleGenerateTranscript(true)}
                      title="Regenerate verbatim transcript"
                      className="h-7 px-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {generating ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3 h-3" />
                      )}
                      Regenerate
                    </button>
                  )}
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search exact words in transcript..."
                  className="w-full h-8 pl-8 pr-3 text-xs bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div
                className={`border border-[var(--border-line)] divide-y divide-[var(--border-line)] overflow-y-auto select-text ${
                  compact ? 'max-h-64' : 'max-h-80'
                }`}
              >
                {filteredSegments.length === 0 ? (
                  <p className="px-3 py-4 text-xs text-[var(--text-muted)] text-center">
                    No matching lines in transcript.
                  </p>
                ) : (
                  filteredSegments.map(({ seg, idx }) => {
                    const sec = seg.startSeconds ?? parseTimestampToSeconds(seg.time);
                    const exactQuote = seg.speaker ? `${seg.speaker}: ${seg.text}` : seg.text;
                    return (
                      <div
                        key={`${idx}-${seg.time}`}
                        className="px-3 py-2 flex items-start justify-between gap-2.5 hover:bg-[var(--bg-hover)]/45 transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          {onJumpToTime && sec !== null ? (
                            <button
                              type="button"
                              onClick={() => onJumpToTime(sec)}
                              title={`Jump to ${seg.time}`}
                              className="shrink-0 font-mono text-[11px] text-[var(--accent-text)] hover:underline tabular-nums pt-0.5 cursor-pointer"
                            >
                              {seg.time}
                            </button>
                          ) : (
                            <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)] tabular-nums pt-0.5">
                              {seg.time}
                            </span>
                          )}
                          <p className="text-xs text-[var(--text-primary)] leading-relaxed break-words min-w-0">
                            {seg.speaker && (
                              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] mr-1.5">
                                {seg.speaker}:
                              </span>
                            )}
                            {seg.text}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {onInsertTranscriptQuote && (
                            <button
                              type="button"
                              onClick={() => {
                                onInsertTranscriptQuote(seg.time, exactQuote);
                                setInsertedIdx(idx);
                                window.setTimeout(() => {
                                  setInsertedIdx((curr) => (curr === idx ? null : curr));
                                }, 1500);
                              }}
                              title="Use timestamp & quote in clip note"
                              className="px-1.5 py-0.5 font-mono text-[10px] border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            >
                              {insertedIdx === idx ? (
                                <>
                                  <Check className="w-2.5 h-2.5" />
                                  Added
                                </>
                              ) : (
                                <>
                                  <Plus className="w-2.5 h-2.5" />
                                  Use
                                </>
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void copyText(exactQuote, idx)}
                            title="Copy exact quote"
                            aria-label={`Copy quote at ${seg.time}`}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                          >
                            {copiedMode === idx ? (
                              <Check className="w-3 h-3 text-[var(--accent-text)]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
