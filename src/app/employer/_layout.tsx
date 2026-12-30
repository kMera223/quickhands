import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';

import { AppHeader } from '@/components/quickhands/app-header';
import { TabBar, TabButton } from '@/components/quickhands/tab-bar';

export default function EmployerLayout() {
  return (
    <Tabs>
      <AppHeader profileHref="/employer/profile" />
      {/* flex + minHeight keep long pages from pushing the bar off the screen */}
      <TabSlot style={{ flex: 1, minHeight: 0 }} />
      <TabList asChild>
        <TabBar>
          <TabTrigger name="home" href="/employer" asChild>
            <TabButton icon="home" label="Home" />
          </TabTrigger>
          <TabTrigger name="post" href="/employer/post" asChild>
            <TabButton icon="add" label="Post a job" center />
          </TabTrigger>
          <TabTrigger name="profile" href="/employer/profile" asChild>
            <TabButton icon="person" label="Profile" />
          </TabTrigger>
        </TabBar>
      </TabList>
    </Tabs>
  );
}
