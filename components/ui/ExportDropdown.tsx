'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Clipboard, Code2, Download, FileImage, FileType, Image as ImageIcon } from 'lucide-react';
import type { ExportAction } from '@/lib/export';

interface ExportDropdownProps {
    onExport: (action: ExportAction) => void;
}

const SECTIONS: Array<{ title: string; items: Array<{ action: ExportAction; label: string; hint?: string; icon: React.ReactNode }> }> = [
    {
        title: 'Download',
        items: [
            { action: 'svg', label: 'SVG', hint: 'Cmd/Ctrl+E', icon: <FileType size={15} /> },
            { action: 'png', label: 'PNG', hint: '2×', icon: <FileImage size={15} /> },
            { action: 'png-hd', label: 'PNG, high resolution', hint: '4×', icon: <ImageIcon size={15} /> },
        ],
    },
    {
        title: 'Copy to clipboard',
        items: [
            { action: 'copy-png', label: 'Image', icon: <Clipboard size={15} /> },
            { action: 'copy-svg', label: 'SVG code', icon: <Code2 size={15} /> },
            { action: 'copy-code', label: 'Mermaid code', icon: <Code2 size={15} /> },
        ],
    },
];

export default function ExportDropdown({ onExport }: ExportDropdownProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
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
    }, []);

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-1.5 px-3 py-2 text-slate-200 hover:bg-white/10 rounded-full transition-all text-sm font-medium"
                aria-haspopup="menu"
                aria-expanded={open}
            >
                <Download size={16} />
                <span className="hidden sm:inline">Export</span>
                <ChevronDown size={12} />
            </button>
            {open && (
                <div role="menu" className="absolute top-full right-0 mt-1 w-60 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden z-50 py-1">
                    {SECTIONS.map((section, i) => (
                        <div key={section.title} className={i > 0 ? 'border-t border-slate-100 mt-1 pt-1' : undefined}>
                            <p className="px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{section.title}</p>
                            {section.items.map((item) => (
                                <button
                                    key={item.action}
                                    role="menuitem"
                                    // Run synchronously inside the click: clipboard writes need the user gesture.
                                    onClick={() => { onExport(item.action); setOpen(false); }}
                                    className="w-full px-4 py-2 flex items-center gap-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                                >
                                    <span className="text-slate-400">{item.icon}</span>
                                    <span className="flex-1">{item.label}</span>
                                    {item.hint && <span className="text-[10px] text-slate-400">{item.hint}</span>}
                                </button>
                            ))}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
