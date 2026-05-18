'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import OTPInput from '@/components/OTPInput';

type Step = 'intro' | 'scan' | 'verify' | 'done';

export default function Setup2FAPage() {
  const [step, setStep] = useState<Step>('intro');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [setupLoading, setSetupLoading] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  const startSetup = async () => {
    setSetupLoading(true);
    try {
      const res = await fetch('/api/2fa/setup', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setQrCode(data.data.qrCode);
        setSecret(data.data.secret);
        setStep('scan');
      }
    } catch {
      setError('Failed to generate 2FA setup. Please try again.');
    } finally {
      setSetupLoading(false);
    }
  };

  const handleEnable = async () => {
    if (code.length !== 6) { setError('Enter the 6-digit code'); return; }
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/2fa/enable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();

      if (data.success) {
        setStep('done');
      } else {
        setError(data.error || 'Invalid code. Try again.');
        setCode('');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (code.length === 6 && step === 'verify') {
      handleEnable();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const stepIndex = { intro: 0, scan: 1, verify: 2, done: 3 };
  const currentStep = stepIndex[step];

  return (
    <div className="page">
      <div className="bg-mesh" />
      <div className="auth-layout">
        <div style={{ width: '100%', maxWidth: 460 }} className="animate-slide-up">
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 60,
              height: 60,
              borderRadius: 18,
              background: 'linear-gradient(135deg, #6c63ff, #a855f7)',
              marginBottom: 16,
              boxShadow: '0 8px 24px rgba(108, 99, 255, 0.35)',
            }}>
              <svg width="30" height="30" fill="none" viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="7" rx="1" fill="white" />
                <rect x="14" y="3" width="7" height="7" rx="1" fill="white" />
                <rect x="3" y="14" width="7" height="7" rx="1" fill="white" />
                <rect x="14" y="14" width="3" height="3" rx="0.5" fill="white" />
                <rect x="18" y="14" width="3" height="3" rx="0.5" fill="white" />
                <rect x="14" y="18" width="3" height="3" rx="0.5" fill="white" />
                <rect x="18" y="18" width="3" height="3" rx="0.5" fill="white" />
              </svg>
            </div>
            <h1 style={{
              fontFamily: 'var(--font-display)',
              fontSize: 24,
              fontWeight: 800,
              color: 'var(--text-1)',
              letterSpacing: '-0.02em',
              marginBottom: 6,
            }}>
              Set Up Two-Factor Auth
            </h1>
            <p style={{ color: 'var(--text-2)', fontSize: 13 }}>
              {user?.fullName ? `Welcome, ${user.fullName}! ` : ''}Secure your account with Google Authenticator.
            </p>
          </div>

          {/* Step dots */}
          <div className="steps" style={{ justifyContent: 'center' }}>
            {['Get app', 'Scan QR', 'Verify', 'Done'].map((label, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ textAlign: 'center' }}>
                  <div
                    className={`step-dot${i === currentStep ? ' active' : i < currentStep ? ' done' : ''}`}
                    style={{ margin: '0 auto 4px' }}
                  />
                  <span style={{ fontSize: 10, color: i <= currentStep ? 'var(--text-2)' : 'var(--text-3)', whiteSpace: 'nowrap' }}>
                    {label}
                  </span>
                </div>
                {i < 3 && (
                  <div style={{ width: 20, height: 1, background: i < currentStep ? 'var(--success)' : 'var(--border)', marginBottom: 14 }} />
                )}
              </div>
            ))}
          </div>

          <div className="card">
            {/* INTRO */}
            {step === 'intro' && (
              <div className="animate-fade-in form-grid">
                <div className="alert alert-info">
                  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                  Your account requires two-factor authentication setup before continuing.
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {[
                    { icon: '📱', title: 'Install the app', desc: 'Download Google Authenticator from the App Store or Google Play.' },
                    { icon: '📷', title: 'Scan QR code', desc: "Open the app, tap '+', and scan the QR code we'll show you." },
                    { icon: '🔢', title: 'Enter the code', desc: 'Type the 6-digit code shown in the app to complete setup.' },
                  ].map((item) => (
                    <div key={item.icon} style={{
                      display: 'flex',
                      gap: 14,
                      padding: '14px 16px',
                      background: 'var(--bg-3)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                    }}>
                      <span style={{ fontSize: 22, flexShrink: 0 }}>{item.icon}</span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-1)', marginBottom: 2 }}>{item.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5 }}>{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  className="btn btn-primary btn-full"
                  onClick={startSetup}
                  disabled={setupLoading}
                  style={{ height: 48, fontSize: 15 }}
                >
                  {setupLoading ? <><div className="spinner" />Generating...</> : <>Get Started →</>}
                </button>
              </div>
            )}

            {/* SCAN */}
            {step === 'scan' && (
              <div className="animate-fade-in form-grid">
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 20 }}>
                    Open <strong style={{ color: 'var(--text-1)' }}>Google Authenticator</strong>, tap <strong style={{ color: 'var(--text-1)' }}>+</strong>, then scan this QR code:
                  </p>

                  {qrCode && (
                    <div style={{
                      display: 'inline-block',
                      padding: 16,
                      background: '#fff',
                      borderRadius: 16,
                      boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                      marginBottom: 20,
                    }}>
                      <img src={qrCode} alt="QR Code" width={200} height={200} />
                    </div>
                  )}

                  <div className="divider" style={{ marginBottom: 16 }}>or enter manually</div>

                  <div style={{
                    padding: '10px 16px',
                    background: 'var(--bg-3)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    fontFamily: 'monospace',
                    fontSize: 13,
                    color: 'var(--accent-light)',
                    letterSpacing: '0.1em',
                    wordBreak: 'break-all',
                    cursor: 'pointer',
                    marginBottom: 4,
                  }}
                    onClick={() => navigator.clipboard?.writeText(secret)}
                    title="Click to copy"
                  >
                    {secret}
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--text-3)' }}>Click to copy secret key</p>
                </div>

                <button
                  className="btn btn-primary btn-full"
                  onClick={() => setStep('verify')}
                  style={{ height: 48, fontSize: 15 }}
                >
                  I've scanned it →
                </button>
              </div>
            )}

            {/* VERIFY */}
            {step === 'verify' && (
              <div className="animate-fade-in form-grid">
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 24 }}>
                    Enter the <strong style={{ color: 'var(--text-1)' }}>6-digit code</strong> shown in Google Authenticator:
                  </p>
                  <OTPInput value={code} onChange={setCode} disabled={loading} />
                </div>

                {error && (
                  <div className="alert alert-error animate-fade-in">
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                      <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    {error}
                  </div>
                )}

                <button
                  className="btn btn-primary btn-full"
                  onClick={handleEnable}
                  disabled={loading || code.length < 6}
                  style={{ height: 48, fontSize: 15 }}
                >
                  {loading ? <><div className="spinner" />Verifying...</> : <>Enable 2FA ✓</>}
                </button>

                <button className="btn btn-secondary btn-full" onClick={() => setStep('scan')}>
                  ← Back
                </button>
              </div>
            )}

            {/* DONE */}
            {step === 'done' && (
              <div className="animate-fade-in form-grid" style={{ textAlign: 'center' }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background: 'var(--success-dim)',
                  border: '2px solid rgba(34, 197, 94, 0.3)',
                  margin: '0 auto 16px',
                  animation: 'pulse-glow 2s ease-in-out infinite',
                }}>
                  <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="var(--success)" strokeWidth="2.5">
                    <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--text-1)', marginBottom: 8 }}>
                  2FA Enabled!
                </h2>
                <p style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 24 }}>
                  Your account is now protected with two-factor authentication. You'll need your Google Authenticator app at each login.
                </p>
                <button
                  className="btn btn-primary btn-full"
                  onClick={() => router.push('/dashboard')}
                  style={{ height: 48, fontSize: 15 }}
                >
                  Go to Dashboard →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
