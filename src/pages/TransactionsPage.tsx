import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { formatMoney, parseAmountToPaisa } from '../lib/money';
import { supabase } from '../lib/supabase';

interface UnifiedTx {
  id: string;
  rawId: string;
  kind: 'income' | 'expense' | 'save';
  title: string;
  subtitle: string;
  noteRaw: string;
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

  // 1-Tap Edit Modal
  const [editing, setEditing] = useState<UnifiedTx | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editDate, setEditDate] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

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
        noteRaw: r.note || '',
        amount_paisa: r.amount_paisa,
        date: r.occurred_on,
      })),
      ...(expRes.data || []).map((r) => ({
        id: `exp-${r.id}`,
        rawId: r.id,
        kind: 'expense' as const,
        title: r.description || r.category || 'Quick Expense',
        subtitle: r.category || 'General',
        noteRaw: r.description || '',
        amount_paisa: r.amount_paisa,
        date: r.occurred_on,
      })),
      ...(savRes.data || []).map((r) => ({
        id: `sav-${r.id}`,
        rawId: r.id,
        kind: 'save' as const,
        title: r.note || (r.direction === 'to_savings' ? 'Transfer to Savings' : 'Withdrawal'),
        subtitle: 'Internal Transfer',
        noteRaw: r.note || '',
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

  const startEdit = (item: UnifiedTx) => {
    setEditing(item);
    setEditAmount((item.amount_paisa / 100).toString());
    setEditNote(item.noteRaw);
    setEditDate(item.date);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || savingEdit) return;
    setSavingEdit(true);
    try {
      const paisa = parseAmountToPaisa(editAmount);
      if (editing.kind === 'income') {
        await supabase
          .from('income_transactions')
          .update({ amount_paisa: paisa, note: editNote.trim() || null, occurred_on: editDate })
          .eq('id', editing.rawId);
      } else if (editing.kind === 'expense') {
        await supabase
          .from('expense_transactions')
          .update({
            amount_paisa: paisa,
            description: editNote.trim() || null,
            occurred_on: editDate,
          })
          .eq('id', editing.rawId);
      } else {
        await supabase
          .from('savings_transfers')
          .update({ amount_paisa: paisa, note: editNote.trim() || null, occurred_on: editDate })
          .eq('id', editing.rawId);
      }
      setEditing(null);
      window.dispatchEvent(new CustomEvent('pockent:refresh'));
      loadAll();
    } finally {
      setSavingEdit(false);
    }
  };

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
              <div className="flex items-center gap-2 shrink-0">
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
                  onClick={() => startEdit(item)}
                  aria-label="Edit"
                  className="p-1.5 text-[var(--text-muted)] hover:text-sky-400 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(item)}
                  aria-label="Delete"
                  className="p-1.5 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </Card>

      {/* 1-Tap Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <Card className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[var(--text-main)]">{t('editTransaction')}</h3>
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <Input
                label={`${t('amount')} (৳)`}
                type="text"
                inputMode="decimal"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                required
              />
              <Input
                label={t('noteOptional')}
                type="text"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
              />
              <Input
                label="Date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                required
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setEditing(null)}
                >
                  {t('cancel')}
                </Button>
                <Button type="submit" className="flex-1" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : t('saveChanges')}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
