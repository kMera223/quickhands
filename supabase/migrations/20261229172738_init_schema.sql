-- =========================================================
-- QuickHands MVP schema (PostgreSQL / Supabase)
-- =========================================================

-- Helper functions live here. The API does not expose this schema.
create schema private;

-- 1. Job stages (the "state machine")
create type public.job_status as enum
  ('posted','accepted','awaiting_payment','held','confirmed','released','cancelled','refunded');

-- =========================================================
-- Tables
-- =========================================================

-- 2. Profiles: one row per user (employer or worker).
-- The row is kept (with personal details removed) after an account is deleted,
-- so old jobs and payments still point to something. That is why "id" has no
-- foreign key to auth.users; the triggers below keep the two in step.
create table public.profiles (
  id uuid primary key,
  full_name text,
  phone text,
  role text check (role in ('employer','worker')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz            -- set when the account is deleted
);

-- 3. Worker payout details. PRIVATE: the app cannot read this table.
create table public.payout_details (
  worker_id uuid primary key references public.profiles(id) on delete cascade,
  momo_number text not null,
  momo_network text not null,       -- e.g. MTN, VOD, ATL
  paystack_recipient_code text,     -- saved by an Edge Function after payout setup
  updated_at timestamptz not null default now()
);

-- 4. Jobs. Everything here is visible to anyone browsing open jobs,
-- so never add private details to this table.
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.profiles(id),
  worker_id uuid references public.profiles(id),
  title text not null,
  description text,
  area text not null check (trim(area) <> ''),   -- public, e.g. "Madina, near the market"
  price_pesewas int not null check (price_pesewas > 0),   -- GHS 80 = 8000
  scheduled_for timestamptz,
  status public.job_status not null default 'posted',
  created_at timestamptz not null default now()
);
create index on public.jobs (status);
create index on public.jobs (employer_id);
create index on public.jobs (worker_id);

-- 5. On-site contact, e.g. "Grandma", and the exact address. Only the job's
-- employer can read it, plus the accepted worker while the job is active.
create table public.job_contacts (
  job_id uuid primary key references public.jobs(id) on delete cascade,
  name text,
  phone text not null,
  address text not null check (trim(address) <> '')   -- exact place or directions
);

-- 6. Confirmation codes. PRIVATE: the app cannot read this table.
create table public.job_confirmations (
  job_id uuid primary key references public.jobs(id) on delete cascade,
  code_hash text not null,          -- only the hash, never the code itself
  attempts int not null default 0 check (attempts between 0 and 3),  -- 3 = locked
  created_at timestamptz not null default now()
);

-- 7. Applications: a worker can apply to a job only once
create table public.applications (
  job_id uuid references public.jobs(id) on delete cascade,
  worker_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (job_id, worker_id)
);
create index on public.applications (worker_id);

-- 8. Payments: one row per attempt, each with its own Paystack reference
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id),
  reference text unique not null,                  -- e.g. qh_<jobId>_<attempt>
  amount_pesewas int not null check (amount_pesewas > 0),
  status text not null default 'initialized'
    check (status in ('initialized','success','released','refund_pending','refunded','failed')),
  transfer_reference text unique,                  -- release_<jobId>
  created_at timestamptz not null default now()
);
create index on public.payments (job_id);
-- Many attempts are fine, but only one can hold (or have paid out) the money
create unique index one_successful_payment_per_job on public.payments (job_id)
  where status in ('success','released');

-- 9. Webhook events: the idempotency guard (each event stored once).
-- Skip a repeated event only if processed_at is set. If it is null, the
-- earlier try crashed, so process it again.
create table public.webhook_events (
  event_key text primary key,       -- e.g. "charge.success:<reference>"
  payload jsonb,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

-- =========================================================
-- Account created / deleted
-- =========================================================

-- Automatically create a profile when someone signs up
create function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (new.id,
          new.raw_user_meta_data->>'full_name',
          new.raw_user_meta_data->>'phone',
          new.raw_user_meta_data->>'role');
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- When an account is deleted: erase personal details, keep job history.
-- Refused while the user still has a job in progress (money may be involved).
create function private.handle_deleted_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.jobs
    where (employer_id = old.id or worker_id = old.id)
      and status in ('accepted','awaiting_payment','held','confirmed')) then
    raise exception 'Account has a job in progress and cannot be deleted yet';
  end if;

  update public.jobs set status = 'cancelled'
  where employer_id = old.id and status = 'posted';

  delete from public.applications a using public.jobs j
  where a.job_id = j.id and a.worker_id = old.id and j.status = 'posted';

  delete from public.job_contacts c using public.jobs j
  where c.job_id = j.id and j.employer_id = old.id;

  delete from public.payout_details where worker_id = old.id;

  update public.profiles
  set full_name = 'Deleted user', phone = null, deleted_at = now()
  where id = old.id;

  return old;
end; $$;

create trigger on_auth_user_deleted
  before delete on auth.users
  for each row execute function private.handle_deleted_user();

-- =========================================================
-- Helpers for the security rules
-- They run as "security definer", so they skip RLS. That is what stops
-- rules on different tables from checking each other in an endless loop.
-- =========================================================

create function private.my_role()
returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and deleted_at is null;
$$;

create function private.i_applied_to(p_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications
    where job_id = p_job and worker_id = auth.uid());
$$;

create function private.i_have_payout_details()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.payout_details where worker_id = auth.uid());
$$;

-- =========================================================
-- Table permissions: start from nothing, then allow only what is needed
-- =========================================================
revoke all on public.profiles, public.payout_details, public.jobs, public.job_contacts,
  public.job_confirmations, public.applications, public.payments, public.webhook_events
  from anon, authenticated;

grant select on public.profiles, public.jobs, public.job_contacts,
  public.applications, public.payments to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;  -- the only editable fields
grant insert (job_id, worker_id) on public.applications to authenticated;

-- Edge Functions use the service role
grant all on public.profiles, public.payout_details, public.jobs, public.job_contacts,
  public.job_confirmations, public.applications, public.payments, public.webhook_events
  to service_role;

-- =========================================================
-- Row Level Security: which rows each user can see and change
-- =========================================================
alter table public.profiles          enable row level security;
alter table public.jobs              enable row level security;
alter table public.job_contacts      enable row level security;
alter table public.applications      enable row level security;
alter table public.payments          enable row level security;
-- No policies on these three = the app can't touch them
alter table public.payout_details    enable row level security;
alter table public.job_confirmations enable row level security;
alter table public.webhook_events    enable row level security;

-- Profiles
create policy "read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = auth.uid() and deleted_at is null)
  with check (id = auth.uid());
create policy "employer reads applicants" on public.profiles
  for select to authenticated using (exists (
    select 1 from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.worker_id = profiles.id and j.employer_id = auth.uid()));

-- Jobs
create policy "read relevant jobs" on public.jobs
  for select to authenticated using (
    employer_id = auth.uid()          -- my own posted jobs
    or worker_id = auth.uid()         -- jobs I've been accepted on
    or status = 'posted'              -- open jobs anyone can browse
    or private.i_applied_to(id));     -- jobs I applied to, even if someone else got them
-- No insert or update policy on purpose: use the functions below.

-- On-site contact
create policy "employer reads own job contact" on public.job_contacts
  for select to authenticated using (exists (
    select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid()));
create policy "accepted worker reads active job contact" on public.job_contacts
  for select to authenticated using (exists (
    select 1 from public.jobs j
    where j.id = job_id and j.worker_id = auth.uid()
      and j.status in ('accepted','awaiting_payment','held')));

-- Applications (a worker must save payout details before applying)
create policy "read relevant applications" on public.applications
  for select to authenticated using (
    worker_id = auth.uid()
    or exists (select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid()));
create policy "workers apply to open jobs" on public.applications
  for insert to authenticated with check (
    worker_id = auth.uid()
    and private.my_role() = 'worker'
    and private.i_have_payout_details()
    and exists (select 1 from public.jobs j where j.id = job_id and j.status = 'posted'));

-- Payments: employer can view their job's payments; only Edge Functions write
create policy "employer reads own payments" on public.payments
  for select to authenticated using (exists (
    select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid()));

-- =========================================================
-- Functions the app calls with supabase.rpc
-- =========================================================

-- Employer posts a job. The job and its private contact are saved together,
-- and the job always starts as 'posted' with no worker, code or payment.
create function public.post_job(
  p_title text,
  p_price_pesewas int,
  p_area text,
  p_address text,
  p_onsite_phone text,
  p_onsite_name text default null,
  p_description text default null,
  p_scheduled_for timestamptz default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_job uuid;
begin
  if private.my_role() is distinct from 'employer' then
    raise exception 'Only employers can post jobs';
  end if;

  insert into public.jobs (employer_id, title, description, area, price_pesewas, scheduled_for)
  values (auth.uid(), p_title, p_description, p_area, p_price_pesewas, p_scheduled_for)
  returning id into v_job;

  insert into public.job_contacts (job_id, name, phone, address)
  values (v_job, p_onsite_name, p_onsite_phone, p_address);

  return v_job;
end; $$;

-- Worker saves their MoMo wallet. Changing it clears the old Paystack
-- recipient code, so money can't go to the previous wallet.
create function public.set_payout_details(p_momo_number text, p_momo_network text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if private.my_role() is distinct from 'worker' then
    raise exception 'Only workers can save payout details';
  end if;

  insert into public.payout_details (worker_id, momo_number, momo_network)
  values (auth.uid(), p_momo_number, p_momo_network)
  on conflict (worker_id) do update
    set momo_number = excluded.momo_number,
        momo_network = excluded.momo_network,
        paystack_recipient_code = null,
        updated_at = now();
end; $$;

-- Employer accepts one applicant. Only works if the job is still 'posted',
-- so two acceptances at the same moment can't both succeed.
create function public.accept_worker(p_job uuid, p_worker uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.applications where job_id = p_job and worker_id = p_worker) then
    raise exception 'This worker has not applied for this job';
  end if;

  -- Without a wallet, the payout would fail at the very end
  if not exists (select 1 from public.payout_details where worker_id = p_worker) then
    raise exception 'This worker has not saved payout details yet';
  end if;

  update public.jobs set worker_id = p_worker, status = 'accepted'
  where id = p_job and employer_id = auth.uid() and status = 'posted';

  if not found then
    raise exception 'Job cannot be accepted (not yours, or no longer open)';
  end if;
end; $$;

-- Employer cancels a job before any money is held.
-- (Cancelling a held job = refund, handled by an Edge Function in Phase 6.)
create function public.cancel_job(p_job uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.jobs set status = 'cancelled'
  where id = p_job and employer_id = auth.uid()
    and status in ('posted','accepted','awaiting_payment');

  if not found then
    raise exception 'Job cannot be cancelled at this stage';
  end if;
end; $$;

-- =========================================================
-- Function for the Paystack webhook only (service role)
-- =========================================================

-- Call after Paystack confirms a payment succeeded. Returns:
--   'held'   = the money is now held for this job
--   'refund' = don't keep it (job cancelled, already paid, or wrong amount);
--              the Edge Function must refund it, then mark it 'refunded'
--   'done'   = this payment was already released or refunded
-- Safe to call twice: a repeat gives the same answer and changes nothing.
create function public.record_payment_success(p_reference text, p_amount_pesewas int)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_payment public.payments;
  v_job uuid;
begin
  select job_id into v_job from public.payments where reference = p_reference;
  if not found then
    raise exception 'Unknown payment reference';
  end if;

  -- Lock the job so a cancel or second payment at the same moment has to wait
  perform 1 from public.jobs where id = v_job for update;
  select * into v_payment from public.payments where reference = p_reference for update;

  if v_payment.status = 'success' then return 'held'; end if;
  if v_payment.status = 'refund_pending' then return 'refund'; end if;
  if v_payment.status in ('released','refunded') then return 'done'; end if;

  if p_amount_pesewas = v_payment.amount_pesewas then
    update public.jobs set status = 'held'
    where id = v_job and status = 'awaiting_payment';

    if found then
      update public.payments set status = 'success' where id = v_payment.id;
      return 'held';
    end if;
  end if;

  update public.payments set status = 'refund_pending' where id = v_payment.id;
  return 'refund';
end; $$;

-- =========================================================
-- Who may run each function
-- =========================================================
revoke execute on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.my_role(), private.i_applied_to(uuid),
  private.i_have_payout_details() to authenticated;

revoke execute on function
  public.post_job(text, int, text, text, text, text, text, timestamptz),
  public.set_payout_details(text, text),
  public.accept_worker(uuid, uuid),
  public.cancel_job(uuid),
  public.record_payment_success(text, int)
  from public, anon, authenticated;

grant execute on function
  public.post_job(text, int, text, text, text, text, text, timestamptz),
  public.set_payout_details(text, text),
  public.accept_worker(uuid, uuid),
  public.cancel_job(uuid)
  to authenticated;

grant execute on function public.record_payment_success(text, int) to service_role;
