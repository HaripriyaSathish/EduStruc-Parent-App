import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = 'http://192.168.1.6:8000';

export default function AppHeader({ title = 'EduParent' }: { title?: string }) {
  const router = useRouter();
  const [unread, setUnread] = useState(0);
  const [childInitial, setChildInitial] = useState('S');
  const [childAvatar, setChildAvatar] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) return;
      try {
        // Get unread count
        const res = await fetch(`${BASE}/api/inbox/unread/`, {
          headers: { Authorization: `Bearer ${tkn}` },
        });
        const data = await res.json();
        setUnread(data.unread || 0);

        // Get child's avatar (shown in header instead of parent)
        const childRes = await fetch(`${BASE}/api/students/my-children/`, {
          headers: { Authorization: `Bearer ${tkn}` },
        });
        const children = await childRes.json();
        if (children[0]) {
          setChildInitial(children[0].full_name?.charAt(0) || 'S');
          setChildAvatar(children[0].avatar_url || null);
        }
      } catch (e) {}
    });
  }, []);

  const handleBellPress = async () => {
    router.push('/inbox');
  };

  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        <View style={styles.avatarSmall}>
          {childAvatar ? (
            <Image source={{ uri: childAvatar }} style={styles.avatarSmallImage} />
          ) : (
            <Text style={styles.avatarText}>{childInitial}</Text>
          )}
        </View>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>

      {/* Bell with badge */}
      <TouchableOpacity style={styles.bellBtn} onPress={handleBellPress}>
        <Text style={styles.bellIcon}>🔔</Text>
        {unread > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {unread > 9 ? '9+' : unread}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#004AC6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 20,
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
  bellBtn: { position: 'relative', padding: 4 },
  bellIcon: { fontSize: 22 },
  badge: {
    position: 'absolute',
    top: 0, right: 0,
    backgroundColor: '#BA1A1A',
    borderRadius: 10,
    minWidth: 18, height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#004AC6',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});