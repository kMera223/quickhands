import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/quickhands/button';
import { Icon } from '@/components/quickhands/icon';
import { InfoList } from '@/components/quickhands/info-list';
import { Screen } from '@/components/quickhands/screen';
import { Brand, Spacing } from '@/constants/theme';
import { logOut, useSession } from '@/lib/session';

/** Profile page for both roles. `children` go between the details and Log out. */
export function ProfileDetails({ role, children }: { role: string; children?: ReactNode }) {
  const { session, profile } = useSession();
  return (
    <Screen>
      <View style={styles.top}>
        <View style={styles.avatar}>
          <Icon name="person" size={44} />
        </View>
        <Text accessibilityRole="header" style={styles.name}>
          {profile?.full_name || 'No name'}
        </Text>
        <Text style={styles.muted}>{role}</Text>
      </View>

      <InfoList
        rows={[
          { icon: 'phone', label: 'Phone', value: profile?.phone || 'Not added' },
          { icon: 'email', label: 'Email', value: session?.user.email ?? '' },
        ]}
      />
      {children}
      <Button label="Log out" variant="outline" onPress={logOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: 4, paddingVertical: Spacing.two },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    marginBottom: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.sky,
  },
  name: { fontSize: 24, fontWeight: '800', color: Brand.ink },
  muted: { fontSize: 14, lineHeight: 19, color: Brand.muted },
});
