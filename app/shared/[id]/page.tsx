import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSharedDiagram } from '@/lib/shared-diagram-server';
import SharedDiagramView from './SharedDiagramView';

// Always look the link up fresh, so a link that was turned off stops working right away.
export const dynamic = 'force-dynamic';

interface PageProps {
    params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { id } = await params;
    const result = await getSharedDiagram(id);
    return {
        title: result.status === 'found' ? `${result.diagram.title} | Mermaid Studio` : 'Shared diagram | Mermaid Studio',
        description: result.status === 'found' ? result.diagram.description || 'A diagram shared from Mermaid Studio.' : undefined,
        // Share links are unlisted: keep them out of search results and other sites' referrer logs.
        robots: { index: false, follow: false },
        referrer: 'no-referrer',
    };
}

export default async function SharedDiagramPage({ params }: PageProps) {
    const { id } = await params;
    const result = await getSharedDiagram(id);

    if (result.status === 'not-found') notFound();

    if (result.status === 'unavailable') {
        return (
            <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 text-center'>
                <h1 className='text-xl font-semibold text-slate-900 mb-2'>This diagram can&apos;t be loaded right now</h1>
                <p className='text-sm text-slate-500 mb-6'>Please try again in a moment.</p>
                <Link href='/' className='text-sm font-semibold text-blue-600 hover:text-blue-500'>
                    Go to Mermaid Studio
                </Link>
            </div>
        );
    }

    return <SharedDiagramView diagram={result.diagram} />;
}
