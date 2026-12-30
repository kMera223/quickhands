import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, Spacing } from '@/constants/theme';

type Props = {
  children: ReactNode;
  title?: string;
  /** Turns on pull-down-to-refresh. */
  onRefresh?: () => Promise<void>;
};

/** White scrolling page body, used by every screen except Welcome. */
export function Screen({ children, title, onRefresh }: Props) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setRefreshing(false);
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh && <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Brand.deep} />
        }
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 56 }]}>
        {title && (
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        )}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={styles.section}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: Brand.white },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: Spacing.four,
    gap: Spacing.three,
  },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: Brand.ink },
  section: { fontSize: 19, fontWeight: '700', color: Brand.ink, marginTop: Spacing.two },
});
