import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { Platform } from 'react-native';

import { Button } from '@/components/quickhands/button';
import { ErrorText, Muted } from '@/components/quickhands/message';
import { errorText } from '@/lib/errors';
import { createPaymentLink } from '@/lib/jobs';

/** Gets a Paystack link for the job and opens it. */
export function PayButton({ jobId, onChanged }: { jobId: string; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const pay = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      const url = await createPaymentLink(jobId);
      // Browsers block new windows that open after a wait, so on web use this tab
      if (Platform.OS === 'web') window.location.assign(url);
      else await openBrowserAsync(url);
    } catch (error) {
      setProblem(errorText(error));
    }
    await onChanged(); // the job may have moved to "Waiting for payment"
    setBusy(false);
  };

  return (
    <>
      <Muted>You’ll pay with Mobile Money on Paystack’s page.</Muted>
      <ErrorText>{problem}</ErrorText>
      <Button label="Pay now" busy={busy} onPress={pay} />
    </>
  );
}
