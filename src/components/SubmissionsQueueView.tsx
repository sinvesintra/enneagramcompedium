import { Check, ExternalLink, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  deleteSubmission,
  listSubmissions,
  updateSubmissionStatus,
} from '../lib/firebase';
import { TRIFIX_REGEX, formatCoreWing, formatTrifix, getSafeHref } from '../lib/validation';
import type {
  EnneagramEntryInput,
  EntrySubmission,
  SubmissionStatus,
} from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialPageHeader } from './EditorialHeader';
import { EntryFormModal } from './EntryFormModal';
import { PortraitImage } from './PortraitImage';

interface SubmissionsQueueViewProps {
  onPublishEntry: (input: EnneagramEntryInput) => Promise<void>;
}

function isPreTyped(sub: EntrySubmission): boolean {
  return Boolean(sub.core && sub.instincts && TRIFIX_REGEX.test(sub.trifix.trim()));
}

export function SubmissionsQueueView({
  onPublishEntry,
}: SubmissionsQueueViewProps) {
  const [submissions, setSubmissions] = useState<EntrySubmission[]>([]);
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus>('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EntrySubmission | null>(null);
  const [reviewing, setReviewing] = useState<EntrySubmission | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [savingReview, setSavingReview] = useState(false);

  async function loadQueue() {
    setLoading(true);
    setError(null);
    try {
      setSubmissions(await listSubmissions());
    } catch {
      setError('Could not load typing requests.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadQueue();
  }, []);

  const counts = useMemo(
    () => ({
      pending: submissions.filter((s) => s.status === 'pending').length,
      approved: submissions.filter((s) => s.status === 'approved').length,
      rejected: submissions.filter((s) => s.status === 'rejected').length,
    }),
    [submissions],
  );

  const visible = useMemo(
    () => submissions.filter((s) => s.status === statusFilter),
    [submissions, statusFilter],
  );

  function toEntryInput(sub: EntrySubmission): EnneagramEntryInput {
    const typed = isPreTyped(sub);
    return {
      name: sub.name,
      subtitle: sub.subtitle,
      category: sub.category,
      imageUrl: sub.imageUrl,
      core: typed && sub.core ? sub.core : '4',
      wing: typed ? sub.wing : '',
      trifix: typed ? sub.trifix : '479',
      trifixWings: typed ? sub.trifixWings : '',
      instincts: typed && sub.instincts ? sub.instincts : 'sx/sp',
      expandedInstincts: typed ? sub.expandedInstincts ?? '' : '',
      typingVideoUrl: sub.typingVideoUrl,
      subtypeNotes: sub.subtypeNotes,
      sourceCredit: sub.sourceCredit,
      notes: sub.notes,
      visibility: 'published',
    };
  }

  async function handleQuickApprove(sub: EntrySubmission) {
    setBusyId(sub.id);
    setError(null);
    try {
      await onPublishEntry(toEntryInput(sub));
      await updateSubmissionStatus(sub.id, 'approved');
      setSubmissions((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, status: 'approved' } : s)),
      );
    } catch {
      setError('Could not approve request.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleReviewSubmit(data: EnneagramEntryInput) {
    if (!reviewing) return;
    setSavingReview(true);
    setReviewError(null);
    try {
      await onPublishEntry(data);
      await updateSubmissionStatus(reviewing.id, 'approved');
      setSubmissions((prev) =>
        prev.map((s) => (s.id === reviewing.id ? { ...s, status: 'approved' } : s)),
      );
      setReviewing(null);
    } catch {
      setReviewError('Could not publish entry.');
    } finally {
      setSavingReview(false);
    }
  }

  async function handleReject(sub: EntrySubmission) {
    setBusyId(sub.id);
    setError(null);
    try {
      await updateSubmissionStatus(sub.id, 'rejected');
      setSubmissions((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, status: 'rejected' } : s)),
      );
    } catch {
      setError('Could not decline request.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError(null);
    try {
      await deleteSubmission(deleteTarget.id);
      setSubmissions((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      setError('Could not delete request.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="max-w-5xl w-full mx-auto px-5 sm:px-7 py-8 sm:py-10">
      <EditorialPageHeader
        kicker="Moderation · Requests Ledger"
        title="Typing Requests"
        meta={
          <>
            <span>{counts.pending} pending</span>
            <span aria-hidden="true">·</span>
            <span>{counts.approved} completed</span>
            <span aria-hidden="true">·</span>
            <span>{counts.rejected} declined</span>
          </>
        }
        actions={
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <div className="flex items-center bg-[var(--bg-input)] border border-[var(--border-line)] p-0.5">
              {(
                [
                  { id: 'pending' as SubmissionStatus, label: 'Pending' },
                  { id: 'approved' as SubmissionStatus, label: 'Completed' },
                  { id: 'rejected' as SubmissionStatus, label: 'Declined' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void loadQueue()}
              disabled={loading}
              className="px-3.5 py-2 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Refresh
            </button>
          </div>
        }
      />

      {error && (
        <div className="mt-6 p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
          {error}
        </div>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-8 text-sm text-[var(--text-muted)]">
            Loading...
          </div>
        ) : visible.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-10 text-center text-sm text-[var(--text-muted)]">
            No {statusFilter === 'approved' ? 'completed' : statusFilter === 'rejected' ? 'declined' : 'pending'} typing requests.
          </div>
        ) : (
          visible.map((sub) => {
            const typed = isPreTyped(sub);
            const coreWing = typed && sub.core ? formatCoreWing(sub.core, sub.wing) : '';
            const videoHref = getSafeHref(sub.typingVideoUrl);
            const busy = busyId === sub.id;

            return (
              <article
                key={sub.id}
                className="card-surface rounded-lg bg-[var(--bg-surface)] border border-[var(--border-line)] hover:border-[var(--accent-border)] transition-colors p-5 flex flex-col gap-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    {sub.imageUrl && (
                      <div className="w-12 h-12 rounded-md shrink-0 overflow-hidden border border-[var(--border-line)]">
                        <PortraitImage
                          src={sub.imageUrl}
                          name={sub.name}
                          aspectClass="aspect-square"
                          compact
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--accent-text)] tabular-nums">
                        {typed ? (
                          <>
                            <span className="font-medium">{coreWing}</span>
                            <span className="text-[var(--border-strong)]" aria-hidden="true">
                              ·
                            </span>
                            <span>{formatTrifix(sub.trifix, sub.trifixWings)}</span>
                            <span className="text-[var(--border-strong)]" aria-hidden="true">
                              ·
                            </span>
                            <span>{sub.instincts}</span>
                            {sub.expandedInstincts && (
                              <>
                                <span className="text-[var(--border-strong)]" aria-hidden="true">
                                  ·
                                </span>
                                <span>{sub.expandedInstincts}</span>
                              </>
                            )}
                          </>
                        ) : (
                          <span className="font-medium">Typing request</span>
                        )}
                        <span className="text-[var(--border-strong)]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-sans text-[var(--text-secondary)]">{sub.category}</span>
                      </div>
                      <h2 className="mt-1.5 font-serif text-xl font-medium text-[var(--text-primary)]">
                        {sub.name}
                      </h2>
                      {sub.subtitle && (
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{sub.subtitle}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {sub.status === 'pending' && (
                      <>
                        {typed ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleQuickApprove(sub)}
                              disabled={busy}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReviewError(null);
                                setReviewing(sub);
                              }}
                              disabled={busy}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewError(null);
                              setReviewing(sub);
                            }}
                            disabled={busy}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Type &amp; publish
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleReject(sub)}
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sub)}
                      disabled={busy}
                      aria-label={`Delete ${sub.name}`}
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {(sub.sourceCredit || sub.subtypeNotes || sub.notes || sub.submitterNote || videoHref) && (
                  <div className="pt-3 border-t border-[var(--border-line)] space-y-2 text-xs text-[var(--text-secondary)]">
                    {videoHref && (
                      <a
                        href={videoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--accent-text)] hover:underline break-words [overflow-wrap:anywhere]"
                      >
                        {sub.typingVideoUrl}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                    {sub.sourceCredit && (
                      <p>
                        <span className="text-[var(--text-muted)]">Source: </span>
                        {sub.sourceCredit}
                      </p>
                    )}
                    {sub.subtypeNotes && (
                      <p className="whitespace-pre-wrap">
                        <span className="text-[var(--text-muted)]">Subtype: </span>
                        {sub.subtypeNotes}
                      </p>
                    )}
                    {sub.notes && <p className="whitespace-pre-wrap">{sub.notes}</p>}
                    {sub.submitterNote && (
                      <p className="text-[var(--text-muted)]">Requested by: {sub.submitterNote}</p>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {reviewing && (
        <EntryFormModal
          initialEntry={null}
          prefill={toEntryInput(reviewing)}
          titleOverride={isPreTyped(reviewing) ? 'Review & Approve' : 'Type & Publish Request'}
          submitLabelOverride={isPreTyped(reviewing) ? 'Approve & Save' : 'Publish Entry'}
          saving={savingReview}
          serverError={reviewError}
          onClose={() => setReviewing(null)}
          onSubmit={handleReviewSubmit}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete request "${deleteTarget.name}"?`}
          description="This permanently removes the typing request from the queue."
          confirmLabel="Delete"
          busy={busyId === deleteTarget.id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </section>
  );
}
