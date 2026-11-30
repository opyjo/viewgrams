'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Sparkles } from 'lucide-react';
import DiagramViewport from '@/components/editor/DiagramViewport';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { useToast } from '@/components/ui/Toast';
import { renderMermaid } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import { getSvgSize } from '@/lib/svg-utils';
import { getThemeFromCode, themeBackground } from '@/lib/mermaid-theme';
import { runExportAction, type ExportAction } from '@/lib/export';
import { formatSharedDate } from '@/lib/share';
import type { SharedDiagram } from '@/types/diagram';

interface SharedDiagramViewProps {
    diagram: SharedDiagram;
}

/** Read-only view of a diagram someone shared by link. */
export default function SharedDiagramView({ diagram }: SharedDiagramViewProps) {
    const { title, description, code, updatedAt } = diagram;
    const [svg, setSvg] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [rendering, setRendering] = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        let cancelled = false;
        renderMermaid(code).then(({ svg: rendered, error: renderError }) => {
            if (cancelled) return;
            setSvg(rendered && !renderError ? sanitizeSvg(rendered) : null);
            setError(renderError || null);
            setRendering(false);
        });
        return () => {
            cancelled = true;
        };
    }, [code]);

    const handleExport = useCallback(async (action: ExportAction) => {
        try {
            // Called synchronously from the click so clipboard writes keep the user gesture.
            const message = await runExportAction(action, code, title);
            if (message) toast(message);
        } catch (err) {
            toast(err instanceof Error ? err.message : 'Export failed.', 'error');
        }
    }, [code, title, toast]);

    const updated = formatSharedDate(updatedAt);

    return (
        <div className='flex flex-col h-screen bg-slate-50'>
            <header className='h-16 shrink-0 border-b border-white/10 bg-slate-950 px-4 md:px-6 flex items-center justify-between gap-4'>
                <div className='flex items-center gap-3 min-w-0'>
                    <Link
                        href='/'
                        className='w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-200 to-cyan-300 text-slate-950 flex items-center justify-center'
                        title='Mermaid Studio'
                    >
                        <Sparkles size={20} />
                    </Link>
                    <div className='min-w-0'>
                        <h1 className='text-base font-semibold text-slate-100 truncate'>{title}</h1>
                        <p className='text-[11px] text-slate-400 truncate'>
                            Shared diagram, view only{updated ? ` · Updated ${updated}` : ''}
                        </p>
                    </div>
                </div>
                <div className='flex items-center gap-2 shrink-0'>
                    <ExportDropdown onExport={handleExport} />
                    <Link
                        href='/'
                        className='hidden sm:inline-flex items-center px-4 py-2 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-sm font-semibold transition-all'
                    >
                        Make your own
                    </Link>
                </div>
            </header>

            <main className='flex-1 min-h-0 flex flex-col p-4 md:p-6 gap-3'>
                {description && <p className='text-sm text-slate-600 max-w-3xl'>{description}</p>}
                <DiagramViewport
                    svg={svg}
                    size={svg ? getSvgSize(svg) : null}
                    background={themeBackground(getThemeFromCode(code))}
                    tone='dark'
                    overlay={rendering ? (
                        <div className='absolute inset-0 flex items-center justify-center bg-white/70 z-20'>
                            <Loader2 className='animate-spin text-slate-400' size={28} />
                        </div>
                    ) : null}
                    empty={
                        error ? (
                            <p className='text-sm text-red-500 whitespace-pre-wrap font-mono max-w-xl'>
                                This diagram has an error and can&apos;t be shown.{'\n\n'}{error}
                            </p>
                        ) : null
                    }
                    className='flex-1 rounded-[28px] border border-slate-200 bg-white shadow-xl'
                />
            </main>
        </div>
    );
}
