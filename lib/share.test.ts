import { describe, expect, it } from 'vitest';
import { formatSharedDate, isValidShareId, shareUrl } from '@/lib/share';

describe('isValidShareId', () => {
    it('accepts UUIDs', () => {
        expect(isValidShareId('3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b')).toBe(true);
        expect(isValidShareId('3F2B8C1E-9A4D-4E6F-8B7A-1C2D3E4F5A6B')).toBe(true);
    });

    it('rejects anything else', () => {
        expect(isValidShareId('')).toBe(false);
        expect(isValidShareId('abc')).toBe(false);
        expect(isValidShareId('3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b/../x')).toBe(false);
        expect(isValidShareId(' 3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b')).toBe(false);
    });
});

describe('shareUrl', () => {
    it('joins the origin and share id', () => {
        expect(shareUrl('https://app.example.com', 'abc')).toBe('https://app.example.com/shared/abc');
        expect(shareUrl('https://app.example.com/', 'abc')).toBe('https://app.example.com/shared/abc');
    });
});

describe('formatSharedDate', () => {
    it('formats in UTC', () => {
        expect(formatSharedDate('2026-11-30T23:30:00.000Z')).toBe('Nov 30, 2026');
    });

    it('returns an empty string for bad input', () => {
        expect(formatSharedDate('not a date')).toBe('');
    });
});
