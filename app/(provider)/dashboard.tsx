import ProfileMenu from "@/components/ProfileMenu";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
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

type Booking = {
  _id: string;
  client: { name: string };
  service: { title: string; category: string };
  startTime: string;
  status: "requested" | "accepted" | "rejected" | "completed" | "cancelled";
};

type DashboardStats = {
  totalBookings: number;
  pendingRequests: number;
  totalEarnings: number;
};

export default function ProviderDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{ name?: string; businessName?: string }>({});
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalBookings: 0,
    pendingRequests: 0,
    totalEarnings: 0,
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem("user");
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch (err) {
        console.error("Failed to load user:", err);
      }
    };
    fetchUser();
  }, []);

  const fetchDashboardData = async () => {
    setLoadingBookings(true);
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      // 🎯 1. Fetch Fresh Profile Data (For accurate Total Earnings)
      const profileRes = await api.get("/auth/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const freshUserData = profileRes.data.user || profileRes.data;
      const currentEarnings = freshUserData.totalEarnings || 0;

      // 🎯 2. Fetch Recent Bookings
      const bookingsRes = await api.get("/bookings/my", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const allBookings = bookingsRes.data.bookings || [];
      setBookings(allBookings.slice(0, 3)); 

      // 🎯 3. Fetch Pending Count
      const countRes = await api.get("/bookings/count", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const pendingCount = countRes.data.count || 0;

      // 🎯 THE FIX: Declare 'displayEarnings' and add the safety calculation
      let displayEarnings = currentEarnings;

      if (displayEarnings === 0) {
        displayEarnings = allBookings
          .filter((b: any) => b.status === "completed")
          .reduce((sum: number, b: any) => sum + (Number(b.agreedPrice) || 0), 0);
      }
      
      // 🎯 4. Update Stats State
      setStats({ 
        totalBookings: allBookings.length,
        pendingRequests: pendingCount,
        totalEarnings: displayEarnings // 🎯 Uses the fixed variable
      });

      if (pendingCount > 0) {
        Alert.alert(
          "New Bookings!", 
          `You have ${pendingCount} new request${pendingCount > 1 ? 's' : ''} awaiting review.`,
          [
            { text: "Review Now", onPress: () => router.push("/(provider)/bookings") },
            { text: "Later", style: "cancel" }
          ]
        );
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        Alert.alert("Session Expired", "Please log in again.");
      }
    } finally {
      setLoadingBookings(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchDashboardData(); }, []));

  const StatCard = ({ title, value, icon }: { title: string; value: string; icon: any }) => (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={22} color="#0A66C2" />
      <View style={{ marginLeft: 10 }}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
    </View>
  );

  const BookingItem = ({ item }: { item: Booking }) => {
    const displayDate = item.startTime 
      ? new Date(item.startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : "TBD";
    
    const statusMap = {
      requested: { text: 'Pending', color: '#f5b301' },
      accepted: { text: 'Confirmed', color: '#0A66C2' },
      completed: { text: 'Completed', color: '#4caf50' },
      rejected: { text: 'Rejected', color: '#c0392b' },
      cancelled: { text: 'Cancelled', color: '#c0392b' },
    };

    const currentStatus = statusMap[item.status] || { text: item.status, color: '#666' };

    return (
      <TouchableOpacity style={styles.bookingCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.bookingClient}>{item.client?.name || "Client"}</Text>
          <Text style={[styles.bookingStatus, { color: currentStatus.color }]}>
            {currentStatus.text}
          </Text>
        </View>
        <Text style={styles.bookingService}>{item.service?.title || "Service"}</Text>
        <Text style={styles.bookingDate}>{displayDate}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.welcome}>
          {user?.businessName 
            ? `HELLO ${user.businessName.toUpperCase()},` 
            : user?.name 
            ? `HELLO ${user.name.toUpperCase()},` 
            : "HELLO PROVIDER,"}
        </Text>
        <ProfileMenu />
      </View>

      <View style={styles.statsRow}>
        <StatCard title="Total" value={String(stats.totalBookings)} icon="calendar" />
        {/* Updated formatting for Earnings */}
        <StatCard title="Earnings" value={`₦${stats.totalEarnings.toLocaleString()}`} icon="cash-outline" />
      </View>
      
      {stats.pendingRequests > 0 && (
        <TouchableOpacity 
          style={[styles.bookingCard, styles.pendingNotification]} 
          onPress={() => router.push("/(provider)/bookings")}
        >
          <Ionicons name="alert-circle-outline" size={24} color="#fff" />
          <Text style={styles.notificationText}>{stats.pendingRequests} NEW REQUESTS PENDING</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.sectionTitle}>Recent Bookings</Text>

      {loadingBookings ? (
        <View style={styles.centerBox}><ActivityIndicator size="large" color="#0A66C2" /></View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <BookingItem item={item} />}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={<Text style={styles.emptyText}>No recent bookings.</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#eaf4fb" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16 },
  welcome: { fontWeight: "700", fontSize: 16, color: "#163f66" },
  statsRow: { flexDirection: "row", justifyContent: "space-between", marginHorizontal: 16, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: "#fff", borderRadius: 10, padding: 14, flexDirection: "row", alignItems: "center", marginHorizontal: 4, elevation: 2 },
  statTitle: { fontSize: 12, color: "#6c8aa6" },
  statValue: { fontWeight: "700", fontSize: 15, color: "#163f66" },
  sectionTitle: { marginHorizontal: 16, marginTop: 10, marginBottom: 8, fontWeight: "600", color: "#163f66" },
  bookingCard: { backgroundColor: "#fff", marginHorizontal: 16, padding: 12, borderRadius: 10, elevation: 2, marginBottom: 10 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between" },
  bookingClient: { fontWeight: "700", color: "#163f66" },
  bookingService: { color: "#6c8aa6", marginTop: 4, fontSize: 13 },
  bookingDate: { color: "#999", marginTop: 2, fontSize: 12 },
  bookingStatus: { fontWeight: "600" },
  centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },
  pendingNotification: { backgroundColor: '#f5b301', flexDirection: 'row', alignItems: 'center' },
  notificationText: { color: '#fff', fontWeight: '700', marginLeft: 10 },
  emptyText: { textAlign: 'center', marginTop: 20, color: '#6c8aa6' }
});