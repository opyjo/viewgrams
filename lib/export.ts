import { renderMermaid } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import { getSvgSize, sanitizeFilename, withExplicitSize } from '@/lib/svg-utils';

export type ExportType = 'svg' | 'png';

const PNG_SCALE = 2;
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

async function svgToPng(svg: string, width: number, height: number): Promise<Blob> {
    let scale = PNG_SCALE;
    if (width * height * scale * scale > MAX_CANVAS_PIXELS) {
        scale = Math.sqrt(MAX_CANVAS_PIXELS / (width * height));
    }

    // A data: URL (not blob:) keeps Chrome from tainting the canvas.
    const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');

    ctx.fillStyle = '#ffffff';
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

/**
 * Render the current code and download it. Renders fresh rather than reading the
 * preview DOM, so the file matches the editor even while the preview is debouncing.
 */
export async function exportDiagram(code: string, title: string, type: ExportType): Promise<void> {
    if (!code.trim()) throw new Error('Nothing to export yet.');

    // PNG needs labels as SVG text so the canvas can draw them; SVG keeps the preview's look.
    const { svg: rendered, error } = await renderMermaid(code, { forExport: type === 'png' });
    if (error || !rendered) {
        throw new Error('Fix the diagram errors before exporting.');
    }

    const clean = sanitizeSvg(rendered);
    const size = getSvgSize(clean);
    if (!size) throw new Error('Could not determine the diagram size.');

    const sized = withExplicitSize(clean, size);
    const filename = sanitizeFilename(title || 'diagram');

    if (type === 'svg') {
        downloadBlob(new Blob([sized], { type: 'image/svg+xml;charset=utf-8' }), `${filename}.svg`);
        return;
    }

    const png = await svgToPng(sized, size.width, size.height);
    downloadBlob(png, `${filename}.png`);
}
