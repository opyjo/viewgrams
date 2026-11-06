import { describe, expect, it } from 'vitest';
import { DEFAULT_DIAGRAM_SETTINGS, parseDiagramSettings, resolveBackground } from '../diagram-settings';

describe('parseDiagramSettings', () => {
    it('keeps valid values', () => {
        expect(parseDiagramSettings({ theme: 'dark', look: 'handDrawn', background: 'transparent' })).toEqual({
            theme: 'dark',
            look: 'handDrawn',
            background: 'transparent',
        });
    });

    it('replaces unknown values with defaults', () => {
        expect(parseDiagramSettings({ theme: 'neon', look: 3, background: null })).toEqual(DEFAULT_DIAGRAM_SETTINGS);
        expect(parseDiagramSettings('nope')).toEqual(DEFAULT_DIAGRAM_SETTINGS);
    });
});

describe('resolveBackground', () => {
    it('follows the theme in auto mode', () => {
        expect(resolveBackground({ theme: 'dark', background: 'auto' })).toBe('#0f172a');
        expect(resolveBackground({ theme: 'forest', background: 'auto' })).toBe('#ffffff');
    });

    it('returns null for a transparent background', () => {
        expect(resolveBackground({ theme: 'default', background: 'transparent' })).toBeNull();
    });
});
