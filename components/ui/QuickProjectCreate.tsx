'use client';

import React, { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { CREATE_PROJECT } from '@/graphql/projectMutations';
import { LIST_PROJECTS } from '@/graphql/projectQueries';
import { CreateProjectInput } from '@/types/project';
import { useToast } from '@/components/ui/Toast';
import { Plus, Loader2, Check, FolderPlus } from 'lucide-react';

const PRESET_COLORS = [
    '#0f766e', // teal
    '#2563eb', // blue
    '#059669', // emerald
    '#d97706', // amber
    '#dc2626', // crimson
    '#ea580c', // terracotta
];

export default function QuickProjectCreate() {
    const [isExpanded, setIsExpanded] = useState(false);
    const [name, setName] = useState('');
    const [color, setColor] = useState(PRESET_COLORS[0]);
    const [justCreated, setJustCreated] = useState(false);
    const { toast } = useToast();

    const [createProject, { loading }] = useMutation(CREATE_PROJECT, {
        refetchQueries: [{ query: LIST_PROJECTS }],
        onCompleted: () => {
            setName('');
            setColor(PRESET_COLORS[0]);
            setJustCreated(true);
            toast('Project created');
            setTimeout(() => {
                setJustCreated(false);
                setIsExpanded(false);
            }, 1200);
        },
        onError: (error) => {
            console.error('Error creating project:', error);
            toast(error.message || 'Failed to create project', 'error');
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;

        const input: CreateProjectInput = {
            name: name.trim(),
            color,
        };

        await createProject({ variables: { input } });
    };

    if (!isExpanded) {
        return (
            <button
                type="button"
                onClick={() => setIsExpanded(true)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-inset)] hover:bg-[var(--bg-hover)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] transition-all"
            >
                <FolderPlus size={14} className="text-[var(--accent)]" />
                <span>New Project</span>
            </button>
        );
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="rounded-xl p-3 border border-[var(--border-default)] bg-[var(--bg-inset)] space-y-2.5 fade-up"
        >
            {justCreated ? (
                <div className="flex items-center justify-center gap-2 py-2.5 text-[var(--success)]">
                    <Check size={15} />
                    <span className="text-xs font-semibold">Project created</span>
                </div>
            ) : (
                <>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Project name..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] transition-colors"
                        disabled={loading}
                        autoFocus
                    />

                    <div className="flex items-center gap-1.5">
                        {PRESET_COLORS.map((presetColor) => (
                            <button
                                key={presetColor}
                                type="button"
                                onClick={() => setColor(presetColor)}
                                className={`w-5 h-5 rounded-full transition-transform ${
                                    color === presetColor
                                        ? 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-inset)] scale-105'
                                        : 'opacity-80 hover:opacity-100 hover:scale-105'
                                }`}
                                style={{ backgroundColor: presetColor }}
                                disabled={loading}
                                aria-label={`Pick color ${presetColor}`}
                            />
                        ))}
                    </div>

                    <div className="flex gap-1.5 pt-0.5">
                        <button
                            type="button"
                            onClick={() => {
                                setIsExpanded(false);
                                setName('');
                            }}
                            disabled={loading}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-secondary)] transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !name.trim()}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)] text-xs font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                        >
                            {loading ? (
                                <Loader2 size={12} className="animate-spin" />
                            ) : (
                                <Plus size={12} />
                            )}
                            <span>{loading ? 'Saving' : 'Create'}</span>
                        </button>
                    </div>
                </>
            )}
        </form>
    );
}
