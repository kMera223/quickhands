import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/quickhands/button';
import { ErrorText, Muted } from '@/components/quickhands/message';
import { Screen, SectionTitle } from '@/components/quickhands/screen';
import { TextField } from '@/components/quickhands/text-field';
import { errorText } from '@/lib/errors';
import { postJob } from '@/lib/jobs';

const empty = { title: '', description: '', price: '', area: '', address: '', contactName: '', contactPhone: '' };

export default function PostJobScreen() {
  const { category } = useLocalSearchParams<{ category?: string }>();
  // A new key restarts the form when another category is tapped on Home
  return <PostJobForm key={category} startTitle={category ?? ''} />;
}

function PostJobForm({ startTitle }: { startTitle: string }) {
  const [form, setForm] = useState({ ...empty, title: startTitle });
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const field = (name: keyof typeof empty) => ({
    value: form[name],
    onChangeText: (text: string) => {
      setSubmitted(false);
      setForm({ ...form, [name]: text });
    },
  });

  const missing = (name: keyof typeof empty, message: string) =>
    submitted && !form[name].trim() ? message : undefined;
  const pricePesewas = Math.round(Number(form.price.replace(',', '.')) * 100);
  const priceOk = pricePesewas > 0 && pricePesewas <= 10_000_000;
  const complete =
    priceOk && [form.title, form.area, form.address, form.contactPhone].every((text) => text.trim());

  const save = async () => {
    setSubmitted(true);
    if (!complete) return;
    setBusy(true);
    setProblem(undefined);
    try {
      const id = await postJob({
        p_title: form.title.trim(),
        p_description: form.description.trim() || undefined,
        p_price_pesewas: pricePesewas,
        p_area: form.area.trim(),
        p_address: form.address.trim(),
        p_onsite_name: form.contactName.trim() || undefined,
        p_onsite_phone: form.contactPhone.trim(),
      });
      setForm(empty);
      setSubmitted(false);
      router.navigate('/employer');
      router.push({ pathname: '/job/[id]', params: { id } });
    } catch (error) {
      setProblem(errorText(error));
    }
    setBusy(false);
  };

  return (
    <Screen title="Post a job">
      <TextField
        label="Job title"
        placeholder="Weed the front yard"
        {...field('title')}
        error={missing('title', 'Enter a job title')}
      />
      <TextField label="Details (optional)" multiline {...field('description')} />
      <TextField
        label="Price (GHS)"
        placeholder="80"
        keyboardType="decimal-pad"
        {...field('price')}
        error={submitted && !priceOk ? 'Enter a price between 0.01 and 100,000' : undefined}
      />
      <TextField
        label="Area"
        placeholder="Madina, near the market"
        hint="Everyone can see this. Don’t put the exact address here."
        {...field('area')}
        error={missing('area', 'Enter the general area')}
      />

      <SectionTitle>Who will be there?</SectionTitle>
      <Muted>Only the worker you accept can see these details.</Muted>
      <TextField label="Contact name (optional)" placeholder="Grandma" {...field('contactName')} />
      <TextField
        label="Contact phone"
        hint="The worker can call them. You can too, to check the work was done."
        keyboardType="phone-pad"
        {...field('contactPhone')}
        error={missing('contactPhone', 'Enter their phone number')}
      />
      <TextField
        label="Exact address or directions"
        multiline
        {...field('address')}
        error={missing('address', 'Enter the address or directions')}
      />

      <ErrorText>{problem}</ErrorText>
      <Button label="Post job" busy={busy} onPress={save} />
    </Screen>
  );
}
