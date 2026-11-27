import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Award, CheckCircle2, GraduationCap, Plus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { ProgressRing } from '../components/ui/ProgressRing';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';
import { computeWaiverSavings } from '../lib/accounting';
import { formatMoney, parseAmountToPaisa } from '../lib/money';
import { supabase } from '../lib/supabase';
import type {
  AcademicProgram,
  ScholarshipOrWaiver,
  Semester,
  UniversityFee,
  UniversityPayment,
} from '../types/database';

const FEE_CATEGORIES = [
  'Tuition',
  'Admission',
  'Registration',
  'Examination',
  'Laboratory',
  'Library',
  'Retake',
  'Project',
  'Other Academic Fees',
];

export function UniversityPage() {
  const { user, profile } = useAuth();
  const { t } = usePreferences();
  const currency = profile?.currency || 'BDT';

  const [program, setProgram] = useState<AcademicProgram | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [fees, setFees] = useState<UniversityFee[]>([]);
  const [payments, setPayments] = useState<UniversityPayment[]>([]);
  const [waivers, setWaivers] = useState<ScholarshipOrWaiver[]>([]);
  const [selectedSemId, setSelectedSemId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Setup Program form
  const [uniName, setUniName] = useState('');
  const [dept, setDept] = useState('');
  const [progName, setProgName] = useState('B.Sc. Engineering');
  const [structure, setStructure] = useState('Tri-semester');

  // Add Semester form
  const [semName, setSemName] = useState('');

  // Add Fee form
  const [feeTitle, setFeeTitle] = useState('');
  const [feeCategory, setFeeCategory] = useState('Tuition');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeDueDate, setFeeDueDate] = useState('');
  const [feeInstallments, setFeeInstallments] = useState('3');

  // Add Waiver collapsible form
  const [showWaiverForm, setShowWaiverForm] = useState(false);
  const [waiverTitle, setWaiverTitle] = useState('');
  const [waiverType, setWaiverType] = useState<'percentage' | 'fixed'>('percentage');
  const [waiverValue, setWaiverValue] = useState('');

  // Pay Modal state
  const [payingFee, setPayingFee] = useState<UniversityFee | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payInstallment, setPayInstallment] = useState('1');
  const [submitting, setSubmitting] = useState(false);

  const loadUniversity = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [progRes, semRes, feeRes, payRes, waiRes] = await Promise.all([
      supabase.from('academic_programs').select('*').order('created_at', { ascending: true }).limit(1),
      supabase.from('semesters').select('*').order('semester_number', { ascending: true }),
      supabase.from('university_fees').select('*').order('created_at', { ascending: true }),
      supabase.from('university_payments').select('*').order('paid_on', { ascending: false }),
      supabase.from('scholarships_or_waivers').select('*').order('created_at', { ascending: false }),
    ]);

    const firstProg = (progRes.data?.[0] as AcademicProgram) || null;
    setProgram(firstProg);
    const semList = (semRes.data as Semester[]) || [];
    setSemesters(semList);
    if (semList.length > 0 && !selectedSemId) {
      setSelectedSemId(semList[semList.length - 1].id);
    }
    setFees((feeRes.data as UniversityFee[]) || []);
    setPayments((payRes.data as UniversityPayment[]) || []);
    setWaivers((waiRes.data as ScholarshipOrWaiver[]) || []);
    setLoading(false);
  }, [user, selectedSemId]);

  useEffect(() => {
    loadUniversity();
  }, [loadUniversity]);

  const handleCreateProgram = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !uniName.trim()) return;
    setError(null);
    const { error: err } = await supabase.from('academic_programs').insert({
      user_id: user.id,
      university_name: uniName.trim(),
      department: dept.trim(),
      program_name: progName.trim() || 'Undergraduate',
      duration_years: 4,
      semester_structure: structure,
    });
    if (err) setError(err.message);
    else loadUniversity();
  };

  const handleAddSemester = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !program || !semName.trim()) return;
    const { data, error: err } = await supabase
      .from('semesters')
      .insert({
        user_id: user.id,
        program_id: program.id,
        name: semName.trim(),
        semester_number: semesters.length + 1,
      })
      .select()
      .single();
    if (err) setError(err.message);
    else {
      setSemName('');
      if (data) setSelectedSemId((data as Semester).id);
      loadUniversity();
    }
  };

  const handleAddFee = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !selectedSemId || !feeTitle.trim()) return;
    setError(null);
    try {
      const paisa = parseAmountToPaisa(feeAmount);
      const { error: err } = await supabase.from('university_fees').insert({
        user_id: user.id,
        semester_id: selectedSemId,
        category: feeCategory,
        title: feeTitle.trim(),
        expected_amount_paisa: paisa,
        due_date: feeDueDate || null,
        planned_installments: Number.parseInt(feeInstallments, 10) || 1,
      });
      if (err) throw err;
      setFeeTitle('');
      setFeeAmount('');
      setFeeDueDate('');
      loadUniversity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add fee.');
    }
  };

  const handleAddWaiver = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !program || !waiverTitle.trim()) return;
    setError(null);
    try {
      const val =
        waiverType === 'percentage'
          ? Math.min(100, Math.max(0, Number.parseInt(waiverValue, 10) || 0))
          : parseAmountToPaisa(waiverValue);

      const { error: err } = await supabase.from('scholarships_or_waivers').insert({
        user_id: user.id,
        program_id: program.id,
        semester_id: selectedSemId || null,
        title: waiverTitle.trim(),
        waiver_type: waiverType,
        waiver_value: val,
      });
      if (err) throw err;
      setWaiverTitle('');
      setWaiverValue('');
      setShowWaiverForm(false);
      loadUniversity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add waiver.');
    }
  };

  const handlePayFee = async (e: FormEvent) => {
    e.preventDefault();
    if (!payingFee || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const paisa = parseAmountToPaisa(payAmount);
      const idempotencyKey = `${payingFee.id}-${Date.now()}`;
      const { error: rpcErr } = await supabase.rpc('record_university_payment', {
        p_fee_id: payingFee.id,
        p_amount_paisa: paisa,
        p_paid_on: new Date().toISOString().slice(0, 10),
        p_installment_number: Number.parseInt(payInstallment, 10) || 1,
        p_idempotency_key: idempotencyKey,
        p_note: null,
      });
      if (rpcErr) throw rpcErr;

      setPayingFee(null);
      setPayAmount('');
      window.dispatchEvent(new CustomEvent('pockent:refresh'));
      loadUniversity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalExpected = fees.reduce((acc, f) => acc + f.expected_amount_paisa, 0);
  const totalPaid = payments.reduce((acc, p) => acc + p.amount_paisa, 0);
  const totalWaiverSaved = waivers.reduce(
    (acc, w) => acc + computeWaiverSavings(totalExpected, w.waiver_type, w.waiver_value),
    0
  );
  const totalRemaining = Math.max(totalExpected - totalPaid, 0);
  const paidPercent = totalExpected > 0 ? Math.round((totalPaid / totalExpected) * 100) : 0;
  const activeFees = fees.filter((f) => f.semester_id === selectedSemId);
  const todayMs = new Date(new Date().toISOString().slice(0, 10)).getTime();

  if (loading) {
    return <div className="p-8 text-center text-xs text-[var(--text-muted)]">{t('loading')}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-main)]">{t('navUniversity')}</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {program
              ? `${program.university_name} • ${program.department || program.program_name} (${program.semester_structure})`
              : 'Track semesters, tuition installments, and academic fees'}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {!program ? (
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-main)]">
            <GraduationCap className="w-4 h-4 text-sky-400" />
            <span>Set Up Your University Profile</span>
          </div>
          <form onSubmit={handleCreateProgram} className="space-y-3.5">
            <Input
              label="University Name"
              placeholder="e.g. AIUB, BRACU, NSU, Daffodil..."
              value={uniName}
              onChange={(e) => setUniName(e.target.value)}
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                label="Department"
                placeholder="e.g. CSE"
                value={dept}
                onChange={(e) => setDept(e.target.value)}
              />
              <Input
                label="Program"
                placeholder="e.g. B.Sc. Engineering"
                value={progName}
                onChange={(e) => setProgName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-muted)]">
                Semester Structure
              </label>
              <select
                value={structure}
                onChange={(e) => setStructure(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
              >
                <option value="Tri-semester" className="bg-slate-900">Tri-semester (3 / year)</option>
                <option value="Bi-semester" className="bg-slate-900">Bi-semester (2 / year)</option>
                <option value="Custom" className="bg-slate-900">Custom</option>
              </select>
            </div>
            <Button type="submit">Save University Profile</Button>
          </form>
        </Card>
      ) : (
        <>
          {/* University Cost Reality Card */}
          <Card className="p-5 flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--text-muted)]">
                Academic Cost Summary
              </div>
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-[var(--text-muted)]">Expected</div>
                  <div className="text-sm sm:text-base font-bold text-[var(--text-main)] tabular-nums">
                    {formatMoney(totalExpected, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Paid</div>
                  <div className="text-sm sm:text-base font-bold text-emerald-400 tabular-nums">
                    {formatMoney(totalPaid, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Remaining</div>
                  <div className="text-sm sm:text-base font-bold text-amber-300 tabular-nums">
                    {formatMoney(totalRemaining, currency)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-wrap pt-1">
                {totalWaiverSaved > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs text-sky-400">
                    <Award className="w-3.5 h-3.5" />
                    {t('waiverSaved')}: {formatMoney(totalWaiverSaved, currency)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowWaiverForm((v) => !v)}
                  className="text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  + {t('addWaiver')}
                </button>
              </div>
            </div>

            <ProgressRing
              percent={paidPercent}
              size={76}
              strokeWidth={7}
              variant="blue-purple"
              sublabel="Paid"
            />
          </Card>

          {showWaiverForm && (
            <Card className="p-4 space-y-3">
              <form onSubmit={handleAddWaiver} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  placeholder="Title (e.g. 25% Merit Waiver)"
                  value={waiverTitle}
                  onChange={(e) => setWaiverTitle(e.target.value)}
                  required
                  className="min-h-[42px] px-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
                />
                <select
                  value={waiverType}
                  onChange={(e) => setWaiverType(e.target.value as 'percentage' | 'fixed')}
                  className="min-h-[42px] px-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
                >
                  <option value="percentage" className="bg-slate-900">Percentage (%)</option>
                  <option value="fixed" className="bg-slate-900">Fixed Amount (৳)</option>
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder={waiverType === 'percentage' ? 'e.g. 25' : 'e.g. 10000'}
                  value={waiverValue}
                  onChange={(e) => setWaiverValue(e.target.value)}
                  required
                  className="min-h-[42px] px-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
                />
                <Button type="submit" size="sm">
                  Save Waiver
                </Button>
              </form>
            </Card>
          )}

          {/* Semesters Selector + Quick Add Semester */}
          <Card className="p-4 space-y-3">
            <div className="flex gap-1.5 flex-wrap">
              {semesters.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSemId(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                    selectedSemId === s.id
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddSemester} className="flex gap-2">
              <input
                type="text"
                placeholder="New semester (e.g. Spring 2026)"
                value={semName}
                onChange={(e) => setSemName(e.target.value)}
                className="flex-1 min-h-[40px] px-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
              />
              <Button type="submit" size="sm" variant="secondary">
                <Plus className="w-3.5 h-3.5" /> Add Semester
              </Button>
            </form>
          </Card>

          {/* Add Fee to Selected Semester */}
          {selectedSemId && (
            <Card className="p-5 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Add Semester Fee
              </h2>
              <form onSubmit={handleAddFee} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                <input
                  type="text"
                  placeholder="Title (e.g. Tuition Fee)"
                  value={feeTitle}
                  onChange={(e) => setFeeTitle(e.target.value)}
                  required
                  className="min-h-[42px] px-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
                />
                <select
                  value={feeCategory}
                  onChange={(e) => setFeeCategory(e.target.value)}
                  className="min-h-[42px] px-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
                >
                  {FEE_CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-slate-900">
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Expected ৳"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  required
                  className="min-h-[42px] px-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
                />
                <input
                  type="date"
                  title="Due Date (Optional)"
                  value={feeDueDate}
                  onChange={(e) => setFeeDueDate(e.target.value)}
                  className="min-h-[42px] px-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    max="12"
                    placeholder="Inst."
                    value={feeInstallments}
                    onChange={(e) => setFeeInstallments(e.target.value)}
                    className="w-14 min-h-[42px] px-2 text-xs bg-[var(--bg-elevated)] border border-[var(--border-glass)] rounded-xl text-[var(--text-main)]"
                  />
                  <Button type="submit" size="sm" className="flex-1">
                    Add Fee
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Fees List */}
          <Card className="divide-y divide-[var(--border-glass)]">
            {activeFees.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                {semesters.length === 0
                  ? 'Add your first semester above to start tracking fees.'
                  : 'No fees added for this semester yet.'}
              </div>
            ) : (
              activeFees.map((fee) => {
                const feePayments = payments.filter((p) => p.fee_id === fee.id);
                const paid = feePayments.reduce((acc, p) => acc + p.amount_paisa, 0);
                const rem = Math.max(fee.expected_amount_paisa - paid, 0);
                const dueDays =
                  rem > 0 && fee.due_date
                    ? Math.round((new Date(fee.due_date).getTime() - todayMs) / 86400000)
                    : null;

                return (
                  <div key={fee.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-[var(--text-main)]">
                          {fee.title}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                          {fee.category}
                        </span>
                        {dueDays !== null && (
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full ${
                              dueDays <= 3
                                ? 'bg-rose-500/15 text-rose-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {dueDays < 0
                              ? t('overdue')
                              : dueDays === 0
                                ? t('dueToday')
                                : `${t('dueInDays')} ${dueDays} ${t('daysLabel')}`}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                        Expected: {formatMoney(fee.expected_amount_paisa, currency)} • Paid:{' '}
                        <span className="text-emerald-400">{formatMoney(paid, currency)}</span> •
                        Remaining:{' '}
                        <span className="text-amber-300">{formatMoney(rem, currency)}</span>
                      </p>
                    </div>

                    {rem === 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" /> Paid
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => {
                          setPayingFee(fee);
                          setPayInstallment(String(feePayments.length + 1));
                          setPayAmount('');
                        }}
                      >
                        Pay Installment
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </Card>
        </>
      )}

      {/* Pay Installment Modal */}
      {payingFee && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPayingFee(null);
          }}
        >
          <Card className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[var(--text-main)]">
              Pay: {payingFee.title}
            </h3>
            <form onSubmit={handlePayFee} className="space-y-3.5">
              <Input
                label="Payment Amount (৳)"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 4000"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                autoFocus
                required
              />
              <Input
                label="Installment Number"
                type="number"
                min="1"
                value={payInstallment}
                onChange={(e) => setPayInstallment(e.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setPayingFee(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={submitting}>
                  {submitting ? 'Recording...' : 'Confirm Payment'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
