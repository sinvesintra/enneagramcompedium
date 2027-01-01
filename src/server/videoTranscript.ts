import { GoogleGenAI } from '@google/genai';
import {
  extractYouTubeId,
  formatSecondsToTimestamp,
  getSafeHref,
  parseTimestampToSeconds,
  stripControlChars,
} from '../lib/validation.js';
import type { VideoTranscriptSegment } from '../types/enneagram.js';

function resolveGeminiApiKey(): string {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    process.env.GOOGLE_GENAI_API_KEY,
    process.env.GEMINI_KEY,
  ];
  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const cleaned = raw.trim().replace(/^['"]|['"]$/g, '').trim();
    if (!cleaned || /^MY_GEMINI_API_KEY$/i.test(cleaned) || /^CHANGE_ME/i.test(cleaned)) {
      continue;
    }
    return cleaned;
  }
  return '';
}

let cachedKey = '';
let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) return null;
  if (cachedAi && cachedKey === apiKey) return cachedAi;
  cachedKey = apiKey;
  cachedAi = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  cachedAudioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  return cachedAi;
}

function getAudioGeminiClient(): GoogleGenAI | null {
  if (!getGeminiClient()) return null;
  return cachedAudioAi;
}

export function isTranscriptGenerationAvailable(): boolean {
  return Boolean(resolveGeminiApiKey());
}

function rethrowClassifiedGeminiError(error: unknown): never {
  if (error instanceof Error) {
    if (
      error.message === 'TRANSCRIPT_AI_UNAVAILABLE' ||
      error.message === 'TRANSCRIPT_API_KEY_INVALID' ||
      error.message === 'TRANSCRIPT_PERMISSION_DENIED' ||
      error.message === 'TRANSCRIPT_QUOTA_EXCEEDED' ||
      error.message === 'INVALID_VIDEO_URL' ||
      error.message === 'NO_SPEECH_DETECTED' ||
      error.message === 'TRANSCRIPT_EMPTY_RESPONSE' ||
      error.message === 'TRANSCRIPT_PARSE_FAILED'
    ) {
      throw error;
    }
    const status = (error as { status?: unknown }).status;
    const text = `${error.name} ${error.message}`.toUpperCase();
    if (text.includes('API_KEY_INVALID') || text.includes('API KEY NOT VALID')) {
      throw new Error('TRANSCRIPT_API_KEY_INVALID');
    }
    if (
      status === 403 ||
      text.includes('PERMISSIONDENIEDERROR') ||
      text.includes('PERMISSION_DENIED') ||
      text.includes('PERMISSION DENIED') ||
      text.includes('DOES NOT HAVE PERMISSION')
    ) {
      throw new Error('TRANSCRIPT_PERMISSION_DENIED');
    }
    if (status === 429 || text.includes('RESOURCE_EXHAUSTED') || text.includes('429') || text.includes('QUOTA')) {
      throw new Error('TRANSCRIPT_QUOTA_EXCEEDED');
    }
  }
  throw error;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function cleanSegmentText(raw: string): string {
  return stripControlChars(decodeHtmlEntities(raw))
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeTranscriptSegments(
  rawSegments: Array<{ time?: string; startSeconds?: number | null; speaker?: string; text: string }>,
): VideoTranscriptSegment[] {
  const result: VideoTranscriptSegment[] = [];
  for (const item of rawSegments) {
    const text = cleanSegmentText(item.text || '');
    if (!text) continue;
    const rawTime = (item.time ?? '').trim();
    const parsedSeconds =
      typeof item.startSeconds === 'number' && Number.isFinite(item.startSeconds) && item.startSeconds >= 0
        ? Math.floor(item.startSeconds)
        : parseTimestampToSeconds(rawTime);
    const time =
      rawTime && parsedSeconds !== null
        ? formatSecondsToTimestamp(parsedSeconds)
        : parsedSeconds !== null
          ? formatSecondsToTimestamp(parsedSeconds)
          : rawTime || '00:00';
    const speaker = item.speaker ? stripControlChars(item.speaker).trim().slice(0, 60) : undefined;
    result.push({
      time,
      startSeconds: parsedSeconds,
      ...(speaker ? { speaker } : {}),
      text,
    });
    if (result.length >= 1500) break;
  }
  return result;
}

export function buildFullTranscriptText(segments: VideoTranscriptSegment[]): string {
  return segments
    .map((seg) => (seg.speaker ? `${seg.speaker}: ${seg.text}` : seg.text))
    .join('\n')
    .trim();
}

export async function fetchYouTubeVideoTitle(youtubeId: string): Promise<string> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${youtubeId}`)}&format=json`;
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return '';
    const data = (await res.json()) as { title?: unknown };
    return typeof data.title === 'string' ? stripControlChars(data.title).trim().slice(0, 160) : '';
  } catch {
    return '';
  }
}

interface CaptionTrackCandidate {
  baseUrl?: string;
  languageCode?: string;
  kind?: string;
}

function pickPreferredCaptionTrack(tracks: CaptionTrackCandidate[]): CaptionTrackCandidate | null {
  if (!Array.isArray(tracks) || tracks.length === 0) return null;
  const englishManual = tracks.find(
    (t) => t.baseUrl && /^en(-|$)/i.test(t.languageCode ?? '') && t.kind !== 'asr',
  );
  if (englishManual) return englishManual;
  const englishAny = tracks.find((t) => t.baseUrl && /^en(-|$)/i.test(t.languageCode ?? ''));
  if (englishAny) return englishAny;
  return tracks.find((t) => Boolean(t.baseUrl)) ?? null;
}

function parseJson3Captions(rawJson: string): VideoTranscriptSegment[] {
  try {
    const parsed = JSON.parse(rawJson) as {
      events?: Array<{ tStartMs?: number; segs?: Array<{ utf8?: string }> }>;
    };
    const rawList: Array<{ time: string; startSeconds: number | null; text: string }> = [];
    for (const ev of parsed.events ?? []) {
      const text = (ev.segs ?? []).map((s) => s.utf8 ?? '').join('');
      const cleaned = cleanSegmentText(text);
      if (!cleaned) continue;
      const startSeconds =
        typeof ev.tStartMs === 'number' && Number.isFinite(ev.tStartMs)
          ? Math.max(0, Math.floor(ev.tStartMs / 1000))
          : null;
      rawList.push({
        time: startSeconds !== null ? formatSecondsToTimestamp(startSeconds) : '00:00',
        startSeconds,
        text: cleaned,
      });
    }
    return normalizeTranscriptSegments(rawList);
  } catch {
    return [];
  }
}

function parseXmlCaptions(xml: string): VideoTranscriptSegment[] {
  const segments: Array<{ time: string; startSeconds: number | null; text: string }> = [];

  const classicRegex = /<text\b[^>]*start="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/gi;
  let match: RegExpExecArray | null;
  while ((match = classicRegex.exec(xml)) !== null) {
    const startSec = Number.parseFloat(match[1]);
    const text = cleanSegmentText(match[2].replace(/<[^>]+>/g, ' '));
    if (!text) continue;
    const startSeconds = Number.isFinite(startSec) ? Math.max(0, Math.floor(startSec)) : null;
    segments.push({
      time: startSeconds !== null ? formatSecondsToTimestamp(startSeconds) : '00:00',
      startSeconds,
      text,
    });
  }

  if (segments.length === 0) {
    const pRegex = /<p\b[^>]*\bt="(\d+)"[^>]*>([\s\S]*?)<\/p>/gi;
    while ((match = pRegex.exec(xml)) !== null) {
      const startMs = Number.parseInt(match[1], 10);
      const inner = match[2].replace(/<[^>]+>/g, ' ');
      const text = cleanSegmentText(inner);
      if (!text) continue;
      const startSeconds = Number.isFinite(startMs) ? Math.max(0, Math.floor(startMs / 1000)) : null;
      segments.push({
        time: startSeconds !== null ? formatSecondsToTimestamp(startSeconds) : '00:00',
        startSeconds,
        text,
      });
    }
  }

  return normalizeTranscriptSegments(segments);
}

function parseVttOrSrtCaptions(raw: string): VideoTranscriptSegment[] {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');
  const results: Array<{ time: string; startSeconds: number | null; text: string }> = [];
  let currentTime: string | null = null;
  let currentSeconds: number | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (buffer.length > 0) {
      const text = cleanSegmentText(buffer.join(' ').replace(/<[^>]+>/g, ' '));
      if (text) {
        results.push({
          time: currentTime ?? '00:00',
          startSeconds: currentSeconds,
          text,
        });
      }
      buffer = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const tsMatch = trimmed.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,]\d{1,3})?\s*-->/);
    if (tsMatch) {
      flush();
      const hrs = tsMatch[1] ? Number.parseInt(tsMatch[1], 10) : 0;
      const mins = Number.parseInt(tsMatch[2], 10);
      const secs = Number.parseInt(tsMatch[3], 10);
      currentSeconds = hrs * 3600 + mins * 60 + secs;
      currentTime = formatSecondsToTimestamp(currentSeconds);
      continue;
    }
    if (!trimmed) {
      flush();
      continue;
    }
    if (
      trimmed === 'WEBVTT' ||
      /^\d+$/.test(trimmed) ||
      trimmed.startsWith('NOTE') ||
      trimmed.startsWith('Kind:') ||
      trimmed.startsWith('Language:')
    ) {
      continue;
    }
    buffer.push(trimmed);
  }
  flush();
  return normalizeTranscriptSegments(results);
}

function extractCaptionTracksFromHtml(html: string): CaptionTrackCandidate[] {
  const marker = '"captionTracks":';
  const markerIdx = html.indexOf(marker);
  if (markerIdx < 0) return [];
  const startBracket = html.indexOf('[', markerIdx + marker.length);
  if (startBracket < 0) return [];

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = startBracket; i < html.length && i < startBracket + 200_000; i += 1) {
    const ch = html[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '[') depth += 1;
    else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        try {
          const parsed = JSON.parse(html.slice(startBracket, i + 1));
          return Array.isArray(parsed) ? (parsed as CaptionTrackCandidate[]) : [];
        } catch {
          return [];
        }
      }
    }
  }
  return [];
}

async function fetchCaptionTrackBody(
  baseUrl: string,
  userAgent?: string,
): Promise<VideoTranscriptSegment[]> {
  const headers: Record<string, string> = userAgent ? { 'User-Agent': userAgent } : {};
  const urlsToTry = [baseUrl];
  if (!/[?&]fmt=/i.test(baseUrl)) {
    const sep = baseUrl.includes('?') ? '&' : '?';
    urlsToTry.push(`${baseUrl}${sep}fmt=json3`);
  }
  for (const url of urlsToTry) {
    try {
      const capRes = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(7000),
      });
      if (!capRes.ok) continue;
      const body = await capRes.text();
      if (!body.trim()) continue;
      const segments = body.trim().startsWith('{')
        ? parseJson3Captions(body)
        : parseXmlCaptions(body);
      if (segments.length > 0) return segments;
    } catch {
      // Try next URL variant
    }
  }
  return [];
}

async function fetchInnerTubeCaptions(youtubeId: string): Promise<{
  title: string;
  language: string;
  segments: VideoTranscriptSegment[];
} | null> {
  const androidUa = 'com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip';
  try {
    const playerRes = await fetch(
      'https://www.youtube.com/youtubei/v1/player?prettyPrint=false',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': androidUa,
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'ANDROID',
              clientVersion: '20.10.38',
              hl: 'en',
              gl: 'US',
            },
          },
          videoId: youtubeId,
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!playerRes.ok) return null;
    const data = (await playerRes.json()) as {
      videoDetails?: { title?: string };
      captions?: {
        playerCaptionsTracklistRenderer?: {
          captionTracks?: CaptionTrackCandidate[];
        };
      };
    };
    const tracks = data.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    const chosen = pickPreferredCaptionTrack(tracks);
    if (!chosen?.baseUrl) return null;
    const segments = await fetchCaptionTrackBody(chosen.baseUrl, androidUa);
    if (segments.length === 0) return null;
    const rawTitle = typeof data.videoDetails?.title === 'string' ? data.videoDetails.title : '';
    return {
      title: stripControlChars(rawTitle).trim().slice(0, 160),
      language: chosen.languageCode || 'en',
      segments,
    };
  } catch {
    return null;
  }
}

export async function tryFetchExistingCaptions(videoUrl: string): Promise<{
  title: string;
  language: string;
  segments: VideoTranscriptSegment[];
} | null> {
  const safeUrl = getSafeHref(videoUrl);
  if (!safeUrl) return null;

  const youtubeId = extractYouTubeId(safeUrl);
  if (!youtubeId) {
    if (/\.(vtt|srt)(\?|$)/i.test(safeUrl)) {
      try {
        const res = await fetch(safeUrl, { signal: AbortSignal.timeout(7000) });
        if (res.ok) {
          const text = await res.text();
          const segments = parseVttOrSrtCaptions(text);
          if (segments.length > 0) {
            return { title: '', language: 'en', segments };
          }
        }
      } catch {
        return null;
      }
    }
    return null;
  }

  const titlePromise = fetchYouTubeVideoTitle(youtubeId);

  const innerTubeResult = await fetchInnerTubeCaptions(youtubeId);
  if (innerTubeResult) {
    return {
      title: innerTubeResult.title || (await titlePromise),
      language: innerTubeResult.language,
      segments: innerTubeResult.segments,
    };
  }

  let tracks: CaptionTrackCandidate[] = [];
  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${youtubeId}&hl=en`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (watchRes.ok) {
      const html = await watchRes.text();
      tracks = extractCaptionTracksFromHtml(html);
    }
  } catch {
    // Continue to timedtext fallback
  }

  const chosen = pickPreferredCaptionTrack(tracks);
  if (chosen?.baseUrl) {
    const segments = await fetchCaptionTrackBody(chosen.baseUrl);
    if (segments.length > 0) {
      return {
        title: await titlePromise,
        language: chosen.languageCode || 'en',
        segments,
      };
    }
  }

  for (const lang of ['en', 'en-US']) {
    try {
      const timedRes = await fetch(
        `https://www.youtube.com/api/timedtext?v=${youtubeId}&lang=${lang}&fmt=json3`,
        { signal: AbortSignal.timeout(5000) },
      );
      if (timedRes.ok) {
        const body = await timedRes.text();
        if (body.trim()) {
          const segments = body.trim().startsWith('{')
            ? parseJson3Captions(body)
            : parseXmlCaptions(body);
          if (segments.length > 0) {
            return {
              title: await titlePromise,
              language: lang,
              segments,
            };
          }
        }
      }
    } catch {
      // Ignore fallback error
    }
  }

  return null;
}

export async function generateTranscriptForVideoUrl(videoUrl: string): Promise<{
  title: string;
  language: string;
  segments: VideoTranscriptSegment[];
}> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('TRANSCRIPT_AI_UNAVAILABLE');
  }
  const safeUrl = getSafeHref(videoUrl);
  if (!safeUrl) {
    throw new Error('INVALID_VIDEO_URL');
  }

  const youtubeId = extractYouTubeId(safeUrl);
  const canonicalVideoUrl = youtubeId
    ? `https://www.youtube.com/watch?v=${youtubeId}`
    : safeUrl;
  const knownTitle = youtubeId ? await fetchYouTubeVideoTitle(youtubeId) : '';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        { type: 'video', uri: canonicalVideoUrl },
        {
          type: 'text',
          text:
            'Provide a verbatim, word-for-word transcript of all spoken dialogue in this video so the user can copy-paste exactly what was said. ' +
            'Break it into natural sentence or utterance segments with accurate [mm:ss] timestamps. ' +
            'Do not summarize, paraphrase, or skip spoken words. Include speaker name/label only when multiple speakers talk.',
        },
      ],
      system_instruction:
        'You are an exact verbatim speech transcriber. Output clean JSON matching the requested schema with exact spoken words and accurate timestamps.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            language: { type: 'string' },
            segments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  time: { type: 'string', description: 'Timestamp like 00:15 or 1:04:22' },
                  speaker: { type: 'string', description: 'Optional speaker label if distinct speakers' },
                  text: { type: 'string', description: 'Exact verbatim spoken text' },
                },
                required: ['time', 'text'],
              },
            },
          },
          required: ['segments'],
        },
      },
      store: false,
    });

    const rawText = (interaction.output_text ?? '').trim();
    if (!rawText) {
      throw new Error('TRANSCRIPT_EMPTY_RESPONSE');
    }

    let parsed: {
      language?: string;
      segments?: Array<{ time?: string; speaker?: string; text?: string }>;
    };
    try {
      parsed = JSON.parse(rawText) as typeof parsed;
    } catch {
      throw new Error('TRANSCRIPT_PARSE_FAILED');
    }

    const normalized = normalizeTranscriptSegments(
      (parsed.segments ?? []).map((seg) => ({
        time: seg.time,
        speaker: seg.speaker,
        text: seg.text ?? '',
      })),
    );
    if (normalized.length === 0) {
      throw new Error('NO_SPEECH_DETECTED');
    }

    return {
      title: knownTitle,
      language: (parsed.language || 'en').trim().slice(0, 24) || 'en',
      segments: normalized,
    };
  } catch (error) {
    rethrowClassifiedGeminiError(error);
  }
}

export async function transcribeUploadedAudioBase64(
  base64Data: string,
  mimeType: string,
): Promise<{
  language: string;
  segments: VideoTranscriptSegment[];
}> {
  const audioAi = getAudioGeminiClient();
  if (!audioAi) {
    throw new Error('TRANSCRIPT_AI_UNAVAILABLE');
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: base64Data,
          mime_type: mimeType,
        },
        {
          type: 'text',
          text: 'Transcribe the exact spoken words verbatim. If natural breaks exist, format each line cleanly as "[mm:ss] exact spoken text".',
        },
      ],
      store: false,
    });

    const rawText = (interaction.output_text ?? '').trim();
    if (!rawText) {
      throw new Error('NO_SPEECH_DETECTED');
    }

    const lines = rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const parsedLines = lines.map((line) => {
      const match = line.match(/^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*[-–—:]?\s*(.+)$/);
      if (match) {
        return { time: match[1], text: match[2] };
      }
      return { time: '00:00', text: line };
    });

    const segments = normalizeTranscriptSegments(parsedLines);
    if (segments.length === 0) {
      throw new Error('NO_SPEECH_DETECTED');
    }

    return {
      language: 'en',
      segments,
    };
  } catch (error) {
    rethrowClassifiedGeminiError(error);
  }
}
