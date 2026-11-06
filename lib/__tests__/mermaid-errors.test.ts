import { describe, expect, it } from 'vitest';
import { frontMatterLineCount, parseErrorLine, summarizeError } from '../mermaid-errors';

describe('parseErrorLine', () => {
    const code = 'graph TD\n  A --> B\n  B --> \n  C --> D';

    it('reads the line from Jison parse errors', () => {
        expect(parseErrorLine('Parse error on line 3:\n...B -->\n------^\nExpecting ...', code)).toBe(3);
    });

    it('reads "line: N" style messages', () => {
        expect(parseErrorLine('Lexical error at line: 2, column 4', code)).toBe(2);
    });

    it('returns null when there is no line number', () => {
        expect(parseErrorLine('No diagram type detected matching given configuration', code)).toBeNull();
    });

    it('clamps to the last line of the code', () => {
        expect(parseErrorLine('Parse error on line 40:', code)).toBe(4);
    });

    it('accounts for YAML front matter that Mermaid strips before parsing', () => {
        const withFrontMatter = '---\ntitle: Demo\n---\ngraph TD\n  A --> \n';
        expect(frontMatterLineCount(withFrontMatter)).toBe(3);
        expect(parseErrorLine('Parse error on line 2:', withFrontMatter)).toBe(5);
    });
});

describe('summarizeError', () => {
    it('names the unexpected token from Jison errors', () => {
        const message = "Parse error on line 6:\n...B -->     B --> {{{\n----------------------^\nExpecting 'SQE', 'DOUBLECIRCLEEND', got 'DIAMOND_START'";
        expect(summarizeError(message)).toBe('Unexpected DIAMOND_START');
    });

    it('skips the bare "Parse error on line N:" heading', () => {
        expect(summarizeError('\nParse error on line 3:\ndetails')).toBe('details');
        expect(summarizeError('No diagram type detected')).toBe('No diagram type detected');
    });

    it('truncates very long messages', () => {
        expect(summarizeError('x'.repeat(300))).toHaveLength(158);
    });
});
