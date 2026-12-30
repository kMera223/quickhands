import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/quickhands/button';
import { ErrorText } from '@/components/quickhands/message';
import { TextField } from '@/components/quickhands/text-field';
import { Brand, Spacing } from '@/constants/theme';
import { errorText } from '@/lib/errors';
import { saveWallet } from '@/lib/jobs';

const networks = [
  { code: 'MTN', name: 'MTN' },
  { code: 'VOD', name: 'Telecel' }, // Paystack still uses Vodafone's old code
  { code: 'ATL', name: 'AirtelTigo' },
];

type Props = { saveLabel: string; onSaved: () => void | Promise<void> };

/** Saves the worker's MoMo wallet. The app can save it but never read it back. */
export function WalletForm({ saveLabel, onSaved }: Props) {
  const [number, setNumber] = useState('');
  const [network, setNetwork] = useState('MTN');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [numberError, setNumberError] = useState<string>();

  const save = async () => {
    const digits = number.replace(/\D/g, '');
    if (!/^0\d{9}$/.test(digits)) {
      setNumberError('Enter a 10-digit number that starts with 0');
      return;
    }
    setNumberError(undefined);
    setProblem(undefined);
    setBusy(true);
    try {
      await saveWallet(digits, network);
      await onSaved();
    } catch (error) {
      setProblem(errorText(error));
    }
    setBusy(false);
  };

  return (
    <View style={styles.form}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Network" style={styles.networks}>
        {networks.map(({ code, name }) => (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityLabel={name}
            aria-checked={network === code}
            onPress={() => setNetwork(code)}
            style={[styles.network, network === code && styles.selected]}>
            <Text style={[styles.networkText, network === code && styles.selectedText]}>{name}</Text>
          </Pressable>
        ))}
      </View>
      <TextField
        label="MoMo number"
        value={number}
        onChangeText={setNumber}
        placeholder="024 123 4567"
        keyboardType="phone-pad"
        hint="Your pay goes here. Employers can’t see it."
        error={numberError}
      />
      <ErrorText>{problem}</ErrorText>
      <Button label={saveLabel} busy={busy} onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.three },
  networks: { flexDirection: 'row', gap: Spacing.two },
  network: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Brand.sky,
  },
  selected: { backgroundColor: Brand.deep },
  networkText: { fontSize: 15, fontWeight: '600', color: Brand.ink },
  selectedText: { color: Brand.white },
});
