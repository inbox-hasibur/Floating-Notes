'use client';

import { useEffect, useState } from 'react';
import { getProviders, signIn, signOut, useSession } from 'next-auth/react';
import { useNoteStore } from '@/store/useNoteStore';
import { assessKeywordStrength, generateKeywordSuggestion } from '@/lib/keyword';
import {
  connectAccountWorkspace,
  connectKeywordWorkspace,
  disconnectToLocalWorkspace,
} from '@/lib/workspaceActions';
import {
  KeyRound,
  Mail,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  ArrowRight,
  LogOut,
  Loader2,
  User,
  Laptop,
} from 'lucide-react';

type AuthTab = 'keyword' | 'email' | 'google';

function formatOAuthError(code: string | null): string {
  if (!code) return '';
  switch (code) {
    case 'OAuthAccountNotLinked':
      return 'This email is already registered with Email/Password. Please sign in using the Email tab.';
    case 'OAuthSignin':
    case 'OAuthCallback':
      return 'Google sign-in failed. Verify GOOGLE_ID, GOOGLE_SECRET, NEXTAUTH_URL, and Google Cloud Authorized Redirect URI.';
    case 'Configuration':
      return 'Server authentication configuration is incomplete (check NEXTAUTH_SECRET / GOOGLE_ID / GOOGLE_SECRET).';
    case 'AccessDenied':
      return 'Google sign-in access was denied or cancelled.';
    default:
      return `Authentication failed (${code}).`;
  }
}

function WorkspaceModalInner() {
  const {
    setWorkspaceModalOpen,
    workspaceMode,
    activeKeyword,
    notes,
  } = useNoteStore();
  const { data: session, status } = useSession();

  const [initialOAuthErr] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('error')
      : null
  );

  const [tab, setTab] = useState<AuthTab>(() => {
    if (initialOAuthErr) return 'google';
    return workspaceMode === 'account' ? 'email' : 'keyword';
  });
  const [keywordInput, setKeywordInput] = useState(() =>
    workspaceMode === 'keyword' ? activeKeyword : ''
  );
  const [mergeLocal, setMergeLocal] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(() => formatOAuthError(initialOAuthErr));

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleAvailable, setGoogleAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    if (initialOAuthErr && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('error');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  }, [initialOAuthErr]);

  useEffect(() => {
    let active = true;
    void getProviders()
      .then((providers) => {
        if (active) setGoogleAvailable(Boolean(providers?.google));
      })
      .catch(() => {
        if (active) setGoogleAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const hasLocalNotesToMerge = workspaceMode === 'local' && notes.length > 0;
  const strength = assessKeywordStrength(keywordInput);

  const handleKeywordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await connectKeywordWorkspace(keywordInput, hasLocalNotesToMerge && mergeLocal);
    setBusy(false);

    if (!res.ok) {
      setError(res.error || 'Could not open keyword workspace.');
      return;
    }
    setWorkspaceModalOpen(false);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (isRegister) {
        const regRes = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });
        const regData = await regRes.json();
        if (!regRes.ok) {
          setError(regData.error || 'Registration failed.');
          setBusy(false);
          return;
        }
      }

      const signInRes = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (!signInRes || signInRes.error) {
        const errMsg =
          signInRes?.error && signInRes.error !== 'CredentialsSignin'
            ? signInRes.error
            : 'Invalid email or password.';
        setError(errMsg);
        setBusy(false);
        return;
      }

      const syncRes = await connectAccountWorkspace(hasLocalNotesToMerge && mergeLocal);
      setBusy(false);
      if (!syncRes.ok) {
        setError(syncRes.error || 'Signed in, but failed to load cloud notes.');
        return;
      }

      setEmail('');
      setPassword('');
      setName('');
      setWorkspaceModalOpen(false);
    } catch {
      setError('Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  const handleGoogleSignIn = () => {
    if (hasLocalNotesToMerge && mergeLocal && typeof window !== 'undefined') {
      sessionStorage.setItem('floatnote_merge_after_oauth', '1');
    }
    void signIn('google');
  };

  const handleDisconnect = async () => {
    setBusy(true);
    if (status === 'authenticated') {
      await signOut({ redirect: false });
    }
    await disconnectToLocalWorkspace(true);
    setBusy(false);
    setWorkspaceModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0, 0, 0, 0.55)', backdropFilter: 'blur(4px)' }}
      onClick={() => setWorkspaceModalOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 px-5 py-4 border-b shrink-0"
          style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div>
            <h2 className="text-base font-semibold tracking-tight">Access & Sync Notes</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Enter a passwordless Keyword for everyday notes, or sign in for private sync.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWorkspaceModalOpen(false)}
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer transition-colors"
            style={{
              color: 'var(--text-muted)',
              background: 'var(--bg-alt)',
              border: '1px solid var(--border)',
            }}
            aria-label="Close modal"
          >
            <X size={15} />
          </button>
        </div>

        <div className="overflow-y-auto">
          {(workspaceMode !== 'local' || status === 'authenticated') && (
            <div
              className="mx-5 mt-4 px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs"
              style={{
                background: 'var(--bg-alt)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <div className="min-w-0">
                <span className="font-medium block truncate">
                  {status === 'authenticated'
                    ? `Private Account: ${session?.user?.name || session?.user?.email}`
                    : `Keyword Space: "${activeKeyword}"`}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {status === 'authenticated'
                    ? 'Protected private MongoDB workspace'
                    : 'Passwordless shared-by-keyword cloud space'}
                </span>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer shrink-0 hover:opacity-85"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text)',
                }}
              >
                <LogOut size={12} />
                {status === 'authenticated' ? 'Sign Out' : 'Exit Space'}
              </button>
            </div>
          )}

          {/* 3 Clean Monochromatic Segmented Access Tabs */}
          <div className="px-5 pt-4">
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-xl"
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
              }}
            >
              {[
                { id: 'keyword' as const, label: 'Keyword', sub: 'No Password', icon: <KeyRound size={14} /> },
                { id: 'email' as const, label: 'Email', sub: 'Private', icon: <Mail size={14} /> },
                { id: 'google' as const, label: 'Google', sub: 'Private', icon: <ShieldCheck size={14} /> },
              ].map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setError('');
                    }}
                    className="flex flex-col items-center justify-center py-2 px-2 rounded-lg text-xs font-medium transition-all cursor-pointer"
                    style={
                      active
                        ? {
                            background: 'var(--text)',
                            color: 'var(--bg)',
                            boxShadow: '0 2px 6px var(--popup-shadow)',
                          }
                        : {
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    <span className="flex items-center gap-1.5 font-semibold">
                      {item.icon}
                      {item.label}
                    </span>
                    <span
                      className="text-[10px]"
                      style={{ opacity: active ? 0.85 : 0.7 }}
                    >
                      {item.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5 space-y-4">
            {hasLocalNotesToMerge && (
              <label
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs cursor-pointer"
                style={{
                  background: 'var(--bg-alt)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              >
                <input
                  type="checkbox"
                  checked={mergeLocal}
                  onChange={(e) => setMergeLocal(e.target.checked)}
                  style={{ accentColor: 'var(--text)' }}
                />
                <span>
                  Bring my <strong>{notes.length}</strong> temporary note
                  {notes.length !== 1 ? 's' : ''} into this workspace
                </span>
              </label>
            )}

            {tab === 'keyword' && (
              <form onSubmit={handleKeywordSubmit} className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium" htmlFor="keyword-space-input">
                      Enter Keyword & Press Enter
                    </label>
                    <button
                      type="button"
                      onClick={() => setKeywordInput(generateKeywordSuggestion())}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer hover:opacity-85 transition-opacity"
                      style={{
                        background: 'var(--bg-alt)',
                        border: '1px solid var(--border)',
                        color: 'var(--text)',
                      }}
                    >
                      <Sparkles size={11} />
                      Suggest unique keyword
                    </button>
                  </div>

                  <div
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                    style={{
                      background: 'var(--bg)',
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    <KeyRound size={15} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
                    <input
                      id="keyword-space-input"
                      type="text"
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      placeholder="e.g. cedar-pocket-48"
                      autoFocus
                      required
                      minLength={3}
                      maxLength={64}
                      className="flex-1 bg-transparent text-sm outline-none"
                      style={{ color: 'var(--text)' }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px]">
                    <span style={{ color: 'var(--text-muted)' }}>{strength.hint}</span>
                    <span
                      className="px-2 py-0.5 rounded-md font-semibold uppercase text-[10px] shrink-0 tracking-wide"
                      style={{
                        color: strength.level === 'strong' ? 'var(--text)' : 'var(--text-muted)',
                        background: 'var(--bg-alt)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      {strength.level}
                    </span>
                  </div>
                </div>

                <div
                  className="flex items-start gap-2.5 p-3 rounded-xl text-xs leading-relaxed"
                  style={{
                    background: 'var(--bg-alt)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <ShieldAlert size={16} style={{ color: 'var(--text)' }} className="shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold mb-0.5" style={{ color: 'var(--text)' }}>
                      For everyday notes only (No Password)
                    </strong>
                    <span style={{ color: 'var(--text-muted)' }}>
                      Anyone who enters the same keyword can view and edit these notes. Use{' '}
                      <button
                        type="button"
                        onClick={() => setTab('email')}
                        className="underline font-medium cursor-pointer"
                        style={{ color: 'var(--text)' }}
                      >
                        Email
                      </button>{' '}
                      or{' '}
                      <button
                        type="button"
                        onClick={() => setTab('google')}
                        className="underline font-medium cursor-pointer"
                        style={{ color: 'var(--text)' }}
                      >
                        Google
                      </button>{' '}
                      for sensitive notes.
                    </span>
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  style={{ background: 'var(--text)', color: 'var(--bg)' }}
                >
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />}
                  Open Keyword Space
                </button>
              </form>
            )}

            {tab === 'email' && (
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(false);
                      setError('');
                    }}
                    className="px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors"
                    style={
                      !isRegister
                        ? {
                            background: 'var(--bg-alt)',
                            color: 'var(--text)',
                            border: '1px solid var(--border-strong)',
                          }
                        : { color: 'var(--text-muted)', border: '1px solid transparent' }
                    }
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(true);
                      setError('');
                    }}
                    className="px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors"
                    style={
                      isRegister
                        ? {
                            background: 'var(--bg-alt)',
                            color: 'var(--text)',
                            border: '1px solid var(--border-strong)',
                          }
                        : { color: 'var(--text-muted)', border: '1px solid transparent' }
                    }
                  >
                    Create Account
                  </button>
                </div>

                {isRegister && (
                  <div
                    className="flex items-center gap-2 px-3 py-2 rounded-xl"
                    style={{ background: 'var(--bg)', border: '1px solid var(--border-strong)' }}
                  >
                    <User size={14} style={{ color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      placeholder="Full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="flex-1 bg-transparent text-sm outline-none"
                    />
                  </div>
                )}

                <div
                  className="flex items-center gap-2 px-3 py-2 rounded-xl"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border-strong)' }}
                >
                  <Mail size={14} style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>

                <div
                  className="flex items-center gap-2 px-3 py-2 rounded-xl"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border-strong)' }}
                >
                  <Lock size={14} style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    placeholder="Password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  style={{ background: 'var(--text)', color: 'var(--bg)' }}
                >
                  {busy && <Loader2 size={15} className="animate-spin" />}
                  {isRegister ? 'Register & Sync Notes' : 'Sign In with Email'}
                </button>
              </form>
            )}

            {tab === 'google' && (
              <div className="space-y-3.5 text-center py-2">
                <div
                  className="p-3 rounded-xl text-xs text-left leading-relaxed"
                  style={{
                    background: 'var(--bg-alt)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <strong className="block mb-0.5" style={{ color: 'var(--text)' }}>
                    Private Google Sync
                  </strong>
                  Your notes stay locked to your Google account across desktop and mobile devices. Recommended for private or sensitive notes.
                </div>

                {error && (
                  <p className="text-xs font-medium text-left" style={{ color: 'var(--danger)' }}>
                    {error}
                  </p>
                )}

                {googleAvailable === false ? (
                  <p
                    className="text-xs px-3 py-2 rounded-xl"
                    style={{
                      background: 'var(--bg-alt)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Google OAuth is not configured on this server yet (set <code>GOOGLE_ID</code> and <code>GOOGLE_SECRET</code> in environment variables).
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={googleAvailable === null}
                    className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                    style={{
                      background: 'var(--bg-alt)',
                      border: '1px solid var(--border-strong)',
                      color: 'var(--text)',
                    }}
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    Continue with Google
                  </button>
                )}
              </div>
            )}

            <div
              className="pt-3 border-t flex items-center justify-between gap-2 text-[11px]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Laptop size={12} className="shrink-0" />
                Guest notes persist without login &middot; IncodeBD
              </span>
              <button
                type="button"
                onClick={() => setWorkspaceModalOpen(false)}
                className="font-medium hover:underline cursor-pointer shrink-0"
                style={{ color: 'var(--text)' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WorkspaceModal() {
  const { workspaceModalOpen } = useNoteStore();
  if (!workspaceModalOpen) return null;
  return <WorkspaceModalInner />;
}
