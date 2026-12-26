import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Lock,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import type { CarouselSlideMeta } from '../../lib/carouselStore';
import {
  computeTrimmedDuration,
  decodeAudioBufferForBlob,
  exportDeckVoiceoverWav,
  exportTrimmedVoiceoverWav,
  formatAudioTime,
  formatAudioTimerShort,
  scheduleVoiceoverSlice,
  startVoiceoverRecorder,
  type ActiveVoiceoverRecorder,
  type EphemeralVoiceoverAsset,
} from '../../lib/carouselAudio';

interface VoiceoverInspectorTabProps {
  slide: CarouselSlideMeta;
  slideIndex: number;
  allSlides: CarouselSlideMeta[];
  voiceover: EphemeralVoiceoverAsset | undefined;
  voiceoverMap: Map<string, EphemeralVoiceoverAsset>;
  syncDeckToAudio: boolean;
  onToggleSyncDeckToAudio: (value: boolean) => void;
  onUpdateSlide: (patch: Partial<CarouselSlideMeta>) => void;
  onSaveVoiceover: (slideId: string, asset: EphemeralVoiceoverAsset) => void;
  onUpdateVoiceover: (slideId: string, patch: Partial<EphemeralVoiceoverAsset>) => void;
  onDeleteVoiceover: (slideId: string) => void;
  deckFilenameBase: string;
}

export const VoiceoverInspectorTab: React.FC<VoiceoverInspectorTabProps> = ({
  slide,
  slideIndex,
  allSlides,
  voiceover,
  voiceoverMap,
  syncDeckToAudio,
  onToggleSyncDeckToAudio,
  onUpdateSlide,
  onSaveVoiceover,
  onUpdateVoiceover,
  onDeleteVoiceover,
  deckFilenameBase,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordLevel, setRecordLevel] = useState(0);
  const [recordElapsed, setRecordElapsed] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [isExportingWav, setIsExportingWav] = useState(false);
  const recorderRef = useRef<ActiveVoiceoverRecorder | null>(null);
  const previewCtxRef = useRef<AudioContext | null>(null);
  const previewSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopPreview = () => {
    try {
      previewSourceRef.current?.stop();
    } catch {
      // Ignore already stopped
    }
    previewSourceRef.current = null;
    if (previewCtxRef.current) {
      previewCtxRef.current.close().catch(() => {});
      previewCtxRef.current = null;
    }
    setIsPlayingPreview(false);
  };

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      recorderRef.current = null;
      stopPreview();
    };
  }, [slide.id]);

  const handleStartRecording = async () => {
    setErrorMsg('');
    stopPreview();
    try {
      const rec = await startVoiceoverRecorder(slide.id, {
        onLevel: (lvl) => setRecordLevel(lvl),
        onElapsed: (sec) => setRecordElapsed(sec),
      });
      recorderRef.current = rec;
      setRecordElapsed(0);
      setIsRecording(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to start microphone recording.',
      );
      setIsRecording(false);
    }
  };

  const handleStopRecording = async () => {
    const rec = recorderRef.current;
    if (!rec) return;
    recorderRef.current = null;
    setIsRecording(false);
    setRecordLevel(0);
    try {
      const asset = await rec.stop();
      onSaveVoiceover(slide.id, asset);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Recording could not be saved.');
    }
  };

  const handleTogglePreview = async () => {
    if (!voiceover) return;
    if (isPlayingPreview) {
      stopPreview();
      return;
    }
    setErrorMsg('');
    const decoded = await decodeAudioBufferForBlob(voiceover.blob);
    if (!decoded) {
      setErrorMsg('Could not decode audio preview in this browser.');
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    previewCtxRef.current = ctx;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const { source } = scheduleVoiceoverSlice(
      ctx,
      ctx.destination,
      decoded.buffer,
      voiceover,
      ctx.currentTime + 0.02,
    );
    previewSourceRef.current = source;
    setIsPlayingPreview(true);
    source.onended = () => {
      if (previewSourceRef.current === source) {
        stopPreview();
      }
    };
  };

  const handleDownloadSlideWav = async () => {
    if (!voiceover) return;
    setIsExportingWav(true);
    try {
      await exportTrimmedVoiceoverWav(
        voiceover,
        `${deckFilenameBase}-slide-${String(slideIndex + 1).padStart(2, '0')}-voice`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not export WAV.');
    } finally {
      setIsExportingWav(false);
    }
  };

  const handleDownloadDeckWav = async () => {
    setIsExportingWav(true);
    try {
      const ids = allSlides.map((s) => s.id);
      const durations = allSlides.map((s) => {
        const vo = voiceoverMap.get(s.id);
        if ((syncDeckToAudio || s.syncHoldToAudio) && vo) {
          return Math.max(1.5, computeTrimmedDuration(vo) + 0.25);
        }
        return Math.max(1.5, s.staticDurationSec || 3.5);
      });
      const ok = await exportDeckVoiceoverWav(ids, voiceoverMap, durations, deckFilenameBase);
      if (!ok) {
        setErrorMsg('Record at least one slide voiceover before downloading the deck track.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not mix deck audio.');
    } finally {
      setIsExportingWav(false);
    }
  };

  const trimmedSec = voiceover ? computeTrimmedDuration(voiceover) : 0;
  const totalRecordedSlides = allSlides.filter((s) => voiceoverMap.has(s.id)).length;

  return (
    <div className="space-y-4">
      {/* Privacy note */}
      <div className="flex items-start gap-2 border border-[var(--border-line)] bg-[var(--bg-section)] px-3 py-2">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" />
        <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
          Recorded voiceovers stay strictly in <strong>browser memory</strong> during this session. They are never saved to the database or uploaded unless you export a video or WAV file.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-[11px] text-[var(--danger-text)]"
        >
          {errorMsg}
        </div>
      )}

      {/* Recorder control bar */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-text)]">
              Slide {String(slideIndex + 1).padStart(2, '0')} Voiceover
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              {isRecording
                ? `Recording ${formatAudioTimerShort(recordElapsed)}`
                : voiceover
                  ? `Ready · ${formatAudioTime(trimmedSec)} trimmed (${formatAudioTime(voiceover.durationSec)} raw)`
                  : 'No voiceover recorded yet'}
            </div>
          </div>
          {!isRecording ? (
            <button
              type="button"
              onClick={handleStartRecording}
              className="inline-flex items-center gap-1.5 border border-[var(--accent)] bg-[var(--accent)] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-fg)] transition-opacity hover:opacity-90"
            >
              {voiceover ? <RotateCcw className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {voiceover ? 'Re-record' : 'Record'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--text-primary)] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--bg-surface)]"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop
            </button>
          )}
        </div>

        {/* Live level meter while recording */}
        {isRecording && (
          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
              <span>Live Input Level</span>
              <span>{Math.round(recordLevel * 100)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden border border-[var(--border-line)] bg-[var(--bg-input)]">
              <div
                className="h-full bg-[var(--accent)] transition-[width] duration-75"
                style={{ width: `${Math.max(4, Math.min(100, recordLevel * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* Waveform & Trim Controls */}
        {voiceover && !isRecording && (
          <div className="space-y-3 border-t border-[var(--border-line)] pt-3">
            {/* Waveform display with trim region */}
            <div className="relative flex h-12 items-end gap-[2px] border border-[var(--border-line)] bg-[var(--bg-section)] px-1.5 py-1.5">
              {voiceover.waveformPeaks.map((peak, idx) => {
                const posSec =
                  (idx / Math.max(1, voiceover.waveformPeaks.length)) * voiceover.durationSec;
                const inRange = posSec >= voiceover.trimStartSec && posSec <= voiceover.trimEndSec;
                return (
                  <div
                    key={idx}
                    className={`flex-1 transition-colors ${
                      inRange ? 'bg-[var(--accent)]' : 'bg-[var(--border-line)] opacity-50'
                    }`}
                    style={{ height: `${Math.max(12, Math.round(peak * 100))}%` }}
                  />
                );
              })}
            </div>

            {/* Playback + WAV + Delete actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePreview}
                className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-primary)] hover:bg-[var(--bg-section)]"
              >
                {isPlayingPreview ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {isPlayingPreview ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                disabled={isExportingWav}
                onClick={handleDownloadSlideWav}
                className="inline-flex items-center gap-1.5 border border-[var(--border-line)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-secondary)] hover:border-[var(--border-strong)] disabled:opacity-50"
              >
                <Download className="h-3 w-3" />
                Save WAV
              </button>
              <button
                type="button"
                onClick={() => {
                  stopPreview();
                  onDeleteVoiceover(slide.id);
                }}
                className="ml-auto inline-flex items-center gap-1 border border-[var(--border-line)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--danger-text)] hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)]"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            </div>

            {/* Trim Start / End */}
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <div className="flex justify-between font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  <span>Trim Start</span>
                  <span>{formatAudioTime(voiceover.trimStartSec)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, voiceover.trimEndSec - 0.15)}
                  step={0.05}
                  value={voiceover.trimStartSec}
                  onChange={(e) =>
                    onUpdateVoiceover(slide.id, { trimStartSec: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  <span>Trim End</span>
                  <span>{formatAudioTime(voiceover.trimEndSec)}</span>
                </div>
                <input
                  type="range"
                  min={Math.min(voiceover.durationSec, voiceover.trimStartSec + 0.15)}
                  max={voiceover.durationSec}
                  step={0.05}
                  value={voiceover.trimEndSec}
                  onChange={(e) =>
                    onUpdateVoiceover(slide.id, { trimEndSec: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </label>
            </div>

            {/* Fade In / Out */}
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <div className="flex justify-between font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  <span>Fade In</span>
                  <span>{voiceover.fadeInSec.toFixed(2)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={voiceover.fadeInSec}
                  onChange={(e) =>
                    onUpdateVoiceover(slide.id, { fadeInSec: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  <span>Fade Out</span>
                  <span>{voiceover.fadeOutSec.toFixed(2)}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={voiceover.fadeOutSec}
                  onChange={(e) =>
                    onUpdateVoiceover(slide.id, { fadeOutSec: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Sync hold durations */}
      <div className="space-y-2 border border-[var(--border-line)] bg-[var(--bg-section)] p-3">
        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
          Playback &amp; Export Timing
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-2 text-[11px] text-[var(--text-primary)]">
          <span>Sync this slide hold to voiceover</span>
          <input
            type="checkbox"
            checked={Boolean(slide.syncHoldToAudio)}
            onChange={(e) => onUpdateSlide({ syncHoldToAudio: e.target.checked })}
            className="accent-[var(--accent)]"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-2 text-[11px] text-[var(--text-primary)]">
          <span>Sync entire deck to audio lengths</span>
          <input
            type="checkbox"
            checked={syncDeckToAudio}
            onChange={(e) => onToggleSyncDeckToAudio(e.target.checked)}
            className="accent-[var(--accent)]"
          />
        </label>
        {totalRecordedSlides > 0 && (
          <button
            type="button"
            disabled={isExportingWav}
            onClick={handleDownloadDeckWav}
            className="mt-1 inline-flex w-full items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-primary)] hover:bg-[var(--bg-bar)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download Full Deck Audio ({totalRecordedSlides}/{allSlides.length} slides)
          </button>
        )}
      </div>

      {/* Optional Reader Cue (strictly excluded from exports) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="studio-reader-cue"
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)]"
          >
            Reader Cue
          </label>
          <span className="font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Preview only · Excluded from exports
          </span>
        </div>
        <textarea
          id="studio-reader-cue"
          rows={4}
          value={slide.readerCue ?? ''}
          onChange={(e) => onUpdateSlide({ readerCue: e.target.value })}
          placeholder="Optional presenter script or pacing note to read while recording..."
          className="w-full resize-y border border-[var(--border-line)] bg-[var(--bg-input)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
        />
      </div>
    </div>
  );
};
