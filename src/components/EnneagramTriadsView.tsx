import { useState } from 'react';
import { Pencil, Save, X } from 'lucide-react';
import type { CoreType } from '../types/enneagram';
import type { EnneagramTriadSystem } from '../lib/libraryStore';

interface TriadGroupDraft {
  id: string;
  label: string;
  points: string;
  description: string;
}

interface TriadSystemDraft {
  id: EnneagramTriadSystem['id'];
  title: string;
  description: string;
  groups: TriadGroupDraft[];
}

interface EnneagramTriadsViewProps {
  query: string;
  content: EnneagramTriadSystem[];
  isOwner: boolean;
  onSave: (content: EnneagramTriadSystem[]) => void;
  onSelectCoreType?: (core: CoreType) => void;
}

const CORE_TYPES: readonly CoreType[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function createDraft(content: EnneagramTriadSystem[]): TriadSystemDraft[] {
  return content.map((system) => ({
    id: system.id,
    title: system.title,
    description: system.description,
    groups: system.groups.map((group) => ({
      id: group.id,
      label: group.label,
      points: group.points.join(', '),
      description: group.description,
    })),
  }));
}

function isCoreType(value: string): value is CoreType {
  return CORE_TYPES.some((type) => type === value);
}

export function EnneagramTriadsView({
  query,
  content,
  isOwner,
  onSave,
  onSelectCoreType,
}: EnneagramTriadsViewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => createDraft(content));
  const [validationError, setValidationError] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();
  const systems = content
    .map((system) => {
      const systemMatches =
        !needle ||
        [system.title, system.description].some((value) =>
          value.toLowerCase().includes(needle),
        );
      const groups = systemMatches
        ? system.groups
        : system.groups.filter((group) =>
            [group.label, group.points.join(' '), group.description].some((value) =>
              value.toLowerCase().includes(needle),
            ),
          );
      return { ...system, groups };
    })
    .filter((system) => system.groups.length > 0);

  function updateSystemTitle(systemId: EnneagramTriadSystem['id'], title: string) {
    setDraft((current) =>
      current.map((system) => (system.id === systemId ? { ...system, title } : system)),
    );
  }

  function updateSystemDescription(systemId: EnneagramTriadSystem['id'], description: string) {
    setDraft((current) =>
      current.map((system) =>
        system.id === systemId ? { ...system, description } : system,
      ),
    );
  }

  function updateGroup(
    systemId: EnneagramTriadSystem['id'],
    groupId: string,
    field: keyof Omit<TriadGroupDraft, 'id'>,
    value: string,
  ) {
    setDraft((current) =>
      current.map((system) =>
        system.id === systemId
          ? {
              ...system,
              groups: system.groups.map((group) =>
                group.id === groupId ? { ...group, [field]: value } : group,
              ),
            }
          : system,
      ),
    );
  }

  function handleSave() {
    const next: EnneagramTriadSystem[] = [];
    for (const system of draft) {
      if (!system.title.trim()) {
        setValidationError('Each triad system needs a title.');
        return;
      }
      const groups = [];
      for (const group of system.groups) {
        if (!group.label.trim() || !group.description.trim()) {
          setValidationError('Each group needs a name and description.');
          return;
        }
        const rawPoints = group.points.split(/[,\s·]+/).filter(Boolean);
        const points = rawPoints.filter(isCoreType);
        if (
          points.length !== 3 ||
          new Set(points).size !== 3 ||
          points.length !== rawPoints.length
        ) {
          setValidationError('Enter exactly three unique type numbers (1–9) for every group.');
          return;
        }
        groups.push({
          id: group.id,
          label: group.label.trim(),
          points,
          description: group.description.trim(),
        });
      }
      next.push({
        id: system.id,
        title: system.title.trim(),
        description: system.description.trim(),
        groups,
      });
    }

    onSave(next);
    setValidationError(null);
    setEditing(false);
  }

  function handleCancel() {
    setDraft(createDraft(content));
    setValidationError(null);
    setEditing(false);
  }

  return (
    <section className="mt-6 space-y-5" aria-labelledby="enneagram-triads-heading">
      <header className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
              Reference · 4 systems · 12 groups
            </div>
            <h2
              id="enneagram-triads-heading"
              className="mt-2 font-masthead text-2xl sm:text-3xl font-bold text-[var(--text-primary)]"
            >
              Enneagram Triads &amp; Groups
            </h2>
          </div>
          {isOwner &&
            (editing ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider font-semibold bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDraft(createDraft(content));
                  setValidationError(null);
                  setEditing(true);
                }}
                className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit triads
              </button>
            ))}
        </div>
        {editing && (
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            Edit each system&apos;s title and description, plus subgroup names, memberships, and
            descriptions. Enter three distinct type numbers separated by commas.
          </p>
        )}
        {validationError && (
          <p className="mt-3 text-xs text-[var(--danger-text)]" role="alert">
            {validationError}
          </p>
        )}
      </header>

      {systems.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
          {systems.map((system) => {
            const systemDraft = draft.find((item) => item.id === system.id);
            return (
              <section
                key={system.id}
                className="border border-[var(--card-border)] bg-[var(--bg-surface)]"
                aria-label={system.title}
              >
                {editing && systemDraft ? (
                  <label className="block border-b border-[var(--border-line)] px-4 py-3">
                    <span className="sr-only">System title</span>
                    <input
                      type="text"
                      maxLength={140}
                      value={systemDraft.title}
                      onChange={(event) => updateSystemTitle(system.id, event.target.value)}
                      className="w-full bg-[var(--bg-input)] px-2 py-1 font-masthead text-lg font-semibold text-[var(--text-primary)] border border-[var(--border-line)]"
                      aria-label={`${system.title} title`}
                    />
                  </label>
                ) : (
                  <h3 className="border-b border-[var(--border-line)] px-4 py-3 font-masthead text-lg font-semibold text-[var(--text-primary)]">
                    {system.title}
                  </h3>
                )}
                {editing && systemDraft ? (
                  <label className="block space-y-1 border-b border-[var(--border-line)] p-4">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      System description
                    </span>
                    <textarea
                      rows={4}
                      maxLength={1200}
                      value={systemDraft.description}
                      onChange={(event) =>
                        updateSystemDescription(system.id, event.target.value)
                      }
                      className="w-full p-2 text-sm bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed"
                      aria-label={`${systemDraft.title} description`}
                    />
                  </label>
                ) : (
                  system.description.trim() && (
                    <div className="border-b border-[var(--border-line)] p-4">
                      <h4 className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        {system.title} Description
                      </h4>
                      <p className="mt-2 text-sm leading-[1.6] text-[var(--text-secondary)]">
                        {system.description}
                      </p>
                    </div>
                  )
                )}
                <div className="divide-y divide-[var(--border-line)]">
                  {system.groups.map((group) => {
                    const groupDraft = systemDraft?.groups.find((item) => item.id === group.id);
                    return (
                      <article key={group.id} className="p-4">
                        {editing && groupDraft ? (
                          <div className="grid gap-3">
                            <label className="block space-y-1">
                              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                Group name
                              </span>
                              <input
                                type="text"
                                maxLength={80}
                                value={groupDraft.label}
                                onChange={(event) =>
                                  updateGroup(system.id, group.id, 'label', event.target.value)
                                }
                                className="w-full h-9 px-2.5 text-sm bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                Types (three unique numbers)
                              </span>
                              <input
                                type="text"
                                maxLength={20}
                                value={groupDraft.points}
                                onChange={(event) =>
                                  updateGroup(system.id, group.id, 'points', event.target.value)
                                }
                                className="w-full h-9 px-2.5 text-sm bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)]"
                                aria-label={`${group.label} types`}
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                {groupDraft.label} Description
                              </span>
                              <textarea
                                rows={3}
                                maxLength={800}
                                value={groupDraft.description}
                                onChange={(event) =>
                                  updateGroup(
                                    system.id,
                                    group.id,
                                    'description',
                                    event.target.value,
                                  )
                                }
                                className="w-full p-2 text-sm bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-primary)] leading-relaxed"
                              />
                            </label>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="font-serif text-base font-semibold text-[var(--text-primary)]">
                                {group.label}
                              </h4>
                              <div
                                role="group"
                                className="flex items-center gap-1.5"
                                aria-label={`Types ${group.points.join(', ')}`}
                              >
                                {group.points.map((point) =>
                                  onSelectCoreType ? (
                                    <button
                                      key={point}
                                      type="button"
                                      onClick={() => onSelectCoreType(point)}
                                      title={`Open Type ${point} dossier`}
                                      className="inline-flex min-h-[34px] min-w-[34px] sm:min-h-0 sm:h-7 sm:min-w-7 items-center justify-center border border-[var(--border-line)] bg-[var(--bg-bar)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] px-2 sm:px-1.5 font-mono text-[11px] text-[var(--accent-text)] transition-colors cursor-pointer"
                                    >
                                      {point}
                                    </button>
                                  ) : (
                                    <span
                                      key={point}
                                      className="inline-flex h-7 min-w-7 items-center justify-center border border-[var(--border-line)] bg-[var(--bg-bar)] px-1.5 font-mono text-[11px] text-[var(--accent-text)]"
                                    >
                                      {point}
                                    </span>
                                  ),
                                )}
                              </div>
                            </div>
                            <div className="mt-3 border-t border-[var(--border-line)]/70 pt-2">
                              <h5 className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                                {group.label} Description
                              </h5>
                              <p className="mt-1 text-sm leading-[1.6] text-[var(--text-secondary)]">
                                {group.description}
                              </p>
                            </div>
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <p className="border border-[var(--border-line)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
          No triad groups match your search.
        </p>
      )}
    </section>
  );
}
