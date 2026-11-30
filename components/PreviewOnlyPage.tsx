'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLazyQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/ui/Header';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { renderMermaid, MERMAID_THEMES, type MermaidTheme } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/components/ui/Toast';
import { GET_DIAGRAM } from '@/graphql/queries';
import {
    AlertTriangle,
    ArrowLeft,
    Hand,
    Loader2,
    Palette,
    RotateCcw,
    ZoomIn,
    ZoomOut,
} from 'lucide-react';
import type { Diagram, GetDiagramResult } from '@/types/diagram';

export default function PreviewOnlyPage() {
    const searchParams = useSearchParams();
    const diagramId = searchParams.get('diagram');
    const { theme: appTheme } = useTheme();
    const { toast } = useToast();

    const [code, setCode] = useState(() =>
        typeof window !== 'undefined' ? sessionStorage.getItem('preview:code') || '' : ''
    );
    const [title, setTitle] = useState(() =>
        typeof window !== 'undefined' ? sessionStorage.getItem('preview:title') || 'Focus Preview' : 'Focus Preview'
    );
    const [selectedTheme, setSelectedTheme] = useState<MermaidTheme | null>(() => {
        if (typeof window === 'undefined') return null;
        return (sessionStorage.getItem('preview:theme') as MermaidTheme | null) || null;
    });
    const diagramTheme: MermaidTheme = selectedTheme ?? (appTheme === 'dark' ? 'dark' : 'neutral');

    const [svg, setSvg] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [panMode, setPanMode] = useState(true);
    const [isPanning, setIsPanning] = useState(false);

    const panStart = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const { session, loading: sessionLoading, openAuth, signOut } = useAuth();

    const [fetchDiagram] = useLazyQuery<GetDiagramResult, { id: string }>(GET_DIAGRAM, {
        fetchPolicy: 'network-only',
    });

    useEffect(() => {
        if (!diagramId || sessionLoading || !session || code) return;

        fetchDiagram({ variables: { id: diagramId } })
            .then((result) => {
                const diagram: Diagram | null = result.data?.getDiagram || null;
                if (!diagram) return;
                setCode(diagram.code || '');
                setTitle(diagram.title || 'Focus Preview');
            })
            .catch((err) => {
                const message = err instanceof Error ? err.message : 'Unable to load diagram.';
                setError(message);
            });
    }, [diagramId, sessionLoading, session, code, fetchDiagram]);

    useEffect(() => {
        let cancelled = false;

        const runRender = async () => {
            if (!code.trim()) {
                setSvg(null);
                return;
            }
            setLoading(true);
            const { svg: rendered, error: renderError } = await renderMermaid(code, diagramTheme);
            if (cancelled) return;
            if (renderError) {
                setError(renderError);
                setSvg(null);
            } else {
                setError(null);
                setSvg(rendered ? sanitizeSvg(rendered) : null);
            }
            setLoading(false);
        };

        runRender();
        return () => {
            cancelled = true;
        };
    }, [code, diagramTheme]);

    const handleZoomIn = () => setZoom((current) => Math.min(Number((current + 0.15).toFixed(2)), 3));
    const handleZoomOut = () => setZoom((current) => Math.max(Number((current - 0.15).toFixed(2)), 0.35));
    const handleResetZoom = () => {
        setZoom(1);
        setPan({ x: 0, y: 0 });
    };

    const handlePanToggle = () => {
        setPanMode((current) => !current);
        setIsPanning(false);
        panStart.current = null;
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!panMode || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsPanning(true);
        panStart.current = {
            x: event.clientX,
            y: event.clientY,
            panX: pan.x,
            panY: pan.y,
        };
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!panMode || !panStart.current) return;
        setPan({
            x: panStart.current.panX + (event.clientX - panStart.current.x),
            y: panStart.current.panY + (event.clientY - panStart.current.y),
        });
    };

    const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!panMode || !panStart.current) return;
        try {
            event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
            // ignore
        }
        setIsPanning(false);
        panStart.current = null;
    };

    const handleWheel = useCallback((e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            setZoom((z) => Math.min(3, Math.max(0.35, Number((z + delta).toFixed(2)))));
        }
    }, []);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => container.removeEventListener('wheel', handleWheel);
    }, [handleWheel]);

    const handleExport = (type: 'svg' | 'png') => {
        const svgElement = document.querySelector('#focus-mermaid-preview svg') as SVGSVGElement | null;
        if (!svgElement) return;
        const filename = title.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().replace(/\s+/g, '-') || 'diagram';

        if (type === 'svg') {
            const svgData = new XMLSerializer().serializeToString(svgElement);
            const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${filename}.svg`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast(`Exported ${filename}.svg`);
        } else {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const data = new XMLSerializer().serializeToString(svgElement);
            const img = new Image();
            const blob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            img.onload = () => {
                const pad = 24;
                const scale = 2;
                const w = (img.width || 800) + pad * 2;
                const h = (img.height || 600) + pad * 2;
                canvas.width = w * scale;
                canvas.height = h * scale;
                if (ctx) {
                    ctx.scale(scale, scale);
                    ctx.fillStyle = diagramTheme === 'dark' ? '#171816' : '#ffffff';
                    ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(img, pad, pad);
                }
                URL.revokeObjectURL(url);
                const a = document.createElement('a');
                a.href = canvas.toDataURL('image/png');
                a.download = `${filename}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                toast(`Exported ${filename}.png`);
            };
            img.src = url;
        }
    };

    const isDarkDiagram = diagramTheme === 'dark';

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
            <Header
                activePage="editor"
                showEditorActions={false}
                status={session ? 'connected' : 'offline'}
                userEmail={session?.email || null}
                onSignIn={openAuth}
                onSignOut={signOut}
            />

            {/* Sub-bar for Focus Presentation */}
            <div className="px-4 md:px-6 py-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <Link
                        id="focus-back-link"
                        href={diagramId ? `/?diagram=${diagramId}` : '/'}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-inset)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] transition-colors shrink-0"
                    >
                        <ArrowLeft size={13} />
                        <span>Studio</span>
                    </Link>
                    <div className="h-4 w-px bg-[var(--border-default)] hidden sm:block" />
                    <div className="min-w-0">
                        <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {title}
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-[var(--border-default)] bg-[var(--bg-inset)]">
                        <Palette size={13} className="text-[var(--text-muted)]" />
                        <select
                            aria-label="Diagram theme"
                            value={diagramTheme}
                            onChange={(e) => setSelectedTheme(e.target.value as MermaidTheme)}
                            className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
                        >
                            {MERMAID_THEMES.map((t) => (
                                <option key={t.id} value={t.id} className="bg-[var(--bg-surface)]">
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    {svg && <ExportDropdown onExport={handleExport} />}
                </div>
            </div>

            {/* Full-Viewport Interactive Canvas */}
            <main className="flex-1 p-3 md:p-4 overflow-hidden flex flex-col">
                {!session && diagramId && !sessionLoading && !code && (
                    <div className="mb-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
                        Sign in to load this saved diagram from your cloud workspace.
                    </div>
                )}

                <div
                    ref={containerRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className={`relative flex-1 rounded-2xl border border-[var(--border-default)] studio-canvas shadow-[var(--shadow-sm)] overflow-hidden flex items-center justify-center select-none ${
                        panMode ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
                    }`}
                >
                    {loading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-canvas)]/70 backdrop-blur-xs z-20">
                            <Loader2 className="animate-spin text-[var(--accent)]" size={26} />
                        </div>
                    )}

                    {error ? (
                        <div className="max-w-md w-full mx-4 rounded-2xl border border-[var(--danger-border)] bg-[var(--bg-surface)] p-5 flex items-start gap-3 shadow-[var(--shadow-md)]">
                            <AlertTriangle size={18} className="text-[var(--danger)] shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-[var(--danger)]">Unable to render preview</p>
                                <p className="text-xs font-mono text-[var(--text-secondary)] mt-1 whitespace-pre-wrap">
                                    {error}
                                </p>
                            </div>
                        </div>
                    ) : svg ? (
                        <div
                            style={{
                                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                                transition: isPanning ? 'none' : 'transform 0.16s cubic-bezier(0.16, 1, 0.3, 1)',
                            }}
                            className="p-8 will-change-transform"
                        >
                            <div
                                id="focus-mermaid-preview"
                                className={`mermaid-svg-host rounded-2xl p-8 border shadow-[var(--shadow-sheet)] ${
                                    isDarkDiagram
                                        ? 'bg-[#171816] border-[#2c2e2a]'
                                        : 'bg-white border-[#e6e4dc]'
                                }`}
                                dangerouslySetInnerHTML={{ __html: svg }}
                            />
                        </div>
                    ) : (
                        <div className="text-xs text-[var(--text-muted)]">Nothing to preview yet.</div>
                    )}

                    {/* Floating Bottom Toolbar */}
                    <div
                        className="absolute bottom-5 right-5 z-10"
                        onPointerDown={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center p-1 rounded-xl bg-[var(--bg-surface-elevated)]/95 backdrop-blur-md border border-[var(--border-default)] shadow-[var(--shadow-md)]">
                            <button
                                type="button"
                                onClick={handleZoomOut}
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                                title="Zoom out"
                                aria-label="Zoom out"
                            >
                                <ZoomOut size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={handlePanToggle}
                                className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                                    panMode
                                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                                }`}
                                title={panMode ? 'Pan mode enabled' : 'Enable pan mode'}
                                aria-label="Toggle pan mode"
                            >
                                <Hand size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={handleResetZoom}
                                className="h-8 px-2.5 rounded-lg text-xs font-mono font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors min-w-[50px]"
                                title="Reset zoom & position"
                            >
                                {Math.round(zoom * 100)}%
                            </button>
                            <button
                                type="button"
                                onClick={handleZoomIn}
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                                title="Zoom in"
                                aria-label="Zoom in"
                            >
                                <ZoomIn size={15} />
                            </button>
                            <div className="w-px h-4 bg-[var(--border-default)] mx-1" />
                            <button
                                type="button"
                                onClick={handleResetZoom}
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                                title="Center canvas"
                                aria-label="Center canvas"
                            >
                                <RotateCcw size={14} />
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
