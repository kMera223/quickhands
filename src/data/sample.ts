/**
 * Made-up notifications. The database has no notifications table yet.
 */
import type { IconName } from '@/components/quickhands/icon';

export const notifications: { id: string; text: string; time: string; icon: IconName }[] = [
  { id: '1', text: "Payment is held for “Weed Grandma's compound”.", time: '10 min ago', icon: 'lock' },
  { id: '2', text: "The worker for “Weed Grandma's compound” was accepted.", time: 'Yesterday', icon: 'check' },
];
