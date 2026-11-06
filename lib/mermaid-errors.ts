/**
 * Mermaid reports errors relative to the diagram body, after it has stripped
 * any YAML front matter. Count those lines so the number points at the
 * right line in the editor.
 */
export function frontMatterLineCount(code: string): number {
    const lines = code.split('\n');
    if (lines[0]?.trim() !== '---') return 0;
    for (let i = 1; i < lines.length; i += 1) {
        if (lines[i].trim() === '---') return i + 1;
    }
    return 0;
}

const LINE_PATTERNS = [
    /on line (\d+)/i, // Jison parsers: "Parse error on line 3:"
    /\bline:?\s+(\d+)/i, // "at line 3", "line: 3"
    /\bln\s*(\d+)/i,
];

/** Extracts the 1-based line number a Mermaid error refers to, or null if it has none. */
export function parseErrorLine(message: string, code: string): number | null {
    for (const pattern of LINE_PATTERNS) {
        const match = message.match(pattern);
        if (match) {
            const line = Number.parseInt(match[1], 10);
            if (!Number.isFinite(line) || line < 1) continue;
            const total = code.split('\n').length;
            return Math.min(line + frontMatterLineCount(code), total);
        }
    }
    return null;
}

const truncate = (text: string) => (text.length > 160 ? `${text.slice(0, 157)}…` : text);

/**
 * A one-line summary for the error banner. Jison errors start with
 * "Parse error on line N:" (already shown in the banner title), then a code
 * excerpt and a long "Expecting …, got 'X'" list, so report the token instead.
 */
export function summarizeError(message: string): string {
    const lines = message.split('\n').map((line) => line.trim()).filter(Boolean);
    const got = message.match(/got '([^']+)'/);
    if (got) return `Unexpected ${got[1]}`;
    const meaningful = lines.find((line) => !/^(parse|lexical) error on line \d+:?$/i.test(line) && !/^-*\^$/.test(line));
    return truncate(meaningful ?? lines[0] ?? message);
}
