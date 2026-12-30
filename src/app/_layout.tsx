import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/quickhands/button';
import { LoadStatus, Muted } from '@/components/quickhands/message';
import { Brand, Spacing } from '@/constants/theme';
import { logOut, SessionProvider, useSession } from '@/lib/session';

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Pages />
    </SessionProvider>
  );
}

/**
 * Decides which pages can open. When someone logs in or out, the guards change
 * and Expo Router moves them to the right page by itself.
 */
function Pages() {
  const { loading, session, profile, error, retry } = useSession();

  if (loading || error) {
    return (
      <View style={styles.center}>
        <LoadStatus error={error} onRetry={retry} />
        {error && <Button label="Log out" variant="outline" onPress={logOut} />}
      </View>
    );
  }

  // For example, a user added from the Supabase dashboard
  if (session && !profile?.role) {
    return (
      <View style={styles.center}>
        <Muted>This account isn’t set up to hire help or find work. Sign up with another email.</Muted>
        <Button label="Log out" variant="outline" onPress={logOut} />
      </View>
    );
  }

  // Where people belong right now. A page they can't open sends them here.
  const home = !session ? 'index' : profile?.role === 'worker' ? 'worker' : 'employer';

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Brand.white } }}>
      <Stack.Protected guard={!session} redirectTo={home}>
        <Stack.Screen name="index" />
        <Stack.Screen name="sign-up" />
        <Stack.Screen name="log-in" />
      </Stack.Protected>
      <Stack.Protected guard={profile?.role === 'employer'} redirectTo={home}>
        <Stack.Screen name="employer" />
      </Stack.Protected>
      <Stack.Protected guard={profile?.role === 'worker'} redirectTo={home}>
        <Stack.Screen name="worker" />
      </Stack.Protected>
      <Stack.Protected guard={!!session} redirectTo={home}>
        <Stack.Screen name="job/[id]" />
        <Stack.Screen name="notifications" />
      </Stack.Protected>
      {/* Leftover page from the Expo starter. Nobody can open it. */}
      <Stack.Protected guard={false} redirectTo={home}>
        <Stack.Screen name="explore" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
    backgroundColor: Brand.white,
  },
});
