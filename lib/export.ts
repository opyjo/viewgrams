import { renderMermaid } from '@/lib/mermaid-utils';
import { getThemeFromCode, themeBackground } from '@/lib/mermaid-theme';
import { sanitizeSvg } from '@/lib/sanitize';
import { getSvgSize, sanitizeFilename, withBackground, withExplicitSize, type SvgSize } from '@/lib/svg-utils';

export type ExportAction = 'svg' | 'png' | 'png-hd' | 'copy-png' | 'copy-svg' | 'copy-code';

const PNG_SCALE = 2;
const PNG_HD_SCALE = 4;
// Browsers cap canvas size (Safari ~16.7M pixels); scale down huge diagrams rather than failing.
const MAX_CANVAS_PIXELS = 16_000_000;

function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
}

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Could not load the diagram image for PNG export.'));
        img.src = src;
    });
}

async function svgToPng(svg: string, size: SvgSize, scale: number, background: string): Promise<Blob> {
    if (size.width * size.height * scale * scale > MAX_CANVAS_PIXELS) {
        scale = Math.sqrt(MAX_CANVAS_PIXELS / (size.width * size.height));
    }

    // A data: URL (not blob:) keeps Chrome from tainting the canvas.
    const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(size.width * scale));
    canvas.height = Math.max(1, Math.round(size.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve, reject) => {
        try {
            canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed.'))), 'image/png');
        } catch {
            reject(new Error('This browser blocked PNG export for this diagram. Try exporting as SVG.'));
        }
    });
}

interface PreparedSvg {
    svg: string;
    size: SvgSize;
    background: string;
}

/**
 * Render the current code for export. Renders fresh rather than reading the preview DOM,
 * so the file matches the editor even while the preview is debouncing.
 */
async function prepareSvg(code: string, forRaster: boolean): Promise<PreparedSvg> {
    if (!code.trim()) throw new Error('Nothing to export yet.');

    // Rasterizing needs labels as SVG text so the canvas can draw them; SVG keeps the preview's look.
    const { svg: rendered, error } = await renderMermaid(code, { forExport: forRaster });
    if (error || !rendered) throw new Error('Fix the diagram errors before exporting.');

    const clean = sanitizeSvg(rendered);
    const size = getSvgSize(clean);
    if (!size) throw new Error('Could not determine the diagram size.');

    const background = themeBackground(getThemeFromCode(code));
    let svg = withExplicitSize(clean, size);
    // Mermaid SVGs are transparent; keep non-white themes (dark) readable when opened elsewhere.
    if (background !== '#ffffff') svg = withBackground(svg, background);
    return { svg, size, background };
}

async function renderPng(code: string, scale: number): Promise<Blob> {
    const { svg, size, background } = await prepareSvg(code, true);
    return svgToPng(svg, size, scale, background);
}

function requireClipboard(kind: 'image' | 'text') {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
        throw new Error('Clipboard access is not available here.');
    }
    if (kind === 'image' && (typeof ClipboardItem === 'undefined' || !navigator.clipboard.write)) {
        throw new Error("This browser can't copy images. Use Export PNG instead.");
    }
}

/**
 * Run an export menu action. Resolves to a confirmation message for copy actions.
 *
 * Copy actions start the clipboard write before any await: Safari only allows clipboard
 * access during the click, so the (slow) render is handed over as a promise.
 */
export function runExportAction(action: ExportAction, code: string, title: string): Promise<string | null> {
    const filename = sanitizeFilename(title || 'diagram');

    switch (action) {
        case 'copy-code': {
            requireClipboard('text');
            if (!code.trim()) return Promise.reject(new Error('Nothing to copy yet.'));
            return navigator.clipboard.writeText(code).then(() => 'Mermaid code copied');
        }
        case 'copy-png': {
            requireClipboard('image');
            const png = renderPng(code, PNG_SCALE);
            return navigator.clipboard
                .write([new ClipboardItem({ 'image/png': png })])
                .then(() => 'Diagram copied as an image')
                .catch(async (err) => {
                    // Surface the render error (e.g. syntax error) rather than a generic clipboard one.
                    await png;
                    throw err;
                });
        }
        case 'copy-svg': {
            requireClipboard('text');
            const text = prepareSvg(code, false).then(({ svg }) => svg);
            const write = typeof ClipboardItem !== 'undefined' && navigator.clipboard.write
                ? navigator.clipboard.write([
                      new ClipboardItem({ 'text/plain': text.then((svg) => new Blob([svg], { type: 'text/plain' })) }),
                  ])
                : text.then((svg) => navigator.clipboard.writeText(svg));
            return write
                .then(() => 'SVG code copied')
                .catch(async (err) => {
                    await text;
                    throw err;
                });
        }
        case 'svg':
            return prepareSvg(code, false).then(({ svg }) => {
                downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${filename}.svg`);
                return null;
            });
        case 'png':
        case 'png-hd':
            return renderPng(code, action === 'png-hd' ? PNG_HD_SCALE : PNG_SCALE).then((blob) => {
                downloadBlob(blob, action === 'png-hd' ? `${filename}@4x.png` : `${filename}.png`);
                return null;
            });
    }
}

/** Background for a saved thumbnail, so dark-theme diagrams stay readable on the Saved page. */
export function thumbnailForCode(svg: string, code: string): string {
    const background = themeBackground(getThemeFromCode(code));
    return background === '#ffffff' ? svg : withBackground(svg, background);
}
