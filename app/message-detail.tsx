import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = 'http://192.168.1.6:8000';

const categoryColor: Record<string, string> = {
  teacher: '#004AC6',
  newsletter: '#009668',
  coach: '#FF9800',
  admin: '#BA1A1A',
};

export default function MessageDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [message, setMessage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) { router.replace('/login'); return; }
      try {
        const res = await fetch(`${BASE}/api/inbox/${id}/`, {
          headers: { Authorization: `Bearer ${tkn}` },
        });
        const data = await res.json();
        setMessage(data);
      } catch (e) {
        Alert.alert('Error', 'Could not load message');
      }
      setLoading(false);
    });
  }, [id]);

  const handleArchive = async () => {
    const tkn = await AsyncStorage.getItem('access_token');
    Alert.alert('Archive', 'Move this message to archive?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive', onPress: async () => {
          await fetch(`${BASE}/api/inbox/${id}/archive/`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${tkn}` },
          });
          router.back();
        }
      }
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#004AC6" />
      </View>
    );
  }

  if (!message) {
    return (
      <View style={styles.loadingScreen}>
        <Text style={{ color: '#737686' }}>Message not found</Text>
      </View>
    );
  }

  const color = categoryColor[message.category] || '#737686';

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Message</Text>
        <TouchableOpacity onPress={handleArchive}>
          <Text style={styles.archiveBtn}>📥</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* SENDER INFO */}
        <View style={styles.senderCard}>
          <View style={[styles.senderAvatar, { backgroundColor: color }]}>
            <Text style={styles.senderAvatarText}>
              {message.sender_name.charAt(0)}
            </Text>
          </View>
          <View style={styles.senderInfo}>
            <Text style={styles.senderName}>{message.sender_name}</Text>
            {message.sender_role && (
              <Text style={[styles.senderRole, { color }]}>{message.sender_role}</Text>
            )}
            <Text style={styles.sentTime}>{message.time_ago}</Text>
          </View>
          {message.is_urgent && (
            <View style={styles.urgentBadge}>
              <Text style={styles.urgentText}>URGENT</Text>
            </View>
          )}
        </View>

        {/* SUBJECT */}
        <View style={styles.subjectCard}>
          <Text style={styles.subjectLabel}>Subject</Text>
          <Text style={styles.subjectText}>{message.subject}</Text>
        </View>

        {/* BODY */}
        <View style={styles.bodyCard}>
          <Text style={styles.bodyText}>{message.body}</Text>
        </View>

        {/* ATTACHMENT */}
        {message.attachment_name && (
          <View style={styles.attachmentCard}>
            <Text style={styles.attachmentIcon}>📎</Text>
            <View style={styles.attachmentInfo}>
              <Text style={styles.attachmentName}>{message.attachment_name}</Text>
              <Text style={styles.attachmentSub}>Attachment</Text>
            </View>
          </View>
        )}

        {/* BACK */}
        <TouchableOpacity style={styles.backToInboxBtn} onPress={() => router.back()}>
          <Text style={styles.backToInboxText}>← Back to Inbox</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  loadingScreen: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
  },

  header: {
    backgroundColor: '#004AC6',
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingTop: 50,
    paddingBottom: 16, paddingHorizontal: 20,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  backIcon: { color: '#fff', fontSize: 22, fontWeight: '700' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  archiveBtn: { fontSize: 22 },

  scroll: { flex: 1 },

  senderCard: {
    backgroundColor: '#fff', margin: 16, borderRadius: 16,
    padding: 16, flexDirection: 'row', alignItems: 'center',
    gap: 12, elevation: 2,
  },
  senderAvatar: {
    width: 52, height: 52, borderRadius: 26,
    justifyContent: 'center', alignItems: 'center',
  },
  senderAvatarText: { color: '#fff', fontWeight: '700', fontSize: 22 },
  senderInfo: { flex: 1 },
  senderName: { fontSize: 16, fontWeight: '700', color: '#0B1C30' },
  senderRole: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  sentTime: { fontSize: 11, color: '#737686', marginTop: 2 },
  urgentBadge: {
    backgroundColor: '#FFE5E5', borderRadius: 20,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  urgentText: { fontSize: 10, color: '#BA1A1A', fontWeight: '700' },

  subjectCard: {
    backgroundColor: '#fff', marginHorizontal: 16,
    marginBottom: 10, borderRadius: 12, padding: 16, elevation: 1,
  },
  subjectLabel: {
    fontSize: 11, color: '#737686', fontWeight: '600',
    textTransform: 'uppercase', marginBottom: 4,
  },
  subjectText: { fontSize: 16, fontWeight: '700', color: '#0B1C30' },

  bodyCard: {
    backgroundColor: '#fff', marginHorizontal: 16,
    marginBottom: 10, borderRadius: 12, padding: 16, elevation: 1,
  },
  bodyText: { fontSize: 14, color: '#434655', lineHeight: 22 },

  attachmentCard: {
    backgroundColor: '#EFF4FF', marginHorizontal: 16,
    marginBottom: 10, borderRadius: 12, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  attachmentIcon: { fontSize: 28 },
  attachmentInfo: { flex: 1 },
  attachmentName: { fontSize: 14, fontWeight: '600', color: '#004AC6' },
  attachmentSub: { fontSize: 11, color: '#737686', marginTop: 2 },

  backToInboxBtn: {
    margin: 16, backgroundColor: '#fff',
    borderRadius: 12, padding: 16, alignItems: 'center', elevation: 1,
  },
  backToInboxText: { color: '#004AC6', fontWeight: '700', fontSize: 14 },
});