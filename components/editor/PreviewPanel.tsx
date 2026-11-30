'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { renderMermaid, MERMAID_THEMES, type MermaidTheme } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import { cn } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';
import {
    AlertTriangle,
    Check,
    Copy,
    Loader2,
    Maximize2,
    Palette,
    RotateCcw,
    Sparkles,
    ZoomIn,
    ZoomOut,
} from 'lucide-react';

interface PreviewPanelProps {
    code: string;
    className?: string;
    onRendered?: (svg: string | null) => void;
    onView?: () => void;
    diagramTheme?: MermaidTheme;
    onDiagramThemeChange?: (theme: MermaidTheme) => void;
}

export default function PreviewPanel({
    code,
    className,
    onRendered,
    onView,
    diagramTheme: controlledTheme,
    onDiagramThemeChange,
}: PreviewPanelProps) {
    const { theme: appTheme } = useTheme();
    const [internalTheme, setInternalTheme] = useState<MermaidTheme | null>(null);
    const activeDiagramTheme: MermaidTheme =
        controlledTheme ?? internalTheme ?? (appTheme === 'dark' ? 'dark' : 'neutral');

    const [svg, setSvg] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = useState(false);
    const [copiedSvg, setCopiedSvg] = useState(false);

    const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const onRenderedRef = useRef(onRendered);

    useEffect(() => {
        onRenderedRef.current = onRendered;
    }, [onRendered]);

    useEffect(() => {
        let cancelled = false;

        const updateDiagram = async () => {
            if (!code.trim()) {
                setSvg(null);
                setError(null);
                onRenderedRef.current?.(null);
                return;
            }

            setLoading(true);
            const { svg: renderedSvg, error: renderError } = await renderMermaid(code, activeDiagramTheme);

            if (cancelled) return;

            if (renderError) {
                setError(renderError);
                onRenderedRef.current?.(null);
            } else {
                const sanitized = renderedSvg ? sanitizeSvg(renderedSvg) : null;
                setSvg(sanitized);
                setError(null);
                onRenderedRef.current?.(sanitized);
            }
            setLoading(false);
        };

        updateDiagram();
        return () => {
            cancelled = true;
        };
    }, [code, activeDiagramTheme]);

    const handleZoomIn = () => setZoom((z) => Math.min(Number((z + 0.15).toFixed(2)), 3));
    const handleZoomOut = () => setZoom((z) => Math.max(Number((z - 0.15).toFixed(2)), 0.35));
    const handleResetView = () => {
        setZoom(1);
        setPan({ x: 0, y: 0 });
    };

    const handleCopySvg = async () => {
        if (!svg) return;
        try {
            await navigator.clipboard.writeText(svg);
            setCopiedSvg(true);
            setTimeout(() => setCopiedSvg(false), 1600);
        } catch {
            // ignore clipboard errors
        }
    };

    const handleThemeSelect = (next: MermaidTheme) => {
        if (onDiagramThemeChange) {
            onDiagramThemeChange(next);
        } else {
            setInternalTheme(next);
        }
    };

    // Ctrl/Cmd + Scroll zoom
    const handleWheel = useCallback((e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            setZoom((z) => Math.min(3, Math.max(0.35, Number((z + delta).toFixed(2)))));
        }
    }, []);

    useEffect(() => {
        const container = viewportRef.current;
        if (!container) return;
        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => container.removeEventListener('wheel', handleWheel);
    }, [handleWheel]);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 || !svg) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsPanning(true);
        panStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            panX: pan.x,
            panY: pan.y,
        };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!panStartRef.current) return;
        setPan({
            x: panStartRef.current.panX + (e.clientX - panStartRef.current.x),
            y: panStartRef.current.panY + (e.clientY - panStartRef.current.y),
        });
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!panStartRef.current) return;
        try {
            e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
            // ignore if pointer already released
        }
        setIsPanning(false);
        panStartRef.current = null;
    };

    const isDarkDiagram = activeDiagramTheme === 'dark';

    return (
        <div
            className={cn(
                'flex flex-col h-full bg-[var(--bg-surface)] relative overflow-hidden rounded-2xl border border-[var(--border-default)] shadow-[var(--shadow-sm)]',
                className
            )}
        >
            {/* Canvas Top Bar */}
            <div className="h-11 px-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 shrink-0 z-10">
                <div className="flex items-center gap-2 min-w-0">
                    <span
                        className={cn(
                            'w-2 h-2 rounded-full shrink-0 transition-colors',
                            loading
                                ? 'bg-[var(--accent)] animate-pulse'
                                : error
                                ? 'bg-[var(--danger)]'
                                : svg
                                ? 'bg-[var(--success)]'
                                : 'bg-[var(--text-muted)]'
                        )}
                    />
                    <span className="text-xs font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                        Canvas
                    </span>
                    <span className="hidden sm:inline text-[11px] text-[var(--text-muted)]">
                        {loading ? 'Rendering…' : error ? 'Syntax issue' : svg ? 'Drag to pan · ⌘+scroll to zoom' : 'Empty'}
                    </span>
                </div>

                <div className="flex items-center gap-1.5">
                    {/* Mermaid Theme Selector */}
                    <div className="flex items-center gap-1 px-2 h-7 rounded-lg border border-[var(--border-default)] bg-[var(--bg-inset)]">
                        <Palette size={12} className="text-[var(--text-muted)] shrink-0" />
                        <select
                            id="canvas-theme-select"
                            aria-label="Diagram style theme"
                            value={activeDiagramTheme}
                            onChange={(e) => handleThemeSelect(e.target.value as MermaidTheme)}
                            className="bg-transparent text-[11px] font-medium text-[var(--text-primary)] pr-1 cursor-pointer focus:outline-none"
                        >
                            {MERMAID_THEMES.map((t) => (
                                <option
                                    key={t.id}
                                    value={t.id}
                                    className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                                >
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {svg && (
                        <button
                            id="canvas-copy-svg-btn"
                            type="button"
                            onClick={handleCopySvg}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                            title="Copy SVG markup"
                            aria-label="Copy SVG markup"
                        >
                            {copiedSvg ? <Check size={13} className="text-[var(--success)]" /> : <Copy size={13} />}
                        </button>
                    )}

                    {onView && (
                        <button
                            id="canvas-focus-btn"
                            type="button"
                            onClick={onView}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                            title="Open focus presentation view"
                            aria-label="Open focus view"
                        >
                            <Maximize2 size={13} />
                        </button>
                    )}
                </div>
            </div>

            {/* Interactive Canvas Viewport */}
            <div
                ref={viewportRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={cn(
                    'flex-1 studio-canvas relative overflow-hidden flex items-center justify-center select-none',
                    svg ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
                )}
            >
                {loading && !svg && (
                    <div className="flex flex-col items-center gap-2.5 text-[var(--text-muted)]">
                        <Loader2 className="animate-spin text-[var(--accent)]" size={24} />
                        <span className="text-xs font-medium">Rendering diagram…</span>
                    </div>
                )}

                {svg ? (
                    <div
                        style={{
                            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                            transition: isPanning ? 'none' : 'transform 0.16s cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                        className="p-8 will-change-transform"
                    >
                        <div
                            id="mermaid-preview"
                            dangerouslySetInnerHTML={{ __html: svg }}
                            className={cn(
                                'rounded-2xl p-6 md:p-8 border shadow-[var(--shadow-sheet)] transition-opacity min-w-[260px] flex items-center justify-center',
                                isDarkDiagram
                                    ? 'bg-[#171816] border-[#2c2e2a]'
                                    : 'bg-white border-[#e6e4dc]',
                                error ? 'opacity-45' : 'opacity-100'
                            )}
                        />
                    </div>
                ) : !loading && !error ? (
                    <div className="text-center px-6 max-w-xs flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-xs)] flex items-center justify-center text-[var(--accent)]">
                            <Sparkles size={20} />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">Canvas ready</p>
                            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                                Write Mermaid syntax on the left or pick a template from the sidebar to render live.
                            </p>
                        </div>
                    </div>
                ) : null}

                {/* Non-jarring Syntax Diagnostic Panel */}
                {error && (
                    <div className="absolute top-4 left-4 right-4 z-20 flex justify-center pointer-events-none">
                        <div className="pointer-events-auto max-w-lg w-full rounded-xl border border-[var(--danger-border)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-md)] p-3.5 flex items-start gap-3 fade-up">
                            <div className="w-7 h-7 rounded-lg bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0 mt-0.5">
                                <AlertTriangle size={15} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-[var(--danger)]">
                                    Mermaid syntax error
                                </p>
                                <p className="text-[11px] font-mono text-[var(--text-secondary)] mt-1 whitespace-pre-wrap break-words max-h-24 overflow-y-auto custom-scrollbar leading-relaxed">
                                    {error}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Floating Bottom Canvas Controls */}
                <div
                    className="absolute bottom-4 right-4 z-10 flex items-center gap-1.5"
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <div className="flex items-center p-1 rounded-xl bg-[var(--bg-surface-elevated)]/95 backdrop-blur-md border border-[var(--border-default)] shadow-[var(--shadow-md)]">
                        <button
                            id="canvas-zoom-out"
                            type="button"
                            onClick={handleZoomOut}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                            title="Zoom out"
                            aria-label="Zoom out"
                        >
                            <ZoomOut size={15} />
                        </button>
                        <button
                            id="canvas-zoom-reset"
                            type="button"
                            onClick={handleResetView}
                            className="h-7 px-2 rounded-lg text-[11px] font-mono font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors min-w-[46px]"
                            title="Reset zoom & position"
                        >
                            {Math.round(zoom * 100)}%
                        </button>
                        <button
                            id="canvas-zoom-in"
                            type="button"
                            onClick={handleZoomIn}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                            title="Zoom in"
                            aria-label="Zoom in"
                        >
                            <ZoomIn size={15} />
                        </button>
                        <div className="w-px h-4 bg-[var(--border-default)] mx-0.5" />
                        <button
                            id="canvas-center-btn"
                            type="button"
                            onClick={handleResetView}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                            title="Center & reset canvas"
                            aria-label="Center and reset canvas"
                        >
                            <RotateCcw size={14} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
