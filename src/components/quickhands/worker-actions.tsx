import { useState } from 'react';

import { Button } from '@/components/quickhands/button';
import { ErrorText, Muted } from '@/components/quickhands/message';
import { SectionTitle } from '@/components/quickhands/screen';
import { WalletForm } from '@/components/quickhands/wallet-form';
import { errorText } from '@/lib/errors';
import { applyToJob, type Job } from '@/lib/jobs';

type Props = { job: Job; applied: boolean; workerId: string; onChanged: () => Promise<void> };

/** Worker's part of the job page: Apply, and the MoMo form if it is needed first. */
export function WorkerActions({ job, applied, workerId, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [needsWallet, setNeedsWallet] = useState(false);
  const [problem, setProblem] = useState<string>();

  if (job.worker_id === workerId) {
    return job.status === 'accepted' ? (
      <Muted>You got the job. Wait until the payment is held before you start work.</Muted>
    ) : null;
  }
  if (job.status !== 'posted') {
    return <Muted>{job.worker_id ? 'Someone else was chosen for this job.' : 'This job was cancelled.'}</Muted>;
  }
  if (applied) return <Muted>You’ve applied. The employer will choose a worker.</Muted>;

  const apply = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      const result = await applyToJob(job.id, workerId);
      setNeedsWallet(result === 'needs_wallet');
      if (result === 'closed') setProblem('This job is no longer open.');
      if (result !== 'needs_wallet') await onChanged();
    } catch (error) {
      setProblem(errorText(error));
    }
    setBusy(false);
  };

  return (
    <>
      <ErrorText>{problem}</ErrorText>
      {needsWallet ? (
        <>
          <SectionTitle>Where should we send your pay?</SectionTitle>
          <Muted>Add your MoMo wallet once, then you can apply for any job.</Muted>
          <WalletForm saveLabel="Save and apply" onSaved={apply} />
        </>
      ) : (
        <Button label="Apply" busy={busy} onPress={apply} />
      )}
    </>
  );
}
