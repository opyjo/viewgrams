'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { THEMES, type ThemeId } from '@/lib/mermaid-theme';
import { cn } from '@/lib/utils';

interface ThemePickerProps {
    value: ThemeId;
    onChange: (theme: ThemeId) => void;
    className?: string;
}

/** Diagram theme menu. Opens upward because it lives in the viewer's bottom toolbar. */
export default function ThemePicker({ value, onChange, className }: ThemePickerProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onClick = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div ref={ref} className={cn('relative', className)}>
            <button
                onClick={() => setOpen((o) => !o)}
                className='p-2 hover:bg-slate-100 transition-colors text-slate-600'
                title='Diagram theme'
                aria-label='Diagram theme'
                aria-haspopup='menu'
                aria-expanded={open}
            >
                <Palette size={18} />
            </button>
            {open && (
                <div role='menu' className='absolute bottom-full mb-2 left-0 w-44 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden z-20'>
                    <p className='px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400'>Theme</p>
                    {THEMES.map((theme) => (
                        <button
                            key={theme.id}
                            role='menuitemradio'
                            aria-checked={theme.id === value}
                            onClick={() => {
                                onChange(theme.id);
                                setOpen(false);
                            }}
                            className='w-full px-3 py-2 flex items-center gap-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors'
                        >
                            <span
                                className='w-4 h-4 rounded-full border border-slate-300 shrink-0'
                                style={{ backgroundColor: theme.swatch }}
                            />
                            <span className='flex-1'>{theme.label}</span>
                            {theme.id === value && <Check size={14} className='text-blue-600' />}
                        </button>
                    ))}
                    <p className='px-3 py-2 border-t border-slate-100 text-[10px] leading-snug text-slate-400'>
                        Saved in the diagram&apos;s frontmatter.
                    </p>
                </div>
            )}
        </div>
    );
}
