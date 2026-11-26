import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { formatMoney, parseAmountToPaisa } from '../lib/money';
import { supabase } from '../lib/supabase';
import type { ExpenseTransaction } from '../types/database';

const CATEGORIES = [
  'Food',
  'Transportation',
  'Shopping',
  'Personal',
  'Entertainment',
  'Education',
  'University Activities',
  'Health',
  'Subscription',
  'Other',
];

export function ExpensesPage() {
  const { user, profile } = useAuth();
  const { t } = usePreferences();
  const currency = profile?.currency || 'BDT';

  const [rows, setRows] = useState<ExpenseTransaction[]>([]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadExpenses = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('expense_transactions')
      .select('*')
      .order('occurred_on', { ascending: false })
      .limit(50);
    setRows((data as ExpenseTransaction[]) || []);
  }, [user]);

  useEffect(() => {
    loadExpenses();
    const handler = () => loadExpenses();
    window.addEventListener('pockent:refresh', handler);
    return () => window.removeEventListener('pockent:refresh', handler);
  }, [loadExpenses]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setLoading(true);
    try {
      const amountPaisa = parseAmountToPaisa(amount);
      const { error: insErr } = await supabase.from('expense_transactions').insert({
        user_id: user.id,
        amount_paisa: amountPaisa,
        category: category || null,
        description: description.trim() || null,
        occurred_on: date,
        is_quick_entry: !category,
      });
      if (insErr) throw insErr;

      setAmount('');
      setDescription('');
      setCategory('');
      window.dispatchEvent(new CustomEvent('pockent:refresh'));
      loadExpenses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save expense.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('deleteConfirm'))) return;
    await supabase.from('expense_transactions').delete().eq('id', id);
    window.dispatchEvent(new CustomEvent('pockent:refresh'));
    loadExpenses();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-main)]">{t('navExpenses')}</h1>
        <p className="text-xs text-[var(--text-muted)]">
          Quick entry by default — category and description are always optional
        </p>
      </div>

      <Card className="p-5">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Amount (৳)"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 480"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-muted)]">
                Category (Optional)
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
              >
                <option value="" className="bg-slate-900">Quick Entry (No Category)</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Note (Optional)"
              type="text"
              placeholder="e.g. Daily combined spend"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Record Expense'}
          </Button>
        </form>
      </Card>

      <Card className="divide-y divide-[var(--border-glass)]">
        {rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">
            No expenses recorded yet.
          </div>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[var(--text-main)]">
                  {r.description || r.category || 'Quick Expense'}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {r.occurred_on} • {r.category || 'General'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-rose-400 tabular-nums">
                  -{formatMoney(r.amount_paisa, currency)}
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
