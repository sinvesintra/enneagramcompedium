import type { CoreType } from '../types/enneagram';

interface TriadGroup {
  label: string;
  points: readonly CoreType[];
  description: string;
}

interface TriadSystem {
  title: string;
  groups: readonly TriadGroup[];
}

const TRIAD_SYSTEMS: readonly TriadSystem[] = [
  {
    title: 'Harmonic Groups (Conflict Response)',
    groups: [
      {
        label: 'Positive Outlook',
        points: ['1', '7', '9'],
        description:
          'Refracts friction through optimism, framing, or harmony to keep reality tolerable.',
      },
      {
        label: 'Competency',
        points: ['1', '3', '5'],
        description:
          'Detaches from emotion in the moment to solve problems, execute standards, and stay objective.',
      },
      {
        label: 'Reactive',
        points: ['4', '6', '8'],
        description:
          'Meets tension head-on with immediate emotional honesty, challenge, or demand for truth.',
      },
    ],
  },
  {
    title: 'Object Relations (Attachment & Separation)',
    groups: [
      {
        label: 'Attachment',
        points: ['3', '6', '9'],
        description:
          'Orients toward external anchors, roles, consensus, or environment to stabilize identity.',
      },
      {
        label: 'Frustration',
        points: ['1', '4', '7'],
        description:
          'Holds an idealized internal standard and experiences recurring gap-tension when reality falls short.',
      },
      {
        label: 'Rejection',
        points: ['2', '5', '8'],
        description:
          'Protects autonomy by pushing away dependency or offering strength on strictly controlled terms.',
      },
    ],
  },
  {
    title: 'Hornevian Groups',
    groups: [
      {
        label: 'Compliant',
        points: ['1', '2', '6'],
        description:
          'Aligns with duty, rules, expectations, or shared obligations to earn security and belonging.',
      },
      {
        label: 'Assertive',
        points: ['3', '7', '8'],
        description:
          'Moves toward desires, momentum, and direct impact to shape the room.',
      },
      {
        label: 'Withdrawn',
        points: ['4', '5', '9'],
        description:
          'Steps back from immediate demand to preserve interiority, pace, or psychic space.',
      },
    ],
  },
  {
    title: 'Centers of Intelligence',
    groups: [
      {
        label: 'Gut / Body',
        points: ['8', '9', '1'],
        description:
          'Governs autonomy, visceral impulse, boundaries, and resistance to impingement.',
      },
      {
        label: 'Heart / Feeling',
        points: ['2', '3', '4'],
        description:
          'Governs identity, recognition, relational mirroring, and perceived worth.',
      },
      {
        label: 'Head / Thinking',
        points: ['5', '6', '7'],
        description:
          'Governs orientation, threat modeling, certainty, and cognitive maneuvering.',
      },
    ],
  },
];

export function EnneagramTriadsView({ query }: { query: string }) {
  const needle = query.trim().toLowerCase();
  const systems = TRIAD_SYSTEMS.map((system) => {
    const systemMatches = !needle || system.title.toLowerCase().includes(needle);
    const groups = systemMatches
      ? system.groups
      : system.groups.filter((group) =>
          [
            group.label,
            group.points.join(' '),
            group.description,
          ].some((value) => value.toLowerCase().includes(needle)),
        );
    return { ...system, groups };
  }).filter((system) => system.groups.length > 0);

  return (
    <section className="mt-6 space-y-5" aria-labelledby="enneagram-triads-heading">
      <header className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
          Reference · 4 systems · 12 groups
        </div>
        <h2
          id="enneagram-triads-heading"
          className="mt-2 font-masthead text-2xl sm:text-3xl font-bold text-[var(--text-primary)]"
        >
          Enneagram Triads &amp; Groups
        </h2>
      </header>

      {systems.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
          {systems.map((system) => (
            <section
              key={system.title}
              className="border border-[var(--card-border)] bg-[var(--bg-surface)]"
              aria-label={system.title}
            >
              <h3 className="border-b border-[var(--border-line)] px-4 py-3 font-masthead text-lg font-semibold text-[var(--text-primary)]">
                {system.title}
              </h3>
              <div className="divide-y divide-[var(--border-line)]">
                {system.groups.map((group) => (
                  <article key={group.label} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-serif text-base font-semibold text-[var(--text-primary)]">
                        {group.label}
                      </h4>
                      <div
                        role="group"
                        className="flex items-center gap-1.5"
                        aria-label={`Types ${group.points.join(', ')}`}
                      >
                        {group.points.map((point) => (
                          <span
                            key={point}
                            className="inline-flex h-7 min-w-7 items-center justify-center border border-[var(--border-line)] bg-[var(--bg-bar)] px-1.5 font-mono text-[11px] text-[var(--accent-text)]"
                          >
                            {point}
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 text-sm leading-[1.6] text-[var(--text-secondary)]">
                      {group.description}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <p className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
          No triad groups match your search.
        </p>
      )}
    </section>
  );
}
