'use client';

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from 'react';

export type AppTheme = 'light' | 'dark';

interface ThemeContextValue {
    theme: AppTheme;
    setTheme: (theme: AppTheme) => void;
    toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
    theme: 'light',
    setTheme: () => {},
    toggleTheme: () => {},
});

const STORAGE_KEY = 'viewgrams:theme';
const listeners = new Set<() => void>();

function readStoredTheme(): AppTheme {
    if (typeof window === 'undefined') return 'light';
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored === 'dark' ? 'dark' : 'light';
    } catch {
        return 'light';
    }
}

function writeStoredTheme(next: AppTheme) {
    try {
        localStorage.setItem(STORAGE_KEY, next);
    } catch {
        // ignore storage errors
    }
    listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void) {
    listeners.add(callback);
    const onStorage = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY) callback();
    };
    window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(callback);
        window.removeEventListener('storage', onStorage);
    };
}

export function useTheme() {
    return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const theme = useSyncExternalStore<AppTheme>(subscribe, readStoredTheme, () => 'light');

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);

    const setTheme = useCallback((next: AppTheme) => {
        writeStoredTheme(next);
    }, []);

    const toggleTheme = useCallback(() => {
        writeStoredTheme(readStoredTheme() === 'light' ? 'dark' : 'light');
    }, []);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}
