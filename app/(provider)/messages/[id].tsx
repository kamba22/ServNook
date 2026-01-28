import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../lib/axios';

type Message = { _id: string; sender: string; text: string; createdAt: string; };

export default function ProviderChat() {
  const { id: bookingId } = useLocalSearchParams();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [myId, setMyId] = useState('');
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const user = await AsyncStorage.getItem('user');
        if (user) {
          const parsed = JSON.parse(user);
          // 🎯 FIX: Cast to String to match database sender format
          setMyId(String(parsed._id || parsed.id));
        }
        await fetchMessages();
      } catch (err) {
        console.error("Init error:", err);
      }
    };
    init();

    const interval = setInterval(() => {
        if (bookingId) fetchMessages();
    }, 4000);

    return () => clearInterval(interval);
  }, [bookingId]);

  const fetchMessages = async () => {
    if (!bookingId) return;
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await api.get(`/messages/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim()) return;
    const msg = inputText;
    setInputText('');
    try {
      const token = await AsyncStorage.getItem('token');
      await api.post('/messages', 
        { bookingId, text: msg },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchMessages();
    } catch (err) {
      console.error("Send error:", err);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={styles.container} 
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#2c3e50" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Client Chat</Text>
        </View>

        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            // 🎯 CRITICAL FIX: Ensure bubble alignment by comparing strings
            const isMe = String(item.sender) === String(myId);
            return (
              <View style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}>
                <Text style={isMe ? styles.myText : styles.theirText}>{item.text}</Text>
              </View>
            );
          }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        />

        <View style={styles.inputArea}>
          <TextInput 
            style={styles.input} 
            value={inputText} 
            onChangeText={setInputText} 
            placeholder="Type a message..." 
            multiline
          />
          <TouchableOpacity style={styles.btn} onPress={sendMessage}>
            <Ionicons name="send" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee', gap: 10 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  list: { padding: 15 },
  bubble: { maxWidth: '80%', padding: 12, borderRadius: 15, marginBottom: 8 },
  myBubble: { alignSelf: 'flex-end', backgroundColor: '#2ecc71' }, // Provider is Green
  theirBubble: { alignSelf: 'flex-start', backgroundColor: '#f1f1f1' },
  myText: { color: '#fff' },
  theirText: { color: '#2c3e50' },
  inputArea: { flexDirection: 'row', padding: 15, borderTopWidth: 1, borderTopColor: '#eee', alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#f8f9fa', borderRadius: 20, paddingHorizontal: 15, maxHeight: 100, marginRight: 10 },
  btn: { backgroundColor: '#2ecc71', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' }
});