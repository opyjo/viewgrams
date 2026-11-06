'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Eye, Loader2, Shapes } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMermaidRender } from '@/hooks/useMermaidRender';
import { resolveBackground, type DiagramSettings } from '@/lib/diagram-settings';
import { summarizeError } from '@/lib/mermaid-errors';
import DiagramViewport from '@/components/diagram/DiagramViewport';
import DiagramSettingsMenu from '@/components/diagram/DiagramSettingsMenu';

export interface DiagramError {
    message: string;
    line: number | null;
}

interface PreviewPanelProps {
    code: string;
    settings: DiagramSettings;
    onSettingsChange: (patch: Partial<DiagramSettings>) => void;
    className?: string;
    /** Called with the rendered SVG, or null while the code has errors. */
    onRendered?: (svg: string | null) => void;
    onError?: (error: DiagramError | null) => void;
    onView?: () => void;
}

export function ErrorDetails({ error, line }: { error: string; line: number | null }) {
    return (
        <div className='max-w-md w-full bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start gap-4'>
            <AlertCircle className='text-red-500 shrink-0 mt-1' size={24} />
            <div className='min-w-0'>
                <h3 className='font-semibold text-red-700 mb-1'>Syntax error{line ? ` on line ${line}` : ''}</h3>
                <p className='text-sm text-red-600 font-mono whitespace-pre-wrap break-words'>{error}</p>
            </div>
        </div>
    );
}

export default function PreviewPanel({
    code,
    settings,
    onSettingsChange,
    className,
    onRendered,
    onError,
    onView,
}: PreviewPanelProps) {
    const { svg, error, errorLine, stale, rendering } = useMermaidRender(code, settings.theme, settings.look);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const onRenderedRef = useRef(onRendered);
    const onErrorRef = useRef(onError);

    useEffect(() => {
        onRenderedRef.current = onRendered;
        onErrorRef.current = onError;
    }, [onRendered, onError]);

    useEffect(() => {
        onRenderedRef.current?.(error ? null : svg);
        onErrorRef.current?.(error ? { message: error, line: errorLine } : null);
    }, [svg, error, errorLine]);

    const background = resolveBackground(settings);

    const toolbarStart = (
        <>
            {onView && (
                <>
                    <button onClick={onView} className='p-2 hover:bg-slate-100 transition-colors text-slate-600' title='Open focus view'>
                        <Eye size={18} />
                    </button>
                    <div className='w-[1px] h-4 bg-slate-200' />
                </>
            )}
            <DiagramSettingsMenu settings={settings} onChange={onSettingsChange} />
            <div className='w-[1px] h-4 bg-slate-200' />
        </>
    );

    return (
        <div className={cn('flex flex-col h-full relative overflow-hidden border border-slate-200 rounded-2xl shadow-lg bg-white', className)}>
            {svg ? (
                <DiagramViewport svg={svg} background={background} dimmed={stale} toolbarStart={toolbarStart} />
            ) : (
                <div className='flex-1 flex items-center justify-center p-6 bg-gradient-to-br from-white via-blue-50/20 to-purple-50/20'>
                    {error ? (
                        <ErrorDetails error={error} line={errorLine} />
                    ) : (
                        <div className='text-slate-500 flex flex-col items-center gap-3'>
                            <div className='w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center border border-slate-200'>
                                <Shapes size={32} className='text-slate-400' />
                            </div>
                            <p className='text-sm text-slate-500'>Start typing to render your diagram.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Error banner over the last good diagram, so the canvas doesn't blink out while typing */}
            {error && svg && (
                <div className='absolute top-3 left-3 right-3 z-20 rounded-xl border border-red-200 bg-red-50/95 backdrop-blur-sm shadow-md text-sm'>
                    <button
                        onClick={() => setDetailsOpen((open) => !open)}
                        className='w-full flex items-center gap-2 px-3 py-2 text-left'
                        aria-expanded={detailsOpen}
                    >
                        <AlertCircle size={16} className='text-red-500 shrink-0' />
                        <span className='font-semibold text-red-700 shrink-0'>
                            Syntax error{errorLine ? ` on line ${errorLine}` : ''}
                        </span>
                        <span className='text-red-600 truncate min-w-0 flex-1'>{summarizeError(error)}</span>
                        {detailsOpen ? <ChevronUp size={14} className='text-red-400' /> : <ChevronDown size={14} className='text-red-400' />}
                    </button>
                    {detailsOpen && (
                        <pre className='px-3 pb-3 text-xs text-red-600 font-mono whitespace-pre-wrap break-words max-h-48 overflow-auto'>{error}</pre>
                    )}
                    <p className='px-3 pb-2 -mt-1 text-[11px] text-red-500/80'>Showing the last version that rendered.</p>
                </div>
            )}

            {rendering && (
                <div className='absolute bottom-4 left-4 z-10 flex items-center gap-1.5 rounded-full bg-white/90 border border-slate-200 px-2.5 py-1 text-[11px] text-slate-500 shadow-sm'>
                    <Loader2 className='animate-spin text-blue-500' size={12} />
                    Rendering
                </div>
            )}
        </div>
    );
}
