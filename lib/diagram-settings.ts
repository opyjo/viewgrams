export type DiagramTheme = 'default' | 'neutral' | 'forest' | 'dark' | 'base';
export type DiagramLook = 'classic' | 'handDrawn';
export type DiagramBackground = 'auto' | 'white' | 'dark' | 'transparent';

export interface DiagramSettings {
    theme: DiagramTheme;
    look: DiagramLook;
    background: DiagramBackground;
}

export const DEFAULT_DIAGRAM_SETTINGS: DiagramSettings = {
    theme: 'default',
    look: 'classic',
    background: 'auto',
};

export const THEME_OPTIONS: { value: DiagramTheme; label: string }[] = [
    { value: 'default', label: 'Default' },
    { value: 'neutral', label: 'Neutral' },
    { value: 'forest', label: 'Forest' },
    { value: 'dark', label: 'Dark' },
    { value: 'base', label: 'Base' },
];

export const LOOK_OPTIONS: { value: DiagramLook; label: string }[] = [
    { value: 'classic', label: 'Classic' },
    { value: 'handDrawn', label: 'Hand-drawn' },
];

export const BACKGROUND_OPTIONS: { value: DiagramBackground; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 'white', label: 'White' },
    { value: 'dark', label: 'Dark' },
    { value: 'transparent', label: 'None' },
];

const DARK_BACKGROUND = '#0f172a';
const LIGHT_BACKGROUND = '#ffffff';

/**
 * Resolves the background setting to a concrete colour, or null for transparent.
 * "auto" follows the theme so dark diagrams get a dark canvas.
 */
export function resolveBackground(settings: Pick<DiagramSettings, 'theme' | 'background'>): string | null {
    switch (settings.background) {
        case 'transparent':
            return null;
        case 'dark':
            return DARK_BACKGROUND;
        case 'white':
            return LIGHT_BACKGROUND;
        case 'auto':
        default:
            return settings.theme === 'dark' ? DARK_BACKGROUND : LIGHT_BACKGROUND;
    }
}

const isOneOf = <T extends string>(value: unknown, options: { value: T }[]): value is T =>
    typeof value === 'string' && options.some((option) => option.value === value);

/** Parses stored settings, dropping anything unknown so a bad value can never break rendering. */
export function parseDiagramSettings(raw: unknown): DiagramSettings {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_DIAGRAM_SETTINGS };
    const candidate = raw as Record<string, unknown>;
    return {
        theme: isOneOf(candidate.theme, THEME_OPTIONS) ? candidate.theme : DEFAULT_DIAGRAM_SETTINGS.theme,
        look: isOneOf(candidate.look, LOOK_OPTIONS) ? candidate.look : DEFAULT_DIAGRAM_SETTINGS.look,
        background: isOneOf(candidate.background, BACKGROUND_OPTIONS)
            ? candidate.background
            : DEFAULT_DIAGRAM_SETTINGS.background,
    };
}
