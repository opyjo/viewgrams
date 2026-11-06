import { describe, expect, it } from 'vitest';
import { MAX_ZOOM, MIN_ZOOM, clampZoom, fitTransform, wheelZoomFactor, zoomAt } from '../viewport';

describe('zoomAt', () => {
    it('keeps the point under the cursor fixed', () => {
        const start = { x: 10, y: 20, scale: 1 };
        const point = { x: 110, y: 70 };
        const next = zoomAt(start, point, 2);
        // Content coordinates under the cursor are unchanged.
        const before = { x: (point.x - start.x) / start.scale, y: (point.y - start.y) / start.scale };
        const after = { x: (point.x - next.x) / next.scale, y: (point.y - next.y) / next.scale };
        expect(next.scale).toBe(2);
        expect(after.x).toBeCloseTo(before.x);
        expect(after.y).toBeCloseTo(before.y);
    });

    it('stops at the zoom limits', () => {
        expect(zoomAt({ x: 0, y: 0, scale: 4 }, { x: 0, y: 0 }, 10).scale).toBe(MAX_ZOOM);
        expect(zoomAt({ x: 0, y: 0, scale: 0.2 }, { x: 0, y: 0 }, 0.01).scale).toBe(MIN_ZOOM);
        expect(clampZoom(3)).toBe(3);
    });
});

describe('fitTransform', () => {
    it('shrinks large content to fit and centres it', () => {
        const fit = fitTransform({ width: 400, height: 300 }, { width: 1000, height: 500 }, 0);
        expect(fit.scale).toBeCloseTo(0.4);
        expect(fit.x).toBeCloseTo(0);
        expect(fit.y).toBeCloseTo((300 - 500 * 0.4) / 2);
    });

    it('does not enlarge small diagrams past 100%', () => {
        const fit = fitTransform({ width: 800, height: 600 }, { width: 100, height: 50 });
        expect(fit.scale).toBe(1);
        expect(fit.x).toBe(350);
        expect(fit.y).toBe(275);
    });

    it('handles empty sizes', () => {
        expect(fitTransform({ width: 0, height: 0 }, { width: 10, height: 10 })).toEqual({ x: 0, y: 0, scale: 1 });
    });
});

describe('wheelZoomFactor', () => {
    it('zooms in for negative deltas and out for positive ones', () => {
        expect(wheelZoomFactor(-10)).toBeGreaterThan(1);
        expect(wheelZoomFactor(10)).toBeLessThan(1);
    });

    it('limits a single mouse-wheel notch', () => {
        expect(wheelZoomFactor(1000)).toBeCloseTo(wheelZoomFactor(50));
    });
});
