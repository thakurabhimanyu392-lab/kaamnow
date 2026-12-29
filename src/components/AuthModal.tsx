import { LogOut, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isValidDemoOtp } from '../lib/marketplace';
import { isValidEmail, isValidIndianPhone } from '../lib/matching';
import type { AuthSession, AuthUser, UserRole } from '../types/kaamnow';

interface AuthModalProps {
  open: boolean;
  session: AuthSession;
  onClose: () => void;
  onAuthenticate: (user: AuthUser) => void;
  onSwitchRole: (role: UserRole) => void;
  onSignOut: () => void;
}

export function AuthModal({
  open,
  session,
  onClose,
  onAuthenticate,
  onSwitchRole,
  onSignOut,
}: AuthModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<'account' | 'signin' | 'signup'>(
    session.user ? 'account' : 'signin'
  );
  const [role, setRole] = useState<UserRole>(session.user?.role ?? 'worker');
  const [method, setMethod] = useState<'otp' | 'email'>('otp');

  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('+91 98450 22190');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setMode(session.user ? 'account' : 'signin');
      setRole(session.user?.role ?? 'worker');
      setError('');
      setOtpSent(false);
      setOtpCode('');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, session.user]);

  if (!open) return null;

  const handleSendOtp = () => {
    if (!isValidIndianPhone(phone)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setError('');
    setOtpSent(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Enter your full name to create an account.');
      return;
    }
    if (mode === 'signup' && role === 'employer' && businessName.trim().length < 2) {
      setError('Enter your business or venue name.');
      return;
    }

    if (method === 'otp') {
      if (!otpSent) {
        handleSendOtp();
        return;
      }
      if (!isValidDemoOtp(otpCode)) {
        setError('Invalid OTP. Use sandbox code 123456.');
        return;
      }
      const existing = session.accounts[role];
      const user: AuthUser = {
        id: mode === 'signup' ? `usr-${role}-${Date.now()}` : existing.id,
        role,
        fullName: mode === 'signup' ? fullName.trim() : existing.fullName,
        businessName:
          role === 'employer'
            ? mode === 'signup'
              ? businessName.trim()
              : existing.businessName
            : undefined,
        phone: phone.trim(),
        email: existing.email,
        verifiedPhone: true,
        verifiedIdentity: mode === 'signup' ? false : existing.verifiedIdentity,
        signedInAt: new Date().toISOString(),
        authProvider: 'otp',
      };
      onAuthenticate(user);
      onClose();
      return;
    }

    // Email & Password flow
    if (!email.trim() || !isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    const existing = session.accounts[role];
    const user: AuthUser = {
      id: mode === 'signup' ? `usr-${role}-${Date.now()}` : existing.id,
      role,
      fullName: mode === 'signup' ? fullName.trim() : existing.fullName,
      businessName:
        role === 'employer'
          ? mode === 'signup'
            ? businessName.trim()
            : existing.businessName
          : undefined,
      phone: existing.phone,
      email: email.trim(),
      verifiedPhone: mode === 'signup' ? false : existing.verifiedPhone,
      verifiedIdentity: mode === 'signup' ? false : existing.verifiedIdentity,
      signedInAt: new Date().toISOString(),
      authProvider: 'email',
    };
    onAuthenticate(user);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="auth-modal-title"
      className="m-auto w-[min(94vw,460px)] rounded-xl border border-[#CBD5E1] bg-white p-0 text-[#0F172A] shadow-2xl backdrop:bg-[#0F172A]/45"
    >
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
        <div>
          <h2 id="auth-modal-title" className="text-base font-bold text-[#0F172A]">
            {mode === 'account'
              ? 'Account & active role'
              : mode === 'signup'
              ? 'Create KaamNow account'
              : 'Sign in to KaamNow'}
          </h2>
          <p className="text-xs text-[#64748B]">
            Sandbox authentication · Stored locally until backend keys are connected
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign-in dialog"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {mode === 'account' && session.user ? (
        <div className="space-y-5 p-6">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  Signed in as {session.user.role === 'employer' ? 'Employer (Hiring Poster)' : 'Worker (Shift Receiver)'}
                </p>
                <p className="mt-1 text-base font-bold text-[#0F172A]">{session.user.fullName}</p>
                {session.user.businessName && (
                  <p className="text-sm text-[#334155]">{session.user.businessName}</p>
                )}
                <p className="mt-1 font-mono text-xs tabular-nums text-[#64748B]">
                  {session.user.phone} · {session.user.email}
                </p>
              </div>
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#0F766E]" aria-label="Verified account" />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-[#E2E8F0] pt-3 text-xs font-medium text-[#0F766E]">
              <span>{session.user.verifiedPhone ? 'Phone OTP verified' : 'Phone pending'}</span>
              <span>·</span>
              <span>
                {session.user.verifiedIdentity
                  ? session.user.role === 'employer'
                    ? 'Business verified'
                    : 'ID verified'
                  : 'Verification pending'}
              </span>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[#475569]">Switch active role</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('worker');
                  onClose();
                }}
                className={`rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                  session.user.role === 'worker'
                    ? 'border-[#0F766E] bg-[#ECFDF5] font-semibold text-[#0F766E]'
                    : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                }`}
              >
                <span className="block font-semibold">Worker</span>
                <span className="text-xs text-[#64748B]">{session.accounts.worker.fullName}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('employer');
                  onClose();
                }}
                className={`rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                  session.user.role === 'employer'
                    ? 'border-[#0F766E] bg-[#ECFDF5] font-semibold text-[#0F766E]'
                    : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                }`}
              >
                <span className="block font-semibold">Employer</span>
                <span className="text-xs text-[#64748B]">{session.accounts.employer.businessName}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setMode('signup')}
              className="btn-secondary flex-1"
            >
              Register new account
            </button>
            <button
              type="button"
              onClick={() => {
                onSignOut();
                setMode('signin');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-sm font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Role selector */}
          <div className="grid grid-cols-2 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => setRole('worker')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                role === 'worker' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              Worker (Find shifts)
            </button>
            <button
              type="button"
              onClick={() => setRole('employer')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                role === 'employer' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              Employer (Post shifts)
            </button>
          </div>

          {/* Auth Method Tabs */}
          <div className="flex border-b border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => {
                setMethod('otp');
                setError('');
              }}
              className={`flex-1 border-b-2 pb-2 text-xs font-semibold transition-colors ${
                method === 'otp'
                  ? 'border-[#0F766E] text-[#0F172A]'
                  : 'border-transparent text-[#64748B]'
              }`}
            >
              Mobile OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('email');
                setError('');
              }}
              className={`flex-1 border-b-2 pb-2 text-xs font-semibold transition-colors ${
                method === 'email'
                  ? 'border-[#0F766E] text-[#0F172A]'
                  : 'border-transparent text-[#64748B]'
              }`}
            >
              Email & password
            </button>
          </div>

          {mode === 'signup' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="auth-fullname" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Full name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={role === 'employer' ? 'e.g. Sunita Nair' : 'e.g. Aarav Sharma'}
                  className="field-input"
                />
              </div>
              {role === 'employer' && (
                <div>
                  <label htmlFor="auth-business" className="mb-1 block text-xs font-semibold text-[#334155]">
                    Business / venue name
                  </label>
                  <input
                    id="auth-business"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Café Aroma Indiranagar"
                    className="field-input"
                  />
                </div>
              )}
            </div>
          )}

          {method === 'otp' ? (
            <div className="space-y-3">
              <div>
                <label htmlFor="auth-phone" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Mobile number
                </label>
                <div className="flex gap-2">
                  <input
                    id="auth-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98450 22190"
                    className="field-input font-mono tabular-nums"
                  />
                  {!otpSent && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="btn-secondary shrink-0 whitespace-nowrap"
                    >
                      Send OTP
                    </button>
                  )}
                </div>
              </div>

              {otpSent && (
                <div>
                  <label htmlFor="auth-otp" className="mb-1 block text-xs font-semibold text-[#334155]">
                    6-digit verification code
                  </label>
                  <input
                    id="auth-otp"
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="field-input font-mono tracking-[0.2em] tabular-nums"
                  />
                  <p className="mt-1 text-xs text-[#0F766E]">
                    Sandbox OTP: <strong className="font-mono">123456</strong>
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label htmlFor="auth-email" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="auth-pass" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Password
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="field-input"
                />
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full py-2.5">
            {method === 'otp' && !otpSent
              ? 'Send verification OTP'
              : mode === 'signup'
              ? `Create ${role} account`
              : `Sign in as ${role}`}
          </button>

          <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError('');
              }}
              className="font-semibold text-[#0F766E] hover:underline"
            >
              {mode === 'signin' ? 'New here? Create account' : 'Already registered? Sign in'}
            </button>
            <button
              type="button"
              onClick={() => {
                onSwitchRole(role);
                onClose();
              }}
              className="font-medium text-[#475569] hover:text-[#0F172A]"
            >
              Instant demo access →
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
