import mermaid from 'mermaid';
import type { MermaidConfig } from 'mermaid';
import { DEFAULT_DIAGRAM_SETTINGS, type DiagramSettings } from '@/lib/diagram-settings';
import { parseErrorLine } from '@/lib/mermaid-errors';

/**
 * A font stack that exists on practically every machine. Using it for both the
 * preview and exports means text is measured and drawn with the same font, so
 * labels don't overflow their boxes when an exported file is opened elsewhere.
 */
export const DIAGRAM_FONT_FAMILY = '"trebuchet ms", verdana, arial, sans-serif';

export interface RenderOptions extends Partial<Pick<DiagramSettings, 'theme' | 'look'>> {
    /**
     * Draw labels as plain SVG text instead of HTML inside <foreignObject>.
     * Needed for PNG export (HTML labels can block canvas export) and makes
     * SVG files portable to tools like Figma or Inkscape.
     */
    svgLabels?: boolean;
    /** Low-priority renders (template thumbnails) wait while normal renders are queued. */
    priority?: 'normal' | 'low';
}

export interface RenderResult {
    svg: string | null;
    error: string | null;
    errorLine: number | null;
}

function buildConfig(options: RenderOptions): MermaidConfig {
    const htmlLabels = !options.svgLabels;
    return {
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        theme: options.theme ?? DEFAULT_DIAGRAM_SETTINGS.theme,
        look: options.look ?? DEFAULT_DIAGRAM_SETTINGS.look,
        fontFamily: DIAGRAM_FONT_FAMILY,
        htmlLabels,
        flowchart: { htmlLabels },
    };
}

/**
 * Mermaid's block-diagram layout JSON.stringify()s objects holding d3 selections,
 * which reference <html>. React marks <html> with a property that points back to
 * itself, so the stringify throws "Converting circular structure to JSON" and
 * block diagrams never render inside the app. A hidden toJSON on <html> makes it
 * serialize as a plain marker instead.
 */
function guardDocumentSerialization() {
    const root = document.documentElement as HTMLElement & { toJSON?: () => string };
    if (Object.prototype.hasOwnProperty.call(root, 'toJSON')) return;
    Object.defineProperty(root, 'toJSON', { value: () => '[html]', enumerable: false, configurable: true });
}

// Mermaid's configuration is global, so renders with different settings must
// not overlap. Every render goes through this queue and runs on its own.
type Job = () => Promise<void>;
const normalQueue: Job[] = [];
const lowQueue: Job[] = [];
let running = false;

async function drainQueue() {
    if (running) return;
    running = true;
    try {
        let job = normalQueue.shift() ?? lowQueue.shift();
        while (job) {
            await job();
            job = normalQueue.shift() ?? lowQueue.shift();
        }
    } finally {
        running = false;
    }
}

let renderCounter = 0;

export function renderMermaid(code: string, options: RenderOptions = {}): Promise<RenderResult> {
    if (!code.trim()) {
        return Promise.resolve({ svg: null, error: null, errorLine: null });
    }
    if (typeof window === 'undefined') {
        return Promise.resolve({ svg: null, error: 'Diagrams can only be rendered in the browser.', errorLine: null });
    }

    return new Promise<RenderResult>((resolve) => {
        const job: Job = async () => {
            renderCounter += 1;
            const id = `mermaid-${Date.now().toString(36)}-${renderCounter}`;
            try {
                guardDocumentSerialization();
                mermaid.initialize(buildConfig(options));
                const { svg } = await mermaid.render(id, code);
                resolve({ svg, error: null, errorLine: null });
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                resolve({ svg: null, error: message, errorLine: parseErrorLine(message, code) });
            } finally {
                // Mermaid can leave its temporary render container behind on failure.
                document.getElementById(`d${id}`)?.remove();
                document.getElementById(id)?.remove();
            }
        };
        (options.priority === 'low' ? lowQueue : normalQueue).push(job);
        void drainQueue();
    });
}
