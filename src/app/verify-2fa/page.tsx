'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import OTPInput from '@/components/OTPInput';

export default function Verify2FAPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { requires2FA, user, verify2FA, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !requires2FA) {
      router.push('/login');
    }
  }, [authLoading, requires2FA, router]);

  const handleVerify = async () => {
    if (code.length !== 6) { setError('Please enter all 6 digits'); return; }
    setError('');
    setLoading(true);
    const ok = await verify2FA(code);
    setLoading(false);

    if (ok) {
      router.push('/dashboard');
    } else {
      setError('Invalid code. Check Google Authenticator and try again.');
      setCode('');
    }
  };

  useEffect(() => {
    if (code.length === 6) handleVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (authLoading) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div className="spinner" style={{ width: 32, height: 32 }} />
    </div>
  );

  return (
    <div className="page">
      <div className="bg-mesh" />
      <div className="auth-layout">
        <div style={{ width: '100%', maxWidth: 400 }} className="animate-slide-up">
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 72, height: 72, borderRadius: 20,
              background: 'linear-gradient(135deg, #1a73e8, #0d47a1)',
              marginBottom: 20, boxShadow: '0 8px 24px rgba(26, 115, 232, 0.35)',
            }}>
              <svg width="38" height="38" viewBox="0 0 24 24" fill="white">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" opacity="0.3" />
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h6c-.53 4.12-3.28 7.79-6 8.94V12H6V6.3l6-2.67v8.36z" />
              </svg>
            </div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 800, color: 'var(--text-1)', marginBottom: 8, letterSpacing: '-0.02em' }}>
              Two-Factor Auth
            </h1>
            <p style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 1.6 }}>
              {user?.fullName && <><strong style={{ color: 'var(--text-1)' }}>{user.fullName}</strong>,{' '}</>}
              open Google Authenticator and enter the 6-digit code.
            </p>
          </div>

          <div className="card">
            <div style={{ marginBottom: 28 }}>
              <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-3)', marginBottom: 20, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                Enter code
              </p>
              <OTPInput value={code} onChange={setCode} disabled={loading} />
            </div>

            {error && (
              <div className="alert alert-error animate-fade-in" style={{ marginBottom: 16 }}>
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {error}
              </div>
            )}

            <button className="btn btn-primary btn-full" onClick={handleVerify} disabled={loading || code.length < 6} style={{ height: 48, fontSize: 15 }}>
              {loading ? <><div className="spinner" />Verifying...</> : <>Verify & Sign in <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg></>}
            </button>

            <button className="btn btn-secondary btn-full" onClick={() => router.push('/login')} style={{ marginTop: 10 }}>
              Back to login
            </button>
          </div>

          <div className="alert alert-info animate-fade-in" style={{ marginTop: 16 }}>
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>Codes refresh every 30 seconds. Use the current code shown in Google Authenticator.</span>
          </div>
        </div>
      </div>
    </div>
  );
}