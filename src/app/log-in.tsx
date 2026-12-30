import { useState } from 'react';

import { BackHeader } from '@/components/quickhands/app-header';
import { Button } from '@/components/quickhands/button';
import { ErrorText } from '@/components/quickhands/message';
import { Screen } from '@/components/quickhands/screen';
import { TextField } from '@/components/quickhands/text-field';
import { errorText } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

export default function LogInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const logIn = async () => {
    setSubmitted(true);
    if (!email.trim() || !password) return;
    setBusy(true);
    setProblem(undefined);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    // When it works, _layout.tsx opens the right home page
    if (error) setProblem(errorText(error));
  };

  return (
    <>
      <BackHeader />
      <Screen title="Welcome back">
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={submitted && !email.trim() ? 'Enter your email' : undefined}
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          error={submitted && !password ? 'Enter your password' : undefined}
        />
        <ErrorText>{problem}</ErrorText>
        <Button label="Log in" busy={busy} onPress={logIn} />
      </Screen>
    </>
  );
}
