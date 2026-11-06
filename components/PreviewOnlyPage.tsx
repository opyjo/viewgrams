'use client';

import React, { useEffect, useState } from 'react';
import { useLazyQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/ui/Header';
import DiagramViewport from '@/components/diagram/DiagramViewport';
import DiagramSettingsMenu from '@/components/diagram/DiagramSettingsMenu';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { ErrorDetails } from '@/components/editor/PreviewPanel';
import { useAuth } from '@/hooks/useAuth';
import { useDiagramSettings } from '@/hooks/useDiagramSettings';
import { useMermaidRender } from '@/hooks/useMermaidRender';
import { useDiagramExport } from '@/hooks/useDiagramExport';
import { resolveBackground } from '@/lib/diagram-settings';
import { GET_DIAGRAM } from '@/graphql/queries';
import { ArrowLeft, Loader2 } from 'lucide-react';
import type { Diagram, GetDiagramResult } from '@/types/diagram';

export default function PreviewOnlyPage() {
    const searchParams = useSearchParams();
    const diagramId = searchParams.get('diagram');
    const [code, setCode] = useState('');
    const [title, setTitle] = useState('Preview');
    const [loadError, setLoadError] = useState<string | null>(null);
    const { settings, updateSettings } = useDiagramSettings();
    const { svg, error, errorLine, rendering } = useMermaidRender(code, settings.theme, settings.look);
    const handleExport = useDiagramExport({ code, title, settings });

    const { session, loading: sessionLoading } = useAuth();

    const [fetchDiagram] = useLazyQuery<GetDiagramResult, { id: string }>(GET_DIAGRAM, {
        fetchPolicy: 'network-only',
    });

    useEffect(() => {
        const storedCode = typeof window !== 'undefined' ? sessionStorage.getItem('preview:code') : null;
        const storedTitle = typeof window !== 'undefined' ? sessionStorage.getItem('preview:title') : null;
        if (storedCode) {
            setCode(storedCode);
        }
        if (storedTitle) {
            setTitle(storedTitle);
        }
    }, []);

    useEffect(() => {
        if (!diagramId) return;
        if (sessionLoading) return;
        if (!session) return;
        if (code) return;

        fetchDiagram({ variables: { id: diagramId } })
            .then((result) => {
                const diagram: Diagram | null = result.data?.getDiagram || null;
                if (!diagram) return;
                setCode(diagram.code || '');
                setTitle(diagram.title || 'Preview');
            })
            .catch((err) => {
                const message = err instanceof Error ? err.message : 'Unable to load diagram.';
                setLoadError(message);
            });
    }, [diagramId, sessionLoading, session, code, fetchDiagram]);

    return (
        <div className='relative min-h-screen bg-slate-50'>
            <div className='aurora' />
            <Header
                activePage='editor'
                showEditorActions={false}
                status={session ? 'connected' : 'offline'}
                userEmail={session?.email || null}
            />
            <main className='relative px-4 md:px-6 py-8'>
                <div className='mx-auto max-w-6xl'>
                    <div className='flex items-center justify-between mb-6'>
                        <div>
                            <p className='text-xs uppercase tracking-[0.35em] text-slate-400'>Focus view</p>
                            <h1 className='text-2xl font-semibold text-slate-900'>{title}</h1>
                        </div>
                        <div className='flex items-center gap-2'>
                        {code && <ExportDropdown onExport={handleExport} variant='light' />}
                        <Link
                            href={diagramId ? `/?diagram=${diagramId}` : '/'}
                            className='inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-all'
                        >
                            <ArrowLeft size={14} />
                            Back to editor
                        </Link>
                        </div>
                    </div>

                    {!session && diagramId && !sessionLoading && !code && (
                        <div className='rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500'>
                            Sign in to view this saved diagram.
                        </div>
                    )}

                    <div className='relative h-[72vh] rounded-[28px] border border-slate-200 bg-white shadow-xl overflow-hidden'>
                        {loadError ? (
                            <div className='flex items-center justify-center h-full text-sm text-red-500'>{loadError}</div>
                        ) : svg ? (
                            <DiagramViewport
                                svg={svg}
                                background={resolveBackground(settings)}
                                toolbarVariant='dark'
                                toolbarStart={
                                    <>
                                        <DiagramSettingsMenu settings={settings} onChange={updateSettings} variant='dark' />
                                        <div className='w-[1px] h-4 bg-white/10' />
                                    </>
                                }
                            />
                        ) : error ? (
                            <div className='flex items-center justify-center h-full p-6'>
                                <ErrorDetails error={error} line={errorLine} />
                            </div>
                        ) : (
                            <div className='flex items-center justify-center h-full text-sm text-slate-400'>
                                Nothing to preview yet.
                            </div>
                        )}
                        {rendering && (
                            <div className='absolute top-4 left-4 flex items-center gap-1.5 rounded-full bg-white/90 border border-slate-200 px-2.5 py-1 text-[11px] text-slate-500 shadow-sm'>
                                <Loader2 className='animate-spin text-blue-500' size={12} />
                                Rendering
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
