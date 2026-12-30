import { StyleSheet, Text, View } from 'react-native';

import { BackHeader } from '@/components/quickhands/app-header';
import { Icon } from '@/components/quickhands/icon';
import { Screen } from '@/components/quickhands/screen';
import { Brand } from '@/constants/theme';
import { notifications } from '@/data/sample';

export default function NotificationsScreen() {
  return (
    <>
      <BackHeader />
      <Screen title="Notifications">
        {notifications.map((item) => (
          <View key={item.id} style={styles.row}>
            <Icon name={item.icon} color={Brand.deep} />
            <View style={styles.main}>
              <Text style={styles.text}>{item.text}</Text>
              <Text style={styles.time}>{item.time}</Text>
            </View>
          </View>
        ))}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 14,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Brand.line,
  },
  main: { flex: 1, gap: 4 },
  text: { fontSize: 16, lineHeight: 22, color: Brand.ink },
  time: { fontSize: 13, color: Brand.muted },
});
