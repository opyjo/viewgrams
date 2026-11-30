import { describe, expect, it } from 'vitest';
import { examples } from './examples';
import {
    collectIdentifiers,
    detectDiagramType,
    diagramFamily,
    findDiagramTypeLine,
    formatErrorMessage,
    isDiagramType,
    locateErrorLine,
} from './mermaid-language';

describe('detectDiagramType', () => {
    it('reads the first keyword', () => {
        expect(detectDiagramType('graph TD\n  A --> B')).toBe('graph');
        expect(detectDiagramType('sequenceDiagram\n  A->>B: hi')).toBe('sequenceDiagram');
    });

    it('skips frontmatter, directives, comments and blank lines', () => {
        const code = '---\ntitle: Demo\n---\n\n%%{init: {"theme": "dark"}}%%\n%% a comment\nstateDiagram-v2\n  [*] --> A';
        expect(findDiagramTypeLine(code)).toEqual({ type: 'stateDiagram-v2', line: 6 });
    });

    it('skips a directive that spans several lines', () => {
        const code = '%%{\n  init: {"theme": "dark"}\n}%%\nerDiagram\n  A ||--o{ B : has';
        expect(findDiagramTypeLine(code)).toEqual({ type: 'erDiagram', line: 3 });
    });

    it('returns null for an empty document', () => {
        expect(detectDiagramType('  \n%% only a comment\n')).toBeNull();
    });
});

describe('diagramFamily', () => {
    it('groups related keywords', () => {
        expect(diagramFamily('graph')).toBe('flowchart');
        expect(diagramFamily('flowchart')).toBe('flowchart');
        expect(diagramFamily('stateDiagram-v2')).toBe('state');
        expect(diagramFamily('C4Container')).toBe('c4');
        expect(diagramFamily(null)).toBeNull();
    });
});

describe('templates', () => {
    it.each(examples.map((e) => [e.id, e.code]))('%s starts with a known diagram type', (_id, code) => {
        const type = detectDiagramType(code);
        expect(type).not.toBeNull();
        expect(isDiagramType(type!)).toBe(true);
    });

    it('have unique ids', () => {
        expect(new Set(examples.map((e) => e.id)).size).toBe(examples.length);
    });
});

describe('locateErrorLine', () => {
    const err = (n: number) => `Parse error on line ${n}:\n...\nExpecting 'SQE', got 'PS'`;

    it('maps a plain line number', () => {
        expect(locateErrorLine('graph TD\n  A --> B\n  B -->> ((', err(3))).toBe(2);
    });

    it('accounts for frontmatter that mermaid strips before parsing', () => {
        const code = '---\ntitle: Demo\n---\ngraph TD\n  A --> B\n  bad ((';
        expect(locateErrorLine(code, err(3))).toBe(5);
    });

    it('accounts for removed comment lines', () => {
        const code = 'graph TD\n%% note to self\n  A --> B\n  bad ((';
        expect(locateErrorLine(code, err(3))).toBe(3);
    });

    it('accounts for directives and leading blank lines', () => {
        const code = '\n%%{init: {"theme": "dark"}}%%\n\ngraph TD\n  A --> B\n  bad ((';
        expect(locateErrorLine(code, err(3))).toBe(5);
    });

    it('accounts for a directive spanning several lines', () => {
        const code = '%%{\n  init: {"theme": "dark"}\n}%%\ngraph TD\n  bad ((';
        expect(locateErrorLine(code, err(2))).toBe(4);
    });

    it('handles Windows line endings', () => {
        expect(locateErrorLine('graph TD\r\n  A --> B\r\n  bad ((', err(3))).toBe(2);
    });

    it('maps langium-style character offsets', () => {
        const code = '%% chart\npie\n  "A" : 1\n  oops';
        // Processed text is 'pie\n  "A" : 1\n  oops'; offset 18 is inside "oops".
        expect(locateErrorLine(code, 'Parsing failed: unexpected character: ->o<- at offset: 18, skipped 4 characters.')).toBe(3);
    });

    it('falls back to the diagram type line when there is no position', () => {
        const code = '\n\nnotADiagram\n  stuff';
        expect(locateErrorLine(code, 'No diagram type detected matching given configuration for text: notADiagram')).toBe(2);
    });

    it('clamps a line past the end (unexpected end of input)', () => {
        const code = 'graph TD\n  A --> B\n  B --> ';
        expect(locateErrorLine(code, err(4))).toBe(2);
    });
});

describe('formatErrorMessage', () => {
    it('drops the line-number lead-in', () => {
        expect(formatErrorMessage('Parse error on line 3:\n...B -->> ((\n---^\nExpecting X')).toBe('...B -->> ((\n---^\nExpecting X');
    });

    it('leaves other messages alone', () => {
        expect(formatErrorMessage('Error: Lexical error on line 2. Unrecognized text.')).toBe('Lexical error on line 2. Unrecognized text.');
    });
});

describe('collectIdentifiers', () => {
    it('collects flowchart node ids but not label text or keywords', () => {
        const code = 'graph TD\n  start[Begin here] --> check{Is it OK?}\n  check -->|yes| done((Finished))\n  subgraph group1\n  end';
        const ids = collectIdentifiers(code, 'flowchart');
        expect(ids).toEqual(expect.arrayContaining(['start', 'check', 'done', 'group1']));
        expect(ids).not.toContain('Begin');
        expect(ids).not.toContain('yes');
        expect(ids).not.toContain('subgraph');
        expect(ids).not.toContain('TD');
    });

    it('collects sequence participants but not message text', () => {
        const code = 'sequenceDiagram\n  participant Alice\n  Alice->>Bob: Hello there\n  Bob-->>Alice: Hi';
        const ids = collectIdentifiers(code, 'sequence');
        expect(ids).toEqual(expect.arrayContaining(['Alice', 'Bob']));
        expect(ids).not.toContain('Hello');
        expect(ids).not.toContain('participant');
    });

    it('keeps hyphenated ER entity names whole', () => {
        const ids = collectIdentifiers('erDiagram\n  ORDER ||--|{ LINE-ITEM : contains', 'er');
        expect(ids).toEqual(expect.arrayContaining(['ORDER', 'LINE-ITEM']));
    });
});
