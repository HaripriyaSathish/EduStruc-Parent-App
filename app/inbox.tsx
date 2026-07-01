import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator, TextInput, Alert, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNav from './BottomNav';

const BASE = 'http://192.168.1.6:8000';

async function apiFetch(path: string, token: string, method = 'GET') {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

const categoryColor: Record<string, string> = {
  teacher: '#004AC6',
  newsletter: '#009668',
  coach: '#FF9800',
  admin: '#BA1A1A',
};

const categoryBg: Record<string, string> = {
  teacher: '#EFF4FF',
  newsletter: '#E5FFE5',
  coach: '#FFF4E5',
  admin: '#FFE5E5',
};

const avatarColor: Record<string, string> = {
  teacher: '#004AC6',
  newsletter: '#009668',
  coach: '#FF9800',
  admin: '#BA1A1A',
};

export default function Inbox() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('inbox');
  const [unread, setUnread] = useState(0);
  const [childAvatar, setChildAvatar] = useState<string | null>(null);

  const loadMessages = async (tkn: string, archived = false, q = '') => {
    try {
      const [msgData, unreadData, annData] = await Promise.all([
        apiFetch(`/api/inbox/?archived=${archived}&search=${q}`, tkn),
        apiFetch('/api/inbox/unread/', tkn),
        apiFetch('/api/announcements/', tkn),
      ]);
      setMessages(msgData);
      setUnread(unreadData.unread || 0);
      setAnnouncements(annData);

      const children = await apiFetch('/api/students/my-children/', tkn);
      if (children[0]?.avatar_url) setChildAvatar(children[0].avatar_url);
    } catch (e) {
      console.error('Inbox error:', e);
    }
    setLoading(false);
  };

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(tkn => {
      if (!tkn) { router.replace('/login'); return; }
      setToken(tkn);
      loadMessages(tkn, false);
    });
  }, []);

  const handleSearch = (text: string) => {
    setSearch(text);
    loadMessages(token, activeTab === 'archive', text);
  };

  const handleTabSwitch = (tab: string) => {
    setActiveTab(tab);
    setLoading(true);
    loadMessages(token, tab === 'archive', search);
  };

  const handleArchive = (id: number) => {
    Alert.alert('Archive Message', 'Move this message to archive?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive', onPress: async () => {
          try {
            await apiFetch(`/api/inbox/${id}/archive/`, token, 'POST');
            loadMessages(token, activeTab === 'archive', search);
          } catch (e) {
            Alert.alert('Error', 'Could not archive message');
          }
        }
      }
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#004AC6" />
        <Text style={styles.loadingText}>Loading inbox...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatarSmall}>
            {childAvatar ? (
              <Image source={{ uri: childAvatar }} style={styles.avatarSmallImage} />
            ) : (
              <Text style={styles.avatarText}>S</Text>
            )}
          </View>
          <Text style={styles.headerTitle}>EduParent</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/inbox')}>
          <View style={styles.bellContainer}>
            <Text style={styles.bellIcon}>🔔</Text>
            {unread > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unread > 9 ? '9+' : unread}
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* SEARCH BAR */}
      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search conversations..."
          placeholderTextColor="#C3C6D7"
          value={search}
          onChangeText={handleSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Text style={styles.clearSearch}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* TABS */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'inbox' && styles.tabActive]}
          onPress={() => handleTabSwitch('inbox')}
        >
          <Text style={[styles.tabText, activeTab === 'inbox' && styles.tabTextActive]}>
            Inbox {unread > 0 ? `(${unread})` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'archive' && styles.tabActive]}
          onPress={() => handleTabSwitch('archive')}
        >
          <Text style={[styles.tabText, activeTab === 'archive' && styles.tabTextActive]}>
            Archive
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* HORIZONTAL CARDS — Urgent + Upcoming */}
        {activeTab === 'inbox' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalScroll}
            contentContainerStyle={styles.horizontalContent}
          >
            {/* Urgent messages */}
            {messages.filter((m: any) => m.is_urgent).map((m: any) => (
              <TouchableOpacity
                key={`urgent-${m.id}`}
                style={styles.urgentCard}
                onPress={() => router.push({
                  pathname: '/message-detail',
                  params: { id: m.id },
                } as any)}
              >
                <View style={styles.urgentBadge}>
                  <Text style={styles.urgentBadgeText}>URGENT NEWS</Text>
                </View>
                <Text style={styles.urgentTitle}>{m.subject}</Text>
                <Text style={styles.urgentSender}>From {m.sender_name}</Text>
                <Text style={styles.urgentReadMore}>Read Full Story →</Text>
              </TouchableOpacity>
            ))}

            {/* Upcoming announcements */}
            {announcements.filter((a: any) => a.event_date).map((a: any, i: number) => (
              <TouchableOpacity key={`upcoming-${i}`} style={styles.upcomingCard}>
                <View style={styles.upcomingBadge}>
                  <Text style={styles.upcomingBadgeText}>UPCOMING</Text>
                </View>
                <Text style={styles.upcomingTitle}>{a.title}</Text>
                <Text style={styles.upcomingSub}>
                  {new Date(a.event_date).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric',
                  })}
                </Text>
                <TouchableOpacity style={styles.signUpBtn}>
                  <Text style={styles.signUpText}>Sign Up</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* RECENT CONVERSATIONS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {activeTab === 'archive' ? 'Archived Messages' : 'Recent Conversations'}
          </Text>

          {messages.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyText}>
                {activeTab === 'archive' ? 'No archived messages' : 'No messages yet'}
              </Text>
            </View>
          ) : (
            messages.map((m: any) => (
              <TouchableOpacity
                key={m.id}
                style={[styles.messageRow, !m.is_read && styles.messageUnread]}
                onPress={() => router.push({
                  pathname: '/message-detail',
                  params: { id: m.id },
                } as any)}
                onLongPress={() => handleArchive(m.id)}
              >
                {/* Avatar */}
                <View style={[
                  styles.messageAvatar,
                  { backgroundColor: avatarColor[m.category] || '#737686' }
                ]}>
                  <Text style={styles.messageAvatarText}>
                    {m.sender_name.charAt(0)}
                  </Text>
                </View>

                {/* Content */}
                <View style={styles.messageContent}>
                  <View style={styles.messageTop}>
                    <Text style={styles.messageSender} numberOfLines={1}>
                      {m.sender_name}
                    </Text>
                    <Text style={styles.messageTime}>{m.time_ago}</Text>
                  </View>
                  <View style={[
                    styles.categoryTag,
                    { backgroundColor: categoryBg[m.category] }
                  ]}>
                    <Text style={[
                      styles.categoryText,
                      { color: categoryColor[m.category] }
                    ]}>
                      {m.sender_role || m.category}
                    </Text>
                  </View>
                  <Text style={styles.messageSubject} numberOfLines={1}>
                    {m.subject}
                  </Text>
                  <Text style={styles.messagePreview} numberOfLines={2}>
                    {m.body}
                  </Text>
                  {m.attachment_name ? (
                    <View style={styles.attachmentRow}>
                      <Text style={styles.attachmentIcon}>📎</Text>
                      <Text style={styles.attachmentName}>{m.attachment_name}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Unread dot */}
                {!m.is_read && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* ARCHIVE NOTICE — only in inbox tab */}
        {activeTab === 'inbox' && (
          <TouchableOpacity
            style={styles.archiveNotice}
            onPress={() => handleTabSwitch('archive')}
          >
            <Text style={styles.archiveNoticeIcon}>📥</Text>
            <View style={styles.archiveInfo}>
              <Text style={styles.archiveTitle}>Looking for older messages?</Text>
              <Text style={styles.archiveSub}>
                All messages older than 3 months are moved to your archive.
              </Text>
              <Text style={styles.archiveLink}>View Archive →</Text>
            </View>
          </TouchableOpacity>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  loadingScreen: {
    flex: 1, justifyContent: 'center',
    alignItems: 'center', gap: 12, backgroundColor: '#F0F4FF',
  },
  loadingText: { color: '#45464D', fontSize: 14 },

  // Header
  header: {
    backgroundColor: '#004AC6',
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingTop: 50,
    paddingBottom: 14, paddingHorizontal: 20,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarSmall: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#DCE9FF',
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  avatarSmallImage: { width: 36, height: 36, borderRadius: 18 },
  avatarText: { color: '#004AC6', fontWeight: '700', fontSize: 16 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  bellContainer: { position: 'relative', padding: 4 },
  bellIcon: { fontSize: 22 },
  badge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: '#BA1A1A', borderRadius: 10,
    minWidth: 18, height: 18,
    justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5, borderColor: '#004AC6',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },

  // Search
  searchContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', margin: 16, marginBottom: 8,
    borderRadius: 12, paddingHorizontal: 12,
    paddingVertical: 10, elevation: 1, gap: 8,
  },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, fontSize: 14, color: '#0B1C30' },
  clearSearch: { fontSize: 14, color: '#737686', padding: 4 },

  // Tabs
  tabs: {
    flexDirection: 'row', marginHorizontal: 16,
    marginBottom: 8, backgroundColor: '#fff',
    borderRadius: 12, padding: 4, elevation: 1,
  },
  tab: {
    flex: 1, paddingVertical: 10,
    alignItems: 'center', borderRadius: 10,
  },
  tabActive: { backgroundColor: '#004AC6' },
  tabText: { fontSize: 13, color: '#737686', fontWeight: '600' },
  tabTextActive: { color: '#fff' },

  scroll: { flex: 1 },

  // Horizontal Cards
  horizontalScroll: { marginBottom: 8 },
  horizontalContent: { paddingHorizontal: 16, gap: 12 },

  urgentCard: {
    backgroundColor: '#4EDEA3', borderRadius: 16,
    padding: 16, width: 220,
  },
  urgentBadge: {
    backgroundColor: 'rgba(0,0,0,0.15)',
    alignSelf: 'flex-start', borderRadius: 20,
    paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8,
  },
  urgentBadgeText: { fontSize: 9, fontWeight: '700', color: '#0B1C30' },
  urgentTitle: {
    fontSize: 15, fontWeight: '800',
    color: '#0B1C30', marginBottom: 4,
  },
  urgentSender: { fontSize: 11, color: '#434655', marginBottom: 10 },
  urgentReadMore: { fontSize: 12, color: '#004AC6', fontWeight: '700' },

  upcomingCard: {
    backgroundColor: '#EFF4FF', borderRadius: 16,
    padding: 16, width: 180,
  },
  upcomingBadge: {
    backgroundColor: '#DCE9FF', alignSelf: 'flex-start',
    borderRadius: 20, paddingHorizontal: 8,
    paddingVertical: 3, marginBottom: 8,
  },
  upcomingBadgeText: { fontSize: 9, fontWeight: '700', color: '#004AC6' },
  upcomingTitle: {
    fontSize: 14, fontWeight: '700',
    color: '#0B1C30', marginBottom: 4,
  },
  upcomingSub: { fontSize: 11, color: '#737686', marginBottom: 10 },
  signUpBtn: {
    backgroundColor: '#004AC6', borderRadius: 8,
    paddingVertical: 6, alignItems: 'center',
  },
  signUpText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  // Section
  section: { marginHorizontal: 16, marginBottom: 8 },
  sectionTitle: {
    fontSize: 16, fontWeight: '700',
    color: '#0B1C30', marginBottom: 10,
  },

  // Message Row
  messageRow: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 14, flexDirection: 'row',
    alignItems: 'flex-start', gap: 12,
    marginBottom: 8, elevation: 1,
  },
  messageUnread: {
    borderLeftWidth: 3, borderLeftColor: '#004AC6',
  },
  messageAvatar: {
    width: 46, height: 46, borderRadius: 23,
    justifyContent: 'center', alignItems: 'center',
  },
  messageAvatarText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  messageContent: { flex: 1 },
  messageTop: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 4,
  },
  messageSender: {
    fontSize: 14, fontWeight: '700',
    color: '#0B1C30', flex: 1,
  },
  messageTime: { fontSize: 11, color: '#737686' },
  categoryTag: {
    alignSelf: 'flex-start', borderRadius: 20,
    paddingHorizontal: 8, paddingVertical: 2, marginBottom: 4,
  },
  categoryText: { fontSize: 10, fontWeight: '700' },
  messageSubject: {
    fontSize: 13, fontWeight: '600',
    color: '#0B1C30', marginBottom: 2,
  },
  messagePreview: { fontSize: 12, color: '#737686', lineHeight: 18 },
  attachmentRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 4, marginTop: 6,
  },
  attachmentIcon: { fontSize: 12 },
  attachmentName: { fontSize: 11, color: '#004AC6', fontWeight: '500' },
  unreadDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#004AC6', marginTop: 4,
  },

  // Archive Notice
  archiveNotice: {
    backgroundColor: '#fff', margin: 16,
    borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: '#DCE9FF',
    borderStyle: 'dashed',
    flexDirection: 'row', alignItems: 'center', gap: 14,
  },
  archiveNoticeIcon: { fontSize: 32 },
  archiveInfo: { flex: 1 },
  archiveTitle: { fontSize: 14, fontWeight: '700', color: '#0B1C30' },
  archiveSub: {
    fontSize: 12, color: '#737686',
    marginTop: 2, lineHeight: 18,
  },
  archiveLink: {
    fontSize: 13, color: '#004AC6',
    fontWeight: '700', marginTop: 6,
  },

  // Empty
  emptyCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 40, alignItems: 'center',
    gap: 8, elevation: 1,
  },
  emptyIcon: { fontSize: 40 },
  emptyText: { fontSize: 14, color: '#737686' },
});