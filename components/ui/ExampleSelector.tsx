'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EXAMPLE_CATEGORIES, searchExamples, type Example } from '@/lib/examples';
import { renderMermaid } from '@/lib/mermaid-utils';
import { sanitizeSvg } from '@/lib/sanitize';
import { cn } from '@/lib/utils';
import { Search, X } from 'lucide-react';

interface ExampleSelectorProps {
    onSelect: (code: string) => void;
    className?: string;
}

// Rendered thumbnails survive re-mounts (e.g. collapsing the sidebar).
const thumbnailCache = new Map<string, string | null>();

function ExampleThumbnail({ example }: { example: Example }) {
    const ref = useRef<HTMLDivElement>(null);
    const [svg, setSvg] = useState<string | null | undefined>(() => thumbnailCache.get(example.id));

    useEffect(() => {
        if (svg !== undefined || !ref.current) return;
        let cancelled = false;
        const observer = new IntersectionObserver((entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            observer.disconnect();
            // Low priority so thumbnails never delay the main preview.
            renderMermaid(example.code, { priority: 'low' }).then((result) => {
                const markup = result.svg ? sanitizeSvg(result.svg) : null;
                thumbnailCache.set(example.id, markup);
                if (!cancelled) setSvg(markup);
            });
        }, { rootMargin: '120px' });
        observer.observe(ref.current);
        return () => {
            cancelled = true;
            observer.disconnect();
        };
    }, [example, svg]);

    return (
        <div
            ref={ref}
            aria-hidden
            className={cn(
                'h-16 w-full rounded-md bg-white overflow-hidden flex items-center justify-center p-1.5 pointer-events-none',
                '[&>svg]:!h-full [&>svg]:!w-full [&>svg]:!max-w-none',
                svg === undefined && 'animate-pulse bg-slate-100',
            )}
            dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
        />
    );
}

export default function ExampleSelector({ onSelect, className }: ExampleSelectorProps) {
    const [query, setQuery] = useState('');
    const results = useMemo(() => searchExamples(query), [query]);
    const grouped = useMemo(
        () => EXAMPLE_CATEGORIES
            .map((category) => ({ category, items: results.filter((example) => example.category === category) }))
            .filter((group) => group.items.length > 0),
        [results],
    );

    return (
        <div className={cn('flex flex-col gap-3', className)}>
            <div className='relative'>
                <Search size={13} className='absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400' />
                <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder='Search templates'
                    aria-label='Search templates'
                    className='w-full rounded-lg border border-slate-200 bg-white/80 py-1.5 pl-8 pr-7 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent'
                />
                {query && (
                    <button
                        onClick={() => setQuery('')}
                        className='absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600'
                        aria-label='Clear search'
                    >
                        <X size={12} />
                    </button>
                )}
            </div>

            {grouped.length === 0 && (
                <p className='text-xs text-slate-400 text-center py-4'>No templates match “{query}”.</p>
            )}

            {grouped.map(({ category, items }) => (
                <section key={category}>
                    <p className='text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5'>{category}</p>
                    <div className='grid grid-cols-2 gap-1.5'>
                        {items.map((example) => (
                            <button
                                key={example.id}
                                onClick={() => onSelect(example.code)}
                                title={example.description}
                                className='text-left rounded-lg bg-white/60 border border-slate-200 hover:border-blue-300 hover:bg-blue-50 transition-all shadow-sm hover:shadow p-1.5 flex flex-col gap-1 min-w-0'
                            >
                                <ExampleThumbnail example={example} />
                                <span className='px-0.5 text-[11px] font-medium text-slate-700 truncate'>{example.title}</span>
                            </button>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
