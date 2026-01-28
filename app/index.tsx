import { useRouter } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";

export default function Index() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 22, marginBottom: 16 }}>Welcome to ServNook</Text>
      <TouchableOpacity
        style={{
          backgroundColor: "#0A66C2",
          paddingHorizontal: 20,
          paddingVertical: 12,
          borderRadius: 8,
        }}
        onPress={() => router.push("/(auth)/login")}
      >
        <Text style={{ color: "white", fontWeight: "600" }}>Get Started</Text>
      </TouchableOpacity>
    </View>
  );
}
