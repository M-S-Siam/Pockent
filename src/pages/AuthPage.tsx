import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, ShieldCheck, Wallet } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { usePreferences } from '../contexts/LanguageContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

type AuthMode = 'login' | 'signup' | 'reset';

const AUTH_COPY = {
  en: {
    subtitle: 'A complete financial companion for every university student.',
    login: 'Log In',
    signup: 'Sign Up',
    resetTitle: 'Reset your password',
    fullName: 'Full Name',
    email: 'Email',
    password: 'Password',
    createAccount: 'Create Student Account',
    sendReset: 'Send Reset Link',
    forgot: 'Forgot password?',
    backToLogin: 'Back to Log In',
    pleaseWait: 'Please wait...',
    privacy: 'Private by design. Only you can access your financial records.',
    signupSuccess: 'Account created! If email confirmation is enabled, check your inbox.',
    resetSuccess: 'Password reset instructions sent to your email.',
  },
  bn: {
    subtitle: 'প্রতিটি বিশ্ববিদ্যালয় শিক্ষার্থীর জন্য সম্পূর্ণ আর্থিক সঙ্গী।',
    login: 'লগইন',
    signup: 'সাইন আপ',
    resetTitle: 'পাসওয়ার্ড রিসেট করুন',
    fullName: 'পুরো নাম',
    email: 'ইমেইল',
    password: 'পাসওয়ার্ড',
    createAccount: 'স্টুডেন্ট অ্যাকাউন্ট খুলুন',
    sendReset: 'রিসেট লিংক পাঠান',
    forgot: 'পাসওয়ার্ড ভুলে গেছেন?',
    backToLogin: 'লগইনে ফিরে যান',
    pleaseWait: 'অপেক্ষা করুন...',
    privacy: 'সম্পূর্ণ ব্যক্তিগত। আপনার আর্থিক তথ্য শুধু আপনিই দেখতে পারবেন।',
    signupSuccess: 'অ্যাকাউন্ট তৈরি হয়েছে! ইমেইল কনফার্মেশন চালু থাকলে ইনবক্স চেক করুন।',
    resetSuccess: 'আপনার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।',
  },
} as const;

function friendlyAuthError(message: string, lang: 'en' | 'bn'): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return lang === 'bn'
      ? 'ইমেইল বা পাসওয়ার্ড ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      : 'Wrong email or password. Please check and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return lang === 'bn'
      ? 'লগইন করার আগে অনুগ্রহ করে আপনার ইমেইল ইনবক্স থেকে অ্যাকাউন্ট কনফার্ম করুন।'
      : 'Please confirm your email from your inbox before logging in.';
  }
  if (lower.includes('user already registered')) {
    return lang === 'bn'
      ? 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। অনুগ্রহ করে লগইন করুন।'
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
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: redirectUrl,
          },
        });
        if (signUpError) throw signUpError;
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

  return (
    <div className="pockent-ambient min-h-[100svh] overscroll-none flex flex-col justify-center px-4 py-4 relative">
      {/* Top-Right Language Toggle */}
      <button
        type="button"
        onClick={toggleLang}
        className="absolute top-3.5 right-4 px-3 py-1.5 rounded-xl text-xs font-medium glass-card text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
      >
        {lang === 'en' ? 'বাংলা' : 'EN'}
      </button>

      <div className="w-full max-w-md mx-auto space-y-4">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25">
            <Wallet className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-main)] tracking-tight">Pockent</h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">{copy.subtitle}</p>
        </div>

        {!isSupabaseConfigured && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Supabase Connection Required</span>
            </div>
            <p className="leading-relaxed">
              Copy <code>.env.example</code> to <code>.env</code> and add{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
            </p>
          </div>
        )}

        <Card className="p-5 sm:p-7 space-y-5">
          {mode === 'reset' ? (
            <div className="text-center">
              <h2 className="text-base font-semibold text-[var(--text-main)]">{copy.resetTitle}</h2>
            </div>
          ) : (
            <div className="flex rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] p-1">
              {(['login', 'signup'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m);
                    setError(null);
                    setMessage(null);
                  }}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    mode === m
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {m === 'login' ? copy.login : copy.signup}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <Input
                label={copy.fullName}
                type="text"
                autoComplete="name"
                placeholder="e.g. Shahariar Siam"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            )}

            <Input
              label={copy.email}
              type="email"
              autoComplete="email"
              placeholder="student@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {mode !== 'reset' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--text-muted)]">
                  {copy.password}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                    className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl transition-colors placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:ring-2 focus:ring-sky-400/30 focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{message}</span>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? copy.pleaseWait
                : mode === 'login'
                  ? copy.login
                  : mode === 'signup'
                    ? copy.createAccount
                    : copy.sendReset}
            </Button>
          </form>

          <div className="text-center">
            {mode === 'login' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError(null);
                  setMessage(null);
                }}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                {copy.forgot}
              </button>
            ) : mode === 'reset' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setMessage(null);
                }}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                {copy.backToLogin}
              </button>
            ) : null}
          </div>
        </Card>

        <p className="text-center text-xs text-[var(--text-muted)] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>{copy.privacy}</span>
        </p>
      </div>
    </div>
  );
}
