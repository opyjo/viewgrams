export interface ViewTransform {
    x: number;
    y: number;
    scale: number;
}

export interface Size {
    width: number;
    height: number;
}

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 5;

export const clampZoom = (scale: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));

/**
 * Zooms by `factor` while keeping the content point under `point`
 * (in container coordinates) fixed on screen.
 */
export function zoomAt(transform: ViewTransform, point: { x: number; y: number }, factor: number): ViewTransform {
    const scale = clampZoom(transform.scale * factor);
    const applied = scale / transform.scale;
    return {
        scale,
        x: point.x - (point.x - transform.x) * applied,
        y: point.y - (point.y - transform.y) * applied,
    };
}

/** Scale and centre the content inside the container, never enlarging past `maxScale`. */
export function fitTransform(container: Size, content: Size, padding = 24, maxScale = 1): ViewTransform {
    if (content.width <= 0 || content.height <= 0 || container.width <= 0 || container.height <= 0) {
        return { x: 0, y: 0, scale: 1 };
    }
    const availableWidth = Math.max(container.width - padding * 2, 1);
    const availableHeight = Math.max(container.height - padding * 2, 1);
    const scale = clampZoom(Math.min(availableWidth / content.width, availableHeight / content.height, maxScale));
    return {
        scale,
        x: (container.width - content.width * scale) / 2,
        y: (container.height - content.height * scale) / 2,
    };
}

/** Converts a wheel delta into a zoom factor. Clamped so a mouse-wheel notch and a trackpad pinch both feel smooth. */
export function wheelZoomFactor(deltaY: number): number {
    const clamped = Math.max(-50, Math.min(50, deltaY));
    return Math.exp(-clamped * 0.005);
}
