// Share ids are UUIDs from AppSync's $util.autoId().
const SHARE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidShareId(value: string): boolean {
    return SHARE_ID_PATTERN.test(value);
}

export function shareUrl(origin: string, shareId: string): string {
    return `${origin.replace(/\/+$/, '')}/shared/${encodeURIComponent(shareId)}`;
}

/** Fixed locale and time zone so the server and browser render the same text. */
export function formatSharedDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}
