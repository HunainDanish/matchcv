import { Redirect, Tabs } from 'expo-router';
import { Platform, type ColorValue } from 'react-native';
import Feather from '@expo/vector-icons/Feather';

import { F, useTheme } from '@/theme';
import { useStore } from '@/data/store';

type IconName = React.ComponentProps<typeof Feather>['name'];

function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Feather name={name} color={typeof color === 'string' ? color : undefined} size={size - 2} />;
  };
}

export default function TabsLayout() {
  const { c } = useTheme();
  const { onboarded } = useStore();

  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.ink,
        tabBarInactiveTintColor: c.pencil,
        // Web has no bottom inset, so give the labels room explicitly.
        tabBarStyle: [{ backgroundColor: c.paper, borderTopColor: c.edge }, Platform.OS === 'web' && { height: 62, paddingBottom: 8 }],
        tabBarLabelStyle: { fontFamily: F.semibold, fontSize: 12, lineHeight: 15 },
        sceneStyle: { backgroundColor: c.desk },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Check', tabBarIcon: icon('check-square') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: icon('clock') }} />
      <Tabs.Screen name="cvs" options={{ title: 'My CVs', tabBarIcon: icon('file-text') }} />
      <Tabs.Screen name="jobs" options={{ title: 'Jobs', tabBarIcon: icon('briefcase') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('user') }} />
    </Tabs>
  );
}
