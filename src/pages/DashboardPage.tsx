import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  GraduationCap,
  PiggyBank,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ProgressRing } from '../components/ui/ProgressRing';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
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
  direction?: 'to_savings' | 'from_savings';
}

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<FinancialSummary>(EMPTY_SUMMARY);
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currency = profile?.currency || 'BDT';

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const [sumRes, incRes, expRes, savRes] = await Promise.all([
        supabase.rpc('get_financial_summary'),
        supabase
          .from('income_transactions')
          .select('id, amount_paisa, source, occurred_on')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(4),
        supabase
          .from('expense_transactions')
          .select('id, amount_paisa, category, description, occurred_on')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(4),
        supabase
          .from('savings_transfers')
          .select('id, amount_paisa, direction, note, occurred_on')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(4),
      ]);

      if (sumRes.error) throw sumRes.error;
      if (Array.isArray(sumRes.data) && sumRes.data.length > 0) {
        setSummary(sumRes.data[0] as FinancialSummary);
      }

      const items: RecentItem[] = [
        ...(incRes.data || []).map((r) => ({
          id: `inc-${r.id}`,
          kind: 'income' as const,
          title: r.source,
          amount_paisa: r.amount_paisa,
          date: r.occurred_on,
        })),
        ...(expRes.data || []).map((r) => ({
          id: `exp-${r.id}`,
          kind: 'expense' as const,
          title: r.description || r.category || 'Quick Expense',
          amount_paisa: r.amount_paisa,
          date: r.occurred_on,
        })),
        ...(savRes.data || []).map((r) => ({
          id: `sav-${r.id}`,
          kind: 'save' as const,
          title: r.note || (r.direction === 'to_savings' ? 'Saved' : 'Withdrawn'),
          amount_paisa: r.amount_paisa,
          date: r.occurred_on,
          direction: r.direction as 'to_savings' | 'from_savings',
        })),
      ];

      items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
      setRecent(items.slice(0, 5));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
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

  const hasAnyData =
    summary.total_income_paisa > 0 ||
    summary.total_expenses_paisa > 0 ||
    summary.savings_balance_paisa > 0 ||
    summary.outstanding_university_fees_paisa > 0;

  return (
    <div className="space-y-4">
      {/* Greeting Bento Header */}
      <Card className="p-5 flex items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-sky-400">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-main)] tracking-tight">
            Hi, {profile?.full_name || 'Student'}
          </h1>
          <p className="text-xs text-[var(--text-muted)]">{t('tagline')}</p>
        </div>

        <div className="hidden sm:flex items-center gap-3">
          <ProgressRing
            percent={savingsRatio}
            size={76}
            strokeWidth={7}
            colorClass="stroke-emerald-400"
            sublabel="Saved"
          />
        </div>
      </Card>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Primary 2x2 Bento KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-xs font-medium">
            <span>{t('availableBalance')}</span>
            <Wallet className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[var(--text-main)] tabular-nums">
            {loading ? '—' : formatMoney(summary.available_balance_paisa, currency)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">{t('readyToSpend')}</p>
        </Card>

        <Card className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-xs font-medium">
            <span>{t('totalSavings')}</span>
            <PiggyBank className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums">
            {loading ? '—' : formatMoney(summary.savings_balance_paisa, currency)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">{t('protectedSavings')}</p>
        </Card>

        <Card className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-xs font-medium">
            <span>{t('thisMonth')}</span>
            <TrendingUp className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="space-y-1 pt-0.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)] flex items-center gap-1">
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400" /> {t('income')}
              </span>
              <span className="font-semibold text-[var(--text-main)] tabular-nums">
                {loading ? '—' : formatMoney(summary.monthly_income_paisa, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)] flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-rose-400" /> {t('expenses')}
              </span>
              <span className="font-semibold text-[var(--text-main)] tabular-nums">
                {loading ? '—' : formatMoney(summary.monthly_expenses_paisa, currency)}
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-xs font-medium">
            <span>{t('upcomingUniFees')}</span>
            <GraduationCap className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-amber-300 tabular-nums">
            {loading ? '—' : formatMoney(summary.outstanding_university_fees_paisa, currency)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">{t('unpaidDues')}</p>
        </Card>
      </div>

      {/* Quick Shortcuts + Recent Activity Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="p-4 sm:p-5 lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
            {t('quickActions')}
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => navigate('/expenses')}
              className="flex flex-col items-start gap-2 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] hover:border-sky-400/50 transition-colors text-left cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-rose-400" />
              <span className="text-xs font-medium text-[var(--text-main)]">{t('addExpense')}</span>
            </button>
            <button
              onClick={() => navigate('/income')}
              className="flex flex-col items-start gap-2 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] hover:border-sky-400/50 transition-colors text-left cursor-pointer"
            >
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-medium text-[var(--text-main)]">{t('addIncome')}</span>
            </button>
            <button
              onClick={() => navigate('/savings')}
              className="flex flex-col items-start gap-2 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] hover:border-sky-400/50 transition-colors text-left cursor-pointer"
            >
              <PiggyBank className="w-4 h-4 text-sky-400" />
              <span className="text-xs font-medium text-[var(--text-main)]">{t('saveMoney')}</span>
            </button>
            <button
              onClick={() => navigate('/university')}
              className="flex flex-col items-start gap-2 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] hover:border-sky-400/50 transition-colors text-left cursor-pointer"
            >
              <GraduationCap className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-medium text-[var(--text-main)]">{t('uniPayment')}</span>
            </button>
          </div>
        </Card>

        <Card className="p-4 sm:p-5 lg:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t('recentActivity')}
            </h2>
            <button
              onClick={() => navigate('/transactions')}
              className="text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              View All
            </button>
          </div>

          {!loading && recent.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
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

      {!loading && !hasAnyData && (
        <Card className="p-5 text-center text-xs text-[var(--text-muted)]">
          All balances come directly from your real Supabase records. No demo numbers are shown.
        </Card>
      )}
    </div>
  );
}
