import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import api from "../app/lib/axios";

export default function ProfileMenu() {
  const [menuVisible, setMenuVisible] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const loadFreshProfile = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        if (!token) return;

        // 🎯 Fetch fresh profile from API instead of just AsyncStorage
        const res = await api.get("/auth/profile", {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.data && res.data.profileImage) {
          // Use your backend base URL
          setPhoto(`http://192.168.1.106:5000${res.data.profileImage}`);
        }
      } catch (err) {
        console.error("Error loading fresh user profile:", err);
      }
    };

    loadFreshProfile();
  }, []);

  const handleDeleteAccount = () => {
    setMenuVisible(false);
    Alert.alert(
      "Delete Account",
      "This will permanently erase your data and services. Are you absolutely sure?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete Permanently", 
          style: "destructive", 
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("token");
              await api.delete("/auth/delete-account", {
                headers: { Authorization: `Bearer ${token}` }
              });
              
              await AsyncStorage.clear();
              router.replace("/(auth)/login");
            } catch (error: any) {
              Alert.alert("Error", "Could not delete account. Try again later.");
            }
          } 
        }
      ]
    );
  };

  return (
    <View style={{ position: "relative" }}>
      <TouchableOpacity onPress={() => setMenuVisible(!menuVisible)}>
        {photo ? (
          <Image
            source={{ uri: photo }}
            style={{ width: 32, height: 32, borderRadius: 16 }}
          />
        ) : (
          <Ionicons name="person-circle" size={32} color="#0A66C2" />
        )}
      </TouchableOpacity>

      {menuVisible && (
        <View style={styles.dropdown}>
          <TouchableOpacity
            style={styles.dropdownItem}
            onPress={() => {
              setMenuVisible(false);
              router.push("/(client)/client-profile");
            }}
          >
            <Ionicons name="person-outline" size={18} color="#163f66" />
            <Text style={styles.dropdownText}>My Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dropdownItem}
            onPress={async () => {
              setMenuVisible(false);
              await AsyncStorage.removeItem("user");
              await AsyncStorage.removeItem("token");
              router.replace("/(auth)/login");
            }}
          >
            <Ionicons name="log-out-outline" size={18} color="#c0392b" />
            <Text style={[styles.dropdownText, { color: "#c0392b" }]}>Logout</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={handleDeleteAccount} 
            style={styles.dropdownItem}
          >
            <Ionicons name="trash-outline" size={18} color="#ff0000" />
            <Text style={[styles.dropdownText, { color: "#ff0000" }]}>Delete Account</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dropdown: {
    position: "absolute",
    top: 40,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
    width: 170,
    zIndex: 100,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  dropdownText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#163f66",
    fontWeight: "600",
  },
});