'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Clipboard, Code2, Download, FileCode, FileImage, FileText, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ExportAction } from '@/lib/export';

interface ExportDropdownProps {
    onExport: (action: ExportAction) => void;
    variant?: 'header' | 'light';
}

type Item = { action: ExportAction; label: string; hint?: string; icon: React.ReactNode };

const SECTIONS: { title: string; items: Item[] }[] = [
    {
        title: 'Download',
        items: [
            { action: 'svg', label: 'SVG', hint: 'Vector', icon: <FileCode size={14} /> },
            { action: 'png-1x', label: 'PNG', hint: '1×', icon: <FileImage size={14} /> },
            { action: 'png-2x', label: 'PNG', hint: '2×', icon: <FileImage size={14} /> },
            { action: 'png-4x', label: 'PNG', hint: '4×', icon: <FileImage size={14} /> },
            { action: 'mmd', label: 'Mermaid source', hint: '.mmd', icon: <FileText size={14} /> },
        ],
    },
    {
        title: 'Copy',
        items: [
            { action: 'copy-png', label: 'Image (PNG)', icon: <ImageIcon size={14} /> },
            { action: 'copy-svg', label: 'SVG markup', icon: <Clipboard size={14} /> },
            { action: 'markdown', label: 'Markdown code block', icon: <Code2 size={14} /> },
        ],
    },
];

export default function ExportDropdown({ onExport, variant = 'header' }: ExportDropdownProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-haspopup="menu"
                className={cn(
                    'flex items-center gap-1.5 px-3 py-2 rounded-full transition-all text-sm font-medium',
                    variant === 'header' ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50',
                )}
            >
                <Download size={16} />
                <span className="hidden sm:inline">Export</span>
                <ChevronDown size={12} />
            </button>
            {open && (
                <div role="menu" className="absolute top-full right-0 mt-1 w-60 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden z-50 py-1">
                    {SECTIONS.map((section, index) => (
                        <div key={section.title} className={cn(index > 0 && 'border-t border-slate-100 mt-1 pt-1')}>
                            <p className="px-4 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{section.title}</p>
                            {section.items.map((item) => (
                                <button
                                    key={item.action}
                                    role="menuitem"
                                    onClick={() => { onExport(item.action); setOpen(false); }}
                                    className="w-full px-4 py-2 flex items-center gap-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                                >
                                    <span className="text-slate-400">{item.icon}</span>
                                    <span className="flex-1">{item.label}</span>
                                    {item.hint && <span className="text-xs text-slate-400">{item.hint}</span>}
                                </button>
                            ))}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
