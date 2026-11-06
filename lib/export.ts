import { renderMermaid } from '@/lib/mermaid-utils';
import { parseSvgMarkup, pinSvgSize } from '@/lib/svg-utils';
import { resolveBackground, type DiagramSettings } from '@/lib/diagram-settings';
import type { Size } from '@/lib/viewport';

export type ExportAction =
    | 'svg'
    | 'png-1x'
    | 'png-2x'
    | 'png-4x'
    | 'copy-png'
    | 'copy-svg'
    | 'mmd'
    | 'markdown';

export const PNG_SCALES: Record<'png-1x' | 'png-2x' | 'png-4x', number> = {
    'png-1x': 1,
    'png-2x': 2,
    'png-4x': 4,
};

// Browsers refuse to create canvases beyond these limits (Chrome/Firefox/Safari's common ground).
const MAX_CANVAS_SIDE = 16384;
const MAX_CANVAS_AREA = 268_435_456;

export function sanitizeFilename(name: string): string {
    return name.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().replace(/\s+/g, '-') || 'diagram';
}

export function buildMarkdownSnippet(code: string): string {
    return `\`\`\`mermaid\n${code.trimEnd()}\n\`\`\`\n`;
}

/** Largest scale ≤ `requested` that keeps the canvas within browser limits. */
export function clampCanvasScale(size: Size, requested: number): number {
    const bySide = Math.min(MAX_CANVAS_SIDE / size.width, MAX_CANVAS_SIDE / size.height);
    const byArea = Math.sqrt(MAX_CANVAS_AREA / (size.width * size.height));
    return Math.max(0.01, Math.min(requested, bySide, byArea));
}

export interface ExportSvg {
    markup: string;
    size: Size;
    background: string | null;
}

/**
 * Renders a fresh, self-contained copy of the diagram for export: plain SVG
 * text labels (portable, canvas-safe), a pinned size and a real background.
 */
export async function renderExportSvg(code: string, settings: DiagramSettings): Promise<ExportSvg> {
    const result = await renderMermaid(code, { theme: settings.theme, look: settings.look, svgLabels: true });
    if (result.error || !result.svg) {
        throw new Error(result.error ? 'Fix the diagram errors before exporting.' : 'Nothing to export yet.');
    }

    const svg = parseSvgMarkup(result.svg);
    if (!svg) throw new Error('Could not read the rendered diagram.');
    const size = pinSvgSize(svg);
    if (!size) throw new Error('Could not determine the diagram size.');

    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

    const background = resolveBackground(settings);
    if (background) {
        const [minX = 0, minY = 0] = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String(minX));
        rect.setAttribute('y', String(minY));
        rect.setAttribute('width', String(size.width));
        rect.setAttribute('height', String(size.height));
        rect.setAttribute('fill', background);
        svg.insertBefore(rect, svg.firstChild);
    }

    return { markup: new XMLSerializer().serializeToString(svg), size, background };
}

function loadImage(markup: string): Promise<{ image: HTMLImageElement; release: () => void }> {
    const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve({ image, release: () => URL.revokeObjectURL(url) });
        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('The browser could not load the diagram image.'));
        };
        image.src = url;
    });
}

async function drawToCanvas(exported: ExportSvg, scale: number): Promise<HTMLCanvasElement> {
    const { image, release } = await loadImage(exported.markup);
    try {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(exported.size.width * scale));
        canvas.height = Math.max(1, Math.round(exported.size.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is not available in this browser.');
        if (exported.background) {
            context.fillStyle = exported.background;
            context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas;
    } finally {
        release();
    }
}

export async function svgToPngBlob(exported: ExportSvg, requestedScale: number): Promise<{ blob: Blob; scale: number }> {
    const scale = clampCanvasScale(exported.size, requestedScale);
    const canvas = await drawToCanvas(exported, scale);
    const blob = await new Promise<Blob | null>((resolve, reject) => {
        try {
            canvas.toBlob(resolve, 'image/png');
        } catch {
            reject(new Error('The browser blocked PNG export for this diagram. Try SVG instead.'));
        }
    });
    if (!blob) throw new Error('PNG export failed. Try SVG instead.');
    return { blob, scale };
}

export function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Give the browser a moment to start the download before freeing the URL.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Keep thumbnails small: they are stored on the diagram record, which DynamoDB caps at 400 KB. */
export const MAX_THUMBNAIL_BYTES = 120_000;
const THUMBNAIL_WIDTHS = [480, 360, 240];

/**
 * Creates a compact thumbnail for the saved-diagrams list: a WebP (or PNG)
 * data URL a few dozen KB in size, instead of the full SVG. Falls back to
 * small SVG markup, and to null when nothing fits.
 */
export async function createThumbnail(code: string, settings: DiagramSettings): Promise<string | null> {
    let exported: ExportSvg;
    try {
        exported = await renderExportSvg(code, { ...settings, background: settings.background === 'transparent' ? 'white' : settings.background });
    } catch {
        return null;
    }

    for (const width of THUMBNAIL_WIDTHS) {
        try {
            const scale = Math.min(1, width / exported.size.width);
            const canvas = await drawToCanvas(exported, scale);
            for (const quality of [0.82, 0.6]) {
                const dataUrl = canvas.toDataURL('image/webp', quality);
                if (dataUrl.length <= MAX_THUMBNAIL_BYTES) return dataUrl;
            }
        } catch {
            break; // Canvas export blocked: fall through to the SVG fallback.
        }
    }

    return exported.markup.length <= MAX_THUMBNAIL_BYTES ? exported.markup : null;
}
