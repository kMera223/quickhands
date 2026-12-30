// Starts a Paystack payment for a job and returns the checkout link.
// The app sends only the job's id. The price comes from the database.
import { withSupabase } from '@supabase/server';

const fail = (status: number, error: string) => Response.json({ error }, { status });

export default {
  // auth: 'user' = refuse anyone who isn't logged in, before our code runs
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return fail(405, 'Use POST');

    const body = await req.json().catch(() => null);
    const jobId = body?.job_id;
    if (typeof jobId !== 'string') return fail(400, 'job_id is missing');

    const email = ctx.userClaims?.email;
    if (!email) return fail(400, 'Your account has no email address');

    // Check the key before touching the job. Live keys are refused: test mode only.
    const paystackKey = Deno.env.get('PAYSTACK_SECRET_KEY')?.trim();
    if (!paystackKey?.startsWith('sk_test_')) {
      console.error('PAYSTACK_SECRET_KEY is missing or is not a test key (sk_test_...)');
      return fail(500, 'Payments are not set up yet');
    }

    // ctx.supabase acts as the logged-in user, so the database itself checks
    // that this is their job and that it can be paid for now
    const { data: payment, error } = await ctx.supabase.rpc('start_payment_attempt', {
      p_job: jobId,
    });
    if (error) {
      if (error.code === 'P0001') return fail(409, error.message); // our own message
      console.error('start_payment_attempt failed', error.code, error.message);
      return fail(500, 'Could not start the payment');
    }

    try {
      const response = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: payment.amount_pesewas, // GHS 80 = 8000
          currency: 'GHS',
          channels: ['mobile_money'],
          reference: payment.reference,
        }),
        signal: AbortSignal.timeout(15_000), // don't leave the user waiting forever
      });
      const result = await response.json();
      const url = result?.data?.authorization_url;
      if (response.ok && url) return Response.json({ url });
      console.error('Paystack refused', response.status, result?.message);
    } catch (e) {
      console.error('Could not reach Paystack', e);
    }
    return fail(502, 'Paystack could not start the payment. Please try again.');
  }),
};
