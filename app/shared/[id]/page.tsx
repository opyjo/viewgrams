import type { Metadata } from 'next';
import { Suspense } from 'react';
import SharedDiagramView from './SharedDiagramView';

export const metadata: Metadata = {
    title: 'Shared Diagram — Viewgrams',
    description: 'View shared Mermaid architecture diagrams on Viewgrams.',
};

export default function SharedDiagramPage() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-screen bg-[var(--bg-app)] text-xs text-[var(--text-muted)]">
                    Loading diagram…
                </div>
            }
        >
            <SharedDiagramView />
        </Suspense>
    );
}
