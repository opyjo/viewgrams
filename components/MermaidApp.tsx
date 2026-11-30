'use client';

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { useLazyQuery, useMutation } from '@apollo/client/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/ui/Header';
import CodeEditor from '@/components/editor/CodeEditor';
import PreviewPanel from '@/components/editor/PreviewPanel';
import ResizeHandle from '@/components/editor/ResizeHandle';
import ExampleSelector from '@/components/ui/ExampleSelector';
import QuickProjectCreate from '@/components/ui/QuickProjectCreate';
import AuthModal from '@/components/ui/AuthModal';
import { defaultCode } from '@/lib/examples';
import type { MermaidTheme } from '@/lib/mermaid-utils';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { useAutoSave } from '@/hooks/useAutoSave';
import { saveVersion } from '@/lib/version-history';
import { CREATE_DIAGRAM, UPDATE_DIAGRAM } from '@/graphql/mutations';
import { GET_DIAGRAM } from '@/graphql/queries';
import {
    AlertCircle,
    BookOpen,
    Code2,
    Eye,
    PanelLeftClose,
    PanelLeftOpen,
    RotateCcw,
} from 'lucide-react';
import type { Diagram, CreateDiagramInput, CreateDiagramResult, GetDiagramResult } from '@/types/diagram';

export default function MermaidApp() {
    const [code, setCode] = useState(defaultCode);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [projectId, setProjectId] = useState<string | null>(null);
    const [renderedSvg, setRenderedSvg] = useState<string | null>(null);
    const [activeDiagramId, setActiveDiagramId] = useState<string | null>(null);
    const [diagramTheme, setDiagramTheme] = useState<MermaidTheme | undefined>(undefined);
    const debouncedCode = useDebounce(code, 350);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [lastSavedCode, setLastSavedCode] = useState(defaultCode);
    const [editorWidth, setEditorWidth] = useState(44); // desktop percentage
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [mobileTab, setMobileTab] = useState<'code' | 'preview'>('code');
    const [draftBanner, setDraftBanner] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const router = useRouter();
    const searchParams = useSearchParams();
    const diagramParam = searchParams.get('diagram');

    const { session, loading: sessionLoading, authOpen, openAuth, closeAuth, setSession, signOut: handleSignOut } = useAuth();
    const { toast } = useToast();

    const [fetchDiagram] = useLazyQuery<GetDiagramResult, { id: string }>(GET_DIAGRAM, {
        fetchPolicy: 'network-only',
    });

    const [createDiagram] = useMutation<CreateDiagramResult, { input: CreateDiagramInput }>(CREATE_DIAGRAM);
    const [updateDiagram] = useMutation(UPDATE_DIAGRAM);

    const isDirty = code !== lastSavedCode;
    useUnsavedChanges(isDirty);

    const { loadDraft, clearDraft } = useAutoSave(code, title, description, projectId, activeDiagramId);

    // Load draft on mount
    useEffect(() => {
        if (diagramParam) return;
        const draft = loadDraft();
        if (draft && draft.code !== defaultCode && Date.now() - draft.timestamp < 86400000) {
            setDraftBanner(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const restoreDraft = () => {
        const draft = loadDraft(activeDiagramId);
        if (draft) {
            setCode(draft.code);
            setTitle(draft.title);
            setDescription(draft.description);
            setProjectId(draft.projectId);
        }
        setDraftBanner(false);
        toast('Draft restored', 'info');
    };

    const dismissDraft = () => {
        setDraftBanner(false);
        clearDraft(activeDiagramId);
    };

    const sanitizeFilename = (name: string) => {
        return name.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().replace(/\s+/g, '-') || 'diagram';
    };

    const handleExport = useCallback(
        (type: 'svg' | 'png') => {
            const svgElement = document.querySelector('#mermaid-preview svg') as SVGSVGElement | null;
            if (!svgElement) {
                toast('Render a valid diagram before exporting', 'error');
                return;
            }

            const filename = sanitizeFilename(title || 'diagram');

            if (type === 'svg') {
                const svgData = new XMLSerializer().serializeToString(svgElement);
                const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
                const svgUrl = URL.createObjectURL(svgBlob);
                const downloadLink = document.createElement('a');
                downloadLink.href = svgUrl;
                downloadLink.download = `${filename}.svg`;
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);
                URL.revokeObjectURL(svgUrl);
                toast(`Exported ${filename}.svg`);
            } else {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                const data = new XMLSerializer().serializeToString(svgElement);
                const img = new Image();
                const blob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });
                const url = URL.createObjectURL(blob);

                img.onload = function () {
                    const pad = 24;
                    const scale = 2;
                    const width = (img.width || 800) + pad * 2;
                    const height = (img.height || 600) + pad * 2;
                    canvas.width = width * scale;
                    canvas.height = height * scale;
                    if (ctx) {
                        ctx.scale(scale, scale);
                        ctx.fillStyle = diagramTheme === 'dark' ? '#171816' : '#ffffff';
                        ctx.fillRect(0, 0, width, height);
                        ctx.drawImage(img, pad, pad);
                    }
                    URL.revokeObjectURL(url);
                    const pngUrl = canvas.toDataURL('image/png');
                    const downloadLink = document.createElement('a');
                    downloadLink.href = pngUrl;
                    downloadLink.download = `${filename}.png`;
                    document.body.appendChild(downloadLink);
                    downloadLink.click();
                    document.body.removeChild(downloadLink);
                    toast(`Exported ${filename}.png`);
                };
                img.src = url;
            }
        },
        [title, diagramTheme, toast]
    );

    const handleCopySvg = useCallback(async () => {
        if (!renderedSvg) {
            toast('No rendered SVG to copy', 'error');
            return;
        }
        try {
            await navigator.clipboard.writeText(renderedSvg);
            toast('SVG markup copied to clipboard');
        } catch {
            toast('Unable to copy to clipboard', 'error');
        }
    }, [renderedSvg, toast]);

    const handleCopyCode = useCallback(async () => {
        if (!code.trim()) return;
        try {
            await navigator.clipboard.writeText(code);
            toast('Mermaid code copied to clipboard');
        } catch {
            toast('Unable to copy to clipboard', 'error');
        }
    }, [code, toast]);

    const handleSave = useCallback(async () => {
        setSaveError(null);

        if (!session) {
            openAuth();
            return;
        }

        if (!code.trim()) {
            setSaveError('Diagram code is empty.');
            return;
        }

        if (!renderedSvg) {
            setSaveError('Fix diagram syntax errors before saving.');
            return;
        }

        setSaving(true);

        try {
            const resolvedTitle = title.trim() || `Untitled Diagram ${new Date().toLocaleString()}`;
            const input = {
                title: resolvedTitle,
                description: description.trim() || null,
                code,
                svgPreview: renderedSvg,
                projectId: projectId || null,
            };

            let diagramId = activeDiagramId;

            if (diagramId) {
                saveVersion(diagramId, code, resolvedTitle);
                await updateDiagram({
                    variables: {
                        input: {
                            id: diagramId,
                            ...input,
                        },
                    },
                });
            } else {
                const result = await createDiagram({ variables: { input } });
                diagramId = result.data?.createDiagram?.id || null;
                setActiveDiagramId(diagramId);
                if (!title.trim()) {
                    setTitle(resolvedTitle);
                }
            }

            setLastSavedCode(code);
            clearDraft(activeDiagramId);
            toast('Diagram saved');
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to save diagram.';
            setSaveError(message);
            toast(message, 'error');
        } finally {
            setSaving(false);
        }
    }, [session, code, renderedSvg, title, description, projectId, activeDiagramId, openAuth, updateDiagram, createDiagram, clearDraft, toast]);

    const handleView = () => {
        if (typeof window !== 'undefined') {
            const resolvedTitle = title.trim() || 'Untitled Diagram';
            sessionStorage.setItem('preview:code', code);
            sessionStorage.setItem('preview:title', resolvedTitle);
            if (diagramTheme) {
                sessionStorage.setItem('preview:theme', diagramTheme);
            }
        }
        if (activeDiagramId) {
            router.push(`/preview?diagram=${activeDiagramId}`);
        } else {
            router.push('/preview');
        }
    };

    const handleNew = useCallback(() => {
        setActiveDiagramId(null);
        setTitle('');
        setDescription('');
        setProjectId(null);
        setCode(defaultCode);
        setRenderedSvg(null);
        setSaveError(null);
        setLastSavedCode(defaultCode);
        router.replace('/');
    }, [router]);

    const handleDuplicate = useCallback(() => {
        setActiveDiagramId(null);
        setTitle(title ? `${title} (copy)` : '');
        setLastSavedCode('');
        router.replace('/');
        toast('Diagram duplicated — save to store the new copy', 'info');
    }, [title, router, toast]);

    const handleSelectDiagram = useCallback(
        async (id: string) => {
            if (!session) return;
            try {
                const result = await fetchDiagram({ variables: { id } });
                const diagram: Diagram | null = result.data?.getDiagram || null;
                if (!diagram) return;
                setActiveDiagramId(diagram.id);
                setTitle(diagram.title || '');
                setDescription(diagram.description || '');
                setProjectId(diagram.projectId || null);
                setCode(diagram.code || '');
                setLastSavedCode(diagram.code || '');
            } catch (error) {
                console.error(error);
            }
        },
        [session, fetchDiagram]
    );

    useEffect(() => {
        if (!diagramParam) return;
        if (sessionLoading) return;
        if (!session) {
            openAuth();
            return;
        }
        if (diagramParam === activeDiagramId) return;
        handleSelectDiagram(diagramParam);
    }, [diagramParam, session, activeDiagramId, sessionLoading, handleSelectDiagram, openAuth]);

    const handleSignOutClick = () => {
        handleSignOut();
        handleNew();
    };

    const handleAuthSuccess = (newSession: typeof session) => {
        if (newSession) setSession(newSession);
        closeAuth();
    };

    const handleResize = useCallback((deltaX: number) => {
        if (!containerRef.current) return;
        const containerWidth = containerRef.current.getBoundingClientRect().width;
        if (containerWidth <= 0) return;
        const deltaPercent = (deltaX / containerWidth) * 100;
        setEditorWidth((prev) => Math.min(68, Math.max(26, prev + deltaPercent)));
    }, []);

    const handleResetSplit = useCallback(() => {
        setEditorWidth(44);
    }, []);

    const handleRestoreVersion = (versionCode: string) => {
        setCode(versionCode);
        toast('Snapshot restored', 'info');
    };

    const handleSelectTemplate = (templateCode: string, templateTitle?: string) => {
        setCode(templateCode);
        if (!activeDiagramId && !title.trim() && templateTitle) {
            setTitle(templateTitle);
        }
    };

    const handleInsertSnippet = (snippet: string) => {
        setCode((prev) => `${prev.trimEnd()}\n${snippet.trimStart()}`);
        toast('Snippet appended', 'info');
    };

    useKeyboardShortcuts({
        onSave: handleSave,
        onExport: () => handleExport('svg'),
        onNew: handleNew,
    });

    return (
        <div className="relative flex flex-col h-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
            <h1 className="sr-only">Viewgrams Mermaid Diagram Studio</h1>

            <Header
                title={title}
                onTitleChange={setTitle}
                isDirty={isDirty}
                onSave={handleSave}
                onExport={handleExport}
                onCopySvg={handleCopySvg}
                onCopyCode={handleCopyCode}
                onNew={handleNew}
                onView={handleView}
                onSignOut={handleSignOutClick}
                onSignIn={openAuth}
                saving={saving}
                userEmail={session?.email || null}
                status={session ? 'connected' : 'offline'}
                saveDisabled={saving}
                activePage="editor"
                onDuplicate={activeDiagramId ? handleDuplicate : undefined}
                diagramId={activeDiagramId}
                onRestoreVersion={handleRestoreVersion}
            />

            {/* Unsaved Local Draft Banner */}
            {draftBanner && (
                <div className="px-4 md:px-5 py-2 bg-[var(--warning-soft)] border-b border-[var(--warning-border)] flex items-center justify-between gap-3 text-xs shrink-0">
                    <div className="flex items-center gap-2 text-[var(--warning)] font-medium">
                        <RotateCcw size={13} className="shrink-0" />
                        <span>Unsaved draft recovered from your previous session.</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={restoreDraft}
                            className="px-2.5 py-1 rounded-md bg-[var(--ink-btn)] text-[var(--ink-btn-fg)] font-semibold hover:bg-[var(--ink-btn-hover)] transition-colors"
                        >
                            Restore
                        </button>
                        <button
                            type="button"
                            onClick={dismissDraft}
                            className="px-2 py-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                        >
                            Dismiss
                        </button>
                    </div>
                </div>
            )}

            {/* Mobile Tab Switcher */}
            <div className="md:hidden px-3 pt-2.5 pb-1 bg-[var(--bg-app)] shrink-0">
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-subtle)]">
                    <button
                        type="button"
                        onClick={() => setMobileTab('code')}
                        className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                            mobileTab === 'code'
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)]'
                        }`}
                    >
                        <Code2 size={14} />
                        <span>Source</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setMobileTab('preview')}
                        className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                            mobileTab === 'preview'
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)]'
                        }`}
                    >
                        <Eye size={14} />
                        <span>Canvas</span>
                    </button>
                </div>
            </div>

            {/* Main Studio Workspace */}
            <main className="flex flex-1 overflow-hidden p-3 md:p-3.5 gap-3">
                {/* Left Collapsible Templates & Snippets Rail (Desktop) */}
                <aside
                    aria-label="Templates and snippets"
                    className={`hidden md:flex shrink-0 transition-[width] duration-200 ease-out ${
                        sidebarCollapsed ? 'w-11' : 'w-60'
                    }`}
                >
                    {sidebarCollapsed ? (
                        <div className="w-full h-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)] flex flex-col items-center py-3 gap-2">
                            <button
                                id="sidebar-expand-btn"
                                type="button"
                                onClick={() => setSidebarCollapsed(false)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                                title="Expand templates panel"
                                aria-label="Expand templates panel"
                            >
                                <PanelLeftOpen size={16} />
                            </button>
                            <div className="w-5 h-px bg-[var(--border-subtle)]" />
                            <button
                                type="button"
                                onClick={() => setSidebarCollapsed(false)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors"
                                title="Browse templates"
                                aria-label="Browse templates"
                            >
                                <BookOpen size={15} />
                            </button>
                        </div>
                    ) : (
                        <div className="w-full h-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)] flex flex-col overflow-hidden">
                            <div className="h-11 px-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
                                <div className="flex items-center gap-2">
                                    <BookOpen size={14} className="text-[var(--accent)]" />
                                    <span className="text-xs font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                                        Starter Kit
                                    </span>
                                </div>
                                <button
                                    id="sidebar-collapse-btn"
                                    type="button"
                                    onClick={() => setSidebarCollapsed(true)}
                                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                                    title="Collapse panel"
                                    aria-label="Collapse panel"
                                >
                                    <PanelLeftClose size={15} />
                                </button>
                            </div>

                            {session && (
                                <div className="p-3 border-b border-[var(--border-subtle)] shrink-0">
                                    <QuickProjectCreate />
                                </div>
                            )}

                            <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
                                <ExampleSelector
                                    onSelect={handleSelectTemplate}
                                    onInsertSnippet={handleInsertSnippet}
                                />
                            </div>

                            {saveError && (
                                <div className="p-3 border-t border-[var(--border-subtle)] shrink-0">
                                    <div className="flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-2.5 py-2 text-[11px] text-[var(--danger)]">
                                        <AlertCircle size={13} className="shrink-0 mt-0.5" />
                                        <span>{saveError}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </aside>

                {/* Split Editor + Interactive Preview Canvas */}
                <div
                    ref={containerRef}
                    className="flex-1 flex overflow-hidden min-w-0"
                    style={{ '--editor-w': `${editorWidth}%` } as React.CSSProperties}
                >
                    {/* Source Code Pane */}
                    <div
                        className={`overflow-hidden min-w-0 ${
                            mobileTab === 'code' ? 'flex flex-1' : 'hidden'
                        } md:flex md:flex-none md:w-[var(--editor-w)]`}
                    >
                        <CodeEditor
                            value={code}
                            onChange={setCode}
                            title={title}
                            description={description}
                            projectId={projectId}
                            onTitleChange={setTitle}
                            onDescriptionChange={setDescription}
                            onProjectIdChange={setProjectId}
                            onSave={handleSave}
                            onExport={() => handleExport('svg')}
                            onNew={handleNew}
                            canPickProject={Boolean(session)}
                            isDirty={isDirty}
                            className="w-full"
                        />
                    </div>

                    {/* Draggable Split Handle (Desktop) */}
                    <div className="hidden md:flex">
                        <ResizeHandle onResize={handleResize} onReset={handleResetSplit} />
                    </div>

                    {/* Live Preview Canvas */}
                    <div
                        className={`overflow-hidden min-w-0 ${
                            mobileTab === 'preview' ? 'flex flex-1' : 'hidden'
                        } md:flex md:flex-1`}
                    >
                        <PreviewPanel
                            code={debouncedCode}
                            className="flex-1"
                            onRendered={setRenderedSvg}
                            onView={handleView}
                            diagramTheme={diagramTheme}
                            onDiagramThemeChange={setDiagramTheme}
                        />
                    </div>
                </div>
            </main>

            <AuthModal open={authOpen} onClose={closeAuth} onAuthSuccess={handleAuthSuccess} />
        </div>
    );
}
