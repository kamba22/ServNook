import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import api from "../lib/axios";

export default function ResetPassword() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const handleResetPassword = async () => {
    if (!otp || !newPassword) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    try {
      const res = await api.post("/auth/reset-password", { email, otp, newPassword });
      Alert.alert("Success", res.data.message);
      router.push("/(auth)/login");
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Reset failed");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reset Password</Text>
      <Text style={styles.subtitle}>Enter the code sent to {email}</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter reset code"
        keyboardType="numeric"
        value={otp}
        onChangeText={setOtp}
      />

      <TextInput
        style={styles.input}
        placeholder="Enter new password"
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
      />

      <TouchableOpacity style={styles.button} onPress={handleResetPassword}>
        <Text style={styles.buttonText}>Reset Password</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#eaf4fb" },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 10, textAlign: "center", color: "#0A66C2" },
  subtitle: { textAlign: "center", marginBottom: 20, color: "#6c8aa6" },
  input: { borderWidth: 1, borderColor: "#b7d3ea", borderRadius: 8, padding: 12, marginBottom: 16, backgroundColor: "#fff" },
  button: { backgroundColor: "#0A66C2", padding: 12, borderRadius: 8 },
  buttonText: { color: "#fff", fontWeight: "600", textAlign: "center" },
});
