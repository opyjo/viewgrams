'use client';

import React, { useEffect, useRef } from 'react';
import { Compartment, EditorState } from '@codemirror/state';
import {
    EditorView,
    keymap,
    lineNumbers,
    highlightActiveLine,
    highlightActiveLineGutter,
    drawSelection,
    placeholder as cmPlaceholder,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { useTheme, type AppTheme } from '@/contexts/ThemeContext';

interface MermaidCodeMirrorProps {
    value: string;
    onChange: (value: string) => void;
    onSave?: () => void;
    onExport?: () => void;
    onNew?: () => void;
    onCursorChange?: (pos: { line: number; col: number }) => void;
    placeholder?: string;
}

function buildEditorTheme(mode: AppTheme) {
    const isDark = mode === 'dark';
    return EditorView.theme(
        {
            '&': {
                height: '100%',
                fontSize: '13px',
                backgroundColor: 'transparent',
                color: isDark ? '#f2f1ec' : '#171715',
            },
            '.cm-content': {
                fontFamily: 'var(--font-mono)',
                lineHeight: '1.68',
                padding: '14px 16px',
                caretColor: isDark ? '#2dd4bf' : '#0f766e',
            },
            '.cm-gutters': {
                backgroundColor: 'transparent',
                border: 'none',
                color: isDark ? '#5a5850' : '#aba79c',
                paddingRight: '4px',
            },
            '.cm-lineNumbers .cm-gutterElement': {
                padding: '0 10px 0 14px',
                minWidth: '38px',
                fontSize: '11.5px',
                fontFamily: 'var(--font-mono)',
            },
            '.cm-activeLine': {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(23, 23, 21, 0.03)',
            },
            '.cm-activeLineGutter': {
                backgroundColor: 'transparent',
                color: isDark ? '#d6d4cc' : '#57544c',
                fontWeight: '600',
            },
            '.cm-selectionBackground': {
                backgroundColor: isDark
                    ? 'rgba(45, 212, 191, 0.22) !important'
                    : 'rgba(15, 118, 110, 0.16) !important',
            },
            '&.cm-focused .cm-selectionBackground': {
                backgroundColor: isDark
                    ? 'rgba(45, 212, 191, 0.25) !important'
                    : 'rgba(15, 118, 110, 0.18) !important',
            },
            '.cm-cursor': {
                borderLeftColor: isDark ? '#2dd4bf' : '#0f766e',
                borderLeftWidth: '2px',
            },
            '.cm-scroller': {
                overflow: 'auto',
                fontFamily: 'var(--font-mono)',
            },
            '.cm-placeholder': {
                color: isDark ? '#66635b' : '#9c988d',
            },
        },
        { dark: isDark }
    );
}

export default function MermaidCodeMirror({
    value,
    onChange,
    onSave,
    onExport,
    onNew,
    onCursorChange,
    placeholder = 'Write Mermaid diagram syntax here...',
}: MermaidCodeMirrorProps) {
    const { theme } = useTheme();
    const containerRef = useRef<HTMLDivElement>(null);
    const viewRef = useRef<EditorView | null>(null);
    const themeCompartmentRef = useRef(new Compartment());

    const onChangeRef = useRef(onChange);
    const onSaveRef = useRef(onSave);
    const onExportRef = useRef(onExport);
    const onNewRef = useRef(onNew);
    const onCursorChangeRef = useRef(onCursorChange);

    useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
    useEffect(() => { onSaveRef.current = onSave; }, [onSave]);
    useEffect(() => { onExportRef.current = onExport; }, [onExport]);
    useEffect(() => { onNewRef.current = onNew; }, [onNew]);
    useEffect(() => { onCursorChangeRef.current = onCursorChange; }, [onCursorChange]);

    useEffect(() => {
        if (!containerRef.current) return;

        const customKeymap = keymap.of([
            {
                key: 'Mod-s',
                run: () => { onSaveRef.current?.(); return true; },
            },
            {
                key: 'Mod-e',
                run: () => { onExportRef.current?.(); return true; },
            },
            {
                key: 'Mod-n',
                run: () => { onNewRef.current?.(); return true; },
            },
        ]);

        const state = EditorState.create({
            doc: value,
            extensions: [
                customKeymap,
                keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
                history(),
                lineNumbers(),
                highlightActiveLine(),
                highlightActiveLineGutter(),
                drawSelection(),
                markdown(),
                themeCompartmentRef.current.of(buildEditorTheme(theme)),
                cmPlaceholder(placeholder),
                EditorView.updateListener.of((update) => {
                    if (update.docChanged) {
                        onChangeRef.current(update.state.doc.toString());
                    }
                    if (update.selectionSet || update.docChanged) {
                        const head = update.state.selection.main.head;
                        const lineObj = update.state.doc.lineAt(head);
                        onCursorChangeRef.current?.({
                            line: lineObj.number,
                            col: head - lineObj.from + 1,
                        });
                    }
                }),
                EditorView.lineWrapping,
            ],
        });

        const view = new EditorView({
            state,
            parent: containerRef.current,
        });

        viewRef.current = view;

        return () => {
            view.destroy();
            viewRef.current = null;
        };
        // Only initialize editor once
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Dynamically switch theme via Compartment without recreating editor
    useEffect(() => {
        const view = viewRef.current;
        if (!view) return;
        view.dispatch({
            effects: themeCompartmentRef.current.reconfigure(buildEditorTheme(theme)),
        });
    }, [theme]);

    // Sync external value changes
    useEffect(() => {
        const view = viewRef.current;
        if (!view) return;
        const currentValue = view.state.doc.toString();
        if (currentValue !== value) {
            view.dispatch({
                changes: { from: 0, to: currentValue.length, insert: value },
            });
        }
    }, [value]);

    return <div ref={containerRef} className="h-full w-full overflow-hidden custom-scrollbar" />;
}
