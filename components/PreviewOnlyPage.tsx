'use client';

import React, { useEffect, useState } from 'react';
import { useLazyQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/ui/Header';
import { renderMermaid } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import { getSvgSize } from '@/lib/svg-utils';
import { getThemeFromCode, themeBackground } from '@/lib/mermaid-theme';
import DiagramViewport from '@/components/editor/DiagramViewport';
import { useAuth } from '@/hooks/useAuth';
import { GET_DIAGRAM } from '@/graphql/queries';
import { ArrowLeft, Loader2 } from 'lucide-react';
import type { Diagram, GetDiagramResult } from '@/types/diagram';

export default function PreviewOnlyPage() {
    const searchParams = useSearchParams();
    const diagramId = searchParams.get('diagram');
    const [code, setCode] = useState('');
    const [title, setTitle] = useState('Preview');
    const [svg, setSvg] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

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
                setError(message);
            });
    }, [diagramId, sessionLoading, session, code, fetchDiagram]);

    useEffect(() => {
        if (!code.trim()) {
            setSvg(null);
            return;
        }
        setLoading(true);
        renderMermaid(code).then(({ svg: rendered, error: renderError }) => {
            if (renderError) {
                setError(renderError);
                setSvg(null);
            } else {
                setError(null);
                setSvg(rendered ? sanitizeSvg(rendered) : null);
            }
            setLoading(false);
        });
    }, [code]);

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
                        <Link
                            href={diagramId ? `/?diagram=${diagramId}` : '/'}
                            className='inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-all'
                        >
                            <ArrowLeft size={14} />
                            Back to editor
                        </Link>
                    </div>

                    {!session && diagramId && !sessionLoading && !code && (
                        <div className='rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500'>
                            Sign in to view this saved diagram.
                        </div>
                    )}

                    <DiagramViewport
                        svg={error ? null : svg}
                        size={svg ? getSvgSize(svg) : null}
                        background={themeBackground(getThemeFromCode(code))}
                        tone='dark'
                        overlay={loading ? (
                            <div className='absolute inset-0 flex items-center justify-center bg-white/70 z-20'>
                                <Loader2 className='animate-spin text-slate-400' size={28} />
                            </div>
                        ) : null}
                        empty={
                            <p className={error ? 'text-sm text-red-500 whitespace-pre-wrap font-mono max-w-xl' : 'text-sm text-slate-400'}>
                                {error || 'Nothing to preview yet.'}
                            </p>
                        }
                        className='h-[75vh] rounded-[28px] border border-slate-200 bg-white shadow-xl'
                    />
                </div>
            </main>
        </div>
    );
}
