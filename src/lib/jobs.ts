/** Everything the job screens ask Supabase for, in one place. */
import { FunctionsHttpError } from '@supabase/supabase-js';

import type { IconName } from '@/components/quickhands/icon';
import type { Database, Tables } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type Job = Tables<'jobs'>;
export type JobStatus = Job['status'];

/** What the database tells us about the confirmation code (see `get_code_status`). */
export type CodeStatus = 'sent' | 'not_sent' | 'expired' | 'locked' | 'accepted';

// ---------- Loading ----------

/** Employer: the jobs I posted, newest first, with how many workers applied. */
export async function getMyPostedJobs(employerId: string) {
  const { data, error } = await supabase
    .from('jobs')
    .select('*, applications(worker_id)')
    .eq('employer_id', employerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

/** Worker: the jobs I applied to, newest application first. */
export async function getMyApplications(workerId: string) {
  const { data, error } = await supabase
    .from('applications')
    .select('job_id, jobs(*)')
    .eq('worker_id', workerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map((application) => application.jobs);
}

/** Worker: jobs anyone can apply to. */
export async function getOpenJobs() {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('status', 'posted')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

/** One job. `contact` is null unless the database lets this user see it. */
export async function getJob(jobId: string) {
  const { data, error } = await supabase
    .from('jobs')
    .select('*, contact:job_contacts(name, phone, address)')
    .eq('id', jobId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Employer: who applied to this job, first come first. */
export async function getApplicants(jobId: string) {
  const { data, error } = await supabase
    .from('applications')
    .select('worker_id, profiles(full_name, phone)')
    .eq('job_id', jobId)
    .order('created_at');
  if (error) throw error;
  return data;
}

/** Employer or accepted worker: how the confirmation code is doing. Null if there is none. */
export async function getCodeStatus(jobId: string) {
  const { data, error } = await supabase.rpc('get_code_status', { p_job: jobId });
  if (error) throw error;
  return data as CodeStatus | null;
}

/** Worker: have I applied to this job? */
export async function hasApplied(jobId: string, workerId: string) {
  const { data, error } = await supabase
    .from('applications')
    .select('job_id')
    .eq('job_id', jobId)
    .eq('worker_id', workerId)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

// ---------- Live updates ----------

let channelCount = 0;

/**
 * Calls `changed` when a job matching `filter` is updated, e.g. `id=eq.<job id>`.
 * Supabase only tells users about jobs they are allowed to read.
 * Returns a function that stops listening.
 */
export function onJobChange(filter: string, changed: () => void) {
  const channel = supabase
    .channel(`jobs-${++channelCount}`) // each listener needs its own name
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'jobs', filter }, changed)
    // Also check once listening starts, or restarts after losing internet
    .on('system', {}, (message: { status?: string }) => {
      if (message.status === 'ok') changed();
    })
    .subscribe();
  return () => void supabase.removeChannel(channel);
}

// ---------- Changing ----------

export async function postJob(job: Database['public']['Functions']['post_job']['Args']) {
  const { data, error } = await supabase.rpc('post_job', job);
  if (error) throw error;
  return data; // the new job's id
}

/**
 * Worker applies. The database refuses if the job has closed or the worker has
 * no MoMo wallet saved, and doesn't say which, so we look at the job to find out.
 */
export async function applyToJob(
  jobId: string,
  workerId: string
): Promise<'applied' | 'needs_wallet' | 'closed'> {
  const { error } = await supabase.from('applications').insert({ job_id: jobId, worker_id: workerId });
  if (!error || error.code === '23505') return 'applied'; // 23505 = had already applied
  if (error.code !== '42501') throw error; // 42501 = refused by the security rules
  const job = await getJob(jobId);
  return job?.status === 'posted' ? 'needs_wallet' : 'closed';
}

export async function saveWallet(momoNumber: string, momoNetwork: string) {
  const { error } = await supabase.rpc('set_payout_details', {
    p_momo_number: momoNumber,
    p_momo_network: momoNetwork,
  });
  if (error) throw error;
}

export async function acceptWorker(jobId: string, workerId: string) {
  const { error } = await supabase.rpc('accept_worker', { p_job: jobId, p_worker: workerId });
  if (error) throw error;
}

export async function cancelJob(jobId: string) {
  const { error } = await supabase.rpc('cancel_job', { p_job: jobId });
  if (error) throw error;
}

/** Worker: held -> in_progress */
export async function startWork(jobId: string) {
  const { error } = await supabase.rpc('start_work', { p_job: jobId });
  if (error) throw error;
}

/** Worker: in_progress -> work_done */
export async function completeWork(jobId: string) {
  const { error } = await supabase.rpc('complete_work', { p_job: jobId });
  if (error) throw error;
}

/** Calls one of our Edge Functions. */
async function callFunction(name: string, body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error instanceof FunctionsHttpError) {
    // The function answered with its own message, e.g. "Payments are not set up yet"
    const answer = await error.context.json().catch(() => null);
    if (answer?.error) throw { code: 'P0001', message: answer.error };
  }
  if (error) throw error;
  return data;
}

/** Asks for a Paystack link. The function looks up the price itself. */
export async function createPaymentLink(jobId: string): Promise<string> {
  return (await callFunction('create-payment', { job_id: jobId })).url;
}

/**
 * Employer: work_done -> confirmed, and text a code to the worker.
 * `resend` sends a new code for a job that is already confirmed.
 * The answer only says how the SMS went. The app never gets the code.
 */
export async function confirmWork(
  jobId: string,
  resend: boolean
): Promise<'sent' | 'failed' | 'bad_number'> {
  return (await callFunction('confirm-work', { job_id: jobId, resend })).sms;
}

/** Worker: enter the code from the SMS. */
export async function verifyCode(jobId: string, code: string) {
  const { data, error } = await supabase.rpc('verify_job_code', { p_job: jobId, p_code: code });
  if (error) throw error;
  return data as 'accepted' | 'wrong' | 'locked' | 'expired';
}

/** Worker: confirmed -> released, once the code is accepted. A simulated payout: no real money moves. */
export async function releasePayment(jobId: string) {
  const { data, error } = await supabase.rpc('release_payment', { p_job: jobId });
  if (error) throw error;
  return data as 'released' | 'already released';
}

/** Same stages that `start_payment_attempt` allows. */
export const canPay = (status: JobStatus) => status === 'accepted' || status === 'awaiting_payment';

/** Same stages that `cancel_job` allows. */
export const canCancel = (status: JobStatus) =>
  status === 'posted' || status === 'accepted' || status === 'awaiting_payment';

// ---------- Showing ----------

export type Category = 'Weeding' | 'Washing' | 'Cleaning';

export const categories: { name: Category; icon: IconName; words: RegExp }[] = [
  { name: 'Weeding', icon: 'weeding', words: /weed|grass/i },
  { name: 'Washing', icon: 'washing', words: /wash|laundry/i },
  { name: 'Cleaning', icon: 'cleaning', words: /clean|sweep|mop/i },
];

/** The database has no category column, so guess from the job's words. */
export function getCategory(job: Pick<Job, 'title' | 'description'>) {
  return (
    categories.find((c) => c.words.test(job.title)) ??
    categories.find((c) => c.words.test(job.description ?? ''))
  );
}

/** 8000 pesewas -> "GHS 80", 8050 -> "GHS 80.50" */
export function formatPrice(pesewas: number) {
  const cedis = pesewas / 100;
  return `GHS ${Number.isInteger(cedis) ? cedis : cedis.toFixed(2)}`;
}

export function formatWhen(scheduledFor: string | null) {
  if (!scheduledFor) return 'Time to be agreed';
  return new Date(scheduledFor).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}
