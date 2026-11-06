'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { pinSvgSize } from '@/lib/svg-utils';
import { fitTransform, wheelZoomFactor, zoomAt, type Size, type ViewTransform } from '@/lib/viewport';

interface DiagramViewportProps {
    /** Sanitized SVG markup (inserted as-is). */
    svg: string;
    /** Canvas colour; null shows a checkerboard for a transparent background. */
    background: string | null;
    /** Fade the diagram (e.g. while showing an outdated render). */
    dimmed?: boolean;
    /** Extra toolbar buttons, shown before the zoom controls. */
    toolbarStart?: React.ReactNode;
    /** Toolbar look: light panel (editor) or dark glass (focus view). */
    toolbarVariant?: 'light' | 'dark';
    className?: string;
}

const BUTTON_ZOOM_FACTOR = 1.25;
const KEY_PAN_STEP = 60;

type Point = { x: number; y: number };

export default function DiagramViewport({
    svg,
    background,
    dimmed,
    toolbarStart,
    toolbarVariant = 'light',
    className,
}: DiagramViewportProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const [transform, setTransform] = useState<ViewTransform>({ x: 0, y: 0, scale: 1 });
    const [ready, setReady] = useState(false);
    const [dragging, setDragging] = useState(false);
    const contentSize = useRef<Size | null>(null);
    // Until the person pans or zooms, keep the diagram fitted as it changes.
    const autoFit = useRef(true);
    const pointers = useRef(new Map<number, Point>());
    const gesture = useRef<{ start: Point; origin: ViewTransform; pinchDistance?: number; pinchCenter?: Point } | null>(null);

    const containerSize = useCallback((): Size => {
        const rect = containerRef.current?.getBoundingClientRect();
        return { width: rect?.width ?? 0, height: rect?.height ?? 0 };
    }, []);

    const fit = useCallback(() => {
        if (!contentSize.current) return;
        autoFit.current = true;
        setTransform(fitTransform(containerSize(), contentSize.current));
    }, [containerSize]);

    const userTransform = useCallback((updater: (current: ViewTransform) => ViewTransform) => {
        autoFit.current = false;
        setTransform(updater);
    }, []);

    // Insert the new SVG ourselves (React never manages these children, so the
    // size we pin below sticks), then refit if the person hasn't moved the view.
    useLayoutEffect(() => {
        const content = contentRef.current;
        if (!content) return;
        content.innerHTML = svg;
        const svgElement = content.querySelector('svg');
        if (!svgElement) return;
        contentSize.current = pinSvgSize(svgElement);
        if (autoFit.current) fit();
        // Measuring the DOM and then showing it is what layout effects are for; this runs before paint.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setReady(true);
    }, [svg, fit]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const observer = new ResizeObserver(() => {
            if (autoFit.current) fit();
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, [fit]);

    const localPoint = useCallback((clientX: number, clientY: number): Point => {
        const rect = containerRef.current?.getBoundingClientRect();
        return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) };
    }, []);

    // Wheel: pinch / Ctrl+wheel zooms toward the cursor, plain wheel pans.
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            if (event.ctrlKey || event.metaKey) {
                const point = localPoint(event.clientX, event.clientY);
                userTransform((current) => zoomAt(current, point, wheelZoomFactor(event.deltaY)));
            } else {
                const dx = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
                const dy = event.shiftKey && event.deltaX === 0 ? 0 : event.deltaY;
                userTransform((current) => ({ ...current, x: current.x - dx, y: current.y - dy }));
            }
        };
        container.addEventListener('wheel', onWheel, { passive: false });
        return () => container.removeEventListener('wheel', onWheel);
    }, [localPoint, userTransform]);

    const beginGesture = () => {
        const points = [...pointers.current.values()];
        if (points.length === 1) {
            gesture.current = { start: points[0], origin: transform };
        } else if (points.length >= 2) {
            const [a, b] = points;
            gesture.current = {
                start: a,
                origin: transform,
                pinchDistance: Math.hypot(b.x - a.x, b.y - a.y),
                pinchCenter: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
            };
        }
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        if ((event.target as HTMLElement).closest('[data-viewport-toolbar]')) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, localPoint(event.clientX, event.clientY));
        setDragging(true);
        beginGesture();
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!pointers.current.has(event.pointerId) || !gesture.current) return;
        pointers.current.set(event.pointerId, localPoint(event.clientX, event.clientY));
        const points = [...pointers.current.values()];
        const { origin, start, pinchDistance, pinchCenter } = gesture.current;

        if (points.length >= 2 && pinchDistance && pinchCenter) {
            const [a, b] = points;
            const distance = Math.hypot(b.x - a.x, b.y - a.y);
            const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            const zoomed = zoomAt(origin, pinchCenter, distance / pinchDistance);
            userTransform(() => ({ ...zoomed, x: zoomed.x + center.x - pinchCenter.x, y: zoomed.y + center.y - pinchCenter.y }));
        } else if (points.length === 1) {
            const [point] = points;
            userTransform(() => ({ ...origin, x: origin.x + point.x - start.x, y: origin.y + point.y - start.y }));
        }
    };

    const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!pointers.current.delete(event.pointerId)) return;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        if (pointers.current.size === 0) {
            gesture.current = null;
            setDragging(false);
        } else {
            beginGesture();
        }
    };

    const zoomFromCenter = (factor: number) => {
        const { width, height } = containerSize();
        userTransform((current) => zoomAt(current, { x: width / 2, y: height / 2 }, factor));
    };

    const resetToActualSize = () => {
        const { width, height } = containerSize();
        userTransform((current) => zoomAt(current, { x: width / 2, y: height / 2 }, 1 / current.scale));
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return;
        const pan = (dx: number, dy: number) => userTransform((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
        switch (event.key) {
            case '+':
            case '=':
                zoomFromCenter(BUTTON_ZOOM_FACTOR);
                break;
            case '-':
                zoomFromCenter(1 / BUTTON_ZOOM_FACTOR);
                break;
            case '0':
                fit();
                break;
            case '1':
                resetToActualSize();
                break;
            case 'ArrowLeft':
                pan(KEY_PAN_STEP, 0);
                break;
            case 'ArrowRight':
                pan(-KEY_PAN_STEP, 0);
                break;
            case 'ArrowUp':
                pan(0, KEY_PAN_STEP);
                break;
            case 'ArrowDown':
                pan(0, -KEY_PAN_STEP);
                break;
            default:
                return;
        }
        event.preventDefault();
    };

    const dark = toolbarVariant === 'dark';
    const buttonClass = cn('p-2 transition-colors', dark ? 'text-slate-200 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100');
    const divider = <div className={cn('w-[1px] h-4', dark ? 'bg-white/10' : 'bg-slate-200')} />;

    return (
        <div
            ref={containerRef}
            tabIndex={0}
            role='application'
            aria-label='Diagram canvas. Drag to pan, Ctrl or pinch to zoom, 0 to fit.'
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onDoubleClick={(event) => {
                if ((event.target as HTMLElement).closest('[data-viewport-toolbar]')) return;
                fit();
            }}
            onKeyDown={handleKeyDown}
            className={cn(
                'relative h-full w-full overflow-hidden select-none outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60 touch-none',
                dragging ? 'cursor-grabbing' : 'cursor-grab',
                background === null && 'viewport-checkerboard',
                className,
            )}
            style={background ? { backgroundColor: background } : undefined}
        >
            <div
                ref={contentRef}
                className={cn('absolute left-0 top-0 origin-top-left transition-opacity duration-200', dimmed && 'opacity-40')}
                style={{
                    transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                    visibility: ready ? 'visible' : 'hidden',
                }}
            />

            <div data-viewport-toolbar className='absolute bottom-4 right-4 z-10 flex items-center gap-2 cursor-default'>
                <div
                    className={cn(
                        'flex items-center rounded-lg border shadow-lg backdrop-blur-md',
                        dark ? 'bg-slate-900/70 border-white/10' : 'bg-white/90 border-slate-200',
                    )}
                >
                    {toolbarStart}
                    <button onClick={() => zoomFromCenter(1 / BUTTON_ZOOM_FACTOR)} className={buttonClass} title='Zoom out (−)'>
                        <ZoomOut size={18} />
                    </button>
                    {divider}
                    <button
                        onClick={resetToActualSize}
                        className={cn('px-2 py-1 text-xs font-medium tabular-nums min-w-[3.25rem]', buttonClass)}
                        title='Actual size (1)'
                    >
                        {Math.round(transform.scale * 100)}%
                    </button>
                    {divider}
                    <button onClick={() => zoomFromCenter(BUTTON_ZOOM_FACTOR)} className={buttonClass} title='Zoom in (+)'>
                        <ZoomIn size={18} />
                    </button>
                    {divider}
                    <button onClick={fit} className={buttonClass} title='Fit to screen (0 or double-click)'>
                        <Maximize size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
}
