import { useCallback, useEffect, useState } from 'react';
import { MailCheck } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import {
  resendSignupConfirmationEmail,
  sendPasswordResetEmail,
  signInWithEmailPassword,
  signInWithGoogle,
  signUpWithEmailPassword,
  syncHostFromAuthUser,
  updateAccountPassword,
} from '../data/authStore';
import SharpArrow from './SharpArrow';
import './HostAuthModal.css';

function GoogleMark() {
  return (
    <svg
      className="ham-google-icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function HostAuthModal({
  open,
  intent = 'publish',
  onClose,
  onBeforeGoogleRedirect,
  onAuthenticated,
}) {
  const [mode, setMode] = useState(
    intent === 'recovery' ? 'recovery' : 'signup',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pendingSignup, setPendingSignup] = useState(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [error, setError] = useState('');
  const [successNote, setSuccessNote] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleClose = useCallback(() => {
    setPendingSignup(null);
    setError('');
    setSuccessNote('');
    if (intent !== 'recovery') {
      setMode('signup');
    }
    onClose();
  }, [intent, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !googleLoading && !submitting) {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, googleLoading, submitting, handleClose]);

  const activeMode = intent === 'recovery' ? 'recovery' : mode;
  const returnScreen = intent === 'vote' ? 'seeker' : 'host';

  const checkConfirmedAccount = useCallback(async () => {
    if (!pendingSignup) return false;
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      const user = await syncHostFromAuthUser(
        session.user,
        pendingSignup.name,
      );
      if (user) {
        onAuthenticated?.(user);
        return true;
      }
    }

    const res = await signInWithEmailPassword({
      email: pendingSignup.email,
      password: pendingSignup.password,
    });

    if (res.ok && res.user) {
      onAuthenticated?.(res.user);
      return true;
    }
    return false;
  }, [pendingSignup, onAuthenticated]);

  useEffect(() => {
    if (!open || activeMode !== 'confirm_email' || !pendingSignup) {
      return undefined;
    }

    let cancelled = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (cancelled || !session?.user) return;
      const user = await syncHostFromAuthUser(
        session.user,
        pendingSignup.name,
      );
      if (!cancelled && user) {
        onAuthenticated?.(user);
      }
    });

    const intervalId = setInterval(async () => {
      if (cancelled) return;
      await checkConfirmedAccount();
    }, 4000);

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      clearInterval(intervalId);
    };
  }, [open, activeMode, pendingSignup, checkConfirmedAccount, onAuthenticated]);

  if (!open) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    if (nextMode !== 'confirm_email') {
      setPendingSignup(null);
    }
    setError('');
    setSuccessNote('');
  };

  const handleGoogleContinue = async () => {
    if (googleLoading || submitting) return;
    setError('');
    setSuccessNote('');
    setGoogleLoading(true);
    onBeforeGoogleRedirect?.();
    const result = await signInWithGoogle(intent === 'vote' ? 'seeker' : 'host');
    if (!result.ok) {
      setError(result.error);
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || googleLoading) return;
    setError('');
    setSuccessNote('');

    if (activeMode === 'recovery') {
      if (password.length < 6) {
        setError('new password must be at least 6 characters');
        return;
      }
      if (password !== confirmPassword) {
        setError('passwords do not match');
        return;
      }
      setSubmitting(true);
      try {
        const result = await updateAccountPassword(password);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setPassword('');
        setConfirmPassword('');
        setSuccessNote('password updated — you are signed in.');
        setTimeout(() => {
          onClose();
        }, 1000);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (activeMode === 'forgot') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('please enter your registered email address');
        return;
      }
      setSubmitting(true);
      try {
        const result = await sendPasswordResetEmail(email);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setSuccessNote(
          `reset link sent to ${email.trim().toLowerCase()} — check your inbox or spam folder.`,
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (activeMode === 'signup' && name.trim().length < 2) {
      setError('please enter your full name');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('please enter a valid email address');
      return;
    }

    if (password.length < 6) {
      setError('password must be at least 6 characters');
      return;
    }

    setSubmitting(true);
    try {
      const result =
        activeMode === 'signup'
          ? await signUpWithEmailPassword({
              name,
              email,
              password,
              returnScreen,
            })
          : await signInWithEmailPassword({ email, password });

      if (result.needsEmailConfirm) {
        setPendingSignup({
          name: name.trim(),
          email: result.email || email.trim().toLowerCase(),
          password,
        });
        setMode('confirm_email');
        setError('');
        setSuccessNote('');
        return;
      }

      if (!result.ok) {
        setError(result.error);
        return;
      }

      onAuthenticated?.(result.user);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="ham-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hostAuthModalTitle"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !googleLoading && !submitting) {
          handleClose();
        }
      }}
    >
      <div className="ham-card">
        <div className="ham-head">
          <h2 id="hostAuthModalTitle" className="ham-title">
            {activeMode === 'recovery' ? (
              <>
                set a new <span className="ham-accent">password</span>
              </>
            ) : activeMode === 'confirm_email' ? (
              <>
                check your <span className="ham-accent">inbox</span>
              </>
            ) : activeMode === 'forgot' ? (
              <>
                reset your <span className="ham-accent">password</span>
              </>
            ) : intent === 'publish' ? (
              <>
                one step to <span className="ham-accent">publish</span>
              </>
            ) : intent === 'vote' ? (
              <>
                sign in to <span className="ham-accent">rate tickets</span>
              </>
            ) : (
              <>
                sign in to <span className="ham-accent">your account</span>
              </>
            )}
          </h2>
          <p className="ham-subtitle">
            {activeMode === 'recovery'
              ? 'choose a strong password you can remember for future logins.'
              : activeMode === 'confirm_email'
                ? `we sent a verification link to ${pendingSignup?.email || email.trim().toLowerCase()}. tap confirm in your email — this screen activates automatically.`
                : activeMode === 'forgot'
                  ? 'enter your email and we will send you a secure reset link.'
                  : intent === 'publish'
                    ? 'create an account or continue with google so seekers can trust your listing.'
                    : intent === 'vote'
                      ? 'sign in with 1 click so each account votes once and keeps listings genuine.'
                      : 'access and manage your posted tickets anytime.'}
          </p>
        </div>

        {activeMode === 'confirm_email' ? (
          <div className="ham-confirm-box">
            <div className="ham-confirm-status">
              <MailCheck size={18} strokeWidth={2.2} />
              <span>waiting for email confirmation...</span>
            </div>

            {error ? <p className="ham-error">{error}</p> : null}
            {successNote ? <p className="ham-success">{successNote}</p> : null}

            <button
              type="button"
              className="ham-submit-btn"
              disabled={submitting}
              onClick={async () => {
                setError('');
                setSubmitting(true);
                const ok = await checkConfirmedAccount();
                setSubmitting(false);
                if (!ok) {
                  setError(
                    'not confirmed yet — open your email and click the confirmation link first.',
                  );
                }
              }}
            >
              <span>
                {submitting ? 'checking...' : 'i confirmed — continue'}
              </span>
              <span className="ham-arrow-circle" aria-hidden="true">
                <SharpArrow className="ham-arrow ham-arrow-primary" />
                <SharpArrow className="ham-arrow ham-arrow-secondary" />
              </span>
            </button>

            <div className="ham-confirm-links">
              <button
                type="button"
                className="ham-forgot-link"
                disabled={resendingEmail || submitting}
                onClick={async () => {
                  setError('');
                  setSuccessNote('');
                  setResendingEmail(true);
                  const res = await resendSignupConfirmationEmail(
                    pendingSignup?.email || email,
                  );
                  setResendingEmail(false);
                  if (res.ok) {
                    setSuccessNote('confirmation email sent again.');
                  } else {
                    setError(res.error);
                  }
                }}
              >
                {resendingEmail ? 'sending...' : 'resend verification link'}
              </button>
              <button
                type="button"
                className="ham-forgot-link"
                disabled={submitting}
                onClick={() => switchMode('signup')}
              >
                use another email
              </button>
            </div>

            <button
              type="button"
              className="ham-cancel-btn"
              onClick={handleClose}
              disabled={submitting}
            >
              cancel
            </button>
          </div>
        ) : (
          <>

        {activeMode === 'signup' || activeMode === 'signin' ? (
          <>
            <button
              type="button"
              className="ham-google-btn"
              onClick={handleGoogleContinue}
              disabled={googleLoading || submitting}
            >
              <GoogleMark />
              <span>
                {googleLoading
                  ? 'connecting to google...'
                  : 'continue with google'}
              </span>
            </button>

            <div className="ham-divider">
              <span>or</span>
            </div>

            <div className="ham-tabs" role="tablist" aria-label="Account mode">
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'signup'}
                className={`ham-tab ${activeMode === 'signup' ? 'is-active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                create account
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === 'signin'}
                className={`ham-tab ${activeMode === 'signin' ? 'is-active' : ''}`}
                onClick={() => switchMode('signin')}
              >
                sign in
              </button>
            </div>
          </>
        ) : null}

        <form className="ham-form" onSubmit={handleSubmit}>
          {activeMode === 'signup' ? (
            <div className="ham-field">
              <label className="ham-label" htmlFor="modalFullName">
                full name
              </label>
              <input
                id="modalFullName"
                type="text"
                className="ham-input"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Arjun Reddy"
                autoComplete="name"
              />
            </div>
          ) : null}

          {activeMode !== 'recovery' ? (
            <div className="ham-field">
              <label className="ham-label" htmlFor="modalEmail">
                email address
              </label>
              <input
                id="modalEmail"
                type="email"
                className="ham-input"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                  if (successNote) setSuccessNote('');
                }}
                placeholder="you@gmail.com"
                autoComplete="email"
              />
            </div>
          ) : null}

          {activeMode === 'signup' ||
          activeMode === 'signin' ||
          activeMode === 'recovery' ? (
            <div className="ham-field">
              <div className="ham-label-row">
                <label className="ham-label" htmlFor="modalPassword">
                  {activeMode === 'recovery' ? 'new password' : 'password'}
                </label>
                {activeMode === 'signin' ? (
                  <button
                    type="button"
                    className="ham-forgot-link"
                    onClick={() => switchMode('forgot')}
                  >
                    forgot password?
                  </button>
                ) : null}
              </div>
              <input
                id="modalPassword"
                type="password"
                className="ham-input"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="minimum 6 characters"
                autoComplete={
                  activeMode === 'signin' ? 'current-password' : 'new-password'
                }
              />
            </div>
          ) : null}

          {activeMode === 'recovery' ? (
            <div className="ham-field">
              <label className="ham-label" htmlFor="modalConfirmPassword">
                confirm new password
              </label>
              <input
                id="modalConfirmPassword"
                type="password"
                className="ham-input"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="re-enter new password"
                autoComplete="new-password"
              />
            </div>
          ) : null}

          {error ? <p className="ham-error">{error}</p> : null}
          {successNote ? <p className="ham-success">{successNote}</p> : null}

          <button
            type="submit"
            className="ham-submit-btn"
            disabled={submitting || googleLoading}
          >
            <span>
              {submitting
                ? 'please wait...'
                : activeMode === 'recovery'
                  ? 'save new password'
                  : activeMode === 'forgot'
                    ? 'send reset link'
                    : activeMode === 'signup'
                      ? intent === 'publish'
                        ? 'create account & publish'
                        : 'create account'
                      : intent === 'publish'
                        ? 'sign in & publish'
                        : 'sign in'}
            </span>
            <span className="ham-arrow-circle" aria-hidden="true">
              <SharpArrow className="ham-arrow ham-arrow-primary" />
              <SharpArrow className="ham-arrow ham-arrow-secondary" />
            </span>
          </button>
        </form>

        {activeMode !== 'confirm_email' ? (
          activeMode === 'forgot' ? (
            <button
              type="button"
              className="ham-cancel-btn"
              onClick={() => switchMode('signin')}
              disabled={submitting}
            >
              back to sign in
            </button>
          ) : (
            <button
              type="button"
              className="ham-cancel-btn"
              onClick={handleClose}
              disabled={googleLoading || submitting}
            >
              cancel
            </button>
          )
        ) : null}
        </>
        )}
      </div>
    </div>
  );
}

export default HostAuthModal;
