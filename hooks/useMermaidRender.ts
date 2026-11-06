'use client';

import { useEffect, useRef, useState } from 'react';
import { renderMermaid } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import type { DiagramLook, DiagramTheme } from '@/lib/diagram-settings';

export interface MermaidRenderState {
    /** The latest diagram that rendered successfully (kept on screen while the code has errors). */
    svg: string | null;
    error: string | null;
    errorLine: number | null;
    /** True when `svg` is from older code because the current code fails to render. */
    stale: boolean;
    /** Only turns on for slow renders, so fast edits don't flash a spinner. */
    rendering: boolean;
}

const SPINNER_DELAY_MS = 300;

const EMPTY: MermaidRenderState = { svg: null, error: null, errorLine: null, stale: false, rendering: false };

export function useMermaidRender(code: string, theme: DiagramTheme, look: DiagramLook): MermaidRenderState {
    const [result, setResult] = useState<Omit<MermaidRenderState, 'rendering'>>(EMPTY);
    const [rendering, setRendering] = useState(false);
    const requestRef = useRef(0);
    const isEmpty = !code.trim();

    useEffect(() => {
        const request = ++requestRef.current;
        if (isEmpty) return;

        const spinnerTimer = window.setTimeout(() => {
            if (request === requestRef.current) setRendering(true);
        }, SPINNER_DELAY_MS);

        renderMermaid(code, { theme, look }).then((rendered) => {
            window.clearTimeout(spinnerTimer);
            // A newer edit started while this one rendered: drop the outdated result.
            if (request !== requestRef.current) return;
            setRendering(false);
            if (rendered.error || !rendered.svg) {
                setResult((previous) => ({
                    svg: previous.svg,
                    error: rendered.error ?? 'Unable to render diagram.',
                    errorLine: rendered.errorLine,
                    stale: previous.svg !== null,
                }));
            } else {
                setResult({ svg: sanitizeSvg(rendered.svg), error: null, errorLine: null, stale: false });
            }
        });

        return () => window.clearTimeout(spinnerTimer);
    }, [code, isEmpty, theme, look]);

    return isEmpty ? EMPTY : { ...result, rendering };
}
