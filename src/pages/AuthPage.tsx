import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';
import { usePreferences } from '../contexts/LanguageContext';
import { StudentWalkAnimation } from '../components/ui/StudentWalkAnimation';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type AuthMode = 'login' | 'signup' | 'reset';

const AUTH_COPY = {
  en: {
    welcome: 'Welcome Back',
    createTitle: 'Create account',
    resetTitle: 'Reset password',
    subtitle: 'Own your campus life, one taka at a time.',
    fullName: 'Full name',
    email: 'Email address',
    password: 'Password',
    continueEmail: 'Log In',
    createAccount: 'Create Account',
    sendReset: 'Send Reset Link',
    forgot: 'Forgot password?',
    noAccount: "Don't have an account?",
    haveAccount: 'Already have an account?',
    signupLink: 'Sign Up',
    loginLink: 'Log In',
    backToLogin: 'Back to Log In',
    pleaseWait: 'Please wait...',
    agreePrefix: "By continuing, you agree to Pockent's",
    termsLabel: 'Terms',
    andWord: '&',
    privacyLabel: 'Privacy Policy',
    signupSuccess: 'Welcome to Pockent! We’ve sent a verification link to your email.',
    resetSuccess: 'Password reset instructions sent to your email.',
  },
  bn: {
    welcome: 'স্বাগতম',
    createTitle: 'নতুন অ্যাকাউন্ট',
    resetTitle: 'পাসওয়ার্ড রিসেট',
    subtitle: 'ক্যাম্পাস জীবনের হিসাব রাখো নিজের হাতে।',
    fullName: 'তোমার নাম',
    email: 'ইমেইল',
    password: 'পাসওয়ার্ড',
    continueEmail: 'লগইন',
    createAccount: 'অ্যাকাউন্ট খুলুন',
    sendReset: 'রিসেট লিংক পাঠান',
    forgot: 'পাসওয়ার্ড ভুলে গেছো?',
    noAccount: 'অ্যাকাউন্ট নেই?',
    haveAccount: 'আগেই অ্যাকাউন্ট আছে?',
    signupLink: 'সাইন আপ',
    loginLink: 'লগইন',
    backToLogin: 'লগইনে ফিরে যাও',
    pleaseWait: 'অপেক্ষা করো...',
    agreePrefix: 'চালিয়ে যাওয়ার মাধ্যমে তুমি Pockent-এর',
    termsLabel: 'শর্তাবলি',
    andWord: 'ও',
    privacyLabel: 'প্রাইভেসি নীতিমালায় সম্মত হচ্ছো',
    signupSuccess: 'Pockent-এ স্বাগতম! তোমার ইমেইলে একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে।',
    resetSuccess: 'তোমার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।',
  },
} as const;

function friendlyAuthError(message: string, lang: 'en' | 'bn'): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return lang === 'bn'
      ? 'ইমেইল বা পাসওয়ার্ড ভুল হয়েছে। আবার চেষ্টা করো।'
      : 'Wrong email or password. Please check and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return lang === 'bn'
      ? 'লগইন করার আগে ইনবক্স থেকে ইমেইল কনফার্ম করো।'
      : 'Please confirm your email from your inbox before logging in.';
  }
  if (lower.includes('user already registered')) {
    return lang === 'bn'
      ? 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। লগইন করো।'
      : 'An account with this email already exists. Try logging in.';
  }
  return message;
}

export function AuthPage() {
  const { lang, toggleLang } = usePreferences();
  const copy = AUTH_COPY[lang];

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!isSupabaseConfigured) {
      setError('Supabase is not configured yet. Please add your credentials to .env first.');
      return;
    }

    setLoading(true);
    try {
      const redirectUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
      } else if (mode === 'signup') {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: redirectUrl,
          },
        });
        if (signUpError) throw signUpError;
        if (
          signUpData.user &&
          Array.isArray(signUpData.user.identities) &&
          signUpData.user.identities.length === 0
        ) {
          throw new Error('User already registered');
        }
        setMessage(copy.signupSuccess);
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: redirectUrl,
        });
        if (resetError) throw resetError;
        setMessage(copy.resetSuccess);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Authentication failed. Please try again.';
      setError(friendlyAuthError(raw, lang));
    } finally {
      setLoading(false);
    }
  };

  const heading =
    mode === 'login' ? copy.welcome : mode === 'signup' ? copy.createTitle : copy.resetTitle;

  return (
    <div className="h-[100svh] overflow-hidden overscroll-none touch-none bg-[#050811] text-slate-50 flex flex-col items-center">
      <div className="w-full max-w-md h-[100svh] flex flex-col justify-between relative">
        {/* Top-Right Language Toggle */}
        <button
          type="button"
          onClick={toggleLang}
          className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-full text-xs font-medium bg-black/45 backdrop-blur-md border border-white/15 text-slate-200 hover:bg-black/65 cursor-pointer"
        >
          {lang === 'en' ? 'বাংলা' : 'EN'}
        </button>

        {/* Full-Bleed Hero Banner With Smooth Bottom Fade */}
        <div className="relative w-full h-[37svh] min-h-[250px] max-h-[340px] overflow-hidden shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}login-hero.jpg`}
            alt="Pockent Student"
            decoding="sync"
            fetchPriority="high"
            className="w-full h-full object-cover object-[center_45%] contrast-[1.06] saturate-[1.12]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent from-45% via-[#050811]/60 via-78% to-[#050811]" />

          {/* Heading overlapping the fade */}
          <div className="absolute bottom-3 inset-x-0 px-6 text-center space-y-1">
            {mode === 'login' && lang === 'en' ? (
              <h1
                style={{ fontFamily: "'Playfair Display', serif", fontStyle: 'italic' }}
                className="text-3xl sm:text-4xl font-bold tracking-tight text-white"
              >
                Welcome{' '}
                <span className="bg-gradient-to-r from-sky-400 to-indigo-400 bg-clip-text text-transparent">
                  Back
                </span>
              </h1>
            ) : (
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {heading}
              </h1>
            )}
            <p className="text-xs font-medium text-amber-300/90 tracking-wide">{copy.subtitle}</p>
          </div>
        </div>

        {/* Cardless Minimal Form with Flowing Silk-Ribbon Backdrop */}
        <div className="flex-1 flex flex-col justify-evenly px-6 pb-5 pt-2 relative overflow-hidden">
          {/* Flowing Glowing Silk-Ribbon Pattern (non-interactive) */}
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="absolute -top-8 -right-12 w-56 h-56 rounded-full bg-sky-500/10 blur-3xl" />
            <div className="absolute bottom-4 -left-12 w-52 h-52 rounded-full bg-orange-500/10 blur-3xl" />
            <svg
              viewBox="0 0 400 500"
              preserveAspectRatio="none"
              className="w-full h-full opacity-50"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="pk-ribbon-1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
                  <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.85" />
                  <stop offset="68%" stopColor="#818cf8" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#c084fc" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="pk-ribbon-2" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fb923c" stopOpacity="0" />
                  <stop offset="45%" stopColor="#fb923c" stopOpacity="0.75" />
                  <stop offset="75%" stopColor="#a855f7" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </linearGradient>
                <filter id="pk-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="6" result="blur" />
                </filter>
              </defs>

              {/* Soft glow under-strokes */}
              <path
                d="M 420 20 C 290 95, 340 245, 165 325 C 40 382, -20 435, -30 510"
                fill="none"
                stroke="url(#pk-ribbon-1)"
                strokeWidth="12"
                filter="url(#pk-glow)"
                opacity="0.55"
              />
              <path
                d="M 410 155 C 275 215, 295 345, 120 410 C 30 442, -10 475, -25 510"
                fill="none"
                stroke="url(#pk-ribbon-2)"
                strokeWidth="10"
                filter="url(#pk-glow)"
                opacity="0.45"
              />

              {/* Crisp razor-sharp silk highlights */}
              <path
                d="M 420 20 C 290 95, 340 245, 165 325 C 40 382, -20 435, -30 510"
                fill="none"
                stroke="url(#pk-ribbon-1)"
                strokeWidth="1.4"
              />
              <path
                d="M 425 46 C 305 118, 348 260, 178 338 C 58 394, 0 445, -15 512"
                fill="none"
                stroke="url(#pk-ribbon-1)"
                strokeWidth="0.7"
                opacity="0.55"
              />
              <path
                d="M 410 155 C 275 215, 295 345, 120 410 C 30 442, -10 475, -25 510"
                fill="none"
                stroke="url(#pk-ribbon-2)"
                strokeWidth="1.2"
              />
            </svg>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 relative z-10">
            {!isSupabaseConfigured && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env</span>
              </div>
            )}

            {mode === 'signup' && (
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoComplete="name"
                  placeholder={copy.fullName}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full min-h-[48px] pl-11 pr-4 text-sm text-white bg-white/[0.06] border border-white/10 rounded-2xl placeholder:text-slate-400 focus:outline-none focus:border-sky-400/70 focus:bg-white/[0.08]"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                autoComplete="email"
                placeholder={copy.email}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full min-h-[48px] pl-11 pr-4 text-sm text-white bg-white/[0.06] border border-white/10 rounded-2xl placeholder:text-slate-400 focus:outline-none focus:border-sky-400/70 focus:bg-white/[0.08]"
              />
            </div>

            {mode !== 'reset' && (
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={copy.password}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                  className="w-full min-h-[48px] pl-11 pr-11 text-sm text-white bg-white/[0.06] border border-white/10 rounded-2xl placeholder:text-slate-400 focus:outline-none focus:border-sky-400/70 focus:bg-white/[0.08]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            )}

            {mode === 'login' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-xs text-slate-400 hover:text-sky-400 cursor-pointer"
                >
                  {copy.forgot}
                </button>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{message}</span>
              </div>
            )}

            <div className="pt-1 flex justify-center">
              <button
                type="submit"
                disabled={loading}
                className="w-56 min-h-[44px] px-8 rounded-full backdrop-blur-xl bg-sky-500/15 border border-sky-400/35 text-sky-100 text-sm font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_24px_rgba(56,189,248,0.18)] hover:bg-sky-500/25 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
              >
                {loading
                  ? copy.pleaseWait
                  : mode === 'login'
                    ? copy.continueEmail
                    : mode === 'signup'
                      ? copy.createAccount
                      : copy.sendReset}
              </button>
            </div>
          </form>

          {/* Walking Student Micro-Animation + Bottom Switcher */}
          <div className="pt-2 space-y-2 text-center relative z-10">
            <StudentWalkAnimation />

            {mode === 'login' ? (
              <p className="text-xs text-slate-400">
                {copy.noAccount}{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  {copy.signupLink}
                </button>
              </p>
            ) : mode === 'signup' ? (
              <p className="text-xs text-slate-400">
                {copy.haveAccount}{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  {copy.loginLink}
                </button>
              </p>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                {copy.backToLogin}
              </button>
            )}

            <p className="text-[11px] text-slate-400 leading-relaxed">
              {copy.agreePrefix}{' '}
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="text-slate-200 font-medium hover:text-sky-400 cursor-pointer"
              >
                {copy.termsLabel}
              </button>{' '}
              {copy.andWord}{' '}
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="text-slate-200 font-medium hover:text-sky-400 cursor-pointer"
              >
                {copy.privacyLabel}
              </button>
            </p>
          </div>
        </div>
      </div>

      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLegalModal(null);
          }}
        >
          <div className="w-full max-w-sm glass-card rounded-3xl p-5 space-y-3 text-left">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {legalModal === 'terms' ? 'Terms of Use' : 'Privacy Policy'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {legalModal === 'terms'
                ? 'Pockent is a free student financial companion. You own all records you enter and can export or delete your data anytime.'
                : 'Your financial records are strictly private to your account using PostgreSQL Row Level Security. We never share, sell, or expose your data to parents or third parties.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
