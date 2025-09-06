import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="welcome" />
      <Stack.Screen name="partner-search" />
      <Stack.Screen name="login" />
      <Stack.Screen name="values" />
      <Stack.Screen name="life-goals" />
      <Stack.Screen name="waiting" />
    </Stack>
  );
}