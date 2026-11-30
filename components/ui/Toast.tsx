'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastContextValue {
    toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({
    toast: () => {},
});

export function useToast() {
    return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const addToast = useCallback((message: string, type: ToastType = 'success') => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setToasts((prev) => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 3200);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const icons: Record<ToastType, React.ReactNode> = {
        success: <CheckCircle2 size={16} className="text-[var(--success)] shrink-0" />,
        error: <AlertCircle size={16} className="text-[var(--danger)] shrink-0" />,
        info: <Info size={16} className="text-[var(--accent)] shrink-0" />,
    };

    return (
        <ToastContext.Provider value={{ toast: addToast }}>
            {children}
            <div
                aria-live="polite"
                className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none"
            >
                <AnimatePresence>
                    {toasts.map((t) => (
                        <motion.div
                            key={t.id}
                            initial={{ opacity: 0, y: 14, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -8, scale: 0.96 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 shadow-[var(--shadow-lg)] min-w-[260px] max-w-[360px]"
                        >
                            {icons[t.type]}
                            <span className="flex-1 text-[13px] font-medium text-[var(--text-primary)] leading-snug">
                                {t.message}
                            </span>
                            <button
                                type="button"
                                onClick={() => removeToast(t.id)}
                                className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                                aria-label="Dismiss notification"
                            >
                                <X size={13} />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}
