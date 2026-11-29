'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { renderMermaid } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import { getSvgSize, type SvgSize } from '@/lib/svg-utils';
import { formatErrorMessage, locateErrorLine } from '@/lib/mermaid-language';
import { cn } from '@/lib/utils';
import { AlertCircle, Eye, Loader2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

interface PreviewPanelProps {
    code: string;
    className?: string;
    onRendered?: (svg: string | null) => void;
    onView?: () => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * 100) / 100));

export default function PreviewPanel({ code, className, onRendered, onView }: PreviewPanelProps) {
    // Last successful render. Kept on screen while the code has a syntax error.
    const [svg, setSvg] = useState<string | null>(null);
    const [size, setSize] = useState<SvgSize | null>(null);
    const [error, setError] = useState<{ message: string; line: number } | null>(null);
    const [loading, setLoading] = useState(false);
    const [zoom, setZoom] = useState(1);
    const containerRef = useRef<HTMLDivElement>(null);
    const onRenderedRef = useRef(onRendered);
    const renderIdRef = useRef(0);

    useEffect(() => {
        onRenderedRef.current = onRendered;
    }, [onRendered]);

    useEffect(() => {
        const renderId = ++renderIdRef.current;
        const isStale = () => renderId !== renderIdRef.current;

        const updateDiagram = async () => {
            if (!code.trim()) {
                setSvg(null);
                setSize(null);
                setError(null);
                setLoading(false);
                onRenderedRef.current?.(null);
                return;
            }

            setLoading(true);
            const { svg: renderedSvg, error: renderError } = await renderMermaid(code);
            // A newer edit started rendering while this one ran; drop this result.
            if (isStale()) return;

            if (renderError || !renderedSvg) {
                const message = renderError || 'Unable to render diagram.';
                // Mermaid counts lines after stripping frontmatter and comments; report the editor's line.
                setError({ message: formatErrorMessage(message), line: locateErrorLine(code, message) + 1 });
                onRenderedRef.current?.(null);
            } else {
                const sanitized = sanitizeSvg(renderedSvg);
                setSvg(sanitized);
                setSize(getSvgSize(sanitized));
                setError(null);
                onRenderedRef.current?.(sanitized);
            }
            setLoading(false);
        };

        updateDiagram();
    }, [code]);

    const handleZoomIn = () => setZoom((z) => clampZoom(z + 0.2));
    const handleZoomOut = () => setZoom((z) => clampZoom(z - 0.2));
    const handleResetZoom = () => setZoom(1);

    // Ctrl+Scroll zoom
    const handleWheel = useCallback((e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            setZoom((z) => clampZoom(z + delta));
        }
    }, []);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => container.removeEventListener('wheel', handleWheel);
    }, [handleWheel]);

    // Zoom by resizing the diagram instead of CSS scale(): the scroll area grows with it,
    // so every edge stays reachable. At 100% it fits the panel, capped at its natural size.
    const diagramStyle: React.CSSProperties = {
        width: `${zoom * 100}%`,
        // + p-4 padding and border, so the SVG itself reaches its natural width at 100%
        maxWidth: size ? `calc(${size.width * zoom}px + 2rem + 2px)` : undefined,
    };

    return (
        <div className={cn('flex flex-col h-full bg-gradient-to-br from-white via-blue-50/20 to-purple-50/20 relative overflow-hidden border border-slate-200 rounded-2xl shadow-lg', className)}>
            {/* Toolbar */}
            <div className='absolute bottom-6 right-6 flex items-center gap-2 z-10'>
                <div className='flex items-center bg-white/90 backdrop-blur-md border border-slate-200 rounded-lg shadow-lg overflow-hidden'>
                    {onView ? (
                        <>
                            <button
                                onClick={onView}
                                className='p-2 hover:bg-slate-100 transition-colors text-slate-600'
                                title='Open focus view'
                            >
                                <Eye size={18} />
                            </button>
                            <div className='w-[1px] h-4 bg-slate-200' />
                        </>
                    ) : null}
                    <button
                        onClick={handleZoomOut}
                        className='p-2 hover:bg-slate-100 transition-colors text-slate-600'
                        title='Zoom Out'
                    >
                        <ZoomOut size={18} />
                    </button>
                    <div className='w-[1px] h-4 bg-slate-200' />
                    <button
                        onClick={handleResetZoom}
                        className='px-2 py-1 text-xs font-medium hover:bg-slate-100 transition-colors text-slate-600'
                        title='Reset Zoom'
                    >
                        {Math.round(zoom * 100)}%
                    </button>
                    <div className='w-[1px] h-4 bg-slate-200' />
                    <button
                        onClick={handleZoomIn}
                        className='p-2 hover:bg-slate-100 transition-colors text-slate-600'
                        title='Zoom In'
                    >
                        <ZoomIn size={18} />
                    </button>
                    <div className='w-[1px] h-4 bg-slate-200' />
                    <button
                        onClick={handleResetZoom}
                        className='p-2 hover:bg-slate-100 transition-colors text-slate-600'
                        title='Reset'
                    >
                        <RotateCcw size={18} />
                    </button>
                </div>
            </div>

            {/* Only block the view on the first render; after that keep the old diagram visible. */}
            {loading && !svg && !error && (
                <div className='absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-20'>
                    <Loader2 className='animate-spin text-blue-500' size={32} />
                </div>
            )}

            {error && svg && (
                <div className='absolute top-4 left-4 right-4 z-10 bg-red-50/95 backdrop-blur-sm border border-red-200 rounded-xl px-4 py-3 flex items-start gap-3 shadow-md' role='alert'>
                    <AlertCircle className='text-red-500 shrink-0 mt-0.5' size={18} />
                    <div className='min-w-0'>
                        <p className='text-sm font-semibold text-red-700'>Syntax error on line {error.line}, showing the last valid diagram</p>
                        <p className='text-xs text-red-600 font-mono whitespace-pre-wrap break-words max-h-24 overflow-auto'>{error.message}</p>
                    </div>
                </div>
            )}

            <div
                ref={containerRef}
                className='flex-1 overflow-auto p-6 flex'
            >
                {svg ? (
                    <div
                        id='mermaid-preview'
                        style={diagramStyle}
                        dangerouslySetInnerHTML={{ __html: svg }}
                        className={cn(
                            'm-auto shrink-0 bg-white rounded-xl p-4 shadow-md border border-slate-200 transition-opacity',
                            error && 'opacity-50',
                        )}
                    />
                ) : error ? (
                    <div className='m-auto max-w-md w-full bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start gap-4'>
                        <AlertCircle className='text-red-500 shrink-0 mt-1' size={24} />
                        <div className='min-w-0'>
                            <h3 className='font-semibold text-red-700 mb-1'>Syntax error on line {error.line}</h3>
                            <p className='text-sm text-red-600 font-mono whitespace-pre-wrap break-words'>{error.message}</p>
                        </div>
                    </div>
                ) : (
                    <div className='m-auto text-slate-500 flex flex-col items-center gap-3'>
                        <div className='w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center border border-slate-200'>
                            <AlertCircle size={32} className='text-slate-400' />
                        </div>
                        <p className='text-sm text-slate-500'>Start typing to render your diagram.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
