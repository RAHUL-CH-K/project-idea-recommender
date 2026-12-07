import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { ACADEMIC_YEARS } from '../data/seedData.ts';
import {
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  type AuthActionResult,
} from '../services/authService.ts';
import type { AcademicYear } from '../types/index.ts';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  onBackToLanding: () => void;
  onAuthSuccess: (result: AuthActionResult) => Promise<void>;
}

export function AuthPage({
  initialMode,
  onBackToLanding,
  onAuthSuccess,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regUniversity, setRegUniversity] = useState('');
  const [regDepartment, setRegDepartment] = useState('Computer Science');
  const [regYear, setRegYear] = useState<AcademicYear>('3rd Year');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const handleModeSwitch = (nextMode: 'login' | 'register') => {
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
    <div className="min-h-screen bg-[#080D18] text-slate-100">
      <header className="border-b border-[#1E2B45] bg-[#080D18]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackToLanding}
            className="font-display text-lg font-semibold tracking-tight text-slate-100 hover:text-white whitespace-nowrap"
          >
            Project Idea Recommender
          </button>

          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-12 lg:px-8 lg:py-16">
        {/* Left Explanatory Context */}
        <div className="lg:col-span-5">
          <p className="text-sm font-medium text-blue-400">Student Access · Supabase Auth</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
            Sign in to calibrate project matches for your semester
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Create your student account with email and password or continue with Google
            to explore the 50-project Supabase catalog, analyze skill gaps, track
            roadmaps, and collaborate with peers.
          </p>

          <div className="mt-8 rounded-xl border border-[#1E2B45] bg-[#11192B] p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Persistent Supabase Session
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Authentication is powered by Supabase Auth. Your session remains active
                  across page refreshes, and your Dashboard, Recommendations, Profile, and
                  Team Collaboration views are protected from unauthenticated access.
                </p>
              </div>
            </div>

            <ul className="mt-5 space-y-2 border-t border-[#1E2B45] pt-5 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>Email &amp; password registration and sign-in</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>Google OAuth single sign-on support</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>Automatic session restore and protected workspace routes</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Auth Form Panel */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl border border-[#1E2B45] bg-[#11192B] p-6 sm:p-8 lg:col-span-7"
        >
          {/* Segmented Mode Control */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 rounded-lg border border-[#1E2B45] bg-[#0B1221] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => handleModeSwitch('login')}
              className={`rounded-md py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-[#162038] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Student Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => handleModeSwitch('register')}
              className={`rounded-md py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-[#162038] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Student Registration
            </button>
          </div>

          {/* Google OAuth Login */}
          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isGoogleLoading || isSubmitting}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#243452] bg-[#0B1221] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#344A75] hover:bg-[#131D33] hover:text-white disabled:opacity-60"
            >
              {isGoogleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-400" aria-hidden="true" />
              ) : (
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                  />
                </svg>
              )}
              <span>
                {isGoogleLoading ? 'Redirecting to Google...' : 'Continue with Google'}
              </span>
            </button>
          </div>

          <div className="my-6 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#1E2B45]" />
            <span className="text-xs text-slate-400">or continue with university email</span>
            <div className="h-px flex-1 bg-[#1E2B45]" />
          </div>

          {infoMessage && (
            <div
              role="status"
              className="mb-5 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200"
            >
              {infoMessage}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-200"
            >
              {errorMessage}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-slate-300"
                >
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
                  className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-300"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isGoogleLoading}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{isSubmitting ? 'Signing In...' : 'Sign In to Workspace'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Jordan Patel"
                    className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Student Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="jordan.patel@university.edu"
                    className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-university"
                  className="block text-xs font-medium text-slate-300"
                >
                  University / Institution
                </label>
                <input
                  id="reg-university"
                  type="text"
                  required
                  value={regUniversity}
                  onChange={(e) => setRegUniversity(e.target.value)}
                  placeholder="University of California, Berkeley"
                  className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-year"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Academic Year
                  </label>
                  <select
                    id="reg-year"
                    value={regYear}
                    onChange={(e) => setRegYear(e.target.value as AcademicYear)}
                    className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {ACADEMIC_YEARS.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="reg-department"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Department
                  </label>
                  <input
                    id="reg-department"
                    type="text"
                    required
                    value={regDepartment}
                    onChange={(e) => setRegDepartment(e.target.value)}
                    placeholder="Computer Science"
                    className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Password (min. 8 characters)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create a password"
                    className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="mt-1.5 w-full rounded-lg border border-[#243452] bg-[#0B1221] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isGoogleLoading}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{isSubmitting ? 'Creating Student Account...' : 'Create Student Account'}</span>
              </button>
            </form>
          )}
        </motion.div>
      </main>
    </div>
  );
}
