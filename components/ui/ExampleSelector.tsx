'use client';

import React, { useMemo, useState } from 'react';
import { examples, syntaxSnippets, type Example } from '@/lib/examples';
import { cn } from '@/lib/utils';
import {
    GitBranch,
    MessageSquare,
    Server,
    Boxes,
    Database,
    Workflow,
    CalendarRange,
    Network,
    Search,
    Plus,
} from 'lucide-react';

interface ExampleSelectorProps {
    onSelect: (code: string, title?: string) => void;
    onInsertSnippet?: (snippet: string) => void;
    className?: string;
}

const TEMPLATE_ICONS: Record<string, React.ReactNode> = {
    flowchart: <GitBranch size={14} />,
    sequence: <MessageSquare size={14} />,
    architecture: <Server size={14} />,
    class: <Boxes size={14} />,
    er: <Database size={14} />,
    state: <Workflow size={14} />,
    gantt: <CalendarRange size={14} />,
    mindmap: <Network size={14} />,
};

export default function ExampleSelector({ onSelect, onInsertSnippet, className }: ExampleSelectorProps) {
    const [query, setQuery] = useState('');
    const [tab, setTab] = useState<'templates' | 'snippets'>('templates');

    const filteredExamples = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return examples;
        return examples.filter(
            (ex) =>
                ex.title.toLowerCase().includes(q) ||
                ex.category.toLowerCase().includes(q) ||
                ex.description.toLowerCase().includes(q)
        );
    }, [query]);

    return (
        <div className={cn('flex flex-col gap-3', className)}>
            {onInsertSnippet && (
                <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[var(--bg-subtle)]">
                    <button
                        type="button"
                        onClick={() => setTab('templates')}
                        className={cn(
                            'py-1 rounded-md text-[11px] font-semibold transition-all',
                            tab === 'templates'
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                    >
                        Templates
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('snippets')}
                        className={cn(
                            'py-1 rounded-md text-[11px] font-semibold transition-all',
                            tab === 'snippets'
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                    >
                        Snippets
                    </button>
                </div>
            )}

            {tab === 'templates' ? (
                <>
                    <div className="relative">
                        <Search
                            size={13}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                        />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Filter templates..."
                            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-inset)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] transition-colors"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        {filteredExamples.map((example: Example) => (
                            <button
                                key={example.id}
                                type="button"
                                onClick={() => onSelect(example.code, example.title)}
                                className="group flex items-start gap-2.5 text-left px-2.5 py-2 rounded-xl border border-transparent hover:border-[var(--border-default)] hover:bg-[var(--bg-hover)] transition-all"
                            >
                                <div className="w-7 h-7 rounded-lg bg-[var(--bg-subtle)] group-hover:bg-[var(--accent-soft)] text-[var(--text-secondary)] group-hover:text-[var(--accent)] flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                                    {TEMPLATE_ICONS[example.id] || <GitBranch size={14} />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                        {example.title}
                                    </p>
                                    <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                                        {example.description}
                                    </p>
                                </div>
                            </button>
                        ))}

                        {filteredExamples.length === 0 && (
                            <p className="text-xs text-[var(--text-muted)] text-center py-6">
                                No matching templates
                            </p>
                        )}
                    </div>
                </>
            ) : (
                <div className="flex flex-col gap-1.5">
                    <p className="text-[11px] text-[var(--text-muted)] px-1">
                        Append reusable Mermaid blocks to your active diagram.
                    </p>
                    {syntaxSnippets.map((snippet) => (
                        <button
                            key={snippet.id}
                            type="button"
                            onClick={() => onInsertSnippet?.(snippet.code)}
                            className="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] transition-all text-left"
                        >
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                                {snippet.label}
                            </span>
                            <Plus
                                size={13}
                                className="text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors shrink-0"
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
