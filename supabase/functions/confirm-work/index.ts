// The employer confirms the work. This texts a 6-digit code to the worker.
// Also used for "Resend code".
//
// The code must never be sent back to the app or written to the logs. So we only
// log status numbers here, never a message, a phone number or a whole error.
import { withSupabase } from '@supabase/server';

// Sandbox only: messages show up in Africa's Talking's simulator, not on real phones
const SMS_URL = 'https://api.sandbox.africastalking.com/version1/messaging';

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** 0241234567, 233241234567 or +233 24 123 4567 -> +233241234567. Null if it isn't a Ghana mobile number. */
function toGhanaNumber(phone: string | null) {
  const digits = (phone ?? '').replace(/\D/g, '');
  const match = /^(?:(?:00)?2330?|0)([25]\d{8})$/.exec(digits);
  return match && `+233${match[1]}`;
}

/** True only if Africa's Talking accepted the message. */
async function sendSms(apiKey: string, to: string, message: string) {
  try {
    const response = await fetch(SMS_URL, {
      method: 'POST',
      headers: { apiKey, Accept: 'application/json' },
      body: new URLSearchParams({ username: 'sandbox', to, message }),
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json().catch(() => null);
    const statusCode = Number(result?.SMSMessageData?.Recipients?.[0]?.statusCode);
    // 100 = processed, 101 = sent, 102 = queued
    if (response.ok && statusCode >= 100 && statusCode <= 102) return true;
    console.error('SMS refused. HTTP status:', response.status, 'SMS status:', statusCode);
  } catch (e) {
    console.error('Could not reach the SMS service:', (e as Error).name);
  }
  return false;
}

export default {
  // auth: 'user' = refuse anyone who isn't logged in, before our code runs
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return fail(405, 'Use POST');

    const body = await req.json().catch(() => null);
    const jobId = body?.job_id;
    if (typeof jobId !== 'string') return fail(400, 'job_id is missing');

    const userId = ctx.userClaims?.id;
    if (!userId) return fail(401, 'Log in first');

    // Check the key before touching the job
    const apiKey = Deno.env.get('AFRICASTALKING_API_KEY')?.trim();
    if (!apiKey) {
      console.error('AFRICASTALKING_API_KEY is missing');
      return fail(500, 'SMS is not set up yet');
    }

    // The database checks that this is the user's job, and the resend limits.
    // supabaseAdmin is needed because the app itself may not call this function.
    const { data, error } = await ctx.supabaseAdmin
      .rpc('create_job_code', {
        p_job: jobId,
        p_employer: userId, // from the login token, not from the app
        p_resend: body.resend === true,
      })
      .single();
    if (error) {
      if (error.code === 'P0001') return fail(409, error.message); // our own message
      console.error('create_job_code failed', error.code);
      return fail(500, 'Could not confirm the work');
    }

    // From here on the job stays confirmed, even if the SMS fails
    const { code, worker_phone } = data as { code: string; worker_phone: string | null };
    const phone = toGhanaNumber(worker_phone);
    if (!phone) return Response.json({ sms: 'bad_number' });

    const sent = await sendSms(
      apiKey,
      phone,
      `QuickHands: the employer confirmed your work. Your code is ${code}. Enter it in the app within 30 minutes.`,
    );
    if (!sent) return Response.json({ sms: 'failed' });

    const marked = await ctx.supabaseAdmin.rpc('mark_code_sent', { p_job: jobId });
    if (marked.error) console.error('mark_code_sent failed', marked.error.code);
    return Response.json({ sms: 'sent' });
  }),
};
