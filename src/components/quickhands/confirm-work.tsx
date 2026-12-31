import { useState } from 'react';

import { Button } from '@/components/quickhands/button';
import { ConfirmButton } from '@/components/quickhands/confirm-button';
import { ErrorText, Muted } from '@/components/quickhands/message';
import { errorText } from '@/lib/errors';
import { confirmWork, type CodeStatus, type Job } from '@/lib/jobs';

const codeText: Record<CodeStatus, string> = {
  sent: 'We texted a code to the worker. They have 30 minutes to enter it.',
  not_sent: 'The work is confirmed, but the code hasn’t reached the worker yet.',
  expired: 'The worker didn’t enter the code within 30 minutes. Send a new one.',
  locked: 'The worker entered a wrong code 3 times. Send a new one.',
  accepted: 'The worker’s code was accepted.',
};

type Props = { job: Job; codeStatus: CodeStatus | null; onChanged: () => Promise<void> };

/** Employer's last step: Confirm work, then Resend code if the worker needs another one. */
export function ConfirmWork({ job, codeStatus, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const send = async (resend: boolean) => {
    const sms = await confirmWork(job.id, resend);
    setProblem(
      sms === 'failed'
        ? 'We couldn’t send the SMS. Wait a minute, then tap Resend code.'
        : sms === 'bad_number'
          ? 'We couldn’t send the SMS because the worker’s phone number isn’t a Ghana mobile number.'
          : undefined
    );
    await onChanged();
  };

  if (job.status === 'work_done') {
    return (
      <ConfirmButton
        label="Confirm work"
        question="Was the work done well? If you’re not there, call your contact at the job first. You can’t undo this."
        confirmLabel="Yes, confirm work"
        backLabel="Not yet"
        action={() => send(false)}
      />
    );
  }
  if (job.status !== 'confirmed') return null;

  const resend = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      await send(true);
    } catch (error) {
      setProblem(errorText(error));
    }
    setBusy(false);
  };

  return (
    <>
      <Muted>{codeText[codeStatus ?? 'not_sent']}</Muted>
      {codeStatus !== 'accepted' && (
        <>
          <ErrorText>{problem}</ErrorText>
          <Button label="Resend code" variant="outline" busy={busy} onPress={resend} />
        </>
      )}
    </>
  );
}
