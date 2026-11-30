'use client';

import React, { useEffect, useState, useRef } from 'react';
import { renderMermaid } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import { getSvgSize, type SvgSize } from '@/lib/svg-utils';
import { formatErrorMessage, locateErrorLine } from '@/lib/mermaid-language';
import { getThemeFromCode, themeBackground, type ThemeId } from '@/lib/mermaid-theme';
import { cn } from '@/lib/utils';
import { AlertCircle, Eye, Loader2 } from 'lucide-react';
import DiagramViewport from './DiagramViewport';
import ThemePicker from './ThemePicker';

interface PreviewPanelProps {
    code: string;
    className?: string;
    onRendered?: (svg: string | null) => void;
    onView?: () => void;
    /** Theme of the live (undebounced) code, so the picker reflects a change immediately. */
    theme?: ThemeId;
    onThemeChange?: (theme: ThemeId) => void;
}

export default function PreviewPanel({ code, className, onRendered, onView, theme, onThemeChange }: PreviewPanelProps) {
    // Last successful render. Kept on screen while the code has a syntax error.
    const [svg, setSvg] = useState<string | null>(null);
    const [size, setSize] = useState<SvgSize | null>(null);
    const [error, setError] = useState<{ message: string; line: number } | null>(null);
    const [loading, setLoading] = useState(false);
    // Theme the shown SVG was rendered with; decides the card colour behind it.
    const [renderedTheme, setRenderedTheme] = useState<ThemeId>('default');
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
                setRenderedTheme(getThemeFromCode(code));
                setError(null);
                onRenderedRef.current?.(sanitized);
            }
            setLoading(false);
        };

        updateDiagram();
    }, [code]);

    const toolbarStart = (
        <>
            {onView && (
                <button
                    onClick={onView}
                    className='p-2 hover:bg-slate-100 transition-colors text-slate-600'
                    title='Open focus view'
                    aria-label='Open focus view'
                >
                    <Eye size={18} />
                </button>
            )}
            {onThemeChange && <ThemePicker value={theme ?? renderedTheme} onChange={onThemeChange} />}
            {(onView || onThemeChange) && <div className='w-[1px] h-4 bg-slate-200' />}
        </>
    );

    const overlay = (
        <>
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
        </>
    );

    const empty = error ? (
        <div className='max-w-md w-full bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start gap-4'>
            <AlertCircle className='text-red-500 shrink-0 mt-1' size={24} />
            <div className='min-w-0'>
                <h3 className='font-semibold text-red-700 mb-1'>Syntax error on line {error.line}</h3>
                <p className='text-sm text-red-600 font-mono whitespace-pre-wrap break-words'>{error.message}</p>
            </div>
        </div>
    ) : (
        <div className='text-slate-500 flex flex-col items-center gap-3'>
            <div className='w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center border border-slate-200'>
                <AlertCircle size={32} className='text-slate-400' />
            </div>
            <p className='text-sm text-slate-500'>Start typing to render your diagram.</p>
        </div>
    );

    return (
        <DiagramViewport
            svg={svg}
            size={size}
            background={themeBackground(renderedTheme)}
            dimmed={!!error}
            overlay={overlay}
            empty={empty}
            toolbarStart={toolbarStart}
            className={cn('h-full bg-gradient-to-br from-white via-blue-50/20 to-purple-50/20 border border-slate-200 rounded-2xl shadow-lg', className)}
        />
    );
}
