// Diagram themes, stored in the diagram's own Mermaid frontmatter (`config: theme: dark`)
// so the choice is saved with the code, needs no backend field, and carries into exports.

export type ThemeId = 'default' | 'neutral' | 'forest' | 'dark' | 'base';

export interface ThemeInfo {
    id: ThemeId;
    label: string;
    /** Page colour mermaid designs the theme for. Mermaid itself leaves the SVG transparent. */
    background: string;
    swatch: string;
}

export const THEMES: ThemeInfo[] = [
    { id: 'default', label: 'Default', background: '#ffffff', swatch: '#ECECFF' },
    { id: 'neutral', label: 'Neutral', background: '#ffffff', swatch: '#eeeeee' },
    { id: 'forest', label: 'Forest', background: '#ffffff', swatch: '#cde498' },
    { id: 'dark', label: 'Dark', background: '#333333', swatch: '#1f2020' },
];

const BACKGROUNDS: Record<ThemeId, string> = {
    default: '#ffffff',
    neutral: '#ffffff',
    forest: '#ffffff',
    dark: '#333333',
    base: '#f4f4f4',
};

const KNOWN = new Set<string>(Object.keys(BACKGROUNDS));

export function themeBackground(theme: ThemeId): string {
    return BACKGROUNDS[theme] ?? '#ffffff';
}

export function isDarkTheme(theme: ThemeId): boolean {
    return theme === 'dark';
}

// Same shape as mermaid's frontmatter regex, split so the body can be replaced in place.
const FRONTMATTER = /^(-{3}\s*[\n\r])([\s\S]*?)([\n\r]-{3}\s*[\n\r]+|[\n\r]-{3}\s*$)/;
const DIRECTIVE = /%%\{[\s\S]*?\}%%/;
const DIRECTIVE_THEME = /(["']?theme["']?\s*:\s*)(["'])([\w-]+)\2/;
const THEME_LINE = /^(\s+)theme:\s*["']?([\w-]+)["']?\s*$/;

function asTheme(value: string | undefined): ThemeId | null {
    return value && KNOWN.has(value) ? (value as ThemeId) : null;
}

/** The theme a diagram renders with. An %%{init}%% directive wins over frontmatter, as in mermaid. */
export function getThemeFromCode(code: string): ThemeId {
    const directive = code.match(DIRECTIVE);
    const fromDirective = asTheme(directive?.[0].match(DIRECTIVE_THEME)?.[3]);
    if (fromDirective) return fromDirective;

    const fm = code.match(FRONTMATTER);
    if (fm) {
        const inline = fm[2].match(/^config:\s*\{[^\n]*\btheme\s*:\s*["']?([\w-]+)/m);
        if (inline) return asTheme(inline[1]) ?? 'default';
        const lines = fm[2].split(/\r?\n/);
        const configAt = lines.findIndex((l) => /^config:\s*$/.test(l));
        if (configAt !== -1) {
            for (let i = configAt + 1; i < lines.length && /^\s+\S|^\s*$/.test(lines[i]); i++) {
                const m = lines[i].match(THEME_LINE);
                if (m) return asTheme(m[2]) ?? 'default';
            }
        }
    }
    return 'default';
}

function setInFrontmatterBody(body: string, theme: ThemeId): string {
    const lines = body.length ? body.split(/\r?\n/) : [];
    const remove = theme === 'default';

    // Inline flow style: config: { theme: dark, ... }
    const inlineAt = lines.findIndex((l) => /^config:\s*\{/.test(l));
    if (inlineAt !== -1) {
        const line = lines[inlineAt];
        if (/\btheme\s*:/.test(line)) {
            lines[inlineAt] = remove
                ? line.replace(/\s*\btheme\s*:\s*["']?[\w-]+["']?\s*,?/, '').replace(/,\s*\}/, ' }')
                : line.replace(/(\btheme\s*:\s*)["']?[\w-]+["']?/, `$1${theme}`);
        } else if (!remove) {
            // "{}" -> "{ theme: x }", "{ a: 1 }" -> "{ theme: x, a: 1 }"
            lines[inlineAt] = line.replace(/\{\s*(\}?)/, (_m, close: string) => (close ? `{ theme: ${theme} }` : `{ theme: ${theme}, `));
        }
        if (/^config:\s*\{\s*\}\s*$/.test(lines[inlineAt])) lines.splice(inlineAt, 1);
        return lines.join('\n');
    }

    const configAt = lines.findIndex((l) => /^config:\s*$/.test(l));
    if (configAt === -1) {
        if (remove) return body;
        lines.push('config:', `  theme: ${theme}`);
        return lines.join('\n');
    }

    let end = configAt + 1;
    while (end < lines.length && /^\s+\S|^\s*$/.test(lines[end])) end++;
    // Trailing blank lines belong after the block, not inside it.
    while (end > configAt + 1 && !lines[end - 1].trim()) end--;

    const children = lines.slice(configAt + 1, end);
    const indent = children.find((l) => l.trim())?.match(/^(\s+)/)?.[1] ?? '  ';
    const themeAt = children.findIndex((l) => {
        const m = l.match(THEME_LINE);
        return !!m && m[1] === indent;
    });

    if (themeAt !== -1) {
        if (remove) children.splice(themeAt, 1);
        else children[themeAt] = `${indent}theme: ${theme}`;
    } else if (!remove) {
        children.unshift(`${indent}theme: ${theme}`);
    }

    const block = children.some((l) => l.trim()) ? ['config:', ...children] : [];
    return [...lines.slice(0, configAt), ...block, ...lines.slice(end)].join('\n');
}

/** Return the code with its theme set; 'default' removes the setting (and an emptied frontmatter). */
export function setThemeInCode(code: string, theme: ThemeId): string {
    const directive = code.match(DIRECTIVE);
    if (directive && DIRECTIVE_THEME.test(directive[0])) {
        const updated = directive[0].replace(DIRECTIVE_THEME, (_m, key: string, quote: string) => `${key}${quote}${theme}${quote}`);
        return code.replace(directive[0], updated);
    }

    const fm = code.match(FRONTMATTER);
    if (fm) {
        const body = setInFrontmatterBody(fm[2], theme);
        if (!body.trim()) return code.slice(fm[0].length);
        return code.replace(FRONTMATTER, (_m, open: string, _b: string, close: string) => `${open}${body}${close}`);
    }

    if (theme === 'default') return code;
    return `---\nconfig:\n  theme: ${theme}\n---\n${code}`;
}
