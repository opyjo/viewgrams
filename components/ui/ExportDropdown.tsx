'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Download, ChevronDown, FileCode2, Image as ImageIcon, ClipboardCopy, Code2 } from 'lucide-react';

interface ExportDropdownProps {
    onExport: (type: 'svg' | 'png') => void;
    onCopySvg?: () => void;
    onCopyCode?: () => void;
}

export default function ExportDropdown({ onExport, onCopySvg, onCopyCode }: ExportDropdownProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);

    return (
        <div ref={ref} className="relative">
            <button
                id="header-export-btn"
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] transition-all text-xs font-medium"
                aria-expanded={open}
                aria-haspopup="menu"
            >
                <Download size={14} className="text-[var(--text-secondary)]" />
                <span className="hidden sm:inline">Export</span>
                <ChevronDown size={12} className={`text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <div
                    role="menu"
                    className="absolute top-full right-0 mt-1.5 w-56 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-lg)] p-1.5 z-50 fade-up"
                >
                    <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                        Download
                    </p>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            onExport('svg');
                            setOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-hover)] transition-colors"
                    >
                        <FileCode2 size={15} className="text-[var(--accent)] shrink-0" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[var(--text-primary)]">Vector SVG</p>
                            <p className="text-[11px] text-[var(--text-muted)]">Scalable, crisp at any zoom</p>
                        </div>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            onExport('png');
                            setOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-hover)] transition-colors"
                    >
                        <ImageIcon size={15} className="text-[var(--accent)] shrink-0" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[var(--text-primary)]">Retina PNG (2×)</p>
                            <p className="text-[11px] text-[var(--text-muted)]">Ready for docs &amp; slides</p>
                        </div>
                    </button>

                    {(onCopySvg || onCopyCode) && (
                        <>
                            <div className="my-1.5 border-t border-[var(--border-subtle)]" />
                            <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                Clipboard
                            </p>
                            {onCopySvg && (
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        onCopySvg();
                                        setOpen(false);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-hover)] transition-colors"
                                >
                                    <ClipboardCopy size={14} className="text-[var(--text-secondary)] shrink-0" />
                                    <span className="text-xs font-medium text-[var(--text-primary)]">Copy SVG markup</span>
                                </button>
                            )}
                            {onCopyCode && (
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        onCopyCode();
                                        setOpen(false);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-hover)] transition-colors"
                                >
                                    <Code2 size={14} className="text-[var(--text-secondary)] shrink-0" />
                                    <span className="text-xs font-medium text-[var(--text-primary)]">Copy Mermaid code</span>
                                </button>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
