-- =========================================================
-- The worker starts the job, then says it is done
-- held -> in_progress -> work_done
-- =========================================================

-- Only the accepted worker, and only once the money is held.
create function public.start_work(p_job uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.jobs set status = 'in_progress'
  where id = p_job and worker_id = auth.uid() and status = 'held';

  if not found then
    raise exception 'Work cannot be started (not your job, or not at this stage)';
  end if;
end; $$;

-- Only the accepted worker, and only after starting. This does not release any
-- money: the work must still be confirmed on site.
create function public.complete_work(p_job uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.jobs set status = 'work_done'
  where id = p_job and worker_id = auth.uid() and status = 'in_progress';

  if not found then
    raise exception 'Work cannot be completed (not your job, or not at this stage)';
  end if;
end; $$;

revoke execute on function public.start_work(uuid), public.complete_work(uuid)
  from public, anon, authenticated;
grant execute on function public.start_work(uuid), public.complete_work(uuid)
  to authenticated;

-- =========================================================
-- Existing rules that list job stages
-- (cancel_job, start_payment_attempt and record_payment_success only act on
-- stages before 'held', so they stay the same.)
-- =========================================================

-- The worker can read the on-site contact until the work is confirmed
alter policy "accepted worker reads active job contact" on public.job_contacts
  using (exists (
    select 1 from public.jobs j
    where j.id = job_id and j.worker_id = auth.uid()
      and j.status in ('accepted','awaiting_payment','held','in_progress','work_done')));

-- Same as before, but the two new stages also count as "in progress"
create or replace function private.handle_deleted_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.jobs
    where (employer_id = old.id or worker_id = old.id)
      and status in ('accepted','awaiting_payment','held','in_progress','work_done','confirmed')) then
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
