import type { PublicDiagram } from '@/types/diagram';

const GET_PUBLIC_DIAGRAM = /* GraphQL */ `
  query GetPublicDiagram($id: ID!) {
    getPublicDiagram(id: $id) {
      id
      title
      description
      code
      updatedAt
    }
  }
`;

export const isSharingConfigured = () =>
    Boolean(process.env.NEXT_PUBLIC_APPSYNC_URL && process.env.NEXT_PUBLIC_APPSYNC_API_KEY);

export function shareUrlFor(id: string): string {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/shared/${encodeURIComponent(id)}`;
}

/**
 * Loads a shared diagram with the public API key, so it works without signing in.
 * Resolves to null when the diagram doesn't exist or isn't shared.
 */
export async function fetchPublicDiagram(id: string): Promise<PublicDiagram | null> {
    const url = process.env.NEXT_PUBLIC_APPSYNC_URL;
    const apiKey = process.env.NEXT_PUBLIC_APPSYNC_API_KEY;
    if (!url || !apiKey) {
        throw new Error('Sharing is not configured for this site yet.');
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
        body: JSON.stringify({ query: GET_PUBLIC_DIAGRAM, variables: { id } }),
    });
    if (!response.ok) {
        throw new Error(`Could not load the diagram (HTTP ${response.status}).`);
    }
    const body = (await response.json()) as {
        data?: { getPublicDiagram: PublicDiagram | null };
        errors?: { message: string }[];
    };
    if (body.errors?.length) {
        throw new Error(body.errors[0].message);
    }
    return body.data?.getPublicDiagram ?? null;
}
