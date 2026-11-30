'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Maximize, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { SvgSize } from '@/lib/svg-utils';
import { cn } from '@/lib/utils';

interface DiagramViewportProps {
    svg: string | null;
    size: SvgSize | null;
    /** Card colour behind the diagram (mermaid SVGs are transparent). */
    background?: string;
    /** Fade the diagram, e.g. while it is stale because the code has an error. */
    dimmed?: boolean;
    /** Shown over the diagram, e.g. an error banner. */
    overlay?: React.ReactNode;
    /** Shown instead of the diagram when there is no SVG. */
    empty?: React.ReactNode;
    /** Extra toolbar buttons, placed before the zoom controls. */
    toolbarStart?: React.ReactNode;
    tone?: 'light' | 'dark';
    className?: string;
}

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 4;
const STEP = 1.25;
// p-6 around the card + p-4 inside it + 1px border on each side.
const CHROME_PX = 48 + 32 + 2;

const clamp = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

/** Largest zoom that shows the whole diagram, never above 100% so small diagrams stay crisp. */
function computeFit(box: { width: number; height: number } | null, size: SvgSize | null): number {
    if (!box || !size) return 1;
    const availW = box.width - CHROME_PX;
    const availH = box.height - CHROME_PX;
    if (availW <= 0 || availH <= 0) return 1;
    return clamp(Math.min(availW / size.width, availH / size.height, 1));
}

const subscribeFullscreen = (onChange: () => void) => {
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
};
const noopSubscribe = () => () => {};

interface Anchor {
    /** Point inside the diagram, as a fraction of its width/height. */
    fx: number;
    fy: number;
    /** Where that point should stay on screen. */
    clientX: number;
    clientY: number;
}

/**
 * Pan/zoom surface for a rendered diagram. Zoom changes the diagram's real size (not a CSS
 * transform), so the scroll area always covers it; "Fit" shows the whole diagram.
 */
export default function DiagramViewport({
    svg,
    size,
    background = '#ffffff',
    dimmed,
    overlay,
    empty,
    toolbarStart,
    tone = 'light',
    className,
}: DiagramViewportProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const diagramRef = useRef<HTMLDivElement>(null);
    const [manualZoom, setManualZoom] = useState(1);
    // Until the user zooms, the diagram follows "fit" as it or the panel changes size.
    const [fitMode, setFitMode] = useState(true);
    const [box, setBox] = useState<{ width: number; height: number } | null>(null);
    const [dragging, setDragging] = useState(false);
    const zoom = fitMode ? computeFit(box, size) : manualZoom;

    const fullscreen = useSyncExternalStore(
        subscribeFullscreen,
        () => !!rootRef.current && document.fullscreenElement === rootRef.current,
        () => false,
    );
    const fullscreenSupported = useSyncExternalStore(noopSubscribe, () => !!document.fullscreenEnabled, () => false);
    // Fallback when real fullscreen is unavailable or refused (iPhone Safari, iframes without
    // the permission): fill the browser window instead.
    const [expanded, setExpanded] = useState(false);
    const isFull = fullscreen || expanded;
    const anchorRef = useRef<Anchor | null>(null);
    const dragRef = useRef<{ x: number; y: number; left: number; top: number; moved: boolean; id: number } | null>(null);

    // Track the panel size (the observer reports once on start, then on every resize).
    useEffect(() => {
        const el = scrollRef.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(() => setBox({ width: el.clientWidth, height: el.clientHeight }));
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // Keep the anchored point under the cursor (or the view centre) after a zoom.
    useLayoutEffect(() => {
        const anchor = anchorRef.current;
        const el = scrollRef.current;
        const diagram = diagramRef.current;
        anchorRef.current = null;
        if (!anchor || !el || !diagram) return;
        const rect = diagram.getBoundingClientRect();
        el.scrollLeft += rect.left + anchor.fx * rect.width - anchor.clientX;
        el.scrollTop += rect.top + anchor.fy * rect.height - anchor.clientY;
    }, [zoom]);

    const zoomTo = useCallback((next: number, point?: { clientX: number; clientY: number }) => {
        const el = scrollRef.current;
        const diagram = diagramRef.current;
        if (el && diagram) {
            const rect = diagram.getBoundingClientRect();
            const view = el.getBoundingClientRect();
            const clientX = point?.clientX ?? view.left + view.width / 2;
            const clientY = point?.clientY ?? view.top + view.height / 2;
            anchorRef.current = {
                fx: rect.width ? (clientX - rect.left) / rect.width : 0.5,
                fy: rect.height ? (clientY - rect.top) / rect.height : 0.5,
                clientX,
                clientY,
            };
        }
        setFitMode(false);
        setManualZoom(clamp(next));
    }, []);

    const zoomIn = () => zoomTo(zoom * STEP);
    const zoomOut = () => zoomTo(zoom / STEP);
    const actualSize = () => zoomTo(1);
    const fit = () => setFitMode(true);

    // Ctrl/Cmd + wheel (and trackpad pinch, which sends ctrl+wheel) zooms toward the cursor.
    const zoomRef = useRef(zoom);
    useEffect(() => {
        zoomRef.current = zoom;
    }, [zoom]);
    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        const onWheel = (e: WheelEvent) => {
            if (!(e.ctrlKey || e.metaKey)) return;
            e.preventDefault();
            zoomTo(zoomRef.current * Math.exp(-e.deltaY * 0.0025), e);
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, [zoomTo]);

    // Drag with the mouse to pan. Touch keeps native scrolling.
    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType !== 'mouse' || e.button !== 0 || !svg) return;
        const el = scrollRef.current!;
        dragRef.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false, id: e.pointerId };
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (!drag) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        if (!drag.moved) {
            drag.moved = true;
            e.currentTarget.setPointerCapture(drag.id);
            setDragging(true);
        }
        const el = scrollRef.current!;
        el.scrollLeft = drag.left - dx;
        el.scrollTop = drag.top - dy;
    };
    const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        dragRef.current = null;
        if (drag?.moved && e.currentTarget.hasPointerCapture(drag.id)) e.currentTarget.releasePointerCapture(drag.id);
        setDragging(false);
    };

    const toggleFullscreen = () => {
        if (expanded) return setExpanded(false);
        if (document.fullscreenElement) return void document.exitFullscreen();
        const root = rootRef.current;
        if (!root) return;
        if (!fullscreenSupported || !root.requestFullscreen) return setExpanded(true);
        let settled = false;
        root.requestFullscreen().then(
            () => { settled = true; },
            () => { settled = true; setExpanded(true); },
        );
        // Some embedded browsers neither enter fullscreen nor reject; don't let the click do nothing.
        window.setTimeout(() => {
            if (!settled && document.fullscreenElement !== root) setExpanded(true);
        }, 800);
    };

    // If real fullscreen starts after the fallback kicked in, drop the fallback.
    useEffect(() => {
        const onChange = () => {
            if (document.fullscreenElement && document.fullscreenElement === rootRef.current) setExpanded(false);
        };
        document.addEventListener('fullscreenchange', onChange);
        return () => document.removeEventListener('fullscreenchange', onChange);
    }, []);

    useEffect(() => {
        if (!expanded) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setExpanded(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [expanded]);

    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === '+' || e.key === '=') zoomIn();
        else if (e.key === '-' || e.key === '_') zoomOut();
        else if (e.key === '0') fit();
        else if (e.key === '1') actualSize();
        else return;
        e.preventDefault();
    };

    const isDark = tone === 'dark';
    const button = cn('p-2 transition-colors', isDark ? 'text-slate-200 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100');
    const divider = cn('w-[1px] h-4', isDark ? 'bg-white/10' : 'bg-slate-200');

    return (
        // min-w-0/min-h-0: as a flex child this must not grow to the zoomed diagram's size; the inner area scrolls instead.
        <div
            ref={rootRef}
            className={cn(
                'relative flex flex-col overflow-hidden min-w-0 min-h-0',
                className,
                fullscreen && 'bg-slate-100',
                expanded && 'fixed inset-0 z-50 h-auto rounded-none border-0 bg-slate-100',
            )}
        >
            {overlay}

            <div className='absolute bottom-6 right-6 flex items-center gap-2 z-10'>
                <div
                    className={cn(
                        'flex items-center backdrop-blur-md border rounded-lg shadow-lg overflow-visible',
                        isDark ? 'bg-slate-900/70 border-white/10' : 'bg-white/90 border-slate-200',
                    )}
                >
                    {toolbarStart}
                    <button onClick={zoomOut} className={button} title='Zoom out (-)' aria-label='Zoom out'>
                        <ZoomOut size={18} />
                    </button>
                    <div className={divider} />
                    <button
                        onClick={actualSize}
                        className={cn(button, 'px-2 py-1 text-xs font-medium tabular-nums min-w-[3.25rem]')}
                        title='Actual size (1)'
                        aria-label='Actual size'
                    >
                        {Math.round(zoom * 100)}%
                    </button>
                    <div className={divider} />
                    <button onClick={zoomIn} className={button} title='Zoom in (+)' aria-label='Zoom in'>
                        <ZoomIn size={18} />
                    </button>
                    <div className={divider} />
                    <button
                        onClick={fit}
                        className={cn(button, fitMode && (isDark ? 'bg-white/10' : 'bg-slate-100'))}
                        title='Fit to view (0)'
                        aria-label='Fit to view'
                        aria-pressed={fitMode}
                    >
                        <Maximize size={18} />
                    </button>
                    <div className={divider} />
                    <button
                        onClick={toggleFullscreen}
                        className={button}
                        title={isFull ? 'Exit full screen (Esc)' : 'Full screen'}
                        aria-label={isFull ? 'Exit full screen' : 'Full screen'}
                    >
                        {isFull ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                    </button>
                </div>
            </div>

            <div
                ref={scrollRef}
                tabIndex={0}
                onKeyDown={onKeyDown}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                aria-label='Diagram viewer. Drag to pan, Ctrl or Cmd + scroll to zoom.'
                className={cn(
                    'flex-1 min-w-0 min-h-0 overflow-auto p-6 flex outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-inset',
                    svg && (dragging ? 'cursor-grabbing select-none' : 'cursor-grab'),
                )}
            >
                {svg ? (
                    <div
                        className={cn('m-auto shrink-0 rounded-xl p-4 shadow-md border transition-opacity', dimmed && 'opacity-50')}
                        style={{ backgroundColor: background, borderColor: background === '#ffffff' ? '#e2e8f0' : 'transparent' }}
                    >
                        <div
                            ref={diagramRef}
                            className='diagram-canvas'
                            style={size ? { width: size.width * zoom, height: size.height * zoom } : undefined}
                            dangerouslySetInnerHTML={{ __html: svg }}
                        />
                    </div>
                ) : (
                    <div className='m-auto'>{empty}</div>
                )}
            </div>
        </div>
    );
}
