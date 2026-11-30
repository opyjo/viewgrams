import mermaid from 'mermaid';

export type MermaidTheme = 'default' | 'neutral' | 'forest' | 'base' | 'dark';

export const MERMAID_THEMES: { id: MermaidTheme; label: string }[] = [
    { id: 'neutral', label: 'Neutral' },
    { id: 'default', label: 'Classic' },
    { id: 'forest', label: 'Forest' },
    { id: 'base', label: 'Warm' },
    { id: 'dark', label: 'Dark' },
];

let lastInitializedTheme: MermaidTheme | null = null;

function ensureMermaidInitialized(theme: MermaidTheme) {
    if (typeof window === 'undefined') return;
    if (lastInitializedTheme === theme) return;

    mermaid.initialize({
        startOnLoad: false,
        theme,
        securityLevel: 'strict',
        fontFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
        themeVariables:
            theme === 'base'
                ? {
                      primaryColor: '#eef6f5',
                      primaryTextColor: '#171715',
                      primaryBorderColor: '#0f766e',
                      lineColor: '#57544c',
                      secondaryColor: '#f7f5f0',
                      tertiaryColor: '#ffffff',
                  }
                : undefined,
    });
    lastInitializedTheme = theme;
}

export const renderMermaid = async (code: string, theme: MermaidTheme = 'neutral') => {
    try {
        ensureMermaidInitialized(theme);

        // Generate a random ID for each render to avoid conflicts
        const id = `mermaid-${Math.random().toString(36).substring(2, 11)}`;

        // Ensure code is not empty and is valid
        if (!code.trim()) {
            return { svg: null, error: null };
        }

        const { svg } = await mermaid.render(id, code);
        return { svg, error: null };
    } catch (error) {
        // Clean up any stray error SVGs mermaid may inject into body
        if (typeof document !== 'undefined') {
            document.querySelectorAll('[id^="dmermaid-"]').forEach((el) => el.remove());
        }
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { svg: null, error: errorMessage };
    }
};
