import { router } from 'expo-router';
import { useState } from 'react';

import { BackHeader } from '@/components/quickhands/app-header';
import { Button } from '@/components/quickhands/button';
import { ErrorText, Muted } from '@/components/quickhands/message';
import { RolePicker, type Role } from '@/components/quickhands/role-picker';
import { Screen } from '@/components/quickhands/screen';
import { TextField } from '@/components/quickhands/text-field';
import { errorText } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

export default function SignUpScreen() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>();
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [checkEmail, setCheckEmail] = useState(false);

  const errors = {
    name: name.trim() ? undefined : 'Enter your name',
    phone: phone.replace(/\D/g, '').length >= 10 ? undefined : 'Enter a phone number with at least 10 digits',
    email: /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter an email like name@example.com',
    password: password.length >= 8 ? undefined : 'Use at least 8 characters',
    role: role ? undefined : 'Choose one to continue',
  };
  // Only show errors after the first try
  const shown: Partial<typeof errors> = submitted ? errors : {};

  const signUp = async () => {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setBusy(true);
    setProblem(undefined);
    // The database copies this data into the `profiles` table
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim(), phone: phone.trim(), role } },
    });
    setBusy(false);
    if (error) setProblem(errorText(error));
    // No session means Supabase wants the email confirmed first.
    // With a session, _layout.tsx opens the right home page.
    else if (!data.session) setCheckEmail(true);
  };

  if (checkEmail) {
    return (
      <>
        <BackHeader />
        <Screen title="Check your email">
          <Muted>{`We sent a link to ${email.trim()}. Open it to confirm your account, then log in.`}</Muted>
          <Button label="Log in" onPress={() => router.replace('/log-in')} />
        </Screen>
      </>
    );
  }

  return (
    <>
      <BackHeader />
      <Screen title="Create your account">
        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          error={shown.name}
        />
        <TextField
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          placeholder="024 123 4567"
          keyboardType="phone-pad"
          autoComplete="tel"
          error={shown.phone}
        />
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={shown.email}
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          hint="At least 8 characters"
          error={shown.password}
        />
        <RolePicker label="I want to" value={role} onChange={setRole} error={shown.role} />
        <ErrorText>{problem}</ErrorText>
        <Button label="Sign up" busy={busy} onPress={signUp} />
      </Screen>
    </>
  );
}
