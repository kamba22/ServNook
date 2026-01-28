import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../../lib/axios";

// Define the types
type ServiceOption = {
  _id: string;
  name: string;
  price: number;
  durationMinutes: number;
};

type ServiceData = {
  _id: string;
  title: string;
  city: string;
  provider: { businessName: string };
  options: ServiceOption[];
};

export default function BookingServiceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // 1. Standardize IDs (Removing the 'raw' naming to prevent confusion)
  const serviceId = Array.isArray(params.id) ? params.id[0] : params.id;
  const optionId = Array.isArray(params.optionId) ? params.optionId[0] : params.optionId;

  // State Management
  const [service, setService] = useState<ServiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Booking details state
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>('cash');
  const [notes, setNotes] = useState("");

  // 2. Fetch Service Data
  useEffect(() => {
    if (!serviceId) return;

    const fetchService = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/services/${serviceId}`);
        setService(res.data.service);
      } catch (err) {
        console.error("Fetch Error:", err);
        Alert.alert("Error", "Failed to load service details.");
      } finally {
        setLoading(false);
      }
    };
    fetchService();
  }, [serviceId]);

  // 3. Derive selected option (Now checking both ID and Name)
  const selectedOption = service?.options.find((opt) => 
    (opt._id && String(opt._id) === String(optionId)) || 
    (opt.name === optionId)
  ) || service?.options[0];

  // Date/Time Change Handlers
  const onDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) setSelectedDate(date);
  };

  const onTimeChange = (event: any, time?: Date) => {
    setShowTimePicker(false);
    if (time) setSelectedTime(time);
  };

  // 4. Submission Handler
  const handleBookNow = async () => {
    if (!service || !service.options || service.options.length === 0) {
      Alert.alert("Error", "Service data not fully loaded. Please wait.");
      return;
    }

    // Determine the identifier to send (Fallback to name if ID is "undefined")
    let idToSubmit = optionId;
    if (!idToSubmit || idToSubmit === "undefined") {
      idToSubmit = selectedOption?.name || service.options[0].name;
    }

    const bookingDateTime = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      selectedTime.getHours(),
      selectedTime.getMinutes()
    ).toISOString();

    setSubmitting(true);
    try {
      const token = await AsyncStorage.getItem("token");
      
      const bookingData = {
        serviceId: serviceId,
        optionId: idToSubmit, 
        startTime: bookingDateTime,
        agreedPrice: selectedOption?.price || service.options[0].price,
        notes: notes || "",
        paymentMethod: paymentMethod,
      };

      console.log("SENDING PAYLOAD:", bookingData);

      const res = await api.post("/bookings", bookingData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      Alert.alert("Success", "Booking submitted!", [
        { text: "OK", onPress: () => router.replace("/(client)/home") }
      ]);
    } catch (err: any) {
      console.error("API ERROR DETAILS:", err.response?.data || err.message);
      Alert.alert("Error", err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  // Loading Logic
  if (loading || !serviceId) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0A66C2" />
          <Text style={styles.loadingText}>Loading details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Final Guard
  if (!service || !selectedOption) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Service option not found.</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backButton}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={28} color="#163f66" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Your Booking</Text>
      </View>

      <ScrollView style={styles.container}>
        <View style={styles.summaryCard}>
          <Text style={styles.serviceTitle}>{service.title}</Text>
          <Text style={styles.providerText}>Provided by {service.provider?.businessName}</Text>

          <View style={styles.detailRow}>
            <Ionicons name="pricetag-outline" size={18} color="#0A66C2" />
            <Text style={styles.detailText}>
              Service: <Text style={styles.boldText}>{selectedOption.name}</Text>
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="cash-outline" size={18} color="#0A66C2" />
            <Text style={styles.detailText}>
              Price: <Text style={styles.priceText}>₦{selectedOption.price.toLocaleString()}</Text>
            </Text>
          </View>
        </View>

        <View style={styles.pickerSection}>
          <Text style={styles.label}>Select Date and Time</Text>
          <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowDatePicker(true)}>
            <Ionicons name="calendar-outline" size={20} color="#0A66C2" />
            <Text style={styles.pickerBtnText}>{selectedDate.toLocaleDateString()}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowTimePicker(true)}>
            <Ionicons name="time-outline" size={20} color="#0A66C2" />
            <Text style={styles.pickerBtnText}>
              {selectedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker value={selectedDate} mode="date" minimumDate={new Date()} onChange={onDateChange} />
          )}
          {showTimePicker && (
            <DateTimePicker value={selectedTime} mode="time" onChange={onTimeChange} />
          )}
        </View>

        <Text style={styles.label}>Choose Payment Method</Text>
        <View style={styles.paymentContainer}>
          <TouchableOpacity 
            style={[styles.paymentOption, paymentMethod === 'cash' && styles.paymentOptionActive]}
            onPress={() => setPaymentMethod('cash')}
          >
            <Ionicons name="cash-outline" size={20} color={paymentMethod === 'cash' ? "#fff" : "#163f66"} />
            <Text style={[styles.paymentOptionText, paymentMethod === 'cash' && styles.textWhite]}>Cash</Text>
          </TouchableOpacity>

          <View style={[styles.paymentOption, styles.paymentOptionDisabled]}>
            <View style={{ alignItems: 'center' }}>
              <Ionicons name="card-outline" size={20} color="#a0a0a0" />
              <Text style={[styles.paymentOptionText, styles.disabledText]}>Card/Transfer</Text>
              <Text style={styles.comingSoonText}>COMING SOON</Text>
            </View>
          </View>
        </View>

        <Text style={styles.label}>Additional Notes (Optional)</Text>
        <TextInput
          style={styles.notesInput}
          placeholder="e.g. Specific directions..."
          placeholderTextColor="#6c8aa6"
          multiline
          numberOfLines={4}
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity
          style={[styles.bookBtn, submitting && { opacity: 0.7 }]}
          onPress={handleBookNow}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.bookBtnText}>Confirm Booking</Text>
          )}
        </TouchableOpacity>
        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f0f8ff", paddingTop: Platform.OS === 'android' ? 25 : 0 },
  container: { paddingHorizontal: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { color: "#427eb5", marginTop: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 16, position: 'relative' },
  backBtn: { position: 'absolute', left: 16, zIndex: 10 },
  headerTitle: { fontSize: 22, fontWeight: "700", color: "#163f66", textAlign: 'center' },
  summaryCard: { backgroundColor: "#fff", borderRadius: 12, padding: 16, marginVertical: 10, elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  serviceTitle: { fontSize: 18, fontWeight: "700", color: "#163f66" },
  providerText: { color: "#6c8aa6", marginBottom: 12 },
  detailRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  detailText: { marginLeft: 8, fontSize: 16, color: "#163f66" },
  boldText: { fontWeight: '700' },
  priceText: { fontWeight: '700', color: '#27ae60' },
  pickerSection: { marginVertical: 10 },
  label: { fontSize: 16, fontWeight: "600", color: "#163f66", marginVertical: 8 },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#b7d3ea' },
  pickerBtnText: { marginLeft: 10, fontSize: 16, color: '#163f66' },
  paymentContainer: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  paymentOption: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 15, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#b7d3ea' },
  paymentOptionActive: { backgroundColor: '#0A66C2', borderColor: '#0A66C2' },
  paymentOptionText: { marginLeft: 8, fontWeight: '600', color: '#163f66' },
  textWhite: { color: '#fff' },
  paymentOptionDisabled: { backgroundColor: '#f5f5f5', borderColor: '#e0e0e0', opacity: 0.6 },
  disabledText: { color: '#a0a0a0' },
  comingSoonText: { fontSize: 10, color: '#0A66C2', fontWeight: '700', marginTop: 2 },
  notesInput: { backgroundColor: "#fff", borderRadius: 10, padding: 12, borderWidth: 1, borderColor: "#b7d3ea", color: "#163f66", fontSize: 16, height: 100, textAlignVertical: 'top', marginBottom: 20 },
  bookBtn: { backgroundColor: "#27ae60", borderRadius: 10, padding: 16, alignItems: "center" },
  bookBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  errorText: { color: 'red', textAlign: 'center', marginBottom: 10 },
  backButton: { color: '#0A66C2', fontWeight: 'bold' }
});