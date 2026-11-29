import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  GraduationCap,
  PiggyBank,
  Receipt,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ProgressRing } from '../components/ui/ProgressRing';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import {
  computeBalances,
  computeSafeToSpendPerDay,
  computeSelfReliancePercent,
} from '../lib/accounting';
import { formatMoney } from '../lib/money';
import { supabase } from '../lib/supabase';
import type { FinancialSummary } from '../types/database';

const EMPTY_SUMMARY: FinancialSummary = {
  total_income_paisa: 0,
  total_expenses_paisa: 0,
  transfers_to_savings_paisa: 0,
  transfers_from_savings_paisa: 0,
  available_balance_paisa: 0,
  savings_balance_paisa: 0,
  total_financial_balance_paisa: 0,
  monthly_income_paisa: 0,
  monthly_expenses_paisa: 0,
  outstanding_university_fees_paisa: 0,
};

interface RecentItem {
  id: string;
  kind: 'income' | 'expense' | 'save';
  title: string;
  amount_paisa: number;
  date: string;
}

interface DayBar {
  label: string;
  amount: number;
}

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<FinancialSummary>(EMPTY_SUMMARY);
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [weeklyBars, setWeeklyBars] = useState<DayBar[]>([]);
  const [monthlyBudgetPaisa, setMonthlyBudgetPaisa] = useState<number | null>(null);
  const [selfReliancePct, setSelfReliancePct] = useState<number>(0);
  const [nextDueDays, setNextDueDays] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currency = profile?.currency || 'BDT';

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const [incRes, expRes, savRes, feeRes, payRes, setRes] = await Promise.all([
        supabase
          .from('income_transactions')
          .select('id, amount_paisa, source, occurred_on')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('expense_transactions')
          .select('id, amount_paisa, category, description, occurred_on')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('savings_transfers')
          .select('id, amount_paisa, direction, note, occurred_on')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('university_fees').select('id, expected_amount_paisa, due_date'),
        supabase.from('university_payments').select('fee_id, amount_paisa'),
        supabase
          .from('user_settings')
          .select('monthly_budget_paisa')
          .eq('user_id', user.id)
          .maybeSingle(),
      ]);

      const firstErr = incRes.error || expRes.error || savRes.error || feeRes.error || payRes.error;
      if (firstErr) throw new Error(firstErr.message);

      const incomes = incRes.data || [];
      const expenses = expRes.data || [];
      const transfers = savRes.data || [];
      const fees = feeRes.data || [];
      const pays = payRes.data || [];

      setMonthlyBudgetPaisa(setRes.data?.monthly_budget_paisa ?? null);

      const paidByFee = new Map<string, number>();
      for (const p of pays) {
        paidByFee.set(p.fee_id, (paidByFee.get(p.fee_id) || 0) + p.amount_paisa);
      }

      // Find nearest unpaid university fee due date
      const todayMs = new Date(new Date().toISOString().slice(0, 10)).getTime();
      let nearestDays: number | null = null;
      for (const f of fees) {
        const paid = paidByFee.get(f.id) || 0;
        if (f.expected_amount_paisa > paid && f.due_date) {
          const diff = Math.round((new Date(f.due_date).getTime() - todayMs) / 86400000);
          if (nearestDays === null || diff < nearestDays) {
            nearestDays = diff;
          }
        }
      }
      setNextDueDays(nearestDays);

      const computed = computeBalances({
        incomesPaisa: incomes.map((r) => r.amount_paisa),
        expensesPaisa: expenses.map((r) => r.amount_paisa),
        transfersToSavingsPaisa: transfers
          .filter((r) => r.direction === 'to_savings')
          .map((r) => r.amount_paisa),
        transfersFromSavingsPaisa: transfers
          .filter((r) => r.direction === 'from_savings')
          .map((r) => r.amount_paisa),
        universityFees: fees.map((f) => ({
          expectedPaisa: f.expected_amount_paisa,
          paidPaisa: paidByFee.get(f.id) || 0,
        })),
      });

      const monthPrefix = new Date().toISOString().slice(0, 7);
      const monthIncomes = incomes.filter((r) => r.occurred_on.startsWith(monthPrefix));
      const monthlyIncome = monthIncomes.reduce((a, b) => a + b.amount_paisa, 0);
      const selfEarnedMonth = monthIncomes
        .filter((r) => r.source !== 'Family Allowance')
        .reduce((a, b) => a + b.amount_paisa, 0);
      const monthlyExpenses = expenses
        .filter((r) => r.occurred_on.startsWith(monthPrefix))
        .reduce((a, b) => a + b.amount_paisa, 0);

      setSelfReliancePct(computeSelfReliancePercent(selfEarnedMonth, monthlyExpenses));

      setSummary({
        total_income_paisa: computed.totalIncomePaisa,
        total_expenses_paisa: computed.totalExpensesPaisa,
        transfers_to_savings_paisa: computed.transfersToSavingsPaisa,
        transfers_from_savings_paisa: computed.transfersFromSavingsPaisa,
        available_balance_paisa: computed.availableBalancePaisa,
        savings_balance_paisa: computed.savingsBalancePaisa,
        total_financial_balance_paisa: computed.totalFinancialBalancePaisa,
        monthly_income_paisa: monthlyIncome,
        monthly_expenses_paisa: monthlyExpenses,
        outstanding_university_fees_paisa: computed.outstandingUniversityFeesPaisa,
      });

      const bars: DayBar[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const iso = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-US', { weekday: 'short' });
        const total = expenses
          .filter((e) => e.occurred_on === iso)
          .reduce((acc, e) => acc + Math.round(e.amount_paisa / 100), 0);
        bars.push({ label, amount: total });
      }
      setWeeklyBars(bars);

      const items: RecentItem[] = [
        ...incomes.slice(0, 4).map((r) => ({
          id: `inc-${r.id}`,
          kind: 'income' as const,
          title: r.source,
          amount_paisa: r.amount_paisa,
          date: r.occurred_on,
        })),
        ...expenses.slice(0, 4).map((r) => ({
          id: `exp-${r.id}`,
          kind: 'expense' as const,
          title: r.description || r.category || 'Quick Expense',
          amount_paisa: r.amount_paisa,
          date: r.occurred_on,
        })),
        ...transfers.slice(0, 4).map((r) => ({
          id: `sav-${r.id}`,
          kind: 'save' as const,
          title: r.note || (r.direction === 'to_savings' ? 'Saved' : 'Withdrawn'),
          amount_paisa: r.amount_paisa,
          date: r.occurred_on,
        })),
      ];

      items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
      setRecent(items.slice(0, 4));
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message || 'Failed to load dashboard.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
    const handler = () => loadDashboard();
    window.addEventListener('pockent:refresh', handler);
    return () => window.removeEventListener('pockent:refresh', handler);
  }, [loadDashboard]);

  const savingsRatio =
    summary.total_financial_balance_paisa > 0
      ? Math.round((summary.savings_balance_paisa / summary.total_financial_balance_paisa) * 100)
      : 0;

  const maxBar = Math.max(...weeklyBars.map((b) => b.amount), 1);

  const safeGuide =
    monthlyBudgetPaisa && monthlyBudgetPaisa > 0
      ? computeSafeToSpendPerDay(monthlyBudgetPaisa, summary.monthly_expenses_paisa)
      : null;

  return (
    <div className="space-y-4">
      {/* Compact Hero Greeting Card */}
      <Card className="p-4 relative overflow-hidden">
        <div className="flex items-start justify-between gap-2 relative z-10">
          <div>
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-main)] tracking-tight mt-0.5">
              {profile?.full_name || 'Student'}
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">{t('tagline')}</p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--bg-elevated)] border border-[var(--border-glass)] text-[var(--text-muted)]">
            {currency} (৳)
          </span>
        </div>

        <svg viewBox="0 0 320 36" className="w-full h-6 mt-1.5 opacity-75" preserveAspectRatio="none">
          <defs>
            <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="1" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path
            d="M0 30 Q 45 28, 80 20 T 160 16 T 240 10 T 320 4"
            fill="none"
            stroke="url(#waveGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </Card>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Main Balance + Gradient Progress Ring */}
      <Card className="p-5 flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
            <Wallet className="w-3.5 h-3.5 text-sky-400" />
            <span>{t('availableBalance')}</span>
          </div>
          <div className="text-3xl font-extrabold text-[var(--text-main)] tabular-nums tracking-tight">
            {loading ? '—' : formatMoney(summary.available_balance_paisa, currency)}
          </div>
          <div className="text-xs text-[var(--text-muted)]">
            {t('totalSavings')}:{' '}
            <span className="font-semibold text-emerald-400 tabular-nums">
              {loading ? '—' : formatMoney(summary.savings_balance_paisa, currency)}
            </span>
          </div>
        </div>

        <ProgressRing
          percent={savingsRatio}
          size={84}
          strokeWidth={8}
          variant="blue-purple"
          sublabel="Saved"
        />
      </Card>

      {/* Subtle Smart Insights (Only shown when relevant, zero clutter) */}
      {(safeGuide || selfReliancePct > 0) && (
        <Card className="px-4 py-3 space-y-1.5 text-xs">
          {safeGuide && (
            <div className="flex items-center gap-2 text-sky-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-sky-400" />
              <span>
                {t('safeToSpendPrefix')}{' '}
                <strong className="tabular-nums text-[var(--text-main)]">
                  {formatMoney(safeGuide.perDayPaisa, currency)}
                </strong>{' '}
                {t('safeToSpendSuffix')} {safeGuide.daysLeft} {t('daysLabel')}
              </span>
            </div>
          )}
          {selfReliancePct > 0 && (
            <div className="flex items-center gap-2 text-emerald-300">
              <TrendingUp className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              <span>
                {t('selfReliancePrefix')}{' '}
                <strong className="tabular-nums text-[var(--text-main)]">{selfReliancePct}%</strong>{' '}
                {t('selfRelianceSuffix')}
              </span>
            </div>
          )}
        </Card>
      )}

      {/* 2-Column Bento: This Month + Upcoming Uni Fees */}
      <div className="grid grid-cols-2 gap-3.5">
        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t('thisMonth')}</span>
            <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)] flex items-center gap-1">
                <ArrowDownLeft className="w-3 h-3 text-emerald-400" /> {t('income')}
              </span>
              <span className="font-semibold text-[var(--text-main)] tabular-nums">
                {loading ? '—' : formatMoney(summary.monthly_income_paisa, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)] flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3 text-rose-400" /> {t('expenses')}
              </span>
              <span className="font-semibold text-[var(--text-main)] tabular-nums">
                {loading ? '—' : formatMoney(summary.monthly_expenses_paisa, currency)}
              </span>
            </div>
          </div>
        </Card>

        <button
          type="button"
          onClick={() => navigate('/university')}
          className="glass-card rounded-2xl p-4 space-y-1.5 text-left hover:border-amber-400/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t('upcomingUniFees')}</span>
            <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-xl font-bold text-amber-300 tabular-nums">
            {loading ? '—' : formatMoney(summary.outstanding_university_fees_paisa, currency)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {nextDueDays !== null ? (
              <span className={nextDueDays <= 3 ? 'text-rose-400 font-medium' : 'text-amber-300/90'}>
                {nextDueDays < 0
                  ? t('overdue')
                  : nextDueDays === 0
                    ? t('dueToday')
                    : `${t('dueInDays')} ${nextDueDays} ${t('daysLabel')}`}
              </span>
            ) : (
              t('unpaidDues')
            )}
          </div>
        </button>
      </div>

      {/* Weekly Activity Glowing Pill Bars + Shortcuts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-main)]">
              {t('weeklySpending')}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">{t('last7Days')}</span>
          </div>

          <div className="h-28 flex items-end justify-between gap-2 pt-4">
            {weeklyBars.map((b, idx) => {
              const heightPct = b.amount > 0 ? Math.max(14, Math.round((b.amount / maxBar) * 100)) : 8;
              return (
                <div key={`${b.label}-${idx}`} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-2.5 sm:w-3 rounded-full bg-white/5 h-full flex items-end overflow-hidden">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-full transition-all ${
                        b.amount > 0
                          ? 'bg-gradient-to-t from-blue-600 to-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                          : 'bg-white/10'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">{b.label}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="text-xs font-semibold text-[var(--text-main)]">{t('quickActions')}</div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() =>
                window.dispatchEvent(new CustomEvent('pockent:open-quick-add', { detail: 'expense' }))
              }
              className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] hover:border-sky-400/40 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
            >
              <Receipt className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="text-xs font-medium text-[var(--text-main)]">{t('addExpense')}</span>
            </button>
            <button
              onClick={() =>
                window.dispatchEvent(new CustomEvent('pockent:open-quick-add', { detail: 'income' }))
              }
              className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] hover:border-sky-400/40 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
            >
              <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-medium text-[var(--text-main)]">{t('addIncome')}</span>
            </button>
            <button
              onClick={() =>
                window.dispatchEvent(new CustomEvent('pockent:open-quick-add', { detail: 'save' }))
              }
              className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] hover:border-sky-400/40 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
            >
              <PiggyBank className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-xs font-medium text-[var(--text-main)]">{t('saveMoney')}</span>
            </button>
            <button
              onClick={() => navigate('/university')}
              className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] hover:border-sky-400/40 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
            >
              <GraduationCap className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-medium text-[var(--text-main)]">{t('uniPayment')}</span>
            </button>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('recentActivity')}
          </h2>
          <button
            onClick={() => navigate('/transactions')}
            className="text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
          >
            {t('viewAll')}
          </button>
        </div>

        {!loading && recent.length === 0 ? (
          <div className="py-6 text-center space-y-1">
            <p className="text-sm font-medium text-[var(--text-main)]">{t('emptyLedgerTitle')}</p>
            <p className="text-xs text-[var(--text-muted)]">{t('emptyLedgerDesc')}</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-glass)]">
            {recent.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-main)] truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{item.date}</p>
                </div>
                <span
                  className={`text-sm font-semibold tabular-nums shrink-0 ${
                    item.kind === 'income'
                      ? 'text-emerald-400'
                      : item.kind === 'save'
                        ? 'text-sky-400'
                        : 'text-rose-400'
                  }`}
                >
                  {item.kind === 'income' ? '+' : item.kind === 'save' ? '⇄ ' : '-'}
                  {formatMoney(item.amount_paisa, currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
