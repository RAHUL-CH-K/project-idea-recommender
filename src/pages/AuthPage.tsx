import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { ACADEMIC_YEARS } from '../data/seedData.ts';
import {
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  sendPasswordResetEmail,
  type AuthActionResult,
} from '../services/authService.ts';
import type { AcademicYear } from '../types/index.ts';
import { APPLE_SPRING, SAAS_EASE } from '../utils/motionTokens.ts';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  onBackToLanding: () => void;
  onAuthSuccess: (result: AuthActionResult) => Promise<void>;
}

function getInitialOAuthError(): string | null {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const oauthError =
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error');
  return oauthError ? oauthError.replace(/\+/g, ' ') : null;
}

export function AuthPage({
  initialMode,
  onBackToLanding,
  onAuthSuccess,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    getInitialOAuthError(),
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regUniversity, setRegUniversity] = useState('');
  const [regDepartment, setRegDepartment] = useState('Computer Science');
  const [regYear, setRegYear] = useState<AcademicYear>('3rd Year');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const [resetEmail, setResetEmail] = useState('');

  const handleModeSwitch = (nextMode: 'login' | 'register' | 'reset') => {
    setMode(nextMode);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(loginEmail.trim())) {
      setErrorMessage('Please enter a valid student email address.');
      return;
    }
    if (!loginPassword) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginWithEmail({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      await onAuthSuccess(result);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to sign in right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (regName.trim().length < 2) {
      setErrorMessage('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(regEmail.trim())) {
      setErrorMessage('Please enter a valid student email address.');
      return;
    }
    if (regUniversity.trim().length < 2) {
      setErrorMessage('Please enter your university or college name.');
      return;
    }
    if (regPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Passwords do not match. Please verify both fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerWithEmail({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        university: regUniversity.trim(),
        academicYear: regYear,
        department: regDepartment.trim() || 'Computer Science',
      });

      if (result.requiresEmailConfirmation) {
        setInfoMessage(result.message);
        setLoginEmail(regEmail.trim());
        setMode('login');
      } else {
        await onAuthSuccess(result);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to create account right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(resetEmail.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      await sendPasswordResetEmail(resetEmail.trim());
      setInfoMessage(
        'If an account exists for this email, a password reset link has been sent.',
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to send reset email right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to start Google sign-in. Please try again.',
      );
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08080B] text-slate-50">
      <header className="border-b border-white/[0.07] bg-[#08080B]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex items-center gap-2.5 font-display text-sm font-semibold tracking-tight text-white hover:text-zinc-200 whitespace-nowrap"
          >
            <BrandMark />
            <span>Project Idea Recommender</span>
          </button>

          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 transition-colors hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-lg flex-col px-4 py-12 sm:px-6 lg:py-16">
        <div className="text-center">
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {mode === 'reset'
              ? 'Reset your password'
              : mode === 'register'
                ? 'Create your student workspace'
                : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {mode === 'reset'
              ? 'Enter your university email and we will send you a recovery link.'
              : 'Find projects matched to your skills, interests, and semester timeline.'}
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: SAAS_EASE }}
          className="saas-card mt-8 p-6 sm:p-8"
        >
          {mode !== 'reset' && (
            <>
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#0B0B10] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => handleModeSwitch('login')}
                  className={`relative rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === 'login' ? 'text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {mode === 'login' && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={APPLE_SPRING}
                      className="absolute inset-0 rounded-lg border border-violet-500/35 bg-violet-500/15"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">Student Sign In</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => handleModeSwitch('register')}
                  className={`relative rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === 'register' ? 'text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {mode === 'register' && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={APPLE_SPRING}
                      className="absolute inset-0 rounded-lg border border-violet-500/35 bg-violet-500/15"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">Student Registration</span>
                </button>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isGoogleLoading || isSubmitting}
                  className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-white/[0.1] bg-[#0B0B10] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/[0.2] hover:bg-[#191922] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isGoogleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-violet-400" aria-hidden="true" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                      />
                    </svg>
                  )}
                  <span>Continue with Google</span>
                </button>
              </div>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/[0.08]" />
                <span className="text-[11px] text-zinc-500">or with university email</span>
                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>
            </>
          )}

          <AnimatePresence mode="wait">
            {errorMessage && (
              <motion.div
                key="auth-error"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mb-4 rounded-lg border border-red-500/35 bg-red-950/30 px-4 py-3 text-xs text-red-200"
              >
                {errorMessage}
              </motion.div>
            )}

            {infoMessage && (
              <motion.div
                key="auth-info"
                role="status"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mb-4 rounded-lg border border-emerald-500/35 bg-emerald-950/30 px-4 py-3 text-xs text-emerald-200"
              >
                {infoMessage}
              </motion.div>
            )}
          </AnimatePresence>

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-zinc-300">
                  Student Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-zinc-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="block text-xs font-medium text-zinc-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(loginEmail);
                      handleModeSwitch('reset');
                    }}
                    className="text-[11px] font-medium text-violet-400 hover:text-violet-300"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-zinc-600"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isGoogleLoading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Sign In to Workspace</span>
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-medium text-zinc-300">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Jordan Patel"
                    className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-zinc-600"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-zinc-300">
                    Student Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="jordan.patel@university.edu"
                    className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-zinc-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-university" className="block text-xs font-medium text-zinc-300">
                  University / Institution
                </label>
                <input
                  id="reg-university"
                  type="text"
                  required
                  value={regUniversity}
                  onChange={(e) => setRegUniversity(e.target.value)}
                  placeholder="University of California, Berkeley"
                  className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-zinc-600"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-year" className="block text-xs font-medium text-zinc-300">
                    Academic Year
                  </label>
                  <select
                    id="reg-year"
                    value={regYear}
                    onChange={(e) => setRegYear(e.target.value as AcademicYear)}
                    className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm"
                  >
                    {ACADEMIC_YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="reg-department" className="block text-xs font-medium text-zinc-300">
                    Department
                  </label>
                  <input
                    id="reg-department"
                    type="text"
                    required
                    value={regDepartment}
                    onChange={(e) => setRegDepartment(e.target.value)}
                    className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-medium text-zinc-300">
                    Password (min. 8 chars)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create a password"
                    className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-zinc-600"
                  />
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-medium text-zinc-300">
                    Confirm Password
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-zinc-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isGoogleLoading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Create Student Account</span>
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="reset-email" className="block text-xs font-medium text-zinc-300">
                  Account Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="saas-input mt-1.5 w-full px-3.5 py-2.5 text-sm placeholder:text-zinc-600"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition-all hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Send Recovery Link</span>
              </button>

              <button
                type="button"
                onClick={() => handleModeSwitch('login')}
                className="w-full text-center text-xs font-medium text-zinc-400 hover:text-white"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </motion.div>
      </main>
    </div>
  );
}
