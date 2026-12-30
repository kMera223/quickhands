import type { TabListProps, TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/quickhands/icon';
import { Brand } from '@/constants/theme';

const OVERLAP = 28; // how far the round button rises above the bar

/** Blue bottom bar. The see-through strip on top holds the raised round button. */
export function TabBar({ children, ...props }: TabListProps) {
  const insets = useSafeAreaInsets();
  return (
    <View {...props} style={[styles.container, { paddingBottom: insets.bottom }]}>
      <View style={styles.background} />
      {children}
    </View>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    icon: IconName;
    label: string;
    /** The big round button in the middle. */
    center?: boolean;
  };

/** `isFocused` comes from Expo Router and is true for the page that is open. */
export function TabButton({ icon, label, center, isFocused, ...props }: TabButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      aria-selected={!!isFocused}
      style={({ pressed }) => [styles.tab, center && styles.centerTab, pressed && styles.pressed]}>
      <View
        style={[
          center ? styles.circle : styles.pill,
          isFocused && (center ? styles.circleActive : styles.pillActive),
        ]}>
        <Icon
          name={icon}
          size={center ? 32 : 26}
          color={isFocused ? (center ? Brand.white : Brand.deep) : Brand.ink}
        />
      </View>
      <Text numberOfLines={1} style={[styles.label, isFocused && styles.labelActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: -OVERLAP,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    pointerEvents: 'box-none', // let taps on the see-through strip reach the page
  },
  background: {
    position: 'absolute',
    top: OVERLAP,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Brand.sky,
  },
  tab: { flex: 1, height: 68, alignItems: 'center', justifyContent: 'center', gap: 2 },
  centerTab: { height: 68 + OVERLAP, justifyContent: 'flex-end', paddingBottom: 7 },
  pressed: { opacity: 0.7 },
  pill: { width: 60, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: Brand.white },
  circle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.blue,
  },
  circleActive: { backgroundColor: Brand.deep },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '500', color: Brand.ink },
  labelActive: { fontWeight: '800', color: Brand.deep },
});
