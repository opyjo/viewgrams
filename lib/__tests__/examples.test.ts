import { describe, expect, it } from 'vitest';
import { EXAMPLE_CATEGORIES, examples, searchExamples } from '../examples';

describe('examples', () => {
    it('have unique ids and known categories', () => {
        expect(new Set(examples.map((example) => example.id)).size).toBe(examples.length);
        for (const example of examples) {
            expect(EXAMPLE_CATEGORIES).toContain(example.category);
        }
    });

    it('can be searched by title, description or category', () => {
        expect(searchExamples('gantt').map((example) => example.id)).toEqual(['gantt']);
        expect(searchExamples('PIE chart').map((example) => example.id)).toContain('pie');
        expect(searchExamples('planning').length).toBeGreaterThan(1);
        expect(searchExamples('')).toHaveLength(examples.length);
        expect(searchExamples('zzz-no-match')).toEqual([]);
    });
});
