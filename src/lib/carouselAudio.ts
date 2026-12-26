export interface EphemeralVoiceoverAsset {
  slideId: string;
  blob: Blob;
  objectUrl: string;
  mimeType: string;
  durationSec: number;
  trimStartSec: number;
  trimEndSec: number;
  fadeInSec: number;
  fadeOutSec: number;
  waveformPeaks: number[];
  createdAt: number;
}

export interface AudioMuxSupportInfo {
  supported: boolean;
  reason?: string;
}

export function formatAudioTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatAudioTimerShort(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeTrimmedDuration(asset: EphemeralVoiceoverAsset): number {
  const start = Math.max(0, Math.min(asset.durationSec, asset.trimStartSec));
  const end = Math.max(start + 0.1, Math.min(asset.durationSec, asset.trimEndSec));
  return Math.max(0.1, Math.round((end - start) * 100) / 100);
}

export function computeEffectiveSlideDurationSec(
  staticDurationSec: number,
  voiceover: EphemeralVoiceoverAsset | undefined,
  syncToAudio: boolean,
): number {
  if (syncToAudio && voiceover) {
    return Math.max(1.5, Math.min(180, computeTrimmedDuration(voiceover) + 0.25));
  }
  return Math.max(1.5, staticDurationSec);
}

export function revokeVoiceoverAsset(asset: EphemeralVoiceoverAsset | undefined): void {
  if (!asset?.objectUrl) return;
  try {
    URL.revokeObjectURL(asset.objectUrl);
  } catch {
    // Ignore revoke errors
  }
}

export function detectAudioMuxSupport(): AudioMuxSupportInfo {
  if (typeof window === 'undefined') {
    return { supported: false, reason: 'Browser audio APIs unavailable.' };
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return { supported: false, reason: 'Web Audio API is not available in this browser.' };
  }
  if (typeof MediaRecorder === 'undefined') {
    return { supported: false, reason: 'MediaRecorder is not supported in this browser.' };
  }
  return { supported: true };
}

export function pickAudioRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function extractWaveformPeaks(buffer: AudioBuffer, bins = 48): number[] {
  const channel = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channel.length / bins));
  const peaks: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < bins; i++) {
    const start = i * blockSize;
    const end = Math.min(channel.length, start + blockSize);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const abs = Math.abs(channel[j]);
      if (abs > peak) peak = abs;
    }
    peaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }
  return peaks.map((p) => Math.max(0.06, Math.min(1, p / maxPeak)));
}

export async function decodeAudioBufferForBlob(
  blob: Blob,
): Promise<{ buffer: AudioBuffer; durationSec: number; peaks: number[] } | null> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  try {
    const arr = await blob.arrayBuffer();
    const buffer = await ctx.decodeAudioData(arr);
    const durationSec = Math.max(0.2, buffer.duration);
    const peaks = extractWaveformPeaks(buffer, 56);
    return { buffer, durationSec, peaks };
  } catch {
    return null;
  } finally {
    ctx.close().catch(() => {});
  }
}

export interface ActiveVoiceoverRecorder {
  stop: () => Promise<EphemeralVoiceoverAsset>;
  cancel: () => void;
}

export async function startVoiceoverRecorder(
  slideId: string,
  callbacks: {
    onLevel: (level01: number) => void;
    onElapsed: (elapsedSec: number) => void;
  },
): Promise<ActiveVoiceoverRecorder> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone recording is not supported in this browser.');
  }
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Audio recording (MediaRecorder) is unavailable in this browser.');
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (/denied|permission/i.test(msg)) {
      throw new Error('Microphone permission was denied. Allow mic access in browser settings and retry.');
    }
    throw new Error(msg || 'Could not access microphone.');
  }

  const mimeType = pickAudioRecorderMimeType();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const meterCtx = AudioCtx ? new AudioCtx() : null;
  const analyser = meterCtx ? meterCtx.createAnalyser() : null;
  if (meterCtx && analyser) {
    analyser.fftSize = 256;
    const src = meterCtx.createMediaStreamSource(stream);
    src.connect(analyser);
  }
  const timeData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

  const startedAt = performance.now();
  let rafId = 0;
  let timerId = 0;
  let stopped = false;

  const cleanup = () => {
    stopped = true;
    cancelAnimationFrame(rafId);
    window.clearInterval(timerId);
    stream.getTracks().forEach((t) => t.stop());
    if (meterCtx) meterCtx.close().catch(() => {});
  };

  const pumpLevel = () => {
    if (stopped) return;
    if (analyser && timeData) {
      analyser.getByteTimeDomainData(timeData);
      let sum = 0;
      for (let i = 0; i < timeData.length; i++) {
        const norm = (timeData[i] - 128) / 128;
        sum += norm * norm;
      }
      const rms = Math.sqrt(sum / timeData.length);
      callbacks.onLevel(Math.min(1, rms * 3.2));
    }
    rafId = requestAnimationFrame(pumpLevel);
  };
  pumpLevel();

  timerId = window.setInterval(() => {
    callbacks.onElapsed((performance.now() - startedAt) / 1000);
  }, 100);

  recorder.start(120);

  return {
    cancel: () => {
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // Ignore
      }
      cleanup();
    },
    stop: () =>
      new Promise<EphemeralVoiceoverAsset>((resolve, reject) => {
        recorder.onerror = () => {
          cleanup();
          reject(new Error('Recording failed unexpectedly. Please try again.'));
        };
        recorder.onstop = async () => {
          const fallbackSec = Math.max(0.25, (performance.now() - startedAt) / 1000);
          cleanup();
          const finalType = mimeType || recorder.mimeType || 'audio/webm';
          const blob = new Blob(chunks, { type: finalType });
          if (blob.size === 0) {
            reject(new Error('No audio was captured. Check your microphone and try again.'));
            return;
          }
          const decoded = await decodeAudioBufferForBlob(blob);
          const durationSec = decoded?.durationSec ?? fallbackSec;
          const peaks =
            decoded?.peaks ?? Array.from({ length: 40 }, () => 0.28);
          const objectUrl = URL.createObjectURL(blob);
          resolve({
            slideId,
            blob,
            objectUrl,
            mimeType: finalType,
            durationSec,
            trimStartSec: 0,
            trimEndSec: durationSec,
            fadeInSec: 0.08,
            fadeOutSec: 0.12,
            waveformPeaks: peaks,
            createdAt: Date.now(),
          });
        };
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch (err) {
          cleanup();
          reject(err instanceof Error ? err : new Error('Failed to stop recording.'));
        }
      }),
  };
}

export function scheduleVoiceoverSlice(
  audioCtx: AudioContext,
  destination: AudioNode,
  buffer: AudioBuffer,
  asset: EphemeralVoiceoverAsset,
  startAtTime: number,
): { source: AudioBufferSourceNode; gain: GainNode; durationSec: number } {
  const startOffset = Math.max(0, Math.min(buffer.duration - 0.05, asset.trimStartSec));
  const endOffset = Math.max(startOffset + 0.05, Math.min(buffer.duration, asset.trimEndSec));
  const durationSec = endOffset - startOffset;

  const source = audioCtx.createBufferSource();
  source.buffer = buffer;

  const gain = audioCtx.createGain();
  const fadeIn = Math.max(0, Math.min(durationSec * 0.45, asset.fadeInSec));
  const fadeOut = Math.max(0, Math.min(durationSec * 0.45, asset.fadeOutSec));

  if (fadeIn > 0.005) {
    gain.gain.setValueAtTime(0.0001, startAtTime);
    gain.gain.linearRampToValueAtTime(1, startAtTime + fadeIn);
  } else {
    gain.gain.setValueAtTime(1, startAtTime);
  }

  if (fadeOut > 0.005) {
    const fadeOutStart = Math.max(startAtTime + fadeIn, startAtTime + durationSec - fadeOut);
    gain.gain.setValueAtTime(1, fadeOutStart);
    gain.gain.linearRampToValueAtTime(0.0001, startAtTime + durationSec);
  }

  source.connect(gain);
  gain.connect(destination);
  source.start(startAtTime, startOffset, durationSec);
  return { source, gain, durationSec };
}

function encodeWavBlob(samples: Float32Array[], sampleRate: number): Blob {
  const numChannels = samples.length;
  const length = samples[0].length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + length * blockAlign);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length * blockAlign, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length * blockAlign, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, samples[ch][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

export async function exportTrimmedVoiceoverWav(
  asset: EphemeralVoiceoverAsset,
  filenameBase: string,
): Promise<void> {
  const decoded = await decodeAudioBufferForBlob(asset.blob);
  if (!decoded) {
    // Direct raw download fallback
    const link = document.createElement('a');
    link.href = asset.objectUrl;
    link.download = `${filenameBase}.webm`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }

  const { buffer } = decoded;
  const sr = buffer.sampleRate;
  const startSample = Math.max(0, Math.floor(asset.trimStartSec * sr));
  const endSample = Math.min(buffer.length, Math.max(startSample + 1, Math.ceil(asset.trimEndSec * sr)));
  const outLen = endSample - startSample;
  const fadeInSamples = Math.min(Math.floor(outLen * 0.45), Math.floor(asset.fadeInSec * sr));
  const fadeOutSamples = Math.min(Math.floor(outLen * 0.45), Math.floor(asset.fadeOutSec * sr));

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch);
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      let gain = 1;
      if (fadeInSamples > 0 && i < fadeInSamples) gain *= i / fadeInSamples;
      if (fadeOutSamples > 0 && i > outLen - fadeOutSamples) {
        gain *= Math.max(0, (outLen - i) / fadeOutSamples);
      }
      out[i] = src[startSample + i] * gain;
    }
    channels.push(out);
  }

  const wavBlob = encodeWavBlob(channels, sr);
  const url = URL.createObjectURL(wavBlob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenameBase}.wav`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function exportDeckVoiceoverWav(
  slideIds: string[],
  voiceoverMap: Map<string, EphemeralVoiceoverAsset>,
  durationsSec: number[],
  filenameBase: string,
): Promise<boolean> {
  const anyAudio = slideIds.some((id) => voiceoverMap.has(id));
  if (!anyAudio) return false;

  const sampleRate = 44100;
  const totalSec = Math.max(1, durationsSec.reduce((sum, d) => sum + d, 0));
  const offline = new OfflineAudioContext(1, Math.ceil(totalSec * sampleRate), sampleRate);

  let cursor = 0;
  for (let i = 0; i < slideIds.length; i++) {
    const asset = voiceoverMap.get(slideIds[i]);
    if (asset) {
      const decoded = await decodeAudioBufferForBlob(asset.blob);
      if (decoded) {
        scheduleVoiceoverSlice(offline as unknown as AudioContext, offline.destination, decoded.buffer, asset, cursor);
      }
    }
    cursor += durationsSec[i] ?? 3.5;
  }

  const rendered = await offline.startRendering();
  const wavBlob = encodeWavBlob([rendered.getChannelData(0)], rendered.sampleRate);
  const url = URL.createObjectURL(wavBlob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenameBase}-voiceover.wav`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return true;
}
