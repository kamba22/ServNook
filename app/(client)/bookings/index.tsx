import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, // Added for the comment
    Alert // Added for feedback
    ,

    FlatList,
    Modal,
    RefreshControl,
    StyleSheet,
    Text, // Added for the popup
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../lib/axios';

type Booking = {
    _id: string;
    service: { title: string; category: string };
    optionName: string;
    agreedPrice: number;
    startTime: string;
    status: 'requested' | 'accepted' | 'rejected' | 'completed';
    isReviewed?: boolean; // Added to track if already reviewed
};

export default function MyBookingsScreen() {
    const router = useRouter();
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // --- NEW: Review States ---
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [submittingReview, setSubmittingReview] = useState(false);

    const fetchBookings = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            const res = await api.get('/bookings/my-client', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setBookings(res.data.bookings);
        } catch (err) {
            console.error("Fetch bookings error:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchBookings();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchBookings();
    };

    // --- NEW: Review Submission Handler ---
    const handleReviewSubmit = async () => {
        if (rating === 0) {
            Alert.alert("Wait", "Please select a star rating.");
            return;
        }

        setSubmittingReview(true);
        try {
            const token = await AsyncStorage.getItem('token');
            await api.post(`/bookings/${selectedBookingId}/review`, 
                { rating, comment },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            Alert.alert("Success", "Thank you for your review!");
            setShowReviewModal(false);
            setRating(0);
            setComment("");
            fetchBookings(); // Refresh list to hide the review button
        } catch (err) {
            console.error("Review Error:", err);
            Alert.alert("Error", "Failed to submit review.");
        } finally {
            setSubmittingReview(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'accepted': return '#27ae60';
            case 'rejected': return '#e74c3c';
            case 'requested': return '#f39c12';
            default: return '#7f8c8d';
        }
    };

    const renderBookingItem = ({ item }: { item: Booking }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.serviceTitle}>{item.service?.title || "Service"}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                    <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
                </View>
            </View>

            <Text style={styles.optionText}>{item.optionName}</Text>

            <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={16} color="#6c8aa6" />
                <Text style={styles.infoText}>{new Date(item.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</Text>
            </View>

            <View style={styles.infoRow}>
                <Ionicons name="cash-outline" size={16} color="#6c8aa6" />
                <Text style={styles.infoText}>₦{item.agreedPrice.toLocaleString()}</Text>
            </View>

            <TouchableOpacity 
      style={styles.chatButton} 
      onPress={() => router.push(`/(client)/messages/${item._id}`)}
    >
      <Ionicons name="chatbubble-ellipses-outline" size={18} color="#0A66C2" />
      <Text style={styles.chatButtonText}>Message Provider</Text>
    </TouchableOpacity>

            {/* --- NEW: Review Button --- */}
            {item.status === 'accepted' && !item.isReviewed && (
                <TouchableOpacity 
                    style={styles.reviewBtn} 
                    onPress={() => {
                        setSelectedBookingId(item._id);
                        setShowReviewModal(true);
                    }}
                >
                    <Text style={styles.reviewBtnText}>Leave a Review</Text>
                </TouchableOpacity>
            )}
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={24} color="#163f66" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Bookings</Text>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#0A66C2" />
                </View>
            ) : (
                <FlatList
                    data={bookings}
                    keyExtractor={(item) => item._id}
                    renderItem={renderBookingItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListEmptyComponent={
                        <View style={styles.center}>
                            <Ionicons name="calendar-clear-outline" size={64} color="#ccc" />
                            <Text style={styles.emptyText}>No bookings found yet.</Text>
                        </View>
                    }
                />
            )}

            {/* --- NEW: Review Modal --- */}
            <Modal visible={showReviewModal} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Rate your Service</Text>
                        
                        {/* Star Rating Row */}
                        <View style={styles.starRow}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity key={star} onPress={() => setRating(star)}>
                                    <Ionicons 
                                        name={star <= rating ? "star" : "star-outline"} 
                                        size={35} 
                                        color="#f1c40f" 
                                    />
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TextInput
                            style={styles.commentInput}
                            placeholder="Tell us about your experience..."
                            multiline
                            numberOfLines={4}
                            value={comment}
                            onChangeText={setComment}
                        />

                        <View style={styles.modalButtons}>
                            <TouchableOpacity 
                                style={[styles.modalBtn, styles.cancelBtn]} 
                                onPress={() => setShowReviewModal(false)}
                            >
                                <Text style={styles.cancelBtnText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={[styles.modalBtn, styles.submitBtn]} 
                                onPress={handleReviewSubmit}
                                disabled={submittingReview}
                            >
                                {submittingReview ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.submitBtnText}>Submit</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f0f8ff' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff' },
    backBtn: { marginRight: 8 },
    headerTitle: { fontSize: 20, fontWeight: '700', color: '#163f66' },
    listContent: { padding: 16 },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    serviceTitle: { fontSize: 18, fontWeight: '700', color: '#163f66', flex: 1 },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    statusText: { color: '#fff', fontSize: 10, fontWeight: '700' },
    optionText: { fontSize: 14, color: '#427eb5', marginBottom: 12, fontWeight: '600' },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    infoText: { marginLeft: 8, color: '#6c8aa6', fontSize: 14 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50 },
    emptyText: { marginTop: 10, color: '#6c8aa6', fontSize: 16 },

    chatButton: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0A66C2', // Blue outline
    backgroundColor: '#fff',
  },
  chatButtonText: {
    marginLeft: 8,
    color: '#0A66C2',
    fontWeight: '700',
    fontSize: 14,
  },
    
    // --- NEW: Review Styles ---
    reviewBtn: {
        marginTop: 12,
        backgroundColor: '#0A66C2',
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center'
    },
    reviewBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
    modalContent: { backgroundColor: '#fff', borderRadius: 20, padding: 20, alignItems: 'center' },
    modalTitle: { fontSize: 20, fontWeight: '700', color: '#163f66', marginBottom: 15 },
    starRow: { flexDirection: 'row', marginBottom: 20 },
    commentInput: {
        width: '100%',
        height: 100,
        backgroundColor: '#f9f9f9',
        borderRadius: 10,
        padding: 12,
        textAlignVertical: 'top',
        borderWidth: 1,
        borderColor: '#eee',
        marginBottom: 20
    },
    modalButtons: { flexDirection: 'row', gap: 10 },
    modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
    cancelBtn: { backgroundColor: '#f1f1f1' },
    cancelBtnText: { color: '#7f8c8d', fontWeight: '700' },
    submitBtn: { backgroundColor: '#27ae60' },
    submitBtnText: { color: '#fff', fontWeight: '700' }
});