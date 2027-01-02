import { CheckSquare, FileDown, Square, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  type CollaboratedCandidate,
  buildCollaboratedComparison,
  buildCollaboratedPdfExportInput,
} from '../lib/collaboratedReport';
import { exportCollaboratedReportPdf } from '../lib/videoReportExport';

interface CollaboratedPdfModalProps {
  isOpen: boolean;
  subjectName: string;
  candidates: CollaboratedCandidate[];
  onClose: () => void;
  onExported?: (count: number) => void;
}

export function CollaboratedPdfModal({
  isOpen,
  subjectName,
  candidates,
  onClose,
  onExported,
}: CollaboratedPdfModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedIds(candidates.map((c) => c.id));
  }, [isOpen, candidates]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const selectedCandidates = useMemo(
    () => candidates.filter((c) => selectedIds.includes(c.id)),
    [candidates, selectedIds],
  );

  const comparison = useMemo(
    () => buildCollaboratedComparison(selectedCandidates),
    [selectedCandidates],
  );

  const uniqueContributorCount = useMemo(
    () => new Set(selectedCandidates.map((c) => c.adminName)).size,
    [selectedCandidates],
  );

  if (!isOpen) return null;

  function toggleCandidate(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleExport() {
    if (selectedCandidates.length === 0) return;
    const payload = buildCollaboratedPdfExportInput(subjectName, selectedCandidates);
    exportCollaboratedReportPdf(payload);
    onExported?.(selectedCandidates.length);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="collaborated-pdf-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88dvh] flex flex-col border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--accent-text)] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 shrink-0" />
              Collaborated PDF Report
            </p>
            <h2
              id="collaborated-pdf-modal-title"
              className="mt-0.5 font-serif text-xl font-medium text-[var(--text-primary)] truncate"
            >
              {subjectName || 'Untitled Subject'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close collaborated PDF selector"
            className="p-1.5 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
              {selectedCandidates.length} of {candidates.length} reports selected ({uniqueContributorCount}{' '}
              {uniqueContributorCount === 1 ? 'contributor' : 'contributors'})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIds(candidates.map((c) => c.id))}
                className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-section)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <ul className="divide-y divide-[var(--border-line)] border border-[var(--border-line)] bg-[var(--bg-surface)]">
            {candidates.map((item) => {
              const checked = selectedIds.includes(item.id);
              const obsCount = item.observationTallies?.totalCount ?? 0;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleCandidate(item.id)}
                    aria-pressed={checked}
                    className={`w-full px-3.5 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[var(--accent-soft)]/50'
                        : 'hover:bg-[var(--bg-section)]'
                    }`}
                  >
                    <span className="pt-0.5 text-[var(--accent-text)] shrink-0">
                      {checked ? (
                        <CheckSquare className="w-4 h-4" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--text-muted)]" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-serif text-sm font-medium text-[var(--text-primary)]">
                          {item.adminName}
                        </span>
                        <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider">
                          <span className="px-1.5 py-0.5 border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                            {item.visibilityLabel}
                          </span>
                          {item.updatedAtLabel && (
                            <span className="text-[var(--text-muted)] tabular-nums">
                              {item.updatedAtLabel}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="block text-xs text-[var(--text-secondary)] truncate">
                        {item.reportTitle}
                      </span>
                      <span className="block font-mono text-[10.5px] text-[var(--accent-text)] tabular-nums">
                        {[
                          item.finalCoreLabel,
                          item.trifixLabel !== 'Unset' ? item.trifixLabel : '',
                          item.instinctsLabel !== 'Unset' ? item.instinctsLabel : '',
                          item.clips.length > 0
                            ? `${item.clips.length} ${item.clips.length === 1 ? 'clip' : 'clips'}`
                            : '',
                          obsCount > 0 ? `${obsCount} tallies` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {selectedCandidates.length >= 2 && (
            <div className="border border-[var(--border-line)] bg-[var(--bg-section)] p-3 space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Agreement &amp; Divergence Preview
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {comparison.map((dim) => (
                  <div
                    key={dim.label}
                    className="border border-[var(--border-line)] bg-[var(--bg-surface)] px-2.5 py-2 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                      <span className="text-[var(--text-muted)]">{dim.label}</span>
                      <span
                        className={
                          dim.status === 'match'
                            ? 'text-[var(--accent-text)] font-semibold'
                            : dim.status === 'differ'
                              ? 'text-[var(--text-primary)] font-semibold'
                              : 'text-[var(--text-muted)]'
                        }
                      >
                        {dim.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-[var(--text-primary)] break-words">
                      {dim.summaryText}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-line)] bg-[var(--bg-section)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedCandidates.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 transition-colors cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export Collaborated PDF ({selectedCandidates.length})
          </button>
        </div>
      </div>
    </div>
  );
}
