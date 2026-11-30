// Pure string helpers for mermaid SVG output (no DOM, so they run in tests and on the server).

export interface SvgSize {
    width: number;
    height: number;
}

const ROOT_TAG = /<svg\b[^>]*>/i;

function rootTag(svg: string): string | null {
    const match = svg.match(ROOT_TAG);
    return match ? match[0] : null;
}

function numericAttr(tag: string, name: string): number | null {
    const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*["']\\s*([\\d.]+)(px)?\\s*["']`, 'i'));
    if (!match) return null;
    const value = parseFloat(match[1]);
    return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Natural size of a mermaid SVG. Mermaid sets width="100%" and puts the real
 * size in the viewBox, so read that first and fall back to numeric width/height.
 */
export function getSvgSize(svg: string): SvgSize | null {
    const tag = rootTag(svg);
    if (!tag) return null;

    const viewBox = tag.match(/\sviewBox\s*=\s*["']([^"']+)["']/i);
    if (viewBox) {
        const parts = viewBox[1].trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
            return { width: parts[2], height: parts[3] };
        }
    }

    const width = numericAttr(tag, 'width');
    const height = numericAttr(tag, 'height');
    return width && height ? { width, height } : null;
}

/**
 * Give the root <svg> an explicit pixel size and drop mermaid's responsive
 * max-width style, so the file renders at its real size when opened standalone
 * or drawn onto a canvas.
 */
export function withExplicitSize(svg: string, size: SvgSize): string {
    const tag = rootTag(svg);
    if (!tag) return svg;

    let next = tag
        .replace(/\s(width|height)\s*=\s*["'][^"']*["']/gi, '')
        .replace(/\sstyle\s*=\s*(["'])(.*?)\1/i, (_m, quote: string, style: string) => {
            const cleaned = style
                .split(';')
                .map((rule) => rule.trim())
                .filter((rule) => rule && !/^max-width\s*:/i.test(rule))
                .join('; ');
            return cleaned ? ` style=${quote}${cleaned}${quote}` : '';
        });

    if (!/\sxmlns\s*=/.test(next)) {
        next = next.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    next = next.replace(/^<svg\b/i, `<svg width="${size.width}" height="${size.height}"`);

    return svg.replace(tag, next);
}

/**
 * Paint a background behind the diagram. Mermaid leaves SVGs transparent, which makes
 * dark-theme diagrams (light text) unreadable when opened on a white page.
 */
export function withBackground(svg: string, color: string): string {
    const tag = rootTag(svg);
    if (!tag) return svg;
    const rule = `background-color: ${color}`;
    let next: string;
    if (/\sstyle\s*=\s*["']/i.test(tag)) {
        next = tag.replace(/\sstyle\s*=\s*(["'])(.*?)\1/i, (_m, quote: string, style: string) => {
            const rules = style
                .split(';')
                .map((r) => r.trim())
                .filter((r) => r && !/^background(-color)?\s*:/i.test(r));
            return ` style=${quote}${[...rules, rule].join('; ')}${quote}`;
        });
    } else {
        next = tag.replace(/^<svg\b/i, `<svg style="${rule}"`);
    }
    return svg.replace(tag, next);
}

export function byteLength(value: string): number {
    return new TextEncoder().encode(value).length;
}

// DynamoDB items are capped at 400KB; leave room for code, title and other fields.
export const MAX_SVG_PREVIEW_BYTES = 250_000;

/** The SVG to store as the thumbnail, or null when it is too large to save with the item. */
export function svgPreviewForSave(svg: string, code: string): string | null {
    const budget = MAX_SVG_PREVIEW_BYTES - Math.max(0, byteLength(code) - 50_000);
    return byteLength(svg) <= budget ? svg : null;
}

export function sanitizeFilename(name: string): string {
    return name.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().replace(/\s+/g, '-') || 'diagram';
}
