import { Eye, EyeOff, FileText, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createSectionPost,
  deleteSectionPost,
  listSectionPosts,
  updateSectionPost,
} from '../lib/firebase';
import type {
  CustomSection,
  EntryVisibility,
  SectionPost,
  SectionPostInput,
} from '../types/enneagram';
import { ConfirmDialog } from './ConfirmDialog';
import { EditorialPageHeader } from './EditorialHeader';
import { PortraitImage } from './PortraitImage';
import { SectionPostDetailModal } from './SectionPostDetailModal';
import { SectionPostFormModal } from './SectionPostFormModal';

interface CustomSectionViewProps {
  section: CustomSection;
  isOwner: boolean;
  defaultAuthorName: string;
  onEditSection: (section: CustomSection) => void;
  onToggleHideSection?: (section: CustomSection) => Promise<void> | void;
  onDeleteSection: (section: CustomSection) => void;
  onPostCountChanged: () => void;
}

type StatusFilter = 'all' | EntryVisibility;

function formatShortDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

function makeSnippet(post: SectionPost): string {
  if (post.subtitle.trim()) return post.subtitle.trim();
  const stripped = post.content
    .replace(/[#>*_`[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length <= 160) return stripped;
  const cut = stripped.slice(0, 160);
  const lastSpace = cut.lastIndexOf(' ');
  const safeEnd = lastSpace > 100 ? lastSpace : 160;
  return `${stripped.slice(0, safeEnd).trimEnd()}…`;
}

export function CustomSectionView({
  section,
  isOwner,
  defaultAuthorName,
  onEditSection,
  onToggleHideSection,
  onDeleteSection,
  onPostCountChanged,
}: CustomSectionViewProps) {
  const [posts, setPosts] = useState<SectionPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [detailPost, setDetailPost] = useState<SectionPost | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<SectionPost | null>(null);
  const [savingPost, setSavingPost] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SectionPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPosts = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const items = await listSectionPosts(section.id);
        setPosts(items);
      } catch {
        setError('Could not load posts for this section.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [section.id],
  );

  useEffect(() => {
    setStatusFilter('all');
    setSearchQuery('');
    setDetailPost(null);
    void loadPosts();
  }, [loadPosts]);

  const counts = useMemo(() => {
    return {
      all: posts.length,
      published: posts.filter((p) => p.visibility === 'published').length,
      draft: posts.filter((p) => p.visibility === 'draft').length,
      archived: posts.filter((p) => p.visibility === 'archived').length,
    };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (statusFilter !== 'all' && post.visibility !== statusFilter) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.subtitle.toLowerCase().includes(q) ||
        post.tags.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q) ||
        post.content.toLowerCase().includes(q)
      );
    });
  }, [posts, searchQuery, statusFilter]);

  function openNewPost() {
    setEditingPost(null);
    setFormError(null);
    setFormOpen(true);
  }

  function openEditPost(post: SectionPost) {
    setDetailPost(null);
    setEditingPost(post);
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSavePost(input: SectionPostInput) {
    setSavingPost(true);
    setFormError(null);
    try {
      if (editingPost) {
        const updated = await updateSectionPost(editingPost.id, input);
        setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      } else {
        const created = await createSectionPost(section.id, input);
        setPosts((prev) => [created, ...prev]);
      }
      setFormOpen(false);
      setEditingPost(null);
      onPostCountChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save post.');
    } finally {
      setSavingPost(false);
    }
  }

  async function handleConfirmDeletePost() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSectionPost(deleteTarget.id);
      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      if (detailPost?.id === deleteTarget.id) setDetailPost(null);
      setDeleteTarget(null);
      onPostCountChanged();
    } catch {
      setError('Could not delete post. Please try again.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 sm:py-8">
      <EditorialPageHeader
        kicker={section.hidden ? 'Section · Archived / Hidden' : 'Section · Dispatches & Essays'}
        title={section.title}
        description={section.description}
        meta={
          <span className="inline-flex items-center gap-2">
            <span>
              {filteredPosts.length} {filteredPosts.length === 1 ? 'post' : 'posts'}
            </span>
            {section.hidden && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-bar)] text-[var(--text-muted)]">
                Hidden from readers
              </span>
            )}
          </span>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void loadPosts({ silent: true })}
              disabled={loading || refreshing}
              aria-label="Refresh posts"
              title="Refresh posts"
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {isOwner && (
              <>
                {onToggleHideSection && (
                  <button
                    type="button"
                    onClick={() => void onToggleHideSection(section)}
                    title={section.hidden ? 'Restore page to public navigation' : 'Hide / archive page from readers'}
                    className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {section.hidden ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {section.hidden ? 'Restore' : 'Archive'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEditSection(section)}
                  className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Edit section</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSection(section)}
                  aria-label="Delete section"
                  title="Delete section"
                  className="h-9 inline-flex items-center gap-1.5 px-3 text-xs sm:text-sm font-medium border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:bg-[var(--danger-hover-bg)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={openNewPost}
                  className="h-9 inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  New post
                </button>
              </>
            )}
          </>
        }
        tabs={
          isOwner ? (
            <div className="flex items-center gap-6 overflow-x-auto">
              {(
                [
                  { id: 'all' as StatusFilter, label: 'All', count: counts.all },
                  { id: 'published' as StatusFilter, label: 'Published', count: counts.published },
                  { id: 'draft' as StatusFilter, label: 'Drafts', count: counts.draft },
                  { id: 'archived' as StatusFilter, label: 'Archived', count: counts.archived },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`relative pb-3 pt-1 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                      active
                        ? 'text-[var(--text-primary)] font-medium'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {tab.count}
                    </span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 inset-x-0 h-[2px] bg-[var(--ember)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ) : undefined
        }
      />

      {error && (
        <div className="mt-4 p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
          {error}
        </div>
      )}

      <div className="py-4 border-b border-[var(--border-line)] flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${section.title.toLowerCase()}...`}
            className="w-full h-9 pl-9 pr-8 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="pt-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="border border-[var(--card-border)] bg-[var(--bg-surface)] overflow-hidden"
              >
                <div className="aspect-[16/10] skeleton-shimmer" />
                <div className="p-5 space-y-2.5">
                  <div className="h-5 w-4/5 skeleton-shimmer" />
                  <div className="h-3.5 w-full skeleton-shimmer" />
                  <div className="h-3 w-1/2 skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="border border-[var(--border-line)] bg-[var(--bg-section)] px-6 py-16 text-center">
            <FileText className="w-8 h-8 mx-auto text-[var(--text-muted)]" />
            <h2 className="mt-4 font-serif text-xl font-medium text-[var(--text-primary)]">
              {posts.length === 0 ? 'No posts yet' : 'No matching posts'}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
              {posts.length === 0
                ? isOwner
                  ? `Publish your first article, post, or note in ${section.title}.`
                  : `Nothing has been published in ${section.title} yet.`
                : 'Try adjusting your search or filter.'}
            </p>
            {posts.length === 0 && isOwner && (
              <button
                type="button"
                onClick={openNewPost}
                className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                New post
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPosts.map((post) => {
              const snippet = makeSnippet(post);
              const dateLabel = formatShortDate(post.publishedAt ?? post.updatedAt ?? post.createdAt);
              const minutes = estimateReadingMinutes(post.content);
              return (
                <article
                  key={post.id}
                  className="card-surface group bg-[var(--bg-surface)] border border-[var(--card-border)] hover:border-[var(--card-border-hover)] transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setDetailPost(post)}
                    className="flex-1 flex flex-col text-left cursor-pointer"
                  >
                    {post.coverImageUrl && (
                      <div className="relative border-b border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden">
                        <PortraitImage
                          src={post.coverImageUrl}
                          name={post.title}
                          aspectClass="aspect-[16/10]"
                          fallbackSrc={`/api/posts/${encodeURIComponent(post.id)}/portrait`}
                        />
                        {post.visibility !== 'published' && (
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-black/80 font-mono text-[10px] font-medium uppercase text-[var(--draft-text)]">
                            {post.visibility}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="p-5 flex-1 flex flex-col">
                      {!post.coverImageUrl && post.visibility !== 'published' && (
                        <span className="mb-2 inline-block self-start px-2 py-0.5 bg-[var(--bg-input)] border border-[var(--border-line)] font-mono text-[10px] font-medium uppercase text-[var(--draft-text)]">
                          {post.visibility}
                        </span>
                      )}

                      <h2 className="font-masthead text-xl font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors leading-[1.2] text-left">
                        {post.title}
                      </h2>

                      {snippet && (
                        <p className="mt-2.5 text-sm text-[var(--text-secondary)] leading-[1.58] line-clamp-3 editorial-justify">
                          {snippet}
                        </p>
                      )}

                      <div className="mt-auto pt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-[var(--text-muted)]">
                        {post.authorName && (
                          <span className="text-[var(--text-primary)]">{post.authorName}</span>
                        )}
                        {post.authorName && dateLabel && <span aria-hidden="true">·</span>}
                        {dateLabel && <span>{dateLabel}</span>}
                        <span aria-hidden="true">·</span>
                        <span>{minutes} min read</span>
                      </div>
                    </div>
                  </button>

                  {isOwner && (
                    <div className="px-4 py-2.5 border-t border-[var(--border-line)] flex items-center justify-end gap-1.5 bg-[var(--bg-bar)]">
                      <button
                        type="button"
                        onClick={() => openEditPost(post)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--danger-text)] hover:bg-[var(--danger-bg)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {detailPost && (
        <SectionPostDetailModal
          sectionTitle={section.title}
          post={detailPost}
          isOwner={isOwner}
          onClose={() => setDetailPost(null)}
          onEdit={openEditPost}
          onDelete={(post) => setDeleteTarget(post)}
        />
      )}

      {formOpen && (
        <SectionPostFormModal
          sectionTitle={section.title}
          defaultAuthorName={defaultAuthorName}
          initialPost={editingPost}
          saving={savingPost}
          serverError={formError}
          onClose={() => {
            setFormOpen(false);
            setEditingPost(null);
            setFormError(null);
          }}
          onSubmit={handleSavePost}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete "${deleteTarget.title}"?`}
          description={`This permanently removes the post from ${section.title}.`}
          confirmLabel="Delete"
          busy={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDeletePost()}
        />
      )}
    </section>
  );
}
