import { useState } from 'react';

import { Button } from '@/components/quickhands/button';
import { CodeForm } from '@/components/quickhands/code-form';
import { ConfirmButton } from '@/components/quickhands/confirm-button';
import { ErrorText, Muted } from '@/components/quickhands/message';
import { SectionTitle } from '@/components/quickhands/screen';
import { WalletForm } from '@/components/quickhands/wallet-form';
import { errorText } from '@/lib/errors';
import { applyToJob, completeWork, startWork, type CodeStatus, type Job } from '@/lib/jobs';

type Props = {
  job: Job;
  applied: boolean;
  codeStatus: CodeStatus | null;
  workerId: string;
  onChanged: () => Promise<void>;
};

/** Worker's part of the job page: Apply (with the MoMo form if needed), Start work, Complete and the code. */
export function WorkerActions({ job, applied, codeStatus, workerId, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [needsWallet, setNeedsWallet] = useState(false);
  const [problem, setProblem] = useState<string>();

  const start = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      await startWork(job.id);
      await onChanged();
    } catch (error) {
      setProblem(errorText(error));
    }
    setBusy(false);
  };

  if (job.worker_id === workerId) {
    switch (job.status) {
      case 'accepted':
      case 'awaiting_payment':
        return <Muted>You got the job. Wait until the payment is secured before you start work.</Muted>;
      case 'held':
        return (
          <>
            <ErrorText>{problem}</ErrorText>
            <Button label="Start work" busy={busy} onPress={start} />
          </>
        );
      case 'in_progress':
        return (
          <ConfirmButton
            label="Complete"
            question="Have you finished all the work? You can’t undo this."
            confirmLabel="Yes, it’s complete"
            backLabel="Not yet"
            action={async () => {
              await completeWork(job.id);
              await onChanged();
            }}
          />
        );
      case 'work_done':
        return <Muted>You’ve finished your part. We’ll text you a code when the employer confirms.</Muted>;
      case 'confirmed':
        return <CodeForm jobId={job.id} status={codeStatus} onChanged={onChanged} />;
      default:
        return null;
    }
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
