import { useCallback, useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { formatMoney } from '../lib/money';
import { supabase } from '../lib/supabase';

interface UnifiedTx {
  id: string;
  rawId: string;
  kind: 'income' | 'expense' | 'save';
  title: string;
  subtitle: string;
  amount_paisa: number;
  date: string;
}

export function TransactionsPage() {
  const { user, profile } = useAuth();
  const { t } = usePreferences();
  const currency = profile?.currency || 'BDT';

  const [items, setItems] = useState<UnifiedTx[]>([]);
  const [filter, setFilter] = useState<'all' | 'income' | 'expense' | 'save'>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const [incRes, expRes, savRes] = await Promise.all([
      supabase
        .from('income_transactions')
        .select('id, amount_paisa, source, note, occurred_on')
        .order('occurred_on', { ascending: false })
        .limit(100),
      supabase
        .from('expense_transactions')
        .select('id, amount_paisa, category, description, occurred_on')
        .order('occurred_on', { ascending: false })
        .limit(100),
      supabase
        .from('savings_transfers')
        .select('id, amount_paisa, direction, note, occurred_on')
        .order('occurred_on', { ascending: false })
        .limit(100),
    ]);

    const merged: UnifiedTx[] = [
      ...(incRes.data || []).map((r) => ({
        id: `inc-${r.id}`,
        rawId: r.id,
        kind: 'income' as const,
        title: r.source,
        subtitle: r.note || 'Income',
        amount_paisa: r.amount_paisa,
        date: r.occurred_on,
      })),
      ...(expRes.data || []).map((r) => ({
        id: `exp-${r.id}`,
        rawId: r.id,
        kind: 'expense' as const,
        title: r.description || r.category || 'Quick Expense',
        subtitle: r.category || 'General',
        amount_paisa: r.amount_paisa,
        date: r.occurred_on,
      })),
      ...(savRes.data || []).map((r) => ({
        id: `sav-${r.id}`,
        rawId: r.id,
        kind: 'save' as const,
        title: r.note || (r.direction === 'to_savings' ? 'Transfer to Savings' : 'Withdrawal'),
        subtitle: 'Internal Transfer',
        amount_paisa: r.amount_paisa,
        date: r.occurred_on,
      })),
    ];

    merged.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    setItems(merged);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadAll();
    const handler = () => loadAll();
    window.addEventListener('pockent:refresh', handler);
    return () => window.removeEventListener('pockent:refresh', handler);
  }, [loadAll]);

  const handleDelete = async (item: UnifiedTx) => {
    if (!window.confirm(t('deleteConfirm'))) return;
    const table =
      item.kind === 'income'
        ? 'income_transactions'
        : item.kind === 'expense'
          ? 'expense_transactions'
          : 'savings_transfers';
    await supabase.from(table).delete().eq('id', item.rawId);
    window.dispatchEvent(new CustomEvent('pockent:refresh'));
    loadAll();
  };

  const filtered = items.filter((item) => {
    if (filter !== 'all' && item.kind !== filter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.date.includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-main)]">{t('navHistory')}</h1>
        <p className="text-xs text-[var(--text-muted)]">
          All income, expenses, and internal savings transfers
        </p>
      </div>

      <Card className="p-3 sm:p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search note, source, category, or date..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full min-h-[42px] pl-10 pr-4 text-sm bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)] focus:outline-none focus:border-sky-400"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto">
          {(['all', 'expense', 'income', 'save'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize cursor-pointer ${
                filter === f
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </Card>

      <Card className="divide-y divide-[var(--border-glass)]">
        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">{t('loading')}</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">
            No matching transactions found.
          </div>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--text-main)] truncate">{item.title}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {item.date} • {item.subtitle}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-sm font-semibold tabular-nums ${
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
                <button
                  onClick={() => handleDelete(item)}
                  aria-label="Delete"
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
