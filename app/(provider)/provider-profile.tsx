import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useFocusEffect } from "expo-router"; // Added for persistence
import React, { useCallback, useEffect, useState } from "react"; //  Added useCallback
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../lib/axios";

export default function ProviderProfile() {
  const [user, setUser] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [MapViewComponent, setMapViewComponent] = useState<any>(null);
  const [MarkerComponent, setMarkerComponent] = useState<any>(null);

  const [form, setForm] = useState({
    name: "",
    businessName: "",
    phone: "",
    gender: "",
    age: "",
    address: "",
    lat: "",
    lng: "",
  });

  const toAbsolute = (p?: string | null) =>
    p ? (p.startsWith("http") ? p : `http://192.168.1.106:5000${p}`) : null;

  useEffect(() => {
    if (Platform.OS !== "web") {
      import("react-native-maps").then((maps) => {
        setMapViewComponent(() => maps.default);
        setMarkerComponent(() => maps.Marker);
      });
    }
  }, []);

  // Fetches data EVERY time the screen comes into focus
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
        businessName: latestUser.businessName || "",
        phone: latestUser.phone || "",
        gender: latestUser.gender || "",
        age: latestUser.age ? String(latestUser.age) : "",
        address: latestUser.address || "",
        lat: latestUser.location?.lat ? String(latestUser.location.lat) : 
             (latestUser.lat ? String(latestUser.lat) : ""),
        lng: latestUser.location?.lng ? String(latestUser.location.lng) : 
             (latestUser.lng ? String(latestUser.lng) : ""),
      });

      setImage(toAbsolute(latestUser.profileImage || latestUser.photo));
    } catch (err: any) {
      console.error("Error loading provider profile:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Allow gallery access to continue.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleUpload = async () => {
    if (!image) return Alert.alert("No image selected");
    const token = await AsyncStorage.getItem("token");
    const formData: any = new FormData();
    formData.append("image", {
      uri: image,
      name: "profile.jpg",
      type: "image/jpeg",
    } as any);

    try {
      const res = await api.post("/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });

      const updatedUser = res.data.user;
      await AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setImage(toAbsolute(updatedUser.profileImage));
      Alert.alert("Success", "Photo uploaded!");
    } catch (err: any) {
      Alert.alert("Error", "Upload failed");
    }
  };

  const handleUpdate = async () => {
    const userId = user?._id || user?.id;

    if (!userId) {
      Alert.alert("Error", "User session not found.");
      return;
    }

    try {
      //  Clean data (Trimming extra spaces)
      const cleanedForm = {
        name: form.name.trim(),
        businessName: form.businessName.trim(),
        phone: form.phone.trim(),
        gender: form.gender.trim(),
        age: form.age.trim(),
        address: form.address.trim(),
        lat: form.lat,
        lng: form.lng,
      };

      const res = await api.put(`/auth/update-profile/${userId}`, cleanedForm);
      const updatedUser = res.data.user || res.data;

      await AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      Alert.alert("Success", "Profile updated!");
      setEditing(false);
      fetchProfile(); // Confirm sync
    } catch (err: any) {
      Alert.alert("Error", "Could not save changes.");
    }
  };

  const handleGetLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission denied", "Location access is needed.");
      return;
    }

    const loc = await Location.getCurrentPositionAsync({});
    setForm({
      ...form,
      lat: loc.coords.latitude.toString(),
      lng: loc.coords.longitude.toString(),
    });
    Alert.alert("Success", "GPS Coordinates captured!");
  };

  if (loading) return (
    <View style={styles.centerBox}>
      <ActivityIndicator size="large" color="#0A66C2" />
    </View>
  );

  const hasCoordinates = form.lat && form.lng;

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
                <Ionicons name="image-outline" size={18} color="#fff" />
                <Text style={styles.locBtnText}>Pick</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.uploadBtn} onPress={handleUpload}>
                <Ionicons name="cloud-upload-outline" size={18} color="#fff" />
                <Text style={styles.locBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          )}
          <Text style={styles.title}>{form.businessName || "Provider Profile"}</Text>
        </View>

        {[ "name", "businessName", "phone", "gender", "age", "address", "lat", "lng" ].map((field) => (
          <View key={field} style={{ marginBottom: 12 }}>
            <Text style={styles.label}>{field.toUpperCase()}</Text>
            <TextInput
              style={styles.input}
              editable={editing}
              placeholder={`Enter ${field}`}
              value={(form as any)[field]}
              onChangeText={(text) => setForm({ ...form, [field]: text })}
            />
          </View>
        ))}

        {editing && (
          <TouchableOpacity style={styles.locBtn} onPress={handleGetLocation}>
            <Ionicons name="location-outline" size={18} color="#fff" />
            <Text style={styles.locBtnText}>Update GPS Location</Text>
          </TouchableOpacity>
        )}

        {hasCoordinates && Platform.OS !== "web" && MapViewComponent && (
          <View style={styles.mapContainer}>
            <MapViewComponent
              style={styles.map}
              initialRegion={{
                latitude: parseFloat(form.lat),
                longitude: parseFloat(form.lng),
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
            >
              <MarkerComponent
                coordinate={{
                  latitude: parseFloat(form.lat),
                  longitude: parseFloat(form.lng),
                }}
                title={form.businessName}
              />
            </MapViewComponent>
          </View>
        )}

        {editing ? (
          <TouchableOpacity style={styles.saveBtn} onPress={handleUpdate}>
            <Text style={styles.btnText}>Save Changes</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
            <Text style={styles.btnText}>Edit Profile</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  safe: { flex: 1, backgroundColor: "#eaf4fb" },

  centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },

  header: { alignItems: "center", marginBottom: 20 },

  profileImage: {

    width: 100,

    height: 100,

    borderRadius: 50,

    marginBottom: 12,

  },

  title: { fontSize: 20, fontWeight: "700", color: "#163f66", marginTop: 10 },

  label: { color: "#6c8aa6", fontWeight: "600", marginBottom: 4 },

  input: {

    borderWidth: 1,

    borderColor: "#b7d3ea",

    backgroundColor: "#fff",

    borderRadius: 8,

    padding: 10,

    color: "#163f66",

  },

  mapContainer: {

    height: 200,

    borderRadius: 12,

    overflow: "hidden",

    marginTop: 10,

    marginBottom: 15,

  },

  map: { width: "100%", height: "100%" },

  locBtn: {

    flexDirection: "row",

    alignItems: "center",

    backgroundColor: "#0A66C2",

    justifyContent: "center",

    borderRadius: 8,

    paddingVertical: 8,

    paddingHorizontal: 12,

    marginBottom: 8,

  },

  uploadBtn: {

    flexDirection: "row",

    alignItems: "center",

    backgroundColor: "#4caf50",

    justifyContent: "center",

    borderRadius: 8,

    paddingVertical: 8,

    paddingHorizontal: 12,

    marginBottom: 10,

  },

  locBtnText: { color: "#fff", fontWeight: "600", marginLeft: 6 },

  editBtn: {

    backgroundColor: "#0A66C2",

    borderRadius: 8,

    paddingVertical: 12,

    marginTop: 20,

  },

  saveBtn: {

    backgroundColor: "#4caf50",

    borderRadius: 8,

    paddingVertical: 12,

    marginTop: 20,

  },

  btnText: { color: "#fff", fontWeight: "600", textAlign: "center" },

});