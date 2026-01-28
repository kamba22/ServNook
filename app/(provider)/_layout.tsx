import { Stack } from "expo-router";
import { View } from "react-native";
import BottomNav from "../../components/BottomNav";

export default function ProviderLayout() {
  return (
    <View style={{ flex: 1 }}>
      {/* Stack manages all provider screens */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="bookings" />
        <Stack.Screen name="add-service" />
        <Stack.Screen name="provider-profile" />
      </Stack>

      {/* Persistent Bottom Navigation for providers */}
      <BottomNav role="provider" />
    </View>
  );
}
