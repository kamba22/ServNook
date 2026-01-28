import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../lib/axios';

type BookingItem = {
    _id: string;
    startTime: string;
    agreedPrice: number;
    status: 'requested' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
    client: { name: string; phone?: string; }; 
    service: { title: string; category?: string; options: any[] }; 
    option: string; 
};

export default function ProviderBookingsScreen() {
    const [bookings, setBookings] = useState<BookingItem[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token) {
                router.replace('/login');
                return;
            }

            const res = await api.get('/bookings/my', {
                headers: { Authorization: `Bearer ${token}` },
            });
            
            setBookings(res.data.bookings || []);
        } catch (err: any) {
            console.error("Failed to load bookings:", err.message);
            Alert.alert("Error", "Could not load booking requests.");
        } finally {
            setLoading(false);
        }
    };

    // Unified function to handle status changes (Accept, Reject, Complete)
    const updateBookingStatus = async (bookingId: string, newStatus: string) => {
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return Alert.alert("Error", "Please log in again.");

            // 🎯 Using the refined PATCH route
            await api.patch(`/bookings/${bookingId}/status`, { status: newStatus }, {
                headers: { Authorization: `Bearer ${token}` },
            });

            const alertTitle = newStatus === 'completed' ? "Job Finished" : "Success";
            const alertMsg = newStatus === 'completed' 
                ? "The booking has been marked as completed." 
                : `Booking has been ${newStatus}d.`;

            Alert.alert(alertTitle, alertMsg);
            fetchBookings(); 

        } catch (err: any) {
            Alert.alert("Error", err.response?.data?.message || `Failed to update booking to ${newStatus}.`);
        }
    };

    useEffect(() => {
        fetchBookings();
    }, []);

    const getOptionDetails = (item: BookingItem) => {
        const optionDetails = item.service.options.find(
            (opt: any) => String(opt._id) === String(item.option)
        );
        return {
            name: optionDetails?.name || 'Service Option',
            duration: optionDetails?.durationMinutes || null
        };
    };

    const getStatusStyle = (status: BookingItem['status']) => {
        switch (status) {
            case 'requested': return { color: '#f39c12', text: 'Pending' };
            case 'accepted': return { color: '#0A66C2', text: 'Confirmed' };
            case 'rejected':
            case 'cancelled': return { color: '#c0392b', text: status === 'rejected' ? 'Rejected' : 'Cancelled' };
            case 'completed': return { color: '#27ae60', text: 'Completed' };
            default: return { color: '#6c8aa6', text: 'Unknown' };
        }
    };
    
    const renderItem = ({ item }: { item: BookingItem }) => {
        const statusStyle = getStatusStyle(item.status);
        const option = getOptionDetails(item);
        const bookingDate = new Date(item.startTime).toLocaleDateString();
        const bookingTime = new Date(item.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        return (
            <View style={styles.card}>
                <View style={styles.headerRow}>
                    <Text style={styles.clientName}>{item.client.name}</Text>
                    <Text style={[styles.statusBadge, { color: statusStyle.color }]}>
                        {statusStyle.text}
                    </Text>
                </View>

                <Text style={styles.serviceDetail}>
                    {item.service.title} ({option.name})
                </Text>
                
                <Text style={styles.priceDetail}>
                    Price: ₦{item.agreedPrice.toLocaleString()}
                    {option.duration && ` • ${option.duration} min`}
                </Text>
                
                <View style={styles.dateTimeRow}>
                    <Ionicons name="calendar-outline" size={14} color="#4a627a" />
                    <Text style={styles.dateTimeText}> {bookingDate}</Text>
                    <Ionicons name="time-outline" size={14} color="#4a627a" style={{ marginLeft: 15 }} />
                    <Text style={styles.dateTimeText}> {bookingTime}</Text>
                </View>
                
                {/* 🎯 ACTION ROW: Logic Separated from Item Details */}
                <View style={styles.actionRow}>
                    {/* NEW REQUESTS: Show Accept/Reject */}
                    {item.status === 'requested' && (
                        <>
                            <TouchableOpacity 
                                style={[styles.actionBtn, styles.rejectBtn]} 
                                onPress={() => updateBookingStatus(item._id, 'rejected')}
                            >
                                <Text style={styles.rejectText}>Reject</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={[styles.actionBtn, styles.acceptBtn]} 
                                onPress={() => updateBookingStatus(item._id, 'accepted')}
                            >
                                <Text style={styles.acceptText}>Accept</Text>
                            </TouchableOpacity>
                        </>
                    )}

                    {/* ACCEPTED REQUESTS: Show Mark as Completed */}
                    {item.status === 'accepted' && (
                        <TouchableOpacity 
                            style={styles.completeBtn} 
                            onPress={() => updateBookingStatus(item._id, 'completed')}
                        >
                            <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                            <Text style={styles.completeBtnText}>Mark as Completed</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        );
    };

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
            <Text style={styles.headerTitle}>Booking Requests</Text>
            <FlatList
                data={bookings}
                keyExtractor={(item) => item._id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContainer}
                ListEmptyComponent={
                    <View style={styles.centerBox}>
                        <Text style={styles.emptyText}>No bookings found.</Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#eaf4fb' },
    centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#163f66',
        padding: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#d0e0f0',
    },
    listContainer: { padding: 16 },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 15,
        marginBottom: 12,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    clientName: { fontWeight: '700', fontSize: 17, color: '#163f66' },
    statusBadge: { fontWeight: '700', fontSize: 13, textTransform: 'uppercase' },
    serviceDetail: { color: '#4a627a', marginBottom: 5, fontSize: 14 },
    priceDetail: { fontWeight: '600', color: '#27ae60', marginBottom: 8, fontSize: 15 },
    dateTimeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    dateTimeText: { color: '#4a627a', fontSize: 13 },
    actionRow: {
        flexDirection: 'row',
        marginTop: 10,
        justifyContent: 'flex-end',
        alignItems: 'center',
    },
    actionBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginLeft: 10,
        borderWidth: 1,
        minWidth: 80,
        alignItems: 'center'
    },
    acceptBtn: { backgroundColor: '#27ae60', borderColor: '#27ae60' },
    rejectBtn: { backgroundColor: '#fff', borderColor: '#c0392b' },
    acceptText: { color: '#fff', fontWeight: '700' },
    rejectText: { color: '#c0392b', fontWeight: '700' },
    completeBtn: {
        flex: 1, // Makes the button full width in its container
        backgroundColor: '#2ecc71',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 8,
    },
    completeBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
        marginLeft: 8,
        textTransform: 'uppercase'
    },
    emptyText: { color: '#6c8aa6', textAlign: 'center', fontSize: 16 },
});