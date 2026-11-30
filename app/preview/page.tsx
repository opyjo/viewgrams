import type { Metadata } from 'next';
import { Suspense } from 'react';
import PreviewOnlyPage from '@/components/PreviewOnlyPage';

export const metadata: Metadata = {
    title: 'Focus Preview — Viewgrams',
    description: 'Inspect and present your Mermaid diagram in a distraction-free pan and zoom canvas.',
};

export default function PreviewPage() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-screen bg-[var(--bg-app)] text-xs text-[var(--text-muted)]">
                    Loading preview…
                </div>
            }
        >
            <PreviewOnlyPage />
        </Suspense>
    );
}
