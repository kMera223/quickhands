import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/quickhands/button';
import { Brand, Spacing } from '@/constants/theme';

/** Red text under a form when saving failed. */
export function ErrorText({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {children}
    </Text>
  );
}

export function Muted({ children }: { children: string }) {
  return <Text style={styles.muted}>{children}</Text>;
}

/** Shows a spinner while loading, or the error with a "Try again" button. */
export function LoadStatus({ error, onRetry }: { error?: string; onRetry: () => void }) {
  if (!error) {
    return <ActivityIndicator accessibilityLabel="Loading" color={Brand.deep} style={styles.spinner} />;
  }
  return (
    <View style={styles.box}>
      <ErrorText>{error}</ErrorText>
      <Button label="Try again" variant="outline" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: 15, lineHeight: 21, color: Brand.error },
  muted: { fontSize: 15, lineHeight: 22, color: Brand.muted },
  spinner: { paddingVertical: Spacing.five },
  box: { gap: Spacing.three, paddingVertical: Spacing.three },
});
