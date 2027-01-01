import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  FIXATION_STEP_CODES,
  FIXATION_STEP_META,
  FIXATION_STEPS_THEORY_SUMMARY,
  MOVEMENT_LINES,
  WOM_THEORY_SUMMARY,
  getValidWingsForPoint,
} from '../lib/movementTheory';
import { CORE_META, CORE_TYPES } from '../lib/validation';
import type { CoreType } from '../types/enneagram';

const EXAMPLE_TRIFIX = [
  {
    fix: '9w8',
    role: 'Gut · Core',
    line: '9w8 > 3w2 > 6w7',
    step: '9: x-z',
    note: 'Moves from Attaching (x) directly into Reacting (z), expressing line to 3 via 3w2 and line to 6 via 6w7.',
  },
  {
    fix: '7w8',
    role: 'Head Fix',
    line: '7w8 > 5w4 > 1w9',
    step: '7: z-y',
    note: 'Moves from Reacting (z) back into Asserting (y), expressing line to 5 via 5w4 and line to 1 via 1w9.',
  },
  {
    fix: '3w4',
    role: 'Heart Fix',
    line: '3w4 > 6w5 > 9w1',
    step: '3: y-z',
    note: 'Moves from Asserting (y) into Reacting (z), expressing line to 6 via 6w5 and line to 9 via 9w1.',
  },
] as const;

interface MovementTheoryGuideViewProps {
  query?: string;
  onFilterCatalogByCore?: (core: CoreType) => void;
}

export function MovementTheoryGuideView({
  query = '',
  onFilterCatalogByCore,
}: MovementTheoryGuideViewProps) {
  const [selectedCore, setSelectedCore] = useState<CoreType | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CORE_TYPES.filter((core) => {
      if (!q) return true;
      const meta = CORE_META[core];
      const [destA, destB] = MOVEMENT_LINES[core];
      const wingsA = getValidWingsForPoint(destA).map((w) => `${destA}w${w}`).join(' ');
      const wingsB = getValidWingsForPoint(destB).map((w) => `${destB}w${w}`).join(' ');
      const hay = [
        core,
        meta.name,
        meta.center,
        destA,
        destB,
        wingsA,
        wingsB,
        'wings of movement wom fixation steps attaching asserting reacting x y z',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query]);

  return (
    <div className="mt-6 space-y-6">
      {/* Intro Band */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <article className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
            Wings of Movement · WoM
          </div>
          <h2 className="font-masthead text-2xl font-bold text-[var(--text-primary)] leading-tight">
            Wing Expressions Along the Lines
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-[1.65]">
            {WOM_THEORY_SUMMARY}
          </p>
          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] leading-[1.6]">
            Each Enneagram type connects to two destination points along its lines of movement. Because each destination point itself has two possible wings, two individuals who share the same core and wing (for instance, 9w8) can express noticeably different relationships with their lines—such as moving to Three through 3w2 vs. 3w4, or to Six through 6w5 vs. 6w7.
          </p>
          <div className="pt-2 border-t border-[var(--border-line)] font-mono text-[11px] text-[var(--accent-text)]">
            Notation: &lt;fix&gt; &gt; &lt;first destination wing&gt; &gt; &lt;second destination wing&gt;
          </div>
        </article>

        <article className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
            Fixation Steps · x · y · z
          </div>
          <h2 className="font-masthead text-2xl font-bold text-[var(--text-primary)] leading-tight">
            The Three-Step Attachment Cycle
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-[1.65]">
            {FIXATION_STEPS_THEORY_SUMMARY}
          </p>
          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] leading-[1.6]">
            Every fixation runs a repeating three-step sequence to pursue its missing need. Tracking which steps a fixation starts from or gets caught on explains why two people with the exact same core, wing, instincts, and trifix can still feel inherently different in practice.
          </p>

          {/* Compact Editorial Cycle Diagram */}
          <div className="pt-2 border-t border-[var(--border-line)]">
            <div className="grid grid-cols-3 gap-2 text-center">
              {FIXATION_STEP_CODES.map((code, idx) => {
                const meta = FIXATION_STEP_META[code];
                return (
                  <div
                    key={code}
                    className="relative p-2.5 border border-[var(--border-line)] bg-[var(--bg-section)] space-y-0.5"
                  >
                    <span className="font-mono text-base font-bold text-[var(--accent-text)]">
                      {meta.code}
                    </span>
                    <p className="font-serif text-sm font-semibold text-[var(--text-primary)] leading-tight">
                      {meta.name}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-muted)]">
                      Core {meta.core}
                    </p>
                    {idx < 2 && (
                      <ArrowRight
                        aria-hidden="true"
                        className="hidden sm:block w-3.5 h-3.5 text-[var(--accent-text)] absolute -right-[13px] top-1/2 -translate-y-1/2 z-10 bg-[var(--bg-surface)]"
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-2 font-mono text-[10px] text-[var(--text-muted)] text-center">
              Cycle repeats: z (6 · Reacting) returns directly to x (9 · Attaching)
            </p>
          </div>
        </article>
      </div>

      {/* Reference Table: All 9 Points WoM Possibilities */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-line)] bg-[var(--bg-bar)]/70 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
              Movement Lines &amp; Destination Wing Options
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Select any type row to preview its full movement matrix and browse matching profiles.
            </p>
          </div>
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)] tabular-nums">
            {rows.length} of 9 points
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-line)] bg-[var(--bg-section)] font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2.5 px-4">Origin</th>
                <th className="py-2.5 px-4">Center</th>
                <th className="py-2.5 px-4">1st Line Destination</th>
                <th className="py-2.5 px-4">2nd Line Destination</th>
                <th className="py-2.5 px-4">Example Notation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-line)]">
              {rows.map((core) => {
                const meta = CORE_META[core];
                const [firstDest, secondDest] = MOVEMENT_LINES[core];
                const firstWings = getValidWingsForPoint(firstDest);
                const secondWings = getValidWingsForPoint(secondDest);
                const isSelected = selectedCore === core;
                return (
                  <tr
                    key={core}
                    onClick={() => setSelectedCore(isSelected ? null : core)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-soft)]/55'
                        : 'hover:bg-[var(--bg-hover)]/40'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-serif font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      <span className="font-mono text-[var(--accent-text)] mr-1.5 tabular-nums">
                        {core}
                      </span>
                      {meta.name}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-[var(--text-secondary)]">
                      {meta.center}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11.5px] text-[var(--text-primary)] tabular-nums">
                      {firstDest}w{firstWings[0]} / {firstDest}w{firstWings[1]}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11.5px] text-[var(--text-primary)] tabular-nums">
                      {secondDest}w{secondWings[0]} / {secondDest}w{secondWings[1]}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11.5px] text-[var(--accent-text)] tabular-nums whitespace-nowrap">
                      {core}w{meta.wings[0]} &gt; {firstDest}w{firstWings[0]} &gt; {secondDest}w{secondWings[1]}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {selectedCore && (() => {
          const meta = CORE_META[selectedCore];
          const [d1, d2] = MOVEMENT_LINES[selectedCore];
          const w1 = getValidWingsForPoint(d1);
          const w2 = getValidWingsForPoint(d2);
          return (
            <div className="px-4 sm:px-5 py-3.5 border-t border-[var(--accent-border)] bg-[var(--bg-section)] flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)]">
                  Type {selectedCore} · {meta.name} ({meta.center}) — 4 Destination Combinations
                </p>
                <div className="flex flex-wrap gap-2 font-mono text-[11px] text-[var(--text-primary)] tabular-nums">
                  {w1.flatMap((a) =>
                    w2.map((b) => (
                      <span
                        key={`${a}-${b}`}
                        className="px-2 py-0.5 border border-[var(--border-line)] bg-[var(--bg-surface)]"
                      >
                        {selectedCore} &gt; {d1}w{a} &gt; {d2}w{b}
                      </span>
                    )),
                  )}
                </div>
              </div>
              {onFilterCatalogByCore && (
                <button
                  type="button"
                  onClick={() => onFilterCatalogByCore(selectedCore)}
                  className="h-8 px-3 font-mono text-[10.5px] uppercase tracking-wider border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Browse Type {selectedCore}
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Worked Example */}
      <div className="border border-[var(--border-line)] bg-[var(--bg-bar)]/55 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              Worked Example
            </p>
            <h3 className="mt-0.5 font-serif text-xl font-semibold text-[var(--text-primary)]">
              Reading a Complete WoM &amp; Fixation Steps Profile
            </h3>
          </div>
          <span className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
            Core 9 · Trifix: 9w8 7w8 3w4
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {EXAMPLE_TRIFIX.map((item) => (
            <div
              key={item.fix}
              className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-surface)] space-y-2"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-line)] pb-1.5">
                <span className="font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
                  {item.fix}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {item.role}
                </span>
              </div>
              <div className="space-y-1 font-mono text-xs tabular-nums">
                <p className="text-[var(--text-primary)]">
                  <span className="text-[var(--text-muted)] mr-1.5">WoM:</span>
                  {item.line}
                </p>
                <p className="text-[var(--accent-text)] font-medium">
                  <span className="text-[var(--text-muted)] font-normal mr-1.5">Step:</span>
                  {item.step}
                </p>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.note}</p>
            </div>
          ))}
        </div>

        <div className="px-3.5 py-2.5 border border-[var(--border-line)] bg-[var(--bg-surface)] font-mono text-[11.5px] text-[var(--text-primary)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span>
            <span className="text-[var(--text-muted)] mr-2">Combined Readout:</span>
            9: x-z · 7: z-y · 3: y-z
          </span>
          <span className="text-[10.5px] text-[var(--text-muted)]">
            Recorded on Profile Cards, PNG Exports, and Typing Tool
          </span>
        </div>
      </div>
    </div>
  );
}
