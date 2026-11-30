import { describe, expect, it } from 'vitest';
import { detectDiagramType, locateErrorLine } from './mermaid-language';
import { getThemeFromCode, setThemeInCode, themeBackground } from './mermaid-theme';

const flow = 'graph TD\n  A --> B';

describe('getThemeFromCode', () => {
    it('defaults when nothing is set', () => {
        expect(getThemeFromCode(flow)).toBe('default');
    });

    it('reads the frontmatter config', () => {
        expect(getThemeFromCode(`---\ntitle: X\nconfig:\n  look: classic\n  theme: forest\n---\n${flow}`)).toBe('forest');
        expect(getThemeFromCode(`---\nconfig:\n    theme: "dark"\n---\n${flow}`)).toBe('dark');
    });

    it('reads inline flow-style config', () => {
        expect(getThemeFromCode(`---\nconfig: { theme: neutral }\n---\n${flow}`)).toBe('neutral');
    });

    it('ignores a theme key outside config', () => {
        expect(getThemeFromCode(`---\ntitle: theme\nother:\n  theme: dark\n---\n${flow}`)).toBe('default');
    });

    it('lets an init directive win over frontmatter', () => {
        expect(getThemeFromCode(`---\nconfig:\n  theme: forest\n---\n%%{init: {'theme': 'dark'}}%%\n${flow}`)).toBe('dark');
    });

    it('falls back to default for unknown themes', () => {
        expect(getThemeFromCode(`---\nconfig:\n  theme: sparkly\n---\n${flow}`)).toBe('default');
    });
});

describe('setThemeInCode', () => {
    it('adds frontmatter when there is none', () => {
        const out = setThemeInCode(flow, 'dark');
        expect(out).toBe(`---\nconfig:\n  theme: dark\n---\n${flow}`);
        expect(getThemeFromCode(out)).toBe('dark');
        expect(detectDiagramType(out)).toBe('graph');
    });

    it('leaves code alone when setting default with nothing set', () => {
        expect(setThemeInCode(flow, 'default')).toBe(flow);
    });

    it('round-trips back to the original code', () => {
        expect(setThemeInCode(setThemeInCode(flow, 'forest'), 'default')).toBe(flow);
    });

    it('replaces an existing theme and keeps other settings', () => {
        const code = `---\ntitle: Demo\nconfig:\n  look: handDrawn\n  theme: forest\n---\n${flow}`;
        expect(setThemeInCode(code, 'neutral')).toBe(`---\ntitle: Demo\nconfig:\n  look: handDrawn\n  theme: neutral\n---\n${flow}`);
    });

    it('adds a theme to an existing config block with its indentation', () => {
        const code = `---\nconfig:\n    look: handDrawn\n---\n${flow}`;
        expect(setThemeInCode(code, 'dark')).toBe(`---\nconfig:\n    theme: dark\n    look: handDrawn\n---\n${flow}`);
    });

    it('adds a config block to frontmatter that has none', () => {
        const code = `---\ntitle: Demo\n---\n${flow}`;
        expect(setThemeInCode(code, 'dark')).toBe(`---\ntitle: Demo\nconfig:\n  theme: dark\n---\n${flow}`);
    });

    it('removes an emptied config block but keeps the rest of the frontmatter', () => {
        const code = `---\ntitle: Demo\nconfig:\n  theme: dark\n---\n${flow}`;
        expect(setThemeInCode(code, 'default')).toBe(`---\ntitle: Demo\n---\n${flow}`);
    });

    it('removes frontmatter that only held the theme', () => {
        expect(setThemeInCode(`---\nconfig:\n  theme: dark\n---\n\n${flow}`, 'default')).toBe(flow);
    });

    it('does not touch nested theme keys', () => {
        const code = `---\nconfig:\n  flowchart:\n    theme: x\n---\n${flow}`;
        const out = setThemeInCode(code, 'dark');
        expect(out).toBe(`---\nconfig:\n  theme: dark\n  flowchart:\n    theme: x\n---\n${flow}`);
        expect(getThemeFromCode(out)).toBe('dark');
    });

    it('updates inline flow-style config', () => {
        expect(setThemeInCode(`---\nconfig: { theme: dark, look: classic }\n---\n${flow}`, 'forest')).toBe(
            `---\nconfig: { theme: forest, look: classic }\n---\n${flow}`,
        );
        expect(setThemeInCode(`---\nconfig: { look: classic }\n---\n${flow}`, 'dark')).toBe(
            `---\nconfig: { theme: dark, look: classic }\n---\n${flow}`,
        );
        expect(setThemeInCode(`---\ntitle: T\nconfig: { theme: dark }\n---\n${flow}`, 'default')).toBe(`---\ntitle: T\n---\n${flow}`);
    });

    it('updates the theme inside an init directive, keeping its quotes', () => {
        const code = `%%{init: {'theme': 'dark', 'look': 'classic'}}%%\n${flow}`;
        expect(setThemeInCode(code, 'forest')).toBe(`%%{init: {'theme': 'forest', 'look': 'classic'}}%%\n${flow}`);
    });

    it('keeps error lines mapping correctly after adding frontmatter', () => {
        const out = setThemeInCode('graph TD\n  A --> B\n  bad ((', 'dark');
        expect(locateErrorLine(out, 'Parse error on line 3:')).toBe(6);
    });
});

describe('themeBackground', () => {
    it('is dark only for the dark theme', () => {
        expect(themeBackground('dark')).toBe('#333333');
        expect(themeBackground('default')).toBe('#ffffff');
        expect(themeBackground('base')).toBe('#f4f4f4');
    });
});
