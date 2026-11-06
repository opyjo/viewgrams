import { describe, expect, it } from 'vitest';
import { arrowsFor, detectDiagramType, extractIdentifiers } from '../mermaid-language';
import { examples } from '../examples';

describe('detectDiagramType', () => {
    it('finds the type keyword after comments and front matter', () => {
        expect(detectDiagramType('%% a comment\n\nsequenceDiagram\n  A->>B: hi')).toBe('sequenceDiagram');
        expect(detectDiagramType('---\ntitle: x\n---\nflowchart LR\n  A-->B')).toBe('flowchart');
    });

    it('prefers the longest matching keyword', () => {
        expect(detectDiagramType('stateDiagram-v2\n  [*] --> A')).toBe('stateDiagram-v2');
    });

    it('returns null when no type is present', () => {
        expect(detectDiagramType('A --> B')).toBeNull();
        expect(detectDiagramType('')).toBeNull();
    });

    it('recognises every bundled template', () => {
        for (const example of examples) {
            expect(detectDiagramType(example.code), example.id).not.toBeNull();
        }
    });
});

describe('extractIdentifiers', () => {
    it('collects node ids but not label text or keywords', () => {
        const ids = extractIdentifiers('graph TD\n  A[Start here] --> B{Is it ok?}\n  B -- Yes --> C(Done)\n  subgraph S1\n  D\n  end');
        expect(ids).toEqual(expect.arrayContaining(['A', 'B', 'C', 'D', 'S1']));
        expect(ids).not.toContain('Start');
        expect(ids).not.toContain('subgraph');
        expect(ids).not.toContain('TD');
    });

    it('ignores message text in sequence diagrams', () => {
        const ids = extractIdentifiers('sequenceDiagram\n  Alice->>Bob: Hello there\n  participant Carol');
        expect(ids).toEqual(expect.arrayContaining(['Alice', 'Bob', 'Carol']));
        expect(ids).not.toContain('Hello');
    });

    it('keeps hyphenated entity names', () => {
        expect(extractIdentifiers('erDiagram\n  ORDER ||--|{ LINE-ITEM : contains')).toEqual(
            expect.arrayContaining(['ORDER', 'LINE-ITEM']),
        );
    });
});

describe('arrowsFor', () => {
    it('returns arrows that suit the diagram type', () => {
        expect(arrowsFor('graph')).toContain('-->');
        expect(arrowsFor('sequenceDiagram')).toContain('->>');
        expect(arrowsFor('stateDiagram-v2')).toEqual(['-->']);
        expect(arrowsFor(null)).toEqual([]);
    });
});
