import { useState } from 'react';

import { Button } from '@/components/quickhands/button';
import { ErrorText, Muted } from '@/components/quickhands/message';
import { ReleasePayment } from '@/components/quickhands/release-payment';
import { TextField } from '@/components/quickhands/text-field';
import { errorText } from '@/lib/errors';
import { verifyCode, type CodeStatus } from '@/lib/jobs';

type Props = { jobId: string; status: CodeStatus | null; onChanged: () => Promise<void> };

/** Worker types the 6-digit code from the SMS. Once it is accepted, the payment is released. */
export function CodeForm({ jobId, status, onChanged }: Props) {
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (status === 'accepted') return <ReleasePayment jobId={jobId} onChanged={onChanged} />;
  if (status === 'expired') {
    return <Muted>Your code has expired. Ask the employer to tap Resend code.</Muted>;
  }
  if (status === 'locked') {
    return <Muted>That was 3 wrong tries. Ask the employer to tap Resend code.</Muted>;
  }

  const submit = async () => {
    setProblem(undefined);
    if (!/^\d{6}$/.test(code)) {
      setCodeError('Enter the 6 digits from the SMS');
      return;
    }
    setCodeError(undefined);
    setBusy(true);
    try {
      const result = await verifyCode(jobId, code);
      if (result === 'wrong') {
        setCode('');
        setCodeError('That code isn’t right. It locks after 3 wrong tries.');
      } else {
        await onChanged(); // accepted, locked or expired: show the new status
      }
    } catch (error) {
      setProblem(errorText(error));
    }
    setBusy(false);
  };

  return (
    <>
      <Muted>
        {status === 'sent'
          ? 'The employer confirmed your work. We texted you a code.'
          : 'The employer confirmed your work. If no code arrives by SMS, ask them to tap Resend code.'}
      </Muted>
      <TextField
        label="Code from the SMS"
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        maxLength={6}
        error={codeError}
      />
      <ErrorText>{problem}</ErrorText>
      <Button label="Submit code" busy={busy} onPress={submit} />
    </>
  );
}
