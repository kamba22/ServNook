import ClientMenu from "@/components/ClientMenu";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../lib/axios";

type Service = {
  id: string;
  name: string;
  tags: string;
  rating: number;
  numReviews: number;
  distance: string | null ;
};

export default function ClientHomeScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState<"idle" | "loading" | "results">("idle");
  const [results, setResults] = useState<Service[]>([]);
  const [user, setUser] = useState<{ name?: string }>({});

  // 🎯 Filter States
  const [isModalVisible, setModalVisible] = useState(false);
  const [filters, setFilters] = useState({ km: 10, gender: "All" });
  
  // 🎯 NEW: Track if user explicitly applied filters
  const [filtersApplied, setFiltersApplied] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem("user");
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
        }
      } catch (err) {
        console.error("Failed to load user from storage:", err);
      }
    };
    fetchUser();
  }, []);

  const runSearch = async () => {
    Keyboard.dismiss();
    setModalVisible(false); // Close modal if open
    setPhase("loading");

    try {
      // 🎯 1. Optional Location Logic
      let coords = null;
      
      // Only request location if filters are explicitly applied
      if (filtersApplied) {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({});
          coords = loc.coords;
        }
      }

      // 🎯 2. Call the filter endpoint with conditional params
      const res = await api.get("/services/filter", {
        params: { 
          q: query,
          // Only send geospatial/gender filters if user explicitly enabled them
          lat: filtersApplied ? coords?.latitude : undefined,
          lng: filtersApplied ? coords?.longitude : undefined,
          km: filtersApplied ? filters.km : undefined,
          gender: filtersApplied ? filters.gender : undefined
        },
      });

      const data: any[] = res.data || [];

      if (data.length === 0) {
        Alert.alert("Notice", "No services found matching your criteria.");
      }

      const mapped: Service[] = data.map((svc: any) => ({
        id: svc._id,
        name: svc.title || svc.businessName || svc.name || "Service",
        tags: Array.isArray(svc.options) && svc.options.length
            ? svc.options.map((o: any) => o.name).join(", ")
            : svc.category || "",
        rating: svc.rating || 0,
        numReviews: svc.numReviews || 0,
        distance: svc.dist ? (svc.dist / 1000).toFixed(1) : null,
      }));

      setResults(mapped);
      setPhase("results");
    } catch (err: any) {
      console.error("Search error:", err.message);
      setPhase("idle");
      Alert.alert("Search Error", "Could not retrieve services.");
    }
  };

  // 🎯 Handle Modal Apply Action
  const handleApplyFilters = () => {
    setFiltersApplied(true);
    runSearch();
  };

  // 🎯 NEW: Reset Search back to default
  const handleResetFilters = () => {
    setFiltersApplied(false);
    setFilters({ km: 10, gender: "All" });
    runSearch();
  };

  const renderStars = (value: number) => {
    const full = Math.floor(value);
    const half = value - full >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);
    return (
      <View style={{ flexDirection: "row" }}>
        {Array.from({ length: full }).map((_, i) => (
          <Ionicons key={`f${i}`} name="star" size={14} color="#f5b301" />
        ))}
        {half && <Ionicons name="star-half" size={14} color="#f5b301" />}
        {Array.from({ length: empty }).map((_, i) => (
          <Ionicons key={`e${i}`} name="star-outline" size={14} color="#f5b301" />
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.welcome} numberOfLines={1}>
          {user?.name ? `WELCOME BACK ${user.name.toUpperCase()}!` : "WELCOME BACK !"}
        </Text>
        <ClientMenu />
      </View>

      <View style={styles.body}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color="#0A66C2" style={{ marginLeft: 10 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="SEARCH FOR SERVICES"
            placeholderTextColor="#6aa5d7"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            onSubmitEditing={() => {
                setFiltersApplied(false); // Default search doesn't force filters
                runSearch();
            }}
          />
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <MaterialIcons 
              name="tune" 
              size={22} 
              color={filtersApplied ? "#f5b301" : "#0A66C2"} 
              style={{ marginRight: 10 }} 
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
            style={styles.searchBtn} 
            onPress={() => {
                setFiltersApplied(false); 
                runSearch();
            }}
        >
          <Text style={styles.searchBtnText}>SEARCH</Text>
        </TouchableOpacity>

        {phase === "idle" && (
          <View style={styles.centerBox}>
            <Image source={require("../../assets/logo.png")} style={{ width: 120, height: 100, resizeMode: "contain" }} />
          </View>
        )}

        {phase === "loading" && (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#0A66C2" />
            <Text style={{ marginTop: 10, color: "#427eb5" }}>Searching...</Text>
          </View>
        )}

        {phase === "results" && (
          <View style={{ flex: 1, marginTop: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.resultsTitle}>
                    {filtersApplied ? `Results within ${filters.km}km` : "All Results"}
                </Text>
                {filtersApplied && (
                    <TouchableOpacity onPress={handleResetFilters}>
                        <Text style={{ color: '#0A66C2', fontSize: 12, fontWeight: 'bold' }}>Clear Filters</Text>
                    </TouchableOpacity>
                )}
            </View>
            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.card} 
                  onPress={() => router.push({ pathname: "/(client)/service-detail/[id]", params: { id: item.id } })}
                >
                  <View style={styles.avatar} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={styles.cardTitle}>{item.name}</Text>
                      {item.distance && <Text style={styles.distanceText}>{item.distance} km</Text>}
                    </View>
                    <Text style={styles.cardTags}>{item.tags}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      {renderStars(item.rating)}
                      <Text style={styles.reviewCount}>({item.numReviews})</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            />
          </View>
        )}
      </View>

      <Modal visible={isModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Filter Services</Text>
            
            <Text style={styles.filterLabel}>Max Distance: {filters.km}km</Text>
            <View style={styles.chipRow}>
              {[2, 5, 10, 20].map(val => (
                <TouchableOpacity key={val} style={[styles.chip, filters.km === val && styles.activeChip]} onPress={() => setFilters({...filters, km: val})}>
                  <Text style={filters.km === val ? styles.activeChipText : styles.chipText}>{val}km</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.filterLabel}>Provider Gender</Text>
            <View style={styles.chipRow}>
              {["All", "Male", "Female"].map(g => (
                <TouchableOpacity key={g} style={[styles.chip, filters.gender === g && styles.activeChip]} onPress={() => setFilters({...filters, gender: g})}>
                  <Text style={filters.gender === g ? styles.activeChipText : styles.chipText}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.applyBtn} onPress={handleApplyFilters}>
              <Text style={styles.applyBtnText}>Apply & Search</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
              <Text style={{ color: '#6c8aa6' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#d9edf8" },
  header: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  welcome: { fontWeight: "700", color: "#163f66", fontSize: 16 },
  body: { flex: 1, paddingHorizontal: 16 },
  searchRow: { height: 42, backgroundColor: "#eaf4fb", borderRadius: 10, alignItems: "center", flexDirection: "row", borderWidth: 1, borderColor: "#b7d3ea" },
  searchInput: { flex: 1, paddingHorizontal: 10, color: "#0A66C2" },
  searchBtn: { alignSelf: "flex-start", marginTop: 10, backgroundColor: "#0A66C2", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  searchBtnText: { color: "#fff", fontWeight: "600" },
  centerBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  resultsTitle: { color: "#163f66", fontWeight: "600", marginBottom: 8 },
  card: { backgroundColor: "#fff", borderRadius: 10, padding: 12, flexDirection: "row", alignItems: "center", elevation: 2 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#d8e7f5", marginRight: 12 },
  cardTitle: { fontWeight: "700", color: "#163f66" },
  cardTags: { color: "#6c8aa6", fontSize: 12 },
  reviewCount: { marginLeft: 6, fontSize: 12, color: '#6c8aa6', fontWeight: '600' },
  distanceText: { fontSize: 11, color: '#0A66C2', fontWeight: 'bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 },
  modalContainer: { backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowOpacity: 0.2 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#163f66', marginBottom: 20 },
  filterLabel: { fontSize: 14, fontWeight: '600', color: '#6c8aa6', marginTop: 15, marginBottom: 10 },
  chipRow: { flexDirection: 'row', gap: 10 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#b7d3ea' },
  activeChip: { backgroundColor: '#0A66C2', borderColor: '#0A66C2' },
  chipText: { color: '#0A66C2', fontSize: 12 },
  activeChipText: { color: '#fff', fontSize: 12 },
  applyBtn: { backgroundColor: '#0A66C2', padding: 14, borderRadius: 12, marginTop: 30, alignItems: 'center' },
  applyBtnText: { color: '#fff', fontWeight: 'bold' },
  cancelBtn: { marginTop: 15, alignItems: 'center' }
});