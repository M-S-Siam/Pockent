import { useEffect, useState, type FormEvent } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { parseAmountToPaisa } from '../lib/money';
import { supabase } from '../lib/supabase';

export function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { t, lang, toggleLang, theme, toggleTheme } = usePreferences();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  // Optional Daily Cash Log
  const [openingCash, setOpeningCash] = useState('');
  const [closingCash, setClosingCash] = useState('');

  useEffect(() => {
    if (!user) return;
    supabase
      .from('user_settings')
      .select('monthly_budget_paisa')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.monthly_budget_paisa) {
          setMonthlyBudget(String(data.monthly_budget_paisa / 100));
        }
      });
  }, [user]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setStatus(null);
    try {
      const budgetPaisa = monthlyBudget.trim() ? parseAmountToPaisa(monthlyBudget) : null;
      await Promise.all([
        supabase
          .from('profiles')
          .update({ full_name: fullName.trim(), updated_at: new Date().toISOString() })
          .eq('id', user.id),
        supabase
          .from('user_settings')
          .upsert({ user_id: user.id, monthly_budget_paisa: budgetPaisa }),
      ]);
      await refreshProfile();
      window.dispatchEvent(new CustomEvent('pockent:refresh'));
      setStatus('Profile & preferences saved.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveDailyCash = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setStatus(null);
    try {
      const openPaisa = parseAmountToPaisa(openingCash);
      const closePaisa = closingCash.trim() ? parseAmountToPaisa(closingCash) : null;
      await supabase.from('daily_cash_logs').upsert(
        {
          user_id: user.id,
          log_date: new Date().toISOString().slice(0, 10),
          opening_balance_paisa: openPaisa,
          closing_balance_paisa: closePaisa,
        },
        { onConflict: 'user_id,log_date' }
      );
      setStatus('Today’s optional cash log saved.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Invalid amount.');
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    if (!user) return;
    const [inc, exp, sav, fees, pay] = await Promise.all([
      supabase.from('income_transactions').select('*'),
      supabase.from('expense_transactions').select('*'),
      supabase.from('savings_transfers').select('*'),
      supabase.from('university_fees').select('*'),
      supabase.from('university_payments').select('*'),
    ]);

    if (format === 'json') {
      const payload = {
        exported_at: new Date().toISOString(),
        income: inc.data || [],
        expenses: exp.data || [],
        savings_transfers: sav.data || [],
        university_fees: fees.data || [],
        university_payments: pay.data || [],
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pockent-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const rows = [
        ['Type', 'Date', 'Category/Source', 'Note', 'Amount (BDT)'],
        ...(inc.data || []).map((r) => ['Income', r.occurred_on, r.source, r.note || '', (r.amount_paisa / 100).toFixed(2)]),
        ...(exp.data || []).map((r) => ['Expense', r.occurred_on, r.category || 'General', r.description || '', (r.amount_paisa / 100).toFixed(2)]),
        ...(sav.data || []).map((r) => ['Savings', r.occurred_on, r.direction, r.note || '', (r.amount_paisa / 100).toFixed(2)]),
      ];
      const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pockent-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-[var(--text-main)]">{t('navSettings')}</h1>

      {status && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
          {status}
        </div>
      )}

      <Card className="p-5 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Student Profile &amp; Budget
        </h2>
        <form onSubmit={handleSaveProfile} className="space-y-3">
          <Input label="Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <Input
            label={t('monthlyBudgetLabel')}
            hint={t('monthlyBudgetHint')}
            type="text"
            inputMode="decimal"
            placeholder="e.g. 6000"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Preferences'}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={toggleLang}>
              Language: {lang === 'en' ? 'English' : 'বাংলা'}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={toggleTheme}>
              Theme: {theme === 'dark' ? 'Midnight Dark' : 'Light'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Optional Daily Cash Tracking
        </h2>
        <form onSubmit={handleSaveDailyCash} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Input
            label="Opening Cash (৳)"
            type="text"
            inputMode="decimal"
            placeholder="e.g. 500"
            value={openingCash}
            onChange={(e) => setOpeningCash(e.target.value)}
            required
          />
          <Input
            label="Closing Cash (Optional)"
            type="text"
            inputMode="decimal"
            placeholder="e.g. 20"
            value={closingCash}
            onChange={(e) => setClosingCash(e.target.value)}
          />
          <div className="flex items-end">
            <Button type="submit" size="md" variant="secondary" className="w-full">
              Save Cash Log
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Backup &amp; Privacy
        </h2>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => handleExport('json')}>
            <Download className="w-4 h-4" /> {t('exportJson')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv')}>
            <Download className="w-4 h-4" /> {t('exportCsv')}
          </Button>
        </div>
        <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 pt-1">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{t('privacyNote')}</span>
        </p>
      </Card>
    </div>
  );
}
