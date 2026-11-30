'use client';

import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import ProjectPicker from '@/components/projects/ProjectPicker';
import MermaidCodeMirror from './MermaidCodeMirror';
import { Check, ChevronDown, Code2, Copy, SlidersHorizontal } from 'lucide-react';

interface CodeEditorProps {
    value: string;
    onChange: (value: string) => void;
    title: string;
    description: string;
    projectId?: string | null;
    onTitleChange: (value: string) => void;
    onDescriptionChange: (value: string) => void;
    onProjectIdChange: (value: string | null) => void;
    onSave?: () => void;
    onExport?: () => void;
    onNew?: () => void;
    canPickProject?: boolean;
    isDirty?: boolean;
    className?: string;
}

export default function CodeEditor({
    value,
    onChange,
    title,
    description,
    projectId,
    onTitleChange,
    onDescriptionChange,
    onProjectIdChange,
    onSave,
    onExport,
    onNew,
    canPickProject = true,
    isDirty = false,
    className,
}: CodeEditorProps) {
    const [metaOpen, setMetaOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [cursor, setCursor] = useState({ line: 1, col: 1 });

    const lineCount = useMemo(() => (value ? value.split('\n').length : 1), [value]);

    const handleCopyCode = async () => {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            // ignore clipboard failure
        }
    };

    const hasMetadata = Boolean(title.trim() || description.trim() || projectId);

    return (
        <div
            className={cn(
                'flex flex-col h-full bg-[var(--bg-surface)] text-[var(--text-primary)] overflow-hidden rounded-2xl border border-[var(--border-default)] shadow-[var(--shadow-sm)]',
                className
            )}
        >
            {/* Compact Editor Header */}
            <div className="h-11 px-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                    <Code2 size={14} className="text-[var(--accent)] shrink-0" />
                    <span className="text-xs font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                        Source
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                        mermaid
                    </span>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        id="editor-details-toggle"
                        type="button"
                        onClick={() => setMetaOpen((prev) => !prev)}
                        className={cn(
                            'flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-medium transition-colors',
                            metaOpen
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                        )}
                        aria-expanded={metaOpen}
                    >
                        <SlidersHorizontal size={12} />
                        <span>Details</span>
                        {hasMetadata && !metaOpen && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                        )}
                        <ChevronDown
                            size={11}
                            className={`transition-transform ${metaOpen ? 'rotate-180' : ''}`}
                        />
                    </button>

                    <button
                        id="editor-copy-code-btn"
                        type="button"
                        onClick={handleCopyCode}
                        className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                        title="Copy Mermaid source"
                        aria-label="Copy Mermaid source"
                    >
                        {copied ? <Check size={13} className="text-[var(--success)]" /> : <Copy size={13} />}
                    </button>
                </div>
            </div>

            {/* Collapsible Metadata Inspector Drawer */}
            {metaOpen && (
                <div className="px-3.5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] space-y-2.5 shrink-0 fade-up">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                            <label
                                htmlFor="diagram-title-field"
                                className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] mb-1"
                            >
                                Title
                            </label>
                            <input
                                id="diagram-title-field"
                                value={title}
                                onChange={(e) => onTitleChange(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] transition-colors"
                                placeholder="Untitled diagram"
                            />
                        </div>
                        <div>
                            <ProjectPicker
                                selectedProjectId={projectId}
                                onSelectProject={onProjectIdChange}
                                disabled={!canPickProject}
                            />
                        </div>
                    </div>
                    <div>
                        <label
                            htmlFor="diagram-description-field"
                            className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] mb-1"
                        >
                            Description
                        </label>
                        <input
                            id="diagram-description-field"
                            value={description}
                            onChange={(e) => onDescriptionChange(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] transition-colors"
                            placeholder="Optional context or architecture notes"
                        />
                    </div>
                </div>
            )}

            {/* Main CodeMirror Workspace */}
            <div className="flex-1 overflow-hidden bg-[var(--bg-surface)]">
                <MermaidCodeMirror
                    value={value}
                    onChange={onChange}
                    onSave={onSave}
                    onExport={onExport}
                    onNew={onNew}
                    onCursorChange={setCursor}
                />
            </div>

            {/* Subtle Code Status Footer */}
            <div className="h-8 px-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] flex items-center justify-between text-[11px] text-[var(--text-muted)] shrink-0">
                <div className="flex items-center gap-3 font-mono">
                    <span>
                        Ln {cursor.line}, Col {cursor.col}
                    </span>
                    <span className="opacity-40">&middot;</span>
                    <span>{lineCount} {lineCount === 1 ? 'line' : 'lines'}</span>
                </div>
                <div className="flex items-center gap-2">
                    {isDirty && (
                        <span className="text-[11px] font-medium text-[var(--warning)]">Modified</span>
                    )}
                    <span className="hidden sm:inline-flex items-center gap-1">
                        <kbd className="kbd-tag">&#8984;S</kbd>
                        <span>Save</span>
                    </span>
                </div>
            </div>
        </div>
    );
}
