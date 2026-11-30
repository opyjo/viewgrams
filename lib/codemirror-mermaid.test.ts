import { describe, expect, it } from 'vitest';
import { CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { ensureSyntaxTree } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { highlightTree, tagHighlighter, tags } from '@lezer/highlight';
import { mermaidCompletions, mermaidLanguage } from './codemirror-mermaid';

function complete(doc: string, explicit = false): CompletionResult | null {
    // "‸" marks the cursor ("|" is Mermaid syntax).
    const pos = doc.indexOf('‸');
    const text = doc.slice(0, pos) + doc.slice(pos + 1);
    const state = EditorState.create({ doc: text });
    return mermaidCompletions(new CompletionContext(state, pos, explicit)) as CompletionResult | null;
}

const labels = (r: CompletionResult | null) => r?.options.map((o) => o.label) ?? [];

describe('mermaidCompletions', () => {
    it('suggests diagram types on the first line', () => {
        const result = complete('seq‸');
        expect(labels(result)).toContain('sequenceDiagram');
        expect(result?.from).toBe(0);
    });

    it('suggests flowchart keywords, directions and existing nodes', () => {
        const result = complete('graph TD\n  start --> finish\n  sub‸');
        const l = labels(result);
        expect(l).toContain('subgraph');
        expect(l).toContain('classDef');
        expect(l).toContain('LR');
        expect(l).toContain('start');
        expect(l).toContain('finish');
        expect(l).not.toContain('sequenceDiagram');
    });

    it('suggests sequence keywords, not flowchart ones', () => {
        const l = labels(complete('sequenceDiagram\n  participant Alice\n  lo‸'));
        expect(l).toContain('loop');
        expect(l).toContain('Alice');
        expect(l).not.toContain('subgraph');
    });

    it('suggests arrows after a node', () => {
        const result = complete('graph TD\n  A -‸');
        expect(labels(result)).toContain('-->');
        expect(labels(result)).toContain('-.->');
        expect(result?.from).toBe('graph TD\n  A '.length);
    });

    it('suggests diagram-specific arrows', () => {
        const seq = complete('sequenceDiagram\n  Alice-‸')!;
        const ranked = [...seq.options].sort((a, b) => (b.boost ?? 0) - (a.boost ?? 0));
        expect(ranked[0].label).toBe('->>');
        expect(labels(complete('erDiagram\n  CUSTOMER |‸'))).toContain('||--o{');
    });

    it('does not suggest arrows at the start of a line', () => {
        expect(labels(complete('graph TD\n  -‸'))).not.toContain('-->');
    });

    it('stays quiet inside comments', () => {
        expect(complete('graph TD\n  %% sub‸')).toBeNull();
    });

    it('only opens on an empty prefix when asked explicitly', () => {
        expect(complete('graph TD\n  ‸')).toBeNull();
        expect(labels(complete('graph TD\n  ‸', true))).toContain('subgraph');
    });
});

function highlight(doc: string): Array<[string, string]> {
    const state = EditorState.create({ doc, extensions: [mermaidLanguage] });
    const tree = ensureSyntaxTree(state, doc.length, 5000)!;
    const highlighter = tagHighlighter([
        { tag: tags.keyword, class: 'keyword' },
        { tag: tags.operator, class: 'operator' },
        { tag: tags.string, class: 'string' },
        { tag: tags.comment, class: 'comment' },
        { tag: tags.meta, class: 'meta' },
        { tag: tags.atom, class: 'atom' },
        { tag: tags.number, class: 'number' },
        { tag: tags.propertyName, class: 'property' },
    ]);
    const out: Array<[string, string]> = [];
    highlightTree(tree, highlighter, (from, to, cls) => out.push([doc.slice(from, to), cls]));
    return out;
}

describe('mermaid highlighting', () => {
    it('marks flowchart keywords, arrows, labels and comments', () => {
        const spans = highlight('graph TD\n  %% note\n  A[Start here] -->|yes| B{Done?}\n  subgraph one\n  end');
        expect(spans).toContainEqual(['graph', 'keyword']);
        expect(spans).toContainEqual(['TD', 'atom']);
        expect(spans).toContainEqual(['%% note', 'comment']);
        expect(spans).toContainEqual(['Start here', 'string']);
        expect(spans).toContainEqual(['-->', 'operator']);
        expect(spans).toContainEqual(['|yes|', 'string']);
        expect(spans).toContainEqual(['Done?', 'string']);
        expect(spans).toContainEqual(['subgraph', 'keyword']);
        expect(spans).toContainEqual(['end', 'keyword']);
    });

    it('treats sequence message text as a string', () => {
        const spans = highlight('sequenceDiagram\n  Alice->>Bob: Hello loop end');
        expect(spans).toContainEqual(['->>', 'operator']);
        expect(spans).toContainEqual(['Hello loop end', 'string']);
    });

    it('highlights ER relationships and class arrows', () => {
        expect(highlight('erDiagram\n  CUSTOMER ||--o{ ORDER : places')).toContainEqual(['||--o{', 'operator']);
        const cls = highlight('classDiagram\n  Animal <|-- Duck\n  Shape ..|> Drawable');
        expect(cls).toContainEqual(['<|--', 'operator']);
        expect(cls).toContainEqual(['..|>', 'operator']);
    });

    it('highlights sequence arrows', () => {
        const spans = highlight('sequenceDiagram\n  A-)B: async\n  A--xB: lost\n  A<<->>B: both');
        expect(spans).toContainEqual(['-)', 'operator']);
        expect(spans).toContainEqual(['--x', 'operator']);
        expect(spans).toContainEqual(['<<->>', 'operator']);
    });

    it('keeps node names that start with o or x after an arrow', () => {
        const spans = highlight('graph TD\n  A -->other\n  B --o C');
        expect(spans).toContainEqual(['-->', 'operator']);
        expect(spans).toContainEqual(['--o', 'operator']);
    });

    it('does not treat class bodies as labels', () => {
        const spans = highlight('classDiagram\n  class Duck{\n    +swim()\n  }');
        expect(spans).toContainEqual(['class', 'keyword']);
        expect(spans.find(([text]) => text.includes('swim'))?.[1]).not.toBe('string');
    });

    it('highlights frontmatter and directives', () => {
        const spans = highlight('---\ntitle: Demo\n---\n%%{init: {"theme": "dark"}}%%\ngraph LR');
        expect(spans).toContainEqual(['---', 'meta']);
        expect(spans).toContainEqual(['title', 'property']);
        expect(spans).toContainEqual(['graph', 'keyword']);
        expect(spans.some(([text, cls]) => text.startsWith('%%{') && cls === 'meta')).toBe(true);
    });
});
