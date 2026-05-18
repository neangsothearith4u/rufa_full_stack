'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import OTPInput from '@/components/OTPInput';

const ALLOWED_ROLES = ['SUPER_ADMIN', 'ADMIN'];
type Panel = 'profile' | 'security';

export default function DashboardPage() {
  const { isAuthenticated, user, logout, refreshUser, loading: authLoading } = useAuth();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>('profile');

  // Profile form
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  // 2FA
  const [twoFASetup, setTwoFASetup] = useState<{ qrCode: string; secret: string } | null>(null);
  const [setupStep, setSetupStep] = useState<'idle' | 'scanning' | 'verifying'>('idle');
  const [setupCode, setSetupCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [showDisable, setShowDisable] = useState(false);
  const [twoFALoading, setTwoFALoading] = useState(false);
  const [twoFAMsg, setTwoFAMsg] = useState('');
  const [twoFAError, setTwoFAError] = useState('');

  // Wait for auth check to complete before deciding to redirect
  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    // Role guard — only SUPER_ADMIN and ADMIN
    if (user && !ALLOWED_ROLES.includes(user.role)) {
      router.push('/login?error=forbidden');
    }
  }, [authLoading, isAuthenticated, user, router]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhoneNumber(user.phoneNumber || '');
      setDob(user.dob || '');
      setAddress(user.address || '');
      setGender(user.gender || '');
    }
  }, [user]);

  useEffect(() => {
    if (setupCode.length === 6 && setupStep === 'verifying') handleEnable2FA();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupCode]);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg('');
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, phoneNumber, dob, address, gender }),
      });
      const data = await res.json();
      setProfileMsg(data.success ? 'Profile updated successfully!' : 'Failed to update profile.');
      if (data.success) await refreshUser();
    } catch {
      setProfileMsg('Network error.');
    } finally {
      setProfileSaving(false);
      setTimeout(() => setProfileMsg(''), 3000);
    }
  };

  const startSetup2FA = async () => {
    setTwoFALoading(true); setTwoFAError('');
    try {
      const res = await fetch('/api/2fa/setup', { method: 'POST' });
      const data = await res.json();
      if (data.success) { setTwoFASetup({ qrCode: data.data.qrCode, secret: data.data.secret }); setSetupStep('scanning'); }
    } catch { setTwoFAError('Failed to start 2FA setup.'); }
    finally { setTwoFALoading(false); }
  };

  const handleEnable2FA = async () => {
    if (setupCode.length !== 6) return;
    setTwoFALoading(true); setTwoFAError('');
    try {
      const res = await fetch('/api/2fa/enable', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: setupCode }),
      });
      const data = await res.json();
      if (data.success) {
        setTwoFAMsg('Two-factor authentication enabled!');
        setSetupStep('idle'); setTwoFASetup(null); setSetupCode('');
        await refreshUser();
      } else { setTwoFAError(data.error || 'Invalid code.'); setSetupCode(''); }
    } catch { setTwoFAError('Network error.'); }
    finally { setTwoFALoading(false); }
  };

  const handleDisable2FA = async () => {
    if (!disableCode) return;
    setTwoFALoading(true); setTwoFAError('');
    try {
      const res = await fetch('/api/2fa/disable', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: disableCode }),
      });
      const data = await res.json();
      if (data.success) {
        setTwoFAMsg('Two-factor authentication disabled.');
        setShowDisable(false); setDisableCode('');
        await refreshUser();
      } else { setTwoFAError(data.error || 'Invalid code.'); setDisableCode(''); }
    } catch { setTwoFAError('Network error.'); }
    finally { setTwoFALoading(false); }
  };

  // Show spinner while auth is being checked
  if (authLoading || !user) {
    return (
      <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  // Show forbidden if wrong role (before redirect kicks in)
  if (!ALLOWED_ROLES.includes(user.role)) {
    return (
      <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="card" style={{ textAlign: 'center', maxWidth: 380 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🚫</div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Access Denied</h2>
          <p style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 20 }}>
            Your role <strong style={{ color: 'var(--text-1)' }}>{user.role}</strong> does not have access to this panel.
            Only <strong style={{ color: 'var(--text-1)' }}>SUPER_ADMIN</strong> and <strong style={{ color: 'var(--text-1)' }}>ADMIN</strong> are allowed.
          </p>
          <button className="btn btn-primary btn-full" onClick={handleLogout}>Back to Login</button>
        </div>
      </div>
    );
  }

  const initials = user.fullName
    ? user.fullName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : user.username?.[0]?.toUpperCase() ?? '?';

  return (
    <div className="page">
      <div className="bg-mesh" />

      {/* Top nav */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(10, 10, 15, 0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border)', padding: '0 24px',
      }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #6c63ff, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24"><path d="M12 2L4 6v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V6l-8-4z" fill="white" /></svg>
            </div>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, color: 'var(--text-1)', letterSpacing: '-0.01em' }}>SecureApp</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="avatar" style={{ width: 36, height: 36, fontSize: 14, borderRadius: 10 }}>{initials}</div>
            <button className="btn btn-secondary" onClick={handleLogout} style={{ padding: '8px 16px', fontSize: 13 }}>Sign out</button>
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ marginBottom: 32 }} className="animate-fade-in">
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 800, color: 'var(--text-1)', letterSpacing: '-0.02em', marginBottom: 6 }}>
            Welcome back, {user.fullName?.split(' ')[0] || user.username} 👋
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className={`badge ${user.status === 'ACTIVE' ? 'badge-success' : 'badge-warning'}`}>● {user.status}</span>
            <span className={`badge ${user.role === 'SUPER_ADMIN' ? 'badge-info' : 'badge-info'}`}>{user.role}</span>
            {user.department && <span className="badge badge-info">{user.department}</span>}
            <span className={`badge ${user.twofaEnabled ? 'badge-success' : 'badge-warning'}`}>
              {user.twofaEnabled ? '🔐 2FA On' : '⚠️ 2FA Off'}
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 24, alignItems: 'start' }}>
          {/* Sidebar */}
          <div className="card animate-fade-in" style={{ padding: '16px 12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {([
                { key: 'profile', label: 'Profile', icon: '👤' },
                { key: 'security', label: 'Security', icon: '🔐' },
              ] as { key: Panel; label: string; icon: string }[]).map((item) => (
                <button key={item.key} className={`btn ${panel === item.key ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPanel(item.key)}
                  style={{ justifyContent: 'flex-start', gap: 10, padding: '10px 14px', fontSize: 14 }}>
                  <span>{item.icon}</span>{item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Main */}
          <div className="animate-slide-up">
            {panel === 'profile' && (
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28, paddingBottom: 24, borderBottom: '1px solid var(--border)' }}>
                  <div className="avatar" style={{ width: 64, height: 64, fontSize: 24, borderRadius: 16 }}>{initials}</div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700, color: 'var(--text-1)' }}>{user.fullName}</div>
                    <div style={{ color: 'var(--text-2)', fontSize: 13 }}>{user.email}</div>
                    <div style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 2 }}>@{user.username} · ID #{user.id}</div>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="form-grid">
                  <div className="form-grid-2">
                    <div className="input-group">
                      <label className="input-label">Full Name</label>
                      <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Gender</label>
                      <select className="input" value={gender} onChange={(e) => setGender(e.target.value)} style={{ cursor: 'pointer' }}>
                        <option value="">Select gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="input-group">
                      <label className="input-label">Phone Number</label>
                      <input className="input" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="+85512345678" />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Date of Birth</label>
                      <input className="input" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
                    </div>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Address</label>
                    <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address, city, country" />
                  </div>
                  <div className="form-grid-2">
                    <div className="input-group">
                      <label className="input-label">Email (read-only)</label>
                      <input className="input" value={user.email} readOnly style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Username (read-only)</label>
                      <input className="input" value={user.username} readOnly style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="input-group">
                      <label className="input-label">Department</label>
                      <input className="input" value={user.department || '—'} readOnly style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Member Since</label>
                      <input className="input" value={user.createdDate || '—'} readOnly style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                    </div>
                  </div>
                  {profileMsg && (
                    <div className={`alert animate-fade-in ${profileMsg.includes('success') ? 'alert-success' : 'alert-error'}`}>{profileMsg}</div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-primary" disabled={profileSaving} style={{ minWidth: 140 }}>
                      {profileSaving ? <><div className="spinner" />Saving...</> : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {panel === 'security' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div className="card">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, gap: 16 }}>
                    <div style={{ display: 'flex', gap: 14 }}>
                      <div style={{ width: 48, height: 48, borderRadius: 14, background: user.twofaEnabled ? 'var(--success-dim)' : 'var(--warning-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                        {user.twofaEnabled ? '🔐' : '🔓'}
                      </div>
                      <div>
                        <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text-1)', marginBottom: 4 }}>Two-Factor Authentication</div>
                        <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 }}>
                          {user.twofaEnabled ? "Your account is secured with Google Authenticator." : "Add an extra layer of security using Google Authenticator."}
                        </div>
                      </div>
                    </div>
                    <span className={`badge ${user.twofaEnabled ? 'badge-success' : 'badge-warning'}`} style={{ flexShrink: 0 }}>
                      {user.twofaEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  {twoFAMsg && <div className="alert alert-success animate-fade-in" style={{ marginBottom: 16 }}>✓ {twoFAMsg}</div>}
                  {twoFAError && <div className="alert alert-error animate-fade-in" style={{ marginBottom: 16 }}>⚠ {twoFAError}</div>}

                  {!user.twofaEnabled && (
                    <>
                      {setupStep === 'idle' && (
                        <button className="btn btn-primary" onClick={startSetup2FA} disabled={twoFALoading} style={{ minWidth: 160 }}>
                          {twoFALoading ? <><div className="spinner" />Setting up...</> : '+ Enable 2FA'}
                        </button>
                      )}
                      {setupStep === 'scanning' && twoFASetup && (
                        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          <div className="alert alert-info">Open Google Authenticator, tap <strong>+</strong>, then scan this QR code.</div>
                          <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                            <div style={{ padding: 12, background: '#fff', borderRadius: 12, boxShadow: 'var(--shadow)' }}>
                              <img src={twoFASetup.qrCode} alt="QR" width={160} height={160} />
                            </div>
                            <div style={{ flex: 1, minWidth: 200 }}>
                              <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Manual entry key</div>
                              <div style={{ padding: '10px 14px', background: 'var(--bg-3)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', fontFamily: 'monospace', fontSize: 13, color: 'var(--accent-light)', wordBreak: 'break-all', cursor: 'pointer', marginBottom: 16 }}
                                onClick={() => navigator.clipboard?.writeText(twoFASetup.secret)} title="Click to copy">
                                {twoFASetup.secret}
                              </div>
                              <button className="btn btn-primary" onClick={() => { setSetupStep('verifying'); setTwoFAError(''); }}>I've added it →</button>
                            </div>
                          </div>
                          <button className="btn btn-secondary" onClick={() => { setSetupStep('idle'); setTwoFASetup(null); }}>Cancel</button>
                        </div>
                      )}
                      {setupStep === 'verifying' && (
                        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          <div>
                            <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 16 }}>Enter the 6-digit code from Google Authenticator:</p>
                            <OTPInput value={setupCode} onChange={setSetupCode} disabled={twoFALoading} />
                          </div>
                          <div style={{ display: 'flex', gap: 10 }}>
                            <button className="btn btn-primary" onClick={handleEnable2FA} disabled={twoFALoading || setupCode.length < 6} style={{ flex: 1 }}>
                              {twoFALoading ? <><div className="spinner" />Verifying...</> : 'Confirm'}
                            </button>
                            <button className="btn btn-secondary" onClick={() => setSetupStep('scanning')}>Back</button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {user.twofaEnabled && (
                    <>
                      {!showDisable ? (
                        <button className="btn btn-danger" onClick={() => { setShowDisable(true); setTwoFAError(''); setTwoFAMsg(''); }}>Disable 2FA</button>
                      ) : (
                        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          <div className="alert alert-error">⚠️ Disabling 2FA will reduce your account security.</div>
                          <div>
                            <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 16 }}>Enter your current 6-digit authenticator code to confirm:</p>
                            <OTPInput value={disableCode} onChange={setDisableCode} disabled={twoFALoading} />
                          </div>
                          <div style={{ display: 'flex', gap: 10 }}>
                            <button className="btn btn-danger" onClick={handleDisable2FA} disabled={twoFALoading || disableCode.length < 6} style={{ flex: 1 }}>
                              {twoFALoading ? <><div className="spinner" />Disabling...</> : 'Disable 2FA'}
                            </button>
                            <button className="btn btn-secondary" onClick={() => { setShowDisable(false); setDisableCode(''); setTwoFAError(''); }}>Cancel</button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="card">
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text-1)', marginBottom: 16 }}>Account Information</div>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {[
                      { label: 'Account ID', value: `#${user.id}` },
                      { label: 'Role', value: user.role },
                      { label: 'Status', value: user.status },
                      { label: 'Department', value: user.department || '—' },
                      { label: 'Last Updated', value: user.updatedDate || '—' },
                    ].map(({ label, value }) => (
                      <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-3)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: 13, color: 'var(--text-2)', fontWeight: 500 }}>{label}</span>
                        <span style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 600 }}>{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}