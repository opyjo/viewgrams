'use client';

import React, { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { LIST_PROJECTS } from '@/graphql/projectQueries';
import { ListProjectsResult } from '@/types/project';
import ProjectManagementModal from './ProjectManagementModal';
import { FolderOpen, Plus, ChevronDown, Loader2, Check } from 'lucide-react';

interface ProjectPickerProps {
    selectedProjectId: string | null | undefined;
    onSelectProject: (projectId: string | null) => void;
    disabled?: boolean;
    compact?: boolean;
}

export default function ProjectPicker({
    selectedProjectId,
    onSelectProject,
    disabled = false,
    compact = false,
}: ProjectPickerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);

    const { data, loading, refetch } = useQuery<ListProjectsResult>(LIST_PROJECTS, {
        fetchPolicy: 'cache-and-network',
        skip: disabled,
    });

    const projects = data?.listProjects?.items || [];
    const selectedProject = projects.find((p) => p.projectId === selectedProjectId);

    const handleSelect = (projectId: string | null) => {
        onSelectProject(projectId);
        setIsOpen(false);
    };

    const handleCreateNew = () => {
        setIsOpen(false);
        setModalOpen(true);
    };

    return (
        <>
            <div className="relative">
                {!compact && (
                    <label className="block text-[10px] font-semibold text-[var(--text-muted)] mb-1 uppercase tracking-[0.08em]">
                        Project
                    </label>
                )}
                <button
                    type="button"
                    onClick={() => setIsOpen((prev) => !prev)}
                    disabled={disabled || loading}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-inset)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors disabled:opacity-50"
                >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                        {loading ? (
                            <Loader2 size={13} className="animate-spin shrink-0 text-[var(--text-muted)]" />
                        ) : selectedProject ? (
                            <>
                                <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: selectedProject.color || '#0f766e' }}
                                />
                                <span className="text-xs font-medium truncate">{selectedProject.name}</span>
                            </>
                        ) : (
                            <>
                                <FolderOpen size={13} className="shrink-0 text-[var(--text-muted)]" />
                                <span className="text-xs text-[var(--text-muted)]">Uncategorized</span>
                            </>
                        )}
                    </div>
                    <ChevronDown
                        size={13}
                        className={`shrink-0 text-[var(--text-muted)] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                </button>

                {isOpen && !disabled && (
                    <>
                        <div className="fixed inset-0 z-20" onClick={() => setIsOpen(false)} />
                        <div className="absolute z-30 mt-1.5 w-full min-w-[200px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-lg)] p-1 max-h-64 overflow-y-auto custom-scrollbar fade-up">
                            <button
                                type="button"
                                onClick={() => handleSelect(null)}
                                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                            >
                                <span className="flex items-center gap-2">
                                    <FolderOpen size={13} className="text-[var(--text-muted)]" />
                                    <span>Uncategorized</span>
                                </span>
                                {!selectedProjectId && <Check size={13} className="text-[var(--accent)]" />}
                            </button>

                            {projects.length > 0 && (
                                <div className="border-t border-[var(--border-subtle)] my-1 pt-1">
                                    {projects.map((project) => {
                                        const active = project.projectId === selectedProjectId;
                                        return (
                                            <button
                                                key={project.projectId}
                                                type="button"
                                                onClick={() => handleSelect(project.projectId)}
                                                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                                            >
                                                <span className="flex items-center gap-2 min-w-0">
                                                    <span
                                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                                        style={{ backgroundColor: project.color || '#0f766e' }}
                                                    />
                                                    <span className="truncate">{project.name}</span>
                                                </span>
                                                {active && <Check size={13} className="text-[var(--accent)] shrink-0" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="border-t border-[var(--border-subtle)] mt-1 pt-1">
                                <button
                                    type="button"
                                    onClick={handleCreateNew}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
                                >
                                    <Plus size={13} />
                                    <span>Create new project</span>
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <ProjectManagementModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                onSuccess={() => refetch()}
            />
        </>
    );
}
