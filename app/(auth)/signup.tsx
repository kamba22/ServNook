import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import api from "../lib/axios"; // ✅ make sure this path is correct

export default function SignupScreen() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"client" | "provider">("client");
  const [businessName, setBusinessName] = useState("");

  const handleSignup = async () => {
    if (!name || !email || !password) {
      Alert.alert("Error", "Please fill all required fields");
      return;
    }

    try {
      const body = {
        name,
        email,
        password,
        role,
        ...(role === "provider" && { businessName }),
      };

      const res = await api.post("/auth/signup", body);
      Alert.alert("Success", res.data.message);

      // ✅ Navigate to VerifyEmail screen with the email prefilled
      router.push({
        pathname: "/(auth)/verifyEmail",
        params: { email },
      });
    } catch (err: any) {
      console.error(err);
      Alert.alert("Error", err.response?.data?.message || "Signup failed");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>

      <TextInput
        placeholder="Full Name"
        value={name}
        onChangeText={setName}
        style={styles.input}
      />

      <TextInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        style={styles.input}
      />

      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />

      {/* Role Selection */}
      <View style={styles.roleContainer}>
        <TouchableOpacity
          style={[
            styles.roleButton,
            { backgroundColor: role === "client" ? "#0A66C2" : "#E0E0E0" },
          ]}
          onPress={() => setRole("client")}
        >
          <Text
            style={{
              color: role === "client" ? "#fff" : "#000",
              textAlign: "center",
            }}
          >
            Client
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.roleButton,
            { backgroundColor: role === "provider" ? "#0A66C2" : "#E0E0E0" },
          ]}
          onPress={() => setRole("provider")}
        >
          <Text
            style={{
              color: role === "provider" ? "#fff" : "#000",
              textAlign: "center",
            }}
          >
            Service Provider
          </Text>
        </TouchableOpacity>
      </View>

      {/* Business Name field appears only for providers */}
      {role === "provider" && (
        <TextInput
          placeholder="Business Name"
          value={businessName}
          onChangeText={setBusinessName}
          style={styles.input}
        />
      )}

      <TouchableOpacity style={styles.signupButton} onPress={handleSignup}>
        <Text style={styles.signupButtonText}>Sign Up</Text>
      </TouchableOpacity>

      <View style={{ marginTop: 20 }}>
        <Text style={{ textAlign: "center" }}>
          Already have an account?{" "}
          <Text
            style={{ color: "#0A66C2" }}
            onPress={() => router.push("/(auth)/login")}
          >
            Login
          </Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, flex: 1, justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  input: {
    borderWidth: 1,
    padding: 10,
    borderRadius: 6,
    marginBottom: 12,
    borderColor: "#ccc",
  },
  roleContainer: { flexDirection: "row", marginBottom: 16 },
  roleButton: {
    flex: 1,
    padding: 10,
    borderRadius: 6,
    marginHorizontal: 4,
  },
  signupButton: { backgroundColor: "#0A66C2", padding: 12, borderRadius: 8 },
  signupButtonText: { color: "#fff", textAlign: "center", fontSize: 16 },
});
