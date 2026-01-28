import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../lib/axios";

export default function ClientProfile() {
  const [user, setUser] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    gender: "",
    age: "",
    address: "",
  });

  const BASE_URL = "http://192.168.1.106:5000";

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [])
  );

  const fetchProfile = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const res = await api.get("/auth/profile", {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const latestUser = res.data.user || res.data; 
      setUser(latestUser);
      await AsyncStorage.setItem("user", JSON.stringify(latestUser));

      setForm({
        name: latestUser.name || "",
        phone: latestUser.phone || "",
        gender: latestUser.gender || "",
        age: latestUser.age ? String(latestUser.age) : "",
        address: latestUser.address || "",
      });

      // 🎯 Prioritize the field returned by the backend
      const imgPath = latestUser.profileImage || latestUser.photo;
      if (imgPath) {
        setImage(`${BASE_URL}${imgPath}?t=${new Date().getTime()}`);
      }
    } catch (err: any) {
      console.error("Fetch error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Gallery access is needed.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5, // Lower quality for faster upload
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleUpload = async () => {
    if (!image || image.startsWith('http')) return;

    const token = await AsyncStorage.getItem("token");
    const formData = new FormData();
    formData.append("image", {
      uri: image,
      name: "profile.jpg",
      type: "image/jpeg",
    } as any);

    try {
      setLoading(true);
      const res = await api.post("/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });

      // 🎯 Sync the new user object immediately
      const updatedUser = res.data.user;
      await AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      // Force a re-fetch to stabilize the image URL
      await fetchProfile();
      Alert.alert("Success", "Photo updated!");
    } catch (err: any) {
      Alert.alert("Error", "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    const userId = user?._id || user?.id;
    if (!userId) return;

    try {
      const res = await api.put(`/auth/update-profile/${userId}`, form);
      const updatedUser = res.data.user || res.data;

      await AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setEditing(false);
      Alert.alert("Success", "Profile updated!");
      fetchProfile();
    } catch (err: any) {
      Alert.alert("Error", "Save failed.");
    }
  };

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color="#0A66C2" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={{ padding: 16 }}>
        <View style={styles.header}>
          <Image
            source={image ? { uri: image } : require("../../assets/default-avatar.png")}
            style={styles.profileImage}
          />

          {editing && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={styles.locBtn} onPress={pickImage}>
                <Text style={styles.locBtnText}>Pick</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.uploadBtn} onPress={handleUpload}>
                <Text style={styles.locBtnText}>Save Photo</Text>
              </TouchableOpacity>
            </View>
          )}
          <Text style={styles.title}>{form.name || "My Profile"}</Text>
        </View>

        {["name", "phone", "gender", "age", "address"].map((field) => (
          <View key={field} style={{ marginBottom: 12 }}>
            <Text style={styles.label}>{field.toUpperCase()}</Text>
            <TextInput
              style={styles.input}
              editable={editing}
              value={(form as any)[field]}
              onChangeText={(text) => setForm({ ...form, [field]: text })}
            />
          </View>
        ))}

        <TouchableOpacity 
          style={editing ? styles.saveBtn : styles.editBtn} 
          onPress={editing ? handleUpdate : () => setEditing(true)}
        >
          <Text style={styles.btnText}>{editing ? "Save Changes" : "Edit Profile"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#eaf4fb" },
  centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { alignItems: "center", marginBottom: 20 },
  profileImage: { width: 100, height: 100, borderRadius: 50, marginBottom: 12, backgroundColor: '#ccc' },
  title: { fontSize: 20, fontWeight: "700", color: "#163f66", marginTop: 10 },
  label: { color: "#6c8aa6", fontWeight: "600", marginBottom: 4 },
  input: { borderWidth: 1, borderColor: "#b7d3ea", backgroundColor: "#fff", borderRadius: 8, padding: 10, color: "#163f66" },
  locBtn: { backgroundColor: "#0A66C2", borderRadius: 8, padding: 10 },
  uploadBtn: { backgroundColor: "#4caf50", borderRadius: 8, padding: 10 },
  locBtnText: { color: "#fff", fontWeight: "600" },
  editBtn: { backgroundColor: "#0A66C2", borderRadius: 8, paddingVertical: 12, marginTop: 20 },
  saveBtn: { backgroundColor: "#4caf50", borderRadius: 8, paddingVertical: 12, marginTop: 20 },
  btnText: { color: "#fff", fontWeight: "600", textAlign: "center" },
});