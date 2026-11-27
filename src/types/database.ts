export interface Profile {
  id: string;
  full_name: string;
  currency: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  user_id: string;
  daily_cash_tracking_enabled: boolean;
  default_quick_entry: boolean;
  monthly_budget_paisa?: number | null;
  updated_at: string;
}

export interface FinancialSummary {
  total_income_paisa: number;
  total_expenses_paisa: number;
  transfers_to_savings_paisa: number;
  transfers_from_savings_paisa: number;
  available_balance_paisa: number;
  savings_balance_paisa: number;
  total_financial_balance_paisa: number;
  monthly_income_paisa: number;
  monthly_expenses_paisa: number;
  outstanding_university_fees_paisa: number;
}

export interface IncomeTransaction {
  id: string;
  user_id: string;
  amount_paisa: number;
  source: string;
  occurred_on: string;
  note: string | null;
  created_at: string;
}

export interface ExpenseTransaction {
  id: string;
  user_id: string;
  amount_paisa: number;
  category: string | null;
  description: string | null;
  occurred_on: string;
  is_quick_entry: boolean;
  university_payment_id: string | null;
  created_at: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount_paisa: number | null;
  is_archived: boolean;
  created_at: string;
}

export interface SavingsTransfer {
  id: string;
  user_id: string;
  goal_id: string | null;
  direction: 'to_savings' | 'from_savings';
  amount_paisa: number;
  occurred_on: string;
  note: string | null;
  created_at: string;
}

export interface DailyCashLog {
  id: string;
  user_id: string;
  log_date: string;
  opening_balance_paisa: number;
  closing_balance_paisa: number | null;
  note: string | null;
  created_at: string;
}

export interface AcademicProgram {
  id: string;
  user_id: string;
  university_name: string;
  department: string;
  program_name: string;
  duration_years: number;
  semester_structure: string;
  created_at: string;
}

export interface Semester {
  id: string;
  user_id: string;
  program_id: string;
  name: string;
  semester_number: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

export interface ScholarshipOrWaiver {
  id: string;
  user_id: string;
  program_id: string;
  semester_id: string | null;
  title: string;
  waiver_type: 'percentage' | 'fixed';
  waiver_value: number;
  created_at: string;
}

export interface UniversityFee {
  id: string;
  user_id: string;
  semester_id: string;
  category: string;
  title: string;
  expected_amount_paisa: number;
  due_date: string | null;
  planned_installments: number;
  created_at: string;
}

export interface UniversityPayment {
  id: string;
  user_id: string;
  fee_id: string;
  installment_number: number;
  amount_paisa: number;
  paid_on: string;
  idempotency_key: string | null;
  note: string | null;
  created_at: string;
}
