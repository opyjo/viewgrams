'use client';

import React from 'react';
import { Check, Copy, ExternalLink, Loader2 } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { shareUrl } from '@/lib/share';

interface ShareDialogProps {
    open: boolean;
    onClose: () => void;
    shareId: string | null;
    /** Which action is running, if any. */
    busy: 'enable' | 'reset' | 'disable' | null;
    hasUnsavedChanges: boolean;
    onEnable: () => void;
    onReset: () => void;
    onDisable: () => void;
    onCopy: (url: string) => void;
}

export default function ShareDialog({
    open,
    onClose,
    shareId,
    busy,
    hasUnsavedChanges,
    onEnable,
    onReset,
    onDisable,
    onCopy,
}: ShareDialogProps) {
    const [copied, setCopied] = React.useState(false);
    // Only rendered on the client once opened, so window is available.
    const url = shareId && typeof window !== 'undefined' ? shareUrl(window.location.origin, shareId) : null;

    const handleCopy = () => {
        if (!url) return;
        onCopy(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
    };

    return (
        <Modal open={open} onClose={onClose} title='Share diagram'>
            {!url ? (
                <div className='space-y-4'>
                    <p className='text-sm text-slate-600'>
                        Create a link that lets anyone view this diagram. They can&apos;t edit it or see your other diagrams.
                    </p>
                    <button
                        onClick={onEnable}
                        disabled={busy !== null}
                        className='w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-all'
                    >
                        {busy === 'enable' && <Loader2 size={14} className='animate-spin' />}
                        Create link
                    </button>
                </div>
            ) : (
                <div className='space-y-4'>
                    <p className='text-sm text-slate-600'>Anyone with this link can view the diagram.</p>
                    <div className='flex items-center gap-2'>
                        <input
                            readOnly
                            value={url}
                            onFocus={(e) => e.currentTarget.select()}
                            aria-label='Share link'
                            className='flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 font-mono'
                        />
                        <button
                            onClick={handleCopy}
                            className='shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-all'
                        >
                            {copied ? <Check size={13} /> : <Copy size={13} />}
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                    <a
                        href={url}
                        target='_blank'
                        rel='noreferrer'
                        className='inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-500'
                    >
                        Open the shared view
                        <ExternalLink size={12} />
                    </a>
                    <p className='text-xs text-slate-500'>
                        Viewers see the last saved version.
                        {hasUnsavedChanges && <span className='text-amber-700'> You have unsaved changes; save to share them.</span>}
                    </p>
                    <div className='flex items-center justify-between gap-2 pt-3 border-t border-slate-100'>
                        <button
                            onClick={onReset}
                            disabled={busy !== null}
                            title='Replace the link. The current link stops working.'
                            className='flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-60'
                        >
                            {busy === 'reset' && <Loader2 size={12} className='animate-spin' />}
                            Reset link
                        </button>
                        <button
                            onClick={onDisable}
                            disabled={busy !== null}
                            className='flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 transition-colors'
                        >
                            {busy === 'disable' && <Loader2 size={12} className='animate-spin' />}
                            Stop sharing
                        </button>
                    </div>
                </div>
            )}
        </Modal>
    );
}
