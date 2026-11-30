// Server-only: reads the AppSync API key. Import only from server components.
import { cache } from 'react';
import { isValidShareId } from '@/lib/share';
import type { SharedDiagram } from '@/types/diagram';

export type SharedDiagramLookup =
    | { status: 'found'; diagram: SharedDiagram }
    | { status: 'not-found' }
    | { status: 'unavailable' };

const GET_SHARED_DIAGRAM = /* GraphQL */ `
  query GetSharedDiagram($shareId: ID!) {
    getSharedDiagram(shareId: $shareId) {
      shareId
      title
      description
      code
      updatedAt
    }
  }
`;

/**
 * Look up a shared diagram by its share id. Deduplicated per request (page + metadata),
 * never cached across requests, so turning a link off takes effect immediately.
 */
export const getSharedDiagram = cache(async (shareId: string): Promise<SharedDiagramLookup> => {
    if (!isValidShareId(shareId)) return { status: 'not-found' };

    const url = process.env.NEXT_PUBLIC_APPSYNC_URL;
    const apiKey = process.env.APPSYNC_SHARE_API_KEY;
    if (!url || !apiKey) {
        console.error('Share links need NEXT_PUBLIC_APPSYNC_URL and APPSYNC_SHARE_API_KEY.');
        return { status: 'unavailable' };
    }

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-api-key': apiKey },
            body: JSON.stringify({ query: GET_SHARED_DIAGRAM, variables: { shareId } }),
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
        });
        const body = (await response.json()) as {
            data?: { getSharedDiagram: SharedDiagram | null };
            errors?: Array<{ message: string }>;
        };
        if (!response.ok || body.errors?.length) {
            console.error('getSharedDiagram failed', response.status, body.errors?.map((e) => e.message));
            return { status: 'unavailable' };
        }
        const diagram = body.data?.getSharedDiagram;
        return diagram ? { status: 'found', diagram } : { status: 'not-found' };
    } catch (error) {
        console.error('getSharedDiagram failed', error);
        return { status: 'unavailable' };
    }
});
