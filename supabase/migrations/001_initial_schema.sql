-- Pockent — Initial PostgreSQL Schema & Row Level Security (RLS)
-- All monetary values are stored in integer paisa (1 BDT = 100 paisa) to prevent floating-point errors.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES & SETTINGS
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  currency text not null default 'BDT',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  daily_cash_tracking_enabled boolean not null default false,
  default_quick_entry boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Automatically provision profile + settings on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, currency)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'BDT'
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- 2. INCOME & SAVINGS
-- ============================================================================
create table if not exists public.income_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount_paisa bigint not null check (amount_paisa > 0),
  source text not null,
  occurred_on date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_income_user_date
  on public.income_transactions (user_id, occurred_on desc);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  target_amount_paisa bigint check (target_amount_paisa is null or target_amount_paisa > 0),
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.savings_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  goal_id uuid references public.savings_goals(id) on delete set null,
  direction text not null check (direction in ('to_savings', 'from_savings')),
  amount_paisa bigint not null check (amount_paisa > 0),
  occurred_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_savings_transfers_user_date
  on public.savings_transfers (user_id, occurred_on desc);

-- ============================================================================
-- 3. UNIVERSITY FINANCE
-- ============================================================================
create table if not exists public.academic_programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  university_name text not null,
  department text not null default '',
  program_name text not null default '',
  duration_years integer not null default 4 check (duration_years between 1 and 10),
  semester_structure text not null default 'Tri-semester',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  program_id uuid not null references public.academic_programs(id) on delete cascade,
  name text not null,
  semester_number integer not null check (semester_number > 0),
  start_date date,
  end_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.scholarships_or_waivers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  program_id uuid not null references public.academic_programs(id) on delete cascade,
  semester_id uuid references public.semesters(id) on delete cascade,
  title text not null,
  waiver_type text not null check (waiver_type in ('percentage', 'fixed')),
  waiver_value bigint not null check (waiver_value >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.university_fees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  category text not null,
  title text not null,
  expected_amount_paisa bigint not null check (expected_amount_paisa >= 0),
  due_date date,
  planned_installments integer not null default 1 check (planned_installments >= 1),
  created_at timestamptz not null default now()
);

create table if not exists public.university_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fee_id uuid not null references public.university_fees(id) on delete cascade,
  installment_number integer not null default 1 check (installment_number >= 1),
  amount_paisa bigint not null check (amount_paisa > 0),
  paid_on date not null default current_date,
  idempotency_key text,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

-- ============================================================================
-- 4. EXPENSES & DAILY CASH LOGS
-- ============================================================================
create table if not exists public.expense_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount_paisa bigint not null check (amount_paisa > 0),
  category text,
  description text,
  occurred_on date not null default current_date,
  is_quick_entry boolean not null default false,
  university_payment_id uuid unique references public.university_payments(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_expense_user_date
  on public.expense_transactions (user_id, occurred_on desc);

create table if not exists public.daily_cash_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  opening_balance_paisa bigint not null,
  closing_balance_paisa bigint,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) — STRICT USER ISOLATION
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.income_transactions enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_transfers enable row level security;
alter table public.academic_programs enable row level security;
alter table public.semesters enable row level security;
alter table public.scholarships_or_waivers enable row level security;
alter table public.university_fees enable row level security;
alter table public.university_payments enable row level security;
alter table public.expense_transactions enable row level security;
alter table public.daily_cash_logs enable row level security;

-- Profiles (keyed by id)
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Helper macro pattern for user_id-owned tables
create policy "Users manage own settings" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own income" on public.income_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own savings goals" on public.savings_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own savings transfers" on public.savings_transfers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own academic programs" on public.academic_programs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own semesters" on public.semesters
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own waivers" on public.scholarships_or_waivers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own university fees" on public.university_fees
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own university payments" on public.university_payments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own expenses" on public.expense_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own daily cash logs" on public.daily_cash_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 6. SERVER-SIDE FINANCIAL SOURCE OF TRUTH (ATOMIC RPCs)
-- ============================================================================

-- Returns authoritative balances for the authenticated user
create or replace function public.get_financial_summary(
  p_month_start date default date_trunc('month', current_date)::date
)
returns table (
  total_income_paisa bigint,
  total_expenses_paisa bigint,
  transfers_to_savings_paisa bigint,
  transfers_from_savings_paisa bigint,
  available_balance_paisa bigint,
  savings_balance_paisa bigint,
  total_financial_balance_paisa bigint,
  monthly_income_paisa bigint,
  monthly_expenses_paisa bigint,
  outstanding_university_fees_paisa bigint
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_month_end date := (p_month_start + interval '1 month')::date;
begin
  return query
  with inc as (
    select
      coalesce(sum(amount_paisa), 0)::bigint as total_inc,
      coalesce(sum(amount_paisa) filter (where occurred_on >= p_month_start and occurred_on < v_month_end), 0)::bigint as month_inc
    from public.income_transactions
    where user_id = v_uid
  ),
  exp as (
    select
      coalesce(sum(amount_paisa), 0)::bigint as total_exp,
      coalesce(sum(amount_paisa) filter (where occurred_on >= p_month_start and occurred_on < v_month_end), 0)::bigint as month_exp
    from public.expense_transactions
    where user_id = v_uid
  ),
  sav as (
    select
      coalesce(sum(amount_paisa) filter (where direction = 'to_savings'), 0)::bigint as to_sav,
      coalesce(sum(amount_paisa) filter (where direction = 'from_savings'), 0)::bigint as from_sav
    from public.savings_transfers
    where user_id = v_uid
  ),
  uni as (
    select
      coalesce(sum(greatest(f.expected_amount_paisa - coalesce(p.paid, 0), 0)), 0)::bigint as outstanding
    from public.university_fees f
    left join (
      select fee_id, sum(amount_paisa)::bigint as paid
      from public.university_payments
      where user_id = v_uid
      group by fee_id
    ) p on p.fee_id = f.id
    where f.user_id = v_uid
  )
  select
    inc.total_inc,
    exp.total_exp,
    sav.to_sav,
    sav.from_sav,
    (inc.total_inc - exp.total_exp - sav.to_sav + sav.from_sav)::bigint as available_balance_paisa,
    (sav.to_sav - sav.from_sav)::bigint as savings_balance_paisa,
    (inc.total_inc - exp.total_exp)::bigint as total_financial_balance_paisa,
    inc.month_inc,
    exp.month_exp,
    uni.outstanding
  from inc, exp, sav, uni;
end;
$$;

-- Atomically record income + optional Save First allocation
create or replace function public.create_income_with_savings(
  p_amount_paisa bigint,
  p_source text,
  p_occurred_on date default current_date,
  p_note text default null,
  p_savings_paisa bigint default 0,
  p_goal_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_income_id uuid;
begin
  if p_amount_paisa <= 0 then
    raise exception 'Income amount must be positive';
  end if;
  if p_savings_paisa < 0 or p_savings_paisa > p_amount_paisa then
    raise exception 'Savings allocation must be between 0 and income amount';
  end if;

  insert into public.income_transactions (user_id, amount_paisa, source, occurred_on, note)
  values (v_uid, p_amount_paisa, p_source, p_occurred_on, p_note)
  returning id into v_income_id;

  if p_savings_paisa > 0 then
    insert into public.savings_transfers (user_id, goal_id, direction, amount_paisa, occurred_on, note)
    values (v_uid, p_goal_id, 'to_savings', p_savings_paisa, p_occurred_on, coalesce('Save First: ' || p_source, 'Save First'));
  end if;

  return v_income_id;
end;
$$;

-- Atomically record a university payment and reflect it as an actual expense
create or replace function public.record_university_payment(
  p_fee_id uuid,
  p_amount_paisa bigint,
  p_paid_on date default current_date,
  p_installment_number integer default 1,
  p_idempotency_key text default null,
  p_note text default null
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_fee record;
  v_payment_id uuid;
begin
  if p_amount_paisa <= 0 then
    raise exception 'Payment amount must be positive';
  end if;

  select id, title, category into v_fee
  from public.university_fees
  where id = p_fee_id and user_id = v_uid;

  if not found then
    raise exception 'University fee not found';
  end if;

  insert into public.university_payments (
    user_id, fee_id, installment_number, amount_paisa, paid_on, idempotency_key, note
  )
  values (
    v_uid, p_fee_id, p_installment_number, p_amount_paisa, p_paid_on, p_idempotency_key, p_note
  )
  returning id into v_payment_id;

  insert into public.expense_transactions (
    user_id, amount_paisa, category, description, occurred_on, is_quick_entry, university_payment_id
  )
  values (
    v_uid,
    p_amount_paisa,
    'Education',
    v_fee.title || ' (Installment #' || p_installment_number || ')',
    p_paid_on,
    false,
    v_payment_id
  );

  return v_payment_id;
end;
$$;
