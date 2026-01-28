import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios"; // ← add this
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import api from "../lib/axios"; // path is correct since (auth) and lib are siblings

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    try {
      const res = await api.post("/auth/login", { email, password });
      // Save logged-in user permanently
      await AsyncStorage.setItem("user", JSON.stringify(res.data.user));
      await AsyncStorage.setItem("token", res.data.token ?? "");

      api.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;

      Alert.alert("Success", res.data.message);

      /*await AsyncStorage.setItem("user", JSON.stringify(res.data.user));
      await AsyncStorage.setItem("token", res.data.token ?? "");*/


      const role = res.data?.user?.role; // make sure your backend sends { user: { role } }
      if (role === "provider") router.push("/(provider)/dashboard");
      else router.push("/(client)/home");
    } catch (err: unknown) {
      console.log("Login error:", err);
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message ?? err.message
        : (err as Error).message ?? "Login failed. Please try again.";
      Alert.alert("Error", message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      < Text 
      style={{ color: "#0a66c2", textAlign: "right", marginBottom: 16 }}
      onPress={() => router.push("/(auth)/forgot-password")}
      >
        Forgot Password?
      </Text>

      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Log In</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/(auth)/signup")}>
        <Text style={styles.link}>Don't have an account? Sign up</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 28, fontWeight: "700", textAlign: "center", marginBottom: 24, color: "#0A66C2" },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 10, padding: 12, marginBottom: 12 },
  button: { backgroundColor: "#0A66C2", padding: 14, borderRadius: 10, alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  link: { marginTop: 14, textAlign: "center", color: "#0A66C2" },
});
