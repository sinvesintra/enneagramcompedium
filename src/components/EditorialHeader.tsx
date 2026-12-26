import type { ReactNode } from 'react';

interface EditorialPageHeaderProps {
  kicker?: string;
  title: string;
  description?: string | null;
  meta?: ReactNode;
  actions?: ReactNode;
  tabs?: ReactNode;
  badge?: ReactNode;
  doubleRule?: boolean;
  className?: string;
  headingTag?: 'h1' | 'h2';
}

export function EditorialPageHeader({
  kicker,
  title,
  description,
  meta,
  actions,
  tabs,
  badge,
  doubleRule = true,
  className = '',
  headingTag = 'h1',
}: EditorialPageHeaderProps) {
  const HeadingTag = headingTag;
  return (
    <header
      className={`${
        doubleRule ? 'newspaper-double-rule' : 'border-b border-[var(--border-line)]'
      } ${className}`}
    >
      <div className="flex flex-col items-center text-center gap-4 pb-5">
        <div className="w-full max-w-[66ch] mx-auto space-y-2">
          {(kicker || badge) && (
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              {kicker && (
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--accent-text)] leading-snug">
                  {kicker}
                </p>
              )}
              {badge}
            </div>
          )}

          <HeadingTag className="font-masthead text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.15] text-balance break-words">
            {title}
          </HeadingTag>

          {description && (
            <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-[1.6] max-w-[62ch] mx-auto">
              {description}
            </p>
          )}

          {meta && (
            <div className="pt-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] tabular-nums leading-snug">
              {meta}
            </div>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {tabs}
    </header>
  );
}
