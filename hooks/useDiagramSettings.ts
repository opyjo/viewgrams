'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { DEFAULT_DIAGRAM_SETTINGS, parseDiagramSettings, type DiagramSettings } from '@/lib/diagram-settings';

const STORAGE_KEY = 'viewgrams:diagram-settings';

// A tiny store over localStorage so every component (and other open tabs) sees the same choice.
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedSettings: DiagramSettings = DEFAULT_DIAGRAM_SETTINGS;
// Used when storage is unavailable (private mode, blocked site data).
let memorySettings: DiagramSettings | null = null;

function getSnapshot(): DiagramSettings {
    if (memorySettings) return memorySettings;
    let raw: string | null = null;
    try {
        raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
        return cachedSettings;
    }
    if (raw !== cachedRaw) {
        cachedRaw = raw;
        try {
            cachedSettings = raw ? parseDiagramSettings(JSON.parse(raw)) : DEFAULT_DIAGRAM_SETTINGS;
        } catch {
            cachedSettings = DEFAULT_DIAGRAM_SETTINGS;
        }
    }
    return cachedSettings;
}

const getServerSnapshot = () => DEFAULT_DIAGRAM_SETTINGS;

function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY) listener();
    };
    window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
    };
}

/** Theme, style and background choices, remembered in this browser. */
export function useDiagramSettings() {
    const settings = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    const updateSettings = useCallback((patch: Partial<DiagramSettings>) => {
        const next = { ...getSnapshot(), ...patch };
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            memorySettings = null;
        } catch {
            memorySettings = next;
        }
        listeners.forEach((listener) => listener());
    }, []);

    return { settings, updateSettings };
}
