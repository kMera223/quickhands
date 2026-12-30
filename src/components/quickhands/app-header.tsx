import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/quickhands/icon';
import { Brand, Spacing } from '@/constants/theme';
import { logOut } from '@/lib/session';

/** Blue bar at the top of the tab pages: name, bell and menu. */
export function AppHeader({ profileHref }: { profileHref: Href }) {
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);

  const choose = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <View style={[styles.bar, { paddingTop: insets.top }]}>
      <Text style={styles.name}>QuickHands</Text>
      <IconButton icon="bell" label="Notifications" onPress={() => router.push('/notifications')} />
      <IconButton icon="menu" label="Open menu" onPress={() => setMenuOpen(true)} />

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}>
        <Pressable
          accessibilityLabel="Close menu"
          style={styles.backdrop}
          onPress={() => setMenuOpen(false)}
        />
        <View style={[styles.menu, { top: insets.top + 60 }]}>
          <MenuItem icon="person" label="Profile" onPress={() => choose(() => router.navigate(profileHref))} />
          <MenuItem icon="bell" label="Notifications" onPress={() => choose(() => router.push('/notifications'))} />
          <MenuItem icon="logout" label="Log out" onPress={() => choose(logOut)} />
        </View>
      </Modal>
    </View>
  );
}

/** Blue bar with a back arrow, for pages outside the tabs. */
export function BackHeader() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top }]}>
      <IconButton
        icon="back"
        label="Go back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </View>
  );
}

type ItemProps = { icon: IconName; label: string; onPress: () => void };

function IconButton({ icon, label, onPress }: ItemProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
      <Icon name={icon} size={26} />
    </Pressable>
  );
}

function MenuItem({ icon, label, onPress }: ItemProps) {
  return (
    <Pressable
      accessibilityRole="menuitem"
      onPress={onPress}
      style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}>
      <Icon name={icon} size={22} />
      <Text style={styles.menuText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: Brand.sky,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.two,
  },
  name: { flex: 1, paddingLeft: 12, fontSize: 19, fontWeight: '800', color: Brand.ink },
  iconButton: { width: 48, height: 56, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.5 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(16, 36, 46, 0.35)' },
  menu: {
    position: 'absolute',
    right: 12,
    width: 220,
    paddingVertical: Spacing.two,
    borderRadius: 18,
    backgroundColor: Brand.white,
  },
  menuItem: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: Spacing.three,
  },
  menuText: { fontSize: 16, fontWeight: '600', color: Brand.ink },
});
