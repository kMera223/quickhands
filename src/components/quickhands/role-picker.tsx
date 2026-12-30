import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/quickhands/icon';
import { Brand } from '@/constants/theme';

/** Same values as `profiles.role` in the database. */
export type Role = 'employer' | 'worker';

const options: { role: Role; title: string; text: string; icon: IconName }[] = [
  { role: 'employer', title: 'Hire help', text: 'Post jobs and book workers', icon: 'home' },
  { role: 'worker', title: 'Find work', text: 'Apply for jobs and get paid', icon: 'tools' },
];

type Props = { label: string; value?: Role; onChange: (role: Role) => void; error?: string };

export function RolePicker({ label, value, onChange, error }: Props) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
        {options.map((option) => {
          const selected = value === option.role;
          return (
            <Pressable
              key={option.role}
              accessibilityRole="radio"
              aria-checked={selected}
              onPress={() => onChange(option.role)}
              style={[styles.card, selected && styles.selected]}>
              <View style={styles.icons}>
                <Icon name={option.icon} size={28} color={selected ? Brand.deep : Brand.ink} />
                {selected && <Icon name="check" size={22} color={Brand.deep} />}
              </View>
              <Text style={styles.title}>{option.title}</Text>
              <Text style={styles.text}>{option.text}</Text>
            </Pressable>
          );
        })}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  label: { fontSize: 15, fontWeight: '600', color: Brand.ink },
  row: { flexDirection: 'row', gap: 12 },
  card: {
    flex: 1,
    padding: 14,
    gap: 4,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: Brand.line,
    backgroundColor: Brand.white,
  },
  selected: { borderColor: Brand.deep, backgroundColor: Brand.wash },
  icons: { height: 32, flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '700', color: Brand.ink },
  text: { fontSize: 13, lineHeight: 18, color: Brand.muted },
  error: { fontSize: 13, color: Brand.error },
});
