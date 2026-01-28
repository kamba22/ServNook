import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import api from "../lib/axios";

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");

  const handleRequestReset = async () => {
    if (!email.trim()) {
      Alert.alert("Error", "Please enter your email");
      return;
    }

    try {
      const res = await api.post("/auth/request-reset", { email });
      Alert.alert("Success", res.data.message);
      router.push({ pathname: "/(auth)/reset-password", params: { email } });
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Failed to send reset code");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Forgot Password</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TouchableOpacity style={styles.button} onPress={handleRequestReset}>
        <Text style={styles.buttonText}>Send Reset Code</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#eaf4fb" },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 20, textAlign: "center", color: "#0A66C2" },
  input: { borderWidth: 1, borderColor: "#b7d3ea", borderRadius: 8, padding: 12, marginBottom: 16, backgroundColor: "#fff" },
  button: { backgroundColor: "#0A66C2", padding: 12, borderRadius: 8 },
  buttonText: { color: "#fff", fontWeight: "600", textAlign: "center" },
});
