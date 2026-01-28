import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../../lib/axios";

// Define the shape of the service data fetched from the backend
type ServiceDetail = {
  _id: string;
  title: string;
  description: string;
  city: string;
  provider: { businessName: string; rating: number }; // Assuming provider info is nested
  options: { _id: string; name: string; price: number; durationMinutes?: number }[];
};

export default function ServiceDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams(); // Fetches the ID from the URL path
  const [service, setService] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchDetail = async () => {
      try {
        const res = await api.get(`/services/${id}`); // **Backend GET /services/:id required**
        setService(res.data.service);
      } catch (err: any) {
        console.error("Detail fetch error:", err.response?.data || err.message);
        Alert.alert("Error", "Failed to load service details.");
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={detailStyles.center}>
        <ActivityIndicator size="large" color="#0A66C2" />
        <Text style={{ marginTop: 10 }}>Loading details...</Text>
      </SafeAreaView>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={detailStyles.center}>
        <Text>Service not found.</Text>
      </SafeAreaView>
    );
  }

  // Handle booking action
const handleOptionSelect = (option: { _id?: string; name: string }) => {
  // 1. Try to find a valid identifier (ID first, then Name)
  const identifier = option._id || option.name;

  if (!identifier) {
    Alert.alert("Error", "Could not identify this service option.");
    return;
  }

  // 2. Log for your debugging so you can see what is being sent
  console.log("Navigating to booking with identifier:", identifier);

  // 3. Navigate using the template string to ensure the query param is attached
  router.push(`/(client)/booking-service/${service?._id}?optionId=${identifier}`);
};

  return (
    
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>

      <ScrollView contentContainerStyle={detailStyles.container}>
        <Text style={detailStyles.title}>{service.title}</Text>
        <Text style={detailStyles.subtitle}>
          Provided by {service.provider?.businessName || "A Professional"}
        </Text>

        <View style={detailStyles.infoCard}>
          <Ionicons name="location-outline" size={16} color="#427eb5" />
          <Text style={detailStyles.detailText}>Serving in {service.city}</Text>
        </View>

        <Text style={detailStyles.sectionTitle}>Description</Text>
        <Text style={detailStyles.descriptionText}>{service.description}</Text>

        <Text style={detailStyles.sectionTitle}>Select Your Service Option</Text>
        
        {/* Render selectable options */}
        {service?.options && service.options.map((option, index) => (
          <TouchableOpacity
            key={option._id ? `option-${option._id}` : `index-${index}`}
            style={detailStyles.optionBtn}
            onPress={() => handleOptionSelect(option)}
          >
            <View style={{ flex: 1 }}>
              <Text style={detailStyles.optionName}>{option.name}</Text>
              <Text style={detailStyles.optionDuration}>
                {option.durationMinutes ? `${option.durationMinutes} min est.` : "Duration N/A"}
              </Text>
            </View>
            <Text style={detailStyles.optionPrice}>₦{option.price.toLocaleString()}</Text>
            <Ionicons name="chevron-forward-outline" size={20} color="#0A66C2" style={{ marginLeft: 10 }} />
          </TouchableOpacity>
        ))}

        {/* --- You would add Reviews, Contact buttons, etc. here --- */}
        
      </ScrollView>
    </SafeAreaView>
  );
}

const detailStyles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { padding: 16 },
  title: { fontSize: 24, fontWeight: "700", color: "#163f66", marginBottom: 4 },
  subtitle: { fontSize: 16, color: "#427eb5", marginBottom: 12 },
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    padding: 10,
    backgroundColor: "#eaf4fb",
    borderRadius: 8,
  },
  detailText: { marginLeft: 6, color: "#163f66", fontWeight: "600" },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#163f66",
    marginTop: 20,
    marginBottom: 10,
  },
  descriptionText: { color: "#427eb5", lineHeight: 20 },
  optionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 15,
    backgroundColor: "#eaf4fb",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#b7d3ea",
  },
  optionName: { fontWeight: "600", fontSize: 16, color: "#163f66" },
  optionDuration: { fontSize: 12, color: "#6c8aa6", marginTop: 2 },
  optionPrice: { fontWeight: "700", fontSize: 16, color: "#0A66C2" },

  
});