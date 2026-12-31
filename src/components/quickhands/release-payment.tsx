import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/quickhands/button';
import { ErrorText, Muted } from '@/components/quickhands/message';
import { errorText } from '@/lib/errors';
import { releasePayment } from '@/lib/jobs';

/**
 * Worker: releases the payment as soon as this appears on the screen. That is
 * right after the code is accepted, or when opening a job that still needs it.
 * Safe to run more than once: the database releases a job only one time.
 */
export function ReleasePayment({ jobId, onChanged }: { jobId: string; onChanged: () => Promise<void> }) {
  const [problem, setProblem] = useState<string>();

  const release = useCallback(async () => {
    try {
      await releasePayment(jobId);
      await onChanged(); // the job is now 'released', so this component goes away
    } catch (error) {
      setProblem(errorText(error));
    }
  }, [jobId, onChanged]);

  useEffect(() => {
    void release();
  }, [release]);

  if (!problem) return <Muted>Code accepted, waiting for payment</Muted>;

  return (
    <>
      <ErrorText>Payment failed</ErrorText>
      <Muted>{problem}</Muted>
      <Button
        label="Try again"
        onPress={() => {
          setProblem(undefined);
          void release();
        }}
      />
    </>
  );
}
