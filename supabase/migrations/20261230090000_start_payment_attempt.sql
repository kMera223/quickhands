-- =========================================================
-- Phase 4, first half: an employer starts paying for a job
-- =========================================================

-- Moves the job to 'awaiting_payment' and saves a new payment attempt.
-- The amount always comes from the job, never from the app.
-- Can be called again (e.g. the employer closed the payment page): each call
-- is a new attempt with its own reference. If two attempts are ever both paid,
-- record_payment_success keeps the first and marks the other for refund.
create function public.start_payment_attempt(p_job uuid)
returns public.payments language plpgsql security definer set search_path = '' as $$
declare
  v_price int;
  v_payment public.payments;
begin
  -- "for update" locks the job, so a cancel or second attempt at the same
  -- moment has to wait until this one finishes
  select price_pesewas into v_price from public.jobs
  where id = p_job and employer_id = auth.uid()
    and status in ('accepted','awaiting_payment')
  for update;

  if not found then
    raise exception 'This job cannot be paid for (not yours, or not at the payment stage)';
  end if;

  update public.jobs set status = 'awaiting_payment'
  where id = p_job and status = 'accepted';   -- already awaiting_payment = nothing to change

  -- Paystack references allow only letters, digits and - . =   (no underscores)
  insert into public.payments (job_id, reference, amount_pesewas)
  values (p_job, 'qh-' || gen_random_uuid(), v_price)
  returning * into v_payment;

  return v_payment;
end; $$;

revoke execute on function public.start_payment_attempt(uuid) from public, anon, authenticated;
grant execute on function public.start_payment_attempt(uuid) to authenticated;
