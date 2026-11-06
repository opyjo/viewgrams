'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CopyPlus, Loader2, Lock } from 'lucide-react';
import DiagramViewport from '@/components/diagram/DiagramViewport';
import DiagramSettingsMenu from '@/components/diagram/DiagramSettingsMenu';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { ErrorDetails } from '@/components/editor/PreviewPanel';
import { useDiagramSettings } from '@/hooks/useDiagramSettings';
import { useMermaidRender } from '@/hooks/useMermaidRender';
import { useDiagramExport } from '@/hooks/useDiagramExport';
import { resolveBackground } from '@/lib/diagram-settings';
import { fetchPublicDiagram } from '@/lib/public-diagrams';
import { EDITOR_IMPORT_KEY } from '@/lib/editor-import';
import type { PublicDiagram } from '@/types/diagram';

type LoadState =
    | { status: 'loading' }
    | { status: 'ready'; diagram: PublicDiagram }
    | { status: 'missing' }
    | { status: 'error'; message: string };

function Message({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8">
            <div className="max-w-md w-full text-center">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center border border-slate-200 mx-auto mb-6">
                    {icon}
                </div>
                <h1 className="text-2xl font-bold text-slate-900 mb-2">{title}</h1>
                <div className="text-sm text-slate-500 mb-6">{children}</div>
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-all"
                >
                    <ArrowLeft size={14} />
                    Go to Editor
                </Link>
            </div>
        </div>
    );
}

export default function SharedDiagramView() {
    const params = useParams();
    const router = useRouter();
    const id = params.id as string;
    const [state, setState] = useState<LoadState>({ status: 'loading' });
    const { settings, updateSettings } = useDiagramSettings();

    useEffect(() => {
        let cancelled = false;
        fetchPublicDiagram(id)
            .then((diagram) => {
                if (!cancelled) setState(diagram ? { status: 'ready', diagram } : { status: 'missing' });
            })
            .catch((error) => {
                if (!cancelled) setState({ status: 'error', message: error instanceof Error ? error.message : 'Could not load the diagram.' });
            });
        return () => {
            cancelled = true;
        };
    }, [id]);

    const diagram = state.status === 'ready' ? state.diagram : null;
    const code = diagram?.code ?? '';
    const title = diagram?.title ?? 'Shared diagram';
    const { svg, error, errorLine } = useMermaidRender(code, settings.theme, settings.look);
    const handleExport = useDiagramExport({ code, title, settings });

    const openCopyInEditor = () => {
        if (!diagram) return;
        try {
            sessionStorage.setItem(EDITOR_IMPORT_KEY, JSON.stringify({ code: diagram.code, title: `${diagram.title} (copy)` }));
        } catch {
            // Without storage the editor simply opens empty.
        }
        router.push('/');
    };

    if (state.status === 'loading') {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="animate-spin text-slate-400" size={28} />
            </div>
        );
    }
    if (state.status === 'missing') {
        return (
            <Message icon={<Lock size={32} className="text-slate-400" />} title="This diagram isn't available">
                The link may be wrong, or its owner has stopped sharing it.
            </Message>
        );
    }
    if (state.status === 'error') {
        return (
            <Message icon={<Lock size={32} className="text-slate-400" />} title="Couldn't load this diagram">
                {state.message}
            </Message>
        );
    }

    const updated = diagram?.updatedAt ? new Date(diagram.updatedAt) : null;

    return (
        <div className="h-screen flex flex-col bg-slate-50">
            <header className="shrink-0 border-b border-slate-200 bg-white px-4 md:px-6 py-3 flex flex-wrap items-center gap-3 justify-between">
                <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-slate-400">Shared diagram</p>
                    <h1 className="text-lg font-semibold text-slate-900 truncate">{title}</h1>
                    {(diagram?.description || updated) && (
                        <p className="text-xs text-slate-500 truncate">
                            {diagram?.description}
                            {diagram?.description && updated ? ' · ' : ''}
                            {updated && !Number.isNaN(updated.getTime()) ? `Updated ${updated.toLocaleDateString()}` : ''}
                        </p>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={openCopyInEditor}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50"
                    >
                        <CopyPlus size={16} />
                        <span className="hidden sm:inline">Open a copy</span>
                    </button>
                    <ExportDropdown onExport={handleExport} variant="light" />
                </div>
            </header>
            <main className="flex-1 min-h-0 p-3 md:p-6">
                <div className="h-full rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
                    {svg ? (
                        <DiagramViewport
                            svg={svg}
                            background={resolveBackground(settings)}
                            toolbarStart={
                                <>
                                    <DiagramSettingsMenu settings={settings} onChange={updateSettings} />
                                    <div className="w-[1px] h-4 bg-slate-200" />
                                </>
                            }
                        />
                    ) : error ? (
                        <div className="h-full flex items-center justify-center p-6">
                            <ErrorDetails error={error} line={errorLine} />
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center">
                            <Loader2 className="animate-spin text-slate-400" size={24} />
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
