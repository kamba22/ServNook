import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Auth group */}
      <Stack.Screen name="(auth)" />

      {/* Client group */}
      <Stack.Screen name="(client)" />

      {/* Provider group */}
      <Stack.Screen name="(provider)" />
    </Stack>
  );
}
