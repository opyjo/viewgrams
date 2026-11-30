'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { useMutation } from '@apollo/client/react';
import { CREATE_PROJECT, UPDATE_PROJECT, DELETE_PROJECT } from '@/graphql/projectMutations';
import { LIST_PROJECTS } from '@/graphql/projectQueries';
import { Project, CreateProjectInput, UpdateProjectInput } from '@/types/project';
import { useToast } from '@/components/ui/Toast';
import { Trash2, Loader2, AlertCircle } from 'lucide-react';

interface ProjectManagementModalProps {
    open: boolean;
    onClose: () => void;
    project?: Project | null;
    onSuccess?: () => void;
}

const PRESET_COLORS = [
    '#0f766e', // teal
    '#2563eb', // blue
    '#059669', // emerald
    '#d97706', // amber
    '#dc2626', // red
    '#ea580c', // terracotta
    '#0284c7', // sky
    '#475569', // slate
];

function ProjectForm({
    project,
    onClose,
    onSuccess,
}: {
    project?: Project | null;
    onClose: () => void;
    onSuccess?: () => void;
}) {
    const [name, setName] = useState(project?.name || '');
    const [description, setDescription] = useState(project?.description || '');
    const [color, setColor] = useState(project?.color || PRESET_COLORS[0]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const { toast } = useToast();

    const isEditing = !!project;

    const [createProject, { loading: createLoading }] = useMutation(CREATE_PROJECT, {
        refetchQueries: [{ query: LIST_PROJECTS }],
        onCompleted: () => {
            toast('Project created');
            onSuccess?.();
            onClose();
        },
        onError: (error) => {
            console.error('Error creating project:', error);
            setFormError(error.message || 'Failed to create project.');
        },
    });

    const [updateProject, { loading: updateLoading }] = useMutation(UPDATE_PROJECT, {
        refetchQueries: [{ query: LIST_PROJECTS }],
        onCompleted: () => {
            toast('Project updated');
            onSuccess?.();
            onClose();
        },
        onError: (error) => {
            console.error('Error updating project:', error);
            setFormError(error.message || 'Failed to update project.');
        },
    });

    const [deleteProject, { loading: deleteLoading }] = useMutation(DELETE_PROJECT, {
        refetchQueries: [{ query: LIST_PROJECTS }],
        onCompleted: () => {
            toast('Project deleted');
            onSuccess?.();
            onClose();
        },
        onError: (error) => {
            console.error('Error deleting project:', error);
            if (error.message.includes('diagramCount')) {
                setFormError('Cannot delete a project containing diagrams. Move them to Uncategorized first.');
            } else {
                setFormError(error.message || 'Failed to delete project.');
            }
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);

        if (!name.trim()) {
            setFormError('Project name is required.');
            return;
        }

        if (isEditing && project) {
            const input: UpdateProjectInput = {
                projectId: project.projectId,
                name: name.trim(),
                description: description.trim() || null,
                color,
            };
            await updateProject({ variables: { input } });
        } else {
            const input: CreateProjectInput = {
                name: name.trim(),
                description: description.trim() || null,
                color,
            };
            await createProject({ variables: { input } });
        }
    };

    const handleDelete = async () => {
        if (!project) return;
        setFormError(null);

        if (!showDeleteConfirm) {
            setShowDeleteConfirm(true);
            return;
        }

        await deleteProject({ variables: { projectId: project.projectId } });
    };

    const loading = createLoading || updateLoading || deleteLoading;

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-xs text-[var(--danger)]">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{formError}</span>
                </div>
            )}

            <div>
                <label
                    htmlFor="project-name"
                    className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] mb-1.5"
                >
                    Project Name <span className="text-[var(--danger)]">*</span>
                </label>
                <input
                    id="project-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-inset)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] transition-colors"
                    placeholder="e.g. Payments Platform"
                    disabled={loading}
                    required
                />
            </div>

            <div>
                <label
                    htmlFor="project-description"
                    className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] mb-1.5"
                >
                    Description
                </label>
                <textarea
                    id="project-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-inset)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] transition-colors resize-none"
                    placeholder="Optional scope or team notes"
                    rows={3}
                    disabled={loading}
                />
            </div>

            <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] mb-2">
                    Color Marker
                </label>
                <div className="flex gap-2 flex-wrap">
                    {PRESET_COLORS.map((presetColor) => (
                        <button
                            key={presetColor}
                            type="button"
                            onClick={() => setColor(presetColor)}
                            className={`w-7 h-7 rounded-full transition-transform ${
                                color === presetColor
                                    ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface-elevated)] scale-110'
                                    : 'opacity-80 hover:opacity-100 hover:scale-105'
                            }`}
                            style={{ backgroundColor: presetColor }}
                            disabled={loading}
                            aria-label={`Select color ${presetColor}`}
                        />
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-[var(--border-subtle)]">
                {isEditing && project && (
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={loading}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                            showDeleteConfirm
                                ? 'bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white'
                                : 'bg-[var(--danger-soft)] hover:bg-[var(--danger)] hover:text-white text-[var(--danger)]'
                        } disabled:opacity-50`}
                    >
                        {deleteLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        {showDeleteConfirm ? 'Confirm delete' : 'Delete'}
                    </button>
                )}

                <div className="flex-1" />

                <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="px-3.5 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] transition-colors disabled:opacity-50"
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)] text-xs font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                    {(createLoading || updateLoading) && <Loader2 size={14} className="animate-spin" />}
                    {isEditing ? 'Save changes' : 'Create project'}
                </button>
            </div>
        </form>
    );
}

export default function ProjectManagementModal({
    open,
    onClose,
    project,
    onSuccess,
}: ProjectManagementModalProps) {
    const isEditing = !!project;

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={isEditing ? 'Edit project' : 'Create project'}
            subtitle={
                isEditing
                    ? 'Update project details or color label.'
                    : 'Group related architecture diagrams together.'
            }
        >
            <ProjectForm
                key={project?.projectId ?? 'create-project'}
                project={project}
                onClose={onClose}
                onSuccess={onSuccess}
            />
        </Modal>
    );
}
