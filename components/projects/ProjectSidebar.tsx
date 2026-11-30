'use client';

import React, { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { LIST_PROJECTS } from '@/graphql/projectQueries';
import { ListProjectsResult, Project } from '@/types/project';
import ProjectManagementModal from './ProjectManagementModal';
import { FolderOpen, Layers, Plus, Settings2, Loader2 } from 'lucide-react';

interface ProjectSidebarProps {
    selectedProjectId: string | null;
    onSelectProject: (projectId: string | null) => void;
    diagramCounts?: Record<string, number>;
    totalCount?: number;
}

export default function ProjectSidebar({
    selectedProjectId,
    onSelectProject,
    diagramCounts = {},
    totalCount,
}: ProjectSidebarProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);

    const { data, loading, error, refetch } = useQuery<ListProjectsResult>(LIST_PROJECTS, {
        fetchPolicy: 'cache-and-network',
    });

    const projects = data?.listProjects?.items || [];

    const handleEditProject = (e: React.MouseEvent, project: Project) => {
        e.stopPropagation();
        setEditingProject(project);
        setModalOpen(true);
    };

    const handleCreateProject = () => {
        setEditingProject(null);
        setModalOpen(true);
    };

    const uncategorizedCount = diagramCounts['uncategorized'] || 0;

    return (
        <>
            <aside className="w-64 h-full bg-[var(--bg-surface)] border-r border-[var(--border-default)] flex flex-col shrink-0">
                <div className="px-4 pt-5 pb-3 flex items-center justify-between">
                    <h2 className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.1em]">
                        Workspace
                    </h2>
                    <button
                        type="button"
                        onClick={handleCreateProject}
                        className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                        title="Create project"
                        aria-label="Create project"
                    >
                        <Plus size={14} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar px-2.5 pb-4">
                    {/* All Diagrams */}
                    <button
                        type="button"
                        onClick={() => onSelectProject(null)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all mb-1 text-left ${
                            selectedProjectId === null
                                ? 'bg-[var(--ink-btn)] text-[var(--ink-btn-fg)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                        }`}
                    >
                        <div className="flex items-center gap-2.5">
                            <Layers size={15} strokeWidth={1.75} />
                            <span className="text-xs font-semibold">All Diagrams</span>
                        </div>
                        {typeof totalCount === 'number' && totalCount > 0 && (
                            <span
                                className={`text-[11px] font-mono px-1.5 py-0.5 rounded-md ${
                                    selectedProjectId === null
                                        ? 'bg-white/15 text-[var(--ink-btn-fg)]'
                                        : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                                }`}
                            >
                                {totalCount}
                            </span>
                        )}
                    </button>

                    {/* Uncategorized */}
                    <button
                        type="button"
                        onClick={() => onSelectProject('uncategorized')}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all mb-4 text-left ${
                            selectedProjectId === 'uncategorized'
                                ? 'bg-[var(--ink-btn)] text-[var(--ink-btn-fg)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                        }`}
                    >
                        <div className="flex items-center gap-2.5">
                            <FolderOpen size={15} strokeWidth={1.75} />
                            <span className="text-xs font-semibold">Uncategorized</span>
                        </div>
                        {uncategorizedCount > 0 && (
                            <span
                                className={`text-[11px] font-mono px-1.5 py-0.5 rounded-md ${
                                    selectedProjectId === 'uncategorized'
                                        ? 'bg-white/15 text-[var(--ink-btn-fg)]'
                                        : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                                }`}
                            >
                                {uncategorizedCount}
                            </span>
                        )}
                    </button>

                    {/* Projects Section Header */}
                    <div className="px-3 mb-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                            Projects
                        </p>
                    </div>

                    {loading && projects.length === 0 && (
                        <div className="flex items-center justify-center py-6 text-[var(--text-muted)]">
                            <Loader2 size={16} className="animate-spin" />
                        </div>
                    )}

                    {error && (
                        <div className="mx-1 px-3 py-2.5 text-xs text-[var(--danger)] bg-[var(--danger-soft)] rounded-xl border border-[var(--danger-border)]">
                            <p className="font-semibold mb-0.5">Unable to load projects</p>
                            <p className="opacity-80 text-[11px]">{error.message}</p>
                        </div>
                    )}

                    {!loading && !error && projects.length === 0 && (
                        <p className="px-3 py-2 text-xs text-[var(--text-muted)]">
                            No projects yet. Create one to group diagrams.
                        </p>
                    )}

                    {projects.map((project) => {
                        const count = diagramCounts[project.projectId] || project.diagramCount || 0;
                        const isSelected = selectedProjectId === project.projectId;
                        return (
                            <div
                                key={project.projectId}
                                role="button"
                                tabIndex={0}
                                onClick={() => onSelectProject(project.projectId)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        onSelectProject(project.projectId);
                                    }
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all mb-1 group cursor-pointer ${
                                    isSelected
                                        ? 'bg-[var(--ink-btn)] text-[var(--ink-btn-fg)] shadow-[var(--shadow-xs)]'
                                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                                }`}
                            >
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: project.color || '#0f766e' }}
                                    />
                                    <span className="text-xs font-medium truncate">{project.name}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    {count > 0 && (
                                        <span
                                            className={`text-[11px] font-mono px-1.5 py-0.5 rounded-md ${
                                                isSelected
                                                    ? 'bg-white/15 text-[var(--ink-btn-fg)]'
                                                    : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                                            }`}
                                        >
                                            {count}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={(e) => handleEditProject(e, project)}
                                        className={`opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-1 rounded-md ${
                                            isSelected ? 'hover:bg-white/15' : 'hover:bg-[var(--bg-active)]'
                                        }`}
                                        aria-label={`Edit ${project.name}`}
                                        title="Edit project"
                                    >
                                        <Settings2 size={13} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Create New Project Footer */}
                <div className="p-3 border-t border-[var(--border-subtle)]">
                    <button
                        type="button"
                        onClick={handleCreateProject}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-inset)] hover:bg-[var(--bg-hover)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] transition-all"
                    >
                        <Plus size={14} className="text-[var(--accent)]" />
                        <span>New Project</span>
                    </button>
                </div>
            </aside>

            <ProjectManagementModal
                open={modalOpen}
                onClose={() => {
                    setModalOpen(false);
                    setEditingProject(null);
                }}
                project={editingProject}
                onSuccess={() => refetch()}
            />
        </>
    );
}
