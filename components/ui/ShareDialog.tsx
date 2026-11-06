'use client';

import React, { useEffect, useState } from 'react';
import { useLazyQuery, useMutation } from '@apollo/client/react';
import { Check, Copy, Globe, Loader2, Lock } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { GET_DIAGRAM_VISIBILITY } from '@/graphql/queries';
import { SET_DIAGRAM_VISIBILITY } from '@/graphql/mutations';
import { isSharingConfigured, shareUrlFor } from '@/lib/public-diagrams';
import { cn } from '@/lib/utils';
import type { GetDiagramVisibilityResult, SetDiagramVisibilityResult } from '@/types/diagram';

interface ShareDialogProps {
    open: boolean;
    onClose: () => void;
    diagramId: string;
    hasUnsavedChanges?: boolean;
}

export default function ShareDialog({ open, onClose, diagramId, hasUnsavedChanges }: ShareDialogProps) {
    return (
        <Modal open={open} onClose={onClose} title='Share diagram'>
            {/* Mounted only while open, so each opening starts fresh. */}
            {open && <ShareSettings diagramId={diagramId} hasUnsavedChanges={hasUnsavedChanges} />}
        </Modal>
    );
}

function ShareSettings({ diagramId, hasUnsavedChanges }: Pick<ShareDialogProps, 'diagramId' | 'hasUnsavedChanges'>) {
    const { toast } = useToast();
    const [isPublic, setIsPublic] = useState<boolean | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const configured = isSharingConfigured();

    const [fetchVisibility, { loading }] = useLazyQuery<GetDiagramVisibilityResult, { id: string }>(GET_DIAGRAM_VISIBILITY, {
        fetchPolicy: 'network-only',
    });
    const [setVisibility, { loading: saving }] = useMutation<SetDiagramVisibilityResult, { id: string; isPublic: boolean }>(
        SET_DIAGRAM_VISIBILITY,
    );

    useEffect(() => {
        if (!configured) return;
        fetchVisibility({ variables: { id: diagramId } })
            .then((result) => setIsPublic(Boolean(result.data?.getDiagram?.isPublic)))
            .catch(() => setLoadError('Sharing settings could not be loaded. The backend may need the latest Terraform changes.'));
    }, [configured, diagramId, fetchVisibility]);

    const link = shareUrlFor(diagramId);

    const toggle = async () => {
        const next = !isPublic;
        try {
            const result = await setVisibility({ variables: { id: diagramId, isPublic: next } });
            setIsPublic(Boolean(result.data?.setDiagramVisibility?.isPublic));
            toast(next ? 'Anyone with the link can now view this diagram' : 'Link sharing turned off');
        } catch (error) {
            toast(error instanceof Error ? error.message : 'Could not update sharing.', 'error');
        }
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            toast('Could not copy the link. Select it and copy it manually.', 'error');
        }
    };

    return (
        <>
            {!configured ? (
                <p className='text-sm text-slate-600'>
                    Sharing isn&apos;t set up for this site yet. Set <code className='text-xs bg-slate-100 px-1 rounded'>NEXT_PUBLIC_APPSYNC_API_KEY</code> to
                    the <code className='text-xs bg-slate-100 px-1 rounded'>appsync_public_api_key</code> Terraform output and redeploy.
                </p>
            ) : loadError ? (
                <p className='text-sm text-red-600'>{loadError}</p>
            ) : (
                <div className='space-y-4'>
                    <button
                        onClick={toggle}
                        disabled={loading || saving || isPublic === null}
                        className='w-full flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50 disabled:opacity-60 transition-colors'
                        role='switch'
                        aria-checked={Boolean(isPublic)}
                    >
                        <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg', isPublic ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500')}>
                            {loading || isPublic === null ? <Loader2 size={16} className='animate-spin' /> : isPublic ? <Globe size={16} /> : <Lock size={16} />}
                        </span>
                        <span className='flex-1'>
                            <span className='block text-sm font-semibold text-slate-800'>
                                {isPublic ? 'Anyone with the link can view' : 'Only you can view'}
                            </span>
                            <span className='block text-xs text-slate-500'>
                                {isPublic ? 'Viewers can see and export it, but not edit it.' : 'Turn on to get a read-only link.'}
                            </span>
                        </span>
                        <span className={cn('relative h-5 w-9 rounded-full transition-colors', isPublic ? 'bg-emerald-500' : 'bg-slate-300')}>
                            <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', isPublic ? 'left-[18px]' : 'left-0.5')} />
                        </span>
                    </button>

                    {isPublic && (
                        <div className='flex items-center gap-2'>
                            <input
                                readOnly
                                value={link}
                                onFocus={(event) => event.currentTarget.select()}
                                className='flex-1 min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700'
                                aria-label='Share link'
                            />
                            <button
                                onClick={copyLink}
                                className='flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800'
                            >
                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    )}

                    {isPublic && hasUnsavedChanges && (
                        <p className='text-xs text-amber-600'>You have unsaved changes. Save to update what viewers see.</p>
                    )}
                </div>
            )}
        </>
    );
}
