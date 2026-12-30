// Paystack calls this when a payment succeeds. Anyone on the internet can call
// this address, so nothing is trusted until the signature has been checked.
//
// Answering 200 tells Paystack "done". Any error makes Paystack send the event
// again later, so every step here is safe to repeat.
import { withSupabase } from '@supabase/server';

const text = (status: number, message: string) => new Response(message, { status });

/** The signature is the HMAC SHA-512 of the exact bytes sent, made with our secret key. */
async function isFromPaystack(rawBody: ArrayBuffer, signature: string | null, secret: string) {
  if (!signature || !/^[0-9a-f]{128}$/i.test(signature)) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['verify'],
  );
  const bytes = Uint8Array.from(signature.match(/../g)!, (hex) => parseInt(hex, 16));
  return crypto.subtle.verify('HMAC', key, bytes, rawBody);
}

/** Calls Paystack's API and returns the `data` part. Throws if anything is wrong. */
async function paystack(secret: string, path: string, body?: unknown) {
  const response = await fetch(`https://api.paystack.co${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.status) {
    throw new Error(`Paystack ${path} failed: ${response.status} ${result?.message ?? ''}`);
  }
  return result.data;
}

type Transaction = { id: number; reference: string; created_at?: string };

/** Looks for a refund Paystack already has for this payment. */
async function findRefund(secret: string, transaction: Transaction) {
  const from = transaction.created_at ? `&from=${encodeURIComponent(transaction.created_at)}` : '';
  for (let page = 1; ; page++) {
    const refunds = await paystack(secret, `/refund?perPage=100&page=${page}${from}`);
    // deno-lint-ignore no-explicit-any
    const found = refunds.find((refund: any) =>
      refund.transaction === transaction.id ||
      refund.transaction?.id === transaction.id ||
      refund.transaction_reference === transaction.reference
    );
    if (found || refunds.length < 100) return found;
  }
}

export default {
  // auth: 'none' because Paystack has no login. The signature check replaces it.
  fetch: withSupabase({ auth: 'none', cors: 'disabled' }, async (req, ctx) => {
    if (req.method !== 'POST') return text(405, 'Use POST');

    const secret = Deno.env.get('PAYSTACK_SECRET_KEY')?.trim();
    if (!secret?.startsWith('sk_test_')) {
      console.error('PAYSTACK_SECRET_KEY is missing or is not a test key (sk_test_...)');
      return text(500, 'Not set up');
    }

    // 1. Is it really from Paystack? Use the raw body: re-made JSON could differ.
    const rawBody = await req.arrayBuffer();
    if (!(await isFromPaystack(rawBody, req.headers.get('x-paystack-signature'), secret))) {
      if (!req.headers.has('x-paystack-signature') && req.headers.has('paystack-signature')) {
        console.error('Only the newer Paystack-Signature header was sent. This function needs updating.');
      }
      return text(401, 'Bad signature');
    }

    const db = ctx.supabaseAdmin; // skips RLS: only used after the signature check
    try {
      const event = JSON.parse(new TextDecoder().decode(rawBody));
      if (event.event !== 'charge.success') return text(200, 'Ignored');
      const reference = event.data?.reference;
      if (typeof reference !== 'string' || !reference) throw new Error('Event has no reference');
      const eventKey = `charge.success:${reference}`;

      // 2. Save the event once. Skip it only if an earlier try finished completely.
      const saved = await db
        .from('webhook_events')
        .upsert({ event_key: eventKey, payload: event }, { onConflict: 'event_key', ignoreDuplicates: true });
      if (saved.error) throw saved.error;
      const row = await db.from('webhook_events').select('processed_at').eq('event_key', eventKey).single();
      if (row.error) throw row.error;
      if (row.data.processed_at) return text(200, 'Already processed');

      // 3. Ask Paystack directly, and use its answer instead of the event's
      const transaction = await paystack(secret, `/transaction/verify/${encodeURIComponent(reference)}`);
      if (transaction.reference !== reference) throw new Error('Paystack returned a different payment');
      if (transaction.currency !== 'GHS') throw new Error(`Wrong currency: ${transaction.currency}`);

      const markRefunded = async () => {
        const { data, error } = await db
          .from('payments')
          .update({ status: 'refunded' })
          .eq('reference', reference)
          .in('status', ['refund_pending', 'refunded'])
          .select('id');
        if (error) throw error;
        if (data.length === 0) throw new Error('Payment was reversed, but not by us');
      };

      if (/^revers/.test(transaction.status)) {
        // An earlier try got the refund, then stopped before saving that
        await markRefunded();
      } else if (transaction.status !== 'success') {
        throw new Error(`Payment is not successful: ${transaction.status}`);
      } else {
        // 4. Hold the money, or find out that it must go back
        const outcome = await db.rpc('record_payment_success', {
          p_reference: reference,
          p_amount_pesewas: transaction.amount,
        });
        if (outcome.error) throw outcome.error;

        if (outcome.data === 'refund') {
          // 5. Refund once: claim it, check Paystack doesn't have one already, then ask
          const claim = await db.rpc('claim_refund', { p_reference: reference });
          if (claim.error) throw claim.error;
          if (!claim.data) throw new Error('Another delivery is already refunding this payment');

          const existing = await findRefund(secret, transaction);
          if (existing?.status === 'failed') {
            throw new Error('Paystack could not refund this payment. Check it in the dashboard.');
          }
          if (!existing) await paystack(secret, '/refund', { transaction: reference });
          await markRefunded();
        }
      }

      // 6. Everything worked, so later copies of this event can be skipped
      const done = await db
        .from('webhook_events')
        .update({ processed_at: new Date().toISOString() })
        .eq('event_key', eventKey);
      if (done.error) throw done.error;
      return text(200, 'OK');
    } catch (e) {
      const error = e as { code?: string; message?: string };
      console.error('Webhook failed, Paystack will retry:', error.code ?? '', error.message);
      return text(500, 'Try again');
    }
  }),
};
