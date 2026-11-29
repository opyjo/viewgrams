import { HighlightStyle, StreamLanguage, syntaxHighlighting, type StringStream } from '@codemirror/language';
import {
    autocompletion,
    closeBrackets,
    closeBracketsKeymap,
    snippetCompletion,
    type Completion,
    type CompletionContext,
    type CompletionResult,
} from '@codemirror/autocomplete';
import { linter, lintGutter, type Diagnostic } from '@codemirror/lint';
import { EditorView, keymap } from '@codemirror/view';
import { Prec, type Extension } from '@codemirror/state';
import { tags as t } from '@lezer/highlight';
import {
    ARROWS,
    DIAGRAM_TYPES,
    DIRECTIONS,
    collectIdentifiers,
    diagramFamily,
    findDiagramTypeLine,
    formatErrorMessage,
    isDiagramType,
    keywordsFor,
    locateErrorLine,
    type DiagramFamily,
} from '@/lib/mermaid-language';

// --- Highlighting ---------------------------------------------------------------------------

interface MermaidState {
    family: DiagramFamily | null;
    seenType: boolean;
    frontmatter: 'before' | 'inside' | 'done';
    directive: boolean;
    /** Closing characters of a flowchart-style node label we are inside, e.g. "])". */
    labelClose: string | null;
    /** Rest of the line is free text (sequence messages, state descriptions...). */
    textToEol: boolean;
}

// Families whose node shapes are written with brackets: A[label], B((label)), C{label}.
const BRACKET_LABEL_FAMILIES = new Set<DiagramFamily>(['flowchart', 'mindmap', 'block', 'architecture']);
// Families where text after ":" is a free-form label.
const COLON_TEXT_FAMILIES = new Set<DiagramFamily>(['sequence', 'class', 'state', 'er', 'timeline']);

const OPEN_TO_CLOSE: Record<string, string> = { '[': ']', '(': ')', '{': '}', '/': '/', '\\': '\\' };
const BRACKET_OPEN = /^(\(\(\(|\(\(|\(\[|\[\[|\[\(|\[\/|\[\\|\{\{|\[|\(|\{)/;
// Flowchart / sequence / class / state arrows: -->, -.->, ==>, --x, ->>, -), <|--, ..|>, <<->> ...
// "|" is only allowed as part of "<|" or "|>" so an edge label (-->|text|) stays separate.
// An "o" end needs a non-word after it so "-->other" keeps its node name; "x" and ")" are always arrow ends (A-xB, A-)B).
const ARROW = /^(?:<<|<\||[<*])?(?:(?:--|==|\.\.|-\.|~~|->)[-=.~>]*(?:\|>|>>|[x)*]|o(?!\w))?|-[x)])/;
// ER relationships: ||--o{, }|..|{, |o--o| ...
const ER_ARROW = /^[|}][|o](?:--|\.\.)[|o][|{]/;
const WORD = /^[A-Za-z_]\w*(?:-(?=[A-Za-z0-9_])\w+)*/;

function closingFor(open: string): string {
    // "([" closes with "])", "((" with "))", "[/" with "/]" ...
    return open
        .split('')
        .reverse()
        .map((c) => OPEN_TO_CLOSE[c] ?? c)
        .join('');
}

function tokenLabel(stream: StringStream, state: MermaidState): string {
    const close = state.labelClose!;
    if (stream.match(close)) {
        state.labelClose = null;
        return 'bracket';
    }
    if (stream.peek() === '"') {
        stream.next();
        while (!stream.eol() && stream.next() !== '"') { /* consume quoted label */ }
        return 'string';
    }
    while (!stream.eol()) {
        const rest = stream.string.slice(stream.pos);
        if (rest.startsWith(close)) break;
        stream.next();
    }
    return 'string';
}

const mermaidStreamParser = {
    name: 'mermaid',
    startState: (): MermaidState => ({
        family: null,
        seenType: false,
        frontmatter: 'before',
        directive: false,
        labelClose: null,
        textToEol: false,
    }),
    copyState: (s: MermaidState): MermaidState => ({ ...s }),
    token(stream: StringStream, state: MermaidState): string | null {
        if (stream.sol()) {
            state.textToEol = false;
            // Frontmatter: a "---" fence before the diagram type.
            if (!state.seenType && state.frontmatter !== 'done' && stream.match(/^---\s*$/)) {
                state.frontmatter = state.frontmatter === 'before' ? 'inside' : 'done';
                return 'meta';
            }
        }
        if (state.frontmatter === 'inside') {
            if (stream.sol() && stream.match(/^\s*[\w-]+(?=\s*:)/)) return 'propertyName';
            stream.skipToEnd();
            return 'string';
        }
        if (state.directive) {
            if (stream.skipTo('}%%')) {
                stream.match('}%%');
                state.directive = false;
            } else {
                stream.skipToEnd();
            }
            return 'meta';
        }
        if (state.labelClose) return tokenLabel(stream, state);
        if (stream.eatSpace()) return null;

        if (stream.match('%%{')) {
            state.directive = true;
            return 'meta';
        }
        if (stream.match('%%')) {
            stream.skipToEnd();
            return 'comment';
        }
        if (state.textToEol) {
            stream.skipToEnd();
            return 'string';
        }
        if (stream.peek() === '"') {
            stream.next();
            while (!stream.eol() && stream.next() !== '"') { /* consume string */ }
            return 'string';
        }

        if (!state.seenType) {
            const word = stream.match(WORD) as RegExpMatchArray | null;
            if (word) {
                state.seenType = true;
                state.frontmatter = 'done';
                state.family = diagramFamily(word[0]);
                return isDiagramType(word[0]) ? 'keyword' : 'variableName';
            }
            stream.next();
            return null;
        }

        const family = state.family;
        if (stream.match(/^\[\*\]/)) return 'atom';
        if (stream.match(/^<<\w[\w-]*>>/)) return 'meta';
        if (stream.match(/^:::[\w-]+/)) return 'className';
        if (family === 'er' && stream.match(ER_ARROW)) return 'operator';
        if (stream.match(ARROW)) return 'operator';
        // Edge label: A -->|text| B
        if (stream.match(/^\|[^|]*\|/)) return 'string';
        if (family && BRACKET_LABEL_FAMILIES.has(family)) {
            const open = stream.match(BRACKET_OPEN) as RegExpMatchArray | null;
            if (open) {
                state.labelClose = closingFor(open[0]);
                return 'bracket';
            }
        }
        if (stream.peek() === ':' && family && COLON_TEXT_FAMILIES.has(family)) {
            stream.next();
            state.textToEol = true;
            return 'operator';
        }
        if (stream.match(/^\d+(\.\d+)?%?/)) return 'number';

        const word = stream.match(WORD) as RegExpMatchArray | null;
        if (word) {
            const w = word[0];
            if (DIRECTIONS.includes(w)) return 'atom';
            const keywords = keywordsFor(family);
            if (keywords.includes(w)) return 'keyword';
            // Two-word keywords such as "left of", "note for".
            if (keywords.some((k) => k.startsWith(`${w} `) && stream.match(k.slice(w.length)))) return 'keyword';
            return 'variableName';
        }

        if (stream.match(/^[[\](){}]/)) return 'bracket';
        stream.next();
        return null;
    },
    languageData: {
        commentTokens: { line: '%%' },
    },
};

export const mermaidLanguage = StreamLanguage.define(mermaidStreamParser);

export const mermaidHighlightStyle = HighlightStyle.define([
    { tag: t.keyword, color: '#7c3aed', fontWeight: '600' },
    { tag: t.operator, color: '#db2777', fontWeight: '600' },
    { tag: t.string, color: '#0f766e' },
    { tag: t.comment, color: '#94a3b8', fontStyle: 'italic' },
    { tag: t.meta, color: '#64748b' },
    { tag: t.atom, color: '#2563eb', fontWeight: '600' },
    { tag: t.number, color: '#ea580c' },
    { tag: t.bracket, color: '#94a3b8' },
    { tag: t.className, color: '#0369a1' },
    { tag: t.propertyName, color: '#7c3aed' },
    { tag: t.variableName, color: '#1e293b' },
]);

// --- Autocomplete ---------------------------------------------------------------------------

const BLOCK_SNIPPETS: Partial<Record<DiagramFamily, Completion[]>> = {
    flowchart: [
        snippetCompletion('subgraph ${title}\n\t${}\nend', { label: 'subgraph', detail: 'block', type: 'keyword', boost: 2 }),
        snippetCompletion('classDef ${name} fill:${#f9f},stroke:${#333}', { label: 'classDef', detail: 'style class', type: 'keyword' }),
    ],
    sequence: [
        snippetCompletion('loop ${Every minute}\n\t${}\nend', { label: 'loop', detail: 'block', type: 'keyword', boost: 2 }),
        snippetCompletion('alt ${condition}\n\t${}\nelse ${otherwise}\n\t\nend', { label: 'alt', detail: 'block', type: 'keyword', boost: 2 }),
        snippetCompletion('opt ${condition}\n\t${}\nend', { label: 'opt', detail: 'block', type: 'keyword', boost: 2 }),
        snippetCompletion('par ${action}\n\t${}\nand ${action}\n\t\nend', { label: 'par', detail: 'block', type: 'keyword', boost: 2 }),
        snippetCompletion('critical ${action}\n\t${}\nend', { label: 'critical', detail: 'block', type: 'keyword', boost: 2 }),
        snippetCompletion('rect ${rgb(191, 223, 255)}\n\t${}\nend', { label: 'rect', detail: 'highlight block', type: 'keyword', boost: 2 }),
        snippetCompletion('Note over ${A},${B}: ${text}', { label: 'Note over', detail: 'note', type: 'keyword' }),
    ],
    state: [
        snippetCompletion('state ${Name} {\n\t${}\n}', { label: 'state', detail: 'composite state', type: 'keyword', boost: 2 }),
    ],
    class: [
        snippetCompletion('class ${Name} {\n\t${+field}\n\t${+method()}\n}', { label: 'class', detail: 'class body', type: 'keyword', boost: 2 }),
        snippetCompletion('namespace ${Name} {\n\t${}\n}', { label: 'namespace', detail: 'block', type: 'keyword', boost: 2 }),
    ],
    er: [
        snippetCompletion('${ENTITY} {\n\t${string} ${name} PK\n}', { label: 'entity', detail: 'entity with attributes', type: 'keyword' }),
    ],
};

const DIAGRAM_TYPE_OPTIONS: Completion[] = DIAGRAM_TYPES.map((d) => ({
    label: d.keyword,
    detail: d.description,
    type: 'keyword',
    boost: d.keyword === 'flowchart' || d.keyword === 'sequenceDiagram' ? 1 : 0,
}));

export function mermaidCompletions(context: CompletionContext): CompletionResult | null {
    const line = context.state.doc.lineAt(context.pos);
    const beforeCursor = line.text.slice(0, context.pos - line.from);
    if (/^\s*%%/.test(beforeCursor)) return null;

    const doc = context.state.doc.toString();
    const typeLine = findDiagramTypeLine(doc);
    const family = diagramFamily(typeLine?.type ?? null);

    // Arrows: typing "-", "=", ".", "<" ... after a node.
    const arrows = family ? ARROWS[family] : undefined;
    // Requires a node name, closing bracket or space right before the arrow; the match includes it, so skip one.
    const arrowMatch = context.matchBefore(/[\w\]\)\}"\s][-=.<|}*~][-=.~<>|{}*ox)]*/);
    if (arrows && arrowMatch) {
        const arrow = { from: arrowMatch.from + 1 };
        const lineStart = beforeCursor.slice(0, arrow.from - line.from);
        // Only after something on the line (a node), not at the start of a line.
        if (lineStart.trim()) {
            return {
                from: arrow.from,
                // Keep the listed order (most common first) instead of alphabetical.
                options: arrows.map((a, i) => ({ label: a.arrow, detail: a.description, type: 'operator', boost: 50 - i })),
                validFor: /^[-=.~<>|{}*ox)]*$/,
            };
        }
    }

    const word = context.matchBefore(/[A-Za-z_][\w-]*/);
    if (!word && !context.explicit) return null;
    const from = word ? word.from : context.pos;

    // On the first content line (or before any diagram type), suggest diagram types.
    const lineIndex = line.number - 1;
    const onTypeLine = !typeLine || typeLine.line === lineIndex;
    if (onTypeLine && !beforeCursor.slice(0, from - line.from).trim()) {
        return { from, options: DIAGRAM_TYPE_OPTIONS, validFor: /^[\w-]*$/ };
    }

    const options: Completion[] = [];
    const snippets = family ? BLOCK_SNIPPETS[family] ?? [] : [];
    const snippetLabels = new Set(snippets.map((s) => s.label));
    options.push(...snippets);
    for (const k of keywordsFor(family)) {
        if (!snippetLabels.has(k)) options.push({ label: k, type: 'keyword' });
    }
    if (family === 'flowchart' || family === 'state' || family === 'class' || family === 'er') {
        for (const d of DIRECTIONS) options.push({ label: d, type: 'constant', detail: 'direction' });
    }
    const current = word?.text;
    for (const id of collectIdentifiers(doc, family)) {
        if (id !== current) options.push({ label: id, type: 'variable', boost: -1 });
    }

    return { from, options, validFor: /^[\w-]*$/ };
}

// --- Inline errors --------------------------------------------------------------------------

export function mermaidLinter(parse: (code: string) => Promise<string | null>): Extension {
    return linter(
        async (view) => {
            const code = view.state.doc.toString();
            const message = await parse(code);
            // The document changed while parsing; the linter runs again for the new text.
            if (!message || view.state.doc.toString() !== code) return [];

            const lineIndex = Math.min(locateErrorLine(code, message), view.state.doc.lines - 1);
            const line = view.state.doc.line(lineIndex + 1);
            const diagnostic: Diagnostic = {
                from: line.from,
                to: line.to,
                severity: 'error',
                source: 'mermaid',
                message: formatErrorMessage(message),
            };
            return [diagnostic];
        },
        { delay: 600 },
    );
}

const lintTheme = EditorView.baseTheme({
    '.cm-diagnostic': {
        fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
        fontSize: '12px',
        maxWidth: '520px',
        whiteSpace: 'pre-wrap',
    },
    '.cm-tooltip-autocomplete ul li[aria-selected]': {
        backgroundColor: '#7c3aed',
    },
});

/** Everything the editor needs for Mermaid: highlighting, autocomplete, inline errors, bracket pairing. */
export function mermaidSupport(parse: (code: string) => Promise<string | null>): Extension {
    return [
        mermaidLanguage,
        syntaxHighlighting(mermaidHighlightStyle),
        autocompletion({ override: [mermaidCompletions], icons: false }),
        closeBrackets(),
        // Above the default keymap so Backspace removes both halves of an auto-closed pair.
        Prec.high(keymap.of(closeBracketsKeymap)),
        mermaidLinter(parse),
        lintGutter(),
        lintTheme,
    ];
}
