'use client';

import React, { useCallback, useRef, useState } from 'react';

interface ResizeHandleProps {
    onResize: (deltaX: number) => void;
    onReset?: () => void;
}

export default function ResizeHandle({ onResize, onReset }: ResizeHandleProps) {
    const startXRef = useRef<number>(0);
    const draggingRef = useRef(false);
    const [dragging, setDragging] = useState(false);

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        e.preventDefault();
        draggingRef.current = true;
        setDragging(true);
        startXRef.current = e.clientX;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }, []);

    const handlePointerMove = useCallback(
        (e: React.PointerEvent) => {
            if (!draggingRef.current) return;
            const deltaX = e.clientX - startXRef.current;
            startXRef.current = e.clientX;
            onResize(deltaX);
        },
        [onResize]
    );

    const handlePointerUp = useCallback((e: React.PointerEvent) => {
        draggingRef.current = false;
        setDragging(false);
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    }, []);

    return (
        <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize editor and preview panes"
            title="Drag to resize · Double-click to reset"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onDoubleClick={onReset}
            className="w-3 shrink-0 cursor-col-resize flex items-center justify-center group select-none"
        >
            <div
                className={`w-[3px] rounded-full transition-all ${
                    dragging
                        ? 'h-16 bg-[var(--accent)]'
                        : 'h-9 bg-[var(--border-strong)] group-hover:h-14 group-hover:bg-[var(--accent)]'
                }`}
            />
        </div>
    );
}
