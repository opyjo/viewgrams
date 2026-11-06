import { HighlightStyle, StreamLanguage, syntaxHighlighting, type StringStream } from '@codemirror/language';
import { autocompletion, type Completion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { tags } from '@lezer/highlight';
import {
    COMMON_KEYWORDS,
    DIAGRAM_KEYWORDS,
    DIAGRAM_TYPES,
    arrowsFor,
    detectDiagramType,
    extractIdentifiers,
    getDiagramTypeInfo,
} from '@/lib/mermaid-language';

interface MermaidState {
    inFrontMatter: boolean;
    seenFirstLine: boolean;
    diagramType: string | null;
    /** Closing characters of the shape label we're inside, e.g. "])". */
    labelCloser: string | null;
    /** Rest of the line after ":" is free text. */
    colonLabel: boolean;
}

const ALL_KEYWORDS = new Set([
    ...COMMON_KEYWORDS,
    ...DIAGRAM_TYPES.flatMap((type) => type.keywords.filter((keyword) => /^[\w-]+$/.test(keyword))),
]);

const SHAPE_OPENERS = ['(((', '[[', '[(', '((', '{{', '[/', '[\\', '([', '[', '(', '{'];
const CLOSERS: Record<string, string> = { '(': ')', '[': ']', '{': '}' };

export function closerFor(opener: string): string {
    // Parallelograms/trapezoids may close with either slash: [/text/] or [/text\]
    if (opener === '[/' || opener === '[\\') return ']';
    return opener.split('').reverse().map((char) => CLOSERS[char] ?? char).join('');
}

// Arrows and relations: -->, -.->, ==>, ->>, --x, <|--, ||--o{, }|..|{, ~~~ …
const ARROW_PATTERN = /^(?:<\||[<xo*}|]{1,2})?(?:-{1,}|={2,}|\.{2,}|-\.+-|~{3})(?:\|>|>>|[>)xo|{*]{1,2})?/;
const IDENTIFIER_PATTERN = /^[A-Za-z_]\w*(?:-(?![-.>])\w+)*/;

const mermaidStreamParser = {
    name: 'mermaid',
    startState: (): MermaidState => ({
        inFrontMatter: false,
        seenFirstLine: false,
        diagramType: null,
        labelCloser: null,
        colonLabel: false,
    }),
    copyState: (state: MermaidState): MermaidState => ({ ...state }),
    token(stream: StringStream, state: MermaidState): string | null {
        if (stream.sol()) state.colonLabel = false;

        // YAML front matter
        if (stream.sol() && !state.seenFirstLine && stream.match(/^---\s*$/)) {
            state.inFrontMatter = !state.inFrontMatter;
            if (!state.inFrontMatter) state.seenFirstLine = false;
            return 'meta';
        }
        if (state.inFrontMatter) {
            stream.skipToEnd();
            return 'meta';
        }

        if (stream.eatSpace()) return null;

        // Inside a node label: everything up to the closer is text.
        if (state.labelCloser) {
            if (stream.match(state.labelCloser)) {
                state.labelCloser = null;
                return 'bracket';
            }
            if (stream.match(/^"[^"]*"?/)) return 'string';
            while (!stream.eol() && !stream.match(state.labelCloser, false) && stream.peek() !== '"') stream.next();
            return 'string';
        }

        if (stream.match(/^%%\{.*\}%%/)) return 'meta';
        if (stream.match('%%')) {
            stream.skipToEnd();
            return 'comment';
        }

        if (state.colonLabel) {
            stream.skipToEnd();
            return 'string';
        }

        if (stream.match(/^"[^"]*"?/)) return 'string';
        if (stream.match(/^\|[^|]*\|/)) return 'string';
        if (stream.match(/^:::[\w-]+/)) return 'meta';
        if (stream.match(/^<<[\w ]+>>/)) return 'meta';

        const arrow = stream.match(ARROW_PATTERN, false) as RegExpMatchArray | null;
        if (arrow && arrow[0].length >= 2) {
            stream.pos += arrow[0].length;
            return 'operator';
        }

        if (stream.match(/^\d[\d\-:.]*[a-z%]*/)) return 'number';

        const word = stream.match(IDENTIFIER_PATTERN) as RegExpMatchArray | null;
        if (word) {
            const text = word[0];
            if (!state.seenFirstLine) {
                state.seenFirstLine = true;
                const type = DIAGRAM_KEYWORDS.find((keyword) => keyword === text);
                if (type) {
                    state.diagramType = type;
                    return 'typeName';
                }
            }
            return ALL_KEYWORDS.has(text) ? 'keyword' : 'variableName';
        }

        // A shape opener directly after an id starts a label: A[Text], B{Choice}, C((Circle)).
        // With a space before it ("state X {") it opens a block instead, which stays highlighted normally.
        const previousChar = stream.string.charAt(stream.pos - 1);
        if (/\w/.test(previousChar)) {
            for (const opener of SHAPE_OPENERS) {
                if (stream.match(opener)) {
                    state.labelCloser = closerFor(opener);
                    return 'bracket';
                }
            }
        }
        if (stream.match(/^[[\](){}]/)) return 'bracket';

        if (stream.match(':')) {
            if (getDiagramTypeInfo(state.diagramType)?.colonLabels) state.colonLabel = true;
            return 'punctuation';
        }

        stream.next();
        return null;
    },
    languageData: {
        commentTokens: { line: '%%' },
    },
};

export const mermaidLanguage = StreamLanguage.define(mermaidStreamParser);

export const mermaidHighlightStyle = HighlightStyle.define([
    { tag: tags.typeName, color: '#2563eb', fontWeight: '600' },
    { tag: tags.keyword, color: '#7c3aed', fontWeight: '500' },
    { tag: tags.operator, color: '#db2777' },
    { tag: tags.string, color: '#047857' },
    { tag: tags.comment, color: '#94a3b8', fontStyle: 'italic' },
    { tag: tags.meta, color: '#b45309' },
    { tag: tags.number, color: '#ea580c' },
    { tag: tags.bracket, color: '#64748b' },
    { tag: tags.variableName, color: '#0f172a' },
    { tag: tags.punctuation, color: '#64748b' },
]);

function mermaidCompletions(context: CompletionContext): CompletionResult | null {
    const doc = context.state.doc.toString();
    const line = context.state.doc.lineAt(context.pos);
    const beforeCursor = line.text.slice(0, context.pos - line.from);
    const diagramType = detectDiagramType(doc);

    // Arrows: after typing "-", "=", "." or "<" following a node.
    const arrowMatch = beforeCursor.match(/[\w\])}"]\s*([-=.<|}o*]+)$/);
    if (arrowMatch) {
        const arrows = arrowsFor(diagramType);
        if (arrows.length) {
            return {
                from: context.pos - arrowMatch[1].length,
                options: arrows.map((arrow) => ({ label: arrow, type: 'operator', detail: 'arrow' })),
                validFor: /^[-=.<>|}{o*x)]*$/,
            };
        }
    }

    const word = context.matchBefore(/[\w-]*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;

    // No diagram type yet: offer the diagram types.
    if (!diagramType) {
        return {
            from: word.from,
            options: DIAGRAM_TYPES.map((type, index) => ({
                label: type.keyword,
                detail: type.label,
                type: 'class',
                boost: -index,
            })),
            validFor: /^[\w-]*$/,
        };
    }

    const info = getDiagramTypeInfo(diagramType);
    const currentWord = doc.slice(word.from, word.to);
    const options: Completion[] = [
        ...(info?.keywords ?? []).map((keyword) => ({ label: keyword, type: 'keyword', boost: 1 })),
        ...COMMON_KEYWORDS.map((keyword) => ({ label: keyword, type: 'keyword' })),
        ...extractIdentifiers(doc)
            .filter((id) => id !== currentWord)
            .map((id) => ({ label: id, type: 'variable', detail: 'node', boost: 2 })),
    ];

    return { from: word.from, options, validFor: /^[\w-]*$/ };
}

export function mermaidSupport() {
    return [
        mermaidLanguage,
        syntaxHighlighting(mermaidHighlightStyle),
        autocompletion({ override: [mermaidCompletions], icons: false }),
    ];
}
