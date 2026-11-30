'use client';

import React, { useState } from 'react';
import Modal from './Modal';
import { confirmSignUp, signIn, signUp, type AuthSession } from '@/lib/auth';
import { Loader2, Mail, Lock, KeyRound, AlertCircle } from 'lucide-react';

export type AuthMode = 'signIn' | 'signUp' | 'confirm';

interface AuthModalProps {
    open: boolean;
    onClose: () => void;
    onAuthSuccess: (session: AuthSession) => void;
    initialMode?: AuthMode;
}

export default function AuthModal({ open, onClose, onAuthSuccess, initialMode = 'signIn' }: AuthModalProps) {
    const [mode, setMode] = useState<AuthMode>(initialMode);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmCode, setConfirmCode] = useState('');

    const resetForm = () => {
        setPassword('');
        setConfirmCode('');
        setError(null);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const handleModeSwitch = (newMode: AuthMode) => {
        resetForm();
        setMode(newMode);
    };

    const handleSignIn = async (event: React.FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const session = await signIn(email, password);
            resetForm();
            onAuthSuccess(session);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unable to sign in.';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const handleSignUp = async (event: React.FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError(null);

        try {
            await signUp(email, password);
            setMode('confirm');
            setPassword('');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unable to sign up.';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const handleConfirm = async (event: React.FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError(null);

        try {
            await confirmSignUp(email, confirmCode);
            setMode('signIn');
            setConfirmCode('');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unable to confirm sign up.';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const getHeaderCopy = () => {
        switch (mode) {
            case 'signIn':
                return {
                    title: 'Welcome back',
                    subtitle: 'Sign in to sync diagrams and projects to the cloud.',
                };
            case 'signUp':
                return {
                    title: 'Create your studio account',
                    subtitle: 'Organize diagrams into projects and access them anywhere.',
                };
            case 'confirm':
                return {
                    title: 'Verify your email',
                    subtitle: `Enter the verification code sent to ${email || 'your email'}.`,
                };
        }
    };

    const { title, subtitle } = getHeaderCopy();

    return (
        <Modal open={open} onClose={handleClose} title={title} subtitle={subtitle}>
            {mode !== 'confirm' && (
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-subtle)] mb-5">
                    <button
                        type="button"
                        onClick={() => handleModeSwitch('signIn')}
                        className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            mode === 'signIn'
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        Sign in
                    </button>
                    <button
                        type="button"
                        onClick={() => handleModeSwitch('signUp')}
                        className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            mode === 'signUp'
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        Create account
                    </button>
                </div>
            )}

            {error && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2.5 text-xs text-[var(--danger)]">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {mode !== 'confirm' && (
                <form onSubmit={mode === 'signIn' ? handleSignIn : handleSignUp} className="space-y-4">
                    <div>
                        <label
                            htmlFor="auth-email"
                            className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] mb-1.5"
                        >
                            Email
                        </label>
                        <div className="relative">
                            <Mail
                                size={15}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                            />
                            <input
                                id="auth-email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-inset)] pl-9 pr-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] transition-colors"
                                placeholder="name@company.com"
                            />
                        </div>
                    </div>
                    <div>
                        <label
                            htmlFor="auth-password"
                            className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] mb-1.5"
                        >
                            Password
                        </label>
                        <div className="relative">
                            <Lock
                                size={15}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                            />
                            <input
                                id="auth-password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-inset)] pl-9 pr-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] transition-colors"
                                placeholder="Enter password"
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)] py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
                    >
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        {loading ? 'Working...' : mode === 'signIn' ? 'Sign in' : 'Create account'}
                    </button>
                </form>
            )}

            {mode === 'confirm' && (
                <form onSubmit={handleConfirm} className="space-y-4">
                    <div>
                        <label
                            htmlFor="auth-confirm-code"
                            className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] mb-1.5"
                        >
                            Verification code
                        </label>
                        <div className="relative">
                            <KeyRound
                                size={15}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                            />
                            <input
                                id="auth-confirm-code"
                                type="text"
                                required
                                value={confirmCode}
                                onChange={(e) => setConfirmCode(e.target.value)}
                                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-inset)] pl-9 pr-3 py-2.5 text-sm font-mono tracking-widest text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] transition-colors"
                                placeholder="123456"
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-[var(--ink-btn)] hover:bg-[var(--ink-btn-hover)] text-[var(--ink-btn-fg)] py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
                    >
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        {loading ? 'Confirming...' : 'Confirm email'}
                    </button>
                    <button
                        type="button"
                        onClick={() => handleModeSwitch('signIn')}
                        className="w-full text-center text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                    >
                        Back to sign in
                    </button>
                </form>
            )}
        </Modal>
    );
}
