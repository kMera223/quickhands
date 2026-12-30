import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { Brand, Spacing } from '@/constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  /** Shows a spinner and ignores taps while something is being saved. */
  busy?: boolean;
};

export function Button({ label, onPress, variant = 'primary', busy }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-busy={busy}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[variant], pressed && styles.pressed]}>
      {busy ? <ActivityIndicator color={Brand.ink} /> : <Text style={styles.label}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 26,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  primary: { backgroundColor: Brand.blue, borderColor: Brand.blue },
  outline: { backgroundColor: Brand.white, borderColor: Brand.ink },
  pressed: { opacity: 0.7 },
  label: { fontSize: 17, fontWeight: '700', color: Brand.ink },
});
