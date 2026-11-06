/**
 * Mermaid language knowledge shared by the editor's highlighter and autocomplete.
 * Kept free of CodeMirror imports so it can be unit-tested in Node.
 */

export interface DiagramTypeInfo {
    keyword: string;
    label: string;
    keywords: string[];
    /** Text after a ":" on a line is a free-text label in these diagrams. */
    colonLabels?: boolean;
}

const FLOW_KEYWORDS = ['subgraph', 'end', 'direction', 'classDef', 'class', 'style', 'linkStyle', 'click', 'TD', 'TB', 'BT', 'LR', 'RL'];

export const DIAGRAM_TYPES: DiagramTypeInfo[] = [
    { keyword: 'flowchart', label: 'Flowchart', keywords: FLOW_KEYWORDS },
    { keyword: 'graph', label: 'Flowchart (legacy)', keywords: FLOW_KEYWORDS },
    {
        keyword: 'sequenceDiagram',
        label: 'Sequence diagram',
        colonLabels: true,
        keywords: ['participant', 'actor', 'as', 'Note', 'note', 'left of', 'right of', 'over', 'loop', 'alt', 'else', 'opt', 'par', 'and', 'critical', 'option', 'break', 'rect', 'end', 'activate', 'deactivate', 'autonumber', 'box', 'create', 'destroy'],
    },
    {
        keyword: 'classDiagram',
        label: 'Class diagram',
        colonLabels: true,
        keywords: ['class', 'namespace', 'note', 'note for', 'direction', 'classDef', 'style', '<<interface>>', '<<abstract>>', '<<enumeration>>', '<<service>>'],
    },
    {
        keyword: 'stateDiagram-v2',
        label: 'State diagram',
        colonLabels: true,
        keywords: ['state', 'note', 'end note', 'left of', 'right of', 'direction', 'classDef', 'class', '<<fork>>', '<<join>>', '<<choice>>'],
    },
    { keyword: 'stateDiagram', label: 'State diagram (legacy)', colonLabels: true, keywords: ['state', 'note', 'end note', 'direction'] },
    { keyword: 'erDiagram', label: 'Entity relationship', colonLabels: true, keywords: ['PK', 'FK', 'UK', 'direction'] },
    {
        keyword: 'gantt',
        label: 'Gantt chart',
        keywords: ['title', 'dateFormat', 'axisFormat', 'tickInterval', 'section', 'excludes', 'weekend', 'todayMarker', 'done', 'active', 'crit', 'milestone', 'after', 'until'],
    },
    { keyword: 'journey', label: 'User journey', keywords: ['title', 'section'] },
    { keyword: 'pie', label: 'Pie chart', keywords: ['title', 'showData'] },
    {
        keyword: 'quadrantChart',
        label: 'Quadrant chart',
        keywords: ['title', 'x-axis', 'y-axis', 'quadrant-1', 'quadrant-2', 'quadrant-3', 'quadrant-4'],
    },
    { keyword: 'gitGraph', label: 'Git graph', keywords: ['commit', 'branch', 'checkout', 'switch', 'merge', 'cherry-pick', 'id:', 'tag:', 'type:', 'HIGHLIGHT', 'REVERSE', 'NORMAL'] },
    { keyword: 'mindmap', label: 'Mind map', keywords: ['root', '::icon'] },
    { keyword: 'timeline', label: 'Timeline', keywords: ['title', 'section'] },
    { keyword: 'sankey-beta', label: 'Sankey', keywords: [] },
    { keyword: 'xychart-beta', label: 'XY chart', keywords: ['title', 'x-axis', 'y-axis', 'bar', 'line', 'horizontal'] },
    { keyword: 'block-beta', label: 'Block diagram', keywords: ['columns', 'block', 'end', 'space'] },
    { keyword: 'architecture-beta', label: 'Architecture', keywords: ['group', 'service', 'junction', 'in'] },
    { keyword: 'packet-beta', label: 'Packet', keywords: ['title'] },
    { keyword: 'radar-beta', label: 'Radar chart', keywords: ['title', 'axis', 'curve', 'max', 'min', 'showLegend', 'ticks', 'graticule'] },
    { keyword: 'kanban', label: 'Kanban', keywords: ['assigned', 'ticket', 'priority'] },
    {
        keyword: 'requirementDiagram',
        label: 'Requirement diagram',
        keywords: ['requirement', 'functionalRequirement', 'performanceRequirement', 'element', 'id', 'text', 'risk', 'verifymethod', 'type', 'docref', 'contains', 'copies', 'derives', 'satisfies', 'verifies', 'refines', 'traces'],
    },
    {
        keyword: 'C4Context',
        label: 'C4 context',
        keywords: ['title', 'Person', 'Person_Ext', 'System', 'System_Ext', 'SystemDb', 'Boundary', 'Enterprise_Boundary', 'System_Boundary', 'Rel', 'BiRel', 'UpdateRelStyle'],
    },
    { keyword: 'C4Container', label: 'C4 container', keywords: ['title', 'Person', 'Container', 'ContainerDb', 'Container_Boundary', 'System_Ext', 'Rel'] },
];

export const COMMON_KEYWORDS = ['accTitle', 'accDescr', 'title'];

const TYPE_BY_KEYWORD = new Map(DIAGRAM_TYPES.map((type) => [type.keyword, type]));

/** All words that start a diagram, longest first so "stateDiagram-v2" wins over "stateDiagram". */
export const DIAGRAM_KEYWORDS = DIAGRAM_TYPES.map((type) => type.keyword).sort((a, b) => b.length - a.length);

export function getDiagramTypeInfo(keyword: string | null): DiagramTypeInfo | null {
    return keyword ? TYPE_BY_KEYWORD.get(keyword) ?? null : null;
}

/** Finds the diagram's type keyword, skipping front matter, comments, directives and blank lines. */
export function detectDiagramType(doc: string): string | null {
    const lines = doc.split('\n');
    let index = 0;
    if (lines[0]?.trim() === '---') {
        index = lines.findIndex((line, i) => i > 0 && line.trim() === '---') + 1;
        if (index === 0) return null;
    }
    for (; index < lines.length; index += 1) {
        const line = lines[index].trim();
        if (!line || line.startsWith('%%')) continue;
        const word = line.split(/\s/)[0];
        return DIAGRAM_KEYWORDS.find((keyword) => word === keyword) ?? null;
    }
    return null;
}

/** Arrow and relation snippets offered by autocomplete, per diagram type. */
export const ARROWS: Record<string, string[]> = {
    flowchart: ['-->', '---', '-.->', '==>', '--o', '--x', '<-->', '-- text -->', '-->|text|'],
    sequenceDiagram: ['->>', '-->>', '->', '-->', '-x', '--x', '-)', '--)'],
    classDiagram: ['<|--', '*--', 'o--', '-->', '..>', '..|>', '--', '..'],
    erDiagram: ['||--o{', '||--|{', '}o--o{', '|o--o|', '||--||', '}|..|{'],
    stateDiagram: ['-->'],
};

export function arrowsFor(typeKeyword: string | null): string[] {
    if (!typeKeyword) return [];
    if (typeKeyword === 'graph' || typeKeyword === 'flowchart') return ARROWS.flowchart;
    if (typeKeyword.startsWith('stateDiagram')) return ARROWS.stateDiagram;
    return ARROWS[typeKeyword] ?? [];
}

/**
 * Collects the node / participant / entity ids used in the diagram so
 * autocomplete can offer them. Labels, strings and comments are stripped
 * first so words inside them aren't mistaken for ids.
 */
export function extractIdentifiers(doc: string): string[] {
    const typeKeyword = detectDiagramType(doc);
    const info = getDiagramTypeInfo(typeKeyword);
    const reserved = new Set([
        ...DIAGRAM_KEYWORDS,
        ...COMMON_KEYWORDS,
        ...(info?.keywords ?? []),
        'end', 'TD', 'TB', 'BT', 'LR', 'RL',
    ]);

    const stripped = doc
        .replace(/^---[\s\S]*?\n---/, '')
        .replace(/%%.*$/gm, '')
        .replace(/"[^"\n]*"/g, ' ')
        .replace(/\|[^|\n]*\|/g, ' ')
        .replace(/\[[^\]\n]*\]/g, ' ')
        .replace(/\([^)\n]*\)/g, ' ')
        .replace(/\{[^}\n]*\}/g, ' ')
        .replace(/>[^\]\n]*\]/g, ' ')
        .replace(/:.*$/gm, ' ');

    const found = new Set<string>();
    for (const match of stripped.matchAll(/[A-Za-z_][\w]*(?:-[A-Za-z]\w*)*/g)) {
        const word = match[0];
        if (!reserved.has(word) && !/^(x|o)$/.test(word)) found.add(word);
    }
    return [...found];
}
