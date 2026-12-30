import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';

import { AppHeader } from '@/components/quickhands/app-header';
import { TabBar, TabButton } from '@/components/quickhands/tab-bar';

export default function WorkerLayout() {
  return (
    <Tabs>
      <AppHeader profileHref="/worker/profile" />
      {/* flex + minHeight keep long pages from pushing the bar off the screen */}
      <TabSlot style={{ flex: 1, minHeight: 0 }} />
      <TabList asChild>
        <TabBar>
          <TabTrigger name="home" href="/worker" asChild>
            <TabButton icon="home" label="Home" />
          </TabTrigger>
          <TabTrigger name="search" href="/worker/search" asChild>
            <TabButton icon="search" label="Find jobs" center />
          </TabTrigger>
          <TabTrigger name="profile" href="/worker/profile" asChild>
            <TabButton icon="person" label="Profile" />
          </TabTrigger>
        </TabBar>
      </TabList>
    </Tabs>
  );
}
