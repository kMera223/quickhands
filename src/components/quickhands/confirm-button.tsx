import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/quickhands/button';
import { ErrorText } from '@/components/quickhands/message';
import { Brand, Spacing } from '@/constants/theme';
import { errorText } from '@/lib/errors';

type Props = {
  label: string;
  question: string;
  confirmLabel: string;
  backLabel: string;
  variant?: 'primary' | 'outline';
  action: () => Promise<void>;
};

/** A button that asks "are you sure?" first, for things that can't be undone. */
export function ConfirmButton({ label, question, confirmLabel, backLabel, variant, action }: Props) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  if (!asking) return <Button label={label} variant={variant} onPress={() => setAsking(true)} />;

  const confirm = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      await action();
      setAsking(false);
    } catch (error) {
      setProblem(errorText(error));
    }
    setBusy(false);
  };

  return (
    <View style={styles.box}>
      <Text accessibilityLiveRegion="polite" style={styles.question}>
        {question}
      </Text>
      <ErrorText>{problem}</ErrorText>
      <Button label={confirmLabel} busy={busy} onPress={confirm} />
      {!busy && (
        <Button
          label={backLabel}
          variant="outline"
          onPress={() => {
            setProblem(undefined);
            setAsking(false);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12, padding: Spacing.three, borderRadius: 18, backgroundColor: Brand.wash },
  question: { fontSize: 15, lineHeight: 22, color: Brand.ink },
});
