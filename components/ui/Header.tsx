'use client';

import React from 'react';
import Link from 'next/link';
import {
    Copy,
    Loader2,
    LogIn,
    LogOut,
    Maximize2,
    Moon,
    Plus,
    Save,
    Sun,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';
import ExportDropdown from './ExportDropdown';
import VersionHistory from '@/components/editor/VersionHistory';

interface HeaderProps {
    title?: string;
    onTitleChange?: (value: string) => void;
    isDirty?: boolean;
    onSave?: () => void;
    onExport?: (type: 'svg' | 'png') => void;
    onCopySvg?: () => void;
    onCopyCode?: () => void;
    onView?: () => void;
    onNew?: () => void;
    onSignOut?: () => void;
    onSignIn?: () => void;
    onDuplicate?: () => void;
    diagramId?: string | null;
    onRestoreVersion?: (code: string) => void;
    status?: 'connected' | 'offline';
    saving?: boolean;
    userEmail?: string | null;
    saveDisabled?: boolean;
    activePage?: 'editor' | 'diagrams';
    showEditorActions?: boolean;
    className?: string;
}

function BrandMark() {
    return (
        <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
            aria-hidden="true"
        >
            <rect width="28" height="28" rx="8" fill="var(--ink-btn)" />
            <rect x="6.5" y="7" width="6.5" height="6.5" rx="1.8" stroke="var(--ink-btn-fg)" strokeWidth="1.7" />
            <rect x="15" y="14.5" width="6.5" height="6.5" rx="1.8" fill="var(--accent)" />
            <path
                d="M13 10.25H16.5C17.6 10.25 18.25 10.9 18.25 12V14.5"
                stroke="var(--ink-btn-fg)"
                strokeWidth="1.7"
                strokeLinecap="round"
            />
            <circle cx="9.75" cy="18.25" r="2" stroke="var(--ink-btn-fg)" strokeWidth="1.5" />
            <path d="M9.75 13.5V16.25" stroke="var(--ink-btn-fg)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    );
}

export default function Header({
    title,
    onTitleChange,
    isDirty = false,
    onSave,
    onExport,
    onCopySvg,
    onCopyCode,
    onView,
    onNew,
    onSignOut,
    onSignIn,
    onDuplicate,
    diagramId,
    onRestoreVersion,
    status = 'offline',
    saving,
    userEmail,
    saveDisabled,
    activePage = 'editor',
    showEditorActions = true,
    className,
}: HeaderProps) {
    const { theme, toggleTheme } = useTheme();
    const showActions = showEditorActions && (onNew || onExport || onSave);

    return (
        <header
            className={cn(
                'h-14 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 md:px-5 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30',
                className
            )}
        >
            {/* Left: Brand + Navigation + Optional Inline Document Title */}
            <div className="flex items-center gap-2.5 md:gap-3 min-w-0 flex-1">
                <Link
                    href="/"
                    className="flex items-center gap-2.5 shrink-0 group"
                    aria-label="Viewgrams home"
                >
                    <BrandMark />
                    <span className="hidden sm:inline text-[15px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                        Viewgrams
                    </span>
                </Link>

                <div className="h-5 w-px bg-[var(--border-default)] mx-0.5 hidden sm:block" />

                <nav
                    aria-label="Primary navigation"
                    className="flex items-center p-0.5 rounded-lg bg-[var(--bg-subtle)] shrink-0"
                >
                    <Link
                        id="nav-studio"
                        href="/"
                        className={cn(
                            'px-2.5 py-1 rounded-md text-xs font-semibold transition-all',
                            activePage === 'editor'
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                    >
                        Studio
                    </Link>
                    <Link
                        id="nav-library"
                        href="/diagrams"
                        className={cn(
                            'px-2.5 py-1 rounded-md text-xs font-semibold transition-all',
                            activePage === 'diagrams'
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                    >
                        Library
                    </Link>
                </nav>

                {/* Inline editable diagram title in Studio */}
                {onTitleChange && (
                    <div className="hidden xl:flex items-center gap-2 min-w-0 max-w-xs ml-1 pl-3 border-l border-[var(--border-default)]">
                        <input
                            id="header-title-input"
                            type="text"
                            value={title ?? ''}
                            onChange={(e) => onTitleChange(e.target.value)}
                            placeholder="Untitled diagram"
                            aria-label="Diagram title"
                            className="w-full min-w-[140px] bg-transparent text-xs font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] px-2 py-1 rounded-md hover:bg-[var(--bg-hover)] focus:bg-[var(--bg-inset)] transition-colors truncate"
                        />
                        {isDirty && (
                            <span
                                className="w-1.5 h-1.5 rounded-full bg-[var(--warning)] shrink-0"
                                title="Unsaved changes"
                                aria-label="Unsaved changes"
                            />
                        )}
                    </div>
                )}
            </div>

            {/* Right: Actions + Sync indicator + Theme + Auth */}
            <div className="flex items-center gap-1.5 shrink-0">
                {showActions && (
                    <>
                        {onNew && (
                            <button
                                id="header-new-btn"
                                type="button"
                                onClick={onNew}
                                className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs font-medium"
                                title="New diagram (Ctrl/Cmd+N)"
                            >
                                <Plus size={15} />
                                <span className="hidden md:inline">New</span>
                            </button>
                        )}
                        {onDuplicate && (
                            <button
                                id="header-duplicate-btn"
                                type="button"
                                onClick={onDuplicate}
                                className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs font-medium"
                                title="Duplicate diagram"
                            >
                                <Copy size={14} />
                                <span className="hidden xl:inline">Duplicate</span>
                            </button>
                        )}
                        {onRestoreVersion && diagramId && (
                            <VersionHistory diagramId={diagramId} onRestore={onRestoreVersion} />
                        )}
                        {onView && (
                            <button
                                id="header-focus-btn"
                                type="button"
                                onClick={onView}
                                className="hidden sm:flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs font-medium"
                                title="Open presentation focus view"
                            >
                                <Maximize2 size={14} />
                                <span className="hidden lg:inline">Focus</span>
                            </button>
                        )}
                        {onExport && (
                            <ExportDropdown
                                onExport={onExport}
                                onCopySvg={onCopySvg}
                                onCopyCode={onCopyCode}
                            />
                        )}
                        {onSave && (
                            <button
                                id="header-save-btn"
                                type="button"
                                onClick={onSave}
                                disabled={saveDisabled}
                                className={cn(
                                    'flex items-center gap-1.5 h-8 px-3 rounded-lg transition-all text-xs font-semibold shadow-[var(--shadow-xs)]',
                                    saveDisabled
                                        ? 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                                        : 'bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)]'
                                )}
                                title="Save diagram (Ctrl/Cmd+S)"
                            >
                                {saving ? (
                                    <Loader2 size={14} className="animate-spin" />
                                ) : (
                                    <Save size={14} />
                                )}
                                <span className="hidden sm:inline">{saving ? 'Saving' : 'Save'}</span>
                            </button>
                        )}

                        <div className="hidden md:block h-5 w-px bg-[var(--border-default)] mx-1" />
                    </>
                )}

                {/* Sync status pill */}
                <div
                    className="hidden xl:flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)]"
                    title={status === 'connected' ? 'Synced with cloud workspace' : 'Local browser draft mode'}
                >
                    <span
                        className={`h-1.5 w-1.5 rounded-full ${
                            status === 'connected' ? 'bg-[var(--success)]' : 'bg-[var(--text-muted)]'
                        }`}
                    />
                    <span>{status === 'connected' ? 'Cloud' : 'Local'}</span>
                </div>

                {/* Theme toggle */}
                <button
                    id="header-theme-toggle"
                    type="button"
                    onClick={toggleTheme}
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                    title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                    aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                >
                    {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
                </button>

                {/* Auth button */}
                {userEmail ? (
                    <button
                        id="header-signout-btn"
                        type="button"
                        onClick={onSignOut}
                        className="flex items-center gap-2 h-8 pl-2 pr-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-primary)] transition-colors"
                        title={`Signed in as ${userEmail}. Click to sign out.`}
                    >
                        <span className="w-5 h-5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] font-bold text-[10px] flex items-center justify-center uppercase">
                            {userEmail.charAt(0)}
                        </span>
                        <span className="hidden md:inline max-w-[110px] truncate font-medium">
                            {userEmail.split('@')[0]}
                        </span>
                        <LogOut size={13} className="text-[var(--text-muted)]" />
                    </button>
                ) : (
                    onSignIn && (
                        <button
                            id="header-signin-btn"
                            type="button"
                            onClick={onSignIn}
                            className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-xs font-medium text-[var(--text-primary)] transition-colors"
                        >
                            <LogIn size={13} className="text-[var(--text-secondary)]" />
                            <span>Sign in</span>
                        </button>
                    )
                )}
            </div>
        </header>
    );
}
