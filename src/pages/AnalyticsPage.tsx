import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { formatMoney } from '../lib/money';
import { supabase } from '../lib/supabase';

const CHART_COLORS = ['#38bdf8', '#34d399', '#fb923c', '#818cf8', '#fb7185', '#facc15'];

export function AnalyticsPage() {
  const { user, profile } = useAuth();
  const { t } = usePreferences();
  const currency = profile?.currency || 'BDT';

  const [monthlyData, setMonthlyData] = useState<Array<{ month: string; income: number; expense: number }>>([]);
  const [categoryData, setCategoryData] = useState<Array<{ name: string; value: number }>>([]);
  const [totalAcademicPaid, setTotalAcademicPaid] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function loadAnalytics() {
      setLoading(true);
      const [incRes, expRes, payRes] = await Promise.all([
        supabase.from('income_transactions').select('amount_paisa, occurred_on'),
        supabase.from('expense_transactions').select('amount_paisa, category, occurred_on'),
        supabase.from('university_payments').select('amount_paisa'),
      ]);

      const monthMap = new Map<string, { income: number; expense: number }>();
      for (const r of incRes.data || []) {
        const m = r.occurred_on.slice(0, 7);
        const cur = monthMap.get(m) || { income: 0, expense: 0 };
        cur.income += Math.round(r.amount_paisa / 100);
        monthMap.set(m, cur);
      }

      const catMap = new Map<string, number>();
      for (const r of expRes.data || []) {
        const m = r.occurred_on.slice(0, 7);
        const cur = monthMap.get(m) || { income: 0, expense: 0 };
        cur.expense += Math.round(r.amount_paisa / 100);
        monthMap.set(m, cur);

        const cat = r.category || 'Quick / General';
        catMap.set(cat, (catMap.get(cat) || 0) + Math.round(r.amount_paisa / 100));
      }

      const sortedMonths = Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6)
        .map(([month, vals]) => ({ month, ...vals }));

      setMonthlyData(sortedMonths);
      setCategoryData(Array.from(catMap.entries()).map(([name, value]) => ({ name, value })));
      setTotalAcademicPaid((payRes.data || []).reduce((acc, p) => acc + p.amount_paisa, 0));
      setLoading(false);
    }
    loadAnalytics();
  }, [user]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-main)]">{t('navAnalytics')}</h1>
        <p className="text-xs text-[var(--text-muted)]">
          Real insights from your actual recorded transactions
        </p>
      </div>

      <Card className="p-5 flex items-center justify-between">
        <div>
          <div className="text-xs text-[var(--text-muted)]">Total Academic Cost Paid</div>
          <div className="text-2xl font-bold text-sky-400 tabular-nums mt-0.5">
            {loading ? '—' : formatMoney(totalAcademicPaid, currency)}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Monthly Income vs Expenses (৳)
          </h2>
          {monthlyData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Record transactions to see monthly comparisons.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: 'rgba(148,163,184,0.2)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="income" name="Income" fill="#34d399" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#fb7185" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Expense Breakdown
          </h2>
          {categoryData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[var(--text-muted)]">
              No expense data available yet.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: 'rgba(148,163,184,0.2)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
