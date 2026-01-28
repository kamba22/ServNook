// app/(provider)/services.tsx
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../lib/axios";

type Service = {
  _id: string;
  title: string;
  description?: string;
  category?: string;
  price?: number;
};

export default function ProviderServicesScreen() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  const loadServices = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert("Not authorized", "Please log in again.");
        return;
      }

      const res = await api.get("/services/my", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setServices(res.data || []);
    } catch (err: any) {
      console.error("Failed to load services:", err.response?.data || err.message);
      Alert.alert("Error", "Could not load your services");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const handleDelete = (serviceId:string, serviceTitle: string) => {
    Alert.alert(
      "Confirm Deletion",
      `Are you sure you want to delete "${serviceTitle}" ? This action is permanent.`,
      [
        { text: "No", style: "cancel"},
        {
          text:"Yes, Delete",
          style: "destructive",
          onPress: async () => {
            const token = await AsyncStorage.getItem("token");
            if (!token) return Alert.alert("Error", "Please log in again.");


            try{
              await api.delete(`/services/${serviceId}`, {
                headers: { Authorization:`Bearer ${token}`}
              });

              Alert.alert("Success", `"${serviceTitle}" has been deleted. `);
              loadServices();

            }catch (err:any){
              console.error("Deletion failed:", err.response?.data || err.messsage);
              Alert.alert("Error", err.response?.data?.message || "Failed to delete service.");
            }
          }
        },
      ]
    );
  };

  const handleEdit = (serviceId: string) => {
    router.push({
      pathname: "/(provider)/add-service",
      params: { id: serviceId},
    });
  };

  const renderItem = ({ item }: { item: Service }) => (
    <TouchableOpacity style={styles.card}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={styles.title}>{item.title}</Text>
        {item.price != null && (
          <Text style={styles.price}>₦{item.price}</Text>
        )}
      </View>

      {item.category ? <Text style={styles.category}>{item.category}</Text> : null}

      {item.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {item.description}
        </Text>
      ) : null}

      {/* Edit / delete hooks for later */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => handleEdit(item._id)}
        >
          <Ionicons name="pencil-outline" size={16} color="#0A66C2" />
          <Text style={styles.actionText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { borderColor: "#c0392b" }]}
          onPress={() => handleDelete(item._id, item.title)}
        >
          <Ionicons name="trash-outline" size={16} color="#c0392b" />
          <Text style={[styles.actionText, { color: "#c0392b" }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#0A66C2" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* 🔹 Top bar with "Add new service" button */}
      <View style={styles.topRow}>
        <Text style={styles.headerTitle}>Services</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push("/(provider)/add-service")}
        >
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add New</Text>
        </TouchableOpacity>
      </View>

      {/* List / empty state */}
      {services.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={{ color: "#6c8aa6", textAlign: "center" }}>
            You haven’t added any services yet.{"\n"}
            Tap “Add New” to create your first service.
          </Text>
        </View>
      ) : (
        <FlatList
          data={services}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={renderItem}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#eaf4fb" },
  topRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#163f66",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0A66C2",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  addBtnText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 6,
    fontSize: 13,
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  title: { fontWeight: "700", color: "#163f66", fontSize: 15 },
  price: { fontWeight: "700", color: "#0A66C2", fontSize: 14 },
  category: { color: "#6c8aa6", marginTop: 4, fontSize: 12 },
  description: { color: "#4a627a", marginTop: 4, fontSize: 12 },
  actionsRow: {
    flexDirection: "row",
    marginTop: 10,
    justifyContent: "flex-end",
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#0A66C2",
  },
  actionText: {
    marginLeft: 4,
    fontSize: 12,
    color: "#0A66C2",
    fontWeight: "600",
  },
});