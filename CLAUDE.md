# QuickHands — project brief

Final-year project (University of Ghana, Computer Science) by Herbert Kojo Hayford.

## What QuickHands is
A marketplace for small household jobs (weeding, washing, cleaning). Employers post jobs, nearby workers apply, the employer accepts one.
Key case: a student away at school books help for an elderly relative at home (e.g. a grandmother). The relative has only a basic phone
and confirms the job by SMS/USSD — she never installs the app.

## MVP requirement (this is the scope — build exactly this first)
"Post and accept a job; held payment in Paystack test mode with idempotent webhooks; on-site confirmation by SMS or USSD code (sandbox);
release or refund. Location matching later."

## Stack
- App: React Native + Expo (TypeScript), Expo Router. Supabase JS client.
- Backend: Supabase (Postgres, Auth, Row Level Security, Edge Functions in TypeScript/Deno). Migrations live in `supabase/migrations`, pushed with `npx supabase db push`.
- Payments: Paystack **test mode only** (MoMo, GHS, amounts in pesewas).
- SMS/USSD: Africa's Talking **sandbox** + simulator (username `sandbox`).
- Later (not MVP): location matching with PostGIS, push notifications (Expo Notifications), maps (MapLibre + OpenStreetMap).

## Job state machine
posted → accepted → awaiting_payment → held → in_progress → work_done → confirmed → released
The accepted worker moves held → in_progress (`start_work`) and in_progress → work_done (`complete_work`). `work_done` is only the worker's word: no money moves until the work is confirmed on site.
cancelled (before held) · refunded (after held, on cancel or problem report)
Every status change is a **guarded update** (`... where id = $1 and status = '<expected>'`); if 0 rows change, nothing happens.
The app never updates `jobs.status` directly — only through Postgres functions (rpc) or Edge Functions.

## Non-negotiable rules
- Secrets (Paystack secret key, Africa's Talking API key, Supabase service role key) live **only** in Supabase Edge Function secrets. Never in the app, never committed to Git.
- Private data stays in tables the app cannot read: confirmation code hash + attempt count, on-site contact (name/phone), worker payout details (MoMo number, Paystack recipient code). Only the job's employer (and Edge Functions) may see the on-site contact.
- Confirmation code: random, stored only as a hash, limited attempts (lock after 3 wrong tries).
- New jobs must start as `posted` with no worker, no code, no payment.
- Users may edit only safe profile fields (not `role`, not payout codes).

## Payments and idempotency
- One job can have several payment attempts, but at most one successful payment. Each attempt has its own unique Paystack reference.
- Webhooks: verify `x-paystack-signature` (HMAC SHA-512 of the raw body with the secret key), then re-verify the transaction with Paystack's API.
- `webhook_events` stores each event once (unique key) with a `processed_at` column. A retry of an event that was saved but not processed must be processed, not skipped.
- Transfers (release) use a deterministic reference (`release_<jobId>`) so retries can't pay twice.
- If a payment succeeds for a job that was cancelled meanwhile, refund it automatically.
- Webhook and USSD Edge Functions are deployed with `--no-verify-jwt`.
- **Paystack Transfers are blocked on our account.** So "release" will be a **simulated payout**: a ledger entry in our database (still using the `release_<jobId>` reference), with no real transfer. **Pending supervisor approval.**

## Build phases
0. Accounts & tools — done
1. Expo skeleton + Supabase CLI linked — done
2. Database schema, RLS, guarded functions — in progress
3. Screens: auth (pick role), employer post job / my jobs / applicants / accept, worker open jobs / apply / my jobs
4. Held payment: create-payment Edge Function, Paystack checkout in browser, idempotent webhook
5. On-site confirmation: SMS with code + USSD menu Edge Function (Africa's Talking sandbox)
6. Release (simulated payout, pending supervisor approval) or refund
7. Tests: duplicate webhooks, fake signatures, wrong codes, double release, refund-after-release, simultaneous accepts

## Working style
- Explain changes simply; the developer is learning React Native and Supabase.
- Prefer small, testable steps. After each change, say how to check that it works.
- Never edit a migration that has already been pushed — add a new migration instead.
