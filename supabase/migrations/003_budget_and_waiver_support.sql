-- Add optional monthly spending budget for Safe-to-Spend per day guide
alter table public.user_settings
  add column if not exists monthly_budget_paisa bigint check (monthly_budget_paisa is null or monthly_budget_paisa > 0);
