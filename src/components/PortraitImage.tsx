import { useCallback, useEffect, useRef, useState } from 'react';
import { getInitials, getSafeImageSrc } from '../lib/validation';

interface PortraitImageProps {
  src: string;
  name: string;
  altText?: string;
  className?: string;
  aspectClass?: string;
  compact?: boolean;
  fallbackSrc?: string;
  eager?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
}

type LoadStage = 'direct' | 'proxy' | 'failed';

function getSafeProxyPath(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/api/')) return null;
  return trimmed;
}

function getInitialStage(safeSrc: string | null, safeFallback: string | null): LoadStage {
  if (!safeSrc) return safeFallback ? 'proxy' : 'failed';
  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    safeSrc.toLowerCase().startsWith('http://') &&
    safeFallback
  ) {
    return 'proxy';
  }
  return 'direct';
}

export function PortraitImage({
  src,
  name,
  altText,
  className = '',
  aspectClass = 'aspect-square',
  compact = false,
  fallbackSrc,
  eager = false,
  fetchPriority,
}: PortraitImageProps) {
  const safeSrc = getSafeImageSrc(src);
  const safeFallback = getSafeProxyPath(fallbackSrc);
  const imgRef = useRef<HTMLImageElement>(null);
  const retryTimerRef = useRef<number | null>(null);
  const stageRef = useRef<LoadStage>(getInitialStage(safeSrc, safeFallback));
  const directRetriesRef = useRef(0);
  const proxyRetriesRef = useRef(0);

  const [stage, setStage] = useState<LoadStage>(() => getInitialStage(safeSrc, safeFallback));
  const [attemptKey, setAttemptKey] = useState(0);

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearRetryTimer();
    directRetriesRef.current = 0;
    proxyRetriesRef.current = 0;
    const initial = getInitialStage(safeSrc, safeFallback);
    stageRef.current = initial;
    setStage(initial);
    setAttemptKey(0);
    return clearRetryTimer;
  }, [safeSrc, safeFallback, clearRetryTimer]);

  const handleLoadFailure = useCallback(() => {
    clearRetryTimer();
    const current = stageRef.current;

    if (current === 'direct') {
      if (safeFallback) {
        stageRef.current = 'proxy';
        setStage('proxy');
        setAttemptKey(0);
        return;
      }
      if (directRetriesRef.current < 1) {
        directRetriesRef.current += 1;
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          setAttemptKey((k) => k + 1);
        }, 900);
        return;
      }
      stageRef.current = 'failed';
      setStage('failed');
      return;
    }

    if (current === 'proxy') {
      if (proxyRetriesRef.current < 1) {
        proxyRetriesRef.current += 1;
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          setAttemptKey((k) => k + 1);
        }, 1200);
        return;
      }
      stageRef.current = 'failed';
      setStage('failed');
    }
  }, [safeFallback, clearRetryTimer]);

  const activeSrc = stage === 'direct' ? safeSrc : stage === 'proxy' ? safeFallback : null;

  // Catch images that silently finished failing before React attached onError
  useEffect(() => {
    const img = imgRef.current;
    if (img && activeSrc && img.complete && img.naturalWidth === 0) {
      handleLoadFailure();
    }
  }, [activeSrc, attemptKey, handleLoadFailure]);

  if (!activeSrc || stage === 'failed') {
    return (
      <div
        className={`relative ${aspectClass} w-full bg-[var(--bg-bar)] overflow-hidden flex items-center justify-center ${className}`}
        aria-label={name}
      >
        {!compact && (
          <div
            aria-hidden="true"
            className="absolute inset-0 monogram-grid opacity-55"
          />
        )}
        <span
          className={`relative font-serif font-medium tracking-tight text-[var(--text-secondary)] group-hover:text-[var(--accent-text)] group-hover:scale-105 transition-[transform,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] select-none ${
            compact ? 'text-xs font-mono tracking-normal' : 'text-3xl sm:text-4xl'
          }`}
        >
          {getInitials(name)}
        </span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} w-full bg-[var(--bg-muted)] overflow-hidden ${className}`}>
      <img
        key={`${stage}:${attemptKey}:${activeSrc}`}
        ref={imgRef}
        src={activeSrc}
        alt={altText || name}
        width={compact ? 96 : 640}
        height={compact ? 96 : 640}
        referrerPolicy="no-referrer"
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={fetchPriority}
        decoding="async"
        onError={handleLoadFailure}
        className="w-full h-full object-cover object-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
      />
    </div>
  );
}
