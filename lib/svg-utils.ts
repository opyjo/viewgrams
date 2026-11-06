import type { Size } from '@/lib/viewport';
import { sanitizeSvg } from '@/lib/sanitize';

/** Reads a diagram's natural size from its viewBox, falling back to width/height or its max-width style. */
export function getSvgSize(svg: SVGSVGElement): Size | null {
    const viewBox = svg.getAttribute('viewBox');
    if (viewBox) {
        const parts = viewBox.split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
            return { width: parts[2], height: parts[3] };
        }
    }
    const width = Number.parseFloat(svg.getAttribute('width') ?? '') || Number.parseFloat(svg.style.maxWidth);
    const height = Number.parseFloat(svg.getAttribute('height') ?? '');
    if (width > 0 && height > 0) return { width, height };
    return null;
}

/**
 * Mermaid emits `width="100%"` with a max-width style, which makes the SVG
 * size depend on its container. Pin it to its natural size instead so zooming
 * and exporting work from real dimensions.
 */
export function pinSvgSize(svg: SVGSVGElement): Size | null {
    const size = getSvgSize(svg);
    if (!size) return null;
    svg.setAttribute('width', String(size.width));
    svg.setAttribute('height', String(size.height));
    svg.style.maxWidth = 'none';
    return size;
}

/**
 * Sanitizes and parses SVG markup into a detached element. Uses the HTML
 * parser because Mermaid output isn't always well-formed XML (e.g. `<br>`).
 */
export function parseSvgMarkup(markup: string): SVGSVGElement | null {
    const holder = document.createElement('div');
    holder.innerHTML = sanitizeSvg(markup);
    return holder.querySelector('svg');
}

/** True for the image thumbnails saved by newer versions (older records hold raw SVG markup). */
export function isImageDataUrl(value: string): boolean {
    return /^data:image\/(png|webp|jpeg);base64,/.test(value);
}
