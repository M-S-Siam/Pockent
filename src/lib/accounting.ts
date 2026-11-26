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
