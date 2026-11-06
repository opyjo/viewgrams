'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useToast } from '@/components/ui/Toast';
import type { DiagramSettings } from '@/lib/diagram-settings';
import {
    PNG_SCALES,
    buildMarkdownSnippet,
    downloadBlob,
    renderExportSvg,
    sanitizeFilename,
    svgToPngBlob,
    type ExportAction,
} from '@/lib/export';

interface ExportSource {
    code: string;
    title: string;
    settings: DiagramSettings;
}

/** Runs every export/copy action for the current diagram and reports the outcome with a toast. */
export function useDiagramExport({ code, title, settings }: ExportSource) {
    const { toast } = useToast();
    const sourceRef = useRef<ExportSource>({ code, title, settings });
    useEffect(() => {
        sourceRef.current = { code, title, settings };
    }, [code, title, settings]);

    return useCallback(async (action: ExportAction) => {
        const { code: currentCode, title: currentTitle, settings: currentSettings } = sourceRef.current;
        const filename = sanitizeFilename(currentTitle || 'diagram');

        if (!currentCode.trim()) {
            toast('Nothing to export yet.', 'error');
            return;
        }

        try {
            switch (action) {
                case 'mmd':
                    downloadBlob(new Blob([currentCode], { type: 'text/plain;charset=utf-8' }), `${filename}.mmd`);
                    toast('Mermaid source downloaded');
                    return;
                case 'markdown':
                    await navigator.clipboard.writeText(buildMarkdownSnippet(currentCode));
                    toast('Markdown code block copied');
                    return;
                case 'svg': {
                    const exported = await renderExportSvg(currentCode, currentSettings);
                    downloadBlob(new Blob([exported.markup], { type: 'image/svg+xml;charset=utf-8' }), `${filename}.svg`);
                    toast('SVG exported');
                    return;
                }
                case 'copy-svg': {
                    const exported = await renderExportSvg(currentCode, currentSettings);
                    await navigator.clipboard.writeText(exported.markup);
                    toast('SVG markup copied');
                    return;
                }
                case 'copy-png': {
                    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
                        throw new Error('This browser cannot copy images. Use Export PNG instead.');
                    }
                    // Pass the promise straight to ClipboardItem so Safari keeps the click's permission.
                    const blobPromise = renderExportSvg(currentCode, currentSettings)
                        .then((exported) => svgToPngBlob(exported, 2))
                        .then(({ blob }) => blob);
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
                    toast('PNG copied to clipboard');
                    return;
                }
                case 'png-1x':
                case 'png-2x':
                case 'png-4x': {
                    const requested = PNG_SCALES[action];
                    const exported = await renderExportSvg(currentCode, currentSettings);
                    const { blob, scale } = await svgToPngBlob(exported, requested);
                    downloadBlob(blob, `${filename}${requested > 1 ? `@${requested}x` : ''}.png`);
                    toast(
                        scale < requested
                            ? `PNG exported at ${scale.toFixed(1)}× (the diagram is too large for ${requested}×)`
                            : `PNG exported at ${requested}×`,
                        scale < requested ? 'info' : 'success',
                    );
                    return;
                }
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Export failed.';
            toast(message.includes('denied') || message.includes('not allowed') ? 'Clipboard access was blocked by the browser.' : message, 'error');
        }
    }, [toast]);
}
