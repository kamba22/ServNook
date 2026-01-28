import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import api from "../lib/axios";


export default function VerifyEmailScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

 const handleVerify = async () => {
  if (!email || !otp) return Alert.alert("Error", "Please fill all fields");
  setLoading(true);
  try {
    const res = await api.post("/auth/verify-email", { email, otp });
    Alert.alert("Success", res.data.message);
    router.push("/(auth)/login");
  } catch (error: any) {
    Alert.alert("Error", error.response?.data?.message || "Verification failed");
  } finally {
    setLoading(false);
  }
};

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify Your Email</Text>
      <TextInput style={styles.input} placeholder="Email" onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Enter OTP" keyboardType="numeric" onChangeText={setOtp} />
      <TouchableOpacity style={styles.button} onPress={handleVerify}>
        <Text style={styles.buttonText}>Verify</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, marginBottom: 10, padding: 10 },
  button: { backgroundColor: "#0A66C2", padding: 12, borderRadius: 8 },
  buttonText: { color: "#fff", textAlign: "center", fontSize: 16 }
});
