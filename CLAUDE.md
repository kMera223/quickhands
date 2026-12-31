# QuickHands — project brief

Final-year project (University of Ghana, Computer Science) by Herbert Kojo Hayford.

## What QuickHands is
A marketplace for small household jobs (weeding, washing, cleaning). Employers post jobs, nearby workers apply, the employer accepts one.
Key case: a student away at school books help for an elderly relative at home (e.g. a grandmother). The relative has only a basic phone
and never installs the app. She is the **on-site contact**: only a witness, whom the employer and worker can call. She confirms nothing in the system.

## MVP requirement (this is the scope — build exactly this first)
"Post and accept a job; held payment in Paystack test mode with idempotent webhooks; the employer confirms the work in the app
and the worker enters a code sent to them by SMS (sandbox); release or refund. Location matching later."

## Stack
- App: React Native + Expo (TypeScript), Expo Router. Supabase JS client.
- Backend: Supabase (Postgres, Auth, Row Level Security, Edge Functions in TypeScript/Deno). Migrations live in `supabase/migrations`, pushed with `npx supabase db push`.
- Payments: Paystack **test mode only** (MoMo, GHS, amounts in pesewas).
- SMS: Africa's Talking **sandbox** + simulator (username `sandbox`). There is no USSD.
- Later (not MVP): location matching with PostGIS, push notifications (Expo Notifications), maps (MapLibre + OpenStreetMap).

## Job state machine
posted → accepted → awaiting_payment → held → in_progress → work_done → confirmed → released
The accepted worker moves held → in_progress (`start_work`) and in_progress → work_done (`complete_work`). `work_done` is only the worker's word.
The employer moves work_done → confirmed (`confirm-work` Edge Function), which texts a code to the worker. The worker enters it in the app (`verify_job_code`), which sets `job_confirmations.verified_at`. The job stays `confirmed`.
The app then calls `release_payment` as the worker, which moves confirmed → released. It runs right after the code is accepted, and again when the worker opens a verified job that isn't released yet.
**Release needs all three:** status `confirmed`, `verified_at` set, and a payment with status `success`.
cancelled (before held) · refunded (after held, on cancel or problem report)
Every status change is a **guarded update** (`... where id = $1 and status = '<expected>'`); if 0 rows change, nothing happens.
The app never updates `jobs.status` directly — only through Postgres functions (rpc) or Edge Functions.

## Non-negotiable rules
- Secrets (Paystack secret key, Africa's Talking API key, Supabase service role key) live **only** in Supabase Edge Function secrets. Never in the app, never committed to Git.
- Private data stays in tables the app cannot read: confirmation code hash + attempt count, on-site contact (name/phone), worker payout details (MoMo number, Paystack recipient code). The on-site contact may be seen only by the job's employer, Edge Functions, and the accepted worker from `accepted` until `work_done`.
- Confirmation code: random 6 digits, sent by SMS to the accepted worker, stored only as a hash. Expires after 30 minutes, locks after 3 wrong tries. Never returned to the app (not even to the employer) and never logged.
- Resend: only the employer, at most one code a minute and five an hour. A new code replaces the old one and resets the attempts. If the SMS fails, the job stays `confirmed`.
- New jobs must start as `posted` with no worker, no code, no payment.
- Users may edit only safe profile fields (not `role`, not payout codes).

## Payments and idempotency
- One job can have several payment attempts, but at most one successful payment. Each attempt has its own unique Paystack reference.
- Webhooks: verify `x-paystack-signature` (HMAC SHA-512 of the raw body with the secret key), then re-verify the transaction with Paystack's API.
- `webhook_events` stores each event once (unique key) with a `processed_at` column. A retry of an event that was saved but not processed must be processed, not skipped.
- Transfers (release) use a deterministic reference (`release_<jobId>`) so retries can't pay twice.
- If a payment succeeds for a job that was cancelled meanwhile, refund it automatically.
- The webhook Edge Function is deployed with `--no-verify-jwt`. All others require a logged-in user.
- **Paystack Transfers are blocked on our account.** So "release" is a **simulated payout** (`release_payment`): in one transaction the payment becomes `released` with `transfer_reference` = `release_<jobId>`, `released_at` and `payout_simulated = true`, and the job becomes `released`. No real transfer; never call Paystack's transfer API. The app labels it "test payout". A second call returns `already released` and changes nothing. **Pending supervisor approval.**

## Build phases
0. Accounts & tools — done
1. Expo skeleton + Supabase CLI linked — done
2. Database schema, RLS, guarded functions — in progress
3. Screens: auth (pick role), employer post job / my jobs / applicants / accept, worker open jobs / apply / my jobs
4. Held payment: create-payment Edge Function, Paystack checkout in browser, idempotent webhook
5. Confirmation: employer confirms (confirm-work Edge Function), code by SMS to the worker (Africa's Talking sandbox), worker enters it in the app
6. Release (simulated payout, pending supervisor approval) — built. Refund after `held` — not built yet
7. Tests: duplicate webhooks, fake signatures, wrong, expired and replaced codes, double release, refund-after-release, simultaneous accepts

## Working style
- Explain changes simply; the developer is learning React Native and Supabase.
- Prefer small, testable steps. After each change, say how to check that it works.
- Never edit a migration that has already been pushed — add a new migration instead.
