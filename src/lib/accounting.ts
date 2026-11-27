/**
 * Pure integer-paisa financial accounting engine.
 * Mirrors PostgreSQL server-side rules so client-side previews and tests are 100% consistent.
 */

export interface LedgerInput {
  incomesPaisa: number[];
  expensesPaisa: number[];
  transfersToSavingsPaisa: number[];
  transfersFromSavingsPaisa: number[];
  universityFees?: Array<{
    expectedPaisa: number;
    paidPaisa: number;
  }>;
}

export interface AccountingResult {
  totalIncomePaisa: number;
  totalExpensesPaisa: number;
  transfersToSavingsPaisa: number;
  transfersFromSavingsPaisa: number;
  availableBalancePaisa: number;
  savingsBalancePaisa: number;
  totalFinancialBalancePaisa: number;
  outstandingUniversityFeesPaisa: number;
}

export function computeBalances(input: LedgerInput): AccountingResult {
  const sum = (arr: number[]) => arr.reduce((acc, v) => acc + v, 0);

  const totalIncomePaisa = sum(input.incomesPaisa);
  const totalExpensesPaisa = sum(input.expensesPaisa);
  const transfersToSavingsPaisa = sum(input.transfersToSavingsPaisa);
  const transfersFromSavingsPaisa = sum(input.transfersFromSavingsPaisa);

  const availableBalancePaisa =
    totalIncomePaisa -
    totalExpensesPaisa -
    transfersToSavingsPaisa +
    transfersFromSavingsPaisa;

  const savingsBalancePaisa = transfersToSavingsPaisa - transfersFromSavingsPaisa;
  const totalFinancialBalancePaisa = availableBalancePaisa + savingsBalancePaisa;

  const outstandingUniversityFeesPaisa = (input.universityFees ?? []).reduce(
    (acc, fee) => acc + Math.max(fee.expectedPaisa - fee.paidPaisa, 0),
    0
  );

  return {
    totalIncomePaisa,
    totalExpensesPaisa,
    transfersToSavingsPaisa,
    transfersFromSavingsPaisa,
    availableBalancePaisa,
    savingsBalancePaisa,
    totalFinancialBalancePaisa,
    outstandingUniversityFeesPaisa,
  };
}

export function computeDailyClosingBalance(params: {
  openingPaisa: number;
  incomePaisa: number;
  expensesPaisa: number;
  toSavingsPaisa: number;
  fromSavingsPaisa: number;
}): number {
  return (
    params.openingPaisa +
    params.incomePaisa -
    params.expensesPaisa -
    params.toSavingsPaisa +
    params.fromSavingsPaisa
  );
}

export function computeSafeToSpendPerDay(
  monthlyBudgetPaisa: number,
  monthlyExpensesPaisa: number,
  today: Date = new Date()
): { remainingPaisa: number; daysLeft: number; perDayPaisa: number } {
  const year = today.getFullYear();
  const month = today.getMonth();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
  const daysLeft = Math.max(totalDaysInMonth - today.getDate() + 1, 1);
  const remainingPaisa = Math.max(monthlyBudgetPaisa - monthlyExpensesPaisa, 0);
  const perDayPaisa = Math.floor(remainingPaisa / daysLeft);
  return { remainingPaisa, daysLeft, perDayPaisa };
}

export function computeSelfReliancePercent(
  selfEarnedIncomePaisa: number,
  monthlyExpensesPaisa: number
): number {
  if (selfEarnedIncomePaisa <= 0) return 0;
  if (monthlyExpensesPaisa <= 0) return 100;
  return Math.min(100, Math.round((selfEarnedIncomePaisa / monthlyExpensesPaisa) * 100));
}

export function computeWaiverSavings(
  expectedPaisa: number,
  waiverType: 'percentage' | 'fixed',
  waiverValue: number
): number {
  if (expectedPaisa <= 0 || waiverValue <= 0) return 0;
  if (waiverType === 'percentage') {
    const pct = Math.min(100, waiverValue);
    return Math.round((expectedPaisa * pct) / 100);
  }
  return Math.min(expectedPaisa, waiverValue);
}
