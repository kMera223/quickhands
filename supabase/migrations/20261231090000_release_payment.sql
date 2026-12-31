-- =========================================================
-- Phase 6, first half: release the held money (SIMULATED payout)
--
-- Paystack blocks transfers on our account, so no real money is sent.
-- The payout is only written down in our own payments table.
-- =========================================================

alter table public.payments
  add column released_at timestamptz,                         -- when it was released
  add column payout_simulated boolean not null default false; -- true = no real transfer was made

-- Only the accepted worker, and only when the job is confirmed, the code was
-- accepted and there is a successful payment. Returns:
--   'released'         = the payout was recorded just now
--   'already released' = it was done before; nothing was changed
-- Everything here is one transaction: either all of it happens, or none of it.
create function public.release_payment(p_job uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_status public.job_status;
begin
  -- Lock the job: a second call at the same moment waits here, then sees 'released'
  select status into v_status from public.jobs
  where id = p_job and worker_id = auth.uid() for update;
  if not found then
    raise exception 'This is not your job';
  end if;

  if v_status = 'released' then return 'already released'; end if;
  if v_status <> 'confirmed' then
    raise exception 'Payment cannot be released at this stage';
  end if;

  if not exists (
    select 1 from public.job_confirmations
    where job_id = p_job and verified_at is not null) then
    raise exception 'Enter the code from the SMS first';
  end if;

  -- A job has at most one successful payment (see one_successful_payment_per_job).
  -- transfer_reference is unique, so a job can never be paid out twice.
  update public.payments
  set status = 'released',
      transfer_reference = 'release_' || p_job,
      released_at = now(),
      payout_simulated = true
  where job_id = p_job and status = 'success';
  if not found then
    raise exception 'There is no successful payment to release for this job';
  end if;

  update public.jobs set status = 'released'
  where id = p_job and status = 'confirmed';

  return 'released';
end; $$;

revoke execute on function public.release_payment(uuid) from public, anon, authenticated;
grant execute on function public.release_payment(uuid) to authenticated;
