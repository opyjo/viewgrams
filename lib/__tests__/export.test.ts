import { describe, expect, it, vi } from 'vitest';

// Rendering needs a browser; these tests only cover the pure helpers.
vi.mock('@/lib/mermaid-utils', () => ({ renderMermaid: vi.fn() }));

import { buildMarkdownSnippet, clampCanvasScale, sanitizeFilename } from '../export';
import { isImageDataUrl } from '../svg-utils';

describe('sanitizeFilename', () => {
    it('produces a safe, dashed file name', () => {
        expect(sanitizeFilename('My Diagram: v2/final!')).toBe('My-Diagram-v2final');
        expect(sanitizeFilename('***')).toBe('diagram');
    });
});

describe('buildMarkdownSnippet', () => {
    it('wraps the code in a mermaid fence', () => {
        expect(buildMarkdownSnippet('graph TD\n  A-->B\n\n')).toBe('```mermaid\ngraph TD\n  A-->B\n```\n');
    });
});

describe('clampCanvasScale', () => {
    it('keeps the requested scale for normal diagrams', () => {
        expect(clampCanvasScale({ width: 800, height: 600 }, 4)).toBe(4);
    });

    it('reduces the scale for very large diagrams', () => {
        const scale = clampCanvasScale({ width: 10000, height: 2000 }, 4);
        expect(scale).toBeLessThan(4);
        expect(10000 * scale).toBeLessThanOrEqual(16384);
    });
});

describe('isImageDataUrl', () => {
    it('tells image thumbnails apart from SVG markup', () => {
        expect(isImageDataUrl('data:image/webp;base64,AAAA')).toBe(true);
        expect(isImageDataUrl('<svg></svg>')).toBe(false);
    });
});
