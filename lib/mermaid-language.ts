// Mermaid language knowledge shared by the editor (highlighting, autocomplete, inline errors).
// Pure functions only: no DOM, no CodeMirror, so everything here is unit-testable.

export interface DiagramTypeInfo {
    keyword: string;
    description: string;
}

export const DIAGRAM_TYPES: DiagramTypeInfo[] = [
    { keyword: 'flowchart', description: 'Flowchart' },
    { keyword: 'graph', description: 'Flowchart (legacy keyword)' },
    { keyword: 'sequenceDiagram', description: 'Sequence diagram' },
    { keyword: 'classDiagram', description: 'Class diagram' },
    { keyword: 'classDiagram-v2', description: 'Class diagram' },
    { keyword: 'stateDiagram-v2', description: 'State diagram' },
    { keyword: 'stateDiagram', description: 'State diagram (legacy)' },
    { keyword: 'erDiagram', description: 'Entity relationship diagram' },
    { keyword: 'journey', description: 'User journey' },
    { keyword: 'gantt', description: 'Gantt chart' },
    { keyword: 'pie', description: 'Pie chart' },
    { keyword: 'quadrantChart', description: 'Quadrant chart' },
    { keyword: 'requirementDiagram', description: 'Requirement diagram' },
    { keyword: 'gitGraph', description: 'Git graph' },
    { keyword: 'C4Context', description: 'C4 context diagram' },
    { keyword: 'C4Container', description: 'C4 container diagram' },
    { keyword: 'C4Component', description: 'C4 component diagram' },
    { keyword: 'C4Dynamic', description: 'C4 dynamic diagram' },
    { keyword: 'C4Deployment', description: 'C4 deployment diagram' },
    { keyword: 'mindmap', description: 'Mindmap' },
    { keyword: 'timeline', description: 'Timeline' },
    { keyword: 'sankey-beta', description: 'Sankey diagram' },
    { keyword: 'xychart-beta', description: 'XY chart (bar / line)' },
    { keyword: 'block-beta', description: 'Block diagram' },
    { keyword: 'packet-beta', description: 'Packet diagram' },
    { keyword: 'kanban', description: 'Kanban board' },
    { keyword: 'architecture-beta', description: 'Architecture diagram' },
    { keyword: 'radar-beta', description: 'Radar chart' },
];

const DIAGRAM_TYPE_SET = new Set(DIAGRAM_TYPES.map((t) => t.keyword));

export function isDiagramType(word: string): boolean {
    return DIAGRAM_TYPE_SET.has(word);
}

/** Diagram families that share syntax. */
export type DiagramFamily =
    | 'flowchart'
    | 'sequence'
    | 'class'
    | 'state'
    | 'er'
    | 'gantt'
    | 'journey'
    | 'pie'
    | 'quadrant'
    | 'requirement'
    | 'git'
    | 'c4'
    | 'mindmap'
    | 'timeline'
    | 'xychart'
    | 'block'
    | 'architecture'
    | 'other';

export function diagramFamily(type: string | null): DiagramFamily | null {
    if (!type) return null;
    if (type === 'flowchart' || type === 'graph' || type === 'flowchart-elk') return 'flowchart';
    if (type === 'sequenceDiagram') return 'sequence';
    if (type.startsWith('classDiagram')) return 'class';
    if (type.startsWith('stateDiagram')) return 'state';
    if (type === 'erDiagram') return 'er';
    if (type === 'gantt') return 'gantt';
    if (type === 'journey') return 'journey';
    if (type === 'pie') return 'pie';
    if (type === 'quadrantChart') return 'quadrant';
    if (type === 'requirementDiagram') return 'requirement';
    if (type === 'gitGraph') return 'git';
    if (type.startsWith('C4')) return 'c4';
    if (type === 'mindmap') return 'mindmap';
    if (type === 'timeline') return 'timeline';
    if (type === 'xychart-beta') return 'xychart';
    if (type === 'block-beta') return 'block';
    if (type === 'architecture-beta') return 'architecture';
    return 'other';
}

export const DIRECTIONS = ['TB', 'TD', 'BT', 'RL', 'LR'];

const COMMON_KEYWORDS = ['title', 'accTitle', 'accDescr'];

export const KEYWORDS: Record<DiagramFamily, string[]> = {
    flowchart: ['subgraph', 'end', 'direction', 'classDef', 'class', 'style', 'linkStyle', 'click', 'callback', 'call', 'href', 'default'],
    sequence: [
        'participant', 'actor', 'as', 'autonumber', 'activate', 'deactivate', 'loop', 'alt', 'else', 'opt',
        'par', 'and', 'critical', 'option', 'break', 'rect', 'end', 'note', 'left of', 'right of', 'over',
        'box', 'create', 'destroy', 'link', 'links',
    ],
    class: ['class', 'classDef', 'cssClass', 'direction', 'namespace', 'note', 'note for', 'style', 'link', 'click', 'callback', 'end'],
    state: ['state', 'as', 'note', 'left of', 'right of', 'end note', 'end', 'direction', 'classDef', 'class', 'style'],
    er: ['direction', 'PK', 'FK', 'UK'],
    gantt: [
        'dateFormat', 'axisFormat', 'tickInterval', 'excludes', 'includes', 'todayMarker', 'weekday', 'section',
        'after', 'until', 'crit', 'done', 'active', 'milestone', 'weekend',
    ],
    journey: ['section'],
    pie: ['showData'],
    quadrant: ['x-axis', 'y-axis', 'quadrant-1', 'quadrant-2', 'quadrant-3', 'quadrant-4'],
    requirement: [
        'requirement', 'functionalRequirement', 'interfaceRequirement', 'performanceRequirement',
        'physicalRequirement', 'designConstraint', 'element', 'id', 'text', 'risk', 'verifymethod', 'type', 'docref',
        'satisfies', 'traces', 'contains', 'derives', 'refines', 'verifies', 'copies',
    ],
    git: ['commit', 'branch', 'checkout', 'switch', 'merge', 'cherry-pick', 'id', 'tag', 'type', 'order', 'parent', 'NORMAL', 'REVERSE', 'HIGHLIGHT'],
    c4: [
        'Person', 'Person_Ext', 'System', 'System_Ext', 'SystemDb', 'SystemDb_Ext', 'SystemQueue', 'Container',
        'Container_Ext', 'ContainerDb', 'ContainerQueue', 'Component', 'ComponentDb', 'Boundary', 'Enterprise_Boundary',
        'System_Boundary', 'Container_Boundary', 'Deployment_Node', 'Node', 'Rel', 'BiRel', 'Rel_U', 'Rel_D', 'Rel_L',
        'Rel_R', 'Rel_Back', 'UpdateElementStyle', 'UpdateRelStyle', 'UpdateLayoutConfig',
    ],
    mindmap: ['root'],
    timeline: ['section'],
    xychart: ['x-axis', 'y-axis', 'bar', 'line', 'horizontal'],
    block: ['columns', 'block', 'end', 'space', 'classDef', 'class', 'style'],
    architecture: ['group', 'service', 'junction', 'in'],
    other: [],
};

export function keywordsFor(family: DiagramFamily | null): string[] {
    if (!family) return [];
    return [...KEYWORDS[family], ...COMMON_KEYWORDS];
}

export interface ArrowInfo {
    arrow: string;
    description: string;
}

export const ARROWS: Partial<Record<DiagramFamily, ArrowInfo[]>> = {
    flowchart: [
        { arrow: '-->', description: 'Arrow' },
        { arrow: '---', description: 'Line' },
        { arrow: '-.->', description: 'Dotted arrow' },
        { arrow: '-.-', description: 'Dotted line' },
        { arrow: '==>', description: 'Thick arrow' },
        { arrow: '===', description: 'Thick line' },
        { arrow: '--o', description: 'Circle end' },
        { arrow: '--x', description: 'Cross end' },
        { arrow: '<-->', description: 'Two-way arrow' },
        { arrow: '~~~', description: 'Invisible link' },
        { arrow: '-->|label|', description: 'Arrow with label' },
    ],
    sequence: [
        { arrow: '->>', description: 'Solid line, arrowhead' },
        { arrow: '-->>', description: 'Dotted line, arrowhead' },
        { arrow: '->', description: 'Solid line, no arrowhead' },
        { arrow: '-->', description: 'Dotted line, no arrowhead' },
        { arrow: '-x', description: 'Solid line, cross end' },
        { arrow: '--x', description: 'Dotted line, cross end' },
        { arrow: '-)', description: 'Solid line, async' },
        { arrow: '--)', description: 'Dotted line, async' },
        { arrow: '<<->>', description: 'Solid two-way' },
        { arrow: '<<-->>', description: 'Dotted two-way' },
    ],
    class: [
        { arrow: '<|--', description: 'Inheritance' },
        { arrow: '*--', description: 'Composition' },
        { arrow: 'o--', description: 'Aggregation' },
        { arrow: '-->', description: 'Association' },
        { arrow: '--', description: 'Solid link' },
        { arrow: '..>', description: 'Dependency' },
        { arrow: '..|>', description: 'Realization' },
        { arrow: '..', description: 'Dashed link' },
    ],
    state: [{ arrow: '-->', description: 'Transition' }],
    er: [
        { arrow: '||--||', description: 'Exactly one to exactly one' },
        { arrow: '||--o{', description: 'Exactly one to zero or more' },
        { arrow: '||--|{', description: 'Exactly one to one or more' },
        { arrow: '|o--o|', description: 'Zero or one to zero or one' },
        { arrow: '}o--o{', description: 'Zero or more to zero or more' },
        { arrow: '}|--|{', description: 'One or more to one or more' },
        { arrow: '||..o{', description: 'Non-identifying, one to zero or more' },
    ],
    requirement: [
        { arrow: '- satisfies ->', description: 'Satisfies' },
        { arrow: '- traces ->', description: 'Traces' },
        { arrow: '- contains ->', description: 'Contains' },
        { arrow: '- derives ->', description: 'Derives' },
        { arrow: '- refines ->', description: 'Refines' },
        { arrow: '- verifies ->', description: 'Verifies' },
        { arrow: '- copies ->', description: 'Copies' },
    ],
    block: [
        { arrow: '-->', description: 'Arrow' },
        { arrow: '---', description: 'Line' },
    ],
    architecture: [
        { arrow: '--', description: 'Edge' },
        { arrow: '-->', description: 'Edge with arrow' },
        { arrow: '<-->', description: 'Two-way edge' },
    ],
};

// Same as mermaid's frontMatterRegex, with [\s\S] in place of the ES2018 `s` flag.
const FRONTMATTER = /^-{3}\s*[\n\r]([\s\S]*?)[\n\r]-{3}\s*[\n\r]+/;

/** Line index (0-based) of the diagram type keyword, skipping frontmatter, directives and comments. */
export function findDiagramTypeLine(code: string): { type: string; line: number } | null {
    const lines = code.split(/\r\n?|\n/);
    let i = 0;

    const fm = code.match(FRONTMATTER);
    if (fm) i = (fm[0].match(/\r\n?|\n/g) || []).length;

    let inDirective = false;
    for (; i < lines.length; i++) {
        let text = lines[i];
        if (inDirective) {
            const close = text.indexOf('}%%');
            if (close === -1) continue;
            text = text.slice(close + 3);
            inDirective = false;
        }
        // Drop complete directives on this line, and note one that runs onto later lines.
        text = text.replace(/%%\{.*?\}%%/g, '');
        const open = text.indexOf('%%{');
        if (open !== -1) {
            inDirective = true;
            text = text.slice(0, open);
        }
        const trimmed = text.trim();
        if (!trimmed || trimmed.startsWith('%%')) continue;
        const word = trimmed.match(/^[A-Za-z][\w-]*/);
        return word ? { type: word[0], line: i } : null;
    }
    return null;
}

export function detectDiagramType(code: string): string | null {
    return findDiagramTypeLine(code)?.type ?? null;
}

// --- Mapping mermaid error positions back to editor lines ---------------------------------

// Copies of the regexes mermaid (v11) applies before parsing; see preprocessDiagram().
const DIRECTIVE = /%{2}{\s*(?:(\w+)\s*:|(\w+))\s*(?:(\w+)|((?:(?!}%{2}).|\r?\n)*))?\s*(?:}%{2})?/gi;
const COMMENT_LINE = /^\s*%%(?!{)[^\n]+\n?/gm;

interface Tracked {
    text: string;
    /** Original 0-based line of each character in `text`. */
    lines: number[];
}

function track(code: string): Tracked {
    const text = code.replace(/\r\n?/g, '\n');
    const lines: number[] = new Array(text.length);
    let line = 0;
    for (let i = 0; i < text.length; i++) {
        lines[i] = line;
        if (text[i] === '\n') line++;
    }
    return { text, lines };
}

function removeMatches(t: Tracked, re: RegExp): Tracked {
    const regex = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
    let text = '';
    const lines: number[] = [];
    let last = 0;
    for (const m of t.text.matchAll(regex)) {
        const start = m.index ?? 0;
        if (m[0].length === 0) continue;
        text += t.text.slice(last, start);
        lines.push(...t.lines.slice(last, start));
        last = start + m[0].length;
        if (!regex.flags.includes('g')) break;
    }
    text += t.text.slice(last);
    lines.push(...t.lines.slice(last));
    return { text, lines };
}

function trimStartTracked(t: Tracked): Tracked {
    const n = t.text.length - t.text.trimStart().length;
    return { text: t.text.slice(n), lines: t.lines.slice(n) };
}

/** The text mermaid's parser actually sees, with each character's original line. */
function preprocessTracked(code: string): Tracked {
    let t = track(code);
    const fm = t.text.match(FRONTMATTER);
    if (fm && fm.index === 0) {
        t = { text: t.text.slice(fm[0].length), lines: t.lines.slice(fm[0].length) };
    }
    t = removeMatches(t, DIRECTIVE);
    t = removeMatches(t, COMMENT_LINE);
    return trimStartTracked(t);
}

function lastLine(code: string): number {
    return Math.max(0, code.split(/\r\n?|\n/).length - 1);
}

/**
 * Work out which editor line (0-based) a mermaid error refers to. Mermaid reports
 * positions in its preprocessed text, so the numbers are mapped back through the same steps.
 * Errors with no position point at the diagram type line.
 */
export function locateErrorLine(code: string, message: string): number {
    const t = preprocessTracked(code);
    const fallback = findDiagramTypeLine(code)?.line ?? 0;
    if (!t.text) return fallback;

    const offsetMatch = message.match(/\bat offset:?\s*(\d+)/i);
    if (offsetMatch) {
        const offset = Math.min(parseInt(offsetMatch[1], 10), t.text.length - 1);
        return t.lines[offset] ?? fallback;
    }

    const lineMatch = message.match(/\bline:?\s*(\d+)/i);
    if (!lineMatch) return fallback;

    const target = parseInt(lineMatch[1], 10);
    if (target < 1) return fallback;
    let index = 0;
    for (let n = 1; n < target; n++) {
        const next = t.text.indexOf('\n', index);
        if (next === -1) return Math.min(t.lines[t.lines.length - 1] + 1, lastLine(code));
        index = next + 1;
    }
    if (index >= t.text.length) return Math.min(t.lines[t.lines.length - 1] + 1, lastLine(code));
    return t.lines[index];
}

/** Error text for the editor tooltip: drop the "Parse error on line N:" lead-in already shown by position. */
export function formatErrorMessage(message: string): string {
    return message
        .replace(/^Error:\s*/, '')
        .replace(/^Parse error on line \d+:\s*\n?/, '')
        .trim();
}

// --- Identifiers for autocomplete ---------------------------------------------------------

const LABEL_FAMILIES = new Set<DiagramFamily>(['sequence', 'class', 'state', 'er', 'timeline']);

/** Node / participant / class names already used in the document. */
export function collectIdentifiers(code: string, family: DiagramFamily | null): string[] {
    const fm = code.match(FRONTMATTER);
    let body = fm && fm.index === 0 ? code.slice(fm[0].length) : code;
    body = body
        .replace(/^\s*%%.*$/gm, '')
        .replace(/"[^"\n]*"/g, ' ')
        .replace(/\|[^|\n]*\|/g, ' ');
    if (family === 'flowchart' || family === 'mindmap' || family === 'block' || family === 'architecture') {
        body = body.replace(/(\(\(|\(\[|\[\[|\[\(|\{\{|\[|\(|\{)[^\n]*?(\)\)|\]\)|\]\]|\)\]|\}\}|\]|\)|\})/g, ' ');
    }
    if (family && LABEL_FAMILIES.has(family)) {
        body = body.replace(/:[^\n]*/g, ' ');
    }

    const reserved = new Set([...keywordsFor(family), ...DIRECTIONS, ...DIAGRAM_TYPES.map((t) => t.keyword)]);
    const seen = new Set<string>();
    for (const m of body.matchAll(/[A-Za-z_][\w]*(?:-(?=[A-Za-z_])\w+)*/g)) {
        const word = m[0];
        if (word.length < 2 || reserved.has(word)) continue;
        seen.add(word);
        if (seen.size >= 300) break;
    }
    return [...seen];
}
