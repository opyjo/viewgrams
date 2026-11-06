'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Palette } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    BACKGROUND_OPTIONS,
    LOOK_OPTIONS,
    THEME_OPTIONS,
    type DiagramSettings,
} from '@/lib/diagram-settings';

interface DiagramSettingsMenuProps {
    settings: DiagramSettings;
    onChange: (patch: Partial<DiagramSettings>) => void;
    variant?: 'light' | 'dark';
}

function OptionGroup<T extends string>({
    label,
    options,
    value,
    onSelect,
}: {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onSelect: (value: T) => void;
}) {
    return (
        <div role='radiogroup' aria-label={label}>
            <p className='mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500'>{label}</p>
            <div className='flex flex-wrap gap-1'>
                {options.map((option) => (
                    <button
                        key={option.value}
                        role='radio'
                        aria-checked={option.value === value}
                        onClick={() => onSelect(option.value)}
                        className={cn(
                            'rounded-md border px-2 py-1 text-xs font-medium transition-colors',
                            option.value === value
                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                        )}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

export default function DiagramSettingsMenu({ settings, onChange, variant = 'light' }: DiagramSettingsMenuProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    return (
        <div ref={ref} className='relative flex'>
            <button
                onClick={() => setOpen((current) => !current)}
                aria-expanded={open}
                className={cn(
                    'p-2 transition-colors',
                    variant === 'dark' ? 'text-slate-200 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100',
                    open && (variant === 'dark' ? 'bg-white/10' : 'bg-slate-100'),
                )}
                title='Theme and style'
            >
                <Palette size={18} />
            </button>
            {open && (
                <div className='absolute bottom-full right-0 mb-2 w-64 space-y-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xl'>
                    <OptionGroup label='Theme' options={THEME_OPTIONS} value={settings.theme} onSelect={(theme) => onChange({ theme })} />
                    <OptionGroup label='Style' options={LOOK_OPTIONS} value={settings.look} onSelect={(look) => onChange({ look })} />
                    <OptionGroup
                        label='Background'
                        options={BACKGROUND_OPTIONS}
                        value={settings.background}
                        onSelect={(background) => onChange({ background })}
                    />
                    <p className='text-[10px] leading-snug text-slate-400'>
                        Applies to the preview and exports. Hand-drawn works for flowcharts, state and class diagrams.
                    </p>
                </div>
            )}
        </div>
    );
}
