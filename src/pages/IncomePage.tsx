import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { formatMoney, parseAmountToPaisa } from '../lib/money';
import { supabase } from '../lib/supabase';
import type { IncomeTransaction } from '../types/database';

const SOURCES = [
  'Family Allowance',
  'Private Tutoring',
  'Freelancing',
  'Part-time Job',
  'Internship',
  'Scholarship',
  'Business',
  'Other Income',
];

export function IncomePage() {
  const { user, profile } = useAuth();
  const { t } = usePreferences();
  const currency = profile?.currency || 'BDT';

  const [rows, setRows] = useState<IncomeTransaction[]>([]);
  const [amount, setAmount] = useState('');
  const [saveFirst, setSaveFirst] = useState('');
  const [source, setSource] = useState('Family Allowance');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadIncome = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('income_transactions')
      .select('*')
      .order('occurred_on', { ascending: false })
      .limit(50);
    setRows((data as IncomeTransaction[]) || []);
  }, [user]);

  useEffect(() => {
    loadIncome();
    const handler = () => loadIncome();
    window.addEventListener('pockent:refresh', handler);
    return () => window.removeEventListener('pockent:refresh', handler);
  }, [loadIncome]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setLoading(true);
    try {
      const amountPaisa = parseAmountToPaisa(amount);
      const savePaisa = saveFirst.trim() ? parseAmountToPaisa(saveFirst) : 0;
      if (savePaisa > amountPaisa) throw new Error('Save First cannot exceed income.');

      const { error: rpcErr } = await supabase.rpc('create_income_with_savings', {
        p_amount_paisa: amountPaisa,
        p_source: source,
        p_occurred_on: date,
        p_note: note.trim() || null,
        p_savings_paisa: savePaisa,
        p_goal_id: null,
      });
      if (rpcErr) throw rpcErr;

      setAmount('');
      setSaveFirst('');
      setNote('');
      window.dispatchEvent(new CustomEvent('pockent:refresh'));
      loadIncome();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save income.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('deleteConfirm'))) return;
    await supabase.from('income_transactions').delete().eq('id', id);
    window.dispatchEvent(new CustomEvent('pockent:refresh'));
    loadIncome();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-main)]">{t('navIncome')}</h1>
        <p className="text-xs text-[var(--text-muted)]">
          Record family allowance, tutoring, or freelancing with optional Save First
        </p>
      </div>

      <Card className="p-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Income Amount (৳)"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <Input
              label="Save First (Optional ৳)"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 1000"
              value={saveFirst}
              onChange={(e) => setSaveFirst(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-muted)]">Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s} className="bg-slate-900">
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <Input
            label="Note (Optional)"
            type="text"
            placeholder="e.g. November tutoring"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          {error && <p className="text-xs text-rose-400">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Add Income'}
          </Button>
        </form>
      </Card>

      <Card className="divide-y divide-[var(--border-glass)]">
        {rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">
            No income recorded yet.
          </div>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[var(--text-main)]">{r.source}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {r.occurred_on} {r.note ? `• ${r.note}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-emerald-400 tabular-nums">
                  +{formatMoney(r.amount_paisa, currency)}
                </span>
                <button
                  onClick={() => handleDelete(r.id)}
                  className="p-1.5 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
