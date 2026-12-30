import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { Brand } from '@/constants/theme';

/** iPhones use Apple's icon names; Android and web use Google's. */
const icons = {
  home: { ios: 'house.fill', android: 'home', web: 'home' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  bell: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
  menu: { ios: 'line.3.horizontal', android: 'menu', web: 'menu' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  weeding: { ios: 'leaf.fill', android: 'grass', web: 'grass' },
  washing: { ios: 'washer.fill', android: 'local_laundry_service', web: 'local_laundry_service' },
  cleaning: { ios: 'sparkles', android: 'cleaning_services', web: 'cleaning_services' },
  tools: { ios: 'hammer.fill', android: 'handyman', web: 'handyman' },
  place: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  time: { ios: 'clock', android: 'schedule', web: 'schedule' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  wallet: { ios: 'creditcard.fill', android: 'account_balance_wallet', web: 'account_balance_wallet' },
  phone: { ios: 'phone.fill', android: 'call', web: 'call' },
  email: { ios: 'envelope.fill', android: 'mail', web: 'mail' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof icons;

type Props = { name: IconName; size?: number; color?: string };

export function Icon({ name, size = 24, color = Brand.ink }: Props) {
  return <SymbolView name={icons[name]} size={size} tintColor={color} />;
}
