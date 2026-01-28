import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView, Platform, StyleSheet,
  Text,
  TextInput, TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../lib/axios';

type Message = {
  _id: string;
  sender: string;
  text: string;
  createdAt: string;
};

export default function ChatScreen() {
  const { id: bookingId } = useLocalSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [myId, setMyId] = useState('');
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    const setupChat = async () => {
      try {
        const userStr = await AsyncStorage.getItem('user');
        if (userStr) {
          const parsedUser = JSON.parse(userStr);
          // 🎯 Use strict string conversion for the ID
          setMyId(String(parsedUser._id || parsedUser.id));
        }
        await fetchMessages();
      } catch (err) {
        console.error("Setup error", err);
      }
    };
    setupChat();
    
    // Polling logic
    const interval = setInterval(() => {
      if (bookingId) fetchMessages();
    }, 3000);
    
    return () => clearInterval(interval);
  }, [bookingId]); // Re-run if bookingId changes

  const fetchMessages = async () => {
    if (!bookingId) return;
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await api.get(`/messages/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (err) {
      console.error("Fetch messages error", err);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim()) return;
    const tempText = inputText;
    setInputText('');

    try {
      const token = await AsyncStorage.getItem('token');
      await api.post('/messages', 
        { bookingId, text: tempText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchMessages();
    } catch (err) {
      console.error("Send error", err);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    // 🎯 CRITICAL FIX: Cast both to String to ensure bubble alignment works
    const isMe = String(item.sender) === String(myId);

    return (
      <View style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}>
        <Text style={[styles.messageText, isMe ? styles.myText : styles.theirText]}>
          {item.text}
        </Text>
      </View>
    );
  };

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#0A66C2" />;

  return (
    <SafeAreaView style={{ flex:1, backgroundColor: '#f0f8ff'}} edges={['top']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item._id}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
          // Smooth scroll to bottom on initial load
          initialNumToRender={20}
        />

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
            <Ionicons name="send" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f8ff' },
  listContent: { padding: 16, paddingBottom: 20 },
  bubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 18,
    marginBottom: 10,
  },
  myBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#0A66C2',
    borderBottomRightRadius: 2,
  },
  theirBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderBottomLeftRadius: 2,
    borderWidth: 1,
    borderColor: '#d1e3f0',
  },
  messageText: { fontSize: 15 },
  myText: { color: '#fff' },
  theirText: { color: '#163f66' },
  inputRow: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#d1e3f0',
  },
  input: {
    flex: 1,
    backgroundColor: '#f0f8ff',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
    maxHeight: 100,
  },
  sendBtn: {
    backgroundColor: '#0A66C2',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});