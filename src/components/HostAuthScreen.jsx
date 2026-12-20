import { useState } from 'react';
import { createHostAccount, signInHost } from '../data/authStore';
import './HostAuthScreen.css';

function HostAuthScreen({ onBackHome, onSwitchPath, onAuthenticated }) {
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [suggestSwitch, setSuggestSwitch] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuggestSwitch(false);
  };

  const handlePhoneChange = (value) => {
    setPhone(value.replace(/\D/g, '').slice(0, 10));
    if (error) setError('');
    if (suggestSwitch) setSuggestSwitch(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    if (mode === 'signup' && name.trim().length < 2) {
      setError('please enter your full name');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setError('enter a valid 10-digit whatsapp number');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const result = await createHostAccount({ name, phone });
        if (!result.ok) {
          setError(result.error);
          setSuggestSwitch(true);
          return;
        }
        onAuthenticated(result.user);
        return;
      }

      const result = await signInHost({ phone });
      if (!result.ok) {
        setError(result.error);
        setSuggestSwitch(Boolean(result.notFound));
        return;
      }
      onAuthenticated(result.user);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-screen">
      <header className="auth-header">
        <button
          type="button"
          className="auth-brand-btn"
          onClick={onBackHome}
          aria-label="Back to splash screen"
        >
          <span className="auth-brand-text">
            catch{' '}
            <span className="auth-brand-accent">
              your
              <svg
                className="auth-brand-arc"
                viewBox="0 0 120 14"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 10 Q58 2 118 7"
                  stroke="#ef233c"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>{' '}
            trip
          </span>
        </button>

        <button
          type="button"
          className="auth-switch-btn"
          onClick={onSwitchPath}
        >
          switch path
        </button>
      </header>

      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-card-body">
            <div className="auth-tabs" role="tablist" aria-label="Host account">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                create account
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`auth-tab ${mode === 'signin' ? 'is-active' : ''}`}
                onClick={() => switchMode('signin')}
              >
                sign in
              </button>
            </div>

            <div className="auth-head">
              <h1 className="auth-title">
                {mode === 'signup' ? (
                  <>
                    create your{' '}
                    <span className="auth-title-accent">host pass</span>
                  </>
                ) : (
                  <>
                    welcome back,{' '}
                    <span className="auth-title-accent">host</span>
                  </>
                )}
              </h1>
              <p className="auth-subtitle">
                {mode === 'signup'
                  ? 'takes 5 seconds — manage your posted tickets & stop calls anytime.'
                  : 'enter your whatsapp number to manage your hosted tickets.'}
              </p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              {mode === 'signup' ? (
                <div className="auth-field">
                  <label className="auth-label" htmlFor="hostFullName">
                    your name
                  </label>
                  <input
                    id="hostFullName"
                    type="text"
                    className="auth-input"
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

              <div className="auth-field">
                <label className="auth-label" htmlFor="hostWhatsApp">
                  whatsapp number
                </label>
                <div className="auth-phone-wrap">
                  <span className="auth-phone-prefix">+91</span>
                  <input
                    id="hostWhatsApp"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className="auth-input auth-phone-input"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="10-digit number"
                    autoComplete="tel"
                  />
                </div>
              </div>

              {error ? (
                <div className="auth-error-wrap">
                  <p className="auth-error">{error}</p>
                  {suggestSwitch ? (
                    <button
                      type="button"
                      className="auth-inline-switch"
                      onClick={() =>
                        switchMode(mode === 'signup' ? 'signin' : 'signup')
                      }
                    >
                      {mode === 'signup' ? 'go to sign in →' : 'create account →'}
                    </button>
                  ) : null}
                </div>
              ) : null}

              <p className="auth-privacy-note">
                no passwords needed · expired travel dates auto-remove
                automatically.
              </p>

              <div className="auth-submit-wrap">
                <button type="submit" className="auth-cta" disabled={submitting}>
                  <span>
                    {submitting
                      ? 'connecting...'
                      : mode === 'signup'
                        ? 'create & continue'
                        : 'sign in & continue'}
                  </span>
                  <span className="auth-arrow-circle" aria-hidden="true">
                    <svg
                      className="auth-arrow auth-arrow-primary"
                      viewBox="0 0 20 20"
                      fill="none"
                    >
                      <path
                        d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <svg
                      className="auth-arrow auth-arrow-secondary"
                      viewBox="0 0 20 20"
                      fill="none"
                    >
                      <path
                        d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default HostAuthScreen;
