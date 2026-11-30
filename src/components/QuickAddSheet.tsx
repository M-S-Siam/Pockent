import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { parseAmountToPaisa } from '../lib/money';
import { supabase } from '../lib/supabase';
import { Input } from './ui/Input';

export type QuickAddMode = 'expense' | 'income' | 'save';

interface QuickAddSheetProps {
  open: boolean;
  initialMode?: QuickAddMode;
  onClose: () => void;
  onSuccess: () => void;
}

const INCOME_SOURCES = [
  'Family Allowance',
  'Private Tutoring',
  'Freelancing',
  'Part-time Job',
  'Internship',
  'Scholarship',
  'Business',
  'Other Income',
];

const EXPENSE_CATEGORIES = [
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

export function QuickAddSheet({
  open,
  initialMode = 'expense',
  onClose,
  onSuccess,
}: QuickAddSheetProps) {
  const { user } = useAuth();
  const { lang, t } = usePreferences();
  const isBn = lang === 'bn';

  const [mode, setMode] = useState<QuickAddMode>(initialMode);
  const [amount, setAmount] = useState('');
  const [saveFirst, setSaveFirst] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState('');
  const [source, setSource] = useState('Family Allowance');
  const [saveDirection, setSaveDirection] = useState<'to_savings' | 'from_savings'>('to_savings');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [showMore, setShowMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setAmount('');
      setSaveFirst('');
      setNote('');
      setCategory('');
      setShowMore(false);
      setDate(new Date().toISOString().slice(0, 10));
    }
  }, [open, initialMode]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    let amountPaisa: number;
    try {
      amountPaisa = parseAmountToPaisa(amount);
      if (amountPaisa <= 0) {
        throw new Error(isBn ? 'পরিমাণ শূন্যের চেয়ে বেশি হতে হবে।' : 'Amount must be greater than zero.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : isBn ? 'সঠিক পরিমাণ দিন' : 'Invalid amount');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'expense') {
        const { error: expErr } = await supabase.from('expense_transactions').insert({
          user_id: user.id,
          amount_paisa: amountPaisa,
          category: category || null,
          description: note.trim() || null,
          occurred_on: date,
          is_quick_entry: !category,
        });
        if (expErr) throw expErr;
      } else if (mode === 'income') {
        const saveFirstPaisa = saveFirst.trim() ? parseAmountToPaisa(saveFirst) : 0;
        if (saveFirstPaisa > amountPaisa) {
          throw new Error(
            isBn
              ? 'সেভিংসের পরিমাণ আয়ের চেয়ে বেশি হতে পারবে না।'
              : 'Save First amount cannot exceed income amount.'
          );
        }
        const { error: incErr } = await supabase.rpc('create_income_with_savings', {
          p_amount_paisa: amountPaisa,
          p_source: source,
          p_occurred_on: date,
          p_note: note.trim() || null,
          p_savings_paisa: saveFirstPaisa,
          p_goal_id: null,
        });
        if (incErr) throw incErr;
      } else {
        const { error: savErr } = await supabase.from('savings_transfers').insert({
          user_id: user.id,
          direction: saveDirection,
          amount_paisa: amountPaisa,
          occurred_on: date,
          note: note.trim() || (saveDirection === 'to_savings' ? 'Save Later' : 'Savings Withdrawal'),
        });
        if (savErr) throw savErr;
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : isBn ? 'তথ্য সংরক্ষণ করা যায়নি।' : 'Failed to save record.');
    } finally {
      setLoading(false);
    }
  };

  const modeLabels: Record<QuickAddMode, string> = {
    expense: isBn ? 'খরচ' : 'Expense',
    income: isBn ? 'আয়' : 'Income',
    save: isBn ? 'সেভ' : 'Save',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-[#0d1526] border border-white/10 shadow-2xl rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 animate-in fade-in duration-150">
        <div className="flex justify-center -mt-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-glass)] text-xs font-medium">
            {(['expense', 'income', 'save'] as QuickAddMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  mode === m
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {modeLabels[m]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Input
            label={`${t('amount')} (৳)`}
            type="text"
            inputMode="decimal"
            placeholder="e.g. 480"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
            required
            className="text-lg font-bold tabular-nums"
          />

          {mode === 'income' && (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  {isBn ? 'উৎস' : 'Source'}
                </label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl focus:outline-none focus:border-sky-400"
                >
                  {INCOME_SOURCES.map((s) => (
                    <option key={s} value={s} className="bg-slate-900 text-slate-100">
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label={t('saveFirstOptional')}
                type="text"
                inputMode="decimal"
                placeholder="e.g. 1000"
                value={saveFirst}
                onChange={(e) => setSaveFirst(e.target.value)}
              />
            </>
          )}

          {mode === 'save' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSaveDirection('to_savings')}
                className={`py-2.5 px-3 rounded-xl text-xs font-medium border cursor-pointer ${
                  saveDirection === 'to_savings'
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                    : 'border-[var(--border-glass)] text-[var(--text-muted)]'
                }`}
              >
                {isBn ? 'পরে সেভ (+সেভিংস)' : 'Save Later (+Savings)'}
              </button>
              <button
                type="button"
                onClick={() => setSaveDirection('from_savings')}
                className={`py-2.5 px-3 rounded-xl text-xs font-medium border cursor-pointer ${
                  saveDirection === 'from_savings'
                    ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                    : 'border-[var(--border-glass)] text-[var(--text-muted)]'
                }`}
              >
                {isBn ? 'উত্তোলন (-সেভিংস)' : 'Withdraw (-Savings)'}
              </button>
            </div>
          )}

          <Input
            label={t('noteOptional')}
            type="text"
            placeholder={
              mode === 'expense'
                ? isBn
                  ? 'যেমন: আজকের খরচ'
                  : 'e.g. Daily spend'
                : mode === 'income'
                  ? isBn
                    ? 'যেমন: মাসিক খরচ'
                    : 'e.g. Monthly support'
                  : isBn
                    ? 'যেমন: ল্যাপটপ ফান্ড'
                    : 'e.g. Laptop fund'
            }
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          {mode === 'expense' && (
            <div>
              <button
                type="button"
                onClick={() => setShowMore((v) => !v)}
                className="text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                {showMore
                  ? isBn
                    ? 'অতিরিক্ত তথ্য লুকান'
                    : 'Hide optional details'
                  : isBn
                    ? '+ ক্যাটাগরি বা তারিখ যোগ করুন (ঐচ্ছিক)'
                    : '+ Add category or date (optional)'}
              </button>

              {showMore && (
                <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="min-h-[42px] px-3 text-xs text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
                  >
                    <option value="" className="bg-slate-900">
                      {isBn ? 'ক্যাটাগরি ছাড়া' : 'No category'}
                    </option>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-slate-900">
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="min-h-[42px] px-3 text-xs text-[var(--text-main)] bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl"
                  />
                </div>
              )}
            </div>
          )}

          {mode !== 'expense' && (
            <Input
              label={isBn ? 'তারিখ' : 'Date'}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          )}

          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
              {error}
            </p>
          )}

          <div className="pt-1 flex justify-center">
            <button
              type="submit"
              disabled={loading}
              className="w-52 min-h-[44px] px-8 rounded-full backdrop-blur-xl bg-sky-500/15 border border-sky-400/35 text-sky-100 text-sm font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_24px_rgba(56,189,248,0.18)] hover:bg-sky-500/25 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? (isBn ? 'সেভ হচ্ছে...' : 'Saving...') : isBn ? 'সেভ করুন' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
