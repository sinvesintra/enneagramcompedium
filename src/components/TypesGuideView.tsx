import { ArrowRight } from 'lucide-react';
import { CORE_TYPES } from '../lib/validation';
import { useEditorialSiteConfig } from '../lib/editorialSiteStore';
import type { CoreType, EnneagramEntry } from '../types/enneagram';
import { EditorialPageHeader } from './EditorialHeader';

interface TypesGuideViewProps {
  entries: EnneagramEntry[];
  onFilterByCore: (core: CoreType) => void;
}

export function TypesGuideView({ entries, onFilterByCore }: TypesGuideViewProps) {
  const config = useEditorialSiteConfig();
  const tg = config.typesGuide;

  const centers = [
    { label: tg.centers.gut.label, subtitle: tg.centers.gut.subtitle, types: ['8', '9', '1'] as CoreType[] },
    { label: tg.centers.heart.label, subtitle: tg.centers.heart.subtitle, types: ['2', '3', '4'] as CoreType[] },
    { label: tg.centers.head.label, subtitle: tg.centers.head.subtitle, types: ['5', '6', '7'] as CoreType[] },
  ];

  const countsByCore = CORE_TYPES.reduce<Record<CoreType, number>>(
    (acc, core) => {
      acc[core] = entries.filter((e) => e.visibility === 'published' && e.core === core).length;
      return acc;
    },
    { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0, '6': 0, '7': 0, '8': 0, '9': 0 },
  );

  const totalPublished = Object.values(countsByCore).reduce((sum, n) => sum + n, 0);

  return (
    <section className="max-w-5xl w-full mx-auto px-5 sm:px-7 py-8 sm:py-10">
      <EditorialPageHeader
        kicker={tg.kicker}
        title={tg.title}
        description={tg.description || undefined}
        meta={
          <span>
            {totalPublished} {totalPublished === 1 ? 'published profile' : 'published profiles'} across 9 types
          </span>
        }
      />

      <div className="mt-8 space-y-10">
        {centers.map((center) => (
          <div key={center.label}>
            <div className="pb-3 mb-4 border-b border-[var(--border-line)] flex flex-col items-center text-center gap-1">
              <h2 className="font-masthead text-xl font-bold text-[var(--text-primary)] leading-[1.2]">
                {center.label}
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                {center.subtitle}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3.5 sm:gap-5">
              {center.types.map((type) => {
                const count = countsByCore[type];
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onFilterByCore(type)}
                    aria-label={`View Type ${type} profiles (${count})`}
                    className="card-surface border border-[var(--card-border)] bg-[var(--bg-surface)] hover:border-[var(--card-border-hover)] hover:bg-[var(--bg-hover)]/45 p-5 sm:p-8 flex flex-col items-center justify-center gap-3 text-center group transition-[transform,border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 cursor-pointer"
                  >
                    <span className="font-serif text-6xl sm:text-7xl lg:text-8xl font-medium text-[var(--accent-text)] group-hover:text-[var(--text-primary)] transition-colors tabular-nums leading-tight">
                      {type}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-mono text-[var(--text-muted)] group-hover:text-[var(--accent-text)] transition-colors tabular-nums">
                      {count} {count === 1 ? 'profile' : 'profiles'}
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
