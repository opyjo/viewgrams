import type { Metadata } from 'next';
import { Suspense } from 'react';
import SavedDiagramsPage from '@/components/SavedDiagramsPage';

export const metadata: Metadata = {
    title: 'Diagram Library — Viewgrams',
    description: 'Browse, search, and organize your saved Mermaid architecture diagrams by project.',
};

export default function SavedPage() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-screen bg-[var(--bg-app)] text-xs text-[var(--text-muted)]">
                    Loading library…
                </div>
            }
        >
            <SavedDiagramsPage />
        </Suspense>
    );
}
