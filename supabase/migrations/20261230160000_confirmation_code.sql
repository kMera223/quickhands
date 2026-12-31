-- =========================================================
-- Phase 5: the employer confirms the work, the worker enters a code
--
-- 1. The confirm-work Edge Function calls create_job_code. The job moves
--    work_done -> confirmed and a new code is made. Only its hash is saved.
-- 2. The Edge Function texts the code to the worker, then calls mark_code_sent.
-- 3. The worker types the code in the app, which calls verify_job_code.
-- =========================================================

-- job_confirmations stays private: the app cannot read it.
-- "created_at" is when the current code was made.
alter table public.job_confirmations
  add column verified_at timestamptz,                         -- the worker entered the right code
  add column sms_sent_at timestamptz,                         -- null = the SMS has not gone out
  add column code_count int not null default 1,               -- codes made since counting_since
  add column counting_since timestamptz not null default now();

-- Changes when a code is made, sent, locked or accepted. Both job screens listen
-- to this table, so this makes them refresh. It says nothing about the code.
alter table public.jobs add column code_updated_at timestamptz;

-- Edge Function only, because it returns the real code.
-- p_employer must come from the logged-in user's token, never from the app.
--   p_resend false = confirm the job and make the first code
--   p_resend true  = replace the code of a job that is already confirmed
create function public.create_job_code(p_job uuid, p_employer uuid, p_resend boolean)
returns table (code text, worker_phone text)
language plpgsql security definer set search_path = '' as $$
declare
  v_job public.jobs;
  v_old public.job_confirmations;
  v_code text;
begin
  -- Lock the job, so two taps at the same moment happen one after the other
  select * into v_job from public.jobs
  where id = p_job and employer_id = p_employer for update;
  if not found then
    raise exception 'This is not your job';
  end if;

  if p_resend then
    if v_job.status <> 'confirmed' then
      raise exception 'A code cannot be sent at this stage';
    end if;

    select * into v_old from public.job_confirmations where job_id = p_job;
    if v_old.verified_at is not null then
      raise exception 'The worker has already entered the code';
    end if;
    -- Limits: one code a minute, and five codes an hour
    if v_old.created_at > now() - interval '1 minute' then
      raise exception 'Wait a minute before sending another code';
    end if;
    if v_old.code_count >= 5 and v_old.counting_since > now() - interval '1 hour' then
      raise exception 'Too many codes sent. Try again in an hour';
    end if;
  else
    update public.jobs set status = 'confirmed'
    where id = p_job and status = 'work_done';
    if not found then
      raise exception 'Work cannot be confirmed at this stage';
    end if;
  end if;

  -- A random number from 000000 to 999999
  v_code := lpad((('x' || encode(extensions.gen_random_bytes(6), 'hex'))::bit(48)::bigint
                  % 1000000)::text, 6, '0');

  -- bcrypt is slow on purpose, which makes guessing from the hash hard
  insert into public.job_confirmations (job_id, code_hash)
  values (p_job, extensions.crypt(v_code, extensions.gen_salt('bf', 10)))
  on conflict (job_id) do update set
    code_hash = excluded.code_hash,
    attempts = 0,
    created_at = now(),
    sms_sent_at = null,
    code_count = case when v_old.counting_since > now() - interval '1 hour'
                      then v_old.code_count + 1 else 1 end,
    counting_since = case when v_old.counting_since > now() - interval '1 hour'
                          then v_old.counting_since else now() end;

  update public.jobs set code_updated_at = clock_timestamp() where id = p_job;

  return query select v_code, p.phone from public.profiles p where p.id = v_job.worker_id;
end; $$;

-- Edge Function only: the SMS service accepted the message.
create function public.mark_code_sent(p_job uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.jobs where id = p_job for update;
  update public.job_confirmations set sms_sent_at = now() where job_id = p_job;
  update public.jobs set code_updated_at = clock_timestamp() where id = p_job;
end; $$;

-- The accepted worker enters the code. Returns:
--   'accepted' = correct (also when it was already accepted before)
--   'wrong'    = not the code, try again
--   'locked'   = 3 wrong tries; the employer must send a new code
--   'expired'  = older than 30 minutes; the employer must send a new code
-- A wrong code is a normal answer, not an exception: an exception would undo
-- everything in this function, including the attempt we just counted.
create function public.verify_job_code(p_job uuid, p_code text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_row public.job_confirmations;
begin
  -- Lock the job, so guesses sent at the same moment are counted one by one
  perform 1 from public.jobs
  where id = p_job and worker_id = auth.uid() and status = 'confirmed' for update;
  if not found then
    raise exception 'You cannot enter a code for this job';
  end if;

  select * into v_row from public.job_confirmations where job_id = p_job;
  if not found then
    raise exception 'No code has been sent for this job yet';
  end if;

  if v_row.verified_at is not null then return 'accepted'; end if;
  if v_row.attempts >= 3 then return 'locked'; end if;
  if v_row.created_at <= now() - interval '30 minutes' then return 'expired'; end if;

  if extensions.crypt(p_code, v_row.code_hash) = v_row.code_hash then
    update public.job_confirmations set verified_at = now() where job_id = p_job;
    update public.jobs set code_updated_at = clock_timestamp() where id = p_job;
    return 'accepted';
  end if;

  update public.job_confirmations set attempts = attempts + 1 where job_id = p_job;
  if v_row.attempts + 1 >= 3 then
    update public.jobs set code_updated_at = clock_timestamp() where id = p_job;
    return 'locked';
  end if;
  return 'wrong';
end; $$;

-- What the job's employer and accepted worker may know about the code:
-- 'accepted', 'locked', 'expired', 'not_sent' or 'sent'. Null = no code, or not your job.
create function public.get_code_status(p_job uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when c.verified_at is not null then 'accepted'
    when c.attempts >= 3 then 'locked'
    when c.created_at <= now() - interval '30 minutes' then 'expired'
    when c.sms_sent_at is null then 'not_sent'
    else 'sent'
  end
  from public.job_confirmations c
  join public.jobs j on j.id = c.job_id
  where c.job_id = p_job and auth.uid() in (j.employer_id, j.worker_id);
$$;

revoke execute on function
  public.create_job_code(uuid, uuid, boolean),
  public.mark_code_sent(uuid),
  public.verify_job_code(uuid, text),
  public.get_code_status(uuid)
  from public, anon, authenticated;

grant execute on function public.create_job_code(uuid, uuid, boolean), public.mark_code_sent(uuid)
  to service_role;
grant execute on function public.verify_job_code(uuid, text), public.get_code_status(uuid)
  to authenticated;
