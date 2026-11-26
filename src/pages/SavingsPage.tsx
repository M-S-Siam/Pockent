import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PiggyBank, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { formatMoney, parseAmountToPaisa } from '../lib/money';
import { supabase } from '../lib/supabase';
import type { FinancialSummary, SavingsGoal, SavingsTransfer } from '../types/database';

export function SavingsPage() {
  const { user, profile } = useAuth();
  const { t } = usePreferences();
  const currency = profile?.currency || 'BDT';

  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [transfers, setTransfers] = useState<SavingsTransfer[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState<'to_savings' | 'from_savings'>('to_savings');
  const [goalId, setGoalId] = useState('');
  const [note, setNote] = useState('');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSavings = useCallback(async () => {
    if (!user) return;
    const [sumRes, trRes, goalRes] = await Promise.all([
      supabase.rpc('get_financial_summary'),
      supabase.from('savings_transfers').select('*').order('occurred_on', { ascending: false }).limit(50),
      supabase.from('savings_goals').select('*').eq('is_archived', false).order('created_at', { ascending: false }),
    ]);

    if (Array.isArray(sumRes.data) && sumRes.data[0]) {
      setSummary(sumRes.data[0] as FinancialSummary);
    }
    setTransfers((trRes.data as SavingsTransfer[]) || []);
    setGoals((goalRes.data as SavingsGoal[]) || []);
  }, [user]);

  useEffect(() => {
    loadSavings();
    const handler = () => loadSavings();
    window.addEventListener('pockent:refresh', handler);
    return () => window.removeEventListener('pockent:refresh', handler);
  }, [loadSavings]);

  const handleTransfer = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setLoading(true);
    try {
      const paisa = parseAmountToPaisa(amount);
      const { error: err } = await supabase.from('savings_transfers').insert({
        user_id: user.id,
        goal_id: goalId || null,
        direction,
        amount_paisa: paisa,
        occurred_on: new Date().toISOString().slice(0, 10),
        note: note.trim() || (direction === 'to_savings' ? 'Save Later' : 'Savings Withdrawal'),
      });
      if (err) throw err;
      setAmount('');
      setNote('');
      window.dispatchEvent(new CustomEvent('pockent:refresh'));
      loadSavings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGoal = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !goalName.trim()) return;
    const targetPaisa = goalTarget.trim() ? parseAmountToPaisa(goalTarget) : null;
    await supabase.from('savings_goals').insert({
      user_id: user.id,
      name: goalName.trim(),
      target_amount_paisa: targetPaisa,
    });
    setGoalName('');
    setGoalTarget('');
    loadSavings();
  };

  const handleDeleteTransfer = async (id: string) => {
    if (!window.confirm(t('deleteConfirm'))) return;
    await supabase.from('savings_transfers').delete().eq('id', id);
    window.dispatchEvent(new CustomEvent('pockent:refresh'));
    loadSavings();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-main)]">{t('navSavings')}</h1>
        <p className="text-xs text-[var(--text-muted)]">
          Internal transfers never count as income or expenses
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t('totalSavings')}</span>
            <PiggyBank className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 tabular-nums">
            {formatMoney(summary?.savings_balance_paisa ?? 0, currency)}
          </p>
        </Card>
        <Card className="p-4 space-y-1">
          <div className="text-xs text-[var(--text-muted)]">{t('availableBalance')}</div>
          <p className="text-2xl font-bold text-[var(--text-main)] tabular-nums">
            {formatMoney(summary?.available_balance_paisa ?? 0, currency)}
          </p>
        </Card>
      </div>

      <Card className="p-5">
        <form onSubmit={handleTransfer} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDirection('to_savings')}
              className={`py-2.5 rounded-xl text-xs font-medium border cursor-pointer ${
                direction === 'to_savings'
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                  : 'border-[var(--border-glass)] text-[var(--text-muted)]'
              }`}
            >
              Save Later (Available → Savings)
            </button>
            <button
              type="button"
              onClick={() => setDirection('from_savings')}
              className={`py-2.5 rounded-xl text-xs font-medium border cursor-pointer ${
                direction === 'from_savings'
                  ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                  : 'border-[var(--border-glass)] text-[var(--text-muted)]'
              }`}
            >
              Withdraw (Savings → Available)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Amount (৳)"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-muted)]">
                Goal (Optional)
              </label>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
              >
                <option value="" className="bg-slate-900">General Savings</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id} className="bg-slate-900">
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Note (Optional)"
            type="text"
            placeholder="e.g. Laptop fund"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          {error && <p className="text-xs text-rose-400">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? 'Processing...' : 'Confirm Transfer'}
          </Button>
        </form>
      </Card>

      {/* Optional Goals */}
      <Card className="p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Optional Savings Goals
        </h2>
        <form onSubmit={handleCreateGoal} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            placeholder="Goal name (e.g. Laptop Fund)"
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            className="flex-1 min-h-[42px] px-3.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
          />
          <input
            type="text"
            inputMode="decimal"
            placeholder="Target ৳ (optional)"
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            className="sm:w-40 min-h-[42px] px-3.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
          />
          <Button type="submit" size="sm" variant="secondary">
            Add Goal
          </Button>
        </form>
        {goals.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {goals.map((g) => (
              <span
                key={g.id}
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] text-xs text-[var(--text-main)]"
              >
                {g.name}
                {g.target_amount_paisa ? ` • ${formatMoney(g.target_amount_paisa, currency)}` : ''}
              </span>
            ))}
          </div>
        )}
      </Card>

      <Card className="divide-y divide-[var(--border-glass)]">
        {transfers.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">
            No savings transfers yet.
          </div>
        ) : (
          transfers.map((tr) => (
            <div key={tr.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[var(--text-main)]">
                  {tr.note || (tr.direction === 'to_savings' ? 'Save Later' : 'Withdrawal')}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{tr.occurred_on}</p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-sm font-semibold tabular-nums ${
                    tr.direction === 'to_savings' ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {tr.direction === 'to_savings' ? '+Saved ' : '-Withdrawn '}
                  {formatMoney(tr.amount_paisa, currency)}
                </span>
                <button
                  onClick={() => handleDeleteTransfer(tr.id)}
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
