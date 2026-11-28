import { useState, type FormEvent } from 'react';
import { GraduationCap, Wallet } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { supabase } from '../lib/supabase';

const DEGREE_TYPES = [
  'B.Sc.',
  'B.B.A.',
  'B.A.',
  'B.S.S.',
  'B.Com.',
  'LL.B.',
  'M.Sc.',
  'M.B.A.',
  'M.A.',
  'Diploma / Other',
];

export function OnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { lang, toggleLang } = usePreferences();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [currency, setCurrency] = useState(profile?.currency || 'BDT');
  const [universityName, setUniversityName] = useState('');
  const [department, setDepartment] = useState('');
  const [degreeType, setDegreeType] = useState('B.Sc.');
  const [durationYears, setDurationYears] = useState('4');
  const [semesterStructure, setSemesterStructure] = useState('Bi-semester');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (!universityName.trim() || !department.trim()) {
      setError(
        lang === 'bn'
          ? 'অনুগ্রহ করে বিশ্ববিদ্যালয় ও ডিপার্টমেন্টের নাম লিখো।'
          : 'Please enter both your university name and department.'
      );
      return;
    }

    setLoading(true);
    try {
      const { error: profileError } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name: fullName.trim(),
        currency,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      });

      if (profileError) throw profileError;

      const { error: progError } = await supabase.from('academic_programs').insert({
        user_id: user.id,
        university_name: universityName.trim(),
        department: department.trim(),
        program_name: degreeType,
        duration_years: Number.parseInt(durationYears, 10) || 4,
        semester_structure: semesterStructure,
      });
      if (progError) throw progError;

      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save onboarding details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pockent-ambient h-[100svh] overflow-hidden overscroll-none flex flex-col justify-center px-4 py-3 relative">
      <button
        type="button"
        onClick={toggleLang}
        className="absolute top-3 right-4 px-3 py-1 rounded-full text-xs font-medium glass-card text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
      >
        {lang === 'en' ? 'বাংলা' : 'EN'}
      </button>

      <div className="w-full max-w-lg mx-auto space-y-2.5">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-2xl bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25">
            <Wallet className="w-4 h-4" />
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-[var(--text-main)] tracking-tight">
            {lang === 'bn' ? 'Pockent-এ স্বাগতম' : 'Welcome to Pockent'}
          </h1>
          <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">
            {lang === 'bn'
              ? 'তোমার একাডেমিক প্রোফাইলটি সেট করে নাও।'
              : 'Set up your student profile to get started.'}
          </p>
        </div>

        <Card className="p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <Input
              label={lang === 'bn' ? 'তোমার নাম' : 'Your Name'}
              type="text"
              placeholder={lang === 'bn' ? 'তোমার পুরো নাম লিখো' : 'Enter your full name'}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="!min-h-[38px] !py-1.5"
            />

            <div className="space-y-1">
              <label htmlFor="currency" className="block text-xs font-medium text-[var(--text-muted)]">
                {lang === 'bn' ? 'কারেন্সি' : 'Primary Currency'}
              </label>
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full min-h-[38px] px-3.5 py-1.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl focus:outline-none focus:border-sky-400"
              >
                <option value="BDT" className="bg-slate-900">BDT (৳) — Bangladeshi Taka</option>
                <option value="USD" className="bg-slate-900">USD ($) — US Dollar</option>
              </select>
            </div>

            <div className="pt-2 border-t border-[var(--border-glass)] space-y-2.5">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--text-main)]">
                <GraduationCap className="w-4 h-4 text-sky-400" />
                <span>{lang === 'bn' ? 'বিশ্ববিদ্যালয়ের তথ্য' : 'University Details'}</span>
              </div>

              <Input
                label={lang === 'bn' ? 'বিশ্ববিদ্যালয়ের নাম' : 'University Name'}
                type="text"
                placeholder={lang === 'bn' ? 'তোমার বিশ্ববিদ্যালয়ের নাম লিখো' : 'Enter your university name'}
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
                required
                className="!min-h-[38px] !py-1.5"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  label={lang === 'bn' ? 'ডিপার্টমেন্ট' : 'Department'}
                  type="text"
                  placeholder={lang === 'bn' ? 'ডিপার্টমেন্টের নাম' : 'Enter department'}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                  className="!min-h-[38px] !py-1.5"
                />

                <div className="space-y-1">
                  <label htmlFor="degree-type" className="block text-xs font-medium text-[var(--text-muted)]">
                    {lang === 'bn' ? 'ডিগ্রি' : 'Degree Type'}
                  </label>
                  <select
                    id="degree-type"
                    value={degreeType}
                    onChange={(e) => setDegreeType(e.target.value)}
                    className="w-full min-h-[38px] px-3.5 py-1.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl focus:outline-none focus:border-sky-400"
                  >
                    {DEGREE_TYPES.map((d) => (
                      <option key={d} value={d} className="bg-slate-900">
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="duration" className="block text-xs font-medium text-[var(--text-muted)]">
                    {lang === 'bn' ? 'মেয়াদ' : 'Degree Duration'}
                  </label>
                  <select
                    id="duration"
                    value={durationYears}
                    onChange={(e) => setDurationYears(e.target.value)}
                    className="w-full min-h-[38px] px-3.5 py-1.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
                  >
                    <option value="4" className="bg-slate-900">4 Years</option>
                    <option value="5" className="bg-slate-900">5 Years</option>
                    <option value="3" className="bg-slate-900">3 Years</option>
                    <option value="2" className="bg-slate-900">2 Years (Masters)</option>
                    <option value="1" className="bg-slate-900">1 Year (Masters)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="structure" className="block text-xs font-medium text-[var(--text-muted)]">
                    {lang === 'bn' ? 'সেমিস্টার পদ্ধতি' : 'Semester Structure'}
                  </label>
                  <select
                    value={semesterStructure}
                    id="structure"
                    onChange={(e) => setSemesterStructure(e.target.value)}
                    className="w-full min-h-[38px] px-3.5 py-1.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
                  >
                    <option value="Bi-semester" className="bg-slate-900">Bi-semester (2 / year)</option>
                    <option value="Tri-semester" className="bg-slate-900">Tri-semester (3 / year)</option>
                    <option value="Yearly" className="bg-slate-900">Yearly / Annual</option>
                    <option value="Custom" className="bg-slate-900">Custom</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                {error}
              </p>
            )}

            <div className="pt-1 flex justify-center">
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-64 min-h-[42px] px-8 rounded-full backdrop-blur-xl bg-sky-500/15 border border-sky-400/35 text-sky-100 text-sm font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_24px_rgba(56,189,248,0.18)] hover:bg-sky-500/25 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
              >
                {loading
                  ? lang === 'bn'
                    ? 'সেভ হচ্ছে...'
                    : 'Saving...'
                  : lang === 'bn'
                    ? 'ড্যাশবোর্ডে যাও'
                    : 'Continue to Dashboard'}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
