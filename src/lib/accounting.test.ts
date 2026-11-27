import { describe, expect, it } from 'vitest';
import {
  computeBalances,
  computeDailyClosingBalance,
  computeSafeToSpendPerDay,
  computeSelfReliancePercent,
  computeWaiverSavings,
} from './accounting';
import { formatMoney, parseAmountToPaisa } from './money';

describe('Pockent Financial Accounting Rules', () => {
  it('Scenario A: Income ৳5,000 + Save First ৳1,000 + Expense ৳500', () => {
    const res = computeBalances({
      incomesPaisa: [parseAmountToPaisa('5000')],
      transfersToSavingsPaisa: [parseAmountToPaisa('1000')],
      transfersFromSavingsPaisa: [],
      expensesPaisa: [parseAmountToPaisa('500')],
    });

    expect(res.availableBalancePaisa).toBe(350000);
    expect(res.savingsBalancePaisa).toBe(100000);
    expect(res.totalFinancialBalancePaisa).toBe(450000);
    expect(res.totalIncomePaisa).toBe(500000);
    expect(res.totalExpensesPaisa).toBe(50000);
  });

  it('Scenario B: Save Later transfer ৳500 from ৳2,000 available keeps total wealth unchanged', () => {
    const res = computeBalances({
      incomesPaisa: [200000],
      expensesPaisa: [],
      transfersToSavingsPaisa: [50000],
      transfersFromSavingsPaisa: [],
    });

    expect(res.availableBalancePaisa).toBe(150000);
    expect(res.savingsBalancePaisa).toBe(50000);
    expect(res.totalFinancialBalancePaisa).toBe(200000);
    expect(res.totalExpensesPaisa).toBe(0);
  });

  it('Scenario C: Savings withdrawal ৳300 increases available and decreases savings without recording income', () => {
    const res = computeBalances({
      incomesPaisa: [100000],
      expensesPaisa: [],
      transfersToSavingsPaisa: [50000],
      transfersFromSavingsPaisa: [30000],
    });

    expect(res.availableBalancePaisa).toBe(80000);
    expect(res.savingsBalancePaisa).toBe(20000);
    expect(res.totalIncomePaisa).toBe(100000);
    expect(res.totalFinancialBalancePaisa).toBe(100000);
  });

  it('Scenario D: Expected University Fee ৳10,000 with ৳4,000 paid counts only ৳4,000 as expense', () => {
    const res = computeBalances({
      incomesPaisa: [1500000],
      expensesPaisa: [400000],
      transfersToSavingsPaisa: [],
      transfersFromSavingsPaisa: [],
      universityFees: [{ expectedPaisa: 1000000, paidPaisa: 400000 }],
    });

    expect(res.totalExpensesPaisa).toBe(400000);
    expect(res.outstandingUniversityFeesPaisa).toBe(600000);
    expect(res.availableBalancePaisa).toBe(1100000);
  });

  it('Daily cash tracking accounts for all balance events accurately', () => {
    const closing = computeDailyClosingBalance({
      openingPaisa: 50000,
      incomePaisa: 0,
      expensesPaisa: 48000,
      toSavingsPaisa: 0,
      fromSavingsPaisa: 0,
    });
    expect(closing).toBe(2000);
    expect(formatMoney(closing, 'BDT')).toBe('৳20');
  });

  it('Safe-to-spend per day divides remaining budget across remaining days', () => {
    const res = computeSafeToSpendPerDay(600000, 150000, new Date('2026-11-16'));
    expect(res.daysLeft).toBe(15);
    expect(res.remainingPaisa).toBe(450000);
    expect(res.perDayPaisa).toBe(30000);
  });

  it('Self-reliance percent and waiver savings calculate accurately', () => {
    expect(computeSelfReliancePercent(200000, 500000)).toBe(40);
    expect(computeWaiverSavings(3000000, 'percentage', 25)).toBe(750000);
    expect(computeWaiverSavings(3000000, 'fixed', 500000)).toBe(500000);
  });
});
