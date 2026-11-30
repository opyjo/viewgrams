import { describe, expect, it } from 'vitest';
import { getSvgSize, MAX_SVG_PREVIEW_BYTES, sanitizeFilename, svgPreviewForSave, withBackground, withExplicitSize } from './svg-utils';

const mermaidSvg =
    '<svg id="m1" width="100%" xmlns="http://www.w3.org/2000/svg" style="max-width: 412.5px; background-color: white;" viewBox="-8 -8 412.5 230" role="graphics-document"><g><rect width="10" height="10"/></g></svg>';

describe('getSvgSize', () => {
    it('reads the size from the viewBox', () => {
        expect(getSvgSize(mermaidSvg)).toEqual({ width: 412.5, height: 230 });
    });

    it('falls back to numeric width and height', () => {
        expect(getSvgSize('<svg width="120px" height="80"></svg>')).toEqual({ width: 120, height: 80 });
    });

    it('returns null when the size is unknown', () => {
        expect(getSvgSize('<svg width="100%"></svg>')).toBeNull();
        expect(getSvgSize('not svg')).toBeNull();
    });

    it('ignores a degenerate viewBox', () => {
        expect(getSvgSize('<svg viewBox="0 0 0 0" width="50" height="40"></svg>')).toEqual({ width: 50, height: 40 });
    });
});

describe('withExplicitSize', () => {
    it('sets pixel size on the root and drops max-width', () => {
        const out = withExplicitSize(mermaidSvg, { width: 412.5, height: 230 });
        const root = out.match(/<svg[^>]*>/)![0];
        expect(root).toContain('width="412.5"');
        expect(root).toContain('height="230"');
        expect(root).not.toContain('100%');
        expect(root).not.toContain('max-width');
        expect(root).toContain('style="background-color: white"');
        // child elements are untouched
        expect(out).toContain('<rect width="10" height="10"/>');
    });

    it('adds the SVG namespace when missing', () => {
        const out = withExplicitSize('<svg viewBox="0 0 10 10"></svg>', { width: 10, height: 10 });
        expect(out).toContain('xmlns="http://www.w3.org/2000/svg"');
    });

    it('removes an empty style attribute', () => {
        const out = withExplicitSize('<svg style="max-width: 5px;" viewBox="0 0 5 5"></svg>', { width: 5, height: 5 });
        expect(out).not.toContain('style=');
    });
});

describe('svgPreviewForSave', () => {
    it('keeps a normal-sized preview', () => {
        expect(svgPreviewForSave(mermaidSvg, 'graph TD; A-->B')).toBe(mermaidSvg);
    });

    it('drops a preview that would exceed the item size budget', () => {
        const huge = `<svg>${'x'.repeat(MAX_SVG_PREVIEW_BYTES + 1)}</svg>`;
        expect(svgPreviewForSave(huge, 'graph TD')).toBeNull();
    });

    it('shrinks the budget for very large source code', () => {
        const svg = `<svg>${'x'.repeat(MAX_SVG_PREVIEW_BYTES - 100)}</svg>`;
        expect(svgPreviewForSave(svg, 'a')).toBe(svg);
        expect(svgPreviewForSave(svg, 'a'.repeat(150_000))).toBeNull();
    });
});

describe('sanitizeFilename', () => {
    it('produces a safe filename', () => {
        expect(sanitizeFilename('My / Flow: v2')).toBe('My-Flow-v2');
        expect(sanitizeFilename('***')).toBe('diagram');
    });
});

describe('withBackground', () => {
    it('replaces an existing background and keeps other rules', () => {
        const out = withBackground(mermaidSvg, '#333333');
        const root = out.match(/<svg[^>]*>/)![0];
        expect(root).toContain('style="max-width: 412.5px; background-color: #333333"');
        expect(root.match(/background/g)).toHaveLength(1);
    });

    it('adds a style attribute when there is none', () => {
        expect(withBackground('<svg viewBox="0 0 1 1"></svg>', '#333')).toBe('<svg style="background-color: #333" viewBox="0 0 1 1"></svg>');
    });
});
