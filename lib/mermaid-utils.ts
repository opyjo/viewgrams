import mermaid, { type MermaidConfig } from 'mermaid';

const BASE_CONFIG: MermaidConfig = {
    startOnLoad: false,
    theme: 'default',
    securityLevel: 'strict',
    fontFamily: 'Space Grotesk, system-ui, sans-serif',
};

// Export renders draw labels as plain SVG <text> instead of HTML inside
// <foreignObject>. Browsers refuse to rasterize foreignObject content onto a
// canvas (Safari taints it, Chrome taints it for blob: URLs), which broke PNG export.
const EXPORT_CONFIG: MermaidConfig = {
    ...BASE_CONFIG,
    htmlLabels: false,
    flowchart: { htmlLabels: false },
};

if (typeof window !== 'undefined') {
    mermaid.initialize(BASE_CONFIG);
}

export interface RenderResult {
    svg: string | null;
    error: string | null;
}

// mermaid keeps global config and scratch DOM nodes, so concurrent renders
// (preview + export + save) can interfere with each other. Run them one at a time.
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.catch(() => undefined);
    return run;
}

function removeScratchNodes(id: string) {
    if (typeof document === 'undefined') return;
    document.getElementById(id)?.remove();
    document.getElementById(`d${id}`)?.remove();
}

type Serializable = HTMLElement & { toJSON?: () => unknown };

/**
 * Mermaid's block diagram calls JSON.stringify() on its layout tree for a debug log
 * (even with logging off). That tree holds d3 selections that reach <html>, which React
 * gives a circular fiber property, so every block-beta render threw "Converting circular
 * structure to JSON". Make the page roots serialize as {} for the duration of a render.
 */
async function withSerializableDocumentRoots<T>(fn: () => Promise<T>): Promise<T> {
    if (typeof document === 'undefined') return fn();
    const roots = [document.documentElement, document.head, document.body].filter(
        (el): el is Serializable => !!el && !('toJSON' in el),
    );
    for (const el of roots) el.toJSON = () => ({});
    try {
        return await fn();
    } finally {
        for (const el of roots) delete el.toJSON;
    }
}

async function renderNow(code: string): Promise<RenderResult> {
    const id = `mermaid-${Math.random().toString(36).substring(2, 11)}`;
    try {
        const { svg } = await withSerializableDocumentRoots(() => mermaid.render(id, code));
        return { svg, error: null };
    } catch (error) {
        removeScratchNodes(id);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { svg: null, error: errorMessage };
    }
}

/** Syntax-check without rendering. Resolves to the error message, or null when the code is valid. */
export const parseMermaid = (code: string): Promise<string | null> => {
    if (!code.trim()) return Promise.resolve(null);
    return enqueue(async () => {
        try {
            await mermaid.parse(code);
            return null;
        } catch (error) {
            return error instanceof Error ? error.message : String(error);
        }
    });
};

export const renderMermaid = (code: string, options: { forExport?: boolean } = {}): Promise<RenderResult> => {
    if (!code.trim()) {
        return Promise.resolve({ svg: null, error: null });
    }

    return enqueue(async () => {
        if (!options.forExport) {
            return renderNow(code);
        }
        mermaid.initialize(EXPORT_CONFIG);
        try {
            return await renderNow(code);
        } finally {
            mermaid.initialize(BASE_CONFIG);
        }
    });
};
