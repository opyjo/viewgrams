'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/ui/Header';
import { ArrowLeft, Lock } from 'lucide-react';

/**
 * Shareable diagram view - STUB
 *
 * Full implementation requires backend changes:
 * 1. Add IAM auth resolver in AppSync for public getDiagram access
 * 2. Add `isPublic` field to diagrams DynamoDB table
 * 3. Create GSI for public diagram lookups
 * 4. Add Terraform resources for the above
 *
 * This page currently shows a placeholder message.
 */
export default function SharedDiagramView() {
    const params = useParams();
    const id = params.id as string;

    return (
        <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
            <Header showEditorActions={false} activePage="editor" />
            <main className="flex-1 flex items-center justify-center p-6">
                <div className="max-w-md w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)] p-8 text-center fade-up">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)] flex items-center justify-center mx-auto mb-5 text-[var(--text-secondary)]">
                        <Lock size={22} />
                    </div>
                    <h1 className="text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)] mb-2">
                        Shared Diagrams
                    </h1>
                    <p className="text-xs text-[var(--text-muted)] mb-3">
                        Diagram ID:{' '}
                        <code className="bg-[var(--bg-subtle)] border border-[var(--border-default)] px-2 py-0.5 rounded-md font-mono text-[11px] text-[var(--text-primary)]">
                            {id}
                        </code>
                    </p>
                    <p className="text-xs md:text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
                        Public sharing is not yet enabled. This requires backend infrastructure updates (IAM auth resolver and public diagram visibility flag).
                    </p>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)] text-xs font-semibold transition-all"
                    >
                        <ArrowLeft size={14} />
                        <span>Open Studio</span>
                    </Link>
                </div>
            </main>
        </div>
    );
}
