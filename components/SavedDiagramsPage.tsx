'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@apollo/client/react';
import Header from '@/components/ui/Header';
import Modal from '@/components/ui/Modal';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import AuthModal from '@/components/ui/AuthModal';
import { sanitizeSvg } from '@/lib/sanitize';
import { CREATE_DIAGRAM, DELETE_DIAGRAM } from '@/graphql/mutations';
import { LIST_DIAGRAMS, SEARCH_DIAGRAMS } from '@/graphql/queries';
import { LIST_PROJECTS } from '@/graphql/projectQueries';
import {
    AlertCircle,
    ArrowUpDown,
    Clock,
    Copy,
    ExternalLink,
    FilePlus2,
    Files,
    Loader2,
    LogIn,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import ProjectSidebar from '@/components/projects/ProjectSidebar';
import type {
    DiagramSummary,
    ListDiagramsResult,
    SearchDiagramsResult,
    CreateDiagramInput,
    CreateDiagramResult,
} from '@/types/diagram';
import type { Project } from '@/types/project';

interface ListProjectsResult {
    listProjects: {
        items: Project[];
    };
}

type SortKey = 'updated' | 'title';

function formatRelativeDate(value?: string) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;

    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function SavedDiagramsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState<SortKey>('updated');
    const debouncedSearch = useDebounce(searchTerm, 350);

    const { session, authOpen, openAuth, closeAuth, setSession, signOut } = useAuth();
    const { toast } = useToast();

    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [diagramToDelete, setDiagramToDelete] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

    useEffect(() => {
        const projectParam = searchParams.get('project');
        if (projectParam) {
            setSelectedProjectId(projectParam);
        } else {
            setSelectedProjectId(null);
        }
    }, [searchParams]);

    const { data: projectsData } = useQuery<ListProjectsResult>(LIST_PROJECTS, {
        skip: !session,
    });

    const projectMap = useMemo(() => {
        const map: Record<string, { name: string; color: string | null }> = {};
        if (projectsData?.listProjects?.items) {
            projectsData.listProjects.items.forEach((p) => {
                map[p.projectId] = { name: p.name, color: p.color || null };
            });
        }
        return map;
    }, [projectsData]);

    const { data: allDiagramsData } = useQuery<ListDiagramsResult, { limit: number }>(LIST_DIAGRAMS, {
        variables: { limit: 200 },
        skip: !session,
        fetchPolicy: 'cache-and-network',
    });

    const {
        data: listData,
        loading: listLoading,
        refetch: refetchList,
        fetchMore,
    } = useQuery<ListDiagramsResult, { limit: number; nextToken?: string | null; projectId?: string | null }>(
        LIST_DIAGRAMS,
        {
            variables: {
                limit: 24,
                projectId: selectedProjectId && selectedProjectId !== 'uncategorized' ? selectedProjectId : undefined,
            },
            skip: !session || debouncedSearch.trim().length > 0,
            fetchPolicy: 'network-only',
        }
    );

    const {
        data: searchData,
        loading: searchLoading,
        refetch: refetchSearch,
    } = useQuery<SearchDiagramsResult, { searchTerm: string; projectId?: string | null }>(SEARCH_DIAGRAMS, {
        variables: {
            searchTerm: debouncedSearch.trim(),
            projectId: selectedProjectId && selectedProjectId !== 'uncategorized' ? selectedProjectId : undefined,
        },
        skip: !session || debouncedSearch.trim().length === 0,
        fetchPolicy: 'network-only',
    });

    const [deleteDiagram] = useMutation(DELETE_DIAGRAM);
    const [createDiagram] = useMutation<CreateDiagramResult, { input: CreateDiagramInput }>(CREATE_DIAGRAM);

    const nextToken = listData?.listDiagrams?.nextToken || null;

    const diagrams = useMemo<DiagramSummary[]>(() => {
        let items: DiagramSummary[] = [];

        if (debouncedSearch.trim().length > 0) {
            items = searchData?.searchDiagrams ?? [];
        } else {
            items = listData?.listDiagrams?.items ?? [];
        }

        if (selectedProjectId === 'uncategorized') {
            items = items.filter((d) => !d.projectId);
        }

        const copy = [...items];
        if (sortBy === 'title') {
            copy.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
        } else {
            copy.sort((a, b) => {
                const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
                const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
                return timeB - timeA;
            });
        }
        return copy;
    }, [debouncedSearch, listData, searchData, selectedProjectId, sortBy]);

    const handleAuthSuccess = (newSession: typeof session) => {
        if (newSession) setSession(newSession);
        closeAuth();
    };

    const handleDelete = (id: string) => {
        if (!session) return;
        setDiagramToDelete(id);
        setDeleteConfirmOpen(true);
    };

    const confirmDelete = async () => {
        if (!session || !diagramToDelete) return;
        setDeleteConfirmOpen(false);

        try {
            setActionError(null);
            await deleteDiagram({ variables: { id: diagramToDelete } });
            if (debouncedSearch.trim().length > 0) {
                await refetchSearch();
            } else {
                await refetchList();
            }
            toast('Diagram deleted');
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to delete diagram.';
            setActionError(message);
            toast(message, 'error');
        } finally {
            setDiagramToDelete(null);
        }
    };

    const handleOpenDiagram = (id: string) => {
        router.push(`/?diagram=${id}`);
    };

    const handleDuplicate = async (diagram: DiagramSummary) => {
        if (!session) return;
        try {
            const input: CreateDiagramInput = {
                title: `${diagram.title} (copy)`,
                description: diagram.description || null,
                code: '',
                svgPreview: diagram.svgPreview || null,
                projectId: diagram.projectId || null,
            };
            await createDiagram({ variables: { input } });
            toast('Diagram duplicated');
            await refetchList();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to duplicate diagram.';
            toast(message, 'error');
        }
    };

    const handleLoadMore = () => {
        if (!nextToken) return;
        fetchMore({
            variables: { nextToken },
        });
    };

    const handleSelectProject = (projectId: string | null) => {
        setSelectedProjectId(projectId);
        const params = new URLSearchParams();
        if (projectId) {
            params.set('project', projectId);
        }
        const query = params.toString();
        router.push(`/diagrams${query ? `?${query}` : ''}`);
    };

    const { diagramCounts, totalCount } = useMemo(() => {
        const all = allDiagramsData?.listDiagrams?.items || [];
        const counts: Record<string, number> = {};

        all.forEach((diagram) => {
            if (!diagram.projectId) {
                counts['uncategorized'] = (counts['uncategorized'] || 0) + 1;
            } else {
                counts[diagram.projectId] = (counts[diagram.projectId] || 0) + 1;
            }
        });

        return { diagramCounts: counts, totalCount: all.length };
    }, [allDiagramsData]);

    const activeSectionTitle =
        selectedProjectId === null
            ? 'All Diagrams'
            : selectedProjectId === 'uncategorized'
            ? 'Uncategorized'
            : projectMap[selectedProjectId]?.name || 'Project Diagrams';

    return (
        <div className="flex flex-col min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
            <Header
                onSignOut={signOut}
                onSignIn={openAuth}
                userEmail={session?.email || null}
                status={session ? 'connected' : 'offline'}
                activePage="diagrams"
                showEditorActions={false}
            />

            <div className="flex flex-1 min-h-0">
                {session && (
                    <div className="hidden md:flex">
                        <ProjectSidebar
                            selectedProjectId={selectedProjectId}
                            onSelectProject={handleSelectProject}
                            diagramCounts={diagramCounts}
                            totalCount={totalCount}
                        />
                    </div>
                )}

                <main className="flex-1 px-4 md:px-8 py-7 md:py-9 overflow-y-auto">
                    <div className="mx-auto max-w-6xl">
                        {/* Page Header */}
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 fade-up">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)] mb-1">
                                    Diagram Library
                                </p>
                                <div className="flex items-center gap-3">
                                    <h1 className="text-2xl md:text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                                        {activeSectionTitle}
                                    </h1>
                                    {session && (
                                        <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                                            {diagrams.length}
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs md:text-sm text-[var(--text-secondary)] mt-1">
                                    Search, organize, and open your saved Mermaid architecture diagrams.
                                </p>
                            </div>

                            <button
                                id="library-new-diagram-btn"
                                type="button"
                                onClick={() => router.push('/')}
                                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-xl bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)] text-xs font-semibold shadow-[var(--shadow-xs)] transition-all shrink-0 self-start sm:self-auto"
                            >
                                <Plus size={15} />
                                <span>New Diagram</span>
                            </button>
                        </div>

                        {/* Mobile Project Filter */}
                        {session && (
                            <div className="md:hidden mb-4">
                                <select
                                    aria-label="Filter by project"
                                    value={selectedProjectId || ''}
                                    onChange={(e) => handleSelectProject(e.target.value || null)}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-xs font-medium text-[var(--text-primary)]"
                                >
                                    <option value="">All Diagrams</option>
                                    <option value="uncategorized">Uncategorized</option>
                                    {projectsData?.listProjects?.items?.map((p) => (
                                        <option key={p.projectId} value={p.projectId}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {!session ? (
                            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)] p-8 md:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 fade-up">
                                <div className="max-w-md">
                                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                                        Sign in to access your cloud library
                                    </h2>
                                    <p className="text-xs md:text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                                        Save diagrams across sessions, group them into color-coded projects, and search your archive instantly.
                                    </p>
                                </div>
                                <button
                                    id="library-signin-cta"
                                    type="button"
                                    onClick={openAuth}
                                    className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)] text-xs font-semibold transition-all shrink-0"
                                >
                                    <LogIn size={14} />
                                    <span>Sign in</span>
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-5">
                                {/* Search & Sort Bar */}
                                <div className="flex flex-col sm:flex-row gap-2.5 fade-up">
                                    <div className="relative flex-1">
                                        <Search
                                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                                            size={15}
                                        />
                                        <input
                                            id="library-search-input"
                                            type="text"
                                            placeholder="Search diagrams by title or description..."
                                            value={searchTerm}
                                            onChange={(event) => setSearchTerm(event.target.value)}
                                            className="w-full h-10 pl-10 pr-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] shadow-[var(--shadow-xs)] transition-colors"
                                        />
                                        {searchTerm && (
                                            <button
                                                type="button"
                                                onClick={() => setSearchTerm('')}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                                                aria-label="Clear search"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2 h-10 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-xs)] shrink-0">
                                        <ArrowUpDown size={13} className="text-[var(--text-muted)]" />
                                        <select
                                            id="library-sort-select"
                                            aria-label="Sort diagrams"
                                            value={sortBy}
                                            onChange={(e) => setSortBy(e.target.value as SortKey)}
                                            className="bg-transparent text-xs font-medium text-[var(--text-primary)] pr-1 cursor-pointer focus:outline-none"
                                        >
                                            <option value="updated" className="bg-[var(--bg-surface)]">
                                                Recently updated
                                            </option>
                                            <option value="title" className="bg-[var(--bg-surface)]">
                                                Title A–Z
                                            </option>
                                        </select>
                                    </div>
                                </div>

                                {actionError && (
                                    <div className="flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]">
                                        <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                        <span>{actionError}</span>
                                    </div>
                                )}

                                {/* Diagrams Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 fade-up">
                                    {(listLoading || searchLoading) && (
                                        <div className="flex items-center justify-center gap-2 text-xs text-[var(--text-muted)] py-12 sm:col-span-2 lg:col-span-3">
                                            <Loader2 size={16} className="animate-spin text-[var(--accent)]" />
                                            <span>Loading diagrams…</span>
                                        </div>
                                    )}

                                    {!listLoading && !searchLoading && diagrams.length === 0 && (
                                        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-12 text-center sm:col-span-2 lg:col-span-3">
                                            <div className="flex flex-col items-center gap-3.5 max-w-xs mx-auto">
                                                <div className="w-12 h-12 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)]">
                                                    <FilePlus2 size={22} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                                                        {searchTerm ? 'No matching diagrams' : 'No diagrams here yet'}
                                                    </p>
                                                    <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                                                        {searchTerm
                                                            ? 'Try adjusting your search query or switching project filters.'
                                                            : 'Open the studio to draft your first Mermaid diagram and save it to your library.'}
                                                    </p>
                                                </div>
                                                {!searchTerm && (
                                                    <button
                                                        type="button"
                                                        onClick={() => router.push('/')}
                                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)] text-xs font-semibold transition-all mt-1"
                                                    >
                                                        <Plus size={14} />
                                                        <span>Create diagram</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {diagrams.map((diagram) => (
                                        <article
                                            key={diagram.id}
                                            onClick={() => handleOpenDiagram(diagram.id)}
                                            onKeyDown={(event) => {
                                                if (event.key === 'Enter' || event.key === ' ') {
                                                    event.preventDefault();
                                                    handleOpenDiagram(diagram.id);
                                                }
                                            }}
                                            role="button"
                                            tabIndex={0}
                                            className="group flex flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] transition-all overflow-hidden cursor-pointer"
                                        >
                                            {/* SVG Preview Frame */}
                                            <div className="relative h-36 bg-[var(--bg-canvas)] border-b border-[var(--border-subtle)] p-3 flex items-center justify-center overflow-hidden">
                                                {diagram.svgPreview ? (
                                                    <div
                                                        className="w-full h-full rounded-xl bg-white p-2.5 border border-[#e6e4dc] flex items-center justify-center overflow-hidden [&>svg]:max-w-full [&>svg]:max-h-full [&>svg]:w-auto [&>svg]:h-auto"
                                                        dangerouslySetInnerHTML={{
                                                            __html: sanitizeSvg(diagram.svgPreview),
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="text-[var(--text-muted)] opacity-35">
                                                        <Files size={36} strokeWidth={1.5} />
                                                    </div>
                                                )}

                                                {/* Hover Quick Actions */}
                                                <div className="absolute top-2.5 right-2.5 flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface-elevated)]/95 backdrop-blur-sm border border-[var(--border-default)] shadow-[var(--shadow-sm)] opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                                    <button
                                                        type="button"
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            handleDuplicate(diagram);
                                                        }}
                                                        className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
                                                        title="Duplicate diagram"
                                                        aria-label="Duplicate diagram"
                                                    >
                                                        <Copy size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            handleOpenDiagram(diagram.id);
                                                        }}
                                                        className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                                                        title="Open in studio"
                                                        aria-label="Open in studio"
                                                    >
                                                        <ExternalLink size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            handleDelete(diagram.id);
                                                        }}
                                                        className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                                                        title="Delete diagram"
                                                        aria-label="Delete diagram"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Card Meta */}
                                            <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                                                <div>
                                                    <h3 className="text-sm font-semibold text-[var(--text-primary)] line-clamp-1 group-hover:text-[var(--accent)] transition-colors">
                                                        {diagram.title}
                                                    </h3>
                                                    {diagram.description ? (
                                                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2 mt-1 leading-relaxed">
                                                            {diagram.description}
                                                        </p>
                                                    ) : (
                                                        <p className="text-xs text-[var(--text-muted)] mt-1">
                                                            No description
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
                                                    <span className="inline-flex items-center gap-1.5 font-mono">
                                                        <Clock size={11} />
                                                        {formatRelativeDate(diagram.updatedAt || diagram.createdAt)}
                                                    </span>
                                                    {diagram.projectId && projectMap[diagram.projectId] && (
                                                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] max-w-[130px]">
                                                            <span
                                                                className="w-2 h-2 rounded-full shrink-0"
                                                                style={{
                                                                    backgroundColor:
                                                                        projectMap[diagram.projectId].color || '#0f766e',
                                                                }}
                                                            />
                                                            <span className="truncate font-medium">
                                                                {projectMap[diagram.projectId].name}
                                                            </span>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </article>
                                    ))}
                                </div>

                                {nextToken && !searchLoading && debouncedSearch.trim().length === 0 && (
                                    <div className="flex justify-center pt-4">
                                        <button
                                            type="button"
                                            onClick={handleLoadMore}
                                            className="px-5 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-all"
                                        >
                                            Load more diagrams
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            <AuthModal open={authOpen} onClose={closeAuth} onAuthSuccess={handleAuthSuccess} />

            <Modal
                open={deleteConfirmOpen}
                onClose={() => {
                    setDeleteConfirmOpen(false);
                    setDiagramToDelete(null);
                }}
                title="Delete diagram"
                subtitle="This action permanently removes the diagram from your workspace."
            >
                <div className="flex gap-2 justify-end pt-1">
                    <button
                        type="button"
                        onClick={() => {
                            setDeleteConfirmOpen(false);
                            setDiagramToDelete(null);
                        }}
                        className="px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={confirmDelete}
                        className="px-4 py-2 rounded-xl bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white text-xs font-semibold transition-colors"
                    >
                        Delete diagram
                    </button>
                </div>
            </Modal>
        </div>
    );
}
