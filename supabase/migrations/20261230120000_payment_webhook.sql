-- =========================================================
-- Phase 4, second half: what the Paystack webhook needs
-- =========================================================

-- 1. Refund lock. Paystack can deliver the same event twice at the same moment,
-- so a delivery must "claim" the refund before asking Paystack for it.
alter table public.payments add column refund_started_at timestamptz;

-- True = you may do the refund now. False = someone else is already doing it.
-- A claim runs out after 5 minutes (longer than an Edge Function can run), so
-- a delivery that crashed doesn't block the refund forever.
create function public.claim_refund(p_reference text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.payments set refund_started_at = now()
  where reference = p_reference and status = 'refund_pending'
    and (refund_started_at is null or refund_started_at < now() - interval '5 minutes');
  return found;
end; $$;

revoke execute on function public.claim_refund(text) from public, anon, authenticated;
grant execute on function public.claim_refund(text) to service_role;

-- 2. Live updates: tell the app when a job changes.
-- Row Level Security still decides who hears about which job.
alter publication supabase_realtime add table public.jobs;
