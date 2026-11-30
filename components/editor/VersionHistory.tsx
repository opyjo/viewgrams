'use client';

import React, { useEffect, useRef, useState } from 'react';
import { History, ChevronDown, RotateCcw } from 'lucide-react';
import { getVersions, type DiagramVersion } from '@/lib/version-history';

interface VersionHistoryProps {
    diagramId: string | null;
    onRestore: (code: string) => void;
}

export default function VersionHistory({ diagramId, onRestore }: VersionHistoryProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (!diagramId) return null;

    const versions = getVersions(diagramId);
    if (versions.length === 0) return null;

    const formatTime = (ts: number) => {
        const date = new Date(ts);
        return date.toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs font-medium"
                title="Version history"
                aria-expanded={open}
            >
                <History size={14} />
                <span className="hidden lg:inline">History</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                    {versions.length}
                </span>
                <ChevronDown size={12} className="text-[var(--text-muted)]" />
            </button>
            {open && (
                <div className="absolute top-full right-0 mt-1.5 w-68 max-h-72 overflow-y-auto custom-scrollbar rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-lg)] p-1.5 z-50 fade-up">
                    <div className="px-2.5 py-1.5 border-b border-[var(--border-subtle)] mb-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                            Saved Snapshots
                        </p>
                    </div>
                    {versions
                        .slice()
                        .reverse()
                        .map((v: DiagramVersion, i: number) => (
                            <button
                                key={`${v.timestamp}-${i}`}
                                type="button"
                                onClick={() => {
                                    onRestore(v.code);
                                    setOpen(false);
                                }}
                                className="group w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-hover)] transition-colors"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                                        {v.title || 'Untitled diagram'}
                                    </p>
                                    <p className="text-[11px] text-[var(--text-muted)] font-mono">
                                        {formatTime(v.timestamp)}
                                    </p>
                                </div>
                                <span className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] transition-opacity shrink-0">
                                    <RotateCcw size={11} />
                                    Restore
                                </span>
                            </button>
                        ))}
                </div>
            )}
        </div>
    );
}
