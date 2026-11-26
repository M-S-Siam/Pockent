import { useState, type FormEvent } from 'react';
import { GraduationCap, Wallet } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export function OnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [currency, setCurrency] = useState(profile?.currency || 'BDT');
  const [universityName, setUniversityName] = useState('');
  const [department, setDepartment] = useState('');
  const [programName, setProgramName] = useState('');
  const [durationYears, setDurationYears] = useState('4');
  const [semesterStructure, setSemesterStructure] = useState('Tri-semester');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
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

      if (universityName.trim()) {
        const { error: progError } = await supabase.from('academic_programs').insert({
          user_id: user.id,
          university_name: universityName.trim(),
          department: department.trim(),
          program_name: programName.trim() || 'Undergraduate',
          duration_years: Number.parseInt(durationYears, 10) || 4,
          semester_structure: semesterStructure,
        });
        if (progError) throw progError;
      }

      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save onboarding details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pockent-ambient min-h-screen flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-lg mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25">
            <Wallet className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-main)] tracking-tight">
            Welcome to Pockent
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Let&apos;s set up your profile in under a minute.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Your Name"
              type="text"
              placeholder="e.g. Shahariar Siam"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />

            <div className="space-y-1.5">
              <label htmlFor="currency" className="block text-xs font-medium text-[var(--text-muted)]">
                Primary Currency
              </label>
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl focus:outline-none focus:border-sky-400"
              >
                <option value="BDT" className="bg-slate-900">BDT (৳) — Bangladeshi Taka</option>
                <option value="USD" className="bg-slate-900">USD ($) — US Dollar</option>
              </select>
            </div>

            <div className="pt-3 border-t border-[var(--border-glass)] space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-main)]">
                <GraduationCap className="w-4 h-4 text-sky-400" />
                <span>University Details (Optional)</span>
              </div>

              <Input
                label="University Name"
                type="text"
                placeholder="e.g. AIUB, BRACU, NSU, Daffodil..."
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Department"
                  type="text"
                  placeholder="e.g. CSE / EEE"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
                <Input
                  label="Program"
                  type="text"
                  placeholder="e.g. B.Sc. Engineering"
                  value={programName}
                  onChange={(e) => setProgramName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="duration" className="block text-xs font-medium text-[var(--text-muted)]">
                    Degree Duration
                  </label>
                  <select
                    id="duration"
                    value={durationYears}
                    onChange={(e) => setDurationYears(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
                  >
                    <option value="4" className="bg-slate-900">4 Years</option>
                    <option value="3" className="bg-slate-900">3 Years</option>
                    <option value="5" className="bg-slate-900">5 Years</option>
                    <option value="2" className="bg-slate-900">2 Years (Masters)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="structure" className="block text-xs font-medium text-[var(--text-muted)]">
                    Semester Structure
                  </label>
                  <select
                    id="structure"
                    value={semesterStructure}
                    onChange={(e) => setSemesterStructure(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
                  >
                    <option value="Tri-semester" className="bg-slate-900">Tri-semester (3 / year)</option>
                    <option value="Bi-semester" className="bg-slate-900">Bi-semester (2 / year)</option>
                    <option value="Custom" className="bg-slate-900">Custom</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Saving...' : 'Continue to Dashboard'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
