/** sessionStorage key used to hand a diagram (e.g. from a share link) to the editor. */
export const EDITOR_IMPORT_KEY = 'editor:import';

export interface EditorImport {
    code: string;
    title: string;
}

/** Reads and clears a pending import. Returns null if there isn't a valid one. */
export function takeEditorImport(): EditorImport | null {
    try {
        const raw = sessionStorage.getItem(EDITOR_IMPORT_KEY);
        if (!raw) return null;
        sessionStorage.removeItem(EDITOR_IMPORT_KEY);
        const parsed = JSON.parse(raw) as Partial<EditorImport>;
        if (typeof parsed.code !== 'string' || !parsed.code.trim()) return null;
        return { code: parsed.code, title: typeof parsed.title === 'string' ? parsed.title : '' };
    } catch {
        return null;
    }
}
