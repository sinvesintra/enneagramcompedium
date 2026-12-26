import type { ReactNode } from 'react';
import { getSafeHref, getSafeImageSrc } from '../lib/validation';
import type { AboutTextAlignment } from '../types/enneagram';

export type ArticleImageTone = 'grayscale' | 'sepia' | 'color';

interface SafeArticleContentProps {
  content: string;
  imageTone?: ArticleImageTone;
  textAlignment?: AboutTextAlignment;
}

const IMAGE_TONE_CLASSES: Record<ArticleImageTone, string> = {
  grayscale: 'grayscale contrast-[1.06]',
  sepia: 'sepia-[0.4] contrast-[1.05] brightness-[0.98]',
  color: '',
};

const STANDALONE_IMAGE_REGEX = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;

const INLINE_TOKEN_REGEX =
  /(!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;

export function renderSafeInline(
  text: string,
  keyPrefix: string,
  imageFilterClass: string,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let tokenIndex = 0;
  INLINE_TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = INLINE_TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const key = `${keyPrefix}-${tokenIndex}`;
    tokenIndex += 1;

    if (match[3] !== undefined) {
      const altText = (match[2] ?? '').trim();
      const safeSrc = getSafeImageSrc(match[3]);
      if (safeSrc) {
        nodes.push(
          <span
            key={key}
            className="inline-block my-2 border border-[var(--border-strong)] bg-[var(--bg-bar)] p-1.5 align-middle"
          >
            <img
              src={safeSrc}
              alt={altText || 'Compendium illustration'}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className={`max-h-72 w-auto object-contain transition-all duration-300 ${imageFilterClass}`}
            />
          </span>,
        );
      } else if (altText) {
        nodes.push(altText);
      }
    } else if (match[4] !== undefined && match[5] !== undefined) {
      const safeUrl = getSafeHref(match[5]);
      if (safeUrl) {
        nodes.push(
          <a
            key={key}
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent-text)] underline underline-offset-4 hover:opacity-80 transition-opacity"
          >
            {match[4]}
          </a>,
        );
      } else {
        nodes.push(match[4]);
      }
    } else if (match[6] !== undefined) {
      nodes.push(
        <strong key={key} className="font-semibold text-[var(--text-primary)]">
          {match[6]}
        </strong>,
      );
    } else if (match[7] !== undefined) {
      nodes.push(
        <em key={key} className="italic">
          {match[7]}
        </em>,
      );
    } else if (match[8] !== undefined) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 text-[0.9em] font-mono bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
        >
          {match[8]}
        </code>,
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function SafeArticleContent({
  content,
  imageTone = 'sepia',
  textAlignment = 'left',
}: SafeArticleContentProps) {
  const imageFilterClass = IMAGE_TONE_CLASSES[imageTone];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr key={`hr-${i}`} className="my-7 border-t border-[var(--border-line)]" />,
      );
      i += 1;
      continue;
    }

    // Standalone image block
    const imageMatch = STANDALONE_IMAGE_REGEX.exec(trimmed);
    if (imageMatch) {
      const altText = imageMatch[1].trim();
      const safeSrc = getSafeImageSrc(imageMatch[2]);
      if (safeSrc) {
        blocks.push(
          <figure
            key={`img-${i}`}
            className="my-7 border border-[var(--border-line)] bg-[var(--bg-section)] p-2.5 sm:p-3.5"
          >
            <div className="border border-[var(--border-strong)] bg-[var(--bg-bar)] overflow-hidden flex items-center justify-center">
              <img
                src={safeSrc}
                alt={altText || 'Compendium illustration'}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className={`w-full max-h-[540px] object-contain transition-all duration-300 ${imageFilterClass}`}
              />
            </div>
            {altText && (
              <figcaption className="mt-2.5 px-2 text-center font-serif italic text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                {altText}
              </figcaption>
            )}
          </figure>,
        );
      } else if (altText) {
        blocks.push(
          <p
            key={`img-fallback-${i}`}
            className="my-4 text-sm italic text-[var(--text-muted)] editorial-justify"
            style={{ textAlign: textAlignment }}
          >
            {altText}
          </p>,
        );
      }
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      if (level === 1) {
        blocks.push(
          <h2
            key={`h1-${i}`}
            className="mt-8 mb-3 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-[var(--text-primary)] leading-tight"
          >
            {renderSafeInline(text, `h1-${i}`, imageFilterClass)}
          </h2>,
        );
      } else if (level === 2) {
        blocks.push(
          <h3
            key={`h2-${i}`}
            className="mt-7 mb-2.5 font-serif text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] leading-snug"
          >
            {renderSafeInline(text, `h2-${i}`, imageFilterClass)}
          </h3>,
        );
      } else {
        blocks.push(
          <h4
            key={`h3-${i}`}
            className="mt-6 mb-2 text-base font-semibold text-[var(--text-primary)]"
          >
            {renderSafeInline(text, `h3-${i}`, imageFilterClass)}
          </h4>,
        );
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="my-5 pl-4 py-1 border-l-2 border-[var(--accent)] text-[var(--text-secondary)] italic leading-relaxed space-y-2 editorial-justify"
          style={{ textAlign: textAlignment }}
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx}>{renderSafeInline(ql, `bq-${i}-${idx}`, imageFilterClass)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${i}`}
          className="my-4 pl-6 list-disc space-y-2 text-[var(--text-secondary)] leading-relaxed marker:text-[var(--accent-text)] editorial-justify"
          style={{ textAlign: textAlignment }}
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderSafeInline(item, `ul-${i}-${idx}`, imageFilterClass)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          className="my-4 pl-6 list-decimal space-y-2 text-[var(--text-secondary)] leading-relaxed marker:text-[var(--accent-text)] marker:font-mono editorial-justify"
          style={{ textAlign: textAlignment }}
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderSafeInline(item, `ol-${i}-${idx}`, imageFilterClass)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (combine consecutive non-block lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const nextTrimmed = lines[i].trim();
      if (
        !nextTrimmed ||
        STANDALONE_IMAGE_REGEX.test(nextTrimmed) ||
        /^(#{1,3}\s+|>\s?|[-*]\s+|\d+\.\s+|-{3,}$|\*{3,}$|_{3,}$)/.test(nextTrimmed)
      ) {
        break;
      }
      paraLines.push(nextTrimmed);
      i += 1;
    }

    blocks.push(
      <p
        key={`p-${i}`}
        className="my-4 text-[15px] sm:text-base text-[var(--text-secondary)] leading-[1.75] editorial-justify"
        style={{ textAlign: textAlignment }}
      >
        {paraLines.map((pl, idx) => (
          <span key={idx}>
            {idx > 0 && <br />}
            {renderSafeInline(pl, `p-${i}-${idx}`, imageFilterClass)}
          </span>
        ))}
      </p>,
    );
  }

  return (
    <div
      className="max-w-none break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
      style={{ textAlign: textAlignment }}
    >
      {blocks}
    </div>
  );
}
