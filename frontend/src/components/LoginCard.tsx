import { useEffect, useState, type FormEvent } from 'react';
import {
  ApiError,
  getCurrentUser,
  loginUser,
  loginWithGoogle,
  requestPasswordReset,
  resetPassword,
  type UserProfile,
} from '../services/authService';
import './LoginCard.css';
import GoogleSignInButton from './GoogleSignInButton';
import logoIcon from '../assets/icons/logo.svg';
import { uk } from '../locales/uk';

interface LoginCardProps {
  onRegisterClick: () => void;
  onAuthenticated: (user: UserProfile) => void;
  initialNotice?: string;
}

type AuthView =
  | 'login'
  | 'validation'
  | 'error'
  | 'offline'
  | 'recovery';

interface FieldErrors {
  email?: string;
  password?: string;
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2"
        stroke="currentColor" strokeWidth="1.7" />
      <path d="m4 7 8 6 8-6" stroke="currentColor"
        strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="2"
        stroke="currentColor" strokeWidth="1.7" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3"
        stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5"
        stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 7v6" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="12" cy="16.5" r="0.8" fill="currentColor" />
    </svg>
  );
}

function WifiOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M2 8.8a15.8 15.8 0 0 1 18.3-2.2"
        stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" />
      <path d="M5 12a10.8 10.8 0 0 1 5.3-2.8"
        stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" />
      <path d="M8.7 15.4a5.4 5.4 0 0 1 2.1-1"
        stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" />
      <path d="m3 3 18 18" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="19" r="1" fill="currentColor" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 7v5h-5" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round"
        strokeLinejoin="round" />
      <path d="M4.8 9A7.5 7.5 0 0 1 18.7 7L20 12"
        stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 17v-5h5" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round"
        strokeLinejoin="round" />
      <path d="M19.2 15A7.5 7.5 0 0 1 5.3 17L4 12"
        stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function LoginCard({
  onRegisterClick,
  onAuthenticated,
  initialNotice,
}: LoginCardProps) {
  const [view, setView] = useState<AuthView>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState(initialNotice ?? '');
  const [authError, setAuthError] = useState('');
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' && !navigator.onLine,
  );

  useEffect(() => {
    function handleOnline() {
      setIsOffline(false);
      setView((current) => current === 'offline' ? 'login' : current);
      setMessage('');
      setAuthError('');
    }

    function handleOffline() {
      setIsOffline(true);
      setView('offline');
      setMessage('');
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  function clearFieldError(field: keyof FieldErrors) {
    setErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    if (view === 'validation' || view === 'error') {
      setView('login');
    }

    setMessage('');
    setAuthError('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setMessage('');
    setAuthError('');
    const nextErrors: FieldErrors = {};

    if (!email.trim()) {
      nextErrors.email = uk.auth.emailInvalid;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = uk.auth.emailInvalid;
    }

    if (!password) {
      nextErrors.password = uk.auth.passwordRequired;
    } 

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setView('validation');
      return;
    }

    setErrors({});

    if (isOffline || !navigator.onLine) {
      setIsOffline(true);
      setView('offline');
      return;
    }

    try {
      setLoading(true);

      await loginUser({
        email: email.trim(),
        password,
        rememberMe,
      });

      const currentUser = await getCurrentUser();
      if (!currentUser) {
        throw new Error(uk.auth.profileLoadFailed);
      }
      onAuthenticated(currentUser);
    } catch (error) {
      setAuthError(
        error instanceof ApiError && error.status === 401
          ? uk.auth.invalidCredentials
          : error instanceof Error
            ? error.message
            : uk.auth.loginFailed,
      );
      setView('error');
    } finally {
      setLoading(false);
    }
  }

  function openRecovery() {
    if (loading) return;

    setErrors({});
    setMessage('');
    setCodeSent(false);
    setRecoveryToken('');
    setNewPassword('');
    setView('recovery');
  }

  function returnToLogin() {
    setView('login');
    setErrors({});
    setMessage('');
  }

  async function handleGoogleLogin(credential: string) {
    if (loading || isOffline) return;
    try {
      setLoading(true);
      setMessage('');
      onAuthenticated(await loginWithGoogle(credential, rememberMe));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося увійти через Google.');
    } finally { setLoading(false); }
  }

  async function handleRecovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setMessage('');
    try {
      if (!codeSent) {
        await requestPasswordReset(email.trim());
        setCodeSent(true);
        setMessage('Якщо акаунт існує, код надійде на вашу пошту.');
      } else {
        await resetPassword(email.trim(), recoveryToken.trim(), newPassword);
        setPassword('');
        setNewPassword('');
        setRecoveryToken('');
        setView('login');
        setMessage('Пароль змінено. Увійдіть з новим паролем.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не вдалося відновити пароль.');
    } finally { setLoading(false); }
  }

  return (
    <main className="stellora-page">
      <header className="stellora-header">
        <a className="stellora-brand" href="#home" aria-label="Stellora">
          <img className="brand-star" src={logoIcon} alt="" />
          <span>Stellora</span>
        </a>

        <nav className="stellora-nav" aria-label={uk.navigation.primary}>
          <a href="#home">{uk.actions.backHome}</a>
          <a href="#features">{uk.landing.navFeatures}</a>
          <a href="#about">{uk.landing.navAbout}</a>
        </nav>

        <button
          className="header-register-button"
          type="button"
          onClick={onRegisterClick}
          disabled={loading}
        >
          {uk.auth.register}
        </button>
      </header>

      <div className="stellora-content">
        <div className="stellora-intro" aria-hidden="true" />

        <section
          className={`login-panel ${
            view === 'validation' ? 'validation-panel' : ''
          } ${
            view === 'recovery' ? 'recovery-panel' : ''
          }`}
          aria-labelledby="login-title"
        >
          {(view === 'login' ||
            view === 'validation' ||
            view === 'error' ||
            view === 'offline') && (
            <>
              <div className="login-heading">
                <img className="login-logo-star" src={logoIcon} alt="" />
                <h2 id="login-title">{uk.auth.loginHeading}</h2>
                <p>{uk.auth.loginSubtitle}</p>
              </div>

              {view === 'error' && (
                <div className="auth-status-banner auth-status-error" role="alert">
                  <span className="auth-status-icon">
                    <AlertIcon />
                  </span>
                  <span className="auth-status-copy">
                    <strong>{uk.auth.loginErrorTitle}</strong>
                    <span>{authError}</span>
                  </span>
                </div>
              )}

              {view === 'offline' && (
                <div className="auth-status-banner auth-status-offline" role="alert">
                  <span className="auth-status-icon">
                    <WifiOffIcon />
                  </span>
                  <span className="auth-status-copy">
                    <strong>{uk.auth.offlineTitle}</strong>
                    <span>{uk.auth.offlineDescription}</span>
                  </span>
                </div>
              )}

              <form
                className={`login-form ${
                  view === 'validation' ? 'has-validation-errors' : ''
                }`}
                onSubmit={handleSubmit}
                noValidate
              >
                {view === 'validation' && (
                  <div className="validation-summary" role="alert">
                    <AlertIcon />
                    <span>{uk.auth.checkFields}</span>
                  </div>
                )}

                <div className="login-field-group">
                  <label
                    className={`login-field ${
                      errors.email ? 'field-invalid' : ''
                    } ${loading ? 'is-loading' : ''}`}
                  >
                    <span className="field-icon">
                      <MailIcon />
                    </span>
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder={uk.auth.email}
                      aria-label={uk.auth.email}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        clearFieldError('email');
                      }}
                      disabled={loading}
                    />
                    {errors.email && (
                      <span className="field-alert-icon">
                        <AlertIcon />
                      </span>
                    )}
                  </label>
                  {errors.email && (
                    <p className="field-error-text" id="email-error">
                      <AlertIcon />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>

                <div className="login-field-group">
                  <label
                    className={`login-field ${
                      errors.password ? 'field-invalid' : ''
                    } ${loading ? 'is-loading' : ''}`}
                  >
                    <span className="field-icon">
                      <LockIcon />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      placeholder={uk.auth.password}
                      aria-label={uk.auth.password}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={
                        errors.password ? 'password-error' : undefined
                      }
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        clearFieldError('password');
                      }}
                      disabled={loading}
                    />
                    <button
                      className="password-toggle"
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      disabled={loading}
                      aria-label={
                        showPassword ? uk.auth.hidePassword : uk.auth.showPassword
                      }
                    >
                      {showPassword ? uk.auth.hide : uk.auth.show}
                    </button>
                    {errors.password && (
                      <span className="field-alert-icon">
                        <AlertIcon />
                      </span>
                    )}
                  </label>
                  {errors.password && (
                    <p className="field-error-text" id="password-error">
                      <AlertIcon />
                      <span>{errors.password}</span>
                    </p>
                  )}
                </div>

                <div className="login-options">
                  <label className="remember-option">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) => setRememberMe(event.target.checked)}
                      disabled={loading}
                    />
                    <span>{uk.auth.rememberMe}</span>
                  </label>

                  <button
                    className="text-action"
                    type="button"
                    onClick={openRecovery}
                    disabled={loading}
                  >
                    {uk.auth.forgotPassword}
                  </button>
                </div>

                <button
                  className={`login-submit ${loading ? 'is-loading' : ''}`}
                  type="submit"
                  disabled={loading}
                >
                  {loading && (
                    <span className="login-spinner" aria-hidden="true" />
                  )}
                  <span>
                    {loading
                      ? uk.auth.loadingLogin
                      : view === 'offline'
                        ? uk.actions.tryAgain
                        : uk.auth.login}
                  </span>
                  {view === 'offline' && !loading && (
                    <span className="button-icon">
                      <RefreshIcon />
                    </span>
                  )}
                </button>

                {loading && (
                  <p className="login-loading-hint" role="status">
                    {uk.auth.checkingLogin}
                  </p>
                )}
              </form>

              {message && (
                <p className="form-message form-notice" role="status">
                  {message}
                </p>
              )}

              <div
                className={`other-login ${
                  loading || isOffline ? 'is-loading' : ''
                }`}
              >
                <span className="other-login-divider">{uk.auth.or}</span>

                <GoogleSignInButton disabled={loading || isOffline} onCredential={handleGoogleLogin} />

                <p className="register-hint">
                  {uk.auth.noAccount}
                  <button
                    type="button"
                    onClick={onRegisterClick}
                    disabled={loading}
                  >
                    {uk.auth.register}
                  </button>
                </p>
              </div>
            </>
          )}

          {view === 'recovery' && (
            <div className="recovery-content">
              <div className="recovery-icon-badge">
                <MailIcon />
              </div>

              <h2 id="login-title" className="recovery-title">
                {uk.auth.forgotPassword}
              </h2>

              <p className="recovery-description">
                Введіть email, щоб отримати код відновлення пароля.
              </p>

              <form className="recovery-form" onSubmit={handleRecovery}>
                <label className="recovery-label">Email
                  <input className="recovery-input" type="email" autoComplete="email" value={email}
                    onChange={e => setEmail(e.target.value)} disabled={loading || codeSent} required />
                </label>
                {codeSent && <>
                  <label className="recovery-label">Код з листа
                    <input className="recovery-input" value={recoveryToken} onChange={e => setRecoveryToken(e.target.value)}
                      autoComplete="one-time-code" minLength={64} maxLength={64} required disabled={loading} />
                  </label>
                  <label className="recovery-label">Новий пароль
                    <input className="recovery-input" type="password" autoComplete="new-password" value={newPassword}
                      onChange={e => setNewPassword(e.target.value)} minLength={12} maxLength={128} required disabled={loading} />
                  </label>
                </>}
                <button className="login-submit recovery-submit" type="submit" disabled={loading}>
                  {codeSent ? 'Змінити пароль' : 'Надіслати код'}
                </button>
                {message && <p role="status">{message}</p>}
              </form>
              <button
                disabled={loading}
                className="login-submit recovery-submit"
                type="button"
                onClick={returnToLogin}
              >
                {uk.auth.returnToLogin}
              </button>

              
              <div className="security-hint">
                <span>
                  {uk.auth.rememberPassword}<br />
                  {uk.auth.goalsWaiting}
                </span>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
