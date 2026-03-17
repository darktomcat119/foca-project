import { Stack } from 'expo-router';

export default function TabsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="daily-checkin" />
      <Stack.Screen name="mode-selection" />
      <Stack.Screen name="check-in" />
      <Stack.Screen name="pomodoro-task-selection" />
      <Stack.Screen name="pomodoro-timer" />
      <Stack.Screen name="shop" />
      <Stack.Screen name="achievements" />
      <Stack.Screen name="stats" />
      <Stack.Screen name="inventory" />
      <Stack.Screen name="league" />
      <Stack.Screen name="friends" />
      <Stack.Screen name="journey" />
      <Stack.Screen name="skins" />
      <Stack.Screen name="help" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="quick-checkin" />
    </Stack>
  );
}
