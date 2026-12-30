import { StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/quickhands/icon';
import { Brand, Spacing } from '@/constants/theme';

export type InfoRow = { icon: IconName; label: string; value: string };

/** Soft blue box with one icon, label and value per row. */
export function InfoList({ rows }: { rows: InfoRow[] }) {
  return (
    <View style={styles.list}>
      {rows.map((row, i) => (
        <View key={row.label} style={[styles.row, i > 0 && styles.divider]}>
          <Icon name={row.icon} size={22} />
          <View style={styles.text}>
            <Text style={styles.label}>{row.label}</Text>
            <Text selectable style={styles.value}>
              {row.value}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderRadius: 18, backgroundColor: Brand.wash, paddingHorizontal: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: Brand.line },
  text: { flex: 1 },
  label: { fontSize: 14, lineHeight: 19, color: Brand.muted },
  value: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: Brand.ink },
});
