import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/quickhands/button';
import { Icon } from '@/components/quickhands/icon';
import { Brand, Spacing } from '@/constants/theme';
import { categories } from '@/lib/jobs';

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  // Smaller picture on short phones, so both buttons stay visible
  const [small, setSmall] = useState(false);
  return (
    <ScrollView
      onLayout={(event) => setSmall(event.nativeEvent.layout.height < 740)}
      style={styles.page}
      contentContainerStyle={styles.content}>
      <View style={[styles.hero, { paddingTop: insets.top + (small ? Spacing.three : Spacing.five) }]}>
        <Text style={styles.name}>QuickHands</Text>
        <View style={styles.art}>
          <View style={[styles.circle, small && styles.circleSmall]}>
            <Icon name="tools" size={small ? 40 : 64} />
          </View>
          <View style={styles.tasks}>
            {categories.map((category, i) => (
              <View key={category.name} style={[styles.task, small && styles.taskSmall, i === 1 && styles.taskLow]}>
                <Icon name={category.icon} size={small ? 24 : 30} color={Brand.deep} />
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={[styles.body, { paddingBottom: insets.bottom + Spacing.four }]}>
        <Text accessibilityRole="header" style={styles.title}>
          Help at home, even when you’re away
        </Text>
        <Text style={styles.text}>
          Book someone for weeding, washing or cleaning, or find jobs near you. Payment is held until
          the work is confirmed.
        </Text>
        <View style={styles.buttons}>
          <Button label="Sign up" onPress={() => router.push('/sign-up')} />
          <Button label="Log in" variant="outline" onPress={() => router.push('/log-in')} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Brand.white },
  content: { flexGrow: 1 },
  hero: {
    flexGrow: 1,
    alignItems: 'center',
    paddingBottom: Spacing.five,
    backgroundColor: Brand.sky,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  name: { fontSize: 24, fontWeight: '800', color: Brand.ink },
  art: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingTop: Spacing.four },
  circle: {
    width: 156,
    height: 156,
    borderRadius: 78,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.blue,
  },
  circleSmall: { width: 100, height: 100, borderRadius: 50 },
  tasks: { flexDirection: 'row', gap: 28, marginTop: -34 },
  task: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.white,
  },
  taskSmall: { width: 48, height: 48, borderRadius: 24 },
  taskLow: { marginTop: 24 },
  body: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: Spacing.four,
    gap: 12,
  },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '800', color: Brand.ink },
  text: { fontSize: 16, lineHeight: 24, color: Brand.muted },
  buttons: { gap: 12, marginTop: 12 },
});
