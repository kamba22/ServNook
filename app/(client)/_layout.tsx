import { Stack } from "expo-router";
import { View } from "react-native";
import BottomNav from "../../components/BottomNav";

export default function ClientLayout() {
  return (
    <View style={{ flex: 1 }}>
      {/* The Stack manages your screen transitions */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="home" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="booking-service/[id]" />
        <Stack.Screen name="service-detail/[id]" />
        <Stack.Screen name="client-profile" />
      </Stack>

      {/* The Bottom Navigation now appears on every client screen */}
      <BottomNav role="client" />
    </View>
  );
}

